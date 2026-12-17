import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { counterBackend, counterFixture } from '../../qa/counter-fixture.mjs';

const origin = 'https://crud.example.test';
const productId = 'qa-zero';
const phoneId = 'qa-phone';
const unitId = 'qa-unit-1';
const customerId = 'qa-unused-customer';
const categoryId = 'qa-unused-category';

function fixture() {
  const snapshot = counterFixture();
  snapshot.customers.push({ id: customerId, name: 'QA Unused', email: '', phone: '', creditLimit: 0, outstanding: 0 });
  snapshot.categories.push({ id: categoryId, en: 'Unused', ta: 'பயன்பாடு இல்லை', active: true, order: 4 });
  snapshot.products.find((row) => row.id === productId).imageId = 'qa-unused-photo';
  snapshot.media.push({ id: 'qa-unused-photo', storageKey: 'qa-unused-photo', storageProvider: 'local',
    fileName: 'sample.png', mimeType: 'image/png', purpose: 'product', size: 1, createdAt: '', updatedAt: '' });
  return snapshot;
}

async function call(backend, action, input, actor = 'owner') {
  const req = Object.assign(Readable.from(input === undefined ? [] : [Buffer.from(JSON.stringify(input))]), {
    method: 'POST', socket: { remoteAddress: '127.0.0.1' },
    headers: { origin, 'content-type': 'application/json', 'x-atlas-action': action,
      ...(actor && { authorization: `Bearer ${actor}.fixture.token` }) },
  });
  const response = { writeHead(status) { this.status = status; }, end(value) { this.json = JSON.parse(value); } };
  await backend.handle(req, response);
  return response;
}

const without = (rows, id) => rows.filter((row) => row.id !== id);

function removeUnit(snapshot, addMovement = true) {
  return {
    ...snapshot,
    products: snapshot.products.map((row) => row.id === phoneId ? { ...row, stock: row.stock - 1 } : row),
    stockUnits: without(snapshot.stockUnits, unitId),
    stockMovements: addMovement ? [...snapshot.stockMovements, {
      id: 'qa-removal-movement', productId: phoneId, unitId, quantityChange: -1,
      type: 'Stock removed', note: 'QA only', occurredAt: '2026-12-16T01:00:00.000Z',
    }] : snapshot.stockMovements,
  };
}

describe('safe record removal through the authenticated save API', () => {
  it('deletes independent unused records, retains their photo and history, and rejects a replay', async () => {
    const backend = counterBackend(fixture(), origin);
    const old = (await call(backend,'read')).json;
    const patch = {scope:'products',revision:old.revision,changes:{
      categories:[{id:categoryId,record:null}],products:[{id:productId,record:null}],
    }};
    expect((await call(backend,'workspace:v1:save',patch,'manager')).status).toBe(200);
    expect((await call(backend,'workspace:v1:save',{scope:'customers',revision:old.revision+1,
      changes:{customers:[{id:customerId,record:null}]}},'manager')).status).toBe(200);
    const view = (await call(backend,'read')).json;
    expect(view).toMatchObject({customers:without(old.customers,customerId),categories:without(old.categories,categoryId),
      products:without(old.products,productId),sales:old.sales,stockMovements:old.stockMovements,payments:old.payments,media:old.media});
    expect([...backend.documents.get('auth_audit').values()].filter(({ action }) => action === 'record_deleted').map(({ target }) => target).sort())
      .toEqual([`categories/${categoryId}`, `customers/${customerId}`, `products/${productId}`]);
    expect(await call(backend,'workspace:v1:save',patch,'manager')).toMatchObject({ status: 409, json: { error: 'conflict' } });
  });

  it('rejects unauthorized, malformed, historical and dependency-removing writes', async () => {
    const backend = counterBackend(fixture(), origin);
    expect(await call(backend,'workspace:v1:save',{scope:'customers',revision:0,changes:{
      customers:[{id:customerId,record:null}],
    }},'cashier')).toMatchObject({status:403});
    expect(await call(backend, 'save', {}, null)).toMatchObject({ status: 401 });
    const old = (await call(backend, 'read')).json;
    for (const patch of [
      { customers: without(old.customers, 'qa-customer-cash') },
      { customers: without(old.customers, 'qa-customer-credit') },
      { products: without(old.products, 'qa-cable') },
      { categories: without(old.categories, 'qa-accessories'), products: without(old.products, productId) },
      { payments: [] }, { expenses: [] }, { employees: [] },
      { products: [...old.products, { ...old.products[0], id: '' }] },
    ]) {
      expect((await call(backend, 'save', { ...old, ...patch })).status).toBe(422);
    }
    expect((await call(backend, 'save', { ...old, sales: old.sales.slice(1) })).status).toBe(403);
    expect((await call(backend, 'read')).json).toEqual(old);
  });

  it('requires a matching inventory movement and rolls back a failed transaction', async () => {
    const oldFixture = fixture();
    const backend = counterBackend(oldFixture, origin);
    const old = (await call(backend, 'read')).json;
    expect(await call(backend, 'save', removeUnit(old, false))).toMatchObject({ status: 422, json: { error: 'stock' } });
    expect((await call(backend, 'save', removeUnit(old))).json).toMatchObject({
      products: expect.arrayContaining([expect.objectContaining({ id: phoneId, stock: 1 })]),
      stockUnits: without(old.stockUnits, unitId),
      sales: old.sales, payments: old.payments,
    });
    const rollback = counterBackend(oldFixture, origin, { failCollection: 'stock_movements' });
    const snapshot = (await call(rollback, 'read')).json;
    expect((await call(rollback, 'save', removeUnit(snapshot))).status).toBe(503);
    expect((await call(rollback, 'read')).json).toEqual(snapshot);
    const reserved = fixture();
    reserved.stockUnits[0].status = 'Reserved';
    reserved.products.find((row) => row.id === phoneId).stock = 1;
    const protectedBackend = counterBackend(reserved, origin);
    expect(await call(protectedBackend, 'save', removeUnit((await call(protectedBackend, 'read')).json)))
      .toMatchObject({ status: 422, json: { error: 'record_in_use' } });
    const linked = fixture();
    linked.sales[0].items[0].imei = linked.stockUnits[0].imei;
    const invoiceBackend = counterBackend(linked, origin);
    expect(await call(invoiceBackend, 'save', removeUnit((await call(invoiceBackend, 'read')).json)))
      .toMatchObject({ status: 422, json: { error: 'record_in_use' } });
  });

  it('archives a settled customer, rejects overdue archival and keeps checkout and historical payments consistent', async () => {
    const backend = counterBackend(fixture(), origin);
    const old = (await call(backend, 'read')).json;
    const archive = (customerId) => ({ ...old, customers: old.customers.map((row) => row.id === customerId ? { ...row, active: false } : row) });
    expect(await call(backend, 'save', archive('qa-customer-credit'))).toMatchObject({ status: 422, json: { error: 'record_in_use' } });
    const updated = await call(backend, 'save', archive('qa-customer-cash'));
    expect(updated.status).toBe(200);
    expect(updated.json.sales).toEqual(old.sales);
    expect(updated.json.payments).toEqual(old.payments);
    expect(await call(backend, 'counter:v1:checkout', {
      revision: updated.json.revision, key: randomUUID(), customerId: 'qa-customer-cash',
      method: 'Cash', discount: 0, paid: 1500, lines: [{ productId: 'qa-cable', quantity: 1 }],
    }, 'cashier')).toMatchObject({ status: 422, json: { error: 'credit' } });
  });
});
