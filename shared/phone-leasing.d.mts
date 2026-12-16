import type { Database, PaymentRecord, Product, SaleRecord, StockMovement, StockUnit } from '../src/types/database';
export type Parts = {phone:number;service:number;interest:number};
export type LeaseMethod = 'Cash'|'Card'|'Bank transfer';
export type LeaseStatus = 'Active'|'Overdue'|'Completed';
export type LeaseInput = {price:number;service:number;downMode:'amount'|'percentage';down:number;rateBps:number;months:6|12;start:string;firstDue:string};
export type Installment = {number:number;due:string;amount:number;parts:Parts};
export type LeaseTerms = LeaseInput & {
  downCents:number;principal:number;interest:number;balance:number;total:number;
  downSplit:Parts;outstanding:Parts;schedule:Installment[];
};
export type LeaseContract = LeaseTerms & {number:string;actor:string;customerPhone:string;customerEmail:string;serial:string;model?:string};
export type LeaseOperation = 'create'|'pay'|'reverse';
type Create = LeaseInput & {customerId:string;productId:string;unitId:string;method:LeaseMethod;lossReason?:string};
type Pay = {saleId:string;amount:number;date:string;method:LeaseMethod;reference:string;notes:string};
type Reverse = {saleId:string;paymentId:string;reason:string;confirmed:boolean;reversalKind:'Correction'|'Customer refund'};
export type LeaseEntry = Create|Pay|Reverse;
export type LeaseCommand = {key:string;revision:number;entry:LeaseEntry};
export type LeaseSale = SaleRecord & { lease:LeaseContract; customerId:string; items:NonNullable<SaleRecord['items']> };
export type LeaseBalance = {
  outstanding:Parts; balance:number; collected:number; overdue:number; upcoming:number;
  status:LeaseStatus;nextDue?:string;
  installments:(Installment & { balance:number;dueParts:Parts;paid:number;status:'Paid'|'Overdue'|'Partially paid'|'Unpaid' })[];
};
export type LeaseFilters = {search:string;customer:string;from:string;to:string;status:LeaseStatus|'';page:number;size:10|25|50};
export type LeaseList = {
  page:number;count:number; totals: {active:number;balance:number;collected:number;upcoming:number;overdue:number;completed:number};
  records:{id:string;number:string;customer:string;phone:string;start:string;status:LeaseStatus;balance:number;nextDue?:string}[];
};
export const leaseComponents: (keyof Parts)[];
export const leaseMethods: LeaseMethod[];
export const leaseStatuses: LeaseStatus[];
export class LeaseError extends Error { code:string; status:number; }
export function quoteLease(input:LeaseInput):LeaseTerms;
export function leaseDueDate(date:string,months:number):string;
export function componentTotal(parts:Parts):number;
export function paymentMovement(payment:PaymentRecord):number;
export function leaseIncome(payments:PaymentRecord[]):{service:number;interest:number};
export function leaseBalance(sale:LeaseSale,payments:PaymentRecord[],today:string):LeaseBalance;
export function leaseList(sales:SaleRecord[],payments:PaymentRecord[],filters:LeaseFilters,today:string):LeaseList;
export function leaseReceipt(payment:PaymentRecord):string;
export function leaseMutation(db:Database,operation:LeaseOperation,input:LeaseCommand,actor:string,now:Date):
  { sale:LeaseSale; payment?:PaymentRecord; movement?:StockMovement; product?:Product; unit?:StockUnit };
export function validStoredLeases(sales:SaleRecord[],payments:PaymentRecord[]):boolean;
