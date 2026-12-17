import { isDeepStrictEqual } from 'node:util';
import { AtlasError } from './connection.mjs';
import { hasAccess } from '../../shared/employee-access.mjs';
import { scopedSettings } from '../auth/scoped-workspace.mjs';
import { minor } from './schema.mjs';
import { advanceBalances, financeMethods, financePage, financeParties, isLedgerDate, pageSizes, partyTypes } from '../../shared/finance-ledger.mjs';

const partyCollections = { customer: 'customers', employee: 'employees', supplier: 'suppliers' };
const financeCollections = { income: 'incomes', expense: 'expenses' };
const editFields = ['description', 'category', 'reference', 'notes'];
const text = (value, size) => typeof value === 'string' && value.length <= size && !value.includes('\0');
const id = (value) => typeof value === 'string' && value.length > 0 && value.length <= 150 && !/[\u0000-\u001f]/.test(value);
const shape = (value, keys) => !!value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).every((key) => keys.includes(key));
const invalid = () => { throw new AtlasError(422, 'invalid'); };
const range = (from, end) => ({ $gte: from, $lt: end });
const nextDay = (day) => new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10);
// Historical timestamps may include an offset. Fetch indexed ISO date candidates, then resolve the exact Colombo day in the ledger.
const earlierDay = (day) => new Date(Date.parse(day) - 86400000).toISOString().slice(0, 10);
const responseCap = (body) => {
  if (Buffer.byteLength(JSON.stringify(body)) > 1024 * 1024) throw new AtlasError(422, 'size');
  return body;
};

export const financeIndexes = [
  ['incomes','date'], ['expenses','date'], ['salary_payments','date'], ['salary_payments','employeeId'], ['payments','receivedAt'],
  ['reloads','createdAt'], ['repairs','paidAt'], ['repairs','receivedAt'], ['repairs','parts.consumedAt'],
];

function validateQuery(query) {
  if (!shape(query, ['from','to','page','pageSize','type','search','party','category','method','revision']) ||
      !isLedgerDate(query.from) || !isLedgerDate(query.to) || query.from > query.to ||
      !Number.isSafeInteger(query.page) || query.page < 1 || !pageSizes.includes(query.pageSize) ||
      !['','income','expense'].includes(query.type) || !text(query.search,200) ||
      !text(query.party,160) || !text(query.category,5000) || !['','unrecorded','Credit','Lease',...financeMethods].includes(query.method) ||
      (query.revision !== undefined && (!Number.isSafeInteger(query.revision) || query.revision < 0))) invalid();
}

