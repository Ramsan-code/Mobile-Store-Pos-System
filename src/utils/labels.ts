import JsBarcode from 'jsbarcode';
import type { RetailLabel } from '../../shared/retail-labels.mjs';

export type LabelRequest = {productId:string; unitId?:string; quantity?:number};
export function purchaseLabels(lines: {
  productId:string; quantity:number; devices:{unitId?:string;status?:string}[];
  replacements?:{unitId?:string;status?:string}[];
}[]):LabelRequest[] {
  return lines.flatMap<LabelRequest>(line => line.devices.length
    ? [...line.devices,...(line.replacements ?? [])].filter(item=>item.unitId && item.status==='In stock')
      .map(({unitId})=>({productId:line.productId,unitId}))
    : [{productId:line.productId,quantity:line.quantity}]);
}

export function requestedCopies(requests:LabelRequest[], record:RetailLabel) {
  return requests.reduce((sum,item)=>item.productId===record.productId && (!item.unitId || item.unitId===record.unitId)
    ? sum+(item.quantity ?? 1) : sum,0);
}

export const sizes = ['40 × 20','50 × 25','50 × 30','60 × 40','70 × 40'];
export const fields = ['Shop name','Product name','Brand and model','Selling price','Barcode','Barcode number','SKU','Warranty','IMEI'] as const;
export type Field = typeof fields[number];
export const defaults:Field[] = ['Shop name','Product name','Selling price','Barcode','Barcode number'];

export function encodeBars(code:string) {
  if (!/^[ -~]{1,80}$/.test(code)) return;
  const retail = /^\d+$/.test(code) && ({8:'EAN8',12:'UPC',13:'EAN13'} as Record<number,string>)[code.length];
  // JsBarcode validates the check digit. Preserve non-GTIN numeric values exactly.
  for (const format of retail ? [retail,'CODE128'] : ['CODE128']) {
    const target = {} as {encodings:{data:string}[]};
    try {
      JsBarcode(target,code,{format,flat:true,displayValue:false});
      const bits = target.encodings.map(item=>item.data).join('');
      const path = Array.from(bits.matchAll(/1+/g),run=>'M'+(run.index+12)+' 0h'+run[0].length+'v1H'+(run.index+12)+'Z').join('');
      return {path,modules:bits.length+24,format};
    } catch { /* Try Code 128 if the value is not a valid retail code. */ }
  }
}

export function labelLayout(record:RetailLabel, fields:Field[], width:number,height:number,margin:number) {
  const bars = fields.includes('Barcode') ? encodeBars(record.code) : undefined;
  const space = width-2*margin;
  const content = fields.filter(key => {
    if (key==='IMEI') return !!record.imei;
    if (key==='Warranty') return !!record.warranty;
    if (key==='Brand and model') return !!(record.brand || record.model);
    return true;
  });
  const textHeight = content.reduce((sum,key)=>sum+(key==='Barcode'?0:key==='Selling price'?4:3),0);
  const barHeight = height-2*margin-textHeight;
  if (!content.length || space<20 || barHeight<0 ||
      fields.includes('Barcode') && (!bars || space/bars.modules<0.24 || barHeight<5) ||
      fields.includes('Barcode number') && record.code.length*1.4>space ||
      content.includes('IMEI') && space<27) return;
  return {bars,barHeight,space,content};
}
