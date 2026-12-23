import { BSON } from 'mongodb';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { atlasHandler } from '../server/atlas/handler.mjs';
import { collections } from '../server/atlas/schema.mjs';

const { settings } = JSON.parse(await readFile(new URL('../src/data/db.json', import.meta.url), 'utf8'));
export const profiles = {
  owner: { _id: 'owner', role: 'admin', status: 'active' },
  manager: { _id: 'manager', role: 'manager', status: 'active' },
  cashier: { _id: 'cashier', role: 'cashier', status: 'active' },
  repairer: { _id:'repairer', role:'repairer', status:'active', employeeId:'qa-employee' },
  disabled: { _id: 'disabled', role: 'cashier', status: 'disabled' },
};

function seedCounter() {
  const soldAt = '2026-12-15T05:00:00.000Z';
  const cable = { id: 'qa-cable', name: 'QA USB-C cable', category: 'qa-accessories', sku: 'QA-CAB-01',
    barcode: '2026121500012', serialized: false, unitPrice: 1500, costPrice: 1000, stock: 8, lowStockAt: 2, active: true };
  const phone = { ...cable, id: 'qa-phone', name: 'QA Android handset', category: 'qa-phones', sku: 'QA-PHN-01',
    barcode: '2026121500029', serialized: true, unitPrice: 25000, costPrice: 19000, stock: 2 };
  const invoiceBrand = { shopName: 'QA Counter Only', phones: [], email: '', address: '', logoId: null, footer: '', thanks: '' };
  const customers = [
    { id: 'qa-customer-cash', name: 'QA Cash Customer', phone: '0700000000', email: '', creditLimit: 0, outstanding: 0 },
    { id: 'qa-customer-credit', name: 'QA Credit Customer', phone: '0700000001', email: 'counter@example.invalid', creditLimit: 20000, outstanding: 1000 },
  ];
  const sales = ['Cash', 'Credit'].map((paymentMethod, index) => ({
    id: `qa-sale-${index}`, invoiceNumber: `INV-20261215-00${index + 1}`, soldAt, invoiceBrand,
    customerId: customers[index].id, customerName: customers[index].name, subtotal: 1500, discount: 0, total: 1500,
    amountPaid: index ? 500 : 1500, paymentMethod,
    items: [{ productId: cable.id, productName: cable.name, sku: cable.sku, quantity: 1, unitPrice: 1500, unitCost: 1000, lineTotal: 1500 }],
  }));
  return {
    ...Object.fromEntries(Object.keys(collections).map((name) => [name, []])),
    schemaVersion: 4, revision: 0, settings: { ...structuredClone(settings), shopName: invoiceBrand.shopName },
    categories: [
      { id: 'qa-accessories', en: 'QA Accessories', ta: 'சோதனை உபகரணங்கள்', order: 1, active: true },
      { id: 'qa-phones', en: 'QA Phones', ta: 'சோதனை தொலைபேசிகள்', order: 2, active: true },
    ],
    products: [cable, phone, { ...cable, id: 'qa-zero', name: 'QA Out-of-stock adapter', sku: 'QA-ZERO-01', barcode: '2026121500036', stock: 0 }],
    stockUnits: [1, 2].map((index) => ({
      id: `qa-unit-${index}`, productId: phone.id, imei: `99000000000000${index}`, serialNumber: `QA-UNIT-${index}`,
      color: 'Black', condition: 'New', status: 'In stock', costPrice: phone.costPrice, receivedAt: soldAt,
    })),
    sales, customers,
    payments: sales.map((sale, index) => ({ id: `qa-pay-${index}`, saleId: sale.id, customerId: sale.customerId, method: 'Cash',
      kind: 'Sale payment', amount: sale.amountPaid, receivedAt: soldAt })),
    stockMovements: sales.map((sale, index) => ({ id: `qa-move-${index}`, productId: cable.id, type: 'Sold',
      quantityChange: -1, occurredAt: soldAt, note: sale.invoiceNumber })),
    employees: [{ id: 'qa-employee', name: 'QA Employee', phone: '0700000002', position: 'Counter', monthlySalary: 25000,
      startDate: '2026-12-01', active: true }],
    expenses: [{ id: 'qa-expense', date: '2026-12-15', category: 'Rent', description: 'QA only', amount: 100, paymentMethod: 'Cash' }],
    repairs: [{ id: 'qa-repair', ticketNumber: 'QA-REPAIR-01', customerId: customers[0].id, customerName: customers[0].name,
      customerPhone: customers[0].phone, device: 'QA handset', issue: 'QA only', status: 'Received', receivedAt: '2026-12-15',
      dueDate: '2026-12-16', notes: '', estimatedCost: 0, actualCost: 0, charge: 0, amountPaid: 0 }],
  };
}

