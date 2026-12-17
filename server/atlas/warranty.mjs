import { createHash } from 'node:crypto';
import { AtlasError } from './connection.mjs';
import { colomboRepairDay,validRepairDay } from '../../shared/repair-dates.mjs';
import {
  claimStatuses,dashboardStatuses,WarrantyError,validPhoto,validateWarrantyCommand,warrantyLabels,
  warrantyLookup,warrantyMutation,warrantyRow,verificationId,
} from '../../shared/warranty-workflow.mjs';

export const claimCollection='warranty_claims';
export const verificationCollection='warranty_verifications';
export const warrantyIndexes=[
  [claimCollection,{'record.received':-1,_id:1},'warranty_received'],
  [claimCollection,{'record.status':1,'record.received':-1},'warranty_status'],
  [claimCollection,{'record.subject.saleId':1,'record.subject.line':1},'warranty_sale_line'],
  [claimCollection,{'record.subject.customerId':1,'record.received':-1},'warranty_customer'],
  [claimCollection,{'record.subject.categoryId':1,'record.received':-1},'warranty_category'],
  [claimCollection,{'record.pending.id':1},'warranty_pending'],
  [claimCollection,{'record.replacement.imei':1},'warranty_replacement_imei'],
  [claimCollection,{'record.replacement.serial':1},'warranty_replacement_serial'],
  [verificationCollection,{'record.state':1,'record.at':-1},'warranty_verification_queue'],
  ['checkout_requests',{saleId:1},'warranty_pos_sale_proof'],
  ['sales',{'record.customerPhone':1},'warranty_sale_phone'],
];
const empty=()=>({sales:[],claims:[],verifications:[],units:[],products:[],customers:[],verifiedSales:new Set()});
const invalid=()=>{throw new AtlasError(422,'warranty_invalid');};
const exact=(value)=>typeof value==='string'&&value.length>0&&value.length<=200;
const text=(value)=>typeof value==='string'&&value.length<=140&&!value.includes('\0');
const shape=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every((key)=>keys.includes(key));
const regex=(value,whole=false)=>({$regex:(whole?'^':'')+value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+(whole?'$':''),$options:'i'});
const bounded=(value)=>{
  if(Buffer.byteLength(JSON.stringify(value))>1024*1024)throw new AtlasError(422,'size');
  return {version:1,...value};
};
const projection=(fields)=>Object.fromEntries(fields.map((key)=>['record.'+key,1]));

export async function assertSupplierIdentifiersAvailable(db,previous,updated,session){
  const prior=new Map(previous.map((unit)=>[unit.id,unit]));
  for(const unit of updated){
    const original=prior.get(unit.id);
    const fields=[];
    if(unit.imei&&unit.imei!==original?.imei)fields.push({'record.replacement.imei':unit.imei});
    if(unit.imei2&&unit.imei2!==original?.imei2)fields.push({'record.replacement.imei':unit.imei2});
    if(unit.serialNumber&&unit.serialNumber.toLowerCase()!==original?.serialNumber?.toLowerCase()){
      fields.push({'record.replacement.serial':regex(unit.serialNumber,true)});
    }
    if(fields.length&&await db.collection(claimCollection).findOne({'record.replacement.source':'Supplier',$or:fields},{session,projection:{_id:1}})){
      throw new AtlasError(409,'warranty_identifier');
    }
  }
}

