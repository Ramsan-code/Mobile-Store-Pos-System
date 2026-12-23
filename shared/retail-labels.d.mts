import type { Product, StockUnit } from '../src/types/database';
export const testCode:string;
export type RetailLabel = {
  productId:string; name:string; sku:string; brand?:string; model?:string;
  unitId?:string; imei?:string; code:string; cash?:number; credit?:number; discount?:number;
  warranty?:{duration:number;unit:string};
};
export type LabelData = {shopName:string; records:RetailLabel[]};
export function deviceCode(unit:Pick<StockUnit,'id'>):string;
export function productCode(product:Pick<Product,'id'|'barcode'>):string;
export function duplicateCode(products:Product[],units:StockUnit[]):boolean;
export function retailLabels(products:Product[],units:StockUnit[],shopName:string):LabelData;
