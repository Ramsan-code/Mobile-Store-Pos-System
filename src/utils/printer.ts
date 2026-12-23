import { fields, encodeBars, labelLayout, type Field } from './labels';
import { testCode } from '../../shared/retail-labels.mjs';
import { stickerDefaults, stickerOnly, validSticker, type StickerSettings } from '../../shared/sticker-settings.mjs';

export const printerKey = 'gunam-printer-v1';
export const printerDefaults = {paper:'80', font:10, margin:3, landscape:false,...stickerDefaults};
export type PrinterSettings = typeof printerDefaults;
export const testBars = encodeBars(testCode)!;
export function validPrinter(p:PrinterSettings) {
  return !!p && ['58','80','A4'].includes(p.paper) && Number.isFinite(p.font) && p.font>=8 && p.font<=14
    && Number.isFinite(p.margin) && p.margin>=0 && p.margin<=8 && typeof p.landscape==='boolean'
    && validSticker(stickerOnly(p));
}
export function savedPrinter(shop?:StickerSettings):PrinterSettings | undefined {
  const fallback=shop && validSticker(shop)?{...printerDefaults,...shop}:undefined;
  try {
    const value = JSON.parse(localStorage.getItem(printerKey) ?? 'null');
    if (!value) return fallback;
    // Retain the previous single margin and barcode-number behavior on existing tills.
    const legacy = typeof value.inset==='number' ? {
      left:value.inset,right:value.inset,top:value.inset,bottom:value.inset,readable:value.barcode,
    } : {};
    const p={...printerDefaults,...legacy,...value};
    if(validPrinter(p)) return value.useShopSticker ? {...p,...(shop??stickerDefaults)} : p;
  } catch { /* Unavailable storage falls back to the shop default. */ }
  return fallback;
}
export function stickerFields(p:StickerSettings) {
  const show:Partial<Record<Field,boolean>> = {
    'Shop name':p.shop,'Product name':p.product,'Selling price':p.price,Barcode:p.barcode,'Barcode number':p.readable,SKU:p.sku,
  };
  return fields.filter(key=>show[key]);
}
export function testRecord(barcodeTest:boolean) {
  return {productId:'test',name:barcodeTest?'USB-C cable':'Phone case',sku:'TEST-01',code:testCode,cash:barcodeTest?2350:1500};
}
export function testLabelLayout(p:PrinterSettings,barcodeTest:boolean) {
  return labelLayout(testRecord(barcodeTest),stickerFields({...p,barcode:barcodeTest||p.barcode}),p,'cash',true);
}
