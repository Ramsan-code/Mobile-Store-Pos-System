import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { describe,expect,it } from 'vitest';
import { counterBackend,counterFixture } from '../../qa/counter-fixture.mjs';
import { checkout } from './checkout.mjs';
import { colomboRepairDay } from '../../shared/repair-dates.mjs';
import { validWarrantyRecords,verificationId } from '../../shared/warranty-workflow.mjs';
import { warrantyExpiry } from '../../shared/warranty-policy.mjs';
import { leaseMutation } from '../../shared/phone-leasing.mjs';

const origin='http://127.0.0.1:4192';
const flags={local:true,warrantyPosting:true};
const now=new Date(),today=colomboRepairDay(now);
const ago=(days)=>new Date(+now-days*86400000);
const phone='qa-phone', charger='qa-cable', earphone='qa-earphone',customer='qa-customer-credit';
const warranty={available:true,duration:1,unit:'Years',provider:'Supplier',terms:'Original shop coverage',exclusions:'Liquid damage'};
const sold=(db,product=phone,{days=180,quantity=1,unit=product===phone?'qa-unit-1':undefined}={})=>{
  const item=db.products.find(({id})=>id===product);
  return checkout(db,{key:randomUUID(),revision:db.revision,customerId:customer,method:'Cash',discount:0,
    paid:item.unitPrice*quantity,lines:[{productId:product,quantity,...(unit&&{unitId:unit})}]},ago(days),{_id:'owner',role:'admin'});
};
const base=()=>{
  const fixture=counterFixture();
  fixture.products=fixture.products.map((item)=>({...item,warrantyPolicy:warranty}));
  fixture.products.push({...fixture.products[0],id:earphone,sku:'QA-EAR',barcode:'0123001',name:'QA Earphone'});
  return fixture;
};
async function call(backend,action,input,actor='manager',httpOrigin=origin,prefix='warranty:v1:'){
  const raw=input===undefined?[]:[Buffer.from(JSON.stringify(input))];
  const req=Object.assign(Readable.from(raw),{method:'POST',socket:{remoteAddress:'127.0.0.1'},headers:{host:new URL(httpOrigin).host,origin:httpOrigin,
    'content-type':'application/json','x-atlas-action':prefix+action,...(actor&&{authorization:`Bearer ${actor}.test.token`})}});
  const res={writeHead(status){this.status=status;},end(body){this.json=JSON.parse(body);}};
  await backend.handle(req,res);
  return res;
}
const command=(revision,action,data,id,key=randomUUID())=>({key,revision,action,data,...(id&&{id})});
const intake={complaint:'Synthetic fault',condition:'Used and intact',damage:'None visible',accessories:'Cable',inspection:'',assignee:'QA Manager',expected:'',notes:''};
const claimData=(sale,quantity=1,other={})=>({saleId:sale.id,line:0,quantity,identifier:sale.items[0].imei??'',customer:sale.customerName,
  contact:'0700000000',received:today,intake,provisional:false,...other});
const replacementData=(values={})=>({productId:phone,unitId:'qa-unit-2',quantity:1,source:'Shop',product:'',imei:'',serial:'',
  supplierRef:'',policy:'Continue Original Warranty',duration:0,unit:'Months',start:'',disposition:'Retained by shop in quarantine',...values});
const filters={search:'',customer:'',category:'',status:'',validity:'',supplier:'',pending:false,from:'',to:'',page:1,size:10};

function scenario(fixture,options={}){
  const backend=counterBackend(fixture,origin,{...flags,...options});
  let revision=fixture.revision;
  async function step(action,data,id,actor='manager'){
    const result=await call(backend,'write',command(revision,action,data,id),actor);
    expect(result.status,JSON.stringify(result.json)).toBe(200);
    revision=result.json.revision;
    return result.json;
  }
  return {backend,step,get revision(){return revision;}};
}
async function inspectAndApprove(s,sale,quantity=1){
  const {claim}=await s.step('create',claimData(sale,quantity));
  await s.step('inspect',{inspection:'Fault reproduced',condition:'Used',damage:'None'},claim.id);
  await s.step('coverage',{decision:'Approved',reason:'Covered fault'},claim.id,'owner');
  return claim;
}

