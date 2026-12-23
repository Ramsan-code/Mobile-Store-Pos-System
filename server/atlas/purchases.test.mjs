import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { describe,expect,it } from 'vitest';
import { counterBackend,counterFixture } from '../../qa/counter-fixture.mjs';
import { colomboRepairDay } from '../../shared/repair-dates.mjs';
import { pricingProduct } from '../../shared/pos-pricing.mjs';
import { warrantySaleFields } from '../../shared/warranty-policy.mjs';

const origin='http://127.0.0.1:4192';
const date=colomboRepairDay(new Date());
const page={page:1,size:10};
const phone=(index,condition='New')=>({imei:String(888000000000000+index),imei2:String(887000000000000+index),serialNumber:'QA-P-'+index,condition});
const methods={method:'Cash',date};
const supplier={name:'QA Supplier',phone:'0710009876',type:'Wholesale supplier'};
const readRecord=(backend,collection,id)=>backend.documents.get(collection).get(id)?.record;
const stock=(backend,id='qa-phone')=>readRecord(backend,'products',id).stock;
function fixture(options={}) {
  return counterBackend(counterFixture(),origin,{local:true,purchasePosting:true,...options});
}
async function call(backend,operation,body,actor='owner',prefix='purchase:v1:') {
  const req=Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]),{
    method:'POST',socket:{remoteAddress:'127.0.0.1'},headers:{origin,host:'127.0.0.1:4192','content-type':'application/json','x-atlas-action':prefix+operation,
      ...(actor&&{authorization:'Bearer '+actor+'.fixture.token'})},
  });
  const res={writeHead(status){this.status=status;},end(raw){this.json=JSON.parse(raw);}};
  await backend.handle(req,res);
  return res;
}
function write(backend,operation,entry,actor='owner',overrides={}) {
  return call(backend,operation,{revision:backend.documents.get('shop_settings').get('shop').revision,key:randomUUID(),entry,...overrides},actor);
}
async function accepted(response) {
  const {status,json}=await response;
  expect(status,JSON.stringify(json)).toBe(200);
  return json;
}
async function draft(backend,lines,settings={}) {
  const {id:supplierId}=await accepted(write(backend,'supplier',supplier));
  return accepted(write(backend,'draft',{supplierId,date,supplierRef:'QA-INV',lines,...settings}));
}
const handset=(devices)=>({productId:'qa-phone',quantity:devices.length,unitCost:10000,devices});
const accessory=(quantity)=>({productId:'qa-cable',quantity,unitCost:250});
async function confirm(backend,lines,settings) {
  const {id}=await draft(backend,lines,settings);
  await accepted(write(backend,'confirm',{id}));
  return (await accepted(call(backend,'detail',{id}))).record;
}
async function returnItems(backend,purchase,items,requested='Credit') {
  return (await accepted(write(backend,'request-return',{purchaseId:purchase.id,items,resolution:requested,reason:'Defective packaging',defect:'Shop QA inspection',date}))).id;
}
const byLine=(purchase,index,quantity=1)=>({lineId:purchase.lines[index].id,quantity});
const exact=(purchase,index=0)=>({...byLine(purchase,0),unitId:purchase.lines[0].devices[index].unitId});

