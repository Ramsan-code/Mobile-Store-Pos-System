import { createRecovery } from './recovery.mjs';
import { purchaseActions,purchaseCollections,purchaseIndexes } from './purchases.mjs';
import { pricingFields } from '../../shared/checkout-pricing.mjs';
import { assertSupplierIdentifiersAvailable, warrantyActions, warrantyIndexes, claimCollection, verificationCollection } from './warranty.mjs';
import { Decimal128 } from 'mongodb';
import { createHash, randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { AtlasError } from './connection.mjs';
import { collections, minor, validateSnapshot, validateUpdate } from './schema.mjs';
import { accessVersion } from '../../shared/employee-access.mjs';
import { scopedFilter, scopedRow, scopedSale, scopedSettings, scopedUpdate, workspaceSections } from '../auth/scoped-workspace.mjs';
import { visibleWorkspace, visibleSale, authorizedUpdate } from '../auth/access.mjs';
import { ensureAuthIndexes, recordActivity } from '../auth/accounts.mjs';
import { leaseActions, leaseIndexes } from './leases.mjs';
import { financeActions, financeIndexes } from './finance.mjs';
import { historyQueries, historyIndexes } from './history.mjs';
import { catalogueQueries } from './catalogue.mjs';
import { checkout, checkoutInvoicePrefix, checkoutPricing, validateCheckoutRequest } from './checkout.mjs';

const moneyFields = new Set('monthlySalary creditLimit outstanding unitPrice creditPrice discountPrice costPrice unitCost lineTotal total subtotal discount amountPaid amount estimatedCost actualCost charge providerCost chargedAmount expectedCommission profit netAmount totalCost lossAmount minimumPrice referenceUnitPrice configuredUnitPrice manualDiscount productDiscount invoiceDiscount grossProfit'.split(' '));
function transform(value, encode) {
  if (value instanceof Decimal128) return Number(value.toString());
  if (Array.isArray(value)) return value.map((row) => transform(row, encode));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, field]) => [key,
    encode && key === 'lease' ? field : encode && typeof field === 'number' && moneyFields.has(key)
      ? Decimal128.fromString((minor(field) / 100).toFixed(2)) : transform(field, encode)]));
}
const selectors = { products: ['barcode','sku'], stockUnits: ['imei'], users: ['username'], sales: ['invoiceNumber'] };
const txn = { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' }, readPreference: 'primary', timeoutMS: 12000 };
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const checkoutKeyPattern = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/;
const counterCollections = new Set(['categories', 'products', 'stockUnits', 'customers', 'media']);
export const counterResponseLimit = 1024 * 1024;
function counterResponse(value) {
  if (Buffer.byteLength(JSON.stringify(value)) > counterResponseLimit) throw new AtlasError(422, 'size');
  return value;
}

const warrantyCollections={warrantyClaims:claimCollection,warrantyVerifications:verificationCollection};
const workspaceCollections = ['shop_settings', 'migration_records', 'checkout_requests', ...Object.values(collections),...Object.values(warrantyCollections)];
const firebaseCollections = ['auth_profiles', 'auth_setup', 'auth_audit', 'cloud_upload_receipts',...purchaseCollections];

export const recoveryCollections = [...workspaceCollections,...firebaseCollections];

export async function workspaceInitializationState(db, session) {
  const options = { session, projection: { _id: 1 } };
  if (await db.collection('shop_settings').findOne({ _id: 'shop' }, options)) return 'initialized';
  for (const name of [...workspaceCollections, 'cloud_upload_receipts']) {
    if (await db.collection(name).findOne({}, options)) return 'existing_data';
  }
  return 'empty';
}

export async function ensureCollections(db, { firebase = false } = {}) {
  const names = firebase ? [...workspaceCollections, ...firebaseCollections] : workspaceCollections;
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
  for(const [name,fields,index] of warrantyIndexes) await db.collection(name).createIndex(fields,{name:index});
  if (firebase) {
    for (const [name, fields, index, options] of historyIndexes) await db.collection(name).createIndex(fields, { ...options, name: index });
    for (const [name, field] of financeIndexes) await db.collection(name).createIndex({ ['record.'+field]: 1 }, { name: 'finance_'+field.replaceAll('.', '_') });
    for (const [name,fields,index] of leaseIndexes) await db.collection(name).createIndex(fields,{name:index});
    await db.collection('products').createIndex({ 'record.category':1, _id:1 },{name:'catalogue_category_page'});
    await db.collection('stock_units').createIndex({ 'record.productId':1, _id:1 },{name:'catalogue_product_units'});
    for (const [name,fields,index] of purchaseIndexes) await db.collection(name).createIndex(fields,{name:index});
    await ensureAuthIndexes(db);
  }
}

function checkoutView(database, sale, profile) {
  return profile ? { database: visibleWorkspace(database, profile.role), sale: visibleSale(sale, profile.role) } : { database, sale };
}

export function atlasRepository({ client, db }) {
  const settings = db.collection('shop_settings');
  const requests = db.collection('checkout_requests');
  async function readRoot(session) {
    const root = await settings.findOne({ _id: 'shop' }, { session });
    if (!root) throw new AtlasError(404,'uninitialized');
    return { schemaVersion: root.schemaVersion, revision: root.revision, settings: transform(root.settings,false) };
  }
  async function readSnapshot(session) {
    const result = await readRoot(session);
    for (const [key, name] of Object.entries(collections)) {
      const rows = await db.collection(name).find({}, { session }).sort({ order: 1, _id: 1 }).toArray();
      result[key] = rows.map((row) => transform(row.record,false));
    }
    return result;
  }

  async function readWarranty(snapshot,session,keys=Object.keys(warrantyCollections)){
    const result={...snapshot};
    for(const key of keys){
      const rows=await db.collection(warrantyCollections[key]).find({},{session}).sort({order:1,_id:1}).toArray();
      if(rows.length)result[key]=rows.map(({record})=>transform(record,false));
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

  async function advanceRevision(revision, session, nextSettings) {
    const result = await settings.updateOne({ _id: 'shop', revision }, {
      $inc: { revision: 1 }, $set: { updatedAt: new Date(), ...(nextSettings && { settings: transform(nextSettings,true) }) },
    }, { session });
    if (result.matchedCount !== 1) throw new AtlasError(409,'conflict');
  }

  async function store(current, next, session, actions, actor = 'development-owner') {
    await advanceRevision(current.revision, session, next.settings);
    const saved = { ...next, revision: current.revision + 1,
      auditLogs: [...next.auditLogs, ...actions.map((action) => ({ id: randomUUID(), action, actor, at: new Date().toISOString() }))] };
    await writeRecords(saved,current,session);
    return saved;
  }

  const transaction = (run, actor) => client.withSession((session) => session.withTransaction(async () => {
    if (actor?.shopId === 'shop' && actor.role !== 'admin') {
      const current = await db.collection('auth_profiles').findOne({ _id:actor._id, shopId:actor.shopId }, { session });
      if (!current || current.status !== 'active') throw new AtlasError(403,'account_disabled');
      if (current.role !== actor.role || accessVersion(current) !== accessVersion(actor)) throw new AtlasError(409,'profile_changed');
      // Serialize financial and business writes against an Owner changing this profile.
      await db.collection('auth_profiles').updateOne({ _id:actor._id }, { $inc:{ operationSequence:1 } }, { session });
    }
    return run(session);
  }, txn));

  async function scopeRoot(scope, profile, session) {
    const sections = workspaceSections(profile,scope);
    const root = await readRoot(session);
    return { ...root, settings:scopedSettings(root.settings,profile,scope), sections };
  }

  async function deliverPage(documents, revision, profile, scope, section) {
    const page = { version:1, revision, records:[], next:null };
    let budget = counterResponseLimit - 2048;
    for (const row of documents.slice(0,64)) {
      const record = scopedRow(section,transform(row.record,false),profile,scope);
      budget -= Buffer.byteLength(JSON.stringify(record)) + 1;
      if (budget < 0) break;
      page.records.push(record);
    }
    if (!page.records.length && documents.length) throw new AtlasError(422,'size');
    if (page.records.length < documents.length) page.next = documents[page.records.length-1]._id;
    return counterResponse(page);
  }

  async function saveWorkspace(snapshot,profile,session,scoped = false, minimumPriceReasons) {
    const current = await readSnapshot(session);
    if (snapshot?.revision !== current.revision) throw new AtlasError(409,'conflict');
    const verifyMedia = async (media) => {
      const receipt = await db.collection('cloud_upload_receipts').findOne({
        _id: media.cloudinaryPublicId, shopId: profile.shopId, purpose: media.purpose, secureUrl: media.secureUrl,
      }, { session });
      if (!receipt) throw new AtlasError(403,'forbidden');
    };
    const { next, actions } = scoped ? await scopedUpdate(current,snapshot,profile,verifyMedia)
      : profile ? await authorizedUpdate(current,snapshot,profile,verifyMedia) : { next:snapshot, actions:['workspace_saved'] };
    const before = new Map(current.products.map((row) => [row.id,row]));
    const retained = new Set(next.products.map((row) => row.id));
    if (current.products.some((row) => row.minimumPrice !== undefined && !retained.has(row.id))) {
      throw new AtlasError(422,'minimum_remove_first');
    }
    const priceEvents = [];
    next.products = next.products.map((row) => {
      const old = before.get(row.id);
      if (row.pricingVersion !== old?.pricingVersion) throw new AtlasError(409,'price_changed');
      if ((!old && row.minimumPrice === undefined) || !pricingFields.some((field) => old?.[field] !== row[field])) return row;
      const version = (old?.pricingVersion ?? 0) + 1;
      if (old?.minimumPrice !== row.minimumPrice) {
        if (profile && profile.role !== 'admin') throw new AtlasError(403,'forbidden');
        const reason = Object.hasOwn(minimumPriceReasons ?? {},row.id) ? minimumPriceReasons[row.id] : undefined;
        if (reason !== undefined && (typeof reason !== 'string' || reason.length > 240) ||
            old?.minimumPrice !== undefined && (row.minimumPrice === undefined || row.minimumPrice < old.minimumPrice) && !reason?.trim()) {
          throw new AtlasError(422,'minimum_reason');
        }
        priceEvents.push({ productId:row.id,productName:row.name,previous:old?.minimumPrice ?? null,
          minimum:row.minimumPrice ?? null,version,reason:reason?.trim() || null });
      }
      return { ...row,pricingVersion:version };
    });
    validateUpdate(current,next,{requireLegacyAdmin: !profile});
    await assertSupplierIdentifiersAvailable(db,current.stockUnits,next.stockUnits,session);
    if (profile) {
      for (const action of actions) await recordActivity(db, profile._id, action, 'shop', session);
      for (const key of ['products', 'categories', 'customers', 'employees', 'stockUnits']) {
        const updates = new Map(next[key].map((row) => [row.id, row]));
        for (const previous of current[key]) {
          const update = updates.get(previous.id);
          const action = !update ? 'record_deleted' : (previous.active === false) !== (update.active === false)
            ? update.active === false ? 'record_archived' : 'record_restored' : undefined;
          if (action) await recordActivity(db, profile._id, action, `${key}/${previous.id}`, session);
        }
      }
    }
    for (const event of priceEvents) await recordActivity(db,profile?._id ?? 'local-atlas-operator','minimum_price_changed',event.productId,session,event);
    const saved = await store(current,next,session,actions,profile?._id);
    return scoped ? { revision:saved.revision } : profile ? visibleWorkspace(saved,profile.role) : saved;
  }

  async function counterReceipt(sale, revision, profile, session, changes = null) {
    if (!sale) throw new AtlasError(404, 'checkout_unconfirmed');
    const logoId = sale.invoiceBrand?.logoId;
    const logo = logoId ? await db.collection('media').findOne({ _id: logoId }, { session }) : null;
    return counterResponse({
      version: 1, revision, sale: scopedSale(sale, profile, 'pos'),
      media: logo ? transform(logo.record, false) : null, changes,
    });
  }

  async function storedReceipt(previous, revision, profile, session) {
    const row = previous && await db.collection('sales').findOne({ _id: previous.saleId }, { session });
    return counterReceipt(row && transform(row.record, false), revision, profile, session);
  }

  async function checkoutRecords(name, ids, session) {
    if (!ids.length) return [];
    const rows = await db.collection(name).find({ _id: { $in: ids } }, { session }).toArray();
    return rows.map((row) => transform(row.record, false));
  }

  async function appendRecords(name, records, session) {
    if (!records.length) return;
    const collection = db.collection(name);
    const last = await collection.findOne({}, { session, sort: { order: -1, _id: -1 }, projection: { order: 1 } });
    const start = (last?.order ?? -1) + 1;
    await collection.bulkWrite(records.map((record, index) => ({
      insertOne: { document: {
        _id: record.id, order: start + index, record: purchaseCollections.includes(name) ? record : transform(record, true),
        ...(name === 'sales' && { invoiceNumberKey: record.invoiceNumber.toLowerCase() }),
        ...(name === 'stock_units' && record.imei && {imeiKey:record.imei}),
      } },
    })), { session, ordered: true });
  }

  async function updateCheckoutRecords(name, updates, field, session) {
    if (!updates.length) return;
    const result = await db.collection(name).bulkWrite(updates.map(({ id, [field]: value }) => ({
      updateOne: { filter: { _id: id }, update: { $set: { ['record.' + field]: transform({ [field]: value }, true)[field] } } },
    })), { session, ordered: true });
    if (result.matchedCount !== updates.length) throw new AtlasError(409, 'conflict');
  }

  async function checkoutCatalog(lines,session) {
    const products = await checkoutRecords('products',[...new Set(lines.map((line) => line.productId))],session);
    const categories = await checkoutRecords('categories',[...new Set(products.map((product) => product.category))],session);
    const parents = [...new Set(categories.flatMap(({parentId}) => parentId ? [parentId] : []))];
    categories.push(...await checkoutRecords('categories',parents,session));
    const stockUnits = await checkoutRecords('stock_units',[...new Set(lines.map((line) => line.unitId).filter(Boolean))],session);
    return { products,categories,stockUnits };
  }

  return {
    purchase:(...args)=>purchaseActions({db,transaction,readRoot,decode:(record)=>transform(record,false),encode:(record)=>transform(record,true),advanceRevision,appendRecords,updateCheckoutRecords,recordActivity,limitResponse:counterResponse})(...args),
    warranty:warrantyActions({db,transaction,readRoot,decode:(value)=>transform(value,false),encode:(value)=>transform(value,true),
      advanceRevision,appendRecords,updateCheckoutRecords,recordActivity}),
    lease: leaseActions({ db, transaction, readRoot, decode: (value) => transform(value,false),
      advanceRevision, appendRecords, updateCheckoutRecords, recordActivity }),
    finance: financeActions({ db, transaction, readRoot, decode: (value) => transform(value,false),
      encode: (value) => transform(value,true), advanceRevision, appendRecords, recordActivity }),
    history: historyQueries({ db, transaction, readRoot, decode: (value) => transform(value, false) }),
    catalogue: catalogueQueries({db,transaction,readRoot,decode:(record)=>transform(record,false),limitResponse:counterResponse}),
    scopeRoot: (scope,profile) => transaction(async (session) => counterResponse(await scopeRoot(scope,profile,session))),
    scopePage: (input,profile) => transaction(async (session) => {
      const { scope, section, revision, after } = input ?? {};
      const root = await scopeRoot(scope,profile,session);
      if (!root.sections.includes(section)) throw new AtlasError(403,'forbidden');
      if (!Number.isSafeInteger(revision) || (after !== undefined && (typeof after !== 'string' || !after || after.length > 150))) {
        throw new AtlasError(422,'invalid');
      }
      if (revision !== root.revision) throw new AtlasError(409,'conflict');
      const documents = await db.collection(collections[section]).find({
        ...scopedFilter(scope,section,root.settings), ...(after && { _id:{ $gt:after } }),
      },{ session }).sort({_id:1}).limit(65).toArray();
      return deliverPage(documents,revision,profile,scope,section);
    }),
    scopeSave: (input,profile) => transaction((session) => saveWorkspace(input,profile,session,true,input?.scope === 'products' && profile.role === 'admin' ? input.minimumPriceReasons : undefined),profile),
    counterBootstrap: (profile) => transaction(async (session) => {
      const root = await readRoot(session);
      return counterResponse({
      version: 1, ...root, settings:scopedSettings(root.settings,profile,'pos'),
      saleCount: await db.collection('sales').countDocuments({}, { session, hint: '_id_' }),
      });
    }),
    counterPage: (input, profile) => transaction(async (session) => {
      const { section, revision, after } = input ?? {};
      if (!counterCollections.has(section) || !Number.isSafeInteger(revision) ||
          (after !== undefined && (typeof after !== 'string' || !after || after.length > 150))) throw new AtlasError(422, 'invalid');
      const root = await readRoot(session);
      if (root.revision !== revision) throw new AtlasError(409, 'conflict');
      const filter = {
        ...scopedFilter('pos',section,root.settings),
        ...(after !== undefined && { _id: { $gt: after } }),
        ...(section === 'stockUnits' && { 'record.status': 'In stock' }),
        ...(section === 'products' && { 'record.active': true }),
      };
      const documents = await db.collection(collections[section]).find(filter, { session }).sort({ _id: 1 }).limit(65).toArray();
      return deliverPage(documents,revision,profile,'pos',section);
    }),
    counterLookup: (key, profile) => transaction(async (session) => {
      if (typeof key !== 'string' || !checkoutKeyPattern.test(key)) throw new AtlasError(422,'checkout');
      const previous = await requests.findOne({ _id: key }, { session });
      if (!previous || previous.actor !== profile._id) throw new AtlasError(404,'checkout_unconfirmed');
      return storedReceipt(previous, (await readRoot(session)).revision, profile, session);
    }),
    counterQuote: (input,profile) => transaction(async (session) => {
      if (!input || Object.keys(input).some((key) => !['revision','lines','billDiscount'].includes(key))) throw new AtlasError(422,'checkout');
      const command = { ...input,key:randomUUID(),customerId:'',method:'Cash' };
      validateCheckoutRequest(command);
      const root = await readRoot(session);
      const workspace = await checkoutCatalog(input.lines,session);
      if (input.revision !== root.revision) throw new AtlasError(409,'price_changed');
      return counterResponse(checkoutPricing(workspace,command,profile,{quote:true}));
    }),
    counterCheckout: (request, profile) => transaction(async (session) => {
      validateCheckoutRequest(request);
      const { key, lines, customerId, method, discount, paid, lossApprovalReason, billDiscount } = request;
      const fingerprint = digest({ lines, customerId, method, discount, paid, lossApprovalReason, billDiscount });
      const root = await readRoot(session);
      const previous = await requests.findOne({ _id: key }, { session });
      if (previous) {
        if (previous.actor !== profile._id || previous.fingerprint !== fingerprint) throw new AtlasError(409,'idempotency');
        return storedReceipt(previous, root.revision, profile, session);
      }
      if (request.revision !== root.revision) throw new AtlasError(409,lines.some((line) => line.pricingVersion !== undefined) ? 'price_changed' : 'conflict');
      const { products,categories,stockUnits } = await checkoutCatalog(lines,session);
      const customers = await checkoutRecords('customers', customerId ? [customerId] : [], session);
      const now = new Date();
      const invoices = await db.collection('sales').find({ 'record.invoiceNumber': { $regex: '^' + checkoutInvoicePrefix(now) } },
        { session, projection: { 'record.invoiceNumber': 1 } }).toArray();
      const sales = invoices.map(({ record }) => record);
      const { sale, next } = checkout({ ...root, products, categories, stockUnits, customers, sales, payments: [], stockMovements: [] }, request, now, profile);
      const changes = {
        products: next.products.filter((row, index) => row.stock !== products[index].stock).map(({ id, stock }) => ({ id, stock })),
        stockUnits: next.stockUnits.filter((row, index) => row.status !== stockUnits[index].status).map(({ id, status }) => ({ id, status })),
        customers: next.customers.filter((row, index) => row.outstanding !== customers[index].outstanding).map(({ id, outstanding }) => ({ id, outstanding })),
      };
      const response = await counterReceipt(sale, root.revision + 1, profile, session, changes);
      await advanceRevision(root.revision, session);
      await updateCheckoutRecords('products', changes.products, 'stock', session);
      await updateCheckoutRecords('stock_units', changes.stockUnits, 'status', session);
      await updateCheckoutRecords('customers', changes.customers, 'outstanding', session);
      await appendRecords('sales', [sale], session);
      await appendRecords('payments', next.payments, session);
      await appendRecords('stock_movements', next.stockMovements, session);
      await appendRecords('audit_logs', [{ id: randomUUID(), action: 'checkout', actor: profile._id, at: now.toISOString() }], session);
      if (sale.lossApproval) await recordActivity(db, profile._id, 'below_cost_sale_approved', sale.id, session, sale.lossApproval);
      await requests.insertOne({ _id: key, fingerprint, actor: profile._id, saleId: sale.id, createdAt: now }, { session });
      return response;
    },profile),
    read: (profile) => transaction(async (session) => {
      const database = await readSnapshot(session);
      return profile ? visibleWorkspace(database, profile.role) : database;
    }),
    backup: (profile,env={}) => transaction(async (session) => {
      // Include supplier-only edits made before the first purchase.
      const exists={session,projection:{_id:1}};
      if (await db.collection('supplier_purchases').findOne({},exists) ||
          await requests.findOne({_id:{$regex:'^supplier:'}},exists) ||
          await db.collection('supplier_ledger').findOne({},exists) ||
          await db.collection('supplier_identity').findOne({},exists) ||
          await db.collection('supplier_returns').findOne({},exists)) {
        const owner=await db.collection('auth_profiles').updateOne(
          {_id:profile._id,role:'admin',shopId:'shop',status:'active'},{$inc:{operationSequence:1}},{session});
        if (owner.matchedCount!==1) throw new AtlasError(403,'forbidden');
        await recordActivity(db,profile._id,'encrypted_recovery_issued','shop',session);
        return createRecovery(db,session,recoveryCollections,env);
      }
      const database = await readWarranty(await readSnapshot(session),session);
      await recordActivity(db, profile._id, 'backup_snapshot_issued', 'shop', session);
      return database;
    }),
    lookupCheckout: (key, profile) => transaction(async (session) => {
      if (typeof key !== 'string' || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(key)) throw new AtlasError(422,'checkout');
      const previous = await requests.findOne({ _id: key }, { session });
      if (!previous || (profile && previous.actor !== profile._id)) throw new AtlasError(404,'checkout_unconfirmed');
      const database = await readSnapshot(session);
      return checkoutView(database, database.sales.find((sale) => sale.id === previous.saleId), profile);
    }),
    save: (snapshot,profile,minimumPriceReasons) => transaction((session) => saveWorkspace(snapshot,profile,session,false,minimumPriceReasons),profile),
    checkout: (request, profile) => transaction(async (session) => {
      const key = request?.key;
      if (typeof key !== 'string' || !/^[a-f\d-]{36}$/.test(key)) throw new AtlasError(422,'checkout');
      const current = await readSnapshot(session);
      const previous = await requests.findOne({ _id: key }, { session });
      const fingerprint = digest({ lines: request.lines, customerId: request.customerId, method: request.method, discount: request.discount, paid: request.paid, lossApprovalReason: request.lossApprovalReason, billDiscount:request.billDiscount });
      if (previous) {
        if ((profile && previous.actor !== profile._id) || previous.fingerprint !== fingerprint) throw new AtlasError(409,'idempotency');
        return checkoutView(current, current.sales.find((sale) => sale.id === previous.saleId), profile);
      }
      if (request.revision !== current.revision) throw new AtlasError(409,'conflict');
      const { next, sale } = checkout(current,request, new Date(), profile);
      const database = await store(current,next,session,['checkout'],profile?._id);
      if (profile && sale.lossApproval) await recordActivity(db, profile._id, 'below_cost_sale_approved', sale.id, session, sale.lossApproval);
      await requests.insertOne({ _id: key, fingerprint, ...(profile ? { actor: profile._id } : {}), saleId: sale.id, createdAt: new Date() }, { session });
      return checkoutView(database, sale, profile);
    }),
    initializeEmpty: (shopSettings) => transaction(async (session) => {
      const state = await workspaceInitializationState(db, session);
      if (state === 'initialized') return { applied: false };
      if (state !== 'empty') throw new AtlasError(409, 'existing_data');
      const snapshot = {
        schemaVersion: 4,
        revision: 0,
        settings: shopSettings,
        ...Object.fromEntries(Object.keys(collections).map((key) => [key, []])),
      };
      validateSnapshot(snapshot, { requireLegacyAdmin: false });
      await settings.insertOne({
        _id: 'shop', schemaVersion: snapshot.schemaVersion, revision: snapshot.revision,
        settings: transform(shopSettings, true), updatedAt: new Date(),
      }, { session });
      if (!isDeepStrictEqual(await readSnapshot(session), snapshot)) {
        throw new AtlasError(500, 'initialization_verification');
      }
      return { applied: true };
    }),
    migrate: (snapshot) => transaction(async (session) => {
      validateSnapshot(snapshot,{migration:true});
      if(snapshot.stockUnits.some((unit)=>unit.purchaseId)||snapshot.stockMovements.some((move)=>move.purchaseId)) throw new AtlasError(409,'purchase_backup');
      const fingerprint = digest(snapshot);
      const migrations = db.collection('migration_records');
      if (await migrations.findOne({ _id: fingerprint },{session})) return { applied: false };
      if (await settings.findOne({ _id: 'shop' },{session})) throw new AtlasError(409,'initialized');
      for (const name of [...Object.values(collections),...Object.values(warrantyCollections),...purchaseCollections]) {
        if (await db.collection(name).findOne({}, { session, projection: { _id: 1 } })) throw new AtlasError(409,'initialized');
      }
      await settings.insertOne({ _id: 'shop', revision: snapshot.revision, schemaVersion: 4,
        settings: transform(snapshot.settings,true), updatedAt: new Date() },{session});
      await writeRecords(snapshot,null,session);
      for(const [key,name] of Object.entries(warrantyCollections))if(snapshot[key]?.length)await appendRecords(name,snapshot[key],session);
      const warrantyKeys=Object.keys(warrantyCollections).filter((key)=>Object.hasOwn(snapshot,key));
      const restored = await readWarranty(await readSnapshot(session),session,warrantyKeys);
      for(const key of warrantyKeys)restored[key]??=[];
      if (!isDeepStrictEqual(restored,snapshot)) throw new AtlasError(500,'migration_verification');
      await migrations.insertOne({ _id: fingerprint, createdAt: new Date(),
        counts: Object.fromEntries(Object.keys(collections).map((key) => [key,snapshot[key].length])) },{session});
      return { applied: true };
    }),
  };
}