export function warrantyActions({db,transaction,readRoot,decode,encode,advanceRevision,appendRecords,updateCheckoutRecords,recordActivity}){
  function find(name,filter,session,fields){
    return db.collection(name).find(filter,{session,...(fields&&{projection:projection(fields)})});
  }
  async function records(name,filter,session,fields){
    return (await find(name,filter,session,fields).toArray()).map(({record})=>decode(record));
  }
  async function one(name,id,session){
    const row=await db.collection(name).findOne({_id:id},{session});
    return row&&decode(row.record);
  }
  async function originProof(sales,session){
    const ids=sales.flatMap((row)=>row.origin!=='gunam-pos'?[row.id]:[]);
    if(!ids.length)return new Set();
    const docs=await db.collection('checkout_requests').find({saleId:{$in:ids}},{session,projection:{_id:1,saleId:1}}).toArray();
    const previouslyVerified=await records(verificationCollection,{'record.saleId':{$in:ids},'record.state':'Approved'},session,['saleId']);
    return new Set([...docs.flatMap((row)=>/^(?:lease:)?[a-f\d-]{36}$/i.test(row._id)?[row.saleId]:[]),
      ...previouslyVerified.map(({saleId})=>saleId)]);

  }
  function safeClaim(claim,profile){
    if(profile.role==='admin')return claim;
    const stripCost = ({ cost, ...row }) => row;
    return {...claim,parts:claim.parts?.map(stripCost),...(claim.replacement&&{replacement:stripCost(claim.replacement)}),timeline:claim.timeline.filter((row)=>['create','inspect','dispatch','receive-back','repair','ready','collect','plan-replacement','request'].includes(row.action)),
      approvalHistory:claim.approvalHistory.map(({request,decision,at})=>({request,decision,at}))};
  }
  function filterList(input){
    if(!shape(input,['search','from','to','customer','category','status','validity','supplier','pending','page','size','revision'])||
       ![input.search,input.customer,input.category,input.supplier].every(text)||
       ![input.from,input.to].every((value)=>value===''||typeof value==='string'&&validRepairDay(value))||
       (input.from&&input.to&&input.from>input.to)||!['',...claimStatuses].includes(input.status)||
       !['',...warrantyLabels].includes(input.validity)||typeof input.pending!=='boolean'||
       !Number.isSafeInteger(input.page)||input.page<1||![10,25,50].includes(input.size)||
       (input.revision!==undefined&&!Number.isSafeInteger(input.revision)))invalid();
    return {
      ...((input.from||input.to)&&{'record.received':{...(input.from&&{$gte:input.from}),...(input.to&&{$lte:input.to})}}),
      ...(input.customer&&{'record.subject.customerId':input.customer}),
      ...(input.category&&{'record.subject.categoryId':input.category}),
      ...(input.validity&&{'record.subject.eligibility':input.validity}),
      ...(input.supplier&&{'record.dispatches.name':regex(input.supplier)}),
      ...(input.search.trim()&&{$or:['reference','subject.reference','subject.customer','subject.product','subject.imei','subject.serial','replacement.imei','replacement.serial']
        .map((key)=>({['record.'+key]:regex(input.search.trim())}))}),
    };
  }
  async function list(input,root,session,profile,writable){
    const filter=filterList(input);
    if(input.revision!==undefined&&root.revision!==input.revision)throw new AtlasError(409,'conflict');
    const collection=db.collection(claimCollection);
    const count=(extra)=>collection.countDocuments({...filter,...extra},{session});
    const conditions={
      'With supplier or service centre':{'record.status':{$in:['Sent to supplier','Sent to service centre']}},
      'Under repair':{'record.status':'Under warranty repair'},
      'Ready for collection':{'record.status':{$in:['Repaired and ready for collection','Replacement ready for collection']}},
      'Replaced products':{'record.replacement':{$exists:true}},
      'Pending Owner Approval':{'record.pending.id':{$exists:true}},
    };
    const counts={};
    for(const label of dashboardStatuses)counts[label]=await count(conditions[label]??{'record.status':label});
    const matching={...(input.status&&{'record.status':input.status}),...(input.pending&&conditions['Pending Owner Approval'])};
    const amount=await count(matching);
    const page=Math.min(input.page,Math.max(1,Math.ceil(amount/input.size)));
    const result=await find(claimCollection,{...filter,...matching},session,
      ['id','reference','status','custody','received','decision','provisional','subject','quantity','pending'])
      .sort({'record.received':-1,_id:1}).skip((page-1)*input.size).limit(input.size).toArray();
    const verificationQueue=profile.role==='admin'
      ? (await find(verificationCollection,{'record.state':'Pending'},session).sort({'record.at':-1,_id:1}).limit(25).toArray()).map(({record})=>decode(record))
      : [];
    return bounded({revision:root.revision,writable,page,count:amount,counts,records:result.map(({record})=>warrantyRow(decode(record))),verifications:verificationQueue});
  }
  async function lookup(input,session){
    if(!shape(input,['search'])||!text(input.search)||input.search.trim().length<2)invalid();
    const query=regex(input.search.trim());
    const clients=(await find('customers',{$or:[{'record.phone':query},{'record.name':query}]},session,['id','phone','name']).limit(25).toArray()).map(({record})=>record);
    const units=(await find('stock_units',{'record.serialNumber':query},session,['id']).limit(25).toArray()).map(({_id})=>_id);
    const replacements=(await find(claimCollection,{'record.status':'Completed',$or:[
      {'record.reference':query},{'record.replacement.imei':query},{'record.replacement.serial':query},{'record.replacement.product':query},
    ]},session,['subject']).limit(25).toArray()).map(({record})=>record.subject.saleId);
    const candidates=[...new Set(replacements)];
    const sales=(await find('sales',{$or:[
      ...['invoiceNumber','customerName','customerPhone','items.productName','items.imei','items.serialNumber'].map((key)=>({['record.'+key]:query})),
      ...(clients.length?[{'record.customerId':{$in:clients.map(({id})=>id)}}]:[]),...(units.length?[{'record.items.unitId':{$in:units}}]:[]),
      ...(candidates.length?[{_id:{$in:candidates}}]:[]),
    ]},session).sort({'record.soldAt':-1,_id:1}).limit(25).toArray()).map(({record})=>decode(record));
    const ids=sales.map(({id})=>id);
    const context={...empty(),sales,verifiedSales:await originProof(sales,session)};
    if(ids.length){
      context.claims=await records(claimCollection,{'record.subject.saleId':{$in:ids}},session,
        ['id','reference','status','custody','received','decision','provisional','subject','quantity','replacement','pending.id']);
      context.verifications=await records(verificationCollection,{'record.saleId':{$in:ids}},session);
      const unitIds=[...new Set(sales.flatMap((sale)=>sale.items?.map((line)=>line.unitId).filter(Boolean)??[]))];
      if(unitIds.length)context.units=await records('stock_units',{_id:{$in:unitIds}},session,['id','serialNumber']);
      const clients=[...new Set(sales.map(({customerId})=>customerId).filter(Boolean))];
      if(clients.length)context.customers=await records('customers',{_id:{$in:clients}},session,['id','phone']);
    }
    return bounded({records:warrantyLookup(context,input.search,colomboRepairDay())});
  }
  async function commandContext(command,claim,verification,session){
    const {data}=command;
    const context=empty();
    const saleId=claim?.subject?.saleId??verification?.saleId??data.saleId;
    if(exact(saleId)){
      const sale=await one('sales',saleId,session);
      if(sale){
        context.sales=[sale];
        context.verifiedSales=await originProof(context.sales,session);
        context.claims=await records(claimCollection,{'record.subject.saleId':sale.id},session);
        context.verifications=await records(verificationCollection,{'record.saleId':sale.id},session);
        const customer=sale.customerId&&await one('customers',sale.customerId,session);
        if(customer)context.customers=[customer];
        const line=sale.items?.[claim?.subject?.line??verification?.line??data.line];
        if(line?.unitId){
          const unit=await one('stock_units',line.unitId,session);
          if(unit)context.units.push(unit);
        }
      }
    }
    const stock=command.action==='approval'?claim?.pending?.data:command.action==='request'?data.details:null;
    const ids=[...new Set([stock?.productId,...context.sales.flatMap((row)=>row.items?.map(({productId})=>productId)??[])].filter(exact))];
    if(ids.length)context.products=await records('products',{_id:{$in:ids}},session);
    if(stock?.unitId){
      const unit=await one('stock_units',stock.unitId,session);
      if(unit&&!context.units.some(({id})=>id===unit.id))context.units.push(unit);
    }
    if(stock?.source==='Supplier'){
      const fields=[...(stock.imei?[['imei',stock.imei]]:[]),...(stock.serial?[['serialNumber',stock.serial]]:[])];
      if(fields.length){
        const duplicates=await records('stock_units',{$or:fields.flatMap(([key,value])=>[{['record.'+key]:regex(value,true)},...(key==='imei'?[{'record.imei2':regex(value,true)}]:[])])},session,['id','imei','serialNumber']);
        context.units.push(...duplicates);
        const claims=await records(claimCollection,{$or:fields.map(([key,value])=>({['record.replacement.'+(key==='imei'?'imei':'serial')]:regex(value,true)}))},session,['id','replacement']);
        context.claims.push(...claims.filter((row)=>!context.claims.some(({id})=>id===row.id)));
      }
    }
    return context;
  }
  return async (action,input,profile,writable)=>{
    try{return await transaction(async(session)=>{
      const root=await readRoot(session);
      if(action==='list')return list(input,root,session,profile,writable);
      if(action==='lookup')return lookup(input,session);
      if(action==='detail'||action==='receipt'){
        if(!shape(input,['id'])||!exact(input.id))invalid();
        const claim=await one(claimCollection,input.id,session);
        if(!claim)throw new AtlasError(404,'warranty_missing');
        return bounded({claim:safeClaim(claim,profile),revision:root.revision,writable});
      }
      if(action==='verification'){
        if(!shape(input,['id'])||!exact(input.id))invalid();
        const record=await one(verificationCollection,input.id,session);
        if(!record)throw new AtlasError(404,'warranty_missing');
        return bounded({verification:profile.role==='admin'?record:{...record,prior:[],decision:undefined},revision:root.revision,writable});
      }
      if(action!=='write')throw new AtlasError(400,'action');
      if(!writable)throw new AtlasError(403,'warranty_posting_disabled');
      validateWarrantyCommand(input);
      if(input.data.photograph!==undefined){
        const bytes=typeof input.data.photograph==='string'?Buffer.from(input.data.photograph.slice(23),'base64'):null;
        if(!validPhoto(input.data.photograph)||!bytes||bytes.length>130000||bytes.length<20||
          bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP'||bytes.readUInt32LE(4)!==bytes.length-8)invalid();
      }
      const canonical=(value)=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'
        ?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>[key,canonical(value)])):value;
      const fingerprint=createHash('sha256').update(JSON.stringify(canonical([input.action,input.id,input.data]))).digest('hex');
      const requestId='warranty:'+input.key;
      const previous=await db.collection('checkout_requests').findOne({_id:requestId},{session});
      if(previous){
        if(previous.actor!==profile._id||previous.fingerprint!==fingerprint)throw new AtlasError(409,'idempotency');
        const claim=previous.claimId&&await one(claimCollection,previous.claimId,session);
        const verification=previous.verificationId&&await one(verificationCollection,previous.verificationId,session);
        return bounded({...(claim&&{claim:safeClaim(claim,profile)}),...(verification&&{verification}),revision:root.revision});
      }
      if(input.revision!==root.revision)throw new AtlasError(409,'conflict');
      const verificationType=input.action.startsWith('verify-');
      const existing=!verificationType&&input.id&&await one(claimCollection,input.id,session);
      const verification=verificationType&&input.id&&await one(verificationCollection,input.id,session);
      const context=await commandContext(input,existing,verification,session);
      const now=new Date();
      const actor={id:profile._id,name:profile.fullName??profile._id,role:profile.role};
      const result=warrantyMutation(context,input,actor,now);
      await advanceRevision(root.revision,session);
      if(result.product)await updateCheckoutRecords('products',[result.product],'stock',session);
      if(result.unit)await updateCheckoutRecords('stock_units',[result.unit],'status',session);
      if(result.movement)await appendRecords('stock_movements',[result.movement],session);
      if(result.claim){
        if(existing)await db.collection(claimCollection).updateOne({_id:existing.id},{$set:{record:encode(result.claim)}},{session});
        else await appendRecords(claimCollection,[result.claim],session);
      }
      if(result.verification){
        const original=context.verifications.some(({id})=>id===result.verification.id);
        if(original)await db.collection(verificationCollection).updateOne({_id:result.verification.id},{$set:{record:encode(result.verification)}},{session});
        else await appendRecords(verificationCollection,[result.verification],session);
      }
      const target=result.claim?.id??result.verification?.id;
      await recordActivity(db,profile._id,'warranty_'+input.action,target,session);
      await db.collection('checkout_requests').insertOne({_id:requestId,actor:profile._id,fingerprint,createdAt:now,
        ...(result.claim&&{claimId:result.claim.id}),...(result.verification&&{verificationId:result.verification.id})},{session});
      return bounded({...(result.claim&&{claim:safeClaim(result.claim,profile)}),...(result.verification&&{verification:result.verification}),revision:root.revision+1});
    }, action==='write' && writable ? profile : undefined);}catch(error){
      if(error instanceof WarrantyError)throw new AtlasError(error.status,error.code);
      throw error;
    }
  };
}
