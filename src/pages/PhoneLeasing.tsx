import MoneyInput from '../components/MoneyInput';
import { useAccess } from '../components/EmployeeAccess';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Plus, Printer, X } from 'lucide-react';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import { atlasMessage, type AtlasConnection } from '../repositories/atlasRepository';
import type { Database, PaymentRecord } from '../types/database';
import { dayInColombo, money } from '../utils/presentation';
import { validRepairDay } from '../../shared/repair-dates.mjs';
import {
  leaseBalance, leaseComponents, leaseList, leaseMethods, leaseReceipt, leaseStatuses, paymentMovement,
  type LeaseCommand, type LeaseFilters, type LeaseList, type LeaseMethod, type LeaseOperation, type LeaseSale,
} from '../../shared/phone-leasing.mjs';
import LeaseForm, { readCents } from './LeaseForm';
import LeaseDocument, { leaseMoney, type LeasePrint } from './LeaseDocuments';
import './phone-leasing.css';

type List = LeaseList & {revision:number;posting:boolean};
type Detail = {sale:LeaseSale;payments:PaymentRecord[];revision:number;posting:boolean};
type Write = (operation:LeaseOperation, command:LeaseCommand)=>Promise<LeaseSale>;
const empty=(customer=''):LeaseFilters=>({customer,search:'',from:'',to:'',status:'',page:1,size:10});
const today=()=>dayInColombo(new Date());
const pill=(status:string)=>status==='Completed'||status==='Paid'?'green':status==='Overdue'?'red':'amber';

