import type { PriceType, Product, StockUnit } from '../src/types/database';

export const priceTypes: readonly PriceType[];
export function sellingPrice(product: Product, type?: PriceType): number | undefined;
export function saleMargins(lines: { unitPrice: number; quantity: number; unitCost: number }[], discountCents: number):
  { net: number; cost: number; loss: number }[] | undefined;

export function pricingProduct(product: Product, unit?: StockUnit): Product;