describe('warranty coverage and provenance',()=>{
  it('uses the saved Colombo terms for valid phones, expired phones, charger, earphone and explicitly uncovered products',async()=>{
    expect(warrantyExpiry('2028-01-31',1,'Months')).toBe('2028-02-29');
    expect(warrantyExpiry('2028-02-29',1,'Years')).toBe('2029-02-28');
    const initial=base();
    const valid=sold(initial), expired=sold(valid.next,phone,{days:500,unit:'qa-unit-2'});
    const adapter=sold(expired.next,charger,{quantity:2}), ear=sold(adapter.next,earphone);
    ear.next.products.find(({id})=>id===charger).warrantyPolicy={available:false};
    const none=sold(ear.next,charger);
    const erp={...none.sale,id:'erp-legacy',invoiceNumber:'OLD-ERP-123',origin:undefined};
    const fixture={...none.next,sales:[...none.next.sales,erp]};
    const s=scenario(fixture);
    for(const [sale,expected] of [[valid.sale,'Warranty valid'],[expired.sale,'Warranty expired'],[adapter.sale,'Warranty valid'],
      [ear.sale,'Warranty valid'],[none.sale,'No warranty']]){
      const lookup=await call(s.backend,'lookup',{search:sale.invoiceNumber});
      expect(lookup.status,JSON.stringify(lookup.json)).toBe(200);
      expect(lookup.json.records.find(({saleId})=>saleId===sale.id)?.eligibility).toBe(expected);
    }
    expect(adapter.sale.items[0].warranty.terms).toBe(warranty.terms);
    await s.step('create',claimData(adapter.sale,2));
    await s.step('create',claimData(ear.sale));
    for(const sale of [expired.sale,none.sale,erp])expect((await call(s.backend,'write',command(s.revision,'create',claimData(sale)))).status).toBeGreaterThanOrEqual(400);
    expect((await call(s.backend,'lookup',{search:'OLD-ERP-123'})).json.records).toEqual([]);
    expect((await call(s.backend,'lookup',{search:'invalid-reference'})).json.records).toEqual([]);
    expect((await call(s.backend,'write',command(s.revision,'create',claimData(valid.sale,1,{identifier:'wrong-imei'})))).json.error).toBe('warranty_identifier');
    expect((await call(s.backend,'write',command(s.revision,'create',claimData(adapter.sale)))).json.error).toBe('warranty_duplicate');
  });

  it('requires historical evidence, preserves original sales, and restricts approvals and explicit no-warranty records',async()=>{
    const fixture=base();delete fixture.products[0].warrantyPolicy;
    const {sale,next}=sold(fixture,charger);
    delete sale.origin;
    const s=scenario(next);
    // A pre-extension POS invoice has no sale marker. Its original checkout receipt is the trusted proof.
    const checkoutKey=randomUUID();
    s.backend.documents.get('checkout_requests').set(checkoutKey,{_id:checkoutKey,saleId:sale.id,actor:'owner'});
    const evidence={saleId:sale.id,line:0,duration:1,unit:'Years',provider:'Supplier',starts:colomboRepairDay(new Date(sale.soldAt)),
      terms:'Historical warranty card terms',exclusions:'',evidence:'Warranty card',evidenceRef:'QA-CARD-19',reason:'Recorded evidence reviewed'};
    const missing=await call(s.backend,'lookup',{search:sale.invoiceNumber});
    expect(missing.json.records[0].eligibility).toBe('Warranty information unavailable');
    expect((await call(s.backend,'write',command(0,'create',claimData(sale,1,{provisional:true})))).json.error).toBe('warranty_verification');
    expect((await call(s.backend,'write',command(0,'verify-request',{...evidence,evidenceRef:''}))).status).toBe(422);
    await s.step('verify-request',evidence);
    const verificationKey=verificationId(sale.id,0);
    const {claim}=await s.step('create',claimData(sale,1,{provisional:true}));
    await s.step('inspect',{inspection:'Provisional defect',condition:'Used',damage:''},claim.id);
    expect((await call(s.backend,'write',command(s.revision,'verify-decide',{decision:'Approved',reason:'Reviewed'},verificationKey))).status).toBe(403);
    expect((await call(s.backend,'write',command(s.revision,'coverage',{decision:'Approved',reason:'Needs evidence'},claim.id),'owner')).json.error).toBe('warranty_verification');
    await s.step('verify-decide',{decision:'Rejected',reason:'Need second page'},verificationKey,'owner');
    await s.step('verify-request',{...evidence,evidenceRef:'QA-CARD-COMPLETE'});
    await s.step('verify-decide',{decision:'Approved',reason:'Both pages verified'},verificationKey,'owner');
    const promoted=await s.step('coverage',{decision:'Approved',reason:'Valid on intake'},claim.id,'owner');
    expect(promoted.claim).toMatchObject({provisional:false,initialProvisional:true,decision:'Approved'});
    expect(s.backend.documents.get('sales').get(sale.id).record).toEqual(sale);
    expect((await call(s.backend,'write',command(s.revision,'verify-request',evidence))).json.error).toBe('warranty_duplicate');
    const revised=await s.step('verify-correct',{...evidence,terms:'Corrected verified terms',reason:'Owner verified printed wording'},verificationKey,'owner');
    expect(revised.verification.prior).toHaveLength(2);
    expect((await call(s.backend,'detail',{id:claim.id},'owner')).json.claim.subject.warranty.terms).toBe('Historical warranty card terms');
    const uncovered=base();uncovered.products[0].warrantyPolicy={available:false};
    const explicit=sold(uncovered,charger);
    expect((await call(scenario(explicit.next).backend,'write',command(0,'verify-request',{...evidence,saleId:explicit.sale.id}))).status).toBe(422);
  });
});

