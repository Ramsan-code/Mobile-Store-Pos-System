import type { AccountProfile } from '../src/repositories/firebaseAuth';
import type { PriceType, Product } from '../src/types/database';
export type DiscountAdjustment = {kind:'percent'|'fixed';value:number};
export type DiscountPolicy = {manual:boolean;maximumBps:number};
export interface PricingInput {
  product: Product; unitCost:number; quantity:number; priceType?:PriceType; priceOverride?:number; lineDiscount?:DiscountAdjustment;
}
export class PricingError extends Error { code:string; index?:number; }
export type PricingLine = { selected:number; original:number; gross:number; manual:number; productDiscount:number; net:number;
  allocation:number; loss:number; cost:number; quantity:number; minimum?:number; priceVersion:number; linePercentBps?:number };
export interface LinePricingSnapshot {
  referenceUnitPrice:number; configuredUnitPrice:number; manualDiscount:number; productDiscount:number; invoiceDiscount:number;
  netAmount:number; pricingVersion:number; minimumPrice?:number; linePercentBps?:number;
}
export const pricingFields: readonly string[];
export function pricingCents(value:number):number;
export function validDiscountPolicy(value:unknown):value is DiscountPolicy;
export function evaluatePricing(lines:PricingInput[],bill?:DiscountAdjustment,profile?:AccountProfile, options?:{legacy?:boolean;quote?:boolean}):{
  subtotal:number; eligible:number; cost:number; total:number; discount:number; invoiceDiscount:number; lines:PricingLine[]; billPercentBps?:number;
};
export function linePricingSnapshot(line:PricingLine):LinePricingSnapshot;
export function maximumBillBps(lines:PricingInput[],profile?:AccountProfile):number;
