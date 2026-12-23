import { validSticker, stickerOnly, type StickerSettings } from '../../shared/sticker-settings.mjs';
import { money } from './presentation';
import type { PriceType } from '../types/database';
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

export const sizes = ['15 × 10','20 × 10','25 × 10','25 × 15','30 × 15','30 × 20','35 × 15','40 × 20','50 × 25','50 × 30','60 × 40','70 × 40'];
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

export function stickerPaper(p:StickerSettings) {
  return {width:(p.rotate?p.height:p.width)+p.gapX,height:(p.rotate?p.width:p.height)+p.gap};
}
export const invalidSize='Check dimensions, margins, copies and offsets. Offsets must stay within the sticker edges.';
export const invalidBars='The barcode and quiet zones need more width. Use a larger sticker or a shorter valid internal code.';
export const invalidModule='Module width is too small for this resolution. Increase the module width or check the printer DPI.';
export const invalidText='The content does not fit. Use a larger sticker, smaller text or fewer fields.';

// All geometry is in mm. A module is printed at the requested size, never scaled to fill the box.
export function labelLayout(record:RetailLabel, visible:Field[], p:StickerSettings,price:PriceType='cash',test=false) {
  if (!validSticker(stickerOnly(p))) return {error:invalidSize};
  const content = fields.filter(key=>visible.includes(key) &&
    (key!=='IMEI'||record.imei) && (key!=='Warranty'||record.warranty) &&
    (key!=='Brand and model'||record.brand||record.model));
  if (!content.length) return {error:invalidText};
  const space=p.width-p.left-p.right;
  const bars=content.includes('Barcode')?encodeBars(record.code):undefined;
  const barWidth=(bars?.modules??0)*p.moduleWidth;
  if(content.includes('Barcode')) {
    if(!bars) return {error:'Unsupported barcode. Check the identifier before printing.'};
    // A nominal 203 dpi thermal head is commonly entered as 8 dots/mm.
    const dots = Math.round(p.moduleWidth*p.dpi/25.4*100)/100;
    const minimum = bars.format==='CODE128' ? .165 : .24;
    if(dots<2 || p.moduleWidth<minimum) return {error:invalidModule};
    if(barWidth>space+1e-8) return {error:invalidBars,required:barWidth};
  }
  const line=p.labelFont*2.5/5.6;
  const fontMm=p.labelFont*25.4/72;
  const priceText=money(record[price]);
  const priceFont=Math.min(fontMm*1.25,space/(priceText.length*.61));
  if (content.includes('Selling price') && priceFont<Math.min(1.55,fontMm) ||
      content.includes('Barcode number') && record.code.length*fontMm*.61>space ||
      content.includes('IMEI') && space<fontMm*13 ||
      content.includes('SKU') && record.sku.length*fontMm*.61>space) return {error:invalidText};
  const mark=test?2.3:0;
  const textHeight=content.reduce((sum,key)=>sum+(key==='Barcode'?0:key==='Selling price'?line*1.2:line),mark);
  const available=p.height-p.top-p.bottom-textHeight;
  const barHeight=bars ? p.barHeight||available : 0;
  if (available+1e-8<barHeight || (bars && barHeight<5-1e-8) || (test && space<12)) return {error:invalidText};
  return {error:null,space,bars,barWidth,barHeight,content,line,priceFont,mark} as const;
}
export type StickerLayout = Extract<ReturnType<typeof labelLayout>,{error:null}>;
