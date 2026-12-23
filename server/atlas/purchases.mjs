import { createCipheriv,createDecipheriv,createHash,randomBytes } from 'node:crypto';
import { hasAccess } from '../../shared/employee-access.mjs';
import { colomboRepairDay,validRepairDay } from '../../shared/repair-dates.mjs';
import { validWarrantyPolicy } from '../../shared/warranty-policy.mjs';
import { AtlasError } from './connection.mjs';
import { minor } from './schema.mjs';
import { assertSupplierIdentifiersAvailable } from './warranty.mjs';

export const purchaseCollections = ['supplier_purchases','supplier_returns','supplier_ledger','supplier_identity'];
export const purchaseIndexes = [
  ['supplier_purchases',{'record.supplierId':1,'record.date':-1,_id:1},'purchase_supplier_date'],
  ['supplier_ledger',{'record.supplierId':1,'record.date':1,'record.revision':1,'record.postingOrder':1,_id:1},'supplier_ledger_date'],
  ['supplier_ledger',{'record.purchaseId':1},'ledger_purchase'],
  ['supplier_returns',{'record.purchaseId':1,'record.status':1},'returns_purchase'],
  ['stock_units',{'record.imei2':1},'secondary_imei'],
];

const fail = (code='purchase_invalid',status=422) => { throw new AtlasError(status,code); };
const id = (x) => typeof x==='string' && /^[\w.-]{1,150}$/.test(x);
const text = (x,max=500) => typeof x==='string' && x.length<=max && !/[\u0000-\u001f]/.test(x);
const must = (x,max) => text(x,max) && !!x.trim();
const keys = (x,fields) => x && typeof x==='object' && !Array.isArray(x) && Object.keys(x).every((k)=>fields.includes(k));
const cents = (n) => {const value=minor(n);if(value<0)fail();return value;};
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const regex = (s) => ({$regex:escape(s),$options:'i'});
const imei = (s) => typeof s==='string' && /^\d{14,16}$/.test(s);
const types = ['Individual','Wholesale supplier','Distributor','Company'];
const proofs = ['Original receipt','Seller declaration','Other evidence'];
const checks = ['touchscreen','camera','audio','charging','network'];
const amounts = ['acquired','paid','credit','refund','adjustment','excess'];
const zeros = () => Object.fromEntries(amounts.map((key)=>[key,0]));
const balance = ({acquired,paid,credit,adjustment}) => acquired-paid-credit+adjustment;
const add = (sum,row) => {for (const key of amounts) sum[key]+=row[key] ?? 0;return sum;};
const number = (prefix,key) => prefix+'-'+key.toUpperCase();
const phoneKey = (value) => value.replace(/\D/g,'').replace(/^94(?=\d{9}$)/,'0');
const day = (value) => typeof value==='string' && validRepairDay(value);
const returnableStatuses=['In stock','Pending inspection','Inspection failed'];
const paymentMethods = ['Cash','Bank transfer'];
const businessDetails=({shopName,phone,address})=>({shopName,phone,address});
const safeSupplier = ({id,name,phone,address,businessName,type,active}) => ({id,name,phone,address,businessName,type,active});
const locked = {
  confirm:'purchases.confirm', reverse:'purchases.reverse', ownership:'purchases.ownership', 'price-device':'purchases.confirm', identity:'purchases.ownership',
  'archive-supplier':'suppliers.edit', payments:'supplier-payments.post', 'reverse-payment':'supplier-payments.post',
  'approve-return':'supplier-returns.approve', dispatch:'supplier-returns.approve', resolve:'supplier-returns.resolve',
};
const pageFor = {
  suppliers:'suppliers', 'supplier-options':'purchases', supplier:'suppliers', catalogue:'purchases','phone-models':'purchases', list:'purchases', detail:'purchases',
  returns:'supplier-returns', 'payment-purchases':'supplier-payments', 'return-purchases':'supplier-returns', 'return-items':'supplier-returns', payments:'supplier-payments', voucher:'supplier-payments', statement:'supplier-statements',
};
const writePage = {
  supplier:'suppliers', 'archive-supplier':'suppliers', draft:'purchases', confirm:'purchases', reverse:'purchases', ownership:'purchases', inspect:'purchases','price-device':'purchases',
  payments:'supplier-payments','reverse-payment':'supplier-payments',
  'request-return':'supplier-returns','draft-return':'supplier-returns','submit-return':'supplier-returns','approve-return':'supplier-returns',dispatch:'supplier-returns',resolve:'supplier-returns',
};

function require(profile,grant) {if (!hasAccess(profile,grant)) fail('forbidden',403);}
function exactDate(value,today) {if (!day(value)||value>today) fail('purchase_date');return value;}
function count(q) {if (!Number.isSafeInteger(q)||q<1||q>100000) fail('purchase_quantity');return q;}
function secretKey(env) {
  const raw=env.POS_PURCHASE_PRIVATE_KEY;
  if (typeof raw!=='string'||!/^[a-f0-9]{64}$/i.test(raw)) fail('purchase_private_configuration',503);
  return Buffer.from(raw,'hex');
}
function seal(value,env,scope) {
  const iv=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',secretKey(env),iv).setAAD(Buffer.from(scope));
  const encoded=Buffer.concat([cipher.update(JSON.stringify(value)),cipher.final()]);
  return {iv:iv.toString('hex'),tag:cipher.getAuthTag().toString('hex'),payload:encoded.toString('base64')};
}
function reveal(record,env,scope) {
  const decipher=createDecipheriv('aes-256-gcm',secretKey(env),Buffer.from(record.iv,'hex')).setAAD(Buffer.from(scope));
  decipher.setAuthTag(Buffer.from(record.tag,'hex'));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(record.payload,'base64')),decipher.final()]));
}

