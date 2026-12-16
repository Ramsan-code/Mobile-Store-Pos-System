import { colomboRepairDay,validRepairDay } from './repair-dates.mjs';
import { validWarrantyPolicy,warrantyEligibility,warrantyExpiry } from './warranty-policy.mjs';
import { availableQuantity,serializedProduct } from './stock-consumption.mjs';

export const claimStatuses=['Received','Under inspection','Sent to supplier','Sent to service centre','Under warranty repair','Awaiting replacement',
  'Repaired and ready for collection','Replacement ready for collection','Rejected','Returned to customer','Completed','Cancelled'];
export const closedStatuses=['Completed','Cancelled','Returned to customer'];
export const warrantyLabels=['Warranty valid','Warranty expired','No warranty','Warranty information unavailable'];
const scopeActions=['part','replace'];
const text=(value,n=1200)=>typeof value==='string'&&value.length<=n&&!value.includes('\0');
const required=(value,n)=>text(value,n)&&!!value.trim();
const day=(value)=>typeof value==='string'&&/^20\d{2}-/.test(value)&&validRepairDay(value);
const id=(value)=>required(value,150)&&!/[\u0000-\u001f]/.test(value);
const uuid=/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/;
const shape=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every((key)=>keys.includes(key));
const subjectFields=['saleId','line','replacementId'];
const inspectionKeys=['complaint','condition','damage','accessories','inspection','assignee','expected','notes'];
const stockKeys=['productId','unitId','quantity'];
const replacementKeys=[...stockKeys,'source','product','imei','serial','supplierRef','policy','duration','unit','start','disposition'];
const policyNames=['Continue Original Warranty','Restart Warranty','Custom Supplier Warranty'];
const evidenceTypes=['Original invoice','Warranty card','Supplier confirmation','Manufacturer documentation','Other verified documentation'];
export { policyNames,evidenceTypes };

export class WarrantyError extends Error {
  constructor(code,status=422){super(code);this.code=code;this.status=status;}
}
const fail=(code='warranty_invalid',status)=>{throw new WarrantyError(code,status);};
const requireOwner=(actor)=>{if(actor.role!=='admin')fail('forbidden',403);};
const available=(state)=>!closedStatuses.includes(state.status);
export const verificationId=(saleId,line)=>JSON.stringify([saleId,line]);
export const subjectKey=(value)=>value.replacementId??verificationId(value.saleId,value.line);
export const isVerifiedSale=(sale,verified)=>!!sale&&(sale.origin==='gunam-pos'||verified?.has(sale.id));

function validPhoto(value) {
  if(value===undefined)return true;
  if(!text(value,180000))return false;
  return /^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+={0,2}$/.test(value);
}
export { validPhoto };

export function warrantyTarget(context,saleId,line,replacementId,today){
  const sale=context.sales.find((row)=>row.id===saleId);
  if(!isVerifiedSale(sale,context.verifiedSales)) fail('warranty_invoice',404);
  const row=sale.items?.[line];
  if(!row)fail('warranty_line');
  const unit=row.unitId&&context.units.find(({id})=>id===row.unitId);
  const customer=sale.customerId&&context.customers?.find(({id})=>id===sale.customerId);
  const product=context.products.find(({id})=>id===row.productId);
  const verification=context.verifications.find((item)=>item.id===verificationId(saleId,line)&&item.state==='Approved');
  let warranty=row.warranty??verification?.proposal;
  let result={saleId,line,reference:sale.invoiceNumber,soldAt:sale.soldAt,brand:sale.invoiceBrand,customerId:sale.customerId,
    customer:sale.customerName,phone:sale.customerPhone??customer?.phone??sale.lease?.customerPhone??'',productId:row.productId,
    product:row.productName,categoryId:row.categoryId??product?.category??'',category:row.categoryName??row.categoryId??product?.category??'',
    subcategory:row.subcategoryName??'',imei:row.imei??'',serial:row.serialNumber??unit?.serialNumber??'',quantity:row.quantity,verified:true};
  if(replacementId){
    const prior=context.claims.find((claim)=>claim.id===replacementId);
    if(!prior||prior.subject.saleId!==saleId||prior.subject.line!==line||prior.status!=='Completed'||!prior.replacement?.warranty)fail('warranty_line');
    const replacement=prior.replacement;
    warranty=replacement.warranty;
    result={...result,replacementId,productId:replacement.productId,product:replacement.product,imei:replacement.imei,
      serial:replacement.serial,quantity:replacement.quantity};
  }
  return {...result,warranty,eligibility:warrantyEligibility({warranty},today)};
}

