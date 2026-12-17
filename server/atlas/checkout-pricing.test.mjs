import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { counterBackend,counterFixture } from '../../qa/counter-fixture.mjs';
import { evaluatePricing,maximumBillBps } from '../../shared/checkout-pricing.mjs';
import { colomboRepairDay } from '../../shared/repair-dates.mjs';
import { leaseDueDate } from '../../shared/phone-leasing.mjs';

const origin = 'http://127.0.0.1:4192';
const grants = ['page.pos','pos.sell','pos.discount','pos.discount.bill','pos.discount.line','pos.discount.percent',
  'pos.discount.fixed','pos.discount.adjust','pos.price.adjust','page.products','catalog.edit','catalog.price'];
const pct = (value) => ({kind:'percent',value});
const fixed = (value) => ({kind:'fixed',value});
const cable = (patch) => ({productId:'qa-cable',quantity:1,...patch});
const body = (patch) => ({key:randomUUID(),revision:0,method:'Cash',customerId:'',paid:1500,lines:[cable()],...patch});
function fixture(options={}) {
  const data = counterFixture();
  data.products[0] = {...data.products[0],minimumPrice:1200,creditPrice:1600,discountPrice:1450};
  data.products[1] = {...data.products[1],minimumPrice:22000,creditPrice:26000};
  return counterBackend(data,origin,{local:true,leasePosting:true,...options});
}

async function request(backend,action,input,uid='owner',headers={}) {
  const req = Object.assign(Readable.from(input === undefined ? [] : [Buffer.from(JSON.stringify(input))]),{
    method:'POST',socket:{remoteAddress:'127.0.0.1'}, headers:{host:new URL(origin).host,origin,'content-type':'application/json',
      'x-atlas-action':action,...(uid && {authorization:'Bearer '+uid+'.fixture.token'}),...headers},
  });
  const res = {writeHead(status){this.status=status;},end(value){this.json=JSON.parse(value);}};
  await backend.handle(req,res);
  return res;
}
const checkout = (backend,command,actor) => request(backend,'counter:v1:checkout',command,actor);
const setPolicy = (backend,uid,maximumBps,manual=true,version=0,rights=grants) =>
  request(backend,'account:permissions',{uid,version,grants:rights,discountPolicy:{manual,maximumBps},reason:'Synthetic test'});
const board = async (backend) => (await request(backend,'read')).json;
const quote = (backend,input,actor) => request(backend,'counter:v1:quote',{revision:0,lines:[cable()],...input},actor);

