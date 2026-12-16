import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { counterBackend, counterFixture } from '../../qa/counter-fixture.mjs';

const origin = 'https://counter.example.test';
const prefix = 'counter:v1:';
const productId = 'qa-cable';
const phoneId = 'qa-phone';
const limit = 1024 * 1024;

function command(revision, patch = {}) {
  return { revision, key: randomUUID(), lines: [{ productId, quantity: 1 }], method: 'Cash',
    customerId: '', paid: 1500, discount: 0, ...patch };
}

async function call(backend, action, input, actor = 'owner', headers = {}) {
  const body = input === undefined ? [] : [Buffer.from(JSON.stringify(input))];
  const req = Object.assign(Readable.from(body), {
    method: 'POST', socket: { remoteAddress: '127.0.0.1' },
    headers: { 'content-type': 'application/json', origin, 'x-atlas-action': action,
      ...(actor && { authorization: `Bearer ${actor}.test.token` }), ...headers },
  });
  const res = { writeHead(status) { this.status = status; }, end(raw) { this.json = JSON.parse(raw); this.bytes = Buffer.byteLength(raw); } };
  await backend.handle(req, res);
  return res;
}

describe('versioned counter contract', () => {
  it.each(['owner', 'manager', 'cashier'])('boots %s without returning or reading historical rows', async (actor) => {
    const backend = counterBackend(counterFixture({ sales: 100 }), origin);
    const res = await call(backend, prefix + 'bootstrap', undefined, actor);
    expect(res).toMatchObject({ status: 200, json: { version: 1, saleCount: 102 } });
    expect(Object.keys(res.json).sort()).toEqual(['revision', 'saleCount', 'schemaVersion', 'settings', 'version']);
    const page = await call(backend, prefix + 'page', { section: 'products', revision: res.json.revision }, actor);
    expect(page).toMatchObject({ status: 200, json: { records: expect.any(Array) } });
    expect(page.json.records[0].costPrice).toBe(actor === 'cashier' ? 0 : counterFixture().products[0].costPrice);
    const customers = await call(backend, prefix + 'page', { section: 'customers', revision: res.json.revision }, actor);
    if (actor === 'cashier') expect(customers.json.records.every((customer) => customer.email === '' && !customer.address)).toBe(true);
    expect(backend.queries.map((query) => query.collection)).toEqual(['products', 'customers']);
  });

  it('caps heavy catalog pages by bytes with stable revision and non-overlapping IDs', async () => {
    const backend = counterBackend(counterFixture({ catalog: 270, nameLength: 4900 }), origin);
    const { json: { revision } } = await call(backend, prefix + 'bootstrap');
    const ids = [];
    let after;
    do {
      const { status, bytes, json } = await call(backend, prefix + 'page', { section: 'products', revision, after });
      expect(status).toBe(200);
      expect(bytes).toBeLessThanOrEqual(limit);
      expect(json.records.length).toBeLessThanOrEqual(64);
      ids.push(...json.records.map(({ id }) => id));
      after = json.next;
    } while (after);
    expect(ids.length).toBe(273);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual([...ids].sort());
    expect((await call(backend, prefix + 'page', { section: 'products', revision: revision + 1 })).status).toBe(409);
    expect((await call(backend, prefix + 'page', { section: 'sales', revision })).status).toBe(422);
  });

  it.each([['Cash', 1500], ['Card', 1500], ['Credit', 500]])('commits %s and verifies receipt, balance and immutable history', async (method, paid) => {
    const fixture = counterFixture();
    const backend = counterBackend(fixture, origin);
    const customer = fixture.customers[1];
    const input = command(fixture.revision, { method, paid, customerId: method === 'Credit' ? customer.id : '' });
    const purchase = await call(backend, prefix + 'checkout', input, 'cashier');
    expect(purchase).toMatchObject({ status: 200, json: { version: 1, revision: fixture.revision + 1,
      sale: { amountPaid: paid, total: 1500, paymentMethod: method },
      changes: { products: [{ id: productId, stock: fixture.products[0].stock - 1 }] } } });
    expect(purchase.json).not.toHaveProperty('database');
    expect(purchase.json.sale.items[0]).not.toHaveProperty('unitCost');
    expect(backend.queries.filter(({ collection }) => collection === 'sales')).toHaveLength(1);
    expect(backend.queries.find(({ collection }) => collection === 'sales').filter['record.invoiceNumber']).toHaveProperty('$regex');
    const db = backend.documents;
    expect(db.get('sales').get(fixture.sales[0].id).record).toEqual(fixture.sales[0]);
    expect(db.get('payments').size).toBe(fixture.payments.length + 1);
    expect(db.get('stock_movements').size).toBe(fixture.stockMovements.length + 1);
    expect(db.get('audit_logs').size).toBe(fixture.auditLogs.length + 1);
    if (method === 'Credit') {
      expect(purchase.json.changes.customers).toEqual([{ id: customer.id, outstanding: customer.outstanding + 1000 }]);
    } else expect(purchase.json.changes.customers).toEqual([]);
    expect((await call(backend, prefix + 'lookup', { key: input.key }, 'cashier')).json).toMatchObject({
      sale: purchase.json.sale, changes: null,
    });
    expect((await call(backend, prefix + 'lookup', { key: input.key }, 'manager')).status).toBe(404);
    const replay = await call(backend, prefix + 'checkout', input, 'cashier');
    expect(replay.json).toMatchObject({ sale: purchase.json.sale, changes: null });
    expect(db.get('payments').size).toBe(fixture.payments.length + 1);
    expect((await call(backend, prefix + 'checkout', { ...input, discount: 1 }, 'cashier')).json.error).toBe('idempotency');
    expect((await call(backend, prefix + 'checkout', command(fixture.revision), 'cashier')).json.error).toBe('conflict');
  });

  it('keeps the persisted invoice sequence and order across old and new checkout clients', async () => {
    const fixture = counterFixture();
    const backend = counterBackend(fixture, origin);
    const legacy = await call(backend, 'checkout', command(fixture.revision));
    const next = await call(backend, prefix + 'checkout', command(fixture.revision + 1));
    expect(legacy.status).toBe(200);
    expect(legacy.json.database.sales.length).toBe(fixture.sales.length + 1);
    expect(next.status).toBe(200);
    const prefixLength = 'INV-20261216-'.length;
    expect(Number(next.json.sale.invoiceNumber.slice(prefixLength))).toBe(Number(legacy.json.sale.invoiceNumber.slice(prefixLength)) + 1);
    const legacyAfter = await call(backend, 'read');
    expect(legacyAfter.json.sales.at(-1)).toEqual(next.json.sale);
    expect(legacyAfter.json.payments.at(-1).saleId).toBe(next.json.sale.id);
  });

  it('allows only one concurrent sale of the same IMEI and refreshes current inventory', async () => {
    const fixture = counterFixture();
    const unit = fixture.stockUnits.find((row) => row.productId === phoneId && row.status === 'In stock');
    expect(unit?.id).toBeDefined();
    const backend = counterBackend(fixture, origin);
    const input = command(fixture.revision, { lines: [{ productId: phoneId, unitId: unit.id, quantity: 1 }], paid: 25000 });
    const [first, stale] = await Promise.all([
      call(backend, prefix + 'checkout', input, 'cashier'),
      call(backend, prefix + 'checkout', { ...input, key: randomUUID() }, 'manager'),
    ]);
    expect(first).toMatchObject({ status: 200, json: { changes: { stockUnits: [{ id: unit.id, status: 'Sold' }] } } });
    expect(stale).toMatchObject({ status: 409, json: { error: 'conflict' } });
    const current = await call(backend, prefix + 'bootstrap', undefined, 'manager');
    const page = await call(backend, prefix + 'page', { section: 'stockUnits', revision: current.json.revision }, 'manager');
    expect(page.json.records.some(({ id }) => id === unit.id)).toBe(false);
    const retry = await call(backend, prefix + 'checkout', { ...input, key: randomUUID(), revision: current.json.revision });
    expect(retry).toMatchObject({ status: 422, json: { error: 'stock' } });
    expect(backend.documents.get('sales').size).toBe(fixture.sales.length + 1);
  });

  it('rolls back a simulated interrupted ledger write and does not confirm its key', async () => {
    const fixture = counterFixture();
    const backend = counterBackend(fixture, origin, { failCollection: 'payments' });
    const input = command(fixture.revision);
    expect((await call(backend, prefix + 'checkout', input)).status).toBe(503);
    expect((await call(backend, prefix + 'lookup', { key: input.key })).status).toBe(404);
    expect(backend.documents.get('shop_settings').get('shop').revision).toBe(fixture.revision);
    expect(backend.documents.get('sales').size).toBe(fixture.sales.length);
    expect(backend.documents.get('products').get(productId).record.stock).toBe(fixture.products[0].stock);
  });

  it('denies unauthorized profiles and oversized commands before any write', async () => {
    const fixture = counterFixture();
    const backend = counterBackend(fixture, origin);
    for (const [actor, status] of [[null, 401], ['invalid', 401], ['disabled', 403], ['missing', 403]]) {
      expect((await call(backend, prefix + 'checkout', command(fixture.revision), actor)).status).toBe(status);
    }
    expect((await call(backend, prefix + 'checkout', command(fixture.revision), 'owner', { origin: 'https://other.example.test' })).status).toBe(403);
    expect((await call(backend, prefix + 'checkout', command(fixture.revision, { customerId: 'x'.repeat(262_144) }))).status).toBe(413);
    expect(backend.documents.get('checkout_requests').size).toBe(0);
  });

  it.each([0, 1800])('handles 250 lines with name length %i at the response budget', async (nameLength) => {
    const fixture = counterFixture({ catalog: 250, nameLength });
    const backend = counterBackend(fixture, origin);
    const purchase = await call(backend, prefix + 'checkout', command(fixture.revision, {
      lines: fixture.products.slice(-250).map(({ id }) => ({ productId: id, quantity: 1 })), paid: 250 * 1500,
    }));
    // Tamil names at 1,800 code units per line intentionally exceed the safe response budget.
    if (nameLength) {
      expect(purchase).toMatchObject({ status: 422, json: { error: 'size' } });
      expect(backend.documents.get('sales').size).toBe(fixture.sales.length);
      expect(backend.documents.get('checkout_requests').size).toBe(0);
    } else {
      expect(purchase.status).toBe(200);
      expect(purchase.bytes).toBeLessThanOrEqual(limit);
      expect(purchase.json.sale.items).toHaveLength(250);
    }
  });
});

