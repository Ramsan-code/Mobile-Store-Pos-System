import { createHash, randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { canAccessPath, effectiveGrants, hasAccess, suggestedTemplate } from '../../shared/employee-access.mjs';
import { counterBackend, counterFixture } from '../../qa/counter-fixture.mjs';

const origin = 'https://permissions.example.test';
function fixture() {
  return counterBackend(counterFixture({catalog:80}),origin);
}

async function api(backend, actor, action, payload, headers = {}) {
  const req = Object.assign(Readable.from(payload === undefined ? [] : [Buffer.from(JSON.stringify(payload))]),{
    method:'POST',headers:{origin,authorization:'Bearer ' + actor + '.test.token','x-atlas-action':action,'content-type':'application/json',...headers},
  });
  const res = {writeHead(status){this.status=status;},end(value){this.json=JSON.parse(value);}};
  await backend.handle(req,res);
  return res;
}

const assign = (backend,uid,grants,version=0,actor='owner') => api(backend,actor,'account:permissions',{
  uid,grants,version,reason:'Synthetic permission change',
});
const scope = (backend,actor,selected) => api(backend,actor,'workspace:v1:root',{scope:selected});
const page = (backend,actor,selected,section,revision=0) => api(backend,actor,'workspace:v1:page',{scope:selected,section,revision});
const change = (backend,actor,selected,changes,revision=0) => api(backend,actor,'workspace:v1:save',{scope:selected,changes,revision});
const fixtureDigest = (backend,key) => createHash('sha256').update(JSON.stringify([...backend.documents.get(key).values()])).digest('hex');

describe('employee permission enforcement',() => {
  it('keeps known legacy grants and denies empty, unknown, Owner-only and nested unregistered access',() => {
    const manager = {role:'manager'};
    expect(hasAccess(manager,'page.products')).toBe(true);
    expect(canAccessPath(manager,'/warranty/example')).toBe(true);
    expect(canAccessPath(manager,'/warranty/example/unregistered')).toBe(false);
    expect(canAccessPath({role:'admin'},'/unregistered')).toBe(false);
    expect(canAccessPath({role:'manager',access:{grants:[]}},'/products')).toBe(false);
    expect(effectiveGrants({role:'manager',access:{grants:['catalog.edit','new-action','page.backup']}})).toEqual([]);
    expect(hasAccess({role:'cashier',access:{grants:['page.warranty','warranty.approve']}},'page.warranty')).toBe(false);
    expect(suggestedTemplate('repairer')).toContain('repairs.intake');
  });

  it('stores individual access, returns verified session grants and records immutable audit changes',async() => {
    const backend = fixture();
    expect((await assign(backend,'repairer',['page.repairs','repairs.intake'])).status).toBe(200);
    const session = await api(backend,'repairer','account:session');
    expect(session.json).toMatchObject({role:'repairer',permissionMode:'explicit',permissionVersion:1,permissions:['page.repairs','repairs.intake']});
    expect((await scope(backend,'repairer','repairs')).status).toBe(200);
    expect((await scope(backend,'repairer','inventory')).status).toBe(403);
    const events = await api(backend,'owner','account:permission-history',{uid:'repairer'});
    expect(events.json.events[0]).toMatchObject({actor:'owner',target:'repairer',details:{
      employeeId:'qa-employee',version:1,previous:[],updated:['page.repairs','repairs.intake'],granted:['page.repairs','repairs.intake'],
      revoked:[],reason:'Synthetic permission change',
    }});
    expect((await api(backend,'repairer','account:permission-history',{uid:'repairer'})).status).toBe(403);
  });

  it('denies self and peer grants, invalid grants and all changes to the Owner account',async() => {
    const backend = fixture();
    for (const uid of ['manager','repairer']) expect((await assign(backend,uid,['page.finance'],0,'manager')).status).toBe(403);
    expect((await assign(backend,'owner',[])).status).toBe(403);
    expect((await api(backend,'owner','account:disable',{uid:'owner'})).status).toBe(403);
    for (const grants of [['page.warranty'],['page.accounts'],['pos.sell'],['unknown'],['page.pos','page.pos']]) {
      expect((await assign(backend,'cashier',grants)).status).toBe(422);
    }
    expect((await api(backend,'owner','account:permissions',{uid:'cashier',grants:[],version:0})).status).toBe(422);
  });

  it('removes previously granted access immediately and serializes concurrent Owner changes',async() => {
    const backend = fixture();
    expect((await assign(backend,'cashier',['page.products'])).status).toBe(200);
    const concurrent = await Promise.all([
      assign(backend,'cashier',[],1), assign(backend,'cashier',[],1),
    ]);
    expect(concurrent.map(({status})=>status).sort()).toEqual([200,409]);
    expect((await api(backend,'cashier','workspace:v1:root',{scope:'products'},{'x-pos-permission-version':'1'})).json.error).toBe('profile_changed');
    expect((await scope(backend,'cashier','products')).status).toBe(403);
    expect((await scope(backend,'cashier','account')).status).toBe(200);
    expect((await api(backend,'cashier','account:session')).json.permissions).toEqual([]);
    const history = await api(backend,'owner','account:permission-history',{uid:'cashier'});
    expect(history.json.events).toHaveLength(2);
    expect(history.json.events.find(({details})=>details.version === 2).details.revoked).toEqual(['page.products']);
  });

  it('serves bounded product projections and denies all legacy workspace access to limited accounts',async() => {
    const backend = fixture();
    expect((await assign(backend,'cashier',['page.products'])).status).toBe(200);
    const response = await page(backend,'cashier','products','products');
    expect(response.json.records).toHaveLength(64);
    expect(response.json.next).toBeTruthy();
    expect(response.json.records.every(({costPrice})=>costPrice === 0)).toBe(true);
    expect((await page(backend,'cashier','products','stockUnits')).status).toBe(403);
    for (const section of ['incomes','expenses','employees','salaryPayments','payments','sales','auditLogs']) expect((await page(backend,'cashier','products',section)).status).toBe(403);
    for (const action of ['read','save','checkout','lookup_checkout','backup']) expect((await api(backend,'cashier',action,{})).status).toBe(403);
    expect((await api(backend,'manager','read')).status).toBe(403);
    expect((await api(backend,'owner','read')).status).toBe(200);
  });

  it('enforces product name, selling price, cost and inventory permissions independently',async() => {
    const backend = counterBackend(counterFixture(),origin);
    await assign(backend,'cashier',['page.products','catalog.edit']);
    const {json:{records}} = await page(backend,'cashier','products','products');
    const original = records.find(({id})=>id === 'qa-cable');
    const save = (patch,revision = 0) => change(backend,'cashier','products',{products:[{id:original.id,record:{...original,...patch}}]},revision);
    expect((await save({unitPrice:1})).status).toBe(403);
    expect((await save({costPrice:120})).status).toBe(403);
    expect((await save({stock:79})).status).toBe(403);
    expect((await save({name:'QA Renamed cable'})).status).toBe(200);
    const stored = backend.documents.get('products').get(original.id).record;
    expect(stored.name).toBe('QA Renamed cable');
    expect(stored.costPrice.toString()).toBe('1000.00');
    expect((await api(backend,'cashier','account:session')).json.permissions).toContain('catalog.edit');
  });

  it('allows viewing POS without selling, and allows selling without discount or approval',async() => {
    const backend = fixture();
    const request = {key:randomUUID(),revision:0,lines:[{productId:'qa-cable',quantity:1}],method:'Cash',customerId:'',discount:0,paid:1500};
    await assign(backend,'cashier',['page.pos']);
    expect((await api(backend,'cashier','counter:v1:bootstrap')).status).toBe(200);
    expect((await api(backend,'cashier','counter:v1:checkout',request)).status).toBe(403);
    await assign(backend,'cashier',['page.pos','pos.sell'],1);
    expect((await api(backend,'cashier','counter:v1:checkout',{...request,discount:100,paid:1400})).status).toBe(403);
    expect((await api(backend,'cashier','counter:v1:checkout',{...request,lines:[{...request.lines[0],priceType:'discount'}]})).status).toBe(403);
    const sale = await api(backend,'cashier','counter:v1:checkout',request);
    expect(sale.status).toBe(200);
    expect(sale.json.sale.items[0]).not.toHaveProperty('unitCost');
  });

  it('protects warranties, lease reversal, finance corrections and deactivated sessions',async() => {
    const backend = fixture();
    for (const action of ['approval','cancel','verify-correct','verify-decide','coverage']) {
      expect((await api(backend,'manager','warranty:v1:write',{action})).status).toBe(403);
      expect((await api(backend,'cashier','warranty:v1:write',{action})).status).toBe(403);
    }
    await assign(backend,'manager',['page.finance','finance.income','page.leases','leases.pay']);
    expect((await api(backend,'manager','finance:v1:edit',{})).status).toBe(403);
    expect((await api(backend,'manager','finance:v1:create',{type:'expense'})).status).toBe(403);
    expect((await api(backend,'manager','lease:v1:reverse',{})).status).toBe(403);
    expect((await api(backend,'manager','lease:v1:pay',{})).json.error).toBe('lease_posting_disabled');
    expect((await api(backend,'owner','account:disable',{uid:'manager'})).status).toBe(200);
    expect((await api(backend,'manager','finance:v1:session',{})).json.error).toBe('account_disabled');
  });

  it('scopes delegated Finance reads and allows only the specifically assigned write',async()=>{
    const backend = fixture();
    await assign(backend,'repairer',['page.finance','finance.income']);
    const query = {from:'2026-12-01',to:'2026-12-31',page:1,pageSize:10,type:'',search:'',party:'',category:'',method:''};
    const directory = await api(backend,'repairer','finance:v1:session',{});
    expect(directory.json.parties).toEqual([]);
    const ledger = await api(backend,'repairer','finance:v1:page',query);
    expect(ledger.status).toBe(200);
    expect(ledger.json.records.map(({id})=>id)).toEqual(['qa-expense']);
    expect(JSON.stringify(ledger.json)).not.toContain('qa-employee');
    expect((await api(backend,'repairer','finance:v1:export',query)).status).toBe(403);
    const entry = { date:'2026-12-16',amount:60,paymentMethod:'Cash',description:'QA entry',category:'Other',reference:'',notes:'' };
    const input = {id:'qa-new-income',type:'income',revision:0,entry};
    expect((await api(backend,'repairer','finance:v1:create',{...input,entry:{...entry,party:{type:'employee',id:'qa-employee'}}})).status).toBe(403);
    expect((await api(backend,'repairer','finance:v1:create',input)).status).toBe(200);
    expect(backend.documents.get('incomes').get(input.id).record.description).toBe('QA entry');
  });

  it('omits historical costs unless that distinct permission is granted',async()=>{
    const backend = counterBackend(counterFixture(),origin);
    await assign(backend,'cashier',['page.reports','reports.financial','page.invoices']);
    const report = await page(backend,'cashier','reports','sales');
    expect(report.json.records[0].items[0]).not.toHaveProperty('unitCost');
    const invoice = await api(backend,'cashier','history:v1:invoice',{invoice:'qa-sale-0'});
    expect(invoice.json.sale.items[0]).not.toHaveProperty('unitCost');
    await assign(backend,'cashier',['page.reports','reports.financial','reports.cost'],1);
    expect((await page(backend,'cashier','reports','sales')).json.records[0].items[0].unitCost).toBe(1000);
    expect((await api(backend,'cashier','history:v1:invoice',{invoice:'qa-sale-0'})).status).toBe(403);
  });

  it('stores templates separately without granting existing employees or changing business records',async() => {
    const backend = fixture();
    const before = fixtureDigest(backend,'sales');
    const request = {role:'repairer',version:0,grants:['page.repairs'],reason:'QA template'};
    expect((await api(backend,'owner','account:template',request)).status).toBe(200);
    expect((await api(backend,'owner','account:template',request)).status).toBe(409);
    expect((await api(backend,'owner','account:list')).json.templates.repairer).toEqual(['page.repairs']);
    expect((await scope(backend,'repairer','repairs')).status).toBe(403);
    expect(fixtureDigest(backend,'sales')).toBe(before);
  });
});
