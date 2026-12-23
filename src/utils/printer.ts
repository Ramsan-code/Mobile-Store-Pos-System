import { defaults, encodeBars, type Field } from './labels';
import { testCode } from '../../shared/retail-labels.mjs';

export const printerKey = 'gunam-printer-v1';
export const printerDefaults = {
  paper:'80', font:10, margin:3, landscape:false,
  width:50, height:30, inset:1, gap:0, copies:1, rotate:false,
  shop:true, product:true, price:true, barcode:true,
};
export type PrinterSettings = typeof printerDefaults;
export const testBars = encodeBars(testCode)!;
export function validPrinter(p:PrinterSettings) {
  const between = (n:number,min:number,max:number)=>Number.isFinite(n) && n>=min && n<=max;
  return !!p && ['58','80','A4'].includes(p.paper) && between(p.font,8,14) && between(p.margin,0,8)
    && between(p.width,20,150) && between(p.height,10,150) && between(p.inset,0,10)
    && between(p.gap,0,20) && between(p.copies,1,500) && Number.isInteger(p.copies)
    && [p.shop,p.product,p.price,p.barcode,p.rotate,p.landscape].every(value=>typeof value==='boolean')
    && (p.shop || p.product || p.price || p.barcode);
}
export function savedPrinter():PrinterSettings | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(printerKey) ?? 'null');
    if (validPrinter(value)) return value;
  } catch { /* Invalid or unavailable browser storage uses the built-in layout. */ }
}
export function stickerFields(p:PrinterSettings) {
  const show:Partial<Record<Field,boolean>> = {
    'Shop name':p.shop,'Product name':p.product,'Selling price':p.price,Barcode:p.barcode,'Barcode number':p.barcode,
  };
  return defaults.filter(key=>show[key]);
}
export function testLabelLayout(p:PrinterSettings,barcodeTest:boolean) {
  const barcode = barcodeTest || p.barcode;
  const space = p.width-2*p.inset;
  const text = 2.6 + (p.shop?2.5:0) + (p.product?2.5:0) + (p.price?3.1:0) + (barcode?2.3:0);
  const bars = p.height-2*p.inset-text;
  if (space<18 || bars<0 || barcode && (space/testBars.modules<.24 || bars<5)) return;
  return {barcode,bars,space};
}