export function counterFixture({ sales = 0, catalog = 0, nameLength = 0 } = {}) {
  const snapshot = seedCounter();
  const { id: productId, unitPrice, costPrice } = snapshot.products[0];
  const { invoiceBrand } = snapshot.sales[1];
  for (let i = 0; i < sales; i++) {
    const id = `history-sale-${i}`;
    const soldAt = new Date(Date.UTC(2026, 10, 30 - Math.floor(i / 30), 6, i % 30)).toISOString();
    const customer = i % 8 === 0 ? snapshot.customers[1] : undefined;
    const paid = customer ? unitPrice - 100 : unitPrice;
    const method = customer ? 'Credit' : i % 3 ? 'Cash' : 'Card';
    snapshot.sales.push({
      id, invoiceNumber: `INV-HISTORY-${i}`, soldAt, invoiceBrand,
      customerName: customer?.name ?? 'Walk-in customer', ...(customer && { customerId: customer.id }),
      items: [{ productId, productName: snapshot.products[0].name, sku: snapshot.products[0].sku,
        unitPrice, unitCost: costPrice, quantity: 1, lineTotal: unitPrice }],
      total: unitPrice, subtotal: unitPrice, discount: 0, amountPaid: paid, paymentMethod: method,
    });
    snapshot.payments.push({
      id: `history-payment-${i}`, saleId: id, amount: paid, method: method === 'Credit' ? 'Cash' : method,
      ...(customer && { customerId: customer.id }), receivedAt: soldAt, kind: 'Sale payment',
    });
    if (customer) {
      if (i % 40 === 0) {
        customer.outstanding += 100;
        customer.creditLimit = Math.max(customer.creditLimit, customer.outstanding + 1000);
      } else snapshot.payments.push({
        id: `history-repayment-${i}`, customerId: customer.id, amount: 100,
        method: 'Cash', receivedAt: soldAt, kind: 'Credit repayment',
      });
    }
    snapshot.stockMovements.push({
      id: `history-stock-${i}`, productId, type: 'Sold', occurredAt: soldAt, note: id, quantityChange: -1,
    });
    snapshot.auditLogs.push({ id: `history-audit-${i}`, actor: 'owner', action: 'checkout', at: soldAt });
  }
  for (let i = 0; i < catalog; i++) {
    const id = `extra-product-${String(i).padStart(5, '0')}`;
    snapshot.products.push({ ...snapshot.products[0], id, sku: id, barcode: '',
      name: nameLength ? 'அ'.repeat(nameLength) + i : `QA Product ${i}`, stock: 2 });
  }
  for (let i = 0; i < Math.ceil(sales / 900); i++) {
    const date = new Date(Date.UTC(2026, 10 - i, 1)).toISOString().slice(0, 10);
    snapshot.repairs.push({ ...snapshot.repairs[0], id: `history-repair-${i}`, ticketNumber: `QA-H-${i}`, receivedAt: date, dueDate: date });
    snapshot.expenses.push({ ...snapshot.expenses[0], id: `history-expense-${i}`, date });
    snapshot.salaryPayments.push({ id: `history-salary-${i}`, employeeId: snapshot.employees[0].id,
      employeeName: snapshot.employees[0].name, amount: 25_000, type: 'Salary', date, note: '' });
  }
  return snapshot;
}

const field = (row, path) => path.split('.').reduce((value, key) => value?.[key], row);
const scalar = (value) => value instanceof Date ? +value : value;
function valuesAt(value, [key, ...tail]) {
  if (!key) return [value];
  return Array.isArray(value) ? value.flatMap((entry) => valuesAt(entry, [key, ...tail])) : valuesAt(value?.[key], tail);
}
function matches(row, filter) {
  return Object.entries(filter).every(([key, condition]) => {
    if (key === '$or') return condition.some((entry) => matches(row, entry));
    if (key === '$and') return condition.every((entry) => matches(row, entry));
    return valuesAt(row, key.split('.')).some((value) => {
      if (condition === null || typeof condition !== 'object' || condition instanceof Date) return scalar(value) === scalar(condition);
      return Object.entries(condition).every(([operator, operand]) => {
        if (operator === '$in') return operand.includes(value);
        if (operator === '$nin') return !operand.includes(value);
        if (operator === '$ne') return scalar(value) !== scalar(operand);
        if (operator === '$eq') return scalar(value) === scalar(operand);
        if (operator === '$gt') return scalar(value) > scalar(operand);
        if (operator === '$lt') return scalar(value) < scalar(operand);
        if (operator === '$lte') return scalar(value) <= scalar(operand);
        if (operator === '$gte') return scalar(value) >= scalar(operand);
        if (operator === '$exists') return (value !== undefined) === operand;
        if (operator === '$type') return typeof value === operand;
        if (operator === '$regex') return typeof value === 'string' && new RegExp(operand, condition.$options).test(value);
        if (operator === '$options') return true;
        throw new Error('Unexpected fixture query');
      });
    });
  });
}

