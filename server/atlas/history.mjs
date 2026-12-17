import { createHmac, timingSafeEqual } from 'node:crypto';
import { hasAccess, accessVersion } from '../../shared/employee-access.mjs';
import { scopedSale, scopedSettings } from '../auth/scoped-workspace.mjs';
import { requireAccess } from '../auth/identity.mjs';
import { AtlasError } from './connection.mjs';

const budget = 1024 ** 2;
const pageLimit = 64;
const epoch = new Date(0);
const colomboDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' });
const dayMillis = 86_400_000;
const reject = (code = 'invalid', status = 422) => { throw new AtlasError(status, code); };
const literal = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const regex = (value, exact = false) => ({ $regex: exact ? '^' + literal(value) + '$' : literal(value), $options: 'i' });
function text(value, max = 150) {
  if (typeof value !== 'string' || !value.trim() || value.length > max || /[\x00-\x1f]/.test(value)) reject();
  return value.trim();
}
function shopDay(value, end = false) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) reject('history_date');
  const midnight = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(+midnight) || midnight.toISOString().slice(0, 10) !== value) reject('history_date');
  const target = new Date(+midnight + (end ? dayMillis : 0));
  const day = target.getUTCFullYear() * 10_000 + (target.getUTCMonth() + 1) * 100 + target.getUTCDate();
  let before = +target - dayMillis;
  let after = +target + dayMillis;
  while (after - before > 1) {
    const middle = Math.floor((before + after) / 2);
    const parts = Object.fromEntries(colomboDate.formatToParts(new Date(middle)).map(({ type, value }) => [type, value]));
    if (Number(parts.year) * 10_000 + Number(parts.month) * 100 + Number(parts.day) < day) before = middle;
    else after = middle;
  }
  return new Date(after);
}
function shape(input, fields) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some((key) => !fields.includes(key))) reject();
}
function pageSize(limit = 30) {
  if (!Number.isInteger(limit) || limit < 1 || limit > pageLimit) reject('history_limit');
  return limit;
}
function cursorCodec(secret, identity) {
  const sign = (payload) => createHmac('sha256', secret).update('pos-history:v1\n' + identity + '\n' + payload).digest('base64url');
  return {
    encode(value) {
      const payload = Buffer.from(JSON.stringify(value)).toString('base64url');
      return payload + '.' + sign(payload);
    },
    decode(value) {
      if (typeof value !== 'string' || value.length > 1500 || !/^[a-z\d_-]+\.[a-z\d_-]{43}$/i.test(value)) reject('history_cursor');
      const [payload, signature] = value.split('.');
      if (!timingSafeEqual(Buffer.from(signature), Buffer.from(sign(payload)))) reject('history_cursor');
      try { return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); }
      catch { return reject('history_cursor'); }
    },
  };
}
function fit(value) {
  if (Buffer.byteLength(JSON.stringify(value)) > budget) reject('size');
  return value;
}
const saleFields = ['id', 'invoiceNumber', 'soldAt', 'customerName', 'customerId', 'subtotal', 'discount', 'total', 'amountPaid', 'paymentMethod'];
const paymentFields = ['id', 'saleId', 'customerId', 'amount', 'method', 'kind', 'receivedAt'];
const unitFields = ['id', 'productId', 'imei', 'serialNumber', 'status', 'receivedAt'];
const fieldsFrom = (fields) => Object.fromEntries(fields.map((key) => ['record.' + key, 1]));
const permissions = { session: 'page.invoices', sales: 'page.invoices', invoice: 'page.invoices', payments: 'customers.credit', customers: 'page.customers', units: 'page.inventory' };
const serialCollation = { locale: 'en', strength: 2 };

export const historyIndexes = [
  ['sales', { 'record.customerId': 1, 'record.soldAt': -1, _id: -1 }, 'history_sales_customer_date'],
  ['sales', { 'record.items.imei': 1 }, 'history_sale_imei'],
  ['sales', { 'record.items.unitId': 1 }, 'history_sale_unit'],
  ['payments', { 'record.saleId': 1, 'record.receivedAt': -1, _id: -1 }, 'history_payment_sale_date'],
  ['stock_units', { 'record.imei': 1 }, 'history_unit_imei'],
  ['stock_units', { 'record.serialNumber': 1 }, 'history_unit_serial', { collation: serialCollation }],
];

