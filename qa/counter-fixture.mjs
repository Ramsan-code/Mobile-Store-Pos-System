import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { atlasHandler } from '../server/atlas/handler.mjs';
import { collections } from '../server/atlas/schema.mjs';

const seed = JSON.parse(await readFile(new URL('../docs/fixtures/practical-qa.json', import.meta.url), 'utf8'));
export const profiles = {
  owner: { _id: 'owner', role: 'admin', status: 'active' },
  manager: { _id: 'manager', role: 'manager', status: 'active' },
  cashier: { _id: 'cashier', role: 'cashier', status: 'active' },
  disabled: { _id: 'disabled', role: 'cashier', status: 'disabled' },
};

export function counterFixture({ sales = 0, catalog = 0, nameLength = 0 } = {}) {
  const snapshot = structuredClone(seed);
  const { id: productId, unitPrice, costPrice } = snapshot.products[0];
  const { invoiceBrand } = seed.sales[1];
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
function matches(row, filter) {
  return Object.entries(filter).every(([key, condition]) => {
    const value = field(row, key);
    if (condition === null || typeof condition !== 'object') return value === condition;
    if ('$in' in condition) return condition.$in.includes(value);
    if ('$gt' in condition) return value > condition.$gt;
    if ('$regex' in condition) return typeof value === 'string' && new RegExp(condition.$regex).test(value);
    throw new Error('Unexpected fixture query');
  });
}

export function counterBackend(snapshot, origin, { failCollection, onlyLegacy = false, local = false } = {}) {
  const documents = new Map(Object.entries(collections).map(([key, name]) => [name,
    new Map(snapshot[key].map((record, order) => [record.id, { _id: record.id, record, order }]))]));
  const root = { _id: 'shop', revision: snapshot.revision, schemaVersion: snapshot.schemaVersion, settings: snapshot.settings };
  documents.set('shop_settings', new Map([['shop', root]]));
  documents.set('checkout_requests', new Map());
  documents.set('auth_audit', new Map());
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

  const db = { collection: (name) => {
    const rows = documents.get(name);
    assert.ok(rows, name);
    const select = (filter) => filter._id?.$in
      ? filter._id.$in.map((id) => rows.get(id)).filter(Boolean)
      : [...rows.values()].filter((row) => matches(row, filter));
    const sorted = (values, sort) => values.sort((a, b) => {
      for (const [key, direction] of Object.entries(sort)) {
        const left = field(a, key);
        const right = field(b, key);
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
      for (const [key, value] of Object.entries(update.$inc ?? {})) replacement[key] += value;
      for (const [key, value] of Object.entries(update.$max ?? {})) if (!replacement[key] || replacement[key] < value) replacement[key] = value;
      put(previous._id, replacement);
      return { matchedCount: 1 };
    }
    function insertOne(value) {
      if (rows.has(value._id)) throw Object.assign(new Error('duplicate fixture key'), { code: 11000 });
      put(value._id ?? Symbol(), value);
    }
    return {
      countDocuments: () => rows.size,
      findOne: (filter, options) => typeof filter._id === 'string' ? rows.get(filter._id) :
        sorted(select(filter), options?.sort ?? {})[0],
      find: (filter) => {
        queries.push({ collection: name, filter });
        let sort = {}, limit = Infinity;
        return {
          sort(value) { sort = value; return this; },
          limit(value) { limit = value; return this; },
          toArray: () => sorted(select(filter), sort).slice(0, limit),
        };
      },
      updateOne, insertOne,
      bulkWrite: (operations) => {
        if (name === failCollection) throw new Error('Synthetic transaction interruption');
        let matchedCount = 0;
        for (const operation of operations) {
          if (operation.insertOne) insertOne(operation.insertOne.document);
          else if (operation.updateOne) matchedCount += updateOne(operation.updateOne.filter, operation.updateOne.update).matchedCount;
          else if (operation.replaceOne) put(operation.replaceOne.filter._id, operation.replaceOne.replacement);
          else throw new Error('Unexpected fixture bulk operation');
        }
        return { matchedCount };
      },
    };
  } };
  const handler = atlasHandler({ POS_AUTH_MODE: 'firebase', POS_ALLOWED_ORIGIN: origin }, {
    local,
    identity: {
      getAdmin: () => ({ verifyIdToken: (token) => {
        const [header, payload] = token.split('.');
        const uid = header.startsWith('ey') ? JSON.parse(Buffer.from(payload, 'base64url')).sub : header;
        if (!Object.hasOwn(profiles, uid) && uid !== 'missing') throw Object.assign(new Error('fixture token'), { code: 'auth/invalid-id-token' });
        return { uid, email_verified: true, auth_time: 1_700_000_000 };
      } }),
      connect: () => ({ db, client }),
    },
  });
  return {
    documents, queries,
    handle(req, res) {
      if (onlyLegacy && req.headers['x-atlas-action']?.startsWith('counter:v1:')) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'action' }));
      }
      return handler(req, res);
    },
  };
}