function inspectFields(value,today){
  if(!shape(value,inspectionKeys)||!required(value.complaint)||!required(value.condition)||
     inspectionKeys.some((key)=>!text(value[key])) || (value.expected&&(!day(value.expected)||value.expected<today)))fail();
  return Object.fromEntries(inspectionKeys.map((key)=>[key,value[key].trim()]));
}

function availableClaimQuantity(context,subject){
  return subject.quantity-context.claims.filter((claim)=>subjectKey(claim.subject)===subjectKey(subject) &&
    (available(claim)||!!claim.replacement)).reduce((sum,claim)=>sum+claim.quantity,0);
}

function eligibleClaim(claim,context,today){
  const current=warrantyTarget(context,claim.subject.saleId,claim.subject.line,claim.subject.replacementId,claim.received);
  if(current.eligibility!=='Warranty valid'||claim.provisional)fail('warranty_verification');
  return current;
}

function warrantyForReplacement(original,entry,dayOfHandover){
  if(!original?.available)fail('warranty_verification');
  if(entry.policy==='Continue Original Warranty')return {...original};
  const policy={available:true,duration:entry.duration,unit:entry.unit,provider:entry.policy==='Custom Supplier Warranty'?'Supplier':
    (original.provider==='Manufacturer'?'Manufacturer':'Supplier'),terms:original.terms,exclusions:original.exclusions};
  if(!required(entry.supplierRef,150)||!validWarrantyPolicy(policy))fail('warranty_supplier_evidence');
  const starts=entry.policy==='Restart Warranty'?dayOfHandover:entry.start;
  if(!day(starts)||starts>dayOfHandover)fail('warranty_supplier_evidence');
  const expires=warrantyExpiry(starts,policy.duration,policy.unit);
  if(expires<original.expires||expires<dayOfHandover)fail('warranty_shorter');
  return {...policy,starts,expires};
}

function addEvent(claim,actor,at,action,note='',from=claim.status){
  return {...claim,timeline:[...claim.timeline,{action,from,to:claim.status,actor:actor.id,actorName:actor.name,at,...(note&&{note})}]};
}