function project(row, projection) {
  if (!projection) return row;
  const result = { _id: row._id };
  for (const [key, expression] of Object.entries(projection)) {
    const value = field(row, key);
    if (expression === 1 && value !== undefined) {
      if (key.startsWith('record.')) (result.record ??= {})[key.slice(7)] = value;
      else result[key] = value;
    } else if (expression?.$cond) result[key] = Array.isArray(row.record.items) ? row.record.items.length : null;
  }
  return result;
}

export function counterBackend(snapshot, origin, { failCollection, onlyLegacy = false, noHistory = false, local = false, leasePosting = false, warrantyPosting = false, purchasePosting = false, recovery = false, production = false } = {}) {
  const documents = new Map(Object.entries(collections).map(([key, name]) => [name,
    new Map(snapshot[key].map((record, order) => [record.id, { _id: record.id, record, order,
      ...(key === 'sales' && { invoiceNumberKey: record.invoiceNumber.toLowerCase() }),
    }]))]));
  const root = { _id: 'shop', revision: snapshot.revision, schemaVersion: snapshot.schemaVersion, settings: snapshot.settings };
  documents.set('shop_settings', new Map([['shop', root]]));
  documents.set('checkout_requests', new Map());
  documents.set('warranty_claims', new Map());
  documents.set('warranty_verifications', new Map());
  documents.set('auth_audit', new Map());
  for (const name of ['supplier_purchases','supplier_returns','supplier_ledger','supplier_identity']) documents.set(name,new Map());
  documents.set('migration_records',new Map());
  documents.set('cloud_upload_receipts',new Map());
  documents.set('auth_setup',new Map());
  documents.set('auth_profiles', new Map(Object.values(profiles).map((profile) => [profile._id, {
    ...profile, shopId: 'shop', fullName: `QA ${profile.role}`, email: `${profile._id}@qa.example.invalid`,
  }])));
  const queries = [];
  let queue = Promise.resolve();
  let undo;
  const client = { withSession: (operation) => operation({
    withTransaction: (run) => {
      const attempt = queue.then(async () => {
        undo = [];
        try { return await run(); }
        catch (error) {
          for (const restore of undo.reverse()) restore();
          throw error;
        } finally { undo = undefined; }
      });
      queue = attempt.catch(() => {});
      return attempt;
    },
  }) };

  const db = { databaseName:'qa_restore_test', collection: (name) => {
    const rows = documents.get(name);
    assert.ok(rows, name);
    const select = (filter) => filter._id?.$in
      ? filter._id.$in.map((id) => rows.get(id)).filter((row) => row && matches(row,filter))
      : [...rows.values()].filter((row) => matches(row, filter));
    const sorted = (values, sort) => values.sort((a, b) => {
      for (const [key, direction] of Object.entries(sort)) {
        const left = scalar(field(a, key));
        const right = scalar(field(b, key));
        if (left !== right) return direction * (left < right ? -1 : 1);
      }
      return 0;
    });
    function put(id, value) {
      const previous = rows.get(id);
      undo?.push(() => previous ? rows.set(id, previous) : rows.delete(id));
      rows.set(id, value);
    }
    function updateOne(filter, update) {
      const previous = typeof filter._id === 'string' ? rows.get(filter._id) : select(filter)[0];
      if (!previous || !matches(previous, filter)) return { matchedCount: 0 };
      const replacement = { ...previous, ...(previous.record && { record: { ...previous.record } }) };
      for (const [key, value] of Object.entries(update.$set ?? {})) {
        if (key.startsWith('record.')) replacement.record[key.slice(7)] = value;
        else replacement[key] = value;
      }
      for (const [key, value] of Object.entries(update.$inc ?? {})) replacement[key] = (replacement[key] ?? 0) + value;
      for (const [key, value] of Object.entries(update.$max ?? {})) if (!replacement[key] || replacement[key] < value) replacement[key] = value;
      for (const key of Object.keys(update.$unset ?? {})) delete replacement[key];
      put(previous._id, replacement);
      return { matchedCount: 1 };
    }
    function insertOne(value) {
      if (rows.has(value._id)) throw Object.assign(new Error('duplicate fixture key'), { code: 11000 });
      if(value._id===undefined) value={...value,_id:'audit-'+rows.size};
      put(value._id,value);
    }
    return {
      countDocuments: (filter={}) => select(filter).length,
      findOne: (filter, options) => {
        const row = typeof filter._id === 'string' ? rows.get(filter._id) : sorted(select(filter), options?.sort ?? {})[0];
        return row && matches(row, filter) ? project(row, options?.projection) : undefined;
      },
      find: (filter, options) => {
        queries.push({ collection: name, filter });
        let sort = {}, limit = Infinity, skip=0, projection = options?.projection;
        const useCollation = options?.collation?.strength === 2 && typeof filter['record.serialNumber'] === 'string';
        const serial = useCollation ? new Intl.Collator(options.collation.locale, { sensitivity: 'accent' }) : undefined;
        const selected = () => serial ? [...rows.values()].filter((row) =>
          serial.compare(row.record.serialNumber, filter['record.serialNumber']) === 0) : select(filter);
        return {
          async *[Symbol.asyncIterator]() { yield* selected(); },
          sort(value) { sort = value; return this; },
          skip(value) { skip=value; return this; },
          limit(value) { limit = value; return this; },
          project(value) { projection = value; return this; },
          toArray: () => sorted(selected(), sort).slice(skip, skip+limit).map((row) => project(row, projection)),
        };
      },
      aggregate: (pipeline) => {
        queries.push({ collection: name, pipeline });
        return { toArray: () => pipeline.reduce((list, step) => {
          if (step.$group) {
            const found = new Map();
            for (const row of list) {
              const key = typeof step.$group._id==='string' ? field(row,step.$group._id.slice(1)) : step.$group._id;
              const result=found.get(key)??{_id:key};
              for (const [name,expression] of Object.entries(step.$group)) {
                if (name==='_id') continue;
                const value=typeof expression.$sum==='string'?field(row,expression.$sum.slice(1)):expression.$sum;
                result[name]=(result[name]??0)+Number(value??0);
              }
              found.set(key,result);
            }
            return [...found.values()];
          }
          if (step.$match) return list.filter((row) => matches(row, step.$match));
          if (step.$set) return list.map((row) => {
            const { input, onError } = step.$set.historyDate.$convert;
            const time = Date.parse(field(row, input.slice(1)));
            return { ...row, historyDate: Number.isFinite(time) ? new Date(time) : onError };
          });
          if (step.$sort) return sorted(list, step.$sort);
          if (step.$limit) return list.slice(0, step.$limit);
          if (step.$project) return list.map((row) => project(row, step.$project));
          throw new Error('Unexpected fixture aggregation');
        }, [...rows.values()]) };
      },
      updateOne, insertOne,
      insertMany(values) {
        if(name===failCollection) throw new Error('Synthetic restore interruption');
        for(const value of values) insertOne(BSON.deserialize(BSON.serialize(value)));
      },
      bulkWrite: (operations) => {
        if (name === failCollection) throw new Error('Synthetic transaction interruption');
        let matchedCount = 0;
        for (const operation of operations) {
          if (operation.insertOne) insertOne(operation.insertOne.document);
          else if (operation.updateOne) matchedCount += updateOne(operation.updateOne.filter, operation.updateOne.update).matchedCount;
          else if (operation.replaceOne) put(operation.replaceOne.filter._id, operation.replaceOne.replacement);
          else if (operation.deleteOne) {
            const id = operation.deleteOne.filter._id;
            const previous = rows.get(id);
            if (previous) undo?.push(() => rows.set(id, previous));
            rows.delete(id);
          } else throw new Error('Unexpected fixture bulk operation');
        }
        return { matchedCount };
      },
    };
  } };
  const handler = atlasHandler({ POS_PURCHASE_PRIVATE_KEY:'4'.repeat(64), POS_AUTH_MODE: 'firebase', POS_ALLOWED_ORIGIN: origin, HISTORY_CURSOR_SECRET: 'synthetic-counter-history-fixture',
    ...(production&&{VERCEL_ENV:'production'}),
    ...(recovery&&{POS_PURCHASE_PRIVATE_KEY:'ab12'.repeat(16),POS_RECOVERY_KEY:'cd34'.repeat(16),
      FIREBASE_PROJECT_ID:'synthetic-counter',MONGODB_DB:'qa_source'}),
  }, {
    local, testLeasePosting:leasePosting, testWarrantyPosting:warrantyPosting, testPurchasePosting:purchasePosting,
    identity: {
      getAdmin: () => ({ updateUser:async () => {}, revokeRefreshTokens:async () => {}, verifyIdToken: (token) => {
        const [header, payload] = token.split('.');
        const uid = header.startsWith('ey') ? JSON.parse(Buffer.from(payload, 'base64url')).sub : header;
        if (!Object.hasOwn(profiles, uid) && uid !== 'missing') throw Object.assign(new Error('fixture token'), { code: 'auth/invalid-id-token' });
        return { uid, email_verified: true, auth_time: 1_700_000_000 };
      } }),
      connect: () => ({ db, client }),
    },
  });
  return {
    documents, queries, db, client,
    async handle(req, res) {
      const action = req.headers['x-atlas-action'];
      if ((onlyLegacy && action?.startsWith('counter:v1:')) || (noHistory && action?.startsWith('history:v1:'))) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'action' }));
      }
      return handler(req, res);
    },
  };
}
