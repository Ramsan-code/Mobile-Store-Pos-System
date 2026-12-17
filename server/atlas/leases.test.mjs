import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { describe,expect,it } from 'vitest';
import { counterBackend,counterFixture } from '../../qa/counter-fixture.mjs';
import { colomboRepairDay } from '../../shared/repair-dates.mjs';
import { leaseBalance,leaseDueDate,leaseIncome,leaseList,leaseReceipt,paymentMovement,quoteLease,validStoredLeases } from '../../shared/phone-leasing.mjs';
import { validateSnapshot } from './schema.mjs';

const origin='http://127.0.0.1:4192';
const day=colomboRepairDay();
const start=day;
const firstDue=leaseDueDate(day,1);
const base={price:5850000,service:290000,downMode:'percentage',down:3000,rateBps:400,months:6,start,firstDue};
const terms={...base,customerId:'qa-customer-credit',productId:'qa-phone',unitId:'qa-unit-1',method:'Cash'};
const jsonCommand=(revision,entry,key=randomUUID())=>({key,revision,entry});
const flags={local:true,leasePosting:true};

async function call(backend,action,input,actor='owner',kind='lease:v1:',httpOrigin=origin) {
  const raw=input===undefined?[]:[Buffer.from(JSON.stringify(input))];
  const req=Object.assign(Readable.from(raw),{method:'POST',socket:{remoteAddress:'127.0.0.1'},headers:{host:new URL(httpOrigin).host,origin:httpOrigin,'content-type':'application/json',
    'x-atlas-action':kind+action,...(actor&&{authorization:`Bearer ${actor}.test.token`})}});
  const res={writeHead(status){this.status=status;},end(body){this.json=JSON.parse(body);}};
  await backend.handle(req,res);
  return res;
}
const detail=(backend,id)=>call(backend,'detail',{id});
const pay=(backend,revision,saleId,amount,reference='')=>call(backend,'pay',jsonCommand(revision,{
  saleId,amount,date:day,method:'Bank transfer',reference,notes:'Disposable payment',
}));

describe('phone leasing calculator',()=>{
  it('matches the handwritten example and allocates each installment exactly',()=>{
    const quote=quoteLease(base);
    expect(quote).toMatchObject({downCents:1842000,principal:4298000,interest:1031520,balance:5329520,total:7171520});
    expect(quote.schedule.map(({amount})=>amount)).toEqual([888253,888253,888253,888253,888253,888255]);
    for(const [key,value] of Object.entries(quote.outstanding)) {
      expect(quote.schedule.reduce((sum,installment)=>sum+installment.parts[key],0)).toBe(value);
    }
    for(const row of quote.schedule) expect(Object.values(row.parts).reduce((a,b)=>a+b)).toBe(row.amount);
    expect(quoteLease({...base,months:12,downMode:'amount',down:1842000,firstDue:'2028-01-31',start:'2028-01-01'}).schedule[1].due).toBe('2028-02-29');
    expect(()=>quoteLease({...base,rateBps:10001})).toThrow();
    expect(()=>quoteLease({...base,down:10000})).toThrow();
  });
});