function readUnit(context,product,unitId){
  return context.units.find((row)=>row.id===unitId&&row.productId===product.id&&row.status==='In stock'&&
    (/^\d{14,16}$/.test(row.imei)||!!row.serialNumber?.trim()));
}
function stockChange(context,claim,key,request,actor,at,today){
  const entry=request.data;
  const replacement=request.action==='replace';
  const product=context.products.find(({id})=>id===entry.productId);
  if(replacement&&entry.source==='Supplier'){
    if(!entry.supplierRef||!required(entry.product,250))fail('warranty_supplier_evidence');
    if((claim.subject.imei||claim.subject.serial)&&(!entry.imei&&!entry.serial))fail('warranty_identifier');
    validateExternalIdentifiers(context,claim,entry);
    warrantyForReplacement(claim.subject.warranty,entry,today);
    return {replacement:{...entry,cost:0,issuedAt:at,actor:actor.id,decisionAt:at,reason:request.reason}};
  }
  if(!availableQuantity(product,entry.quantity))fail('warranty_stock');
  const serialized=serializedProduct(product);
  if(!replacement&&serialized)fail('warranty_stock');
  const unit=serialized?readUnit(context,product,entry.unitId):undefined;
  if(serialized&&(!unit||entry.quantity!==1||(request.imei!==(unit.imei??'')||request.serial!==(unit.serialNumber??'')))||
     !serialized&&entry.unitId||replacement&&(claim.subject.imei||claim.subject.serial)&&!serialized)fail('warranty_stock');
  if(replacement&&unit&&((unit.imei&&unit.imei===claim.subject.imei)||
      (unit.serialNumber&&unit.serialNumber.toLowerCase()===claim.subject.serial.toLowerCase())))fail('warranty_identifier');
  const cost=unit?.costPrice??product.costPrice;
  if(!Number.isFinite(cost)||cost<0)fail('warranty_stock');
  const movement={id:'wm-'+key,productId:product.id,warrantyClaimId:claim.id,
    type:replacement?'Warranty replacement':'Warranty part consumed',quantityChange:-entry.quantity,occurredAt:at,note:claim.reference,
    ...(unit&&{unitId:unit.id})};
  const change={product:{...product,stock:product.stock-entry.quantity},movement,
    ...(unit&&{unit:{...unit,status:'Warranty issued'}})};
  if(!replacement)return {...change,part:{productId:product.id,name:product.name,quantity:entry.quantity,cost,movementId:movement.id}};
  warrantyForReplacement(claim.subject.warranty,entry,today);
  return {...change,replacement:{...entry,product:product.name,imei:unit?.imei??'',serial:unit?.serialNumber??'',cost,
    issuedAt:at,actor:actor.id,decisionAt:at,reason:request.reason}};
}

function validateExternalIdentifiers(context,claim,entry){
  if(entry.imei&&!/^\d{14,16}$/.test(entry.imei))fail('warranty_identifier');
  if((entry.imei&&claim.subject.imei===entry.imei)||(entry.serial&&claim.subject.serial.toLowerCase()===entry.serial.toLowerCase()))fail('warranty_identifier');
  const matches=(row)=>row&&((entry.imei&&row.imei===entry.imei)||(entry.serial&&row.serial?.toLowerCase()===entry.serial.toLowerCase()));
  if(context.units.some((row)=>matches({...row,serial:row.serialNumber}))||
     context.claims.some((row)=>matches(row.replacement)))fail('warranty_identifier');
}

function replacementDisposition(claim,entry){
  const supplier=claim.custody==='Supplier'||claim.custody==='Service centre';
  if((entry.disposition==='Retained by supplier')!==supplier)fail('warranty_custody');
}

function historical(context,command,actor,at,today){
  const {action,data,id:recordId}=command;
  if(action==='verify-request'||action==='verify-correct'){
    if(action==='verify-correct') requireOwner(actor);
    if(!shape(data,['saleId','line','duration','unit','provider','starts','terms','exclusions','evidence','evidenceRef','reason']) ||
       !id(data.saleId)||!Number.isSafeInteger(data.line)||!evidenceTypes.includes(data.evidence)||!required(data.evidenceRef,200)||
       !required(data.reason)||!day(data.starts)||data.starts>today)fail('warranty_evidence');
    const target=warrantyTarget(context,data.saleId,data.line,undefined,today);
    const original=context.sales.find((sale)=>sale.id===data.saleId).items[data.line];
    if(original.warranty!==undefined)fail('warranty_verification');
    const policy={available:true,duration:data.duration,unit:data.unit,provider:data.provider,terms:data.terms,exclusions:data.exclusions};
    if(!validWarrantyPolicy(policy))fail('warranty_evidence');
    const key=verificationId(data.saleId,data.line);
    const before=context.verifications.find((row)=>row.id===key);
    if(action==='verify-correct' ? before?.state!=='Approved' : before&&before.state!=='Rejected')fail('warranty_duplicate',409);
    const previous=before?{state:before.state,proposal:before.proposal,evidence:before.evidence,evidenceRef:before.evidenceRef,
      reason:before.reason,actor:before.actor,at:before.at,decision:before.decision}:null;
    return {verification:{id:key,saleId:data.saleId,invoice:target.reference,line:data.line,product:target.product,imei:target.imei,serial:target.serial,
      state:action==='verify-correct'?'Approved':'Pending',
      ...(action==='verify-correct'&&{decision:{actor:actor.id,name:actor.name,at,reason:data.reason.trim()}}),proposal:{...policy,starts:data.starts,expires:warrantyExpiry(data.starts,data.duration,data.unit)},
      evidence:data.evidence,evidenceRef:data.evidenceRef.trim(),reason:data.reason.trim(),actor:actor.id,at,
      prior:before?[...before.prior,previous]:[]}};
  }
  requireOwner(actor);
  if(!shape(data,['decision','reason'])||!['Approved','Rejected'].includes(data.decision)||!required(data.reason))fail('warranty_evidence');
  const record=context.verifications.find((row)=>row.id===recordId);
  if(!record||record.state!=='Pending')fail('warranty_duplicate',409);
  return {verification:{...record,state:data.decision,decision:{actor:actor.id,name:actor.name,at,reason:data.reason.trim()}}};
}

