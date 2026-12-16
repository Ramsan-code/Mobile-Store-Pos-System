import { leaseIncome, leaseReceipt } from './phone-leasing.mjs';
const colombo = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' });
const cents = (amount) => Math.round((amount ?? 0) * 100);
const asDate = (value) => {
  const date = new Date(value);
  return Number.isFinite(+date) ? colombo.format(date) : '';
};
const within = (date, { from, to }) => date >= from && date <= to;
const dayMillis = 86400000;
export const pageSizes = [10, 25, 50];
export const financeMethods = ['Cash', 'Card', 'Bank transfer'];
export const partyTypes = ['customer', 'employee', 'supplier'];

export function isLedgerDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || +value.slice(0, 4) < 1900 || +value.slice(0, 4) > 2199) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}

export function ledgerRange(preset, today) {
  const date = new Date(today+'T00:00:00Z');
  const shift = (days) => new Date(+date + days * dayMillis).toISOString().slice(0, 10);
  if (preset === 'Yesterday') return { from: shift(-1), to: shift(-1) };
  if (preset === 'This week') {
    const sinceMonday = (date.getUTCDay()+6)%7;
    return { from: shift(-sinceMonday), to: shift(6-sinceMonday) };
  }
  if (preset === 'This month') {
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth()+1, 0));
    return { from: today.slice(0,7)+'-01', to: last.toISOString().slice(0, 10) };
  }
  return { from: today, to: today };
}

const group = { customer: 'customers', employee: 'employees', supplier: 'suppliers' };
export function financeParties(db) {
  return partyTypes.flatMap((type) => db[group[type]].flatMap((item) =>
    item && typeof item.id === 'string' && typeof item.name === 'string' && item.name.trim() ? [{
      key: type+':'+item.id, id: item.id, type, name: item.name,
      ...(typeof item.phone === 'string' && item.phone && { phone: item.phone }),
      ...(type === 'customer' && { outstanding: item.outstanding }),
      active: item.active !== false,
    }] : [],
  )).sort((a, b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key));
}

export function advanceBalances(payments) {
  // New records are prepended. Process same-date entries in their original entry order.
  const chronological = [...payments].reverse().sort((a, b) => a.date.localeCompare(b.date));
  const balances = new Map();
  for (const payment of chronological) {
    if (payment.type === 'Salary') continue;
    const outstanding = balances.get(payment.employeeId) ?? 0;
    const change = payment.type === 'Advance' ? payment.amount : -payment.amount;
    balances.set(payment.employeeId, Math.max(0, outstanding + change));
  }
  return balances;
}

export function profitFromAmounts({ sales, cogs, repairReceipts, repairCosts, reloads, income, expenses, salary, leaseService = 0, leaseInterest = 0 }) {
  const gross = sales - cogs;
  return {
    salesRevenue: sales / 100, costOfGoodsSold: cogs / 100, productGrossProfit: gross / 100,
    repairRevenue: repairReceipts / 100, repairCost: repairCosts / 100, reloadProfit: reloads / 100,
    otherIncome: income / 100, operatingExpenses: expenses / 100, salaryExpenses: salary / 100,
    leaseServiceIncome: leaseService / 100, leaseInterestIncome: leaseInterest / 100,
    netProfit: (gross + repairReceipts - repairCosts + reloads + income + leaseService + leaseInterest - expenses - salary) / 100,
  };
}