describe('isolated Atlas phone leasing',()=>{
  it('keeps hosted posting disabled and rejects non-Owner requests',async()=>{
    const fixture=counterFixture();
    const request=jsonCommand(fixture.revision,terms);
    for(const options of [{},{leasePosting:true},{...flags,production:true}]) {
      const target=options.local?origin:'https://lease.example.test';
      const backend=counterBackend(fixture,target,options);
      expect(await call(backend,'create',request,'owner','lease:v1:',target)).toMatchObject({status:403,json:{error:'lease_posting_disabled'}});
    }
    const backend=counterBackend(fixture,origin,flags);
    for(const [actor,status] of [['cashier',403],['manager',403],[null,401]]) {
      expect((await call(backend,'create',request,actor)).status).toBe(status);
      expect((await call(backend,'detail',{id:'unassigned'},actor)).status).toBe(status);
      expect((await call(backend,'reverse',jsonCommand(0,{saleId:'unassigned'}),actor)).status).toBe(status);
    }
  });

  it('posts the sale and stock once, allocates payments oldest first and reopens after an exact reversal',async()=>{
    const before=counterFixture();
    const backend=counterBackend(before,origin,flags);
    const command=jsonCommand(before.revision,terms);
    const posted=await call(backend,'create',command);
    expect(posted).toMatchObject({status:200,json:{revision:1,sale:{total:58500,amountPaid:18420,paymentMethod:'Lease'},
      payment:{kind:'Lease down payment',amount:18420,components:{phone:1842000,service:0,interest:0}}}});
    const {sale}=posted.json, saleId=sale.id;
    const docs=backend.documents;
    expect((await call(backend,'create',command)).json.sale.id).toBe(saleId);
    expect((await call(backend,'create',{...command,entry:{...terms,rateBps:401}})).status).toBe(409);
    expect((await call(backend,'create',jsonCommand(1,terms))).status).toBe(422);
    expect(docs.get('products').get(terms.productId).record.stock).toBe(1);
    expect(docs.get('stock_units').get(terms.unitId).record.status).toBe('Sold');
    expect(docs.get('stock_movements').size).toBe(before.stockMovements.length+1);
    expect(docs.get('customers').get(terms.customerId).record.outstanding).toBe(before.customers[1].outstanding);
    const list=await call(backend,'list',{search:'LSE-',customer:terms.customerId,from:day,to:day,status:'Active',page:1,size:10});
    expect(list.json).toMatchObject({count:1,totals:{active:1,balance:5329520,collected:0}});

    const partial=await pay(backend,1,saleId,10000,'QA-PART');
    expect(partial.json.payment.allocations).toEqual([{number:1,parts:{phone:10000,service:0,interest:0}}]);
    const mid=await detail(backend,saleId);
    expect(leaseBalance(sale,mid.json.payments,firstDue).installments[0]).toMatchObject({balance:878253,status:'Partially paid'});
    expect(leaseBalance(sale,mid.json.payments,leaseDueDate(firstDue,1)).status).toBe('Overdue');
    expect((await pay(backend,2,saleId,10000,'qa-part')).status).toBe(409);
    expect((await pay(backend,2,saleId,5329521)).json.error).toBe('lease_overpayment');
    const next=await pay(backend,2,saleId,1000000,'QA-MULTI');
    expect(next.status).toBe(200);
    expect(next.json.payment.allocations.map(({number})=>number)).toEqual([1,2]);
    const first=sale.lease.schedule[0].parts;
    expect(next.json.payment.allocations[0].parts).toEqual({...first,phone:first.phone-10000});
    const final=await pay(backend,3,saleId,4319520,'QA-FINAL');
    expect(final.status).toBe(200);
    const complete=await detail(backend,saleId);
    expect(leaseBalance(sale,complete.json.payments,day)).toMatchObject({status:'Completed',balance:0,collected:7171520});
    expect(leaseIncome(complete.json.payments)).toEqual({service:290000,interest:1031520});
    expect(complete.json.payments.reduce((sum,event)=>sum+paymentMovement(event),0)).toBe(71715.2);

    const original=next.json.payment;
    const reverse=jsonCommand(4,{saleId,paymentId:original.id,confirmed:true,reason:'QA payment recorded in error',reversalKind:'Correction'});
    const undone=await call(backend,'reverse',reverse);
    expect(undone).toMatchObject({status:200,json:{revision:5,payment:{kind:'Lease reversal',amount:original.amount,
      reverses:original.id,components:original.components,allocations:original.allocations,actor:'owner'}}});
    expect(leaseReceipt(undone.json.payment)).not.toBe(leaseReceipt(original));
    expect((await call(backend,'reverse',reverse)).json.payment.id).toBe(undone.json.payment.id);
    expect((await call(backend,'reverse',jsonCommand(5,reverse.entry))).status).toBe(409);
    const after=await detail(backend,saleId);
    expect(after.json.payments.find(({id})=>id===original.id)).toEqual(original);
    expect(leaseBalance(sale,after.json.payments,day)).toMatchObject({status:'Active',balance:1000000,outstanding:original.components});
    expect(leaseBalance(sale,after.json.payments,leaseDueDate(firstDue,1)).status).toBe('Overdue');
    expect(leaseIncome(after.json.payments)).toEqual({service:290000-original.components.service,interest:1031520-original.components.interest});
    expect(docs.get('products').get(terms.productId).record.stock).toBe(1);
    expect(docs.get('sales').size).toBe(before.sales.length+1);
    expect(docs.get('stock_units').get(terms.unitId).record.status).toBe('Sold');
    expect([...docs.get('auth_audit').values()].at(-1)).toMatchObject({
      action:'lease_payment_reversed',actor:'owner',details:{originalReceipt:leaseReceipt(original),parts:original.components,reason:reverse.entry.reason},
    });
    const {json:workspace}=await call(backend,'read',undefined,'owner','');
    expect(validStoredLeases(workspace.sales,workspace.payments)).toBe(true);
    expect(()=>validateSnapshot(workspace,{requireLegacyAdmin:false})).not.toThrow();
    const tampered=structuredClone(workspace);
    tampered.payments.find(({id})=>id===undone.json.payment.id).allocations[0].parts.phone++;
    expect(()=>validateSnapshot(tampered,{requireLegacyAdmin:false})).toThrow();

    const finance=await call(backend,'page',{from:day,to:day,type:'',search:'',party:'',category:'',method:'',page:1,pageSize:50},'owner','finance:v1:');
    expect(finance.json.profit).toMatchObject({salesRevenue:58500,costOfGoodsSold:19000,
      leaseServiceIncome:(290000-original.components.service)/100,leaseInterestIncome:(1031520-original.components.interest)/100});
    expect(finance.json.received).toBe(61715.2);
  });

  it('pages matched leases and preserves protected lease data during a Manager credit repayment',async()=>{
    const fixture=counterFixture();
    const backend=counterBackend(fixture,origin,flags);
    const {json:{sale}}=await call(backend,'create',jsonCommand(0,terms));
    const all=Array.from({length:61},(_,index)=>({...sale,id:'fixture-'+index,
      lease:{...sale.lease,number:'LSE-FIXTURE-'+String(index).padStart(2,'0')}}));
    const filters={search:'LSE-FIXTURE-',customer:terms.customerId,from:day,to:day,status:'Active',page:1,size:10};
    expect(leaseList(all,[],filters,day).records).toHaveLength(10);
    expect(leaseList(all,[],{...filters,size:25,page:2},day).records[0].number).toBe('LSE-FIXTURE-35');
    expect(leaseList(all,[],{...filters,size:50,page:2},day).records).toHaveLength(11);
    const { json:{ revision } } = await call(backend,'root',{scope:'customers'},'manager','workspace:v1:');
    const page = (section) => call(backend,'page',{scope:'customers',section,revision},'manager','workspace:v1:');
    expect((await page('sales')).json.records.at(-1)).not.toHaveProperty('lease');
    const customer = (await page('customers')).json.records.find(({id}) => id === terms.customerId);
    customer.outstanding -= 50;
    const payment = {id:'qa-manager-credit',customerId:customer.id,receivedAt:new Date().toISOString(),method:'Cash',kind:'Credit repayment',amount:50};
    expect((await call(backend,'save',{scope:'customers',revision,changes:{
      customers:[{id:customer.id,record:customer}],payments:[{id:payment.id,record:payment}],
    }},'manager','workspace:v1:')).status).toBe(200);
    expect((await detail(backend,sale.id)).json.sale.lease).toEqual(sale.lease);
  });

  it('rolls back a failed payment write and rejects a stale concurrent confirmation',async()=>{
    const snapshot=counterFixture();
    const backend=counterBackend(snapshot,origin,{...flags,failCollection:'payments'});
    expect((await call(backend,'create',jsonCommand(0,terms))).status).toBe(503);
    expect(backend.documents.get('shop_settings').get('shop').revision).toBe(0);
    expect(backend.documents.get('products').get(terms.productId).record.stock).toBe(2);
    expect(backend.documents.get('stock_units').get(terms.unitId).record.status).toBe('In stock');
    expect(backend.documents.get('sales').size).toBe(snapshot.sales.length);

    const concurrent=counterBackend(snapshot,origin,flags);
    const first=jsonCommand(0,terms);
    const second=jsonCommand(0,terms);
    const results=await Promise.all([call(concurrent,'create',first),call(concurrent,'create',second)]);
    expect(results.map(({status})=>status).sort()).toEqual([200,409]);
    expect(concurrent.documents.get('stock_movements').size).toBe(snapshot.stockMovements.length+1);
  });
});