export function validateWarrantyCommand(command){
  if(!shape(command,['key','revision','action','id','data'])||typeof command.key!=='string'||!uuid.test(command.key)||
     !Number.isSafeInteger(command.revision)||command.revision<0||!required(command.action,50)||
     (command.id!==undefined&&!id(command.id))||!shape(command.data,Object.keys(command.data??{})))fail();
}

function verifyReplacementRequest(data,claim,context,actor,today){
  const entry=data.details;
  if(!shape(entry,replacementKeys)||!id(entry.productId)||!Number.isSafeInteger(entry.quantity)||entry.quantity!==claim.quantity||
     !['Shop','Supplier'].includes(entry.source)||!policyNames.includes(entry.policy)||!text(entry.unitId,150)||
     !text(entry.product,250)||!text(entry.imei,20)||!text(entry.serial,150)||!text(entry.supplierRef,150)||
     !Number.isSafeInteger(entry.duration)||!['Days','Months','Years'].includes(entry.unit)||!text(entry.start,10)||
     !['Retained by supplier','Retained by shop in quarantine','Returned to customer'].includes(entry.disposition))fail();
  if(entry.source==='Supplier'&&entry.unitId)fail('warranty_identifier');
  replacementDisposition(claim,entry);
  warrantyForReplacement(claim.subject.warranty,entry,today);
  if(entry.source==='Supplier')validateExternalIdentifiers(context,claim,entry);
  const product=context.products.find(({id})=>id===entry.productId);
  const unit=product&&entry.unitId&&readUnit(context,product,entry.unitId);
  if(entry.source==='Shop'&&(!availableQuantity(product,entry.quantity)||serializedProduct(product)&&(!unit||entry.quantity!==1)||
    !serializedProduct(product)&&!!entry.unitId))fail('warranty_stock');
  return {...entry,product:entry.source==='Shop'?product.name:entry.product.trim(),
    imei:entry.source==='Shop'?unit?.imei??'':entry.imei.trim(),serial:entry.source==='Shop'?unit?.serialNumber??'':entry.serial.trim()};
}

