import { expect, it } from 'vitest';
import seed from '../data/db.json';
import type { Database } from '../types/database';
import { calculateProfit, recordedCostOfGoods } from './finance';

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
