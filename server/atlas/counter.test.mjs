import { stickerDefaults } from '../../shared/sticker-settings.mjs';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { effectiveGrants } from '../../shared/employee-access.mjs';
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

async function openScope(backend, scope, actor) {
  const result = await call(backend,'workspace:v1:root',{scope},actor);
  expect(result.status).toBe(200);
  const { revision, sections } = result.json;
  const entries = await Promise.all(sections.map(async (section) => {
    const response = await call(backend,'workspace:v1:page',{scope,section,revision},actor);
    expect(response.status).toBe(200);
    return [section,response.json.records];
  }));
  return { revision,...Object.fromEntries(entries) };
}

async function saveScope(backend, scope, actor, baseline, next) {
  const changes = Object.fromEntries(Object.entries(next).filter(([key]) => key !== 'revision').map(([section,rows]) => {
    const originals = new Map(baseline[section].map((row) => [row.id,row]));
    const delta = rows.filter((row) => JSON.stringify(row) !== JSON.stringify(originals.get(row.id))).map((record) => ({id:record.id,record}));
    return [section,delta];
  }).filter(([,delta]) => delta.length));
  const result = await call(backend,'workspace:v1:save',{scope,revision:next.revision,changes},actor);
  if (result.status === 200) result.json = await openScope(backend,scope,actor);
  return result;
}