export function warrantyMutation(context,command,actor,now){
  validateWarrantyCommand(command);
  if(!['admin','manager'].includes(actor.role))fail('forbidden',403);
  const {action,data,id:claimId,key}=command;
  const at=now.toISOString(),today=colomboRepairDay(now);
  if(action==='verify-request'||action==='verify-decide'||action==='verify-correct')return historical(context,command,actor,at,today);
  if(action==='create'){
    if(!shape(data,[...subjectFields,'quantity','identifier','customer','contact','received','intake','photograph','provisional'])||
       !id(data.saleId)||!Number.isSafeInteger(data.line)||!Number.isSafeInteger(data.quantity)||data.quantity<1||
       !required(data.contact,50)||!text(data.customer,150)||!text(data.identifier,150)||!day(data.received)||
       data.received>today||typeof data.provisional!=='boolean'||!validPhoto(data.photograph))fail();
    const subject=warrantyTarget(context,data.saleId,data.line,data.replacementId,data.received);
    if(data.received<colomboRepairDay(new Date(subject.soldAt)))fail('warranty_line');
    if((subject.imei||subject.serial)&&(!data.identifier||![subject.imei,subject.serial].includes(data.identifier)))fail('warranty_identifier');
    if(!subject.imei&&!subject.serial&&data.identifier)fail('warranty_identifier');
    if(data.provisional?subject.eligibility!=='Warranty information unavailable':subject.eligibility!=='Warranty valid')fail('warranty_eligibility');
    if(data.provisional&&!context.verifications.some((record)=>record.id===verificationId(data.saleId,data.line)&&record.state==='Pending'))fail('warranty_verification');
    if(data.quantity>availableClaimQuantity(context,subject))fail('warranty_duplicate',409);
    const intake=inspectFields(data.intake,data.received);
    const claim={
      id:'wc-'+key,reference:'WC-'+today.replaceAll('-','')+'-'+key.replaceAll('-','').slice(0,16).toUpperCase(),
      status:'Received',custody:'Shop',received:data.received,createdAt:at,createdBy:actor.name,
      provisional:data.provisional,initialProvisional:data.provisional,subject:{...subject,customer:!subject.customerId&&data.customer.trim()?data.customer.trim():subject.customer},
      quantity:data.quantity,contact:data.contact.trim(),intake,inspection:intake,
      ...(data.photograph&&{photograph:data.photograph}),decision:'Pending',timeline:[],dispatches:[],work:[],parts:[],approvalHistory:[],
    };
    return {claim:addEvent(claim,actor,at,action,'')};
  }
  const current=context.claims.find(({id})=>id===claimId);
  if(!current)fail('warranty_missing',404);
  if(!available(current))fail('warranty_transition',409);
  const claim=structuredClone(current);
  const previous=claim.status;
  if(claim.pending&&action!=='approval')fail('warranty_pending',409);
  let effect={},note='',changes;
  const status=(...allowed)=>{if(!allowed.includes(claim.status))fail('warranty_transition',409);};
  const shop=()=>{if(claim.custody!=='Shop')fail('warranty_custody');};
  const approved=()=>{if(claim.decision!=='Approved')fail('warranty_verification');eligibleClaim(claim,context,today);};
  if(action==='edit'){
    if(!shape(data,['intake','reason'])||!required(data.reason))fail();
    status('Received','Under inspection','Under warranty repair','Awaiting replacement');shop();
    const before=claim.inspection;
    claim.inspection=inspectFields(data.intake,claim.received);
    changes={before,after:claim.inspection};
    note=data.reason.trim();
  }else if(action==='inspect'){
    status('Received','Under inspection');shop();
    if(!shape(data,['inspection','damage','condition'])||!required(data.inspection)||!required(data.condition)||!text(data.damage))fail();
    Object.assign(claim.inspection,{inspection:data.inspection.trim(),condition:data.condition.trim(),damage:data.damage.trim()});
    note=claim.inspection.inspection;
    claim.status='Under inspection';
  }else if(action==='coverage'){
    requireOwner(actor);status('Under inspection');shop();
    if(!shape(data,['decision','reason'])||!['Approved','Rejected'].includes(data.decision)||!required(data.reason)||
       claim.decision!=='Pending'||!claim.inspection.inspection)fail('warranty_transition');
    if(data.decision==='Approved'){
      const target=warrantyTarget(context,claim.subject.saleId,claim.subject.line,claim.subject.replacementId,claim.received);
      if(target.eligibility!=='Warranty valid')fail('warranty_verification');
      claim.subject={...claim.subject,warranty:target.warranty,eligibility:target.eligibility};
      claim.provisional=false;
    }else claim.status='Rejected';
    claim.decision=data.decision;note=data.reason.trim();
  }else if(action==='dispatch'){
    status('Under inspection','Under warranty repair','Awaiting replacement');shop();
    const fields=['kind','name','phone','address','date','reference','courier','expected','supplierRef'];
    if(!shape(data,fields)||!['Supplier','Service centre'].includes(data.kind)||!required(data.name,150)||
       fields.some((field)=>!text(data[field],250))||!day(data.date)||data.date<claim.received||data.date>today||
       (data.expected&&(!day(data.expected)||data.expected<data.date)))fail();
    claim.dispatches.push({...data,resume:previous,at,actor:actor.id});
    claim.custody=data.kind;
    claim.status=data.kind==='Supplier'?'Sent to supplier':'Sent to service centre';
  }else if(action==='receive-back'){
    status('Sent to supplier','Sent to service centre');
    const dispatch=claim.dispatches.at(-1);
    if(!dispatch||dispatch.returned||!shape(data,['date','diagnosis','response','resolution','reference','retained'])||
       !day(data.date)||data.date<dispatch.date||data.date>today||!required(data.response)||!text(data.diagnosis)||
       !text(data.resolution)||!text(data.reference,150)||typeof data.retained!=='boolean')fail();
    if(data.retained&&dispatch.resume!=='Awaiting replacement')fail('warranty_custody');
    dispatch.returned={...data,actor:actor.id,at};
    claim.custody=data.retained?dispatch.kind:'Shop';
    claim.status=dispatch.resume;
    note=data.response;
  }else if(action==='repair'){
    status('Under inspection','Under warranty repair');shop();approved();
    if(!shape(data,['source','note'])||!['Shop','Supplier'].includes(data.source)||!required(data.note))fail();
    claim.work.push({note:data.note.trim(),source:data.source,actor:actor.id,at});
    claim.status='Under warranty repair';note=data.note.trim();
  }else if(action==='ready'){
    status('Under warranty repair');shop();approved();
    if(!shape(data,[])||!claim.work.length)fail('warranty_transition');
    claim.status='Repaired and ready for collection';
  }else if(action==='plan-replacement'){
    status('Under inspection','Under warranty repair');shop();approved();
    if(!shape(data,['reason'])||!required(data.reason))fail();
    claim.status='Awaiting replacement';note=data.reason.trim();
  }else if(action==='request'){
    if(!shape(data,['kind','reason','details'])||!scopeActions.includes(data.kind)||!required(data.reason))fail();
    approved();
    let name,details;
    if(data.kind==='part'){
      status('Under warranty repair');shop();
      if(!shape(data.details,stockKeys)||!id(data.details.productId)||data.details.unitId!=='')fail();
      const product=context.products.find(({id})=>id===data.details.productId);
      if(!availableQuantity(product,data.details.quantity)||serializedProduct(product))fail('warranty_stock');
      details=data.details;name=product.name;
    }else{
      status('Awaiting replacement');
      if(claim.replacement)fail('warranty_duplicate',409);
      details=verifyReplacementRequest(data,claim,context,actor,today);name=details.product;
    }
    claim.pending={id:key,action:data.kind,reason:data.reason.trim(),requestedBy:actor.id,requester:actor.name,requestedAt:at,
      product:name,quantity:details.quantity,imei:details.imei??'',serial:details.serial??'',support:[
        claim.inspection.inspection,claim.dispatches.at(-1)?.returned?.response,
      ].filter(Boolean).join(' · '),data:details};
    note=claim.pending.reason;
  }else if(action==='approval'){
    requireOwner(actor);
    if(!claim.pending||!shape(data,['requestId','decision','reason','confirmed'])||data.requestId!==claim.pending.id||
       !['Approved','Rejected'].includes(data.decision)||!required(data.reason)||data.confirmed!==true)fail('warranty_pending',409);
    const request=claim.pending;
    if(data.decision==='Approved'){
      approved();
      if(request.action==='replace'){status('Awaiting replacement');replacementDisposition(claim,request.data);}
      else{status('Under warranty repair');shop();}
      effect=stockChange(context,claim,key,request,actor,at,today);
      if(effect.replacement){claim.replacement=effect.replacement;claim.status='Replacement ready for collection';}
      if(effect.part)claim.parts.push(effect.part);
    }
    claim.approvalHistory.push({request,decision:data.decision,actor:actor.id,name:actor.name,at,reason:data.reason.trim()});
    delete claim.pending;
    note=data.decision+' · '+data.reason.trim();
  }else if(action==='collect'||action==='cancel'){
    if(action==='cancel'){requireOwner(actor);status('Received','Under inspection');shop();}
    else status('Repaired and ready for collection','Replacement ready for collection','Rejected');
    if(!shape(data,['recipient','acknowledgment','reason','confirmed'])||!required(data.recipient,150)||
       !required(data.acknowledgment,500)||!text(data.reason)||data.confirmed!==true||(action==='cancel'&&!required(data.reason)))fail('warranty_collection');
    if(claim.replacement){
      claim.replacement.warranty=warrantyForReplacement(claim.subject.warranty,claim.replacement,today);
      if(claim.replacement.disposition==='Returned to customer')claim.custody='Customer';
    } else {
      shop();claim.custody='Customer';
    }
    claim.collection={recipient:data.recipient.trim(),acknowledgment:data.acknowledgment.trim(),actor:actor.id,staff:actor.name,at,
      delivered:claim.replacement?.product??claim.subject.product,imei:claim.replacement?.imei??claim.subject.imei,
      serial:claim.replacement?.serial??claim.subject.serial};
    claim.status=action==='cancel'?'Cancelled':previous==='Rejected'?'Returned to customer':'Completed';
    note=data.reason.trim();
  }else fail('action',400);
  // Keep stock effects separate from the claim so repository writes can be atomic.
  const {replacement,part,...stock}=effect;
  const audited=addEvent(claim,actor,at,action,note,previous);
  if(changes)audited.timeline.at(-1).changes=changes;
  return {...stock,claim:audited};
}