export function financePage(db, query, parties = financeParties(db)) {
  const directory = new Map(parties.map((person) => [person.key, person]));
  const invoices = new Map(db.sales.map((sale) => [sale.id, sale]));
  const totals = { sales: 0, cogs: 0, repairReceipts: 0, repairCosts: 0, reloads: 0, income: 0, expenses: 0, salary: 0 };
  const rows = [];
  let received = 0;
  let outflow = 0;
  function entry(row, { funds = true } = {}) {
    if (!within(row.date, query)) return;
    if (row.type === 'income' && funds) received += cents(row.amount);
    if (row.type === 'expense') {
      if (row.isLeaseReversal) received -= cents(row.amount);
      else outflow += cents(row.amount);
    }
    const person = directory.get(row.partyKey);
    rows.push({ ...row, funds, partyName: row.partyName ?? person?.name });
  }
  for (const [type, records] of [['income', db.incomes], ['expense', db.expenses]]) {
    for (const record of records) {
      if (!within(record.date, query)) continue;
      const { id, date, description, category, amount, paymentMethod, notes, party, reference, reloadId } = record;
      totals[type === 'income' ? 'income' : 'expenses'] += cents(amount);
      entry({ id, key: type+':'+id, type, date, description, category, amount, paymentMethod, notes,
        reference: reference || id, partyKey: party && party.type+':'+party.id, partyName: party?.name,
        editable: !reloadId, manual: !reloadId,
      });
    }
  }
  for (const sale of db.sales) {
    const date = asDate(sale.soldAt);
    if (!within(date, query)) continue;
    totals.sales += cents(sale.total);
    for (const line of sale.items ?? []) totals.cogs += cents(line.unitCost) * line.quantity;
    const credit = cents(sale.total) - cents(sale.amountPaid);
    if (['Credit','Lease'].includes(sale.paymentMethod) && sale.customerId && credit > 0) {
      const description=sale.paymentMethod==='Lease'?'Lease principal issued':'Sale credit issued';
      entry({
      key: 'sale-credit:'+sale.id, type: 'income', date, reference: sale.invoiceNumber, partyKey: 'customer:'+sale.customerId,
      partyName: sale.customerName, description, category:description,
      amount: credit / 100, paymentMethod:sale.paymentMethod, isCredit: true,
      }, { funds: false });
    }
  }
  const funding = leaseIncome(db.payments.filter((row)=>within(asDate(row.receivedAt),query)));
  for (const payment of db.payments) {
    const sale = invoices.get(payment.saleId);
    const customer = payment.customerId || sale?.customerId;
    entry({
      key: 'payment:'+payment.id, type: payment.kind==='Lease reversal'?'expense':'income', isLeaseReversal:payment.kind==='Lease reversal', date: asDate(payment.receivedAt),
      reference: payment.kind.startsWith('Lease ')?leaseReceipt(payment):sale?.invoiceNumber??payment.id, partyKey: customer && 'customer:'+customer,
      partyName: sale && customer === sale.customerId ? sale.customerName : undefined, description: payment.kind, category: payment.kind,
      amount: payment.amount, paymentMethod: payment.method, notes:payment.reason??payment.notes,
    });
  }
  for (const repair of db.repairs) {
    const receiptDay = repair.paidAt ?? repair.receivedAt;
    if (repair.amountPaid && within(receiptDay, query)) {
      totals.repairReceipts += cents(repair.amountPaid);
      entry({ key: 'repair:'+repair.id, type: 'income', date: receiptDay, reference: repair.ticketNumber,
        partyKey: 'customer:'+repair.customerId, partyName: repair.customerName,
        description: 'Repair payment', category: 'Repair payment', amount: repair.amountPaid });
    }
    const costs = new Map([[receiptDay, cents(repair.actualCost)]]);
    for (const part of repair.parts ?? []) {
      if (part.saleId) continue;
      const partCost = cents(part.unitCost) * part.quantity;
      const usageDay = asDate(part.consumedAt);
      costs.set(receiptDay, costs.get(receiptDay)-partCost);
      costs.set(usageDay, (costs.get(usageDay) ?? 0)+partCost);
    }
    for (const [date, amount] of costs) {
      if (!amount || !within(date, query)) continue;
      totals.repairCosts += amount;
      entry({ key: 'repair-cost:'+repair.id+':'+date, type: 'expense', date, reference: repair.ticketNumber,
        description: 'Repair actual costs', category: 'Repair actual costs', amount: amount / 100 }, { funds: false });
    }
  }
  for (const reload of db.reloads) {
    const date = asDate(reload.createdAt);
    if (reload.status !== 'Completed' || !within(date, query)) continue;
    totals.reloads += cents(reload.profit);
    if (reload.paymentMethod !== 'Credit') entry({
      key: 'reload:'+reload.id, type: 'income', date, reference: reload.reference,
      partyKey: reload.customerId && 'customer:'+reload.customerId, description: 'Reload payment', category: 'Reload payment',
      amount: reload.chargedAmount, paymentMethod: reload.paymentMethod,
    });
    else if (reload.customerId) entry({ key: 'reload-credit:'+reload.id, type: 'income', date, reference: reload.reference,
      partyKey: 'customer:'+reload.customerId, description: 'Reload credit issued', category: 'Reload credit issued',
      amount: reload.chargedAmount, paymentMethod: 'Credit', isCredit: true }, { funds: false });
    if (reload.providerCost) entry({ key: 'reload-cost:'+reload.id, type: 'expense', date, reference: reload.reference,
      description: 'Reload provider cost', category: 'Reload provider cost', amount: reload.providerCost }, { funds: false });
  }
  for (const pay of db.salaryPayments) {
    if (!within(pay.date, query)) continue;
    if (pay.type === 'Salary') totals.salary += cents(pay.amount);
    entry({ key: 'payroll:'+pay.id, type: pay.type === 'Advance repayment' ? 'income' : 'expense', date: pay.date,
      reference: pay.id, partyKey: 'employee:'+pay.employeeId, partyName: pay.employeeName,
      description: pay.note || pay.type, category: pay.type, amount: pay.amount });
  }
  const terms = query.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const basis = rows.filter((row) => !query.party || row.partyKey === query.party);
  const categories = [...new Set(basis.map((row) => row.category))].sort();
  const matching = basis.filter((row) => (!query.type || row.type === query.type) &&
    (!query.category || row.category === query.category) &&
    (!query.method || (row.paymentMethod ?? 'unrecorded') === query.method) &&
    terms.every((word) => [row.reference, row.description, row.partyName, directory.get(row.partyKey)?.name]
      .some((value) => value?.toLowerCase().includes(word))));
  matching.sort((left, right) => right.date.localeCompare(left.date) || left.key.localeCompare(right.key));
  const count = matching.length;
  const page = Math.min(query.page, Math.max(1, Math.ceil(count / query.pageSize)));
  const start = (page-1)*query.pageSize;
  const inflow = matching.reduce((sum, row) => sum + (row.funds && row.type === 'income' ? cents(row.amount) : 0), 0);
  const paid = matching.reduce((sum, row) => sum + (row.funds && row.type === 'expense' ? cents(row.amount) : 0), 0);
  return {
    revision: db.revision, page, count, categories, records: matching.slice(start, start+query.pageSize),
    received: received / 100, outflow: outflow / 100, profit: profitFromAmounts({...totals,leaseService:funding.service,leaseInterest:funding.interest}),
    matched: { received: inflow / 100, paid: paid / 100, net: (inflow-paid) / 100 },
  };
}