function grantDiscounts(backend,uid) {
  const profile = backend.documents.get('auth_profiles').get(uid);
  profile.access = {version:1,grants:[...effectiveGrants(profile),'pos.discount.bill','pos.discount.fixed']};
  profile.discountPolicy = {manual:true,maximumBps:4000};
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

    const prior = await openScope(backend,'products','manager');
    const manager = structuredClone(prior);
    manager.categories.find(({ id }) => id === child.id).parentId = 'qa-phones';
    const moved = await saveScope(backend,'products','manager',prior,manager);
    expect(moved).toMatchObject({ status:200,json:{
      categories:expect.arrayContaining([{...child,parentId:'qa-phones'}]),
      products:expect.arrayContaining([{...fixture.products.find(({id}) => id === productId),category:child.id}]),
    } });
    const cashier = {scope:'products',revision:moved.json.revision,changes:{categories:[{id:child.id,record:{...child,active:false}}]}};
    expect(await call(backend,'workspace:v1:save',cashier,'cashier')).toMatchObject({status:403,json:{error:'forbidden'}});
    expect((await call(backend,'workspace:v1:save',cashier,null)).status).toBe(401);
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

describe('configured selling prices', () => {
  it.each([
    [undefined, 1500, 50, 1450, 'Cash'],
    ['credit', 1600, 0, 1600, 'Card'],
    ['discount', 1400, 0, 1400, 'Cash'],
  ])('uses the authoritative preset %s and snapshots the actual paid price', async (priceType, unitPrice, discount, paid, method) => {
    const fixture = counterFixture();
    fixture.products[0].creditPrice = 1600;
    fixture.products[0].discountPrice = 1400;
    const backend = counterBackend(fixture, origin);
    grantDiscounts(backend,'cashier');
    const order = command(fixture.revision, { lines: [{ productId, quantity: 1, priceType }], paid, discount, method });
    const sale = await call(backend, prefix + 'checkout', order, 'cashier');
    expect(sale).toMatchObject({ status: 200, json: { sale: { items: [{ unitPrice }], total: paid, paymentMethod: method } } });
    expect(sale.json.sale.items[0].priceType).toBe(priceType);
    const workspace = (await call(backend, 'read')).json;
    expect(workspace.sales.at(-1).items[0].unitCost).toBe(1000);
    expect(workspace.products[0].stock).toBe(fixture.products[0].stock - 1);
    workspace.products[0].creditPrice = 1900;
    const edited = await call(backend, 'save', workspace);
    expect(edited.status).toBe(200);
    expect(edited.json.sales.at(-1)).toEqual(workspace.sales.at(-1));
    expect((await call(backend, prefix + 'checkout', order, 'cashier')).json.sale.items[0].unitPrice).toBe(unitPrice);
  });

  it('rejects stacked discounts, missing rates and submitted price overrides, and protects catalog writes', async () => {
    const fixture = counterFixture();
    fixture.products[0].discountPrice = 1400;
    const backend = counterBackend(fixture, origin);
    const line = { productId, quantity: 1 };
    for (const [input, error] of [
      [{ lines: [{ ...line, priceType: 'discount' }], paid: 1300, discount: 100 }, 'price_discount'],
      [{ lines: [{ ...line, priceType: 'credit' }] }, 'price'],
      [{ lines: [{ ...line, unitPrice: 1 }], paid: 1 }, 'checkout'],
    ]) {
      expect(await call(backend, prefix + 'checkout', command(fixture.revision, input), 'cashier'))
        .toMatchObject({ status: 422, json: { error } });
    }
    const staff = (await call(backend, 'read')).json;
    staff.products[0].discountPrice = 1;
    expect((await call(backend, 'save', staff, 'cashier')).status).toBe(403);
    const owner = (await call(backend, 'read')).json;
    owner.products[0].creditPrice = -1;
    expect((await call(backend, 'save', owner)).status).toBe(422);
    expect((await call(backend, 'read')).json.revision).toBe(fixture.revision);
  });
});

it('requires Owner confirmation for a below-cost order and audits the actual loss', async () => {
  const fixture = counterFixture();
  const backend = counterBackend(fixture, origin);
  grantDiscounts(backend,'cashier');
  grantDiscounts(backend,'manager');
  for (const actor of ['cashier', 'manager', 'owner']) {
    const belowCost = command(fixture.revision, { discount: 501, paid: 999,
      ...(actor !== 'owner' && { lossApprovalReason: 'Forged approval' }) });
    expect(await call(backend, prefix + 'checkout', belowCost, actor))
      .toMatchObject({ json: { error: 'loss_approval' } });
  }
  const confirmed = await call(backend, prefix + 'checkout',
    command(fixture.revision, { discount: 501, paid: 999, lossApprovalReason: 'Damaged packaging' }));
  expect(confirmed.status).toBe(200);
  expect(confirmed.json.sale.lossApproval).toMatchObject({
    at: confirmed.json.sale.soldAt, reason: 'Damaged packaging',
    lines: [{ productId, netAmount: 999, totalCost: 1000, lossAmount: 1 }],
  });
  expect([...backend.documents.get('auth_audit').values()].some((entry) => entry.action === 'below_cost_sale_approved')).toBe(true);
  const noLoss = await call(backend, prefix + 'checkout',
    command(confirmed.json.revision, { discount: 500, paid: 1000 }), 'cashier');
  expect(noLoss.status).toBe(200);
  expect(noLoss.json.sale).not.toHaveProperty('lossApproval');
});

it('configures reloads independently, preserves historical rates and records received commission only once', async () => {
  const fixture = counterFixture();
  const backend = counterBackend(fixture, origin);
  const { json: settings } = await call(backend, 'read');
  expect(settings.settings.reloadCommissions).toBeUndefined();
  const configs = { Dialog: { settlement: 'upfront', rateBps: 2500 },
    Mobitel: { settlement: 'deferred', rateBps: 5000 },
    Airtel: { settlement: 'manual', rateBps: 10000 }, Hutch: { rateBps: 150 } };
  const { json: cashier } = await call(backend, 'read');
  cashier.settings.reloadCommissions = configs;
  expect((await call(backend, 'save', cashier, 'cashier')).status).toBe(403);
  settings.settings.reloadCommissions = { Dialog: { ...configs.Dialog, rateBps: 10001 } };
  expect((await call(backend, 'save', settings)).status).toBe(422);
  settings.settings.reloadCommissions = configs;
  expect((await call(backend, 'save', settings)).status).toBe(200);
  const { json: orders } = await call(backend, 'read');
  const customer = orders.customers[1];
  const entries = [
    ['Dialog', 'upfront', 2500, 1, 1, 'Cash'],
    ['Mobitel', 'deferred', 5000, 1, 2, 'Credit'],
    ['Airtel', 'manual', 10000, 2, 1, 'Cash'],
    ['Hutch', undefined, undefined, undefined, 2, 'Cash'],
  ];
  orders.reloads.push(...entries.map(([provider, commissionMethod, commissionRateBps, expectedCommission, providerCost, paymentMethod], i) => ({
    id: 'test-reload-' + i, reference: 'TEST-' + i, provider, amount: 2, chargedAmount: 2,
    providerCost, profit: 2 - providerCost, paymentMethod, mobileNumber: '0770000000',
    status: 'Completed', createdAt: '2026-12-16T10:00:00.000Z',
    ...(commissionMethod && { commissionMethod, commissionRateBps, expectedCommission }),
    ...(paymentMethod === 'Credit' && { customerId: customer.id }),
  })));
  customer.outstanding += 2;
  orders.reloads.at(-4).providerCost = 2;
  expect((await call(backend, 'save', orders)).status).toBe(422);
  orders.reloads.at(-4).providerCost = 1;
  const posted = await call(backend, 'save', orders);
  expect(posted.status).toBe(200);
  expect(posted.json.incomes).toEqual(fixture.incomes);
  posted.json.settings.reloadCommissions.Mobitel.rateBps = 125;
  expect((await call(backend, 'save', posted.json)).status).toBe(200);
  const { json: next } = await call(backend, 'read');
  expect(next.reloads.find(({ id }) => id === 'test-reload-1').expectedCommission).toBe(1);
  const receipt = { id: 'reload-receipt', reloadId: 'test-reload-1', date: '2026-12-16', category: 'Reload commission',
    description: 'TEST-1', amount: 1, paymentMethod: 'Cash' };
  next.incomes.push(receipt);
  const received = await call(backend, 'save', next);
  expect(received.status).toBe(200);
  expect((await call(backend, 'save', next)).status).toBe(409);
  received.json.incomes.push({ ...receipt, id: 'duplicate-receipt' });
  expect((await call(backend, 'save', received.json)).status).toBe(422);
});

it('preserves repair intake details and the observed collection date', async () => {
  const { colomboRepairDay, collectionDeadline, collectionDaysLeft } = await import('../../shared/repair-dates.mjs');
  expect(colomboRepairDay(new Date('2026-12-31T18:30:00.000Z'))).toBe('2027-01-01');
  expect(collectionDeadline('2028-02-20')).toBe('2028-03-06');
  expect(collectionDaysLeft('2026-12-01', '2026-12-02')).toBe(-1);
  const fixture = counterFixture();
  const backend = counterBackend(fixture, origin);
  const day = colomboRepairDay();
  const initial = await openScope(backend,'repairs','cashier');
  const input = structuredClone(initial);
  const customer = input.customers[0];
  const repair = {
    id: 'test-repair', ticketNumber: 'QA-IN-01', customerId: customer.id, customerName: customer.name,
    customerPhone: customer.phone, device: 'Fixture phone', issue: 'Fixture repair', status: 'Received',
    receivedAt: day, dueDate: collectionDeadline(day), estimatedCost: 0, actualCost: 0, charge: 0, amountPaid: 0,
    notes: '', batteryReceived: true, memoryCardReceived: false, receivedAccessories: 'Synthetic pouch',
  };
  input.repairs.push(repair);
  expect((await saveScope(backend,'repairs','cashier',initial,input)).status).toBe(200);
  const prior = await openScope(backend,'repairs','manager');
  const manager = structuredClone(prior);
  const saved = manager.repairs.find(({ id }) => id === repair.id);
  expect(saved).toEqual(repair);
  saved.status = 'Collected';
  expect((await saveScope(backend,'repairs','manager',prior,manager)).status).toBe(422);
  saved.collectedOn = day;
  const collected = await saveScope(backend,'repairs','manager',prior,manager);
  expect(collected.status).toBe(200);
  expect(collected.json.repairs.find(({ id }) => id === repair.id).collectedOn).toBe(day);
  expect(collected.json.repairs.find(({ id }) => id === fixture.repairs[0]?.id)).toEqual(fixture.repairs[0]);
});

it('deducts consumed repair stock atomically and links an already billed part without deducting again', async () => {
  const fixture = counterFixture();
  const backend = counterBackend(fixture, origin);
  const { colomboRepairDay, collectionDeadline } = await import('../../shared/repair-dates.mjs');
  const receivedAt = colomboRepairDay();
  const empty = await openScope(backend,'repairs','manager');
  const workspace = structuredClone(empty);
  const customer = workspace.customers[1];
  const repairs = ['qa-open-repair', 'qa-billed-repair'].map((id) => ({
    id, ticketNumber: id, customerId: customer.id, customerName: customer.name, customerPhone: customer.phone,
    device: 'Fixture repair', issue: 'Testing parts', status: 'Received', receivedAt, dueDate: collectionDeadline(receivedAt),
    estimatedCost: 0, actualCost: 5, charge: 100, amountPaid: 0, notes: '',
  }));
  workspace.repairs.push(...repairs);
  expect((await saveScope(backend,'repairs','manager',empty,workspace)).status).toBe(200);
  const before = await openScope(backend,'repairs','manager');
  const staged = structuredClone(before);
  const repair = staged.repairs.find(({ id }) => id === repairs[0].id);
  const product = staged.products.find(({ id }) => id === productId);
  const startingStock = product.stock;
  const consumedAt = new Date().toISOString();
  const part = { id: 'qa-consumed', productId, productName: product.name, quantity: 2, unitCost: product.costPrice, consumedAt };
  repair.parts = [part];
  const move = { id: part.id, type: 'Repair part consumed', productId, repairId: repair.id, occurredAt: consumedAt, quantityChange: -2, note: repair.id };
  staged.stockMovements.push(move);
  product.stock -= 2;
  repair.actualCost += part.unitCost * 2;
  const invalid = structuredClone(staged);
  invalid.repairs.find(({ id }) => id === repair.id).parts[0].unitCost += 1;
  expect((await saveScope(backend,'repairs','manager',before,invalid)).status).toBe(422);
  const insufficient = structuredClone(staged);
  const oversized = insufficient.repairs.find(({ id }) => id === repair.id);
  oversized.parts[0].quantity = startingStock + 1;
  oversized.actualCost = 5 + part.unitCost * (startingStock + 1);
  insufficient.stockMovements.at(-1).quantityChange = -(startingStock + 1);
  insufficient.products.find(({ id }) => id === productId).stock = 0;
  expect((await saveScope(backend,'repairs','manager',before,insufficient)).status).toBe(422);
  const consumed = await saveScope(backend,'repairs','manager',before,staged);
  expect(consumed.status).toBe(200);
  expect((await saveScope(backend,'repairs','manager',before,staged)).status).toBe(409);
  expect(consumed.json.products.find(({ id }) => id === productId).stock).toBe(startingStock - 2);
  const sold = await call(backend, prefix + 'checkout', command(consumed.json.revision, { customerId: customer.id }), 'cashier');
  expect(sold.status).toBe(200);
  const base = await openScope(backend,'repairs','manager');
  const link = structuredClone(base);
  const billed = link.repairs.find(({ id }) => id === repairs[1].id);
  billed.parts = [{ ...part, id: 'qa-linked-part', saleId: sold.json.sale.id, quantity: 1, unitCost: 0 }];
  const linked = await saveScope(backend,'repairs','manager',base,link);
  expect(linked.status).toBe(200);
  expect(linked.json.products.find(({ id }) => id === productId).stock).toBe(startingStock - 3);
  expect(linked.json.repairs.find(({ id }) => id === billed.id)).toMatchObject({ actualCost: 5, charge: 100 });
  const duplicated = structuredClone(linked.json);
  const duplicate = duplicated.repairs.find(({ id }) => id === billed.id);
  duplicate.parts.push({ ...billed.parts[0], id: 'qa-other-link' });
  expect((await saveScope(backend,'repairs','manager',linked.json,duplicated)).status).toBe(422);
  const cashier = await openScope(backend,'repairs','cashier');
  expect(cashier.repairs.find(({ id }) => id === repair.id)).not.toHaveProperty('parts');
});

it('restricts shop sticker defaults to Owner and preserves decimal measurements', async()=>{
  const backend=counterBackend(counterFixture(),origin);
  const {json:workspace}=await call(backend,'read');
  const sticker={...stickerDefaults,width:30.5,height:15.25,offsetX:-.5,dpi:300,moduleWidth:.17};
  workspace.settings.sticker=sticker;
  expect((await call(backend,'save',workspace,'cashier')).status).toBe(403);
  workspace.settings.sticker={...sticker,offsetX:2};
  expect((await call(backend,'save',workspace)).status).toBe(422);
  workspace.settings.sticker=sticker;
  expect((await call(backend,'save',workspace)).status).toBe(200);
  const next=(await call(backend,'read')).json;
  expect(next.settings.sticker).toEqual(sticker);
  expect(next.products).toEqual(workspace.products);
  expect(next.sales).toEqual(workspace.sales);
});
