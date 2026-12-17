import { useAccess } from '../components/EmployeeAccess';
import { warrantyPermissions } from '../../shared/employee-access.mjs';
import { useEffect,useMemo,useState } from 'react';
import { flushSync } from 'react-dom';
import { Link,useNavigate,useParams } from 'react-router-dom';
import { Plus,Printer,X } from 'lucide-react';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import { atlasMessage,type AtlasConnection } from '../repositories/atlasRepository';
import { dayInColombo,money } from '../utils/presentation';
import {
  claimStatuses,dashboardStatuses,warrantyLabels,warrantyLookup,warrantyPage,type LookupTarget,
} from '../../shared/warranty-workflow.mjs';
import { validRepairDay } from '../../shared/repair-dates.mjs';
import type { Claim,ClaimFilters,ClaimPage,Verification,WarrantyContext,WarrantyResult } from '../types/warranty';
import type { Database } from '../types/database';
import { ClaimActionForm,IntakeForm,VerificationForm,formTitle,readyToCollect,type WarrantyWrite } from './WarrantyForms';
import WarrantyReceipt,{type WarrantyReceiptType} from './WarrantyReceipt';
import './warranty.css';

const fresh=():ClaimFilters=>({search:'',from:'',to:'',customer:'',category:'',status:'',validity:'',supplier:'',pending:false,page:1,size:10});
const isoToday=()=>dayInColombo(new Date());
type Detail={claim:Claim;revision:number;writable:boolean};
type Mode='verify-request'|'verify-decide'|'verify-correct';
const statusColor=(value:string)=>['Completed','Returned to customer','Repaired and ready for collection','Replacement ready for collection','Approved'].includes(value)
  ?'green':['Rejected','Cancelled','Warranty expired'].includes(value)?'red':'amber';