describe('warranty custody, approvals and stock',()=>{
  it('handles dispatches, covered repair parts, collection and finished-claim immutability',async()=>{
    const {sale,next}=sold(base());
    const s=scenario(next);
    const {claim}=await s.step('create',claimData(sale));
    expect((await call(s.backend,'write',command(s.revision,'ready',{},claim.id))).json.error).toBe('warranty_transition');
    await s.step('inspect',{inspection:'Diagnostic needed',condition:'Used',damage:'No damage'},claim.id);
    for(const kind of ['Supplier','Service centre']){
      await s.step('dispatch',{kind,name:'QA Centre',phone:'0770000000',address:'Synthetic address',date:today,
        reference:'QA-DISPATCH',courier:'Courier QA',expected:today,supplierRef:'QA-SUPPLIER'},claim.id);
      await s.step('receive-back',{date:today,diagnosis:'Hardware fault',response:'Returned for local repair',resolution:'Inspect replacement part',reference:'QA-RETURN',retained:false},claim.id);
    }
    expect((await call(s.backend,'write',command(s.revision,'coverage',{decision:'Approved',reason:'Covered'},claim.id))).status).toBe(403);
    await s.step('coverage',{decision:'Approved',reason:'Confirmed covered'},claim.id,'owner');
    await s.step('repair',{source:'Supplier',note:'Checked supplier-provided parts'},claim.id);
    expect(s.backend.documents.get('products').get(charger).record.stock).toBe(8);
    const asked=await s.step('request',{kind:'part',reason:'Consume one approved connector',details:{productId:charger,unitId:'',quantity:1}},claim.id);
    const approval={requestId:asked.claim.pending.id,decision:'Approved',reason:'One unit authorized',confirmed:true};
    expect((await call(s.backend,'write',command(s.revision,'approval',approval,claim.id))).status).toBe(403);
    expect((await call(s.backend,'write',command(s.revision,'approval',{...approval,requestId:randomUUID()},claim.id),'owner')).json.error).toBe('warranty_pending');
    const approve=command(s.revision,'approval',approval,claim.id);
    const processed=await call(s.backend,'write',approve,'owner');
    expect(processed.status,JSON.stringify(processed.json)).toBe(200);
    expect((await call(s.backend,'write',approve,'owner')).json.claim.parts).toEqual(processed.json.claim.parts);
    expect(s.backend.documents.get('products').get(charger).record.stock).toBe(7);
    await call(s.backend,'write',command(processed.json.revision,'ready',{},claim.id));
    const ready=await call(s.backend,'detail',{id:claim.id});
    const collected=await call(s.backend,'write',command(ready.json.revision,'collect',{
      recipient:'QA Customer',acknowledgment:'Verified and signed',reason:'',confirmed:true,
    },claim.id));
    expect(collected.json.claim).toMatchObject({status:'Completed',custody:'Customer'});
    const complete=await call(s.backend,'receipt',{id:claim.id},'owner');
    expect(complete.json.claim.dispatches).toHaveLength(2);
    expect(complete.json.claim.approvalHistory).toHaveLength(1);
    expect((await call(s.backend,'write',command(complete.json.revision,'edit',{intake,reason:'Do not rewrite'},claim.id))).status).toBe(409);
  });

  it('deducts shop stock once, preserves leasing and original sale and accepts a subsequent claim on the replacement',async()=>{
    const fixture=base();
    const handover=leaseMutation(fixture,'create',{key:randomUUID(),revision:0,entry:{customerId:customer,productId:phone,unitId:'qa-unit-1',
      price:6000000,service:100000,downMode:'percentage',down:2000,rateBps:300,months:6,start:today,firstDue:warrantyExpiry(today,1,'Months'),method:'Cash'}},'owner',now);
    const next={...fixture,sales:[...fixture.sales,handover.sale],payments:[...fixture.payments,handover.payment],
      products:fixture.products.map((row)=>row.id===handover.product.id?handover.product:row),
      stockUnits:fixture.stockUnits.map((row)=>row.id===handover.unit.id?handover.unit:row),stockMovements:[...fixture.stockMovements,handover.movement]};
    const s=scenario(next);
    const claim=await inspectAndApprove(s,handover.sale);
    await s.step('plan-replacement',{reason:'Supplier cannot repair'},claim.id);
    const asked=await s.step('request',{kind:'replace',reason:'Replace using exact shop IMEI',details:replacementData()},claim.id);
    const confirmation={requestId:asked.claim.pending.id,decision:'Approved',reason:'Approved exact stock device',confirmed:true};
    const sharedRevision=s.revision;
    const request=command(sharedRevision,'approval',confirmation,claim.id);
    const race=await Promise.all([call(s.backend,'write',request,'owner'),call(s.backend,'write',command(sharedRevision,'approval',confirmation,claim.id),'owner')]);
    expect(race.map(({status})=>status).sort()).toEqual([200,409]);
    const applied=race.find(({status})=>status===200).json;
    expect(applied.claim.status).toBe('Replacement ready for collection');
    expect(s.backend.documents.get('stock_units').get('qa-unit-2').record.status).toBe('Warranty issued');
    expect(s.backend.documents.get('products').get(phone).record.stock).toBe(0);
    expect(s.backend.documents.get('sales').get(handover.sale.id).record).toEqual(handover.sale);
    expect(s.backend.documents.get('payments').size).toBe(next.payments.length);
    expect(s.backend.documents.get('customers').get(customer).record.outstanding).toBe(fixture.customers[1].outstanding);
    const collect=await call(s.backend,'write',command(applied.revision,'collect',{recipient:'QA',acknowledgment:'Signed',confirmed:true,reason:''},claim.id));
    expect(collect.json.claim).toMatchObject({status:'Completed',custody:'Shop',replacement:{warranty:{expires:handover.sale.items[0].warranty.expires}}});
    const found=await call(s.backend,'lookup',{search:collect.json.claim.replacement.imei});
    const matched=found.json.records.find((row)=>row.replacementId===claim.id);
    expect(matched).toMatchObject({saleId:handover.sale.id,available:1,eligibility:'Warranty valid'});
    const repeated=await call(s.backend,'write',command(collect.json.revision,'create',claimData(handover.sale,1,{
      replacementId:claim.id,identifier:matched.imei,
    })));
    expect(repeated.status,JSON.stringify(repeated.json)).toBe(200);
    expect(validWarrantyRecords([collect.json.claim,repeated.json.claim],[],next.sales)).toBe(true);
  });

  it.each(['Restart Warranty','Custom Supplier Warranty'])('retains supplier custody and validates %s without using shop stock',async(policy)=>{
    const {sale,next}=sold(base(),charger,{quantity:2});
    const s=scenario(next);
    const claim=await inspectAndApprove(s,sale,2);
    await s.step('plan-replacement',{reason:'Supplier exchanging units'},claim.id);
    await s.step('dispatch',{kind:'Supplier',name:'QA Distributor',phone:'',address:'',date:today,reference:'',courier:'',expected:'',supplierRef:'QA-101'},claim.id);
    await s.step('receive-back',{date:today,diagnosis:'Factory fault',response:'Retained faulty units and supplied two',resolution:'Exchange',reference:'QA-101',retained:true},claim.id);
    const data=replacementData({productId:charger,unitId:'',quantity:2,source:'Supplier',product:'QA supplier replacement',
      supplierRef:'QA authorization',policy,duration:1,unit:'Years',start:today,disposition:'Retained by supplier'});
    expect((await call(s.backend,'write',command(s.revision,'request',{kind:'replace',reason:'Evidence missing',details:{...data,supplierRef:''}},claim.id))).json.error).toBe('warranty_supplier_evidence');
    const requested=await s.step('request',{kind:'replace',reason:'Authorized supplier exchange',details:data},claim.id);
    await s.step('approval',{requestId:requested.claim.pending.id,decision:'Approved',reason:'Evidence checked',confirmed:true},claim.id,'owner');
    const result=await s.step('collect',{recipient:'QA Customer',acknowledgment:'Received the exchange',reason:'',confirmed:true},claim.id);
    expect(result.claim).toMatchObject({custody:'Supplier',status:'Completed',replacement:{source:'Supplier',policy,warranty:{starts:today}}});
    expect(s.backend.documents.get('products').get(charger).record.stock).toBe(next.products[0].stock);
    expect(s.backend.documents.get('stock_movements').size).toBe(next.stockMovements.length);
  });

  it('deducts the exact accessory exchange quantity and pages the filtered approval queue',async()=>{
    const {sale,next}=sold(base(),charger,{quantity:3});
    const s=scenario(next);
    const claim=await inspectAndApprove(s,sale,2);
    await s.step('plan-replacement',{reason:'Exchange two defective units'},claim.id);
    const request=await s.step('request',{kind:'replace',reason:'Exchange two chargers',details:replacementData({
      productId:charger,unitId:'',quantity:2,
    })},claim.id);
    for(let i=0;i<60;i++){
      const copy={...request.claim,id:'fixture-claim-'+String(i).padStart(2,'0'),reference:'QA-filter-'+i};
      s.backend.documents.get('warranty_claims').set(copy.id,{_id:copy.id,order:i+1,record:copy});
    }
    for(const [size,page,length] of [[10,2,10],[25,2,25],[50,2,11]]){
      const listed=await call(s.backend,'list',{...filters,size,page,pending:true});
      expect(listed.json).toMatchObject({page,count:61,counts:{'Pending Owner Approval':61}});
      expect(listed.json.records).toHaveLength(length);
      expect(listed.json.records.every(({pending})=>pending)).toBe(true);
    }
    const denied=await call(s.backend,'write',command(s.revision,'approval',{
      requestId:request.claim.pending.id,decision:'Approved',reason:'Wrong action owner',confirmed:true,
    },claim.id),'manager');
    expect(denied.status).toBe(403);
    const done=await s.step('approval',{requestId:request.claim.pending.id,decision:'Approved',reason:'Exact two units approved',confirmed:true},claim.id,'owner');
    expect(done.claim.replacement.quantity).toBe(2);
    expect(s.backend.documents.get('products').get(charger).record.stock).toBe(next.products[0].stock-2);
    expect(s.backend.documents.get('stock_movements').size).toBe(next.stockMovements.length+1);
  });

  it('returns a rejected item to the customer and does not recognize a historical warranty after its verified expiry',async()=>{
    const fixture=base();delete fixture.products[0].warrantyPolicy;
    const {sale,next}=sold(fixture,charger,{days:450});
    const s=scenario(next);
    const evidence={saleId:sale.id,line:0,starts:colomboRepairDay(new Date(sale.soldAt)),duration:1,unit:'Years',provider:'Shop',
      terms:'Documented one-year warranty',exclusions:'',evidence:'Original invoice',evidenceRef:'QA-EXPIRED',reason:'Historical evidence'};
    await s.step('verify-request',evidence);
    const {claim}=await s.step('create',claimData(sale,1,{provisional:true}));
    await s.step('inspect',{inspection:'Review historical warranty coverage',condition:'Used',damage:''},claim.id);
    await s.step('verify-decide',{decision:'Approved',reason:'Original warranty proven'},verificationId(sale.id,0),'owner');
    expect((await call(s.backend,'lookup',{search:sale.invoiceNumber})).json.records[0].eligibility).toBe('Warranty expired');
    expect((await call(s.backend,'write',command(s.revision,'coverage',{decision:'Approved',reason:'Expired'},claim.id),'owner')).json.error).toBe('warranty_verification');
    await s.step('coverage',{decision:'Rejected',reason:'Verified warranty expired before intake'},claim.id,'owner');
    const returned=await s.step('collect',{recipient:'QA Customer',acknowledgment:'Returned in person',reason:'',confirmed:true},claim.id);
    expect(returned.claim).toMatchObject({status:'Returned to customer',custody:'Customer'});
    expect(s.backend.documents.get('stock_movements').size).toBe(next.stockMovements.length);
  });

  it('rolls back stock and claim effects when the inventory movement transaction fails',async()=>{
    const {sale,next}=sold(base());
    const s=scenario(next,{failCollection:'stock_movements'});
    const claim=await inspectAndApprove(s,sale);
    await s.step('plan-replacement',{reason:'Inventory fault simulation'},claim.id);
    const requested=await s.step('request',{kind:'replace',reason:'Synthetic request',details:replacementData()},claim.id);
    const result=await call(s.backend,'write',command(s.revision,'approval',{requestId:requested.claim.pending.id,
      decision:'Approved',reason:'Test rollback',confirmed:true},claim.id),'owner');
    expect(result.status).toBe(503);
    expect(s.backend.documents.get('stock_units').get('qa-unit-2').record.status).toBe('In stock');
    expect(s.backend.documents.get('products').get(phone).record.stock).toBe(1);
    expect(s.backend.documents.get('shop_settings').get('shop').revision).toBe(s.revision);
    expect((await call(s.backend,'detail',{id:claim.id})).json.claim.pending.id).toBe(requested.claim.pending.id);
  });

  it('rejects cashiers, hosted writes, stale inventory approvals and duplicate intake requests',async()=>{
    const {sale,next}=sold(base());
    const backend=counterBackend(next,origin,flags);
    expect((await call(backend,'list',filters,'cashier')).status).toBe(403);
    expect((await call(backend,'write',command(0,'create',claimData(sale)),'cashier')).status).toBe(403);
    const disabled=counterBackend(next,origin,{...flags,production:true});
    expect((await call(disabled,'write',command(0,'create',claimData(sale)),'owner')).json.error).toBe('warranty_posting_disabled');
    const intakeRequest=command(0,'create',claimData(sale));
    const attempts=await Promise.all([call(backend,'write',intakeRequest),call(backend,'write',command(0,'create',claimData(sale)))]);
    expect(attempts.map(({status})=>status).sort()).toEqual([200,409]);
    expect((await call(backend,'write',intakeRequest)).status).toBe(200);
    expect(backend.documents.get('warranty_claims').size).toBe(1);
    const s=scenario(next);
    const claim=await inspectAndApprove(s,sale);
    await s.step('plan-replacement',{reason:'Request exchange'},claim.id);
    const request=await s.step('request',{kind:'replace',reason:'Replace',details:replacementData()},claim.id);
    s.backend.documents.get('products').get(phone).record={...next.products.find(({id})=>id===phone),stock:0};
    expect((await call(s.backend,'write',command(s.revision,'approval',{requestId:request.claim.pending.id,decision:'Approved',
      reason:'Try last stock',confirmed:true},claim.id),'owner')).json.error).toBe('warranty_stock');
    expect((await call(s.backend,'detail',{id:claim.id})).json.claim.pending.id).toBe(request.claim.pending.id);
  });
});
