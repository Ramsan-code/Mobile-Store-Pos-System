import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { historyFixture } from '../../qa/history-fixture.mjs';
import { counterBackend } from '../../qa/counter-fixture.mjs';

const origin = 'https://history.example.test';
function make(data = historyFixture()) {
  const backend = counterBackend(data, origin);
  return {
    backend,
    async call(action, input, actor = 'owner', prefix = 'history:v1:') {
      const payload = Buffer.from(JSON.stringify(input));
      const req = Object.assign(Readable.from([payload]), {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-atlas-action': prefix + action, origin,
          ...(actor && { authorization: `Bearer ${actor}.test.token` }) },
      });
      const res = { writeHead(status) { this.status = status; }, end(raw) { this.json = JSON.parse(raw); this.bytes = Buffer.byteLength(raw); } };
      await backend.handle(req, res);
      return res;
    },
  };
}

describe('authenticated history v1', () => {
  it('opens the history shell without reading the counter collections', async () => {
    const { call, backend } = make();
    const response = await call('session', {}, 'cashier');
    expect(response).toMatchObject({ status: 200, json: { version: 1, media: [] } });
    expect(response.json).not.toHaveProperty('customers');
    expect(response.json).not.toHaveProperty('saleCount');
    expect(backend.queries).toEqual([]);
  });

  it('uses actual chronological order, a unique tie-breaker and a stable cursor', async () => {
    const data = historyFixture();
    const ties = [
      { ...data.sales[0], id: 'qa-time-a', soldAt: '2025-01-01T00:15:00+05:30' },
      { ...data.sales[0], id: 'qa-time-z', soldAt: '2024-12-31T18:45:00Z' },
      { ...data.sales[0], id: 'qa-time-b', soldAt: '2024-12-31T23:30:00+05:30' },
    ];
    data.sales.push(...ties);
    const { call } = make(data);
    let cursor;
    const ids = [];
    do {
      const { json, status } = await call('sales', { limit: 2, cursor });
      expect(status).toBe(200);
      ids.push(...json.records.map((record) => record.id));
      cursor = json.next ?? undefined;
      expect(json.records.every((sale) => !Object.hasOwn(sale, 'items'))).toBe(true);
    } while (cursor);
    expect(ids.length).toBe(data.sales.length);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => id.startsWith('qa-time'))).toEqual(['qa-time-z', 'qa-time-a', 'qa-time-b']);
  });

  it.each([
    ['2024-02-29', '2024-02-29', ['INV-20240229-003']],
    ['2024-03-01', '2024-03-01', ['INV-20240301-001']],
    ['2024-02-29', '2024-03-01', ['INV-20240301-001','INV-20240229-003']],
    ['2024-03-02', '2024-03-03', []],
  ])('uses inclusive local dates %s to %s across month and leap day', async (from, to, expected) => {
    const { call } = make();
    const { json, status } = await call('sales', { from, to });
    expect(status).toBe(200);
    expect(json.records.map((row) => row.invoiceNumber)).toEqual(expected);
  });

  it('filters date boundaries across Gregorian year and accepts only real days', async () => {
    const data = historyFixture();
    data.sales.push({ ...data.sales[0], id: 'qa-year', soldAt: '2024-12-31T18:30:00Z' });
    const { call } = make(data);
    expect((await call('sales', { from: '2025-01-01', to: '2025-01-01' })).json.records.map((row) => row.id)).toEqual(['qa-year']);
    for (const dates of [{ from: '2025-02-29' }, { to: '2024-04-31' }, { from: '2025-01-02', to: '2025-01-01' }, { from: '2025-01-01T00:00:00Z' }]) {
      expect((await call('sales', dates)).json).toEqual({ error: 'history_date' });
    }
  });

  it('uses the historical Colombo offset for backdated records', async () => {
    const data = historyFixture();
    data.sales.push(
      { ...data.sales[0], id: 'qa-old-before', soldAt: '2001-01-01T17:59:59.999Z' },
      { ...data.sales[0], id: 'qa-old-after', soldAt: '2001-01-01T18:00:00.000Z' },
    );
    const { call } = make(data);
    const response = await call('sales', { from: '2001-01-02', to: '2001-01-02' });
    expect(response.json.records.map(({ id }) => id)).toEqual(['qa-old-after']);
  });

  it('rejects a tampered cursor or a cursor replayed with different filters or identity', async () => {
    const { call } = make();
    const { json: { next } } = await call('sales', { limit: 1 });
    expect(next).toBeTruthy();
    for (const response of [
      await call('sales', { limit: 1, cursor: 'invalid' }),
      await call('sales', { limit: 1, cursor: next.slice(0,-1) + (next.endsWith('A') ? 'B' : 'A') }),
      await call('sales', { limit: 1, cursor: next, method: 'Card' }),
      await call('sales', { limit: 1, cursor: next }, 'manager'),
      await call('payments', { limit: 1, cursor: next }),
    ]) expect(response).toMatchObject({ status: 422, json: { error: 'history_cursor' } });
    for (const limit of [0, -1, 65, '30', 2.1]) expect((await call('sales', { limit })).json).toEqual({ error: 'history_limit' });
    expect((await call('sales', { query: 'x'.repeat(262144) })).status).toBe(413);
  });

  it('requires a restart when checkout advances the revision during pagination', async () => {
    const { call } = make();
    const first = await call('sales', { limit: 1 });
    const committed = await call('checkout', {
      key: randomUUID(), revision: first.json.revision, lines: [{ productId: 'qa-cable', quantity: 1 }],
      method: 'Cash', paid: 1500, customerId: '', discount: 0,
    }, 'owner', 'counter:v1:');
    expect(committed.status).toBe(200);
    expect((await call('sales', { limit: 1, cursor: first.json.next })).json).toEqual({ error: 'history_changed' });
    expect((await call('sales', { limit: 1 })).json.records[0].id).toBe(committed.json.sale.id);
  });

  it('reads exact invoices with historical prices, costs, discounts and serials without modifying any ledger', async () => {
    const data = historyFixture();
    const { call, backend } = make(data);
    for (const invoice of ['inv-20240229-003', 'qa-historical-credit']) {
      const { json, status } = await call('invoice', { invoice }, 'manager');
      expect(status).toBe(200);
      expect(json.sale).toMatchObject({ invoiceNumber: 'INV-20240229-003', total: 26000, amountPaid: 25000, discount: 1000,
        items: [{ unitPrice: 2000, unitCost: 1000 }, { unitPrice: 25000, unitCost: 19000 }] });
      expect(json.balanceAtSale).toBe(1000);
      expect(json.customer.outstanding).toBe(data.customers[1].outstanding);
      expect(json.units).toEqual([{ id: 'qa-unit-sold', imei: '990000000000099', serialNumber: 'QA-HISTORY-SERIAL-99' }]);
    }
    expect((await call('invoice', { invoice: 'INV-20240229' })).status).toBe(404);
    expect((await call('invoice', { invoice: '.*' })).status).toBe(404);
    expect((await call('invoice', { invoice: { $ne: null } })).status).toBe(422);
    expect(backend.documents.get('shop_settings').get('shop').revision).toBe(data.revision);
    expect([...backend.documents.get('sales').values()].map((row) => row.record)).toEqual(data.sales);
    expect([...backend.documents.get('payments').values()].map((row) => row.record)).toEqual(data.payments);
    expect(backend.documents.get('audit_logs').size).toBe(data.auditLogs.length);
  });

  it('preserves linked tender and customer repayments without assigning repayments to invoices', async () => {
    const { call } = make();
    const linked = await call('payments', { saleId: 'qa-historical-credit' });
    expect(linked.json.records).toEqual([expect.objectContaining({ amount: 25000, method: 'Cash', kind: 'Sale payment' })]);
    const card = await call('payments', { from: '2024-03-01', to: '2024-03-01', method: 'Card' });
    expect(card.json.records).toEqual([expect.objectContaining({ saleId: 'qa-historical-card', amount: 1500 })]);
    const credit = await call('payments', { customerId: 'qa-customer-credit', from: '2024-03-01', limit: 1 });
    const next = await call('payments', { from: '2024-03-01', limit: 1, customerId: 'qa-customer-credit', cursor: credit.json.next });
    expect(next.status).toBe(200);
    expect(new Set([...credit.json.records, ...next.json.records].map((p) => p.id)).size).toBe(2);
    expect([...credit.json.records, ...next.json.records]).toContainEqual(expect.objectContaining({ id: 'qa-historical-repayment', amount: 600 }));
  });

  it('searches literal customer identifiers and names and available or sold devices', async () => {
    const { call } = make();
    for (const query of ['வாடிக்கையாளர்', '0700000001', 'qa-customer-credit']) {
      expect((await call('customers', { query }, 'manager')).json.records.map((customer) => customer.id)).toEqual(['qa-customer-credit']);
    }
    expect((await call('customers', { query: '.*' })).json.records).toEqual([]);
    expect((await call('units', { query: '990000000000001' })).json.records[0].status).toBe('In stock');
    for (const query of ['990000000000099', 'qa-history-serial-99']) {
      const result = await call('units', { query });
      expect(result.json.records).toMatchObject([{ status: 'Sold', id: 'qa-unit-sold' }]);
      expect(result.json.records[0]).not.toHaveProperty('costPrice');
    }
    expect((await call('units', { query: 'unknown' })).json.records).toEqual([]);
    expect((await call('units', { query: '\n' })).status).toBe(422);
    expect((await call('sales', { query: '9900000000000' }, 'cashier')).json.records.map((row) => row.id)).toEqual(['qa-historical-credit']);
    expect((await call('sales', { imei: '990000000000099' })).json.records.map((row) => row.id)).toEqual(['qa-historical-credit']);
    expect((await call('sales', { imei: '990' })).status).toBe(422);
    expect((await call('sales', { serial: 'QA-HISTORY-SERIAL-99' })).json.records.map((row) => row.id)).toEqual(['qa-historical-credit']);
    const duplicate = historyFixture();
    duplicate.stockUnits[0].serialNumber = duplicate.stockUnits.at(-1).serialNumber;
    const { call: sharedSerial } = make(duplicate);
    const first = await sharedSerial('units', { query: 'QA-HISTORY-SERIAL-99', limit: 1 });
    const second = await sharedSerial('units', { query: 'QA-HISTORY-SERIAL-99', limit: 1, cursor: first.json.next });
    expect(new Set([...first.json.records, ...second.json.records].map(({ id }) => id)).size).toBe(2);
  });

  it('enforces cashier projections and rejects unauthorized and unlinked requests', async () => {
    const { call, backend } = make();
    for (const [actor, status] of [[null, 401], ['invalid', 401], ['missing', 403], ['disabled', 403]]) {
      expect((await call('invoice', { invoice: 'qa-historical-credit' }, actor)).status).toBe(status);
    }
    const invoice = await call('invoice', { invoice: 'qa-historical-credit' }, 'cashier');
    expect(invoice.status).toBe(200);
    expect(invoice.json.customer).toBeNull();
    expect(invoice.json.sale.items.every((item) => !Object.hasOwn(item, 'unitCost'))).toBe(true);
    for (const [action, input] of [['customers', {}], ['units', { query: '990000000000099' }],
      ['payments', { saleId: 'qa-historical-credit' }], ['sales', { serial: 'QA-HISTORY-SERIAL-99' }],
      ['sales', { customerId: 'qa-customer-credit' }]]) {
      expect((await call(action, input, 'cashier')).status).toBe(403);
    }
    backend.documents.get('auth_profiles').get('manager').shopId = 'other-shop';
    expect((await call('invoice', { invoice: 'qa-historical-credit' }, 'manager')).status).toBe(403);
  });

  it('splits by encoded bytes and rejects a detail that cannot fit without cutting any line', async () => {
    const data = historyFixture();
    for (let i = 0; i < 64; i++) data.sales.push({
      ...data.sales[0], id: 'qa-large-' + i, invoiceNumber: 'QA-LARGE-' + i,
      soldAt: '2026-12-16T00:00:00Z', customerName: 'அ'.repeat(4900),
    });
    const target = data.sales.find((sale) => sale.id === 'qa-historical-credit');
    target.items = Array.from({ length: 250 }, () => ({ ...target.items[0], productName: 'அ'.repeat(1800) }));
    const { call } = make(data);
    const p1 = await call('sales', { limit: 64 });
    const p2 = await call('sales', { limit: 64, cursor: p1.json.next });
    expect(p1.bytes).toBeLessThanOrEqual(1024 ** 2);
    expect(new Set([...p1.json.records, ...p2.json.records].map((sale) => sale.id)).size).toBe(data.sales.length);
    // Each of the large customer names is 14.7 kB. Add a second long allowed field to trigger the byte cutoff.
    for (const row of data.sales.filter((sale) => sale.id.startsWith('qa-large-'))) row.invoiceNumber = 'ஆ'.repeat(4900) + row.id;
    const larger = make(data);
    const page = await larger.call('sales', { limit: 64 });
    expect(page.status).toBe(200);
    expect(page.json.records.length).toBeLessThan(64);
    expect(page.json.next).toBeTruthy();
    expect(page.bytes).toBeLessThanOrEqual(1024 ** 2);
    expect((await call('invoice', { invoice: 'qa-historical-credit' })).json).toEqual({ error: 'size' });
  });
});
