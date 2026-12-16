import type { Database, FinancePartyRef, SalaryPayment } from '../src/types/database';
export type PageSize = 10 | 25 | 50;
export type LedgerType = '' | 'income' | 'expense';
export type FinancePerson = FinancePartyRef & { key: string; phone?: string; active: boolean; outstanding?: number; advanceBalance?: number };
export interface FinanceQuery {
  from: string; to: string; type: LedgerType; search: string; party: string; category: string;
  method: string; page: number; pageSize: PageSize; revision?: number;
}
export interface LedgerRow {
  key: string; id?: string; type: 'income' | 'expense'; date: string; amount: number; reference: string;
  description: string; category: string; paymentMethod?: string; notes?: string; partyKey?: string; partyName?: string;
  funds: boolean; isCredit?: boolean; editable?: boolean; manual?: boolean;
}
export function advanceBalances(payments: SalaryPayment[]): Map<string,number>;
export function profitFromAmounts(amounts: Record<'sales'|'cogs'|'repairReceipts'|'repairCosts'|'reloads'|'income'|'expenses'|'salary', number> & {leaseService?:number;leaseInterest?:number}): {
  salesRevenue: number; costOfGoodsSold: number; productGrossProfit: number; repairRevenue: number; repairCost: number;
  reloadProfit: number; otherIncome: number; leaseServiceIncome:number;leaseInterestIncome:number; operatingExpenses: number; salaryExpenses: number; netProfit: number;
};
export interface FinancePage {
  revision: number; page: number; count: number; records: LedgerRow[]; categories: string[];
  matched: { received: number; paid: number; net: number }; received: number; outflow: number;
  profit: ReturnType<typeof profitFromAmounts>;
}
export const pageSizes: PageSize[];
export const financeMethods: ('Cash' | 'Card' | 'Bank transfer')[];
export const partyTypes: FinancePartyRef['type'][];
export function isLedgerDate(value: unknown): value is string;
export function ledgerRange(preset: string, today: string): { from: string; to: string };
export function financeParties(db: Pick<Database,'customers'|'employees'|'suppliers'>): FinancePerson[];
export function financePage(db: Database, query: FinanceQuery, parties?: FinancePerson[]): FinancePage;
