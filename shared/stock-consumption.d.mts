import type { Product } from '../src/types/database';
export function availableQuantity(product:Pick<Product,'active'|'stock'>|undefined,quantity:number):boolean;
export function serializedProduct(product:Product):boolean;