describe('local supplier purchases and stock',()=>{
  it('edits suppliers, rejects normalized duplicates, and serializes competing revisions',async()=>{
    const backend=fixture();
    const {id}=await accepted(write(backend,'supplier',supplier));
    const edit={...supplier,id,name:'Updated supplier'};
    await accepted(write(backend,'supplier',edit));
    expect((await accepted(call(backend,'supplier',{id}))).supplier.name).toBe(edit.name);
    expect((await write(backend,'supplier',{...supplier,phone:'+94 71 000 9876'})).status).toBe(409);
    const results=await Promise.all(['First','Second'].map(name=>write(backend,'supplier',{...edit,name})));
    expect(results.map(r=>r.status).sort()).toEqual([200,409]);
    expect(backend.documents.get('suppliers').size).toBe(1);
  });

  it('blocks all posting and private evidence operations without mutating the closed workspace',async()=>{
    const backend=fixture({production:true});
    for (const action of ['supplier','archive-supplier','draft','confirm','reverse','ownership','identity',
      'inspect','price-device','payments','reverse-payment','request-return','draft-return','submit-return',
      'approve-return','dispatch','resolve']) {
      const response=await write(backend,action,{});
      expect(response.json.error,action).toBe('purchase_posting_disabled');
      expect(response.status).toBe(403);
    }
    expect(backend.documents.get('shop_settings').get('shop').revision).toBe(0);
    expect(backend.documents.get('auth_audit').size).toBe(0);
  });

  it('rejects a second confirmation of the same supplier invoice even with a new command key',async()=>{
    const backend=fixture();
    const {supplierId}=await confirm(backend,[accessory(2)]);
    const {id}=await accepted(write(backend,'draft',{supplierId,date,supplierRef:' qa-inv ',lines:[accessory(2)]}));
    const response=await write(backend,'confirm',{id});
    expect(response.json.error).toBe('supplier_duplicate');
    expect(stock(backend,'qa-cable')).toBe(10);
    expect(backend.documents.get('supplier_ledger').size).toBe(1);
  });

  it('posts ten physical phones plus quantity stock once, retains both IMEIs, reconciles discounts and preserves history',async()=>{
    const backend=fixture();
    const oldSales=JSON.stringify([...backend.documents.get('sales')]);
    const {id}=await draft(backend,[handset(Array.from({length:10},(_,i)=>phone(i))),accessory(7)],
      {discount:50,initial:{...methods,reference:'QA-FIRST',amount:1000}});
    expect(stock(backend)).toBe(2);
    const body={key:randomUUID(),revision:2,entry:{id}};
    const first=await accepted(call(backend,'confirm',body));
    expect(await accepted(call(backend,'confirm',body))).toEqual(first);
    expect(stock(backend)).toBe(12);
    expect(stock(backend,'qa-cable')).toBe(15);
    const row=(await accepted(call(backend,'detail',{id}))).record;
    expect(row).toMatchObject({total:10170000,payable:10070000,paymentStatus:'Partial'});
    expect(row.lines[0].devices).toHaveLength(10);
    expect((await accepted(call(backend,'list',{...page,imei:phone(9).imei2}))).records.map(({id})=>id)).toEqual([id]);
    expect((await accepted(call(backend,'list',{...page,size:25,product:'qa-cable',status:'Partial'}))).total).toBe(1);
    expect(backend.documents.get('stock_units').size).toBe(12);
    expect(JSON.stringify([...backend.documents.get('sales')])).toBe(oldSales);
    expect(backend.documents.get('supplier_ledger').size).toBe(2);
    expect((await call(backend,'backup',{},'owner','')).json.error).toBe('purchase_backup');
  });

  it('receives ten mixed units at distinct costs while keeping every used unit out of available stock',async()=>{
    const backend=fixture();
    const devices=Array.from({length:10},(_,i)=>({...phone(i,i<4?'Used':'New'),unitCost:10000+i*125}));
    const purchase=await confirm(backend,[{productId:'qa-phone',quantity:10,devices}]);
    expect(purchase.total).toBe(10562500);
    const units=purchase.lines[0].devices.map(({unitId})=>readRecord(backend,'stock_units',unitId));
    expect(units.map(({costPrice})=>Number(costPrice.toString()))).toEqual(devices.map(({unitCost})=>unitCost));
    expect(units.filter(({status})=>status==='Pending ownership')).toHaveLength(4);
    expect(units.filter(({status})=>status==='In stock')).toHaveLength(6);
    expect(stock(backend)).toBe(8);
  });

  it('records a separate reversal for an untouched receipt without erasing the acquisition',async()=>{
    const backend=fixture();
    const purchase=await confirm(backend,[handset([phone(0)]),accessory(3)]);
    const original=structuredClone(purchase.lines);
    const revision=backend.documents.get('shop_settings').get('shop').revision;
    expect((await write(backend,'reverse',{id:purchase.id,reason:'QA stale receipt'},'owner',{revision:revision-1})).json.error).toBe('conflict');
    expect(stock(backend)).toBe(3);
    await accepted(write(backend,'reverse',{id:purchase.id,reason:'QA duplicate receipt correction'}));
    const corrected=(await accepted(call(backend,'detail',{id:purchase.id}))).record;
    expect(corrected).toMatchObject({status:'Reversed',total:1075000,payable:0});
    expect(corrected.lines.map(({replacements,...line})=>({...line,devices:line.devices.map(({status,...unit})=>unit)})))
      .toEqual(original.map(({replacements,...line})=>({...line,devices:line.devices.map(({status,...unit})=>unit)})));
    expect(stock(backend)).toBe(2);
    expect(stock(backend,'qa-cable')).toBe(8);
    expect((await accepted(call(backend,'statement',{...page,supplier:purchase.supplierId}))).records.map(({kind,running})=>[kind,running]))
      .toEqual([['Purchase',1075000],['Purchase reversal',0]]);
    expect((await write(backend,'reverse',{id:purchase.id,reason:'QA repeated correction'})).status).toBe(409);
  });

  it('rejects duplicate IMEIs across both slots and rolls a mixed purchase back on a failed ledger write',async()=>{
    const duplicate=fixture();
    const {id}=await draft(duplicate,[handset([{...phone(0),imei2:'990000000000001'}])]);
    expect((await write(duplicate,'confirm',{id})).status).toBe(409);
    expect(stock(duplicate)).toBe(2);
    const rollback=fixture({failCollection:'supplier_ledger'});
    const {id:failed}=await draft(rollback,[handset([phone(0)]),accessory(1)]);
    expect((await write(rollback,'confirm',{id:failed})).status).toBe(503);
    expect(stock(rollback)).toBe(2);
    expect(stock(rollback,'qa-cable')).toBe(8);
    expect(readRecord(rollback,'supplier_purchases',failed).status).toBe('Draft');
    expect(rollback.documents.get('stock_units').size).toBe(2);
  });

  it('accepts incomplete staff drafts with explicit grants and denies costs, approvals and all production writes',async()=>{
    const backend=fixture();
    const access=backend.documents.get('auth_profiles').get('manager');
    access.access={version:1,grants:['page.purchases','purchases.draft','purchases.imei','page.supplier-returns','supplier-returns.request']};
    const {id:supplierId}=await accepted(write(backend,'supplier',supplier));
    expect((await call(backend,'list',page,null)).status).toBe(401);
    expect((await call(backend,'list',page,'cashier')).status).toBe(403);
    expect((await write(backend,'draft',{supplierId,date,lines:[handset([phone(0)])]},'manager')).status).toBe(403);
    const {id}=await accepted(write(backend,'draft',{supplierId,date,lines:[{productId:'qa-phone',quantity:10,devices:[phone(0)]}]},'manager'));
    const visible=(await accepted(call(backend,'detail',{id},'manager'))).record;
    expect(visible).not.toHaveProperty('total');
    expect((await write(backend,'confirm',{id},'manager')).status).toBe(403);
    expect((await write(backend,'confirm',{id})).status).toBe(409);
    expect((await write(fixture({production:true}),'supplier',supplier)).status).toBe(403);
    expect((await write(fixture({purchasePosting:false}),'supplier',supplier)).status).toBe(403);
  });

  it('holds used stock until both checks pass and uses private evidence, exact acquisition cost and independent warranty',async()=>{
    const backend=fixture();
    const purchase=await confirm(backend,[handset([phone(0,'Used')])]);
    const unitId=purchase.lines[0].devices[0].unitId;
    const get=()=>readRecord(backend,'stock_units',unitId);
    expect(get().status).toBe('Pending ownership');
    expect(stock(backend)).toBe(2);
    const secret='qa-private-original-receipt';
    await accepted(write(backend,'ownership',{unitId,decision:'Verified',reference:secret,proofType:'Original receipt',nicLast4:'1234'}));
    expect(get().status).toBe('Pending inspection');
    expect(JSON.stringify([...backend.documents.get('supplier_identity')])).not.toContain(secret);
    expect(JSON.stringify((await accepted(call(backend,'detail',{id:purchase.id}))).record)).not.toContain(secret);
    expect((await call(backend,'identity',{id:unitId},'manager')).status).toBe(403);
    expect(await accepted(call(backend,'identity',{id:unitId}))).toMatchObject({maskedNic:'•••• 1234',reference:secret});
    const tests=Object.fromEntries(['touchscreen','camera','audio','charging','network'].map((key)=>[key,'Pass']));
    expect((await write(backend,'inspect',{unitId,decision:'Passed',tests,activation:'Locked'})).status).toBe(422);
    await accepted(write(backend,'inspect',{unitId,decision:'Passed',tests,activation:'Clear',pricing:{unitPrice:16000,creditPrice:16900,
      minimumPrice:15500,warrantyPolicy:{available:true,duration:7,unit:'Days',provider:'Shop',terms:'QA warranty',exclusions:''}}}));
    expect(get().status).toBe('In stock');
    expect(stock(backend)).toBe(3);
    const unit={...get(),purchasePricing:{...get().purchasePricing,
      unitPrice:Number(get().purchasePricing.unitPrice.toString()),minimumPrice:Number(get().purchasePricing.minimumPrice.toString())}};
    expect(pricingProduct({},unit)).toMatchObject({unitPrice:16000,minimumPrice:15500});
    expect(warrantySaleFields({category:'qa-phones',warrantyPolicy:{available:false}},unit,[],new Date().toISOString()).warranty).toMatchObject({duration:7,provider:'Shop'});
    let revision=backend.documents.get('shop_settings').get('shop').revision;
    const counter=(overrides={},actor='owner')=>call(backend,'checkout',{revision,key:randomUUID(),method:'Cash',customerId:'',
      lines:[{productId:'qa-phone',unitId,quantity:1,priceType:'cash'}],paid:16000,...overrides},actor,'counter:v1:');
    const denied=await counter({billDiscount:{kind:'fixed',value:600},paid:15400});
    expect(denied.json.error).toBe('minimum_price');
    const cashier=backend.documents.get('auth_profiles').get('cashier');
    cashier.access={version:1,grants:['page.pos','pos.sell','pos.discount'],discount:{maximumBps:100}};
    expect((await counter({billDiscount:{kind:'fixed',value:400},paid:15600},'cashier')).status).not.toBe(200);
    await accepted(write(backend,'price-device',{unitId,reason:'QA revised price',pricing:{unitPrice:16500,minimumPrice:15500,
      warrantyPolicy:{available:true,duration:7,unit:'Days',provider:'Shop',terms:'QA warranty',exclusions:''}}}));
    revision=backend.documents.get('shop_settings').get('shop').revision;
    const sale=await accepted(counter({paid:16500}));
    expect(sale.sale.items[0]).toMatchObject({unitPrice:16500,unitCost:10000,warranty:{available:true,duration:7}});
    expect((await write(backend,'request-return',{purchaseId:purchase.id,items:[exact(purchase)],resolution:'Refund',
      reason:'QA sold handset',defect:'QA only',date})).json.error).toBe('supplier_return_stock');
    expect((await write(backend,'price-device',{unitId,reason:'QA after sale',pricing:{}})).status).toBe(409);
  });
});

