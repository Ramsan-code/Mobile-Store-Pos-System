import { Decimal128 } from 'mongodb';
import { createHash, randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { AtlasError } from './connection.mjs';
import { collections, minor, validateSnapshot, validateUpdate } from './schema.mjs';
import { checkout } from './checkout.mjs';

const moneyFields = new Set('monthlySalary creditLimit outstanding unitPrice costPrice unitCost lineTotal total subtotal discount amountPaid amount estimatedCost actualCost charge providerCost chargedAmount profit'.split(' '));
function transform(value, encode) {
  if (value instanceof Decimal128) return Number(value.toString());
  if (Array.isArray(value)) return value.map((row) => transform(row, encode));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, field]) => [key,
    encode && typeof field === 'number' && moneyFields.has(key)
      ? Decimal128.fromString((minor(field) / 100).toFixed(2)) : transform(field, encode)]));
}
const selectors = { products: ['barcode','sku'], stockUnits: ['imei'], users: ['username'], sales: ['invoiceNumber'] };
const txn = { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' }, readPreference: 'primary', timeoutMS: 12000 };
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export async function ensureCollections(db) {
  const names = ['shop_settings','migration_records','checkout_requests',...Object.values(collections)];
  for (const name of names) {
    const isRecord = Object.values(collections).includes(name);
    try {
      await db.createCollection(name, isRecord ? {
        validator: { $jsonSchema: { bsonType: 'object', required: ['_id','record','order'],
          properties: { _id: { bsonType: 'string' }, record: { bsonType: 'object', required: ['id'] }, order: { bsonType: ['int','long','double'] } } } },
      } : {});
    } catch (error) { if (error.code !== 48) throw error; }
  }
  for (const [key, fields] of Object.entries(selectors)) for (const field of fields) {
    await db.collection(collections[key]).createIndex({ [field + 'Key']: 1 }, {
      unique: true, partialFilterExpression: { [field + 'Key']: { $type: 'string' } },
    });
  }
  await db.collection('sales').createIndex({ 'record.soldAt': 1 });
  await db.collection('payments').createIndex({ 'record.customerId': 1, 'record.receivedAt': 1 });
  await db.collection('stock_movements').createIndex({ 'record.productId': 1, 'record.occurredAt': 1 });
}

export function atlasRepository({ client, db }) {
  const settings = db.collection('shop_settings');
  const requests = db.collection('checkout_requests');
  async function readSnapshot(session) {
    const root = await settings.findOne({ _id: 'shop' }, { session });
    if (!root) throw new AtlasError(404,'uninitialized');
    const result = { schemaVersion: root.schemaVersion, revision: root.revision, settings: transform(root.settings,false) };
    for (const [key, name] of Object.entries(collections)) {
      const rows = await db.collection(name).find({}, { session }).sort({ order: 1, _id: 1 }).toArray();
      result[key] = rows.map((row) => transform(row.record,false));
    }
    return result;
  }

  async function writeRecords(snapshot, before, session) {
    for (const [key, name] of Object.entries(collections)) {
      const old = new Map((before?.[key] ?? []).map((row,index) => [row.id,{ row,index }]));
      const operations = [];
      snapshot[key].forEach((row,order) => {
        const prior = old.get(row.id);
        old.delete(row.id);
        if (prior && prior.index === order && isDeepStrictEqual(prior.row,row)) return;
        const replacement = { _id: row.id, record: transform(row,true), order };
        for (const field of selectors[key] ?? []) {
          const value = row[field]?.trim().toLowerCase();
          if (value) replacement[field + 'Key'] = value;
        }
        operations.push({ replaceOne: { filter: { _id: row.id }, replacement, upsert: true } });
      });
      for (const id of old.keys()) operations.push({ deleteOne: { filter: { _id: id } } });
      if (operations.length) await db.collection(name).bulkWrite(operations,{ session, ordered: true });
    }
  }

  async function store(current, next, session, action) {
    const result = await settings.updateOne({ _id: 'shop', revision: current.revision }, {
      $inc: { revision: 1 }, $set: { settings: transform(next.settings,true), updatedAt: new Date() },
    }, { session });
    if (result.matchedCount !== 1) throw new AtlasError(409,'conflict');
    const saved = { ...next, revision: current.revision + 1,
      auditLogs: [...next.auditLogs, { id: randomUUID(), action, actor: 'development-owner', at: new Date().toISOString() }] };
    await writeRecords(saved,current,session);
    return saved;
  }

  const transaction = (run) => client.withSession((session) => session.withTransaction(() => run(session), txn));
  return {
    read: () => transaction(readSnapshot),
    lookupCheckout: (key) => transaction(async (session) => {
      if (typeof key !== 'string' || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(key)) throw new AtlasError(422,'checkout');
      const previous = await requests.findOne({ _id: key }, { session });
      if (!previous) throw new AtlasError(404,'checkout_unconfirmed');
      const database = await readSnapshot(session);
      return { database, sale: database.sales.find((sale) => sale.id === previous.saleId) };
    }),
    save: (snapshot) => transaction(async (session) => {
      const current = await readSnapshot(session);
      if (snapshot?.revision !== current.revision) throw new AtlasError(409,'conflict');
      validateUpdate(current,snapshot);
      return store(current,snapshot,session,'workspace_saved');
    }),
    checkout: (request) => transaction(async (session) => {
      const key = request?.key;
      if (typeof key !== 'string' || !/^[a-f\d-]{36}$/.test(key)) throw new AtlasError(422,'checkout');
      const current = await readSnapshot(session);
      const previous = await requests.findOne({ _id: key }, { session });
      const fingerprint = digest({ lines: request.lines, customerId: request.customerId, method: request.method, discount: request.discount, paid: request.paid });
      if (previous) {
        if (previous.fingerprint !== fingerprint) throw new AtlasError(409,'idempotency');
        return { database: current, sale: current.sales.find((sale) => sale.id === previous.saleId) };
      }
      if (request.revision !== current.revision) throw new AtlasError(409,'conflict');
      const { next, sale } = checkout(current,request);
      const database = await store(current,next,session,'checkout');
      await requests.insertOne({ _id: key, fingerprint, saleId: sale.id, createdAt: new Date() }, { session });
      return { database,sale };
    }),
    migrate: (snapshot) => transaction(async (session) => {
      validateSnapshot(snapshot,{migration:true});
      const fingerprint = digest(snapshot);
      const migrations = db.collection('migration_records');
      if (await migrations.findOne({ _id: fingerprint },{session})) return { applied: false };
      if (await settings.findOne({ _id: 'shop' },{session})) throw new AtlasError(409,'initialized');
      for (const name of Object.values(collections)) {
        if (await db.collection(name).findOne({}, { session, projection: { _id: 1 } })) throw new AtlasError(409,'initialized');
      }
      await settings.insertOne({ _id: 'shop', revision: snapshot.revision, schemaVersion: 4,
        settings: transform(snapshot.settings,true), updatedAt: new Date() },{session});
      await writeRecords(snapshot,null,session);
      const restored = await readSnapshot(session);
      if (!isDeepStrictEqual(restored,snapshot)) throw new AtlasError(500,'migration_verification');
      await migrations.insertOne({ _id: fingerprint, createdAt: new Date(),
        counts: Object.fromEntries(Object.keys(collections).map((key) => [key,snapshot[key].length])) },{session});
      return { applied: true };
    }),
  };
}
