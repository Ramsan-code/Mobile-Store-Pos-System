import MoneyInput from '../components/MoneyInput';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useEmployeeAccount } from '../components/EmployeeAccess';
import { X } from 'lucide-react';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import { tracksUnits } from '../repositories/shopSettings';
import { pricingProduct } from '../../shared/pos-pricing.mjs';
import { dayInColombo, money } from '../utils/presentation';
import { leaseDueDate, leaseMethods, quoteLease, type LeaseCommand, type LeaseInput, type LeaseMethod } from '../../shared/phone-leasing.mjs';
import { leaseMoney } from './LeaseDocuments';
import type { Database } from '../types/database';

export const readCents=(value:string)=>/^\d+(?:\.\d{1,2})?$/.test(value) ? Math.round(Number(value)*100) : NaN;

export default function LeaseForm({db,posting,revision,customer,onClose,onCreate}:{
  db:Database; posting:boolean; revision:number; customer:string; onClose:()=>void; onCreate:(command:LeaseCommand)=>Promise<void>;
}) {
  const {t}=usePreferences();
  const account=useEmployeeAccount();
  const today=dayInColombo(new Date());
  const [customerId,setCustomer]=useState(customer);
  const [productId,setProduct]=useState('');
  const [unitId,setUnit]=useState('');
  const [price,setPrice]=useState('');
  const [service,setService]=useState('0');
  const [downMode,setDownMode]=useState<LeaseInput['downMode']>('percentage');
  const [down,setDown]=useState('');
  const [interest,setInterest]=useState('');
  const [months,setMonths]=useState<LeaseInput['months']>(6);
  const [start,setStart]=useState(today);
  const [firstDue,setFirstDue]=useState(leaseDueDate(today,1));
  const [method,setMethod]=useState<LeaseMethod>('Cash');
  const [lossReason,setLossReason]=useState('');
  const [confirmation,setConfirmation]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const lock=useRef(false);
  const [key]=useState(()=>crypto.randomUUID());
  const client=db.customers.find((row)=>row.id===customerId);
  const phones=db.products.filter((product)=>tracksUnits(product)&&product.active&&product.stock>0&&
    db.categories.some((category)=>category.id===product.category&&category.active));
  const units=db.stockUnits.filter((unit)=>unit.productId===productId&&unit.status==='In stock'&&/^\d{14,16}$/.test(unit.imei));
  const unit=units.find((row)=>row.id===unitId);
  const input:LeaseInput={price:readCents(price),service:readCents(service),downMode,down:readCents(down),rateBps:readCents(interest),months,start,firstDue};
  let quote: ReturnType<typeof quoteLease> | undefined;
  try { quote=quoteLease(input); } catch { /* The form can be completed in any field order. */ }
  const product=phones.find((row)=>row.id===productId);
  const priced=product&&pricingProduct(product,unit);
  const fixed=unit?.condition==='Used'&&!!unit.purchaseId;
  const DownInput = downMode === 'amount' ? MoneyInput : 'input';
  const belowMinimum=priced?.minimumPrice !== undefined && input.price < Math.round(priced.minimumPrice*100);
  const unapprovedReduction=!!account && account.role !== 'admin' && !!priced && input.price < Math.round(priced.unitPrice*100);
  const loss=!!unit&&input.price<Math.round(unit.costPrice*100);
  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    if (!posting||lock.current||belowMinimum||unapprovedReduction) return;
    if (!quote||!client||!unit||!confirmation||start>today||loss&&!lossReason.trim()) {
      setError(t('Check the lease terms and confirm the handover.'));return;
    }
    lock.current=true;setBusy(true);setError('');
    try { await onCreate({key,revision,entry:{...input,customerId,productId,unitId,method,...(loss&&{lossReason:lossReason.trim()})}}); }
    catch (failure) { setError(t(failure instanceof Error?failure.message:'Could not save changes in this browser.')); }
    finally {lock.current=false;setBusy(false);}
  };
  const close=()=>{if(!lock.current)onClose();};
  return <ModalBackdrop onClose={close}>
    <section className="repair-modal module-modal lease-modal" role="dialog" aria-modal="true" aria-labelledby="lease-form-title">
      <header className="modal-header"><h2 id="lease-form-title">{t('New lease')}</h2>
        <button className="icon-button" type="button" onClick={close} aria-label={t('Close')}><X size={20}/></button></header>
      <form className="module-form" onSubmit={submit} onChange={(event)=>{
        if ((event.target as HTMLElement).id!=='lease-confirm') setConfirmation(false);
      }}>
        <label>{t('Customer')}<select aria-label={t('Customer')} required value={customerId} onChange={(e)=>setCustomer(e.target.value)}>
          <option value="">{t('Select a customer')}</option>
          {db.customers.filter((row)=>row.active!==false).map((row)=><option key={row.id} value={row.id}>{row.name} · {row.phone||row.id}</option>)}
        </select></label>
        <p className="lease-contact">{client&&[client.phone,client.email].filter(Boolean).join(' · ')}</p>
        <label>{t('Phone model')}<select aria-label={t('Phone model')} required value={productId} onChange={(e)=>{
          setProduct(e.target.value);setUnit('');setPrice(String(phones.find((item)=>item.id===e.target.value)?.unitPrice??''));
        }}><option value="">{t('Select a phone')}</option>{phones.map((row)=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
        <label>{t('IMEI or serial number')}<select aria-label={t('IMEI or serial number')} required value={unitId} onChange={(event)=>{
          const next=units.find((row)=>row.id===event.target.value);setUnit(event.target.value);
          if(product&&(fixed||next?.purchaseId&&next.condition==='Used')) setPrice(String(pricingProduct(product,next).unitPrice??''));
        }}>
          <option value="">{t('Select an in-stock device')}</option>
          {units.map((row)=><option key={row.id} value={row.id}>{row.imei} {row.serialNumber&&'· '+row.serialNumber}</option>)}
        </select></label>
        <label>{t('Selling price (LKR)')}<MoneyInput required min="0.01" step="0.01" readOnly={fixed} value={price} onChange={(e)=>setPrice(e.target.value)}/></label>
        <label>{t('Service charge (LKR)')}<MoneyInput required min="0" step="0.01" value={service} onChange={(e)=>setService(e.target.value)}/></label>
        <label>{t('Down payment basis')}<select aria-label={t('Down payment basis')} value={downMode} onChange={(e)=>{setDownMode(e.target.value as LeaseInput['downMode']);setDown('');}}>
          <option value="percentage">{t('Percentage (%)')}</option><option value="amount">{t('Amount (LKR)')}</option>
        </select></label>
        <label>{t('Down payment value')}<DownInput required type="number" min="0" max={downMode==='percentage'?100:undefined} step="0.01" value={down} onChange={(e)=>setDown(e.target.value)}/></label>
        <label>{t('Monthly flat interest (%)')}<input required type="number" min="0" max="100" step="0.01" value={interest} onChange={(e)=>setInterest(e.target.value)}/></label>
        <label>{t('Installment period')}<select aria-label={t('Installment period')} value={months} onChange={(e)=>setMonths(Number(e.target.value) as LeaseInput['months'])}>
          <option value="6">{t('6 months')}</option><option value="12">{t('12 months')}</option>
        </select></label>
        <label>{t('Loan start date')}<input required type="date" max={today} value={start} onChange={(e)=>{
          const next=e.target.value;setStart(next);setFirstDue(next?leaseDueDate(next,1):'');
        }}/></label>
        <label>{t('First payment due date')}<input required type="date" value={firstDue} onChange={(e)=>setFirstDue(e.target.value)}/></label>
        <label>{t('Down payment method')}<select aria-label={t('Down payment method')} value={method} onChange={(e)=>setMethod(e.target.value as LeaseMethod)}>
          {leaseMethods.map((item)=><option key={item} value={item}>{t(item)}</option>)}
        </select></label>
        {belowMinimum && <p className="form-error form-wide" role="alert">{t('{name} is below its minimum selling price.',{name:product?.name ?? ''})}</p>}
        {unapprovedReduction && <p className="form-error form-wide" role="alert">{t('This discount is outside your assigned permissions.')}</p>}
        {loss&&<label className="form-wide">{t('Reason for below-cost sale')} · {money(unit!.costPrice)}
          <input required maxLength={240} value={lossReason} onChange={(e)=>setLossReason(e.target.value)}/></label>}
        {quote&&<section className="form-wide lease-quote" aria-label={t('Repayment schedule preview')}>
          <h3>{t('Repayment schedule preview')}</h3>
          <dl className="lease-terms">
            {(['Down payment','Remaining principal','Total interest','Monthly installment','Total payable'] as const).map((name,index)=>
              <div key={name}><dt>{t(name)}</dt><dd>{leaseMoney([quote.downCents,quote.principal,quote.interest,quote.schedule[0].amount,quote.total][index])}</dd></div>)}
          </dl>
          <ol className="lease-preview-schedule">{quote.schedule.map((item)=><li key={item.number}>{item.due} · {leaseMoney(item.amount)}</li>)}</ol>
        </section>}
        {posting ? <label className="checkbox-line form-wide"><input id="lease-confirm" type="checkbox" checked={confirmation}
          onChange={(e)=>setConfirmation(e.target.checked)}/>{t('Confirm terms, hand over the phone and mark the IMEI sold.')}</label>
          : <p className="form-wide">{t('Lease posting is disabled in this workspace.')}</p>}
        {error&&<p className="form-error form-wide" role="alert">{error}</p>}
        <footer className="modal-footer form-wide">
          <button className="secondary-button" type="button" onClick={close} disabled={busy}>{t('Cancel')}</button>
          <button className="primary-button" type="submit" disabled={belowMinimum||unapprovedReduction||!posting||busy||!quote||!confirmation}>{t('Confirm lease')}</button>
        </footer>
      </form>
    </section>
  </ModalBackdrop>;
}