describe('purchasing screens and draft workflow',()=>{
  it('keeps the held write gate and separates purchasing selectors from employee permissions',async()=>{
    const backend=fixture();
    const purchase=await confirm(backend,[handset([phone(1)]),accessory(3)]);
    const selection={...page,supplier:purchase.supplierId,selected:purchase.id};
    const cashier=backend.documents.get('auth_profiles').get('cashier');
    cashier.access={version:1,grants:['page.supplier-payments','supplier-payments.history']};
    expect((await call(backend,'payment-purchases',selection,'cashier')).status).toBe(403);
    expect((await call(backend,'return-purchases',selection,'cashier')).status).toBe(403);
    expect((await call(backend,'return-items',{id:purchase.id,supplier:purchase.supplierId},'repairer')).status).toBe(403);
    const result=await accepted(call(backend,'payment-purchases',selection));
    expect(result.selected).toMatchObject({id:purchase.id,payable:1075000});
    expect(result.records[0]).not.toHaveProperty('lines');
    expect((await call(backend,'return-items',{id:purchase.id,supplier:'wrong'})).status).toBe(422);
    expect((await call(fixture({purchasePosting:false}),'suppliers',page)).json.writable).toBe(false);
  });

  it('saves and edits an eligible draft without reserving stock, and rechecks pending requests on submission',async()=>{
    const backend=fixture();
    const purchase=await confirm(backend,[handset([phone(1)]),accessory(3)]);
    const exactUnit=exact(purchase);
    const options=await accepted(call(backend,'return-items',{id:purchase.id,supplier:purchase.supplierId}));
    expect(options.items).toEqual(expect.arrayContaining([
      expect.objectContaining({unitId:exactUnit.unitId,imei:phone(1).imei,max:1}),
      expect.objectContaining({lineId:'line-1',max:3}),
    ]));
    const request={purchaseId:purchase.id,items:[exactUnit],date,reason:'Wrong item',defect:'Broken',resolution:'Credit'};
    const {id}=await accepted(write(backend,'draft-return',request));
    await accepted(write(backend,'draft-return',{...request,id,reason:'Damaged packaging'}));
    const saved=readRecord(backend,'supplier_returns',id);
    expect(saved).toMatchObject({status:'Draft',reason:'Damaged packaging'});
    expect((await write(backend,'approve-return',{id,reason:'Verified'})).status).toBe(409);
    expect(stock(backend)).toBe(3);
    await accepted(write(backend,'submit-return',{id}));
    expect(stock(backend)).toBe(3);
    expect(readRecord(backend,'supplier_returns',id).status).toBe('Pending');
    expect((await write(backend,'submit-return',{id})).status).toBe(409);
    const pending=await accepted(call(backend,'return-items',{id:purchase.id,supplier:purchase.supplierId}));
    expect(pending.items.some(({unitId})=>unitId===exactUnit.unitId)).toBe(false);
    expect(backend.documents.get('supplier_ledger').size).toBe(1);
  });

  it('archives a supplier without erasing payable history',async()=>{
    const backend=fixture();
    const purchase=await confirm(backend,[accessory(4)]);
    const id=purchase.supplierId;
    expect((await write(backend,'archive-supplier',{id,reason:'QA archive'},'manager')).status).toBe(403);
    await accepted(write(backend,'archive-supplier',{id,reason:'QA archive'}));
    expect((await accepted(call(backend,'supplier-options',{...page,activeOnly:true}))).records).toEqual([]);
    expect((await accepted(call(backend,'supplier',{id}))).balance).toBe(100000);
    expect((await accepted(call(backend,'statement',{...page,supplier:id}))).closing).toBe(100000);
    expect((await write(backend,'draft',{supplierId:id,date,lines:[accessory(1)]})).status).toBe(422);
  });
});

