import { describe,expect,it } from 'vitest';
import { deviceCode,duplicateCode,productCode,retailLabels } from '../../shared/retail-labels.mjs';
import { stickerDefaults, rollGeometry, validSticker } from '../../shared/sticker-settings.mjs';
import { packRows, threeColumnPreset, invalidRoll, invalidBars, invalidModule, invalidSize, invalidText, stickerPaper, defaults,encodeBars,labelLayout,purchaseLabels,requestedCopies,sizes } from './labels';
import { money } from './presentation';
import type { Product,StockUnit } from '../types/database';

const phone:Product={id:'demo',name:'Phone',sku:'P1',barcode:'0036000291452',active:true,
  category:'Phones',serialized:true,unitPrice:90000,costPrice:30000,minimumPrice:32000,lowStockAt:1,stock:1};
const device:StockUnit={id:'device',productId:'demo',condition:'Used',purchaseId:'receipt',
  imei:'990000000000001',imei2:'990000000000002',status:'In stock',serialNumber:'SER123',
  color:'Black',receivedAt:'2026-12-01',costPrice:25000,
  purchasePricing:{unitPrice:55000,creditPrice:60000,discountPrice:51000,minimumPrice:40100}};
describe('retail labels',()=>{
  it.each([['0036000291452','EAN13'],['036000291452','UPC'],['96385074','EAN8'],['000001','CODE128']])('preserves %s', (barcode,format)=>{
    expect(productCode({...phone,barcode})).toBe(barcode);
    expect(encodeBars(barcode)?.format).toBe(format);
  });
  it('stably derives a Code 128 value and rejects collisions across SKU, manufacturer, device and generated codes',()=>{
    const blank={...phone,barcode:''};
    const code=productCode(blank);
    expect(encodeBars(code)?.format).toBe('CODE128');
    expect(productCode(Object.assign({},blank,{unitPrice:1}))).toBe(code);
    for (const barcode of [code.toLowerCase(),phone.sku,device.imei2!,deviceCode(device)]) {
      expect(duplicateCode([blank,{...phone,id:'second',sku:'P2',barcode}],[device])).toBe(true);
    }
    expect(duplicateCode([phone,{...phone,id:'second',sku:'P2'}],[])).toBe(true);
  });
  it('selects one dual-SIM unit and only its public selling prices',()=>{
    const {records}=retailLabels([phone],[device,{...device,id:'old',status:'Sold'}],'Shop');
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({cash:55000,credit:60000,discount:51000,code:deviceCode(device)});
    expect(money(records[0].cash)).toBe('Rs. 55,000.00');
    expect(JSON.stringify(records)).not.toMatch(/minimum|cost|purchase|imei2|40100|25000/i);
    expect(retailLabels([phone],[{...device,purchasePricing:undefined}],'Shop').records[0].cash).toBeUndefined();
  });
  it('uses received quantities and one label per sellable device, including replacements',()=>{
    const requests=purchaseLabels([{productId:'cable',quantity:5,devices:[]},
      {productId:'demo',quantity:2,devices:[{unitId:'device',status:'In stock'},{unitId:'old',status:'Returned to supplier'}],
        replacements:[{unitId:'new',status:'In stock'}]}]);
    expect(requests).toEqual([{productId:'cable',quantity:5},{productId:'demo',unitId:'device'},{productId:'demo',unitId:'new'}]);
    const row=retailLabels([phone],[device],'Shop').records[0];
    expect(requestedCopies(requests,row)).toBe(1);
    expect(requestedCopies(requests,{...row,productId:'cable',unitId:undefined})).toBe(5);
  });
  it('checks each preset against the actual symbol with quiet zones and accepts text-only stock',()=>{
    const row=retailLabels([phone],[device],'Shop').records[0];
    for (const size of sizes) {
      const [width,height]=size.split(' × ').map(Number);
      const p={...stickerDefaults,width,height,dpi:300,moduleWidth:.24};
      expect(labelLayout(row,['Selling price'],p).error).toBeNull();
      const layout=labelLayout(row,defaults,p);
      if (width>=40) expect(layout.barHeight).toBeGreaterThanOrEqual(5);
      else expect(layout.error).toBe(invalidBars);
    }
    expect(labelLayout({...row,code:'A'.repeat(80)},defaults,stickerDefaults).error).toBe(invalidBars);
    expect(encodeBars('bad\ncode')).toBeUndefined();
  });
  it('keeps the exact module width, prices and minimum bar height on compact layouts',()=>{
    const row={...retailLabels([phone],[device],'Shop').records[0],code:'12',cash:850};
    const p={...stickerDefaults,width:20,height:10,moduleWidth:.17,dpi:300,top:.25,bottom:.25,barHeight:5.5};
    const visible=['Selling price','Barcode'] as const;
    const layout=labelLayout(row,[...visible],p);
    expect(layout.error).toBeNull();
    expect(layout.barWidth).toBeCloseTo(encodeBars(row.code)!.modules*.17);
    expect(layout.barHeight).toBe(5.5);
    expect(labelLayout(row,[...visible],{...p,dpi:203}).error).toBe(invalidModule);
    expect(labelLayout(row,[...visible],{...p,barHeight:4}).error).toBe(invalidText);
    expect(labelLayout(row,[...visible],{...p,barHeight:9}).error).toBe(invalidText);
    expect(labelLayout(row,[...visible],{...p,offsetX:1.1}).error).toBe(invalidSize);
    expect(stickerPaper({...p,width:21.5,height:10.25,rotate:true,gapX:.5,gap:1})).toEqual({width:10.75,height:22.5});
  });
});

describe('roll printing',()=>{
  const roll={...stickerDefaults,...threeColumnPreset};
  it.each([[3,1,3],[9,3,3],[30,10,3],[10,4,1]])('packs %i labels in %i rows without filling unused slots',(count,n,last)=>{
    const codes=Array.from({length:count},(_,i)=>'P'+i);
    const rows=packRows(codes,3);
    expect(rows).toHaveLength(n);
    expect(rows.at(-1)).toHaveLength(last);
    expect(rows.flat()).toEqual(codes);
  });
  it.each([1,2,3,4])('positions %i columns on the correct pitch',columns=>{
    const area=columns*30+(columns-1)*2;
    const p={...roll,columns};
    expect(rollGeometry(p)).toMatchObject({area,height:17});
    expect(stickerPaper({...p,mediaLeft:1.25,mediaRight:.75,mediaWidth:area+2})).toEqual({width:area+2,height:17});
    expect(validSticker({...p,mediaLeft:1.25,mediaRight:.75,mediaWidth:area+1.99})).toBe(false);
  });
  it('rejects out-of-bounds rolls, offsets and prices and preserves each barcode width',()=>{
    const item={productId:'a',name:'Test',sku:'a',cash:2350,code:'DEMO-0001'};
    const visible=['Selling price','Barcode','Barcode number'] as const;
    const check=(patch:Partial<typeof roll>)=>labelLayout(item,[...visible],{...roll,...patch},'cash',true);
    expect(check({}).barWidth).toBeCloseTo(24.99);
    expect(check({mediaWidth:93.9}).error).toBe(invalidRoll);
    expect(check({offsetX:.51}).error).toBe(invalidSize);
    expect(check({priceFont:24}).error).toBe(invalidText);
    expect(check({dpi:203}).error).toBe(invalidBars);
    expect(check({moduleWidth:.1}).error).toBe(invalidModule);
    for(const columns of [0,-1,2.5,5]) expect(validSticker({...roll,columns})).toBe(false);
  });
});