export function historyQueries({ db, transaction, readRoot, decode }) {
  const options = (session) => ({ session, collation: { locale: 'simple' } });
  async function findInvoice(value, session) {
    const collection = db.collection('sales');
    return await collection.findOne({ invoiceNumberKey: { $eq: value.toLowerCase(), $type: 'string' } }, options(session))
      ?? await collection.findOne({ _id: value }, options(session))
      ?? await collection.findOne({ 'record.invoiceNumber': regex(value, true) }, options(session));
  }

  async function serialUnits(serial, session) {
    const units = await db.collection('stock_units').find({ 'record.serialNumber': serial }, {
      session, collation: serialCollation, projection: { _id: 1 },
    }).limit(pageLimit + 1).toArray();
    if (units.length > pageLimit) reject('size');
    return units.map(({ _id }) => _id);
  }

  async function invoice(input, profile, session, root) {
    shape(input, ['invoice']);
    const row = await findInvoice(text(input.invoice), session);
    if (!row) reject('invoice_missing', 404);
    const sale = scopedSale(decode(row.record), profile, 'invoices');
    const legacyBrand = sale.invoiceBrand ? undefined : root.settings.legacyInvoice;
    const logoId = (sale.invoiceBrand ?? legacyBrand)?.logoId;
    const logo = logoId ? await db.collection('media').findOne({ _id: logoId }, { session }) : null;
    const unitIds = [...new Set((sale.items ?? []).map((item) => item.unitId).filter(Boolean))];
    const units = unitIds.length ? await db.collection('stock_units').find({ _id: { $in: unitIds } }, {
      session, projection: fieldsFrom(['id', 'serialNumber', 'imei']),
    }).toArray() : [];
    const canReadLedger = hasAccess(profile,'customers.credit');
    const customer = canReadLedger && sale.customerId ? await db.collection('customers').findOne({ _id: sale.customerId }, { session }) : null;
    return fit({ version: 1, sale, media: logo ? decode(logo.record) : null, legacyBrand,
      units: units.map(({ record: { id, imei, serialNumber } }) => ({ id, imei, serialNumber })),
      customer: customer ? decode(customer.record) : null,
      balanceAtSale: Math.max(0, Math.round(sale.total * 100) - Math.round(sale.amountPaid * 100)) / 100,
    });
  }

  async function page(kind, input, profile, session, root, secret) {
    const { cursor, limit, ...filters } = input;
    const size = pageSize(limit);
    const signatureFilters = Object.entries(filters).sort(([a], [b]) => a.localeCompare(b));
    const codec = cursorCodec(secret, JSON.stringify([profile._id, profile.shopId, profile.role, accessVersion(profile), kind, signatureFilters]));
    const anchor = cursor === undefined ? null : codec.decode(cursor);
    if (anchor && anchor[0] !== root.revision) reject('history_changed', 409);
    const matches = [];
    let collection, date, projection;
    if (kind === 'sales' || kind === 'payments') {
      const sales = kind === 'sales';
      shape(filters, ['from', 'to', 'customerId', 'method', ...(sales ? ['query', 'imei', 'serial'] : ['saleId'])]);
      collection = kind;
      date = sales ? 'soldAt' : 'receivedAt';
      projection = fieldsFrom(sales ? saleFields : paymentFields);
      if (sales) projection.lineCount = { $cond: [{ $isArray: '$record.items' }, { $size: '$record.items' }, null] };
      if (filters.customerId !== undefined) {
        const customerId = text(filters.customerId);
        if (sales && !hasAccess(profile,'customers.credit')) reject('forbidden', 403);
        if (sales) {
          const customer = await db.collection('customers').findOne({ _id: customerId }, { session });
          matches.push({ $or: [{ 'record.customerId': customerId }, ...(customer ? [
            { 'record.customerId': { $exists: false }, 'record.customerName': customer.record.name },
          ] : [])] });
        } else matches.push({ 'record.customerId': customerId });
      }
      if (filters.method !== undefined) {
        if (!(sales ? ['Cash','Card','Credit','Lease'] : ['Cash','Card','Bank transfer']).includes(filters.method)) reject();
        matches.push({ [sales ? 'record.paymentMethod' : 'record.method']: filters.method });
      }
      if (sales && filters.query !== undefined) {
        const value = regex(text(filters.query, 120));
        matches.push({ $or: ['invoiceNumber', 'customerName', 'items.imei'].map((field) => ({ ['record.' + field]: value })) });
      }
      if (sales && filters.imei !== undefined) {
        const imei = text(filters.imei, 16);
        if (!/^\d{14,16}$/.test(imei)) reject();
        matches.push({ 'record.items.imei': imei });
      }
      if (sales && filters.serial !== undefined) {
        requireAccess(profile, 'page.inventory');
        matches.push({ 'record.items.unitId': { $in: await serialUnits(text(filters.serial), session) } });
      }
      if (!sales && filters.saleId !== undefined) matches.push({ 'record.saleId': text(filters.saleId) });
    } else if (kind === 'customers') {
      shape(filters, ['query']);
      collection = 'customers';
      projection = fieldsFrom(['id', 'name', 'phone', 'email', 'creditLimit', 'outstanding']);
      if (filters.query !== undefined) {
        const value = regex(text(filters.query, 120));
        matches.push({ $or: ['id', 'name', 'phone', 'email'].map((field) => ({ ['record.' + field]: value })) });
      }
    } else {
      shape(filters, ['query']);
      collection = 'stock_units';
      const query = text(filters.query);
      // Serial numbers can be numeric, so an exact numeric search can match either identifier.
      matches.push({ $or: [{ 'record.imei': query }, { _id: { $in: await serialUnits(query, session) } }] });
      projection = fieldsFrom(unitFields);
    }

    const pipeline = matches.length ? [{ $match: { $and: matches } }] : [];
    if (date) {
      pipeline.push({ $set: { historyDate: { $convert: { input: '$record.' + date, to: 'date', onError: epoch, onNull: epoch } } } });
      const lower = filters.from === undefined ? undefined : shopDay(filters.from);
      const upper = filters.to === undefined ? undefined : shopDay(filters.to, true);
      if (lower && upper && lower >= upper) reject('history_date');
      if (lower || upper) pipeline.push({ $match: { historyDate: { ...(lower && { $gte: lower }), ...(upper && { $lt: upper }) } } });
      if (anchor) {
        const time = new Date(anchor[1]);
        pipeline.push({ $match: { $or: [{ historyDate: { $lt: time } }, { historyDate: time, _id: { $lt: anchor[2] } }] } });
      }
    } else if (anchor) pipeline.push({ $match: { _id: { $gt: anchor[2] } } });
    if (date) pipeline.push({ $project: { ...projection, historyDate: 1 } });
    pipeline.push({ $sort: date ? { historyDate: -1, _id: -1 } : { _id: 1 } }, { $limit: size + 1 });
    if (!date) pipeline.push({ $project: projection });

    const rows = await db.collection(collection).aggregate(pipeline, options(session)).toArray();
    const response = { version: 1, revision: root.revision, records: [], next: null };
    let bytesLeft = budget - 4096;
    for (const row of rows.slice(0, size)) {
      const record = decode(row.record);
      if (kind === 'customers' && !hasAccess(profile,'customers.credit')) { delete record.creditLimit; delete record.outstanding; }
      if (kind === 'sales') record.lineCount = row.lineCount;
      bytesLeft -= Buffer.byteLength(JSON.stringify(record)) + 1;
      if (bytesLeft < 0) break;
      response.records.push(record);
    }
    if (rows.length && !response.records.length) reject('size');
    if (response.records.length < rows.length) {
      const last = rows[response.records.length - 1];
      response.next = codec.encode([root.revision, date ? last.historyDate.toISOString() : null, last._id]);
    }
    return fit(response);
  }

  return (kind, input, profile, secret) => {
    if (!Object.hasOwn(permissions, kind)) reject('action', 400);
    requireAccess(profile, permissions[kind]);
    if (!secret) reject('configuration', 503);
    if (!input || typeof input !== 'object' || Array.isArray(input)) reject();
    return transaction(async (session) => {
      const root = await readRoot(session);
      if (kind === 'session') {
        shape(input, []);
        const logoId = root.settings.branding.logoId;
        const logo = logoId ? await db.collection('media').findOne({ _id: logoId }, { session }) : null;
        return fit({ version: 1, ...root, settings: scopedSettings(root.settings,profile,'invoices'), media: logo ? [decode(logo.record)] : [] });
      }
      return kind === 'invoice' ? invoice(input, profile, session, root) : page(kind, input, profile, session, root, secret);
    });
  };
}
