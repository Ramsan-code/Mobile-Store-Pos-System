import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { counterBackend, counterFixture } from '../../qa/counter-fixture.mjs';
import { validateSnapshot } from './schema.mjs';

const origin = 'https://finance.example.test';
const day = '2026-12-15';
const query = { from: day, to: day, type: '', search: '', category: '', method: '', party: '', page: 1, pageSize: 10 };
const income = { date: day, amount: 120, paymentMethod: 'Bank transfer', category: 'Services', description: 'Synthetic job', reference: 'QA-2026', notes: 'fixture' };
const newRecord = { id: 'qa-income', revision: 0, type: 'income', entry: { ...income, party: { type: 'customer', id: 'qa-customer-cash' } } };

async function call(backend, action, input, actor = 'owner') {
  const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(input))]), {
    method: 'POST', headers: { origin, 'content-type': 'application/json',
      'x-atlas-action': 'finance:v1:'+action, ...(actor && { authorization: `Bearer ${actor}.test.token` }) },
  });
  const res = { writeHead(status) { this.status = status; }, end(body) { this.json = JSON.parse(body); } };
  await backend.handle(req,res);
  return res;
}

describe('authorized Atlas finance commands', () => {
  it('returns only a stable page and totals for the complete selected period and matching person', async () => {
    const snapshot = counterFixture();
    snapshot.customers[1].name = snapshot.customers[0].name;
    snapshot.incomes = Array.from({ length:61 }, (_, index) => ({
      ...income, id: 'income-'+String(index).padStart(2,'0'), reference: 'QA-'+index,
      party: { type: 'customer', id: 'qa-customer-cash', name: snapshot.customers[0].name },
    }));
    snapshot.incomes.push({ ...income, id: 'outside', date: '2026-12-14', amount: 80000 });
    snapshot.sales[0].soldAt = '2026-12-15T23:59:59+05:30';
    snapshot.payments[0].receivedAt = snapshot.sales[0].soldAt;
    snapshot.payments[0].customerId = undefined;
    snapshot.payments.push({ id: 'prior-day', date: day, customerId: 'qa-customer-cash', amount: 5, kind: 'Credit repayment', method: 'Cash', receivedAt:'2026-12-14T18:29:59Z' });
    snapshot.payments.push({ id: 'colombo-midnight', customerId: 'qa-customer-cash', amount: 25, kind: 'Credit repayment', method: 'Cash', receivedAt:'2026-12-14T18:30:00Z' });
    const backend = counterBackend(snapshot,origin);
    const { json: boot } = await call(backend,'session',{});
    expect(boot.parties.filter(({ type }) => type === 'customer').map(({ name }) => name)).toEqual([snapshot.customers[0].name,snapshot.customers[0].name]);
    expect(backend.queries.some(({ collection }) => collection === 'sales')).toBe(false);

    const filters = { ...query, party: 'customer:qa-customer-cash', search:'Synthetic', type:'income', method:'Bank transfer' };
    const first = await call(backend,'page',filters);
    expect(first.status).toBe(200);
    expect(first.json.records).toHaveLength(10);
    expect(first.json).toMatchObject({ count:61, received:9345, matched:{ received:7320, paid:0, net:7320 },
      profit:{ salesRevenue:3000, costOfGoodsSold:2000, otherIncome:7320, netProfit:8220 },
      selectedParty: { id:'qa-customer-cash', outstanding:0 } });
    const second = await call(backend,'page',{...filters,page:2,revision:first.json.revision});
    expect(second.json.records.map(({key})=>key)).not.toContain(first.json.records[0].key);
    expect(second.json.matched).toEqual(first.json.matched);
    for (const size of [25,50]) expect((await call(backend,'page',{...filters,pageSize:size})).json.records).toHaveLength(size);
    expect((await call(backend,'page',{...filters,party:'customer:qa-customer-credit'})).json.count).toBe(0);
    expect((await call(backend,'page',{...query,party:'customer:qa-customer-cash',search:'Credit repayment'})).json.matched.received).toBe(25);
    expect(backend.queries.filter(({ collection }) => collection === 'sales').every(({ filter }) => filter['record.soldAt'] || filter._id)).toBe(true);
  });

  it('posts once, preserves balances, edits metadata with an audit and rejects destructive commands', async () => {
    const snapshot = counterFixture();
    const backend = counterBackend(snapshot,origin);
    for (const actor of [null,'cashier','manager']) {
      expect((await call(backend,'page',query,actor)).status).toBe(actor ? 403 : 401);
      expect((await call(backend,'create',newRecord,actor)).status).toBe(actor ? 403 : 401);
    }
    expect((await call(backend,'create',{...newRecord,entry:{...newRecord.entry,amount:-10}})).status).toBe(422);
    expect((await call(backend,'create',{...newRecord,entry:{...newRecord.entry,party:{type:'supplier',id:'missing'}}})).status).toBe(422);
    expect((await call(backend,'create',newRecord)).json.revision).toBe(1);
    expect((await call(backend,'create',newRecord)).json.revision).toBe(1);
    const edit = { revision:1, type:'income', id:newRecord.id,
      entry:{ category:'Work', description:'Corrected label', reference:'QA-edit', notes:'Corrected notes' } };
    expect((await call(backend,'edit',edit,'manager')).status).toBe(403);
    expect((await call(backend,'edit',{...edit,entry:{...edit.entry,amount:1}})).status).toBe(422);
    expect((await call(backend,'edit',edit)).json.revision).toBe(2);
    expect((await call(backend,'page',{...query,revision:1})).status).toBe(409);
    expect((await call(backend,'delete',edit)).status).toBe(400);
    const record = backend.documents.get('incomes').get(newRecord.id).record;
    expect(Number(record.amount.toString())).toBe(120);
    expect(record).toMatchObject({ description:'Corrected label', paymentMethod:'Bank transfer', party:{type:'customer',id:'qa-customer-cash'} });
    expect(backend.documents.get('customers').get('qa-customer-cash').record).toEqual(snapshot.customers[0]);
    expect([...backend.documents.get('auth_audit').values()].map(({action})=>action)).toEqual(['finance_entry_created','finance_metadata_edited']);
    validateSnapshot({ ...snapshot, incomes:[{ ...record, amount:120 }] }, { requireLegacyAdmin:false });
  });

  it('distinguishes payroll advances, repayments and customer credit from profit', async () => {
    const fixture = counterFixture();
    const employee = fixture.employees[0];
    fixture.salaryPayments = [['Advance repayment',30],['Advance',100],['Salary',50]].map(([type,amount], i) => ({
      id:'payroll-'+i, date:day, employeeId:employee.id, employeeName:employee.name, type, amount, note:'',
    }));
    const backend = counterBackend(fixture,origin);
    const { json } = await call(backend,'page',{...query,party:'employee:'+employee.id});
    expect(json).toMatchObject({ received:2030, outflow:250, selectedParty:{advanceBalance:70},
      matched:{ received:30, paid:150, net:-120 }, profit:{ salaryExpenses:50, netProfit:850 } });
    const { json: credit } = await call(backend,'page',{ ...query, party:'customer:qa-customer-credit', method:'Credit' });
    expect(credit.records[0]).toMatchObject({ isCredit:true, amount:1000, funds:false });
    expect(credit.matched.received).toBe(0);
  });
});
