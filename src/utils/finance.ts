import { dayInColombo } from './presentation';
import type { Database, RepairJob, SaleRecord } from '../types/database';

const cents = (value: number) => Math.round(value * 100);
const sum = <T>(records: T[], amount: (record: T) => number) =>
  records.reduce((total, record) => total + cents(amount(record)), 0);

export function recordedCostOfGoods(sales: SaleRecord[]) {
  return sales.reduce((total, sale) => total + (sale.items ?? []).reduce((lineTotal, line) =>
    lineTotal + cents(line.unitCost ?? 0) * line.quantity, 0), 0) / 100;
}

export function repairCostsByDate(repairs: RepairJob[]) {
  const ledger = new Map<string, number>();
  const add = (day: string, cost: number) => ledger.set(day, (ledger.get(day) ?? 0) + cost);
  for (const repair of repairs) {
    let cost = cents(repair.actualCost);
    for (const part of repair.parts ?? []) {
      if (part.saleId) continue;
      const posted = cents(part.unitCost) * part.quantity;
      cost -= posted;
      if (posted) add(dayInColombo(part.consumedAt), posted);
    }
    if (cost) add(repair.paidAt ?? repair.receivedAt, cost);
  }
  return new Map([...ledger].map(([date, total]) => [date, total / 100]));
}

export function calculateProfit(db: Database) {
  const sales = sum(db.sales, (sale) => sale.total);
  const cogs = cents(recordedCostOfGoods(db.sales));
  const gross = sales - cogs;
  const repairReceipts = sum(db.repairs, (repair) => repair.amountPaid);
  const repairCosts = sum(db.repairs, (repair) => repair.actualCost);
  const reloads = sum(db.reloads.filter((reload) => reload.status === 'Completed'), (reload) => reload.profit);
  const income = sum(db.incomes, (record) => record.amount);
  const expenses = sum(db.expenses, (record) => record.amount);
  const salary = sum(db.salaryPayments.filter((payment) => payment.type === 'Salary'), (payment) => payment.amount);
  return {
    salesRevenue: sales / 100, costOfGoodsSold: cogs / 100, productGrossProfit: gross / 100,
    repairRevenue: repairReceipts / 100, repairCost: repairCosts / 100, reloadProfit: reloads / 100,
    otherIncome: income / 100, operatingExpenses: expenses / 100, salaryExpenses: salary / 100,
    netProfit: (gross + repairReceipts - repairCosts + reloads + income - expenses - salary) / 100,
  };
}
