export interface StickerSettings {
  columns:number; mediaWidth:number; mediaLeft:number; mediaRight:number; priceFont:number;
  width:number; height:number; left:number; right:number; top:number; bottom:number; gapX:number; gap:number;
  offsetX:number; offsetY:number; labelFont:number; barHeight:number; moduleWidth:number; dpi:number;
  copies:number; rotate:boolean; shop:boolean; product:boolean; price:boolean; barcode:boolean; readable:boolean; sku:boolean;
}
export function rollGeometry(input:StickerSettings):{faceWidth:number;faceHeight:number;area:number;minimum:number;width:number;height:number};
export const stickerDefaults:StickerSettings;
export function stickerOnly(input:StickerSettings):StickerSettings;
export function validSticker(input:unknown):input is StickerSettings;