export default function WarrantyClaims({db,owner,connection,localPosting,onWrite}:{
  db:Database;owner:boolean;connection?:AtlasConnection;localPosting:boolean;onWrite:WarrantyWrite;
}){
  const grant = useAccess();
  const {t,label}=usePreferences();
  const {claimId}=useParams();
  const navigate=useNavigate();
  const [filters,setFilters]=useState(fresh);
  const [revision,setRevision]=useState<number>();
  const [remote,setRemote]=useState<{ page?:ClaimPage;detail?:Detail }>({});
  const [refresh,setRefresh]=useState(0);
  const [error,setError]=useState('');
  const [searching,setSearching]=useState(false);
  const [selected,setSelected]=useState<LookupTarget>();
  const [verification,setVerification]=useState<{mode:Mode;target?:LookupTarget;record?:Verification}>();
  const [loading,setLoading]=useState(false);
  const [message,setMessage]=useState('');
  const context=useMemo<WarrantyContext>(()=>({
    sales:db.sales,claims:db.warrantyClaims??[],verifications:db.warrantyVerifications??[],units:db.stockUnits,products:db.products,customers:db.customers,
  }),[db]);
  const validRange=(!filters.from||validRepairDay(filters.from))&&(!filters.to||validRepairDay(filters.to))&&
    (!filters.from||!filters.to||filters.from<=filters.to);
  const refreshData=()=>{
    setRefresh((previous)=>previous+1);setError('');setRemote({});setRevision(undefined);
    setFilters((previous)=>({...previous,page:1}));
  };

  useEffect(()=>{
    if(!connection||(!claimId&&!validRange))return;
    const controller=new AbortController();
    const run=async()=>{
      setLoading(true);
      try{
        const result=claimId ?{detail:await connection.warrantyDetail(claimId,controller.signal)}
          :{page:await connection.warrantyList(filters,revision,controller.signal)};
        if(!controller.signal.aborted){setRemote(result);setError('');}
      }catch(failure){if(!controller.signal.aborted){setRemote({});setError(atlasMessage(failure));}}
      finally{if(!controller.signal.aborted)setLoading(false);}
    };
    const timer=window.setTimeout(()=>void run(),claimId?0:160);
    return ()=>{window.clearTimeout(timer);controller.abort();};
  },[claimId,connection,filters,refresh,revision,validRange]);

  const page=connection?remote.page:validRange?warrantyPage(context,filters,db.revision,localPosting):undefined;
  const local=context.claims.find(({id})=>id===claimId);
  const detail=connection?remote.detail?.claim.id===claimId?remote.detail:undefined:local?{claim:local,revision:db.revision,writable:localPosting}:undefined;
  const filter=(patch:Partial<ClaimFilters>)=>{
    setFilters((previous)=>({...previous,...patch,page:1}));setRevision(undefined);setError('');setRemote({});
  };
  const saved=(result:WarrantyResult)=>{
    setSelected(undefined);setSearching(false);setVerification(undefined);refreshData();
    if(result.claim)navigate('/warranty/'+result.claim.id);
  };

  if(claimId)return <div className="page-content module-page warranty-page">
    <Link to="/warranty" className="secondary-button">{t('Back to warranty claims')}</Link>
    {detail?<WarrantyDetail detail={detail} owner={owner} db={db} onWrite={async(command)=>{
      const result=await onWrite(command);
      if(connection&&result.claim)setRemote({detail:{claim:result.claim,revision:result.revision??detail.revision,writable:detail.writable}});
      return result;
    }}/>:<p role={error?'alert':'status'}>{t(error||(connection?'Loading warranty claim…':'Warranty record not found.'))}</p>}
    {error&&<button className="secondary-button" onClick={refreshData}>{t('Retry')}</button>}
  </div>;
  const pages=page?Math.max(1,Math.ceil(page.count/filters.size)):1;
  const verificationQueue=owner?page?.verifications??[]:[];
  return <div className="page-content module-page warranty-page">
    <div className="page-heading"><div><h1>{label('Warranty Claims')}</h1>
      <p>{t('Track warranty intake, product custody and customer collection.')}</p></div>
      {grant('warranty.intake') && <button className="primary-button" onClick={()=>{setSearching(true);setMessage('');}}><Plus size={18}/>{t('New warranty claim')}</button>}
    </div>
    {page&&!page.writable&&<p>{t('Warranty changes are disabled in this workspace.')}</p>}
    {message&&<p role="status">{message}</p>}
    {page&&<div className="finance-stat-grid warranty-metrics">
      {dashboardStatuses.map((name)=><section className="finance-metric" key={name}>
        <small>{t(name)}</small><strong>{page.counts[name]??0}</strong>
        {name==='Pending Owner Approval'&&<button type="button" className="subtle-button" onClick={()=>filter({pending:!filters.pending})} aria-pressed={filters.pending}>{t('Show approval queue')}</button>}
      </section>)}
    </div>}
    {verificationQueue.length>0&&<section className="panel warranty-section">
      <h2>{t('Historical warranty verification queue')}</h2>
      <ul>{verificationQueue.map((item)=><li key={item.id}>
        <strong>{item.invoice} · {item.product}</strong> <span>{item.evidenceRef}</span>
        <button className="secondary-button" disabled={!page?.writable} onClick={()=>setVerification({mode:'verify-decide',record:item})}>{t('Review evidence')}</button>
      </li>)}</ul>
    </section>}
    <section className="panel warranty-filters" aria-label={t('Warranty filters')}>
      <label>{t('Search claims')}<input type="search" value={filters.search} maxLength={140} onChange={(event)=>filter({search:event.target.value})}/></label>
      <label>{t('From date')}<input type="date" value={filters.from} onChange={(event)=>filter({from:event.target.value})}/></label>
      <label>{t('To date')}<input type="date" value={filters.to} onChange={(event)=>filter({to:event.target.value})}/></label>
      <label>{t('Customer')}<select aria-label={t('Customer')} value={filters.customer} onChange={(event)=>filter({customer:event.target.value})}>
        <option value="">{t('All customers')}</option>{db.customers.map((row)=><option key={row.id} value={row.id}>{row.name} · {row.phone||row.id}</option>)}
      </select></label>
      <label>{t('Category')}<select aria-label={t('Category')} value={filters.category} onChange={(event)=>filter({category:event.target.value})}>
        <option value="">{t('All categories')}</option>{db.categories.map((row)=><option key={row.id} value={row.id}>{label(row.en)}</option>)}
      </select></label>
      <label>{t('Claim status')}<select aria-label={t('Claim status')} value={filters.status} onChange={(event)=>filter({status:event.target.value})}>
        <option value="">{t('All statuses')}</option>{claimStatuses.map((status)=><option value={status} key={status}>{t(status)}</option>)}
      </select></label>
      <label>{t('Warranty validity')}<select aria-label={t('Warranty validity')} value={filters.validity} onChange={(event)=>filter({validity:event.target.value})}>
        <option value="">{t('All statuses')}</option>{warrantyLabels.map((status)=><option value={status} key={status}>{t(status)}</option>)}
      </select></label>
      <label>{t('Supplier or service centre')}<input value={filters.supplier} maxLength={140} onChange={(event)=>filter({supplier:event.target.value})}/></label>
      <button type="button" className="secondary-button" onClick={()=>filter(fresh())}>{t('Clear filters')}</button>
    </section>
    {!validRange&&<p className="form-error" role="alert">{t('Choose a valid start and end date.')}</p>}
    {loading&&<p role="status">{t('Loading warranty claims…')}</p>}
    {error&&<p className="form-error" role="alert">{t(error)} <button className="secondary-button" onClick={refreshData}>{t('Retry')}</button></p>}
    <section className="panel warranty-section">
      <div className="table-wrap warranty-table" role="region" aria-label={t('Warranty Claims')} tabIndex={0}>
        <table><thead><tr>{['Claim reference','Original invoice','Customer','Product','Received date','Claim status','Current custody'].map((name)=><th scope="col" key={name}>{t(name)}</th>)}</tr></thead>
          <tbody>{validRange&&page?.records.map((row)=><tr key={row.id}>
            <td><Link className="ticket-link" to={'/warranty/'+row.id}>{row.reference}</Link></td><td>{row.invoice}</td>
            <td>{row.customer}</td><td>{row.product} × {row.quantity}</td><td>{row.received}</td>
            <td><span className={`status status-${statusColor(row.status)}`}>{t(row.status)}</span>
              {row.pending&&<small>{t('Pending Owner Approval')}</small>}{row.provisional&&<small>{t('Provisional intake')}</small>}</td>
            <td>{t(row.custody)}</td>
          </tr>)}</tbody>
        </table>
        {page&&page.count===0&&<p className="table-empty">{t('No matching claims.')}</p>}
      </div>
      <div className="warranty-pagination">
        <label>{t('Rows per page')}<select aria-label={t('Rows per page')} value={filters.size} onChange={(event)=>filter({size:Number(event.target.value) as ClaimFilters['size']})}>
          {[10,25,50].map((size)=><option key={size}>{size}</option>)}
        </select></label>
        {page&&<p role="status">{t('Page {page} of {pages} · {count} matching',{page:page.page,pages,count:page.count})}</p>}
        <button type="button" className="secondary-button" disabled={!page||loading||page.page<=1} onClick={()=>{
          setRevision(page!.revision);setFilters({...filters,page:page!.page-1});
        }}>{t('Previous')}</button>
        <button type="button" className="secondary-button" disabled={!page||loading||page.page>=pages} onClick={()=>{
          setRevision(page!.revision);setFilters({...filters,page:page!.page+1});
        }}>{t('Next')}</button>
      </div>
    </section>
    {searching&&!selected&&!verification&&<SaleLookup onClose={()=>setSearching(false)} context={context} connection={connection}
      writable={page?.writable??localPosting} owner={owner} onSelect={setSelected} onVerify={(mode,target)=>{
        if(mode==='verify-correct'){
          const id=JSON.stringify([target.saleId,target.line]);
          if(connection){
            void connection.warrantyVerification(id).then(({verification:record})=>setVerification({mode,target,record}))
              .catch((failure)=>setError(atlasMessage(failure)));
          }else setVerification({mode,target,record:context.verifications.find((item)=>item.id===id)});
        }else setVerification({mode,target});
      }}/>}
    {selected&&<IntakeForm target={selected} db={db} revision={page?.revision??db.revision} onClose={()=>setSelected(undefined)}
      onWrite={onWrite} onCreated={(claim)=>saved({claim})}/>}
    {verification&&<VerificationForm {...verification} revision={page?.revision??db.revision} onClose={()=>setVerification(undefined)} onWrite={onWrite}
      onDone={()=>{setVerification(undefined);refreshData();setMessage(t('Warranty verification saved.'));}}/>}
  </div>;
}