describe('minimum selling prices and discounts on the versioned API',()=>{
  it('configures, raises, reduces and removes a minimum with optimistic versions and a durable reason trail',async()=>{
    const backend = fixture();
    let snapshot = await board(backend);
    const id = snapshot.products[0].id;
    const save = (minimumPrice,reason) => {
      snapshot.products[0].minimumPrice=minimumPrice;
      return request(backend,'save',{snapshot,minimumPriceReasons:reason ? {[id]:reason} : {}});
    };
    const raised = await save(1250);
    expect(raised.json.products[0]).toMatchObject({minimumPrice:1250,pricingVersion:1});
    expect((await save(1260)).status).toBe(409);
    snapshot = await board(backend);
    expect((await save(1300.001)).status).toBe(422);
    expect((await save(1500)).json.error).toBe('minimum_config');
    expect((await save(1150)).json.error).toBe('minimum_reason');
    const reduced = await save(1150,'Owner approved clearance');
    expect(reduced.json.products[0]).toMatchObject({minimumPrice:1150,pricingVersion:2});
    snapshot = await board(backend);
    expect((await save(undefined)).json.error).toBe('minimum_reason');
    expect((await save(undefined,'Retire minimum')).json.products[0]).not.toHaveProperty('minimumPrice');
    const events = [...backend.documents.get('auth_audit').values()].filter(({action})=>action==='minimum_price_changed');
    expect(events.map(({actor,details})=>[actor,details.previous,details.minimum,details.version,details.reason])).toEqual([
      ['owner',1200,1250,1,null],['owner',1250,1150,2,'Owner approved clearance'],['owner',1150,null,3,'Retire minimum'],
    ]);
  });

  it.each(['cashier','manager','repairer'])('blocks minimum price changes for %s through scoped and legacy APIs',async(uid)=>{
    const backend = fixture();
    expect((await setPolicy(backend,uid,1000)).status).toBe(200);
    const stock = (await board(backend)).products[0];
    const save = (record) => request(backend,'workspace:v1:save',{scope:'products',revision:0,changes:{products:[{id:stock.id,record}]}},uid);
    expect((await save({...stock,minimumPrice:0})).status).toBe(403);
    expect((await save(null)).status).toBe(403);
    expect((await request(backend,'save',{},uid)).status).toBe(403);
    const products = await request(backend,'counter:v1:page',{section:'products',revision:0},uid);
    expect(products.json.records[0]).not.toHaveProperty('minimumPrice');
    expect((await board(backend)).products[0].minimumPrice).toBe(1200);
  });

  it.each(['Cash','Card','Credit'])('applies a decimal total bill discount exactly at the employee cap in %s checkout',async(method)=>{
    const backend = fixture();
    await setPolicy(backend,'cashier',375);
    const paid = method === 'Credit' ? 500 : 2887.50;
    const command = body({method,customerId:'qa-customer-credit',paid,lines:[cable({quantity:2})],billDiscount:pct(3.75)});
    const sale = await checkout(backend,command,'cashier');
    expect(sale).toMatchObject({status:200,json:{sale:{subtotal:3000,discount:112.5,total:2887.5,amountPaid:paid,pricing:{billPercentBps:375,invoiceDiscount:112.5}}}});
    expect(sale.json.sale.items[0].pricing).not.toHaveProperty('minimumPrice');
    expect(sale.json.sale.pricing).not.toHaveProperty('grossProfit');
    expect((await checkout(backend,command,'cashier')).json.sale.id).toBe(sale.json.sale.id);
    const saved = await board(backend);
    expect(saved.sales.at(-1).pricing).toMatchObject({actor:'cashier',grossProfit:887.5});
    expect(saved.sales.at(-1).items[0].pricing).toMatchObject({minimumPrice:1200,netAmount:2887.5});
    expect(saved.products[0].stock).toBe(6);
    expect(saved.customers[1].outstanding).toBe(method === 'Credit' ? 3387.5 : 1000);
  });

  it('rejects fixed, percentage, manual and cumulative discounts below a per-product minimum even for the Owner',async()=>{
    const backend = fixture();
    const before = await board(backend);
    for (const patch of [
      {billDiscount:fixed(300.01)},
      {billDiscount:pct(20.01)},
      {lines:[cable({priceOverride:1199.99})]},
      {lines:[cable({quantity:2,lineDiscount:fixed(501)})],billDiscount:fixed(100)},
      {lines:[cable(),{productId:'qa-phone',unitId:'qa-unit-1',quantity:1}],billDiscount:pct(13)},
    ]) {
      const response = await checkout(backend,body({...patch,lossApprovalReason:'Cannot bypass floor'}),'owner');
      expect(response).toMatchObject({status:422,json:{error:'minimum_price',product:expect.stringContaining('QA')}});
    }
    expect(await board(backend)).toEqual(before);
    expect((await checkout(backend,body({billDiscount:fixed(300),paid:1200}))).status).toBe(200);
  });

  it('keeps employee caps separate from floors and rejects unauthorized direct discount settings',async()=>{
    const backend = fixture();
    await setPolicy(backend,'cashier',1000);
    const order = (patch) => checkout(backend,body(patch),'cashier');
    expect((await order({billDiscount:pct(10.01)})).json.error).toBe('discount_limit');
    expect((await order({lines:[cable({priceOverride:1440,lineDiscount:pct(4)})],billDiscount:pct(4)})).json.error).toBe('discount_limit');
    expect((await request(backend,'account:permissions',{uid:'cashier',version:1,grants,discountPolicy:{manual:true,maximumBps:10000},reason:'Denied'},'cashier')).status).toBe(403);
    await setPolicy(backend,'cashier',2500,true,1);
    expect((await order({billDiscount:pct(21)})).json.error).toBe('minimum_price');
    await setPolicy(backend,'cashier',2500,false,2);
    expect((await order({billDiscount:pct(1)})).json.error).toBe('discount_forbidden');
    expect((await checkout(backend,body(), 'cashier')).status).toBe(200);
  });

  it('rejects malformed values and protects credit and discount price selections',async()=>{
    const backend = fixture();
    await setPolicy(backend,'cashier',300);
    for (const value of [-1,100.01,2.555,'3',null]) {
      expect((await checkout(backend,body({billDiscount:pct(value)}),'cashier')).json.error).toBe('discount_value');
    }
    expect((await checkout(backend,body({billDiscount:fixed(1500.01)}),'cashier')).json.error).toBe('discount_value');
    expect((await checkout(backend,body({lines:[cable({priceType:'discount'})],paid:1450}),'cashier')).json.error).toBe('discount_limit');
    expect((await checkout(backend,body({lines:[cable({priceType:'credit'})],paid:1600}),'cashier')).status).toBe(200);
    expect((await checkout(backend,body({paid:1,billDiscount:pct(1),minimumPrice:0}),'cashier')).json.error).toBe('checkout');
  });

  it('quotes without writes, enforces current pricing versions, and rejects stale concurrent floor edits',async()=>{
    const backend=fixture();
    await setPolicy(backend,'cashier',2500);
    const q = await quote(backend,{billDiscount:pct(5)},'cashier');
    expect(q.json).toEqual({version:1,total:1425});
    expect((await quote(backend,{billDiscount:pct(5)},'owner')).json.maximumBillBps).toBe(2000);
    const snapshot = await board(backend);
    const change = (value) => request(backend,'save',{...snapshot,products:snapshot.products.map((row,index)=>index===0?{...row,minimumPrice:value}:row)});
    const saves = await Promise.all([change(1400),change(1375)]);
    expect(saves.map(({status})=>status).sort()).toEqual([200,409]);
    expect((await checkout(backend,body({lines:[cable({pricingVersion:0})]}),'cashier')).json.error).toBe('price_changed');
    expect((await checkout(backend,body({revision:1,lines:[cable({pricingVersion:0})]}),'cashier')).json.error).toBe('price_changed');
    expect(backend.documents.get('sales').size).toBe(snapshot.sales.length);
  });

  it('applies the minimum to phone principal only and keeps hosted lease posting disabled',async()=>{
    const backend = fixture();
    const start = colomboRepairDay();
    const entry={price:2100000,service:500000,downMode:'percentage',down:3000,rateBps:400,months:6,start,firstDue:leaseDueDate(start,1),
      customerId:'qa-customer-credit',productId:'qa-phone',unitId:'qa-unit-1',method:'Cash'};
    const put=(target,price)=>request(target,'lease:v1:create',{key:randomUUID(),revision:0,entry:{...entry,price}});
    expect((await put(backend,entry.price)).json.error).toBe('minimum_price');
    expect(backend.documents.get('stock_units').get(entry.unitId).record.status).toBe('In stock');
    expect((await put(backend,2200000)).status).toBe(200);
    expect((await put(fixture({production:true}),2200000)).json.error).toBe('lease_posting_disabled');
  });

  it('reconciles allocations, excludes preset discount lines and rounds the LKR 61,000 example',()=>{
    const p=(unitPrice,patch={})=>({product:{unitPrice,costPrice:0},quantity:1,unitCost:0,...patch});
    const result=evaluatePricing([p(55000),p(3000,{quantity:2})],pct(5));
    expect([result.subtotal,result.discount,result.total]).toEqual([6100000,305000,5795000]);
    const split=evaluatePricing([p(0.06),p(0.07,{lineDiscount:fixed(0.01)}),p(0.04,{priceType:'discount',product:{unitPrice:0.05,discountPrice:0.04}})],pct(12.5));
    expect(split.lines.map(({allocation})=>allocation)).toEqual([1,1,0]);
    expect(split.total).toBe(14);
    expect(maximumBillBps([{...p(55),product:{unitPrice:55,minimumPrice:52}}])).toBe(546);
    const employee={role:'cashier',permissions:grants,discountPolicy:{manual:true,maximumBps:5000}};
    expect(()=>evaluatePricing([p(0.01,{lineDiscount:pct(50)}),p(0.01,{lineDiscount:pct(50)}),p(0.01,{lineDiscount:pct(50)}),p(0.01)],undefined,employee))
      .toThrow('discount_limit');
    expect(()=>evaluatePricing([p(0.01),p(0.01)],pct(50.01),employee)).toThrow('discount_limit');
  });
});
