export const stickerDefaults = {
  width:50, height:30, left:1, right:1, top:1, bottom:1, gapX:0, gap:0,
  offsetX:0, offsetY:0, labelFont:5.6, barHeight:0, moduleWidth:0.25, dpi:203,
  copies:1, rotate:false, shop:true, product:true, price:true, barcode:true, readable:true, sku:false,
};

export const stickerOnly = input => Object.fromEntries(Object.keys(stickerDefaults).map(key=>[key,input[key]]));

export function validSticker(s) {
  if (!s || typeof s!=='object' || Array.isArray(s) ||
      Object.keys(s).some(key=>!Object.hasOwn(stickerDefaults,key))) return false;
  const between=(value,min,max)=>Number.isFinite(value) && value>=min && value<=max;
  return between(s.width,1,1000) && between(s.height,1,1000) &&
    [s.left,s.right,s.top,s.bottom,s.gapX,s.gap].every(n=>between(n,0,1000)) &&
    between(s.offsetX,-s.left,s.right) && between(s.offsetY,-s.top,s.bottom) &&
    s.width>s.left+s.right && s.height>s.top+s.bottom &&
    between(s.labelFont,3,72) && between(s.barHeight,0,1000) && between(s.moduleWidth,0.01,10) &&
    between(s.dpi,100,2400) && Number.isInteger(s.dpi) && between(s.copies,1,500) && Number.isInteger(s.copies) &&
    [s.shop,s.product,s.price,s.barcode,s.readable,s.sku,s.rotate].every(value=>typeof value==='boolean') &&
    (s.shop || s.product || s.price || s.barcode || s.readable || s.sku);
}