describe('supplier returns and ledger',()=>{
  it('calculates a date-filtered opening and closing balance across statement pages',async()=>{
    const backend=fixture();
    const dayBefore=new Date(Date.parse(date)-86400000).toISOString().slice(0,10);
    const {id:supplierId}=await accepted(write(backend,'supplier',supplier));
    const {id}=await accepted(write(backend,'draft',{supplierId,date:dayBefore,lines:[accessory(40)]}));
    await accepted(write(backend,'confirm',{id}));
    for(let i=0;i<11;i++) await accepted(write(backend,'payments',{purchaseId:id,...methods,method:'Bank transfer',amount:50,reference:'QA-BANK-'+i}));
    const first=await accepted(call(backend,'statement',{...page,supplier:supplierId,from:date,to:date}));
    const last=await accepted(call(backend,'statement',{...page,page:2,supplier:supplierId,from:date,to:date}));
    expect(first).toMatchObject({opening:1000000,total:11,closing:945000,totals:{paid:55000}});
    expect(last.records).toHaveLength(1);
    expect(last.records[0].running).toBe(945000);
    expect(first.records.at(-1).running).toBe(950000);
  });
  it('holds exact stock on approval, credits only after confirmation, and bounds duplicate and cash refund operations',async()=>{
    const backend=fixture();
    const purchase=await confirm(backend,[handset([phone(0)]),accessory(5)],{initial:{...methods,amount:1000,reference:'QA-IN'}});
    const id=await returnItems(backend,purchase,[exact(purchase),byLine(purchase,1,2)]);
    expect(stock(backend)).toBe(3);
    expect((await write(backend,'request-return',{purchaseId:purchase.id,items:[exact(purchase)],
      resolution:'Credit',reason:'Duplicate pending unit',defect:'QA only',date})).status).toBe(422);
    expect(readRecord(backend,'supplier_purchases',purchase.id).payable).toBe(1025000);
    await accepted(write(backend,'approve-return',{id,reason:'Inspected in shop'}));
    expect(stock(backend)).toBe(2);
    expect(stock(backend,'qa-cable')).toBe(11);
    expect((await write(backend,'approve-return',{id,reason:'Duplicate'})).status).toBe(409);
    await accepted(write(backend,'dispatch',{id,reference:'QA-TRACK',reason:'Released to supplier'}));
    await accepted(write(backend,'resolve',{id,reason:'Supplier confirmed',reference:'QA-CREDIT',resolution:'Credit',amount:10400}));
    expect(readRecord(backend,'supplier_purchases',purchase.id).payable).toBe(0);
    const statement=await accepted(call(backend,'statement',{...page,supplier:purchase.supplierId}));
    expect(statement).toMatchObject({closing:0,totals:{acquired:1125000,paid:100000,credit:1025000,excess:15000}});
    expect((await write(backend,'resolve',{id,reason:'Duplicate',reference:'QA-CREDIT',resolution:'Credit',amount:100})).status).toBe(409);
  });

  it('restores inspected repair or rejected stock and maps replacement lineage without a second payable',async()=>{
    for (const resolution of ['Replacement','Repair','Rejected']) {
      const backend=fixture();
      const purchase=await confirm(backend,[handset([phone(0)])]);
      const id=await returnItems(backend,purchase,[exact(purchase)],resolution);
      await accepted(write(backend,'approve-return',{id,reason:'Eligible'}));
      await accepted(write(backend,'dispatch',{id,reason:'Sent to supplier',reference:'QA-TRACK'}));
      await accepted(write(backend,'resolve',{id,reason:'Supplier response',reference:'QA-FINAL',resolution,
        ...(['Replacement','Repair'].includes(resolution)&&{inspected:true}),
        ...(resolution==='Replacement'&&{replacements:[{imei:phone(9).imei,imei2:phone(9).imei2,serialNumber:'QA-REPLACEMENT'}]})}));
      if (resolution==='Rejected') {
        expect(stock(backend)).toBe(2);
        await accepted(write(backend,'resolve',{id,reason:'Physically returned and inspected',reference:'QA-CUSTODY',resolution:'Restore to stock',inspected:true}));
        expect(readRecord(backend,'supplier_returns',id).priorResponse.reference).toBe('QA-FINAL');
      }
      expect(stock(backend)).toBe(3);
      expect(backend.documents.get('supplier_ledger').size).toBe(1);
      if (resolution==='Replacement') {
        const replacement=[...backend.documents.get('stock_units').values()].find(({record})=>record.imei===phone(9).imei).record;
        expect(replacement).toMatchObject({replacementFor:exact(purchase).unitId,purchaseId:purchase.id});
        expect(await returnItems(backend,purchase,[{...exact(purchase),unitId:replacement.id}])).toMatch(/^spr-/);
      }
    }
  });

  it('reconciles partial and full payments, immutable vouchers, actual refunds and dated reversals',async()=>{
    const backend=fixture();
    const purchase=await confirm(backend,[accessory(4)]);
    const posted=await accepted(write(backend,'payments',{purchaseId:purchase.id,amount:800,reference:'QA-PAY',...methods}));
    const before=(await accepted(call(backend,'voucher',{id:posted.id}))).voucher;
    expect(before).toMatchObject({previous:100000,remaining:20000,paid:80000});
    expect((await write(backend,'payments',{purchaseId:purchase.id,amount:201,reference:'QA-EXCESS',...methods})).status).toBe(409);
    expect((await write(backend,'payments',{purchaseId:purchase.id,amount:100,reference:'QA-PAY',...methods})).status).toBe(409);
    const final=await accepted(write(backend,'payments',{purchaseId:purchase.id,amount:200,reference:'QA-FINAL',...methods}));
    expect((await accepted(call(backend,'voucher',{id:posted.id}))).voucher).toEqual(before);
    await accepted(write(backend,'reverse-payment',{purchaseId:purchase.id,paymentId:final.id,reason:'Duplicate manual receipt'}));
    expect((await write(backend,'reverse-payment',{purchaseId:purchase.id,paymentId:final.id,reason:'Repeated'})).status).toBe(409);
    const id=await returnItems(backend,purchase,[byLine(purchase,0)],'Refund');
    await accepted(write(backend,'approve-return',{id,reason:'Eligible'}));
    await accepted(write(backend,'resolve',{id,reason:'Refund confirmed',reference:'QA-CASH-REFUND',resolution:'Refund',amount:250,method:'Cash'}));
    const statement=await accepted(call(backend,'statement',{...page,supplier:purchase.supplierId,from:date,to:date}));
    expect(statement).toMatchObject({opening:0,closing:20000,totals:{acquired:100000,paid:80000,refund:25000,credit:0}});
    expect(statement.records.at(-1).running).toBe(20000);
    expect(backend.documents.get('payments').size).toBe(2);
    expect(backend.documents.get('expenses').size).toBe(1);
  });
});

