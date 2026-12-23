import { Readable } from 'node:stream';
import { describe,expect,it } from 'vitest';
import { counterBackend,counterFixture } from '../../qa/counter-fixture.mjs';

const origin='https://catalogue.example.test';
const filters={parent:'',child:'',query:'',page:1,size:10,missingMinimum:false,unassigned:false};
async function call(backend,action,input,actor='owner') {
  const request=Object.assign(Readable.from(input===undefined ? [] : [Buffer.from(JSON.stringify(input))]),{
    method:'POST',headers:{origin,'content-type':'application/json','x-atlas-action':action,
      ...(actor && {authorization:'Bearer '+actor+'.fixture.token'})},
  });
  const result={writeHead(status){this.status=status;},end(raw){this.json=JSON.parse(raw);this.bytes=Buffer.byteLength(raw);}};
  await backend.handle(request,result);
  return result;
}
function fixture(extra=25,orphan=false) {
  const data=counterFixture({catalog:extra});
  const phones=data.products.find(({id})=>id==='qa-phone');
  Object.assign(phones,{name:'Samsung parent only',model:'Galaxy A55',minimumPrice:22000});
  data.categories.push({id:'qa-sam',parentId:'qa-phones',en:'Samsung',ta:'சாம்சங்',active:true,order:1},
    {id:'qa-vivo',parentId:'qa-phones',en:'Vivo',ta:'விவோ',active:true,order:2});
  data.products.push({...phones,id:'samsung-1',name:'Samsung in child',category:'qa-sam',stock:0,barcode:'9000001',sku:'SAM1'},
    {...phones,id:'vivo-1',name:'Vivo in child',category:'qa-vivo',stock:0,barcode:'9000002',sku:'VIVO1'});
  if (orphan) data.products.push({...phones,id:'legacy-orphan',name:'Legacy without current category',category:'old-id',stock:0,barcode:'9000003',sku:'OLD1'});
  return counterBackend(data,origin);
}
const list=(backend,query={},actor='owner')=>call(backend,'catalog:v1:list',{...filters,...query},actor);
const counts=(backend,actor='owner')=>call(backend,'catalog:v1:counts',{},actor);
const ids=(response)=>response.json.records.map(({id})=>id);