export default function PhoneLeasing({db,connection,localPosting,onWrite}:{
  db:Database;connection?:AtlasConnection;localPosting:boolean;onWrite:Write;
}) {
  const grant = useAccess();
  const {t,label}=usePreferences();
  const {leaseId}=useParams();
  const [params]=useSearchParams();
  const navigate=useNavigate();
  const [filters,setFilters]=useState(()=>empty(params.get('customer')??''));
  const [remote,setRemote]=useState<{list?:List;detail?:Detail}>({});
  const [revision,setRevision]=useState<number>();
  const [refresh,setRefresh]=useState(0);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [newLease,setNewLease]=useState(false);
  const validRange=(!filters.from||validRepairDay(filters.from))&&(!filters.to||validRepairDay(filters.to))&&
    (!filters.from||!filters.to||filters.to>=filters.from);

  useEffect(()=>{
    if (!connection||(!leaseId&&!validRange)) return;
    const controller=new AbortController();
    const timer=window.setTimeout(()=>{
      setLoading(true);setError('');
      if (leaseId) {
        void connection.leaseDetail(leaseId,controller.signal).then((detail)=>{
          if(!controller.signal.aborted) setRemote({detail});
        }).catch(failed).finally(finished);
      } else {
        void connection.leaseList(filters,revision,controller.signal).then((list)=>{
          if(!controller.signal.aborted) setRemote({list});
        }).catch(failed).finally(finished);
      }
      function failed(failure:unknown) {
        if(!controller.signal.aborted){setError(atlasMessage(failure));setRemote({});}
      }
      function finished(){if(!controller.signal.aborted)setLoading(false);}
    },leaseId?0:130);
    return ()=>{window.clearTimeout(timer);controller.abort();};
  },[connection,filters,leaseId,refresh,revision,validRange]);

  const localSale=db.sales.find((sale)=>sale.id===leaseId&&sale.lease) as LeaseSale|undefined;
  const localDetail=localSale?{sale:localSale,payments:db.payments.filter((payment)=>payment.saleId===localSale.id&&payment.components),
    revision:db.revision,posting:localPosting}:undefined;
  const detail=connection?remote.detail?.sale.id===leaseId?remote.detail:undefined:localDetail;
  const list=connection?remote.list:validRange?{...leaseList(db.sales,db.payments,filters,today()),posting:localPosting,revision:db.revision}:undefined;
  const filter=(patch:Partial<LeaseFilters>)=>{
    setRevision(undefined);setRemote({});setError('');
    setFilters((current)=>({...current,...patch,page:1}));
  };
  const recover=()=>{setRevision(undefined);setFilters((current)=>({...current,page:1}));setError('');setRefresh((previous)=>previous+1);};

  if (leaseId) return <div className="page-content module-page lease-page">
    <Link to="/leases" className="secondary-button">{t('Back to phone leasing')}</Link>
    {detail?<LeaseDetails key={detail.sale.id} detail={detail} onWrite={async(action,command)=>{
      await onWrite(action,command);setRefresh((previous)=>previous+1);
    }}/>:<p role={error?'alert':'status'}>{t(error||(!connection?'Lease not found.':'Loading lease…'))}</p>}
    {error&&<button className="secondary-button" onClick={recover}>{t('Retry')}</button>}
  </div>;

  const totals=list?.totals;
  const pages=list?Math.max(1,Math.ceil(list.count/filters.size)):1;
  return <div className="page-content module-page lease-page">
    <div className="page-heading"><div><h1>{label('Phone Leasing')}</h1>
      <p>{t('Track leased phones, upcoming installments and repayments.')}</p></div>
      {grant('leases.create') && <button className="primary-button" onClick={()=>setNewLease(true)}><Plus size={17}/>{t('New lease')}</button>}
    </div>
    {totals&&<div className="finance-stat-grid lease-metrics">
      {[
        ['Active leases',totals.active,'blue'],['Outstanding installment balance',leaseMoney(totals.balance),'amber'],
        ['Total repayments collected',leaseMoney(totals.collected),'green'],['Upcoming payments',totals.upcoming,'blue'],
        ['Overdue payments',totals.overdue,'red'],['Completed leases',totals.completed,'green'],
      ].map(([name,value,color])=><section className={'finance-metric lease-metric-'+color} key={name}><small>{t(String(name))}</small><strong>{value}</strong></section>)}
    </div>}
    <section className="panel lease-filters" aria-label={t('Lease filters')}>
      <label>{t('Search leases')}<input type="search" maxLength={140} value={filters.search} onChange={(e)=>filter({search:e.target.value})}/></label>
      <label>{t('Customer')}<select aria-label={t('Customer')} value={filters.customer} onChange={(e)=>filter({customer:e.target.value})}>
        <option value="">{t('All customers')}</option>{db.customers.map((customer)=><option key={customer.id} value={customer.id}>{customer.name} · {customer.phone||customer.id}</option>)}
      </select></label>
      <label>{t('Lease status')}<select aria-label={t('Lease status')} value={filters.status} onChange={(e)=>filter({status:e.target.value as LeaseFilters['status']})}>
        <option value="">{t('All statuses')}</option>{leaseStatuses.map((status)=><option key={status} value={status}>{t(status)}</option>)}
      </select></label>
      <label>{t('From date')}<input type="date" value={filters.from} onChange={(e)=>filter({from:e.target.value})}/></label>
      <label>{t('To date')}<input type="date" value={filters.to} onChange={(e)=>filter({to:e.target.value})}/></label>
      <button className="secondary-button" onClick={()=>filter(empty())}>{t('Clear filters')}</button>
    </section>
    {!validRange&&<p className="form-error" role="alert">{t('Choose a valid start and end date.')}</p>}
    {error&&<p className="form-error" role="alert">{t(error)} <button className="secondary-button" onClick={recover}>{t('Retry')}</button></p>}
    {loading&&<p role="status">{t('Loading leases…')}</p>}
    <section className="panel lease-records">
      <div className="table-wrap lease-table" role="region" aria-label={t('Leases')} tabIndex={0}>
        <table><thead><tr>{['Lease number','Customer','Phone model','Loan start date','Status','Balance','Next payment date'].map((name)=>
          <th key={name} scope="col">{t(name)}</th>)}</tr></thead>
          <tbody>{validRange&&list?.records.map((row)=><tr key={row.id}>
            <td><Link className="ticket-link" to={'/leases/'+row.id}>{row.number}</Link></td><td>{row.customer}</td><td>{row.phone}</td>
            <td>{row.start}</td><td><span className={`status status-${pill(row.status)}`}>{t(row.status)}</span></td>
            <td>{leaseMoney(row.balance)}</td><td>{row.nextDue??'—'}</td>
          </tr>)}</tbody>
        </table>
        {validRange&&list&&list.count===0&&<p className="table-empty">{t('No matching leases.')}</p>}
      </div>
      <div className="lease-pagination">
        <label>{t('Rows per page')}<select aria-label={t('Rows per page')} value={filters.size} onChange={(e)=>filter({size:Number(e.target.value) as LeaseFilters['size']})}>
          {[10,25,50].map((size)=><option key={size}>{size}</option>)}
        </select></label>
        {list&&validRange&&<p role="status">{t('Page {page} of {pages} · {count} matching',{page:list.page,pages,count:list.count})}</p>}
        <button className="secondary-button" disabled={!list||loading||!validRange||list.page<=1} onClick={()=>{
          setRevision(list!.revision);setFilters({...filters,page:list!.page-1});
        }}>{t('Previous')}</button>
        <button className="secondary-button" disabled={!list||loading||!validRange||list.page>=pages} onClick={()=>{
          setRevision(list!.revision);setFilters({...filters,page:list!.page+1});
        }}>{t('Next')}</button>
      </div>
    </section>
    {newLease&&<LeaseForm db={db} posting={list?.posting??localPosting} revision={list?.revision??db.revision}
      customer={filters.customer} onClose={()=>setNewLease(false)} onCreate={async(command)=>{
        const sale=await onWrite('create',command);setNewLease(false);setRemote({});navigate('/leases/'+sale.id);
      }}/>}
  </div>;
}