function SaleLookup({onClose,context,connection,writable,owner,onSelect,onVerify}:{
  onClose:()=>void;context:WarrantyContext;connection?:AtlasConnection;writable:boolean;owner:boolean;
  onSelect:(target:LookupTarget)=>void;onVerify:(mode:Mode,target:LookupTarget)=>void;
}){
  const {t}=usePreferences();
  const [query,setQuery]=useState('');
  const [found,setFound]=useState<LookupTarget[]>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  return <ModalBackdrop onClose={onClose}><section className="repair-modal module-modal warranty-modal" role="dialog" aria-modal="true" aria-labelledby="warranty-lookup">
    <header className="modal-header"><h2 id="warranty-lookup">{t('Find original POS sale')}</h2><button className="icon-button" aria-label={t('Close')} onClick={onClose}><X size={20}/></button></header>
    <form className="module-form" onSubmit={async(event)=>{
      event.preventDefault();
      if(query.trim().length<2){setError(t('Enter at least two characters.'));return;}
      setBusy(true);setError('');
      try{setFound(connection?(await connection.warrantyLookup(query)).records:warrantyLookup(context,query,isoToday()));}
      catch(failure){setError(t(atlasMessage(failure)));}finally{setBusy(false);}
    }}>
      <label className="form-wide">{t('Invoice, customer, phone, product, IMEI or serial number')}
        <input type="search" value={query} maxLength={140} onChange={(event)=>setQuery(event.target.value)}/></label>
      <button className="primary-button" type="submit" disabled={busy}>{t('Search')}</button>
      {busy&&<p role="status">{t('Searching sales…')}</p>}
      {error&&<p className="form-error form-wide" role="alert">{error}</p>}
    </form>
    <div className="warranty-lookup-results">
      {found?.length===0&&<p>{t('No verified Gunam POS sale was found.')}</p>}
      {found?.map((row)=><article key={row.replacementId??row.saleId+'/'+row.line}>
        <h3>{row.product} · {row.reference}</h3>
        <p>{row.customer} · {row.phone} · {row.imei||row.serial||t('Quantity-based product')}</p>
        <p>{t(row.eligibility==='Warranty information unavailable'?'Warranty Verification Required':row.eligibility)}
          {row.warranty?.available&&` · ${row.warranty.starts} → ${row.warranty.expires} · ${t(row.warranty.provider)}`}</p>
        {row.warranty?.available&&<p>{row.warranty.terms}{row.warranty.exclusions&&' · '+row.warranty.exclusions}</p>}
        {row.previous.length>0&&<p>{t('Previous claims')} · {row.previous.map(({reference,status})=>reference+' '+t(status)).join(' · ')}</p>}
        <div className="warranty-actions">
          {writable&&row.available>0&&row.eligibility==='Warranty valid'&&
            <button className="secondary-button" onClick={()=>onSelect(row)}>{t('Register warranty claim')}</button>}
          {writable&&row.available>0&&row.eligibility==='Warranty information unavailable'&&row.verification==='Pending'&&
            <button className="secondary-button" onClick={()=>onSelect(row)}>{t('Record provisional intake')}</button>}
          {writable&&row.eligibility==='Warranty information unavailable'&&row.verification!=='Pending'&&
            <button className="secondary-button" onClick={()=>onVerify('verify-request',row)}>{t('Request historical warranty verification')}</button>}
          {writable&&owner&&row.verification==='Approved'&&!row.replacementId&&
            <button className="secondary-button" onClick={()=>onVerify('verify-correct',row)}>{t('Correct verified warranty')}</button>}
        </div>
      </article>)}
    </div>
  </section></ModalBackdrop>;
}

