export const stickerDefaults = {
  columns:1, mediaWidth:0, mediaLeft:0, mediaRight:0, priceFont:0,
  width:50, height:30, left:1, right:1, top:1, bottom:1, gapX:0, gap:0,
  offsetX:0, offsetY:0, labelFont:5.6, barHeight:0, moduleWidth:0.25, dpi:203,
  copies:1, rotate:false, shop:true, product:true, price:true, barcode:true, readable:true, sku:false,
};

export const stickerOnly = input => Object.fromEntries(Object.keys(stickerDefaults).map(key=>[key,input[key]]));

// Zero media width means automatic. Legacy single-column jobs included the
// horizontal gap after the sticker, so keep it as trailing liner on old rolls.
export function rollGeometry(p) {
  const faceWidth=p.rotate?p.height:p.width;
  const faceHeight=p.rotate?p.width:p.height;
  const area=p.columns*faceWidth+(p.columns-1)*p.gapX;
  const minimum=p.mediaLeft+area+p.mediaRight;
  const auto=minimum+(p.columns===1?p.gapX:0);
  return {faceWidth,faceHeight,area,minimum,width:p.mediaWidth||auto,height:faceHeight+p.gap};
}

export function validSticker(s) {
  if (!s || typeof s!=='object' || Array.isArray(s) ||
      Object.keys(s).some(key=>!Object.hasOwn(stickerDefaults,key))) return false;
  // Optional roll fields keep existing v4 device settings and shop backups readable.
  s={columns:1,mediaWidth:0,mediaLeft:0,mediaRight:0,priceFont:0,...s};
  const between=(value,min,max)=>Number.isFinite(value) && value>=min && value<=max;
  const roll=rollGeometry(s);
  return Number.isInteger(s.columns) && between(s.columns,1,4) &&
    [s.mediaWidth,s.mediaLeft,s.mediaRight].every(n=>between(n,0,1000)) &&
    roll.width+1e-8>=roll.minimum && roll.width<=1000 && roll.height<=1000 &&
    (s.priceFont===0 || between(s.priceFont,3,72)) &&
    between(s.width,1,1000) && between(s.height,1,1000) &&
    [s.left,s.right,s.top,s.bottom,s.gapX,s.gap].every(n=>between(n,0,1000)) &&
    between(s.offsetX,-s.left,s.right) && between(s.offsetY,-s.top,s.bottom) &&
    s.width>s.left+s.right && s.height>s.top+s.bottom &&
    between(s.labelFont,3,72) && between(s.barHeight,0,1000) && (s.moduleWidth===0 || between(s.moduleWidth,0.01,10)) &&
    between(s.dpi,100,2400) && Number.isInteger(s.dpi) && between(s.copies,1,500) && Number.isInteger(s.copies) &&
    [s.shop,s.product,s.price,s.barcode,s.readable,s.sku,s.rotate].every(value=>typeof value==='boolean') &&
    (s.shop || s.product || s.price || s.barcode || s.readable || s.sku);
}