function LeaseDetails({detail,onWrite}:{detail:Detail;onWrite:(action:LeaseOperation,command:LeaseCommand)=>Promise<void>}) {
  const grant = useAccess();
  const {t}=usePreferences();
  const {sale,payments}=detail;
  const terms=sale.lease;
  const balance=leaseBalance(sale,payments,today());
  const [dialog,setDialog]=useState<PaymentRecord|'pay'>();
  const [document,setDocument]=useState<LeasePrint>();
  const [message,setMessage]=useState('');
  const print=(kind:LeasePrint)=>{
    flushSync(()=>setDocument(kind));window.print();
  };
  const record=async(action:LeaseOperation,command:LeaseCommand)=>{
    await onWrite(action,command);
    setDialog(undefined);
    setMessage(t(action==='reverse'?'Repayment reversed.':'Lease repayment recorded.'));
  };
  const line=sale.items[0];
  return <>
    <div className="page-heading lease-detail-heading"><div><h1>{terms.number}</h1>
      <p>{sale.customerName} · {line.productName}</p></div><span className={`status status-${pill(balance.status)}`}>{t(balance.status)}</span></div>
    <section className="panel lease-detail">
      <h2>{t('Lease terms')}</h2>
      <dl className="lease-terms">{[
        ['Customer',sale.customerName],['Phone',terms.customerPhone],['Email',terms.customerEmail],['Invoice',sale.invoiceNumber],
        ['Phone model',terms.model??line.productName],['IMEI',line.imei],['Serial number',terms.serial],['Loan start date',terms.start],
        ['Selling price',leaseMoney(terms.price)],['Service charge',leaseMoney(terms.service)],['Down payment',leaseMoney(terms.downCents)],
        ['Monthly flat interest (%)',`${terms.rateBps/100}%`],['Installment period',t(terms.months===6?'6 months':'12 months')],
        ['Total interest',leaseMoney(terms.interest)],['Total payable',leaseMoney(terms.total)],
        ['Total payments received',leaseMoney(balance.collected)],['Outstanding phone principal',leaseMoney(balance.outstanding.phone)],
        ['Outstanding service charge',leaseMoney(balance.outstanding.service)],['Outstanding interest',leaseMoney(balance.outstanding.interest)],
        ['Outstanding installment balance',leaseMoney(balance.balance)],['Next payment date',balance.nextDue],
      ].map(([name,value])=><div key={name}><dt>{t(name!)}</dt><dd>{value||'—'}</dd></div>)}</dl>
      <div className="lease-actions">
        {grant('leases.print') && (['Lease receipt','Installment schedule','Customer lease statement'] as const).map((kind)=><button className="secondary-button" key={kind} onClick={()=>print(kind)}>
          <Printer size={16}/>{t(kind)}</button>)}
        {grant('leases.pay')&&detail.posting&&balance.balance>0&&<button className="primary-button" onClick={()=>setDialog('pay')}>{t('Record payment')}</button>}
      </div>
      {!detail.posting&&<p>{t('Lease posting is disabled in this workspace.')}</p>}
      {message&&<p role="status">{message}</p>}
    </section>
    <section className="panel lease-records"><h2>{t('Installment schedule')}</h2>
      <div className="table-wrap lease-table" role="region" aria-label={t('Installment schedule')} tabIndex={0}>
        <table><thead><tr>{['Payment','Due date','Amount (LKR)','Paid','Balance','Status'].map((title)=><th scope="col" key={title}>{t(title)}</th>)}</tr></thead>
          <tbody>{balance.installments.map((item)=><tr key={item.number}><td>{item.number}</td><td>{item.due}</td>
            <td>{leaseMoney(item.amount)}</td><td>{leaseMoney(item.paid)}</td><td>{leaseMoney(item.balance)}</td>
            <td><span className={`status status-${pill(item.status)}`}>{t(item.status)}</span></td>
          </tr>)}</tbody></table>
      </div>
    </section>
    <section className="panel lease-records"><h2>{t('Payment history')}</h2>
      <div className="table-wrap lease-table" role="region" aria-label={t('Payment history')} tabIndex={0}>
        <table><thead><tr>{['Date','Transaction reference','Amount (LKR)','Phone principal','Service charge','Interest','Status','Actions'].map((title)=>
          <th key={title} scope="col">{t(title)}</th>)}</tr></thead>
          <tbody>{payments.slice().sort((a,b)=>(b.sequence??0)-(a.sequence??0)).map((event)=>{
            const reversed=payments.some((row)=>row.reverses===event.id);
            return <tr key={event.id}><td>{dayInColombo(event.receivedAt)}</td><td>{leaseReceipt(event)}</td><td>{money(paymentMovement(event))}</td>
              {leaseComponents.map((component)=><td key={component}>{leaseMoney((event.kind==='Lease reversal'?-1:1)*(event.components?.[component]??0))}</td>)}
              <td>{t(reversed?'Reversed':event.kind)}</td>
              <td><div className="lease-actions">{grant('leases.print') && <button className="secondary-button" onClick={()=>print(event)}>{t('Print receipt')}</button>}
                {grant('leases.reverse')&&detail.posting&&event.kind==='Lease repayment'&&!reversed&&<button className="secondary-button" onClick={()=>setDialog(event)}>{t('Reverse repayment')}</button>}</div></td>
            </tr>;
          })}</tbody>
        </table>
        {!payments.length&&<p className="table-empty">{t('No matching payments.')}</p>}
      </div>
    </section>
    {dialog&&<LeasePaymentForm detail={detail} reversal={dialog==='pay'?undefined:dialog} balance={balance.balance} onClose={()=>setDialog(undefined)} onSave={record}/>}
    {document&&<LeaseDocument sale={sale} payments={payments} document={document}/>}
  </>;
}

