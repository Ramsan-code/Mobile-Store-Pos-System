import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import type { Database } from '../types/database';
import type { Claim,ClaimStatus,Inspection,Verification,WarrantyCommand,WarrantyResult } from '../types/warranty';
import { dayInColombo } from '../utils/presentation';
import { mediaRepository } from '../repositories/mediaRepository';
import { evidenceTypes,policyNames,type LookupTarget } from '../../shared/warranty-workflow.mjs';
import { warrantyProviders,warrantyUnits } from '../../shared/warranty-policy.mjs';
import { serializedProduct } from '../../shared/stock-consumption.mjs';

export type WarrantyWrite=(command:WarrantyCommand)=>Promise<WarrantyResult>;
const today=()=>dayInColombo(new Date());
export const initialInspection=():Inspection=>({ complaint:'',condition:'',damage:'',accessories:'',inspection:'',assignee:'',expected:'',notes:'' });
export const formTitle:Record<string,string>={
  inspect:'Record inspection',edit:'Edit non-financial details',coverage:'Decide warranty coverage',dispatch:'Send to supplier or service centre',
  'receive-back':'Record supplier return',repair:'Record warranty repair',ready:'Mark repaired and ready',
  'plan-replacement':'Await replacement',part:'Request shop-stock parts',replace:'Request replacement',approval:'Decide pending approval',
  collect:'Record collection',cancel:'Cancel claim and return product','verify-request':'Request historical warranty verification',
  'verify-correct':'Correct verified warranty','verify-decide':'Decide historical verification',
};

function Dialog({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}){
  const {t}=usePreferences();
  return <ModalBackdrop onClose={close}><section className="repair-modal module-modal warranty-modal" role="dialog" aria-modal="true" aria-labelledby="warranty-dialog">
    <header className="modal-header"><h2 id="warranty-dialog">{t(title)}</h2><button type="button" className="icon-button" aria-label={t('Close')} onClick={close}><X size={20}/></button></header>
    {children}
  </section></ModalBackdrop>;
}

