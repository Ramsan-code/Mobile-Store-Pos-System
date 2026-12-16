import { expect, it } from 'vitest';
import seed from '../data/db.json';
import type { Database } from '../types/database';
import { calculateProfit, recordedCostOfGoods, repairCostsByDate } from './finance';

it('calculates margins from historical cents without treating repayments or advances as sales', () => {
  const db = structuredClone(seed) as Database;
  db.sales = [{ ...db.sales[0], total: 0.7, items: [
    { ...db.sales[0].items![0], quantity: 3, unitPrice: 0.25, unitCost: 0.1, lineTotal: 0.75 },
  ] }];
  db.repairs = []; db.reloads = []; db.incomes = []; db.expenses = [];
  db.salaryPayments = [{ ...db.salaryPayments[0], type: 'Advance', amount: 50 }];
  db.payments = [{ ...db.payments[0], kind: 'Credit repayment', amount: 20 }];
  expect(recordedCostOfGoods(db.sales)).toBe(0.3);
  expect(calculateProfit(db)).toMatchObject({ salesRevenue: 0.7, salaryExpenses: 0, netProfit: 0.4 });
});

it('reports consumed parts on the Colombo usage date and leaves linked POS parts out of repair cost', () => {
  const db = structuredClone(seed) as Database;
  db.repairs = [{ ...db.repairs[0], receivedAt: '2026-12-02', paidAt: '2026-12-03', actualCost: 25.12, parts: [
    { id: 'used', productId: 'part', productName: 'Fixture part', quantity: 2, unitCost: 10.06, consumedAt: '2026-12-07T18:30:00Z' },
    { id: 'paid', productId: 'billed', productName: 'Fixture POS part', quantity: 1, unitCost: 0, consumedAt: '2026-12-08T04:00:00Z', saleId: 'billed-sale' },
  ] }];
  expect([...repairCostsByDate(db.repairs)]).toEqual([['2026-12-08', 20.12], ['2026-12-03', 5]]);
  expect(calculateProfit(db).repairCost).toBe(25.12);
});