describe('purchasing recovery and concurrency',()=>{
  it('preserves supplier-only commands and fails closed on inconsistent ledger data',async()=>{
    const backend=fixture({recovery:true});
    const {id:supplierId}=await accepted(write(backend,'supplier',supplier));
    expect((await accepted(call(backend,'backup',{},'owner',''))).archive.format).toBe('gunam-atlas-v1');
    const {id}=await accepted(write(backend,'draft',{supplierId,date,lines:[accessory(2)]}));
    await accepted(write(backend,'confirm',{id}));
    readRecord(backend,'supplier_purchases',id).payable++;
    const before=backend.documents.get('auth_audit').size;
    expect((await call(backend,'backup',{},'owner','')).json.error).toBe('purchase_backup');
    expect(backend.documents.get('auth_audit').size).toBe(before);
  });
  it('commits only one competing confirmation and replays the winner without another receipt',async()=>{
    const backend=fixture();
    const {id}=await draft(backend,[accessory(2)]);
    const requests=[0,1].map(()=>({revision:2,key:randomUUID(),entry:{id}}));
    const results=await Promise.all(requests.map(body=>call(backend,'confirm',body)));
    expect(results.map(r=>r.status).sort()).toEqual([200,409]);
    await accepted(call(backend,'confirm',requests[results.findIndex(r=>r.status===200)]));
    expect(stock(backend,'qa-cable')).toBe(10);
    expect(backend.documents.get('supplier_ledger').size).toBe(1);
  });
  it('recovers financial, private and audit history and rejects tampering, overwrites and partial restores',async()=>{
    const {recoveryCollections}=await import('./repository.mjs');
    const {openRecovery,restoreRecovery}=await import('./recovery.mjs');
    const env={POS_PURCHASE_PRIVATE_KEY:'ab12'.repeat(16),POS_RECOVERY_KEY:'cd34'.repeat(16),
      FIREBASE_PROJECT_ID:'synthetic-counter',MONGODB_DB:'qa_source',POS_RESTORE_DB:'qa_restore_test'};
    const backend=fixture({recovery:true});
    const purchase=await confirm(backend,[handset([phone(7,'Used')]),accessory(2)]);
    const unitId=purchase.lines[0].devices[0].unitId;
    for(const decision of ['Rejected','Verified']) await accepted(write(backend,'ownership',
      {unitId,decision,proofType:'Original receipt',reference:'QA private document'}));
    const payment={key:randomUUID(),revision:5,entry:{purchaseId:purchase.id,amount:500,reference:'receipt',...methods}};
    const result=await accepted(call(backend,'payments',payment));
    const id=await returnItems(backend,purchase,[byLine(purchase,1)]);
    await accepted(write(backend,'approve-return',{id,reason:'Approved'}));
    await accepted(write(backend,'resolve',{id,reason:'Supplier confirmed',reference:'QA-CREDIT',resolution:'Credit',amount:250}));
    expect((await call(backend,'backup',{},'manager','')).status).toBe(403);
    const {archive}=await accepted(call(backend,'backup',{},'owner',''));
    expect(JSON.stringify(archive)).not.toContain('QA private document');
    for(const change of [{POS_RECOVERY_KEY:'abcd'.repeat(16)},{POS_PURCHASE_PRIVATE_KEY:'abcd'.repeat(16)},{MONGODB_DB:'other'}])
      expect(()=>openRecovery(archive,recoveryCollections,{...env,...change})).toThrow();
    expect(()=>openRecovery({...archive,payload:'AAAA'+archive.payload.slice(4)},recoveryCollections,env)).toThrow();
    const empty=(failCollection)=>{
      const target=fixture({recovery:true,failCollection});
      for(const rows of target.documents.values()) rows.clear();
      return target;
    };
    const restore=target=>restoreRecovery(target,archive,recoveryCollections,env);
    const interrupted=empty('supplier_ledger');
    await expect(restore(interrupted)).rejects.toThrow('Synthetic restore interruption');
    expect([...interrupted.documents.values()].every(map=>!map.size)).toBe(true);
    const target=empty();
    await restore(target);
    await expect(restore(target)).rejects.toThrow();
    for(const name of recoveryCollections) expect(target.documents.get(name).size).toBe(backend.documents.get(name).size);
    expect((await accepted(call(target,'payments',payment))).id).toBe(result.id);
    expect((await accepted(call(target,'identity',{id:unitId}))).reference).toBe('QA private document');
    expect((await accepted(call(target,'statement',{...page,supplier:purchase.supplierId}))).closing).toBe(975000);
    expect(stock(target,'qa-cable')).toBe(9);
  });
});