describe('Products catalogue endpoints',()=>{
  it('loads only catalogue metadata for the shell and separates parent-only, Samsung and Vivo products',async()=>{
    const backend=fixture(0);
    const shell=await call(backend,'workspace:v1:root',{scope:'catalog'});
    expect(shell.json.sections).toEqual(['categories','media']);
    expect((await call(backend,'workspace:v1:page',{scope:'catalog',section:'products',revision:0})).status).toBe(403);
    expect(ids(await list(backend,{parent:'qa-phones'}))).toEqual(['qa-phone','samsung-1','vivo-1']);
    expect(ids(await list(backend,{parent:'qa-phones',child:'qa-sam'}))).toEqual(['samsung-1']);
    expect(ids(await list(backend,{parent:'qa-phones',child:'qa-vivo'}))).toEqual(['vivo-1']);
    expect((await list(backend,{parent:'qa-accessories',child:'qa-vivo'})).status).toBe(422);
    expect((await counts(backend)).json).toMatchObject({total:5,counts:{'qa-phones':3,'qa-sam':1,'qa-vivo':1}});
  });

  it('returns bounded pages, counts product records and filters before pagination',async()=>{
    const backend=fixture(73);
    const first=await list(backend);
    const second=await list(backend,{page:2});
    expect(first.json.records).toHaveLength(10);
    expect(second.json.records).toHaveLength(10);
    expect(first.json.count).toBe(78);
    expect(new Set([...ids(first),...ids(second)]).size).toBe(20);
    expect((await list(backend,{size:25})).json.records).toHaveLength(25);
    expect((await list(backend,{size:50})).json.records).toHaveLength(50);
    expect((await list(backend,{size:200})).status).toBe(422);
    expect(ids(await list(backend,{page:6,query:'Galaxy A55',parent:'qa-phones',child:'qa-vivo'}))).toEqual(['vivo-1']);
    expect(ids(await list(backend,{query:' 9000001 '}))).toEqual(['samsung-1']);
    expect(ids(await list(backend,{query:'SAM1'}))).toEqual(['samsung-1']);
    expect(ids(await list(backend,{query:'Samsung parent'}))).toEqual(['qa-phone']);
    expect(ids(await list(backend,{query:'.*'}))).toEqual([]);
    expect(first.bytes).toBeLessThan(1024*1024);
  });

  it('returns IMEIs only with inventory permission and hides sensitive prices in list responses',async()=>{
    const backend=fixture(0);
    expect((await list(backend,{},null)).status).toBe(401);
    expect((await list(backend,{},'cashier')).status).toBe(403);
    const employee=backend.documents.get('auth_profiles').get('cashier');
    employee.access={version:1,grants:['page.products']};
    expect(ids(await list(backend,{query:'990000000000001'},'cashier'))).toEqual([]);
    expect((await call(backend,'catalog:v1:units',{id:'qa-phone',revision:0},'cashier')).status).toBe(403);
    expect((await list(backend,{missingMinimum:true},'cashier')).status).toBe(403);
    expect((await list(backend,{unassigned:true},'cashier')).status).toBe(403);
    const product=(await list(backend,{query:'Galaxy A55'},'cashier')).json.records.find(({id})=>id==='qa-phone');
    expect(product.costPrice).toBe(0);
    expect(product).not.toHaveProperty('minimumPrice');
    employee.access.grants.push('page.inventory');
    expect(ids(await list(backend,{query:'990000000000001'},'cashier'))).toEqual(['qa-phone']);
    const stock=await call(backend,'catalog:v1:units',{id:'qa-phone',revision:0},'cashier');
    expect(stock.json.records.map(({imei})=>imei)).toEqual(['990000000000001','990000000000002']);
    expect(stock.json.records.every(({costPrice})=>costPrice===0)).toBe(true);
  });

  it('keeps the minimum price protected through catalogue writes and audits an Owner reduction',async()=>{
    const backend=fixture(0);
    const record=(await list(backend,{query:'Samsung parent'})).json.records[0];
    const command={scope:'products',revision:0,changes:{products:[{id:record.id,record:{...record,minimumPrice:21000}}]},
      minimumPriceReasons:{[record.id]:'QA verified adjustment'}};
    const profile=backend.documents.get('auth_profiles').get('cashier');
    profile.access={version:1,grants:['page.products','catalog.edit','catalog.price','catalog.minimum.view']};
    expect((await call(backend,'workspace:v1:save',command,'cashier')).status).toBe(403);
    expect((await call(backend,'workspace:v1:save',command)).status).toBe(200);
    const audit=[...backend.documents.get('auth_audit').values()].find(({action})=>action==='minimum_price_changed');
    expect(audit.details).toMatchObject({previous:22000,minimum:21000,reason:'QA verified adjustment'});
  });

  it('saves exact assignments, preserves a renamed category link and retains unrelated historical records',async()=>{
    const backend=fixture(0,true);
    expect((await counts(backend)).json.unassigned).toBe(1);
    expect(ids(await list(backend,{unassigned:true}))).toEqual(['legacy-orphan']);
    const source=(await list(backend,{query:'SAM1'})).json.records[0];
    const add={...source,id:'samsung-2',sku:'SAM2',barcode:'9000004',name:'Samsung new'};
    const write=(changes,revision)=>call(backend,'workspace:v1:save',{scope:'products',revision,changes});
    expect((await write({products:[{id:add.id,record:add}]},0)).status).toBe(200);
    const category=backend.documents.get('categories').get('qa-sam').record;
    expect((await write({categories:[{id:category.id,record:{...category,en:'Samsung handsets'}}]},1)).status).toBe(200);
    expect(ids(await list(backend,{parent:'qa-phones',child:'qa-sam'}))).toEqual(['samsung-1','samsung-2']);
    const old=(await list(backend,{query:'SAM2'})).json.records[0];
    expect((await write({products:[{id:old.id,record:{...old,category:'qa-vivo'}}]},2)).status).toBe(200);
    expect(ids(await list(backend,{parent:'qa-phones',child:'qa-vivo'}))).toEqual(['samsung-2','vivo-1']);
    expect((await write({products:[{id:old.id,record:{...old,category:'missing'}}]},3)).status).toBe(422);
    expect(backend.documents.get('products').get('legacy-orphan').record.category).toBe('old-id');
    const tracked=(await list(backend,{query:'Samsung parent'})).json.records[0];
    expect((await write({products:[{id:tracked.id,record:{...tracked,serialized:false}}]},3)).status).toBe(422);
    expect(backend.documents.get('stock_units').size).toBe(2);
    expect(backend.documents.get('sales').size).toBe(2);
  });
});

it('requires current label and inventory grants and projects retail data without financial fields',async()=>{
  const backend=fixture(0);
  const employee=backend.documents.get('auth_profiles').get('cashier');
  const labels=()=>call(backend,'catalog:v1:labels',{ids:['qa-cable','qa-phone']},'cashier');
  employee.access={version:1,grants:['page.products']};
  expect((await labels()).status).toBe(403);
  employee.access.grants.push('catalog.labels');
  const products=await labels();
  expect(products.json.records).toMatchObject([{productId:'qa-cable',cash:1500}]);
  employee.access.grants.push('page.inventory');
  const data=await labels();
  expect(data.json.records).toHaveLength(3);
  expect(JSON.stringify(data.json)).not.toMatch(/cost|minimum|purchase|seller|profit|22000|19000/i);
  employee.access.grants=['page.products','page.inventory'];
  expect((await labels()).status).toBe(403);
});

it('separates employee printer checks from Owner configuration and posting',async()=>{
  const backend=fixture(0);
  const employee=backend.documents.get('auth_profiles').get('cashier');
  employee.access={version:1,grants:[]};
  const check=()=>call(backend,'printer:test',undefined,'cashier');
  expect((await check()).status).toBe(403);
  employee.access.grants=['printer.test'];
  expect((await check()).json).toEqual({allowed:true});
  expect((await call(backend,'printer:configure',undefined,'cashier')).status).toBe(403);
  expect((await call(backend,'printer:configure')).status).toBe(200);
  expect((await call(backend,'printer:test',undefined,null)).status).toBe(401);
  employee.access.grants=[];
  expect((await check()).status).toBe(403);
});