async function normalizePhoto(file:File){
  const bitmap=await mediaRepository.validate(file);
  try{
    const scale=Math.min(1,640/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const drawing=canvas.getContext('2d');
    if(!drawing)throw new Error('invalid');
    drawing.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const image=canvas.toDataURL('image/webp',.75);
    if(!image.startsWith('data:image/webp;base64,')||image.length>175000)throw new Error('invalid');
    return image;
  }finally{bitmap.close();}
}

export function IntakeForm({target,db,revision,onClose,onWrite,onCreated}:{target:LookupTarget;db:Database;revision:number;onClose:()=>void;onWrite:WarrantyWrite;onCreated:(claim:Claim)=>void}){
  const {t}=usePreferences();
  const [key]=useState(()=>crypto.randomUUID());
  const [busy,setBusy]=useState(false);
  const [photoBusy,setPhotoBusy]=useState(false);
  const [photo,setPhoto]=useState<string>();
  const [error,setError]=useState('');
  const lock=useRef(false);
  const provisional=target.eligibility==='Warranty information unavailable';
  const close=()=>{if(!lock.current&&!photoBusy)onClose();};
  return <Dialog title={provisional?'Record provisional intake':'Register warranty claim'} close={close}>
    <form className="module-form" onSubmit={async(event)=>{
      event.preventDefault();if(lock.current||photoBusy)return;
      const fields=new FormData(event.currentTarget);
      const intake=Object.fromEntries(Object.keys(initialInspection()).map((name)=>[name,String(fields.get(name)??'')]));
      lock.current=true;setBusy(true);setError('');
      try{
        const result=await onWrite({key,revision,action:'create',data:{saleId:target.saleId,line:target.line,
          ...(target.replacementId&&{replacementId:target.replacementId}),quantity:Number(fields.get('quantity')),
          contact:String(fields.get('contact')),customer:String(fields.get('customer')??''),identifier:String(fields.get('identifier')??''),
          received:String(fields.get('received')),intake,provisional,...(photo&&{photograph:photo})}});
        if(result.claim)onCreated(result.claim);
      }catch(failure){setError(t(failure instanceof Error?failure.message:'Could not save changes in this browser.'));}
      finally{setBusy(false);lock.current=false;}
    }}>
      <p className="form-wide">{target.reference} · {target.product} · {t(target.eligibility)} {target.warranty?.available&&' · '+target.warranty.expires}</p>
      <label>{t('Customer')}<input name="customer" maxLength={150} required defaultValue={target.customer} readOnly={!!target.customerId}/></label>
      <label>{t('Contact number')}<input name="contact" type="tel" maxLength={50} required defaultValue={target.phone}/></label>
      <label>{t('Claimed quantity')}<input name="quantity" type="number" required min="1" max={target.available} step="1" defaultValue={1}/></label>
      <label>{t('Received date')}<input name="received" type="date" required max={today()} defaultValue={today()}/></label>
      {(target.imei||target.serial)&&<label>{t('Confirm IMEI or serial number')}<input name="identifier" required maxLength={150} autoComplete="off"/></label>}
      <label>{t('Expected update or collection')}<input name="expected" type="date"/></label>
      <label>{t('Assigned staff member')}
        {db.employees.length?<select aria-label={t('Assigned staff member')} name="assignee" defaultValue="">
          <option value="">{t('Unassigned')}</option>{db.employees.filter((employee)=>employee.active).map((employee)=><option key={employee.id} value={employee.name}>{employee.name}</option>)}
        </select>:<input name="assignee" maxLength={150}/>}
      </label>
      {([['complaint','Customer complaint',true],['condition','Product condition',true],['damage','Physical damage observations',false],
         ['accessories','Received accessories',false],['inspection','Inspection notes',false],['notes','Internal notes',false]] as const).map(([name,label,needed])=>
        <label className="form-wide" key={name}>{t(label)}<textarea name={name} required={needed} maxLength={1200} rows={2}/></label>)}
      <label className="form-wide">{t('Condition photograph')}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={photoBusy||busy}
        onChange={async(event)=>{
          const file=event.target.files?.[0];setPhoto(undefined);setError('');
          if(!file)return;
          setPhotoBusy(true);
          try{setPhoto(await normalizePhoto(file));}catch{setError(t('Choose a valid JPEG, PNG or WebP image.'));}
          finally{setPhotoBusy(false);}
        }}/></label>
      {photo&&<img className="warranty-photo" src={photo} alt={t('Condition photograph')}/>}
      {error&&<p className="form-error form-wide" role="alert">{error}</p>}
      <footer className="modal-footer form-wide"><button className="secondary-button" type="button" onClick={close}>{t('Cancel')}</button>
        <button className="primary-button" type="submit" disabled={busy||photoBusy}>{t('Save claim')}</button></footer>
    </form>
  </Dialog>;
}

type Field={key:string;name:string;type?:'textarea'|'date'|'number'|'checkbox'|'select';options?:readonly string[];initial?:string;required?:boolean;minimum?:number};
const f=(key:string,name:string,type:Field['type']='textarea',required=false):Field=>({key,name,type,required});
const statusForms:Record<string,Field[]>={
  inspect:[f('inspection','Inspection findings','textarea',true),f('condition','Product condition','textarea',true),f('damage','Physical damage observations')],
  edit:[f('complaint','Customer complaint','textarea',true),f('condition','Product condition','textarea',true),f('damage','Physical damage observations'),
    f('accessories','Received accessories'),f('inspection','Inspection notes'),f('assignee','Assigned staff member'),f('expected','Expected update or collection','date'),
    f('notes','Internal notes'),f('reason','Reason','textarea',true)],
  coverage:[{key:'decision',name:'Decision',type:'select',options:['Approved','Rejected']},f('reason','Reason','textarea',true)],
  dispatch:[{key:'kind',name:'Destination type',type:'select',options:['Supplier','Service centre']},f('name','Destination name',undefined,true),
    f('phone','Contact number'),f('address','Address'),{...f('date','Dispatch date','date',true),initial:today()},
    f('reference','Dispatch reference'),f('courier','Courier reference'),f('expected','Expected return date','date'),f('supplierRef','Supplier warranty reference')],
  'receive-back':[{...f('date','Received-back date','date',true),initial:today()},f('diagnosis','Supplier diagnosis'),f('response','Supplier response','textarea',true),
    f('resolution','Resolution details'),f('reference','Supplier warranty reference'),f('retained','Faulty item retained by destination','checkbox')],
  repair:[{key:'source',name:'Work performed by',type:'select',options:['Shop','Supplier']},f('note','Repair work and parts used','textarea',true)],
  ready:[],
  'plan-replacement':[f('reason','Reason','textarea',true)],
  approval:[{key:'decision',name:'Decision',type:'select',options:['Approved','Rejected']},f('reason','Decision reason','textarea',true),
    f('confirmed','Confirm the exact requested action','checkbox',true)],
  collect:[f('recipient','Recipient name','textarea',true),f('acknowledgment','Customer acknowledgment','textarea',true),
    f('reason','Collection notes'),f('confirmed','Confirm physical handover','checkbox',true)],
  cancel:[f('recipient','Recipient name','textarea',true),f('acknowledgment','Customer acknowledgment','textarea',true),f('reason','Cancellation reason','textarea',true),
    f('confirmed','Confirm physical handover','checkbox',true)],
};
export const readyToCollect:ClaimStatus[]=['Repaired and ready for collection','Replacement ready for collection','Rejected'];

function inputFields(fields:Field[],t:(value:string)=>string){
  return fields.map(({key,name,type,options,initial,required,minimum})=>{
    if(type==='checkbox')return <label key={key} className="checkbox-line form-wide"><input name={key} type="checkbox" required={required}/>{t(name)}</label>;
    return <label key={key}>{t(name)}
      {type==='textarea'?<textarea name={key} required={required} defaultValue={initial} maxLength={1200} rows={2}/>
        :type==='select'?<select aria-label={t(name)} name={key} defaultValue={initial}>
          {options?.map((option)=><option value={option} key={option}>{t(option)}</option>)}
        </select>:<input name={key} type={type??'text'} defaultValue={initial} required={required} min={minimum}/>}
    </label>;
  });
}
function readFields(values:FormData,fields:Field[]){
  return Object.fromEntries(fields.map(({key,type})=>[key,type==='checkbox'?values.has(key):type==='number'?Number(values.get(key)):String(values.get(key)??'')]));
}

export function ClaimActionForm({action,claim,db,revision,onClose,onWrite,onDone}:{
  action:string;claim:Claim;db:Database;revision:number;onClose:()=>void;onWrite:WarrantyWrite;onDone:(result:WarrantyResult)=>void;
}){
  const {t}=usePreferences();
  const [product,setProduct]=useState('');
  const [source,setSource]=useState('Shop');
  const [policy,setPolicy]=useState('Continue Original Warranty');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  const [key]=useState(()=>crypto.randomUUID());
  const requested=action==='part'||action==='replace';
  const options=db.products.filter((row)=>row.active&&row.stock>0&&(action!=='part'||!serializedProduct(row)));
  const units=db.stockUnits.filter((row)=>row.productId===product&&row.status==='In stock');
  const stock=options.find((row)=>row.id===product);
  const fields=(statusForms[action]??[]).map((field)=>action==='edit'
    ? {...field,initial:claim.inspection[field.key as keyof typeof claim.inspection]}:field);
  const close=()=>{if(!lock.current)onClose();};
  return <Dialog title={formTitle[action]} close={close}>
    <form className="module-form" onSubmit={async(event)=>{
      event.preventDefault();if(lock.current)return;
      const values=new FormData(event.currentTarget);
      let data:Record<string,unknown>=readFields(values,fields);
      if(requested){
        const details={
          productId:source==='Supplier'?claim.subject.productId:product,unitId:String(values.get('unitId')??''),
          quantity:action==='replace'?claim.quantity:Number(values.get('quantity')),
          ...(action==='replace'&&{source,product:String(values.get('productName')??''),imei:String(values.get('imei')??''),
            serial:String(values.get('serial')??''),supplierRef:String(values.get('supplierRef')??''),policy,duration:Number(values.get('duration')??0),
            unit:String(values.get('unit')??'Months'),start:String(values.get('start')??''),disposition:String(values.get('disposition')??'')}),
        };
        data={kind:action,reason:String(values.get('reason')),details};
      }
      if(action==='approval')data={...data,requestId:claim.pending?.id};
      if(action==='edit'){
        const {reason,...intake}=data;
        data={intake,reason};
      }
      lock.current=true;setBusy(true);setError('');
      try{onDone(await onWrite({key,revision,action:requested?'request':action,id:claim.id,data}));}
      catch(failure){setError(t(failure instanceof Error?failure.message:'Could not save changes in this browser.'));}
      finally{lock.current=false;setBusy(false);}
    }}>
      {action==='approval'&&claim.pending&&<dl className="form-wide warranty-fact-grid">
        {([['Claim reference',claim.reference],['Requested action',t(formTitle[claim.pending.action])],['Requested by',claim.pending.requester],
          ['Date',claim.pending.requestedAt],['Reason',claim.pending.reason],['Product',claim.pending.product],['Quantity',claim.pending.quantity],
          ['IMEI',claim.pending.imei],['Serial number',claim.pending.serial],['Supporting details',claim.pending.support],
          ['Replacement coverage','policy' in claim.pending.data?t(claim.pending.data.policy):''],
          ['Supplier authorization','supplierRef' in claim.pending.data?claim.pending.data.supplierRef:''],
          ['Warranty duration','duration' in claim.pending.data&&claim.pending.data.duration?`${claim.pending.data.duration} ${t(claim.pending.data.unit)}`:''],
          ['Verified warranty start','start' in claim.pending.data?claim.pending.data.start:''],
          ['Faulty product disposition','disposition' in claim.pending.data?t(claim.pending.data.disposition):''],
        ] as const).filter(([,value])=>value!=='').map(([name,value])=><div key={name}><dt>{t(name)}</dt><dd>{value}</dd></div>)}
      </dl>}
      {inputFields(fields,t)}
      {action==='ready'&&<p className="form-wide">{t('Confirm the repaired product is at the shop and ready for collection.')}</p>}
      {requested&&<>
        {action==='replace'&&<label>{t('Replacement source')}<select aria-label={t('Replacement source')} value={source} onChange={(e)=>{setSource(e.target.value);setProduct('');}}>
          <option value="Shop">{t('Shop stock')}</option><option value="Supplier">{t('Supplier')}</option>
        </select></label>}
        {source==='Shop'?<>
          <label>{t('Stock product')}<select aria-label={t('Stock product')} required value={product} onChange={(e)=>setProduct(e.target.value)}>
            <option value="">{t('Choose a product')}</option>{options.map((row)=><option key={row.id} value={row.id}>{row.name} · {row.stock} {t('available')}</option>)}
          </select></label>
          {stock&&serializedProduct(stock)&&<label>{t('Replacement IMEI or serial')}<select key={product} aria-label={t('Replacement IMEI or serial')} name="unitId" required>
            <option value="">{t('Select an in-stock device')}</option>{units.map((row)=><option key={row.id} value={row.id}>{row.imei} · {row.serialNumber}</option>)}
          </select></label>}
        </>:inputFields([f('productName','Replacement product',undefined,true),f('imei','Replacement IMEI'),f('serial','Replacement serial number')],t)}
        {action==='part'&&<label>{t('Quantity used')}<input name="quantity" type="number" min={1} max={stock?.stock} step="1" required/></label>}
        {action==='replace'&&<>
          <p>{t('Replacement quantity')} · {claim.quantity}</p>
          <label>{t('Replacement coverage')}<select aria-label={t('Replacement coverage')} value={policy} onChange={(e)=>setPolicy(e.target.value)}>
            {policyNames.map((name)=><option value={name} key={name}>{t(name)}</option>)}
          </select></label>
          {inputFields([{key:'disposition',name:'Faulty product disposition',type:'select',options:claim.custody==='Shop'?['Retained by shop in quarantine','Returned to customer']:['Retained by supplier']}],t)}
          {(source==='Supplier'||policy!=='Continue Original Warranty')&&inputFields([f('supplierRef','Supplier authorization',undefined,true)],t)}
          {policy!=='Continue Original Warranty'&&inputFields([{...f('duration','Warranty duration','number',true),minimum:1},
            {key:'unit',name:'Duration unit',type:'select',options:warrantyUnits}],t)}
          {policy==='Custom Supplier Warranty'&&inputFields([f('start','Verified warranty start','date',true)],t)}
        </>}
        {inputFields([f('reason','Reason','textarea',true)],t)}
      </>}
      {error&&<p className="form-error form-wide" role="alert">{error}</p>}
      <footer className="modal-footer form-wide"><button type="button" className="secondary-button" onClick={close} disabled={busy}>{t('Cancel')}</button>
        <button className="primary-button" type="submit" disabled={busy}>{t(requested?'Submit approval request':action==='approval'?'Record decision':'Save')}</button></footer>
    </form>
  </Dialog>;
}

export function VerificationForm({mode,target,record,revision,onClose,onWrite,onDone}:{
  mode:'verify-request'|'verify-decide'|'verify-correct';target?:LookupTarget;record?:Verification;revision:number;
  onClose:()=>void;onWrite:WarrantyWrite;onDone:(result:WarrantyResult)=>void;
}){
  const {t}=usePreferences();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [key]=useState(()=>crypto.randomUUID());
  const lock=useRef(false);
  const close=()=>{if(!lock.current)onClose();};
  const decide=mode==='verify-decide';
  const fields:Field[]=decide?[{key:'decision',name:'Decision',type:'select',options:['Approved','Rejected']},f('reason','Decision reason','textarea',true)]
    :[{...f('starts','Verified warranty start','date',true),initial:record?.proposal.starts??(target&&dayInColombo(target.soldAt))},
      {...f('duration','Warranty duration','number',true),minimum:1},
      {key:'unit',name:'Duration unit',type:'select',options:warrantyUnits},
      {key:'provider',name:'Warranty provider',type:'select',options:warrantyProviders},
      f('terms','Warranty terms'),f('exclusions','Warranty exclusions'),
      {key:'evidence',name:'Evidence type',type:'select',options:evidenceTypes},f('evidenceRef','Evidence reference','textarea',true),
      f('reason','Verification reason','textarea',true)];
  return <Dialog title={formTitle[mode]} close={close}><form className="module-form" onSubmit={async(event)=>{
    event.preventDefault();if(lock.current)return;
    const data=readFields(new FormData(event.currentTarget),fields);
    lock.current=true;setBusy(true);setError('');
    try{onDone(await onWrite({key,revision,action:mode,...(record&&{id:record.id}),
      data:decide?data:{...data,saleId:record?.saleId??target?.saleId,line:record?.line??target?.line}}));}
    catch(failure){setError(t(failure instanceof Error?failure.message:'Could not save changes in this browser.'));}
    finally{lock.current=false;setBusy(false);}
  }}>
    <p className="form-wide">{record?.invoice??target?.reference} · {record?.product??target?.product} · {record?.imei||record?.serial||target?.imei||target?.serial}</p>
    {record&&<dl className="form-wide warranty-fact-grid">{([
      ['Verified warranty start',record.proposal.starts],['Warranty expiry',record.proposal.expires],
      ['Warranty duration',`${record.proposal.duration} ${t(record.proposal.unit)}`],['Warranty provider',t(record.proposal.provider)],
      ['Warranty terms',record.proposal.terms],['Warranty exclusions',record.proposal.exclusions],['Evidence type',t(record.evidence)],
      ['Evidence reference',record.evidenceRef],['Verification reason',record.reason],
      ['Requested by',record.actor],['Date',record.at],['Decision',t(record.state)],
      ['Decision reason',record.decision?.reason??''],
    ] as const).map(([name,value])=><div key={name}><dt>{t(name)}</dt><dd>{value||'—'}</dd></div>)}</dl>}
    {!!record?.prior.length&&<section className="form-wide">
      <h3>{t('Warranty audit history')}</h3>
      <ol>{record.prior.map((event)=><li key={event.at}>{t(event.state)} · {event.at} · {event.decision?.name??event.actor}
        {' · '}{event.evidenceRef}{event.decision?.reason&&' · '+event.decision.reason}</li>)}</ol>
    </section>}
    {inputFields(fields,t)}
    {error&&<p className="form-error form-wide" role="alert">{error}</p>}
    <footer className="modal-footer form-wide"><button type="button" className="secondary-button" onClick={close}>{t('Cancel')}</button>
      <button className="primary-button" disabled={busy}>{t(decide?'Record decision':'Save verification request')}</button></footer>
  </form></Dialog>;
}
