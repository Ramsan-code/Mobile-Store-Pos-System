import type { Database } from '../types/database';

export function calculateProfit(db: Database) {
  const salesRevenue = db.sales.reduce((sum, sale) => sum + sale.total, 0);
  const costOfGoodsSold = db.sales.reduce((sum, sale) => sum + (sale.items ?? []).reduce((lineSum, line) => {
    const productCost = line.unitCost ?? db.products.find((product) => product.id === line.productId)?.costPrice ?? 0;
    return lineSum + productCost * line.quantity;
  }, 0), 0);
  const productGrossProfit = salesRevenue - costOfGoodsSold;
  const repairRevenue = db.repairs.reduce((sum, repair) => sum + repair.amountPaid, 0);
  const repairCost = db.repairs.reduce((sum, repair) => sum + repair.actualCost, 0);
  const reloadProfit = db.reloads.filter((reload) => reload.status === 'Completed').reduce((sum, reload) => sum + reload.profit, 0);
  const otherIncome = db.incomes.reduce((sum, income) => sum + income.amount, 0);
  const operatingExpenses = db.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const salaryExpenses = db.salaryPayments.filter((payment) => payment.type === 'Salary').reduce((sum, payment) => sum + payment.amount, 0);
  const netProfit = productGrossProfit + repairRevenue - repairCost + reloadProfit + otherIncome - operatingExpenses - salaryExpenses;
  return { salesRevenue, costOfGoodsSold, productGrossProfit, repairRevenue, repairCost, reloadProfit, otherIncome, operatingExpenses, salaryExpenses, netProfit };
}