export function warrantyRow(claim){
  return {id:claim.id,reference:claim.reference,status:claim.status,custody:claim.custody,received:claim.received,decision:claim.decision,
    provisional:claim.provisional,customer:claim.subject.customer,product:claim.subject.product,invoice:claim.subject.reference,
    quantity:claim.quantity,pending:!!claim.pending};
}

const groups={
  'With supplier or service centre':['Sent to supplier','Sent to service centre'],
  'Under repair':['Under warranty repair'],
  'Ready for collection':['Repaired and ready for collection','Replacement ready for collection'],
};
export const dashboardStatuses=['Received','Under inspection','With supplier or service centre','Under repair','Ready for collection',
  'Replaced products','Completed','Rejected','Pending Owner Approval'];

export function matchesWarranty(claim,filters){
  const value=filters.search.trim().toLowerCase();
  return (!filters.from||claim.received>=filters.from)&&(!filters.to||claim.received<=filters.to)&&
    (!filters.customer||claim.subject.customerId===filters.customer)&&(!filters.category||claim.subject.categoryId===filters.category)&&
    (!filters.validity||claim.subject.eligibility===filters.validity)&&
    (!filters.supplier||claim.dispatches.some((row)=>row.name.toLowerCase().includes(filters.supplier.toLowerCase())))&&
    (!value||[claim.reference,claim.subject.reference,claim.subject.customer,claim.subject.product,claim.subject.imei,claim.subject.serial,
      claim.replacement?.imei,claim.replacement?.serial].some((field)=>field?.toLowerCase().includes(value)));
}