describe('catalog hierarchy through the authenticated workspace API', () => {
  const child = { id: 'qa-cables', parentId: 'qa-accessories', en: 'Cables', ta: 'கம்பிகள்', order: 0, active: true };

  it('preserves IDs, permits Owner and Manager catalog writes, and lets a Cashier sell a child-category product', async () => {
    const fixture = counterFixture();
    const backend = counterBackend(fixture, origin);
    const { json: owner } = await call(backend, 'read');
    owner.categories.push(child);
    owner.products.find(({ id }) => id === productId).category = child.id;
    const created = await call(backend, 'save', owner);
    expect(created).toMatchObject({ status: 200, json: { categories: expect.arrayContaining([child]) } });
    expect(created.json.sales).toEqual(fixture.sales);
    expect(created.json.payments).toEqual(fixture.payments);

    const { json: manager } = await call(backend, 'read', undefined, 'manager');
    manager.categories.find(({ id }) => id === child.id).parentId = 'qa-phones';
    const moved = await call(backend, 'save', manager, 'manager');
    expect(moved).toMatchObject({ status: 200, json: {
      categories: expect.arrayContaining([{ ...child, parentId: 'qa-phones' }]),
      products: expect.arrayContaining([{ ...fixture.products.find(({ id }) => id === productId), category: child.id }]),
    } });

    const { json: cashier } = await call(backend, 'read', undefined, 'cashier');
    cashier.categories.find(({ id }) => id === child.id).active = false;
    expect(await call(backend, 'save', cashier, 'cashier')).toMatchObject({ status: 403, json: { error: 'forbidden' } });
    expect((await call(backend, 'save', cashier, null)).status).toBe(401);
    expect((await call(backend, prefix + 'page', { section: 'categories', revision: moved.json.revision }, 'cashier')).json.records)
      .toContainEqual({ ...child, parentId: 'qa-phones' });
    expect((await call(backend, prefix + 'checkout', command(moved.json.revision), 'cashier')).status).toBe(200);
  });

  it('rejects orphan, self, nested, duplicate, destructive and inactive assignments without committing', async () => {
    const fixture = counterFixture();
    fixture.categories.push(child);
    fixture.products.find(({ id }) => id === productId).category = child.id;
    const backend = counterBackend(fixture, origin);

    const changes = [
      (snapshot) => { snapshot.categories.at(-1).parentId = 'missing'; },
      (snapshot) => { snapshot.categories.at(-1).parentId = child.id; },
      (snapshot) => { snapshot.categories.find(({ id }) => id === child.parentId).parentId = child.id; },
      (snapshot) => { snapshot.categories.push({ ...child, id: 'grandchild', parentId: child.id }); },
      (snapshot) => { snapshot.categories.push({ ...child, id: 'duplicate', en: ' CABLES ' }); },
      (snapshot) => { snapshot.categories.find(({ id }) => id === child.parentId).active = false; },
      (snapshot) => { snapshot.categories.at(-1).active = false; },
      (snapshot) => { snapshot.categories.pop(); snapshot.products.find(({ id }) => id === productId).category = child.parentId; },
      (snapshot) => { snapshot.categories.push({ ...child, id: 'archived', en: 'Archived', ta: 'செயலற்றது', active: false });
        snapshot.products.find(({ id }) => id === productId).category = 'archived'; },
    ];
    for (const change of changes) {
      const { json: snapshot } = await call(backend, 'read');
      change(snapshot);
      expect((await call(backend, 'save', snapshot)).status).toBe(422);
    }
    const { json: original } = await call(backend, 'read');
    expect(original.revision).toBe(fixture.revision);
    expect(original.categories).toEqual(fixture.categories);
    expect(original.products).toEqual(fixture.products);

    original.categories.push({ ...child, id: 'same-name-other-parent', parentId: 'qa-phones' });
    expect((await call(backend, 'save', original)).status).toBe(200);
  });
});