function WarrantyDetail({detail,owner,db,onWrite}:{detail:Detail;owner:boolean;db:Database;onWrite:WarrantyWrite}){
  const {t}=usePreferences();
  const {claim}=detail;
  const [action,setAction]=useState('');
  const [receipt,setReceipt]=useState<WarrantyReceiptType>();
  const grant = useAccess();
  const [printing,setPrinting]=useState<WarrantyReceiptType>();
  const [message,setMessage]=useState('');
  const statuses=claim.status;
  const open=!['Completed','Returned to customer','Cancelled'].includes(statuses);
  const shop=claim.custody==='Shop';
  const approved=claim.decision==='Approved';
  const actions:string[]=[];
  if(detail.writable&&open){
    if(claim.pending){if(owner)actions.push('approval');}
    else{
      if(shop&&['Received','Under inspection','Under warranty repair','Awaiting replacement'].includes(statuses))actions.push('edit');
      if(shop&&['Received','Under inspection'].includes(statuses))actions.push('inspect');
      if(shop&&statuses==='Under inspection'&&owner&&claim.decision==='Pending'&&claim.inspection.inspection)actions.push('coverage');
      if(shop&&['Under inspection','Awaiting replacement','Under warranty repair'].includes(statuses))actions.push('dispatch');
      if(['Sent to supplier','Sent to service centre'].includes(statuses))actions.push('receive-back');
      if(shop&&approved&&['Under inspection','Under warranty repair'].includes(statuses))actions.push('repair','plan-replacement');
      if(shop&&approved&&statuses==='Under warranty repair')actions.push('part','ready');
      if(approved&&statuses==='Awaiting replacement')actions.push('replace');
      if(readyToCollect.includes(statuses))actions.push('collect');
      if(owner&&shop&&['Received','Under inspection'].includes(statuses))actions.push('cancel');
    }
  }
  const print=(type:WarrantyReceiptType)=>{flushSync(()=>setPrinting(type));window.print();};
  const original=claim.subject;
  return <>
    <div className="page-heading"><div><h1>{claim.reference}</h1><p>{original.product} · {original.customer} · {original.reference}</p></div>
      <span className={`status status-${statusColor(statuses)}`}>{t(statuses)}</span></div>
    <section className="panel warranty-section">
      <h2>{t('Claim summary')}</h2>
      <dl className="warranty-fact-grid">{([
        ['Original invoice',original.reference],['Purchase date',dayInColombo(original.soldAt)],['Customer',original.customer],
        ['Contact number',claim.contact],['Product',original.product],['Category',original.category],['Subcategory',original.subcategory],
        ['IMEI',original.imei],['Serial number',original.serial],['Claimed quantity',claim.quantity],['Received date',claim.received],
        ['Warranty validity',t(original.eligibility)],['Warranty approval',t(claim.decision==='Pending'?'Eligibility requires inspection':claim.decision)],
        ['Warranty provider',original.warranty?.available?t(original.warranty.provider):''],
        ['Warranty start',original.warranty?.available?original.warranty.starts:''],['Warranty expiry',original.warranty?.available?original.warranty.expires:''],
        ['Warranty terms',original.warranty?.available?original.warranty.terms:''],['Warranty exclusions',original.warranty?.available?original.warranty.exclusions:''],
        ['Current custody',t(claim.custody)],['Customer complaint',claim.inspection.complaint],['Product condition',claim.inspection.condition],
        ['Physical damage observations',claim.inspection.damage],['Received accessories',claim.inspection.accessories],
        ['Inspection findings',claim.inspection.inspection],['Assigned staff member',claim.inspection.assignee],['Internal notes',claim.inspection.notes],
      ] as const).filter(([,value])=>value!=='').map(([name,value])=><div key={name}><dt>{t(name)}</dt><dd>{value}</dd></div>)}</dl>
      {claim.photograph&&<img className="warranty-photo" alt={t('Condition photograph')} src={claim.photograph}/>}
      {claim.pending&&<p role="status">{t('Pending Owner Approval')} · {t(formTitle[claim.pending.action])} · {claim.pending.product} × {claim.pending.quantity}</p>}
      {!detail.writable&&<p>{t('Warranty changes are disabled in this workspace.')}</p>}
      <div className="warranty-actions">
        {actions.filter((name) => grant(warrantyPermissions[['part','replace'].includes(name) ? 'request' : name])).map((name)=><button type="button" className={name==='approval'||name==='collect'?'primary-button':'secondary-button'} key={name} onClick={()=>setAction(name)}>{t(formTitle[name])}</button>)}
        {grant('warranty.print') && <button type="button" className="secondary-button" onClick={()=>setReceipt('acceptance')}><Printer size={16}/>{t('Preview acceptance receipt')}</button>}
        {grant('warranty.print')&&claim.collection&&<button type="button" className="secondary-button" onClick={()=>setReceipt('collection')}><Printer size={16}/>{t('Preview collection receipt')}</button>}
      </div>
      {message&&<p role="status">{message}</p>}
    </section>
    <section className="panel warranty-section"><h2>{t('Dispatch and custody history')}</h2>
      {claim.dispatches.length?(<ol>{claim.dispatches.map((item)=><li key={item.at}>
        <strong>{t(item.kind)} · {item.name}</strong><p>{item.date} · {item.reference} · {item.phone} · {item.address}</p>
        <p>{item.courier} · {item.expected} · {item.supplierRef}</p>
        {item.returned&&<p>{item.returned.date} · {item.returned.diagnosis} · {item.returned.response} · {item.returned.resolution} · {item.returned.reference}</p>}
      </li>)}</ol>):<p>{t('No dispatch recorded.')}</p>}
    </section>
    <section className="panel warranty-section"><h2>{t('Repair and replacement history')}</h2>
      {claim.work.map((item)=><p key={item.at}>{dayInColombo(item.at)} · {t(item.source)} · {item.note}</p>)}
      {claim.parts.map((item)=><p key={item.movementId}>{item.name} × {item.quantity}{owner&&' · '+money(item.cost*item.quantity)}</p>)}
      {claim.replacement&&<dl className="warranty-fact-grid">{([
        ['Replacement product',claim.replacement.product],['Replacement source',t(claim.replacement.source)],
        ['Replacement quantity',claim.replacement.quantity],['Replacement IMEI or serial',[claim.replacement.imei,claim.replacement.serial].filter(Boolean).join(' · ')],
        ['Replacement coverage',t(claim.replacement.policy)],['Supplier authorization',claim.replacement.supplierRef],
        ['Faulty product disposition',t(claim.replacement.disposition)],['Replacement issue date',dayInColombo(claim.replacement.issuedAt)],
        ['Warranty expiry',claim.replacement.warranty?.available?claim.replacement.warranty.expires:''],
        ...(owner?[['Inventory cost',money(claim.replacement.cost*claim.replacement.quantity)]]:[]),
      ] as [string,string|number][]).filter(([,value])=>value!=='').map(([name,value])=><div key={name}><dt>{t(name)}</dt><dd>{value}</dd></div>)}</dl>}
      {!claim.work.length&&!claim.replacement&&<p>{t('No repair or replacement recorded.')}</p>}
    </section>
    <section className="panel warranty-section"><h2>{t('Collection and receipt history')}</h2>
      <p>{t(claim.initialProvisional?'Provisional warranty intake receipt':'Warranty acceptance receipt')} · {claim.received}</p>
      {claim.collection&&<p>{t('Warranty collection receipt')} · {dayInColombo(claim.collection.at)} · {claim.collection.recipient} · {claim.collection.acknowledgment}</p>}
    </section>
    <section className="panel warranty-section"><h2>{t(owner?'Warranty audit history':'Claim timeline')}</h2>
      <ol>{claim.timeline.map((event,index)=><li key={event.at+index}>{new Date(event.at).toLocaleString('en-LK',{timeZone:'Asia/Colombo'})}
        {' · '}{t(event.to)}{' · '}{event.actorName}{event.note&&' · '+event.note}
        {owner&&event.changes&&<dl className="warranty-fact-grid">{Object.entries(event.changes.before).filter(([field,value])=>
          event.changes!.after[field as keyof typeof claim.inspection]!==value).map(([field,value])=><div key={field}>
            <dt>{t(({complaint:'Customer complaint',condition:'Product condition',damage:'Physical damage observations',accessories:'Received accessories',
              inspection:'Inspection findings',assignee:'Assigned staff member',expected:'Expected update or collection',notes:'Internal notes'
            } as Record<string,string>)[field])}</dt><dd>{value||'—'} → {event.changes!.after[field as keyof typeof claim.inspection]||'—'}</dd>
          </div>)}</dl>}</li>)}</ol>
      {owner&&claim.approvalHistory.map((item)=><p key={item.request.id}>
        {t(item.decision)} · {item.name} · {dayInColombo(item.at)} · {item.request.product} × {item.request.quantity} · {item.reason}
      </p>)}
    </section>
    {action&&<ClaimActionForm action={action} claim={claim} db={db} revision={detail.revision} onClose={()=>setAction('')} onWrite={onWrite}
      onDone={()=>{setAction('');setMessage(t('Warranty claim updated.'));}}/>}
    {receipt&&<ModalBackdrop onClose={()=>{setReceipt(undefined);setPrinting(undefined);}}>
      <section className="repair-modal module-modal" role="dialog" aria-modal="true" aria-labelledby="receipt-preview">
        <header className="modal-header"><h2 id="receipt-preview">{t('Receipt preview')}</h2><button className="icon-button" aria-label={t('Close')} onClick={()=>{setReceipt(undefined);setPrinting(undefined);}}><X size={20}/></button></header>
        <WarrantyReceipt claim={claim} type={receipt} settings={db.settings} preview/>
        <footer className="modal-footer"><button className="primary-button" onClick={()=>print(receipt)}><Printer size={16}/>{t('Print receipt')}</button></footer>
      </section></ModalBackdrop>}
    {printing&&<WarrantyReceipt claim={claim} type={printing} settings={db.settings}/>}
  </>;
}