export function warrantyPage(context,filters,revision,writable){
  const all=context.claims.filter((claim)=>matchesWarranty(claim,filters));
  const counts=Object.fromEntries(dashboardStatuses.map((status)=>[status,all.filter((claim)=>
    status==='Pending Owner Approval'?!!claim.pending:status==='Replaced products'?!!claim.replacement:(groups[status]??[status]).includes(claim.status),
  ).length]));
  const list=all.filter((claim)=>(!filters.status||claim.status===filters.status)&&(!filters.pending||claim.pending))
    .sort((a,b)=>b.received.localeCompare(a.received)||a.id.localeCompare(b.id));
  const page=Math.min(filters.page,Math.max(1,Math.ceil(list.length/filters.size)));
  return {revision,writable,counts,page,count:list.length,records:list.slice((page-1)*filters.size,page*filters.size).map(warrantyRow),
    verifications:context.verifications.filter((row)=>row.state==='Pending').slice(0,25)};
}

export function warrantyLookup(context,search,today){
  const query=search.trim().toLowerCase(),targets=[];
  for(const sale of context.sales){
    if(!isVerifiedSale(sale,context.verifiedSales))continue;
    for(const [line] of (sale.items??[]).entries()){
      const base=warrantyTarget(context,sale.id,line,undefined,today);
      const replaces=context.claims.filter((claim)=>claim.subject.saleId===sale.id&&claim.subject.line===line&&claim.status==='Completed'&&claim.replacement?.warranty);
      for(const target of [base,...replaces.map((claim)=>warrantyTarget(context,sale.id,line,claim.id,today))]){
        const previous=context.claims.filter((item)=>subjectKey(item.subject)===subjectKey(target));
        const priorVerification=context.verifications.find((item)=>item.id===verificationId(target.saleId,target.line));
        if([target.reference,target.customer,target.phone,target.product,target.imei,target.serial,
          ...replaces.map(({reference})=>reference)].some((value)=>value?.toLowerCase().includes(query))){
          targets.push({...target,available:Math.max(0,availableClaimQuantity(context,target)),previous:previous.map(warrantyRow).slice(-5),
            ...(priorVerification&&{verification:priorVerification.state})});
        }
        if(targets.length===25)return targets;
      }
    }
  }
  return targets;
}