function LeasePaymentForm({detail,reversal,balance,onClose,onSave}:{
  detail:Detail;reversal?:PaymentRecord;balance:number;onClose:()=>void;onSave:(operation:LeaseOperation,command:LeaseCommand)=>Promise<void>;
}) {
  const {t}=usePreferences();
  const [key]=useState(()=>crypto.randomUUID());
  const [amount,setAmount]=useState('');
  const [date,setDate]=useState(today);
  const [method,setMethod]=useState<LeaseMethod>('Cash');
  const [reference,setReference]=useState('');
  const [notes,setNotes]=useState('');
  const [kind,setKind]=useState<'Correction'|'Customer refund'>('Correction');
  const [confirmed,setConfirmed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const lock=useRef(false);
  const close=()=>{ if(!lock.current)onClose(); };
  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    if(lock.current||!detail.posting) return;
    const cents=readCents(amount);
    if(reversal ? !confirmed||!notes.trim() : !Number.isSafeInteger(cents)||cents<=0||cents>balance) {
      setError(t(reversal?'Confirm the reversal and give a reason.':'Enter an amount within the outstanding balance.'));return;
    }
    lock.current=true;setBusy(true);setError('');
    try {
      const saleId=detail.sale.id;
      await onSave(reversal?'reverse':'pay',{key,revision:detail.revision,entry:reversal
        ? {saleId,paymentId:reversal.id,reason:notes.trim(),confirmed,reversalKind:kind}
        : {saleId,amount:cents,date,method,reference:reference.trim(),notes:notes.trim()}});
    } catch(failure){setError(t(failure instanceof Error?failure.message:'Could not save changes in this browser.'));}
    finally{lock.current=false;setBusy(false);}
  };
  return <ModalBackdrop onClose={close}>
    <section className="repair-modal module-modal" role="dialog" aria-modal="true" aria-labelledby="lease-pay-title">
      <header className="modal-header"><h2 id="lease-pay-title">{t(reversal?'Reverse repayment':'Record payment')}</h2>
        <button className="icon-button" type="button" aria-label={t('Close')} onClick={close}><X size={20}/></button></header>
      <form className="module-form" onSubmit={submit}>
        {reversal?<><p className="form-wide">{leaseReceipt(reversal)} · {money(reversal.amount)} · {today()}</p>
          <label>{t('Reversal type')}<select aria-label={t('Reversal type')} value={kind} onChange={(e)=>setKind(e.target.value as typeof kind)}>
            <option value="Correction">{t('Correction')}</option><option value="Customer refund">{t('Customer refund')}</option>
          </select></label>
          <p>{t('Records a reversal in the POS. Handle any money returned to the customer separately.')}</p>
        </>:<>
          <label>{t('Payment date')}<input required type="date" min={dayInColombo(detail.sale.soldAt)} max={today()} value={date} onChange={(e)=>setDate(e.target.value)}/></label>
          <label>{t('Amount (LKR)')}<MoneyInput required min="0.01" max={balance/100} step="0.01" value={amount} onChange={(e)=>setAmount(e.target.value)}/></label>
          <label>{t('Payment method')}<select aria-label={t('Payment method')} value={method} onChange={(e)=>setMethod(e.target.value as LeaseMethod)}>
            {leaseMethods.map((item)=><option key={item} value={item}>{t(item)}</option>)}
          </select></label>
          <label>{t('Reference number')}<input maxLength={100} value={reference} onChange={(e)=>setReference(e.target.value)}/></label>
        </>}
        <label className="form-wide">{t(reversal?'Reversal reason':'Notes')}<textarea required={!!reversal} maxLength={reversal?240:1000} rows={2} value={notes} onChange={(e)=>setNotes(e.target.value)}/></label>
        {reversal&&<label className="checkbox-line form-wide"><input type="checkbox" checked={confirmed} onChange={(e)=>setConfirmed(e.target.checked)}/>
          {t('Confirm full repayment reversal')}</label>}
        {error&&<p className="form-error form-wide" role="alert">{error}</p>}
        <footer className="modal-footer form-wide"><button className="secondary-button" type="button" disabled={busy} onClick={close}>{t('Cancel')}</button>
          <button className="primary-button" disabled={busy||!!reversal&&!confirmed}>{t(reversal?'Confirm reversal':'Save repayment')}</button></footer>
      </form>
    </section>
  </ModalBackdrop>;
}