export function financeActions({ db, transaction, readRoot, decode, encode, advanceRevision, appendRecords, recordActivity }) {
  async function read(collection, filter, session, fields) {
    const projection = fields && Object.fromEntries(fields.split(' ').map((field) => ['record.'+field,1]));
    return (await db.collection(collection).find(filter, { session, projection }).toArray()).map(({ record }) => decode(record));
  }
  const directory = async (session, profile) => {
    const entries = {customers:[],employees:[],suppliers:[]};
    for (const collection of profile.role === 'admin' ? Object.values(partyCollections) : hasAccess(profile,'page.customers') ? ['customers'] : []) {
      entries[collection] = await read(collection, {}, session, profile.role === 'admin' || hasAccess(profile,'customers.credit') ? 'id name phone active outstanding' : 'id name active');
    }
    return financeParties(entries);
  };

  return (action, input, profile) => transaction(async (session) => {
    const root = await readRoot(session);
    const owner = profile.role === 'admin';
    if (action === 'session') {
      if (!shape(input, [])) invalid();
      return responseCap({ version: 1, ...root, settings:scopedSettings(root.settings,profile,'finance'), parties: await directory(session,profile) });
    }
    if (action === 'page') {
      validateQuery(input);
      if (input.revision !== undefined && input.revision !== root.revision) throw new AtlasError(409, 'conflict');
      const dates = range(input.from, nextDay(input.to));
      const times = range(earlierDay(input.from), nextDay(nextDay(input.to)));
      const filter = { 'record.date':dates, ...(!owner && { 'record.reloadId':{$exists:false},
        'record.party.type':{$nin:hasAccess(profile,'page.customers') ? ['employee','supplier'] : ['employee','supplier','customer']} }) };
      const incomes = await read('incomes',filter,session);
      const expenses = await read('expenses',filter,session);
      if (!owner) {
        const parties = await directory(session,profile);
        return responseCap({ version:1,...financePage({ ...root,incomes,expenses,salaryPayments:[],payments:[],reloads:[],repairs:[],sales:[] },input,parties),
          selectedParty:parties.find((party) => party.key === input.party) ?? null });
      }
      const salaryPayments = await read('salary_payments', { 'record.date': dates }, session);
      const payments = await read('payments', { 'record.receivedAt': times }, session);
      const reloads = await read('reloads', { 'record.createdAt': times, 'record.status': 'Completed' }, session);
      const repairs = await read('repairs', { $or: [
        { 'record.paidAt': dates },
        { 'record.paidAt': { $exists: false }, 'record.receivedAt': dates },
        { 'record.parts.consumedAt': times },
      ] }, session, 'id paidAt receivedAt amountPaid actualCost parts customerId customerName ticketNumber');
      const sales = await read('sales', { 'record.soldAt': times }, session, 'id soldAt total amountPaid paymentMethod items customerId customerName invoiceNumber');
      const included = new Set(sales.map(({ id }) => id));
      const missing = [...new Set(payments.flatMap(({ saleId }) => saleId && !included.has(saleId) ? [saleId] : []))];
      for (let start = 0; start < missing.length; start += 100) {
        sales.push(...await read('sales', { _id: { $in: missing.slice(start,start+100) } }, session,
          'id soldAt total amountPaid paymentMethod items customerId customerName invoiceNumber'));
      }
      const parties = await directory(session,profile);
      const selectedParty = parties.find((party) => party.key === input.party) ?? null;
      if (selectedParty?.type === 'employee') {
        const activity = await db.collection('salary_payments').find({
          'record.employeeId': selectedParty.id, 'record.type': { $in:['Advance','Advance repayment'] },
        }, { session, projection: { 'record.employeeId': 1, 'record.type': 1, 'record.date': 1, 'record.amount': 1 } })
          .sort({ order: 1, _id: 1 }).toArray();
        selectedParty.advanceBalance = advanceBalances(activity.map(({ record }) => decode(record))).get(selectedParty.id) ?? 0;
      }
      return responseCap({ version: 1, ...financePage({ ...root, incomes, expenses, salaryPayments, payments, reloads, repairs, sales }, input, parties),
        selectedParty });
    }
    if (action !== 'create' && action !== 'edit') throw new AtlasError(400, 'action');
    const keys = action === 'edit' ? editFields : [...editFields, 'date', 'amount', 'paymentMethod', 'party'];
    if (!shape(input, ['type','id','revision','entry']) || !Object.hasOwn(financeCollections,input.type) ||
        !id(input.id) || !Number.isSafeInteger(input.revision) || input.revision < 0 || !shape(input.entry, keys)) invalid();
    const entry = input.entry;
    if (!text(entry.description,240) || !entry.description.trim() || !text(entry.category,80) || !entry.category.trim() ||
        !text(entry.reference,100) || !text(entry.notes,1000)) invalid();
    const details = Object.fromEntries(editFields.map((key) => [key,entry[key].trim()]));
    const collection = financeCollections[input.type];
    const document = await db.collection(collection).findOne({ _id: input.id }, { session });
    const previous = document && decode(document.record);
    if (action === 'edit') {
      if (!previous) throw new AtlasError(404, 'invalid');
      if (previous.reloadId) throw new AtlasError(409, 'history');
      if (isDeepStrictEqual(details,Object.fromEntries(editFields.map((key) => [key, previous[key] ?? ''])))) return { version: 1, revision: root.revision };
      if (root.revision !== input.revision) throw new AtlasError(409, 'conflict');
      await advanceRevision(root.revision, session);
      await db.collection(collection).updateOne({ _id: input.id }, { $set: { record: encode({ ...previous, ...details }) } }, { session });
      await recordActivity(db, profile._id, 'finance_metadata_edited', input.type+'/'+input.id, session, {
        before: Object.fromEntries(editFields.map((key) => [key,previous[key] ?? ''])), after: details,
      });
    } else {
      if (!isLedgerDate(entry.date) || !Number.isSafeInteger(entry.amount) || minor(entry.amount) <= 0 ||
          !financeMethods.includes(entry.paymentMethod)) invalid();
      const row = { id: input.id, date: entry.date, amount: entry.amount, paymentMethod: entry.paymentMethod, ...details };
      if (entry.party !== undefined) {
        if (!owner && (entry.party?.type !== 'customer' || !hasAccess(profile,'page.customers'))) throw new AtlasError(403,'forbidden');
        if (!shape(entry.party, ['type','id']) || !partyTypes.includes(entry.party.type) || !id(entry.party.id)) invalid();
        const party = previous?.party?.type === entry.party.type && previous.party.id === entry.party.id
          ? previous.party : (await db.collection(partyCollections[entry.party.type]).findOne({ _id: entry.party.id }, { session }))?.record;
        if (!party || !text(party.name,5000) || !party.name.trim() || party.active === false) invalid();
        row.party = { type: entry.party.type, id: entry.party.id, name: party.name };
      }
      if (previous) {
        if (!isDeepStrictEqual(previous,row)) throw new AtlasError(409, 'idempotency');
        return { version: 1, revision: root.revision };
      }
      if (root.revision !== input.revision) throw new AtlasError(409, 'conflict');
      await advanceRevision(root.revision, session);
      await appendRecords(collection,[row],session);
      await recordActivity(db, profile._id, 'finance_entry_created', input.type+'/'+input.id, session);
    }
    return { version: 1, revision: root.revision+1 };
  }, ['create','edit'].includes(action) ? profile : undefined);
}