export function validWarrantyRecords(claims,verifications,sales){
  if(!Array.isArray(claims)||!Array.isArray(verifications)||!Array.isArray(sales)||sales.some((sale)=>!sale||!id(sale.id)))return false;
  const purchased=new Map(sales.map((sale)=>[sale.id,sale]));
  const seen=new Set();
  for(const row of claims){
    if(!row||!id(row.id)||seen.has(row.id)||!required(row.reference,100)||!claimStatuses.includes(row.status)||
       !['Shop','Supplier','Service centre','Customer'].includes(row.custody)||!day(row.received)||!row.subject||
       !purchased.get(row.subject.saleId)?.items?.[row.subject.line]||!Number.isSafeInteger(row.quantity)||row.quantity<1||
       !validPhoto(row.photograph)||!Array.isArray(row.timeline)||!Array.isArray(row.approvalHistory)||
       !Array.isArray(row.dispatches)||!Array.isArray(row.work)||!Array.isArray(row.parts))return false;
    seen.add(row.id);
  }
  for(const row of verifications){
    const line=row&&purchased.get(row.saleId)?.items?.[row.line];
    if(!line||line.warranty!==undefined||row.id!==verificationId(row.saleId,row.line)||seen.has(row.id)||
       !['Pending','Approved','Rejected'].includes(row.state)||!Array.isArray(row.prior)||!row.proposal||
       !day(row.proposal.starts)||!required(row.evidenceRef,200)||!required(row.reason))return false;
    const {starts,expires,...policy}=row.proposal;
    if(!validWarrantyPolicy(policy)||!policy.available||expires!==warrantyExpiry(starts,policy.duration,policy.unit))return false;
    seen.add(row.id);
  }
  return true;
}