function devicePricing(data) {
  if (!keys(data,['unitPrice','creditPrice','discountPrice','minimumPrice','warrantyPolicy']) ||
      cents(data.unitPrice)<=0 || !validWarrantyPolicy(data.warrantyPolicy)) fail('purchase_device_price');
  const minimum=data.minimumPrice===undefined ? 0 : cents(data.minimumPrice);
  if ([data.unitPrice,data.creditPrice,data.discountPrice].some((price)=>price!==undefined&&cents(price)<minimum)) fail('purchase_device_price');
  return data;
}
function devicesFrom(list,quantity,product,profile) {
  if (!Array.isArray(list)||list.length!==quantity||quantity>100) fail('purchase_imei');
  return list.map((item)=>{
    if (!keys(item,['imei','imei2','serialNumber','color','condition','unitCost','pricing','ram','storage','model']) ||
      !imei(item.imei)||item.imei2 && !imei(item.imei2)||!text(item.serialNumber??'',125)||!text(item.color??'',80)||
      !['New','Used'].includes(item.condition)||['ram','storage','model'].some((field)=>!text(item[field]??'',100))) fail('purchase_imei');
    if (item.condition==='New' && item.pricing!==undefined) fail('purchase_device_price');
    if (item.condition==='Used' && item.pricing!==undefined) require(profile,'purchases.confirm');
    return {imei:item.imei,...(item.imei2&&{imei2:item.imei2}),serialNumber:item.serialNumber??'',color:item.color??'',condition:item.condition,
      ram:item.ram??'',storage:item.storage??'',brand:product.brand??'',model:item.model||product.model||product.name,
      ...(item.unitCost!==undefined&&{cost:cents(item.unitCost)}),...(item.pricing&&{pricing:devicePricing(item.pricing)})};
  });
}

export function purchaseActions({db,transaction,readRoot,decode,encode,advanceRevision,appendRecords,updateCheckoutRecords,recordActivity,limitResponse}) {
  const sales=db.collection('supplier_purchases');
  const returns=db.collection('supplier_returns');
  const ledger=db.collection('supplier_ledger');
  const stock=db.collection('stock_units');
  const requests=db.collection('checkout_requests');
  const privateData=db.collection('supplier_identity');
  const lookup=async(name,key,session)=>{
    if (!id(key)) fail();
    const row=await db.collection(name).findOne({_id:key},{session});
    if (!row) fail('purchase_missing',404);
    return decode(row.record);
  };
  const replace=async(name,row,session)=>{
    const result=await db.collection(name).updateOne({_id:row.id},{$set:{record:purchaseCollections.includes(name)?row:encode(row)}},{session});
    if (!result.matchedCount) fail('conflict',409);
  };
  const rows=async(collection,filter,session)=>{
    const cursor=collection.find(filter,{session});
    return (await cursor.toArray()).map(({record})=>decode(record));
  };
  const sum=async(filter,session)=>{
    const sums=Object.fromEntries(amounts.map((key)=>[key,{$sum:'$record.'+key}]));
    const [record]=await ledger.aggregate([{$match:filter},{$group:{_id:null,...sums}}],{session}).toArray();
    return add(zeros(),record??{});
  };
  const payable=async(purchaseId,session)=>balance(await sum({'record.purchaseId':purchaseId},session));
  const stockCount=(product,count)=>({id:product.id,stock:product.stock+count});
  const usedStatus=(unit)=>unit.ownership!=='Verified' ? 'Pending ownership' :
    unit.inspectionStatus==='Failed' ? 'Inspection failed' : unit.inspectionStatus==='Passed' && unit.purchasePricing ? 'In stock' : 'Pending inspection';

  async function uniqueDevices(devices,session) {
    const all=devices.flatMap((unit)=>[unit.imei,unit.imei2].filter(Boolean));
    const serials=devices.flatMap((unit)=>unit.serialNumber?[unit.serialNumber.toLowerCase()]:[]);
    if (new Set(all).size!==all.length||new Set(serials).size!==serials.length) fail('purchase_imei',409);
    const clauses=[...(all.length?[{'record.imei':{$in:all}},{'record.imei2':{$in:all}}]:[]),
      ...serials.map((serial)=>({'record.serialNumber':{$regex:'^'+escape(serial)+'$',$options:'i'}}))];
    if (clauses.length&&await stock.findOne({$or:clauses},{session,projection:{_id:1}})) fail('purchase_imei',409);
    await assertSupplierIdentifiersAvailable(db,[],devices,session);
  }

  function safePurchase(row,profile) {
    const cost=hasAccess(profile,'purchases.cost');
    return { ...row, ...(profile.role!=='admin'&&{attachmentRef:undefined}), ...(cost?{}:{gross:undefined,discount:undefined,total:undefined,initial:undefined,payable:undefined,paid:undefined}),
      lines:row.lines.map((line)=>({ ...line,...(cost?{}:{cost:undefined,gross:undefined,net:undefined}),
        devices:line.devices.map(({pricing,cost:deviceCost,...device})=>({...device,...(cost?{cost:deviceCost}:{}),
          ...(profile.role==='admin'&&pricing?{pricing}:{})})) })) };
  }
  function safeReturn(row,profile) {
    if (hasAccess(profile,'supplier-returns.cost')) return row;
    const { value,amount,...safe }=row;
    return {...safe,items:row.items.map(({cost,...item})=>item)};
  }
  const bySupplier=(supplier)=>supplier?{'record.supplierId':supplier}:{};
  async function page(col,filter,input,session,sort={'record.date':-1,_id:1}) {
    if (!Number.isSafeInteger(input.page)||input.page<1||![10,25,50].includes(input.size)) fail();
    const total=await col.countDocuments(filter,{session});
    const page=Math.min(input.page,Math.max(1,Math.ceil(total/input.size)));
    const docs=await col.find(filter,{session}).sort(sort).skip((page-1)*input.size).limit(input.size).toArray();
    return {page,total,records:docs.map(({record})=>decode(record))};
  }

  async function query(operation,input,profile,session,root,writable) {
    if (!input||typeof input!=='object'||Array.isArray(input)) fail();
    if (operation==='supplier') {
      const supplier=await lookup('suppliers',input.id,session);
      const totals=profile.role==='admin'||hasAccess(profile,'suppliers.balance') ? await sum(bySupplier(supplier.id),session) : null;
      return {supplier:{...safeSupplier(supplier),...(profile.role==='admin'&&{notes:supplier.notes})},...(totals&&{balance:balance(totals),excess:totals.excess})};
    }
    if (operation==='detail') {
      const row=await lookup('supplier_purchases',input.id,session);
      const units=await rows(stock,{'record.purchaseId':row.id},session);
      const byId=new Map(units.map((unit)=>[unit.id,unit]));
      const record=safePurchase(row,profile);
      for(const line of record.lines) {
        line.devices=line.devices.map((device)=>({...device,status:byId.get(device.unitId)?.status}));
        line.replacements=units.filter((unit)=>unit.purchaseLineId===line.id&&unit.replacementFor)
          .map(({id:unitId,imei,imei2,condition,status,intakeBrand:brand,intakeModel:model,ram,storage})=>({unitId,imei,imei2,condition,status,brand,model,ram,storage}));
      }
      return {record,revision:root.revision,writable};
    }
    if (operation==='voucher') {
      require(profile,'supplier-payments.print');
      if (!id(input.id)) fail();
      const row=await ledger.findOne({_id:input.id,'record.kind':'Payment'},{session});
      if (!row) fail('purchase_missing',404);
      const {business,...voucher}=row.record;
      return {voucher,business:business??businessDetails(root.settings)};
    }
    if (operation==='return-items') {
      require(profile,'supplier-returns.request');
      const purchase=await purchaseState(input.id,session);
      if (purchase.supplierId!==input.supplier) fail('supplier_return');
      const reserved=(await rows(returns,{'record.purchaseId':purchase.id,'record.status':'Pending'},session)).flatMap((row)=>row.items);
      const items=[];
      for(const line of purchase.lines) {
        if(line.serialized) {
          const units=await rows(stock,{'record.purchaseId':purchase.id,'record.purchaseLineId':line.id,'record.status':{$in:returnableStatuses}},session);
          for(const unit of units) if(!reserved.some(({unitId})=>unitId===unit.id)) items.push({
            lineId:line.id,unitId:unit.id,name:line.productName,imei:unit.imei,serialNumber:unit.serialNumber,max:1,
          });
        } else {
          const {available}=await availableQuantity(purchase,line,session);
          const max=available-reserved.filter(({lineId})=>lineId===line.id).reduce((n,row)=>n+row.quantity,0);
          if(max>0) items.push({lineId:line.id,name:line.productName,max});
        }
      }
      return {items};
    }
    const {supplier,search,from,to,product,imei:identifier,status}=input;
    if (supplier&&!id(supplier)||product&&!id(product)||search!==undefined&&!text(search,120)||identifier&&!imei(identifier)||
      from&&!day(from)||to&&!day(to)||from&&to&&from>to||status!==undefined&&!text(status,40)) fail();
    const dates={...(from&&{$gte:from}),...(to&&{$lte:to})};
    const filter={...bySupplier(supplier),...(Object.keys(dates).length&&{'record.date':dates})};
    if (['suppliers','supplier-options','catalogue','phone-models'].includes(operation)) {
      const isProduct=['catalogue','phone-models'].includes(operation);
      const col=db.collection(isProduct?'products':'suppliers');
      const filter=isProduct?{'record.active':true}:operation==='supplier-options'&&input.activeOnly===true?{'record.active':{$ne:false}}:{};
      if(operation==='phone-models') {
        require(profile,'purchases.imei');
        filter.$and=[{$or:[{'record.serialized':true},{'record.serialized':{$exists:false},'record.category':'Mobile Phones'}]}];
      }
      if (search?.trim()) filter.$or=(isProduct?['name','sku','model','barcode']:['name','phone','businessName']).map((key)=>({['record.'+key]:regex(search.trim())}));
      const results=await page(col,filter,input,session,{'record.name':1,_id:1});
      return {...results,records:results.records.map((row)=>isProduct?{id:row.id,name:row.name,sku:row.sku,
        serialized:row.serialized??row.category==='Mobile Phones',...(hasAccess(profile,'purchases.cost')&&{costPrice:row.costPrice})}:safeSupplier(row)),
        revision:root.revision,writable};
    }
    if (operation==='payment-purchases'||operation==='return-purchases') {
      const payment=operation==='payment-purchases';
      require(profile,payment?'supplier-payments.post':'supplier-returns.request');
      if (!supplier) fail();
      const match={...filter,'record.status':'Confirmed',...(payment&&{'record.payable':{$gt:0}})};
      const results=await page(sales,{...match,...(search?.trim()&&{
        $or:['reference','supplierRef'].map((key)=>({['record.'+key]:regex(search.trim())}))})},input,session);
      const option=({id,reference,payable,date})=>({id,name:reference,date,...(payment&&{payable})});
      const selected=id(input.selected)?await sales.findOne({...match,_id:input.selected},{session}):null;
      return { ...results,records:results.records.map(option),...(selected&&{selected:option(decode(selected.record))}) };
    }
    if (operation==='list') {
      if (product) filter['record.lines.productId']=product;
      if (identifier) filter.$or=[{'record.lines.devices.imei':identifier},{'record.lines.devices.imei2':identifier}];
      if (search?.trim()) {
        const match=['reference','supplierName','supplierRef'].map((field)=>({['record.'+field]:regex(search.trim())}));
        if (filter.$or) {filter.$and=[{$or:filter.$or},{$or:match}];delete filter.$or;} else filter.$or=match;
      }
      if (['Draft','Confirmed','Reversed'].includes(status)) filter['record.status']=status;
      if (['Paid','Partial','Unpaid'].includes(status)) {require(profile,'purchases.cost');filter['record.paymentStatus']=status;}
      const result=await page(sales,filter,input,session);
      return {...result,revision:root.revision,writable,records:result.records.map((row)=>{
        const {lines,notes,attachmentRef,...header}=safePurchase(row,profile);return {...header,quantity:lines.reduce((n,row)=>n+row.quantity,0)};
      })};
    }
    if (operation==='returns') {
      if (status) filter['record.status']=status;
      if (search?.trim()) filter.$or=['reference','purchaseRef','reason','supplierName'].map((field)=>({['record.'+field]:regex(search.trim())}));
      const result=await page(returns,filter,input,session);
      return {...result,records:result.records.map((row)=>safeReturn(row,profile)),revision:root.revision,writable};
    }
    if (operation==='payments') {
      require(profile,'supplier-payments.history');
      const result=await page(ledger,{...filter,'record.kind':{$in:['Payment','Payment reversal']},...(search?.trim()&&{
        $or:['voucher','reference','supplierName','purchaseRef'].map((field)=>({['record.'+field]:regex(search.trim())}))})},input,session);
      const ids=result.records.filter(({kind})=>kind==='Payment').map(({id})=>id);
      const reversals=ids.length?await rows(ledger,{'record.reverses':{$in:ids}},session):[];
      const reversed=new Set(reversals.map(({reverses})=>reverses));
      return {...result,records:result.records.map((row)=>({...row,...(reversed.has(row.id)&&{status:'Reversed'})})),revision:root.revision,writable};
    }
    if (operation==='statement') {
      if (!supplier) fail();
      const account=await lookup('suppliers',supplier,session);
      const opening=from ? balance(await sum({...bySupplier(supplier),'record.date':{$lt:from}},session)) : 0;
      const totals=await sum(filter,session);
      const sort={'record.date':1,'record.revision':1,'record.postingOrder':1,_id:1};
      const result=await page(ledger,filter,input,session,sort);
      const first=result.records[0];
      const prior=first ? await sum({...filter,$or:[
        {'record.date':{...(Object.keys(dates).length?dates:{}),$lt:first.date}},
        {'record.date':first.date,'record.revision':{$lt:first.revision}},
        {'record.date':first.date,'record.revision':first.revision,'record.postingOrder':{$lt:first.postingOrder}},
        {'record.date':first.date,'record.revision':first.revision,'record.postingOrder':first.postingOrder,_id:{$lt:first.id}},
      ]},session):zeros();
      let running=opening+balance(prior);
      return {...result,revision:root.revision,business:businessDetails(root.settings),supplier:safeSupplier(account),opening,totals,closing:opening+balance(totals),
        records:result.records.map((row)=>({...row,running:running+=balance(add(zeros(),row))}))};
    }
    fail('action',400);
  }

  async function purchaseState(purchaseId,session) {
    const row=await lookup('supplier_purchases',purchaseId,session);
    if (row.status!=='Confirmed') fail('purchase_state',409);
    return row;
  }
  async function syncPayable(row,session) {
    const totals=await sum({'record.purchaseId':row.id},session);
    const remaining=balance(totals);
    if (remaining<0) fail('supplier_overpayment',409);
    await replace('supplier_purchases',{...row,paid:totals.paid,payable:remaining,paymentStatus:remaining===0?'Paid':remaining===row.total?'Unpaid':'Partial'},session);
  }

  return async (operation,input,profile,writable,env) => {
    const read=Object.hasOwn(pageFor,operation)&&!(['supplier','payments'].includes(operation)&&input?.key);
    if (operation==='identity') {require(profile,'page.purchases');require(profile,'purchases.ownership');}
    else if (read) {
      const scopes={payments:'supplier-payments',returns:'supplier-returns',statement:'supplier-statements'};
      const scope=operation==='supplier-options'&&Object.hasOwn(scopes,input?.scope)?scopes[input.scope]:pageFor[operation];
      require(profile,'page.'+scope);
    }
    else {
      if (!Object.hasOwn(writePage,operation)) fail('action',400);
      require(profile,'page.'+writePage[operation]);
      require(profile,locked[operation]??({supplier:'suppliers.edit',draft:'purchases.draft',inspect:'purchases.inspect','request-return':'supplier-returns.request','draft-return':'supplier-returns.request','submit-return':'supplier-returns.request'}[operation]));
    }
    if (!read&&!writable) fail('purchase_posting_disabled',403);
    return transaction(async(session)=>{
      // Serialize Owner posting and evidence access against account revocation.
      // The shared transaction helper already does this for employees.
      if (!read && profile.role==='admin') {
        const result=await db.collection('auth_profiles').updateOne(
          {_id:profile._id,shopId:'shop',role:'admin',status:'active'},
          {$inc:{operationSequence:1}}, {session});
        if (result.matchedCount!==1) fail('profile_changed',409);
      }
      const root=await readRoot(session);
      if (read) return limitResponse(await query(operation,input,profile,session,root,writable));
      if (operation==='identity') {
        if (!id(input?.id)) fail();
        const scope=profile.shopId+':'+input.id;
        const row=await privateData.findOne({_id:scope},{session});
        if (!row) fail('purchase_missing',404);
        await recordActivity(db,profile._id,'supplier_identity_accessed',input.id,session);
        return limitResponse(reveal(row,env,scope));
      }

      if (!keys(input,['key','revision','entry'])||typeof input.key!=='string'||!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(input.key)||
        !Number.isSafeInteger(input.revision)||!input.entry||typeof input.entry!=='object'||Array.isArray(input.entry)) fail();
      const command='supplier:'+input.key;
      const digest=createHash('sha256').update(JSON.stringify([operation,input.entry])).digest('hex');
      const old=await requests.findOne({_id:command},{session});
      if (old) {
        if (old.actor!==profile._id||old.fingerprint!==digest) fail('idempotency',409);
        return {...old.result,revision:root.revision};
      }
      if (root.revision!==input.revision) fail('conflict',409);
      const now=new Date(), at=now.toISOString(),today=colomboRepairDay(now);
      const revision=root.revision+1, entry=input.entry, actor=profile._id;
      await advanceRevision(root.revision,session);
      let target;
      const event=async(kind,purchase,fields,bookingDate=today)=>{
        const record={id:'sl-'+input.key+'-'+kind.replaceAll(' ','-'),kind,date:bookingDate,at,actor,revision,postingOrder:kind==='Purchase'?0:1,
          supplierId:purchase.supplierId,supplierName:purchase.supplierName,purchaseId:purchase.id,purchaseRef:purchase.reference,...fields};
        if(kind==='Payment') Object.assign(record,{business:businessDetails(root.settings),actorName:profile.fullName??actor,
          supplierInvoiceRef:purchase.supplierRef});
        await appendRecords('supplier_ledger',[record],session);
        return record;
      };
      const movement=(line,type,delta,ref,unitId)=>({id:'sm-'+input.key+'-'+ref,productId:line.productId,
        type,quantityChange:delta,note:line.purchaseRef,occurredAt:at,...(unitId&&{unitId}),
        ...(line.purchaseId&&{purchaseId:line.purchaseId})});

      if (operation==='archive-supplier') {
        if(!keys(entry,['id','reason'])||!must(entry.reason,240)) fail('supplier_invalid');
        const supplier=await lookup('suppliers',entry.id,session);
        if(supplier.active===false) fail('purchase_state',409);
        await replace('suppliers',{...supplier,active:false},session);
        await recordActivity(db,actor,'supplier_archived',supplier.id,session,{reason:entry.reason.trim()});
        target=supplier.id;
      } else if (operation==='supplier') {
        if (!keys(entry,['id','name','phone','type','address','businessName','notes'])||!must(entry.name,150)||!text(entry.phone,30)||
          !/^0[1-9]\d{8}$/.test(phoneKey(entry.phone))||!types.includes(entry.type)||
          !text(entry.address??'')||!text(entry.businessName??'',150)||!text(entry.notes??'')) fail('supplier_invalid');
        const prior=entry.id?await lookup('suppliers',entry.id,session):null;
        const existing=await rows(db.collection('suppliers'),{},session);
        if (existing.some((row)=>row.id!==prior?.id&&phoneKey(row.phone??'')===phoneKey(entry.phone))) fail('supplier_duplicate',409);
        const row={...(prior??{}),id:prior?.id??'sup-'+input.key,name:entry.name.trim(),phone:phoneKey(entry.phone),type:entry.type,
          businessName:(entry.businessName??'').trim(),address:(entry.address??'').trim(),notes:(entry.notes??'').trim(),
          email:prior?.email??'',active:prior?.active??true};
        if (prior) await replace('suppliers',row,session); else await appendRecords('suppliers',[row],session);
        target=row.id;
      } else if (operation==='draft') {
        if (!keys(entry,['id','supplierId','date','supplierRef','notes','attachmentRef','lines','discount','initial'])||
          !text(entry.supplierRef??'',150)||!text(entry.notes??'')||!text(entry.attachmentRef??'',200)||
          !Array.isArray(entry.lines)||entry.lines.length<1||entry.lines.length>30) fail();
        const supplier=await lookup('suppliers',entry.supplierId,session);
        if (supplier.active===false||!supplier.phone) fail('supplier_invalid');
        const prior=entry.id?await lookup('supplier_purchases',entry.id,session):null;
        if (prior&&prior.status!=='Draft') fail('purchase_state',409);
        if (profile.role!=='admin' && (entry.discount!==undefined||entry.initial!==undefined||
            prior?.initial||prior?.discount||prior?.lines.some((line)=>line.cost!==null||line.devices.some((device)=>device.pricing||device.cost!==undefined)))) fail('forbidden',403);
        let gross=0;
        const lines=[];
        for (const [index,line] of entry.lines.entries()) {
          if (!keys(line,['productId','quantity','unitCost','devices'])) fail();
          const quantity=count(line.quantity);
          const product=await lookup('products',line.productId,session);
          const serialized=product.serialized??product.category==='Mobile Phones';
          if (!product.active||!serialized&&line.devices?.length) fail('purchase_stock');
          if (profile.role!=='admin' && (line.unitCost!==undefined||line.devices?.some((device)=>device.unitCost!==undefined))) fail('forbidden',403);
          if (profile.role!=='admin' && line.devices?.length) require(profile,'purchases.imei');
          const cost=line.unitCost===undefined ? null : cents(line.unitCost);
          const supplied=line.devices??[];
          if (!Array.isArray(supplied)||supplied.length>quantity) fail('purchase_imei');
          const devices=serialized?devicesFrom(supplied,supplied.length,product,profile):[];
          const value=serialized?devices.reduce((total,unit)=>total+(unit.cost??cost??0),0):quantity*(cost??0);
          gross+=value;
          if (!Number.isSafeInteger(gross)||gross>1e14||lines.some((row)=>row.productId===product.id)) fail();
          lines.push({id:'line-'+index,productId:product.id,productName:product.name,quantity,serialized,cost,gross:value,devices});
        }
        if (lines.reduce((n,l)=>n+l.devices.length,0)>150) fail('purchase_quantity');
        const all=lines.flatMap(({devices})=>devices.flatMap((device)=>[device.imei,device.imei2].filter(Boolean)));
        if (new Set(all).size!==all.length) fail('purchase_imei',409);
        const discount=cents(entry.discount??0), total=gross-discount;
        if (total<0) fail();
        const initial=entry.initial ? payment(entry.initial,today) : undefined;
        if (initial&&initial.paid>total) fail('supplier_overpayment');
        const row={id:prior?.id??'pur-'+input.key,reference:prior?.reference??number('PUR',input.key),status:'Draft',
          date:exactDate(entry.date,today),supplierId:supplier.id,supplierName:supplier.name,supplierRef:(entry.supplierRef??'').trim(),
          notes:entry.notes??'',attachmentRef:entry.attachmentRef??'',lines,gross,discount,total,initial,actor:prior?.actor??actor,at:prior?.at??at,updatedBy:actor};
        if (prior) await replace('supplier_purchases',row,session); else await appendRecords('supplier_purchases',[row],session);
        target=row.id;
      } else if (operation==='confirm') {
        const row=await lookup('supplier_purchases',entry.id,session);
        if (row.status!=='Draft'||row.total<=0||row.lines.some((l)=>l.serialized&&l.devices.length!==l.quantity||l.cost===null&&(!l.serialized||l.devices.some((unit)=>unit.cost===undefined)))) fail('purchase_state',409);
        if ((await lookup('suppliers',row.supplierId,session)).active===false) fail('supplier_invalid');
        if (row.supplierRef&&await sales.findOne({'record.status':'Confirmed','record.supplierId':row.supplierId,'record.supplierRef':{$regex:'^'+escape(row.supplierRef)+'$',$options:'i'}},{session})) fail('supplier_duplicate',409);
        await uniqueDevices(row.lines.flatMap(({devices})=>devices),session);
        let allocated=0,cumulative=0;
        for (const line of row.lines) {
          const product=await lookup('products',line.productId,session);
          if (!product.active||(product.serialized??product.category==='Mobile Phones')!==line.serialized) fail('purchase_stock');
          cumulative+=line.gross;
          const next=Number(BigInt(row.discount)*BigInt(cumulative)/BigInt(row.gross));
          line.net=line.gross-(next-allocated);allocated=next;
          const base={...line,purchaseId:row.id,purchaseRef:row.reference};
          if (line.serialized) {
            let apportioned=0,used=0;
            const units=line.devices.map((device,index)=>{
              used+=device.cost??line.cost;
              const next=line.gross?Number(BigInt(line.net)*BigInt(used)/BigInt(line.gross)):0;
              const cost=(next-apportioned)/100;apportioned=next;
              const unit={id:'su-'+input.key+'-'+line.id+'-'+index,productId:line.productId,imei:device.imei,...(device.imei2&&{imei2:device.imei2}),
                serialNumber:device.serialNumber,color:device.color,condition:device.condition,status:device.condition==='Used'?'Pending ownership':'In stock',
                purchaseId:row.id,purchaseLineId:line.id,costPrice:cost,receivedAt:at,
                intakeBrand:device.brand,intakeModel:device.model,ram:device.ram,storage:device.storage,
                ...(device.condition==='Used'&&{ownership:'Pending',inspectionStatus:'Pending',...(device.pricing&&{purchasePricing:device.pricing})})};
              device.unitId=unit.id;
              return unit;
            });
            await appendRecords('stock_units',units,session);
            const available=units.filter(({status})=>status==='In stock');
            await updateCheckoutRecords('products',[stockCount(product,available.length)],'stock',session);
            await appendRecords('stock_movements',units.map((unit,index)=>movement(base,'Stock received',unit.status==='In stock'?1:0,line.id+'-'+index,unit.id)),session);
          } else {
            await updateCheckoutRecords('products',[stockCount(product,line.quantity)],'stock',session);
            await appendRecords('stock_movements',[movement(base,'Stock received',line.quantity,line.id)],session);
          }
        }
        await event('Purchase',row,{acquired:row.total},row.date);
        if (row.initial) {
          if (row.initial.date<row.date||await duplicatePayment(row,row.initial,session)) fail('supplier_duplicate',409);
          await event('Payment',row,{...row.initial,previous:row.total,remaining:row.total-row.initial.paid,voucher:number('SPV',input.key)},row.initial.date);
        }
        await syncPayable({...row,status:'Confirmed',confirmedAt:at,confirmedBy:actor},session);
        target=row.id;
      } else if (operation==='price-device') {
        const unit=await lookup('stock_units',entry.unitId,session);
        const purchase=await purchaseState(unit.purchaseId,session);
        if (!keys(entry,['unitId','pricing','reason'])||unit.condition!=='Used'||unit.status!=='In stock'||!must(entry.reason,240)) fail('purchase_state',409);
        const previous=unit.purchasePricing;
        unit.purchasePricing=devicePricing(entry.pricing);
        await replace('stock_units',unit,session);
        await recordActivity(db,actor,'used_phone_pricing_changed',unit.id,session,{before:previous,after:unit.purchasePricing,reason:entry.reason,at});
        target=purchase.id;
      } else if (operation==='ownership'||operation==='inspect') {
        const unit=await lookup('stock_units',entry.unitId,session);
        const purchase=await purchaseState(unit.purchaseId,session);
        if (unit.condition!=='Used'||!['Pending ownership','Pending inspection','Inspection failed'].includes(unit.status)) fail('purchase_state',409);
        if (operation==='ownership') {
          if (!keys(entry,['unitId','decision','nicLast4','proofType','reference','notes'])||
            !['Verified','Rejected'].includes(entry.decision)||!proofs.includes(entry.proofType)||!must(entry.reference,200)||
            entry.nicLast4&&!/^[\dXVxv]{4}$/.test(entry.nicLast4)||!text(entry.notes??'')) fail('purchase_ownership');
          const scope=profile.shopId+':'+unit.id;
          const data={maskedNic:entry.nicLast4?'•••• '+entry.nicLast4:'',proofType:entry.proofType,reference:entry.reference,
            notes:entry.notes??'',decision:entry.decision,actor,at,purchaseId:purchase.id};
          const sealed=seal(data,env,scope);
          const prior=await privateData.findOne({_id:scope},{session});
          if (prior) {
            const {iv,tag,payload}=prior;
            await privateData.insertOne({_id:scope+':'+input.key,iv,tag,payload},{session});
            await privateData.updateOne({_id:scope},{$set:sealed},{session});
          } else await privateData.insertOne({_id:scope,...sealed},{session});
          unit.ownership=entry.decision;
        } else {
          if (!keys(entry,['unitId','decision','tests','activation','battery','display','cosmetic','repairHistory','sellerRepairHistory','defects','accessories','notes','pricing'])||
            !['Passed','Failed','Pending'].includes(entry.decision)||!keys(entry.tests,checks)||
            checks.some((key)=>!['Pass','Fail','Unknown'].includes(entry.tests[key]))||
            !['Clear','Locked','Unknown'].includes(entry.activation)||entry.decision==='Passed'&&
              (entry.activation!=='Clear'||checks.some((key)=>entry.tests[key]!=='Pass'))||
            entry.battery!==undefined&&(!Number.isInteger(entry.battery)||entry.battery<0||entry.battery>100)||
            ['display','cosmetic','repairHistory','sellerRepairHistory','defects','accessories','notes'].some((key)=>!text(entry[key]??''))) fail('purchase_inspection');
          if (entry.pricing) require(profile,'purchases.confirm');
          unit.inspectionStatus=entry.decision;
          await eventInspection(unit,entry,purchase,session,actor,at);
        }
        unit.status=usedStatus(unit);
        await replace('stock_units',unit,session);
        if (unit.status==='In stock') {
          const product=await lookup('products',unit.productId,session);
          await updateCheckoutRecords('products',[stockCount(product,1)],'stock',session);
          await appendRecords('stock_movements',[movement({...unit,purchaseRef:purchase.reference},'Stock received',1,'release',unit.id)],session);
        }
        target=unit.id;
      } else if (operation==='payments'||operation==='reverse-payment') {
        const row=await purchaseState(entry.purchaseId,session);
        const previous=await payable(row.id,session);
        if (operation==='payments') {
          const paid=payment(entry,today);
          if (paid.paid>previous||paid.date<row.date) fail('supplier_overpayment',409);
          if (await duplicatePayment(row,paid,session)) fail('supplier_duplicate',409);
          const voucher=await event('Payment',row,{...paid,previous,remaining:previous-paid.paid,voucher:number('SPV',input.key)},paid.date);
          target=voucher.id;
        } else {
          const original=await lookup('supplier_ledger',entry.paymentId,session);
          if (original.purchaseId!==row.id||original.kind!=='Payment'||!must(entry.reason,240)||
            await ledger.findOne({'record.reverses':original.id},{session})) fail('purchase_reversal',409);
          const funds=await sum({'record.purchaseId':row.id},session);
          if(funds.paid-original.paid<funds.refund) fail('purchase_reversal',409);
          const reversed=await event('Payment reversal',row,{paid:-original.paid,method:original.method,reverses:original.id,
            reference:original.voucher,notes:entry.reason,previous,remaining:previous+original.paid});
          target=reversed.id;
        }
        await syncPayable(row,session);
      } else if (operation==='reverse') {
        const row=await purchaseState(entry.id,session);
        if (!must(entry.reason,240)||await ledger.countDocuments({'record.purchaseId':row.id,'record.kind':{$nin:['Purchase']}},{session})||
            await returns.countDocuments({'record.purchaseId':row.id},{session})) fail('purchase_reversal',409);
        for (const line of row.lines) {
          const items=line.serialized?line.devices.map((unit)=>({lineId:line.id,unitId:unit.unitId,quantity:1})):
            [{lineId:line.id,quantity:line.quantity}];
          await withdraw(row,items,'Returned to supplier',session,input.key,at);
        }
        await event('Purchase reversal',row,{adjustment:-row.total,notes:entry.reason});
        await syncPayable({...row,status:'Reversed',reversedAt:at},session);
        target=row.id;
      } else if (operation==='submit-return') {
        const draft=await lookup('supplier_returns',entry.id,session);
        if(draft.status!=='Draft') fail('purchase_state',409);
        const row=await purchaseState(draft.purchaseId,session);
        const pending=await rows(returns,{'record.purchaseId':row.id,'record.status':'Pending'},session);
        await eligible(row,[...pending.flatMap((entry)=>entry.items),...draft.items],session);
        const items=await eligible(row,draft.items,session);
        await replace('supplier_returns',{...draft,status:'Pending',items,submittedAt:at,submittedBy:actor},session);
        target=draft.id;
      } else if (operation==='request-return'||operation==='draft-return') {
        const row=await purchaseState(entry.purchaseId,session);
        if (!keys(entry,['id','purchaseId','items','reason','defect','evidenceRef','resolution','date'])||
          !must(entry.reason,240)||!must(entry.defect,500)||!text(entry.evidenceRef??'',200)||
          !['Replacement','Refund','Credit','Repair','Rejected'].includes(entry.resolution)||
          !Array.isArray(entry.items)||!entry.items.length||entry.items.length>100) fail('supplier_return');
        const isDraft=operation==='draft-return';
        const previous=entry.id?await lookup('supplier_returns',entry.id,session):null;
        if(previous&&(previous.status!=='Draft'||!isDraft)) fail('purchase_state',409);
        const pending=isDraft?[]:await rows(returns,{'record.purchaseId':row.id,'record.status':'Pending'},session);
        const reserved=pending.flatMap((entry)=>entry.items);
        await eligible(row,[...reserved,...entry.items],session);
        const items=await eligible(row,entry.items,session);
        const record={id:previous?.id??'spr-'+input.key,reference:previous?.reference??number('SPR',input.key),purchaseId:row.id,purchaseRef:row.reference,supplierId:row.supplierId,
          supplierName:row.supplierName,date:exactDate(entry.date,today),status:isDraft?'Draft':'Pending',items,reason:entry.reason,defect:entry.defect,
          evidenceRef:entry.evidenceRef??'',requested:entry.resolution,actor:previous?.actor??actor,at:previous?.at??at};
        if(previous) await replace('supplier_returns',record,session); else await appendRecords('supplier_returns',[record],session);
        target=record.id;
      } else {
        const record=await lookup('supplier_returns',entry.id,session);
        const row=await purchaseState(record.purchaseId,session);
        if (!must(entry.reason,500)) fail('supplier_return');
        if (operation==='approve-return') {
          if (record.status!=='Pending') fail('purchase_state',409);
          const items=await withdraw(row,record.items,'Supplier return pending',session,input.key,at);
          Object.assign(record,{items,value:items.reduce((n,item)=>n+item.cost,0),status:'Approved',approval:{actor,at,reason:entry.reason}});
        } else if (operation==='dispatch') {
          if (record.status!=='Approved'||!must(entry.reference,200)) fail('purchase_state',409);
          Object.assign(record,{status:'Dispatched',dispatch:{actor,at,reference:entry.reference,notes:entry.reason}});
        } else if (operation==='resolve') {
          const resolution=entry.resolution;
          if (resolution==='Restore to stock' ? record.status!=='Rejected' : !['Approved','Dispatched'].includes(record.status)) fail('purchase_state',409);
          if (!['Replacement','Refund','Credit','Repair','Rejected','Restore to stock'].includes(resolution)||!must(entry.reference,200)) fail('supplier_return');
          let amount;
          if (resolution==='Credit'||resolution==='Refund') {
            amount=cents(entry.amount);
            if (!amount||amount>record.value) fail('supplier_return');
            if (resolution==='Credit') {
              const remaining=await payable(row.id,session);
              await event('Supplier credit',row,{credit:Math.min(amount,remaining),excess:Math.max(0,amount-remaining),reference:entry.reference,notes:entry.reason});
              await syncPayable(row,session);
            } else {
              const money=await sum({'record.purchaseId':row.id},session);
              if (!paymentMethods.includes(entry.method)||amount>money.paid-money.refund) fail('supplier_return');
              await event('Supplier refund',row,{refund:amount,method:entry.method,reference:entry.reference,notes:entry.reason});
            }
          }

          if (['Replacement','Repair','Restore to stock'].includes(resolution)) await restoreResolution(row,record,entry,session,input.key,at);

          if (!['Repair','Rejected','Restore to stock'].includes(resolution)) {
            const units=record.items.flatMap((item)=>item.unitId?[{id:item.unitId,status:'Returned to supplier'}]:[]);
            await updateCheckoutRecords('stock_units',units,'status',session);
          }
          Object.assign(record,{status:resolution==='Rejected'?'Rejected':'Resolved',resolution,
            ...(resolution==='Restore to stock'&&{priorResponse:record.response}),
            response:{actor,at,reason:entry.reason,reference:entry.reference,...(amount&&{amount}),...(entry.method&&{method:entry.method})}});
        }
        await replace('supplier_returns',record,session);target=record.id;
      }

      const result={id:target,revision};
      await recordActivity(db,actor,'supplier_'+operation,target,session);
      await requests.insertOne({_id:command,actor,fingerprint:digest,result,createdAt:now},{session});
      return result;
    },read ? undefined : profile);
  };

  function duplicatePayment(row,payment,session) {
    return ledger.findOne({'record.supplierId':row.supplierId,'record.kind':'Payment','record.reference':payment.reference,
      'record.method':payment.method},{session});
  }

  function payment(input,today) {
    const paid=cents(input.amount);
    if (!paid||!paymentMethods.includes(input.method)||!must(input.reference,120)||!text(input.notes??'',500)) fail('supplier_payment');
    return {paid,date:exactDate(input.date,today),method:input.method,reference:input.reference.trim(),notes:input.notes??''};
  }

  async function eventInspection(unit,entry,purchase,session,actor,at) {
    const {pricing,unitId,...inspection}=entry;
    await recordActivity(db,actor,'used_phone_inspected',unit.id,session,{...inspection,purchaseId:purchase.id,at,
      ...(pricing&&{previousPricing:unit.purchasePricing,pricing})});
    if (pricing) unit.purchasePricing=devicePricing(pricing);
    unit.inspection={...inspection,actor,at};
  }

  async function availableQuantity(row,line,session) {
    const [used]=await db.collection('stock_movements').aggregate([{$match:{'record.productId':line.productId,
      'record.occurredAt':{$gte:row.confirmedAt},'record.quantityChange':{$lt:0}}},{$group:{_id:null,sum:{$sum:'$record.quantityChange'}}}],{session}).toArray();
    const product=await lookup('products',line.productId,session);
    const depleted=-(used?.sum??0);
    return {available:Math.max(0,Math.min(product.stock,line.quantity-depleted)),depleted};
  }
  async function eligible(row,items,session) {
    const totals=new Map(),unitIds=new Set();
    const eligible=[];
    for (const input of items) {
      const line=row.lines.find(({id})=>id===input.lineId);
      if (!line) fail('supplier_return');
      const quantity=count(input.quantity);
      if (line.serialized) {
        if (quantity!==1||unitIds.has(input.unitId)||!id(input.unitId)) fail('supplier_return');
        const unit=await lookup('stock_units',input.unitId,session);
        if (!returnableStatuses.includes(unit.status)||unit.purchaseId!==row.id||unit.purchaseLineId!==line.id||!unit.replacementFor&&!line.devices.some(({unitId})=>unitId===unit.id)) fail('supplier_return_stock',409);
        unitIds.add(unit.id);
        eligible.push({lineId:line.id,productId:line.productId,productName:line.productName,quantity,unitId:unit.id,imei:unit.imei,previousStatus:unit.status,cost:minor(unit.costPrice)});
      } else {
        if (input.unitId) fail('supplier_return');
        const {available,depleted}=await availableQuantity(row,line,session);
        const previous=totals.get(line.id)??0;
        if (previous+quantity>available) fail('supplier_return_stock',409);
        totals.set(line.id,previous+quantity);
        const offset=depleted+previous;
        const part=(n)=>Number(BigInt(line.net)*BigInt(n)/BigInt(line.quantity));
        eligible.push({lineId:line.id,productId:line.productId,productName:line.productName,quantity,cost:part(offset+quantity)-part(offset)});
      }
    }
    return eligible;
  }
  async function withdraw(row,items,status,session,key,at) {
    const accepted=await eligible(row,items,session);
    const counts=new Map();
    const delta=(item)=>item.previousStatus&&item.previousStatus!=='In stock'?0:item.quantity;
    for (const item of accepted) counts.set(item.productId,(counts.get(item.productId)??0)+delta(item));
    for (const [productId,quantity] of counts) {
      const product=await lookup('products',productId,session);
      if (quantity>product.stock) fail('supplier_return_stock',409);
      await updateCheckoutRecords('products',[stockCount(product,-quantity)],'stock',session);
    }
    await updateCheckoutRecords('stock_units',accepted.flatMap((item)=>item.unitId?[{id:item.unitId,status}]:[]),'status',session);
    await appendRecords('stock_movements',accepted.map((item,index)=>({id:'sw-'+key+'-'+item.lineId+'-'+index,productId:item.productId,
      ...(item.unitId&&{unitId:item.unitId}),type:'Supplier return',quantityChange:-delta(item),note:row.reference,occurredAt:at,purchaseId:row.id})),session);
    return accepted;
  }
  async function restoreResolution(row,record,entry,session,key,at) {
    if (entry.inspected!==true || (entry.resolution==='Restore to stock'?record.status!=='Rejected':record.status!=='Dispatched')) fail('purchase_inspection');
    const serials=record.items.filter(({unitId})=>unitId);
    const replacements=entry.replacements??[];
    if (entry.resolution==='Replacement'&&(!Array.isArray(replacements)||replacements.length!==serials.length)) fail('purchase_imei');
    const received=[];
    if (entry.resolution==='Replacement') {
      for (const [index,item] of serials.entries()) {
        const {inspection:_inspection,imei2:_imei2,...old}=await lookup('stock_units',item.unitId,session);
        const device=devicesFrom([{...replacements[index],condition:old.condition}],1,{name:item.productName}, {_id:'owner',role:'admin'})[0];
        received.push({...old,id:'sr-'+key+'-'+index,imei:device.imei,...(device.imei2&&{imei2:device.imei2}),serialNumber:device.serialNumber,color:device.color,
          receivedAt:at,replacementFor:old.id,supplierReturnId:record.id,status:old.condition==='Used'?'Pending ownership':'In stock',
          ...(old.condition==='Used'&&{ownership:'Pending',inspectionStatus:'Pending'})});
      }
      await uniqueDevices(received,session);
      await appendRecords('stock_units',received,session);
    } else for(const item of serials) {
      const unit=await lookup('stock_units',item.unitId,session);
      if(unit.condition==='Used') {
        unit.inspectionStatus='Passed';
        unit.inspection={...unit.inspection,supplierReinspection:{at,reference:entry.reference,reason:entry.reason}};
        unit.status=usedStatus(unit);
      } else unit.status='In stock';
      item.restoredStatus=unit.status;
      await replace('stock_units',unit,session);
    }
    let deviceIndex=0;
    for (const [index,item] of record.items.entries()) {
      const newUnit=item.unitId&&entry.resolution==='Replacement'?received[deviceIndex++]:undefined;
      const status=newUnit?.status??item.restoredStatus;
      const quantity=status&&status!=='In stock'?0:item.quantity;
      const product=await lookup('products',item.productId,session);
      await updateCheckoutRecords('products',[stockCount(product,quantity)],'stock',session);
      await appendRecords('stock_movements',[{id:'sr-move-'+key+'-'+index,productId:item.productId,
        ...(item.unitId&&{unitId:newUnit?.id??item.unitId}),type:'Stock received',quantityChange:quantity,note:record.reference,occurredAt:at,purchaseId:row.id}],session);
    }
  }
}

// Check current and archived evidence without returning plaintext to the recovery operator.
export function verifySellerEvidence(record,unit,env) {
  const scope='shop:'+unit.id;
  return (record._id===scope || record._id.startsWith(scope+':')) &&
    reveal(record,env,scope).purchaseId===unit.purchaseId;
}
