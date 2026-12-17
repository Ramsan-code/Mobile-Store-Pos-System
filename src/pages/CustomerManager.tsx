import { useAccess } from '../components/EmployeeAccess';
import { Link } from 'react-router-dom';
import { leaseReceipt,paymentMovement } from '../../shared/phone-leasing.mjs';
import RecordAction from '../components/RecordAction';
import { removalBlock } from '../../shared/record-removal.mjs';
import { audited } from '../repositories/shopSettings';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import { useState } from 'react';
import { Clock3, CreditCard, Pencil, Plus, Receipt, UserRound, X } from 'lucide-react';
import { HistoryControls, HistoryStatus } from '../components/HistoryControls';
import { useHistoryPage } from '../repositories/useHistoryPage';
import type { AtlasConnection } from '../repositories/atlasRepository';
import type { Customer, Database, PaymentRecord, SaleRecord } from '../types/database';
const money=(n:number)=>new Intl.NumberFormat('en-LK',{style:'currency',currency:'LKR',maximumFractionDigits:0}).format(n);
export default function CustomerManager({db,search,onSave,historyConnection,canManageLeases}:{canManageLeases?:boolean;db:Database;search:string;historyConnection?:AtlasConnection;onSave:(database:Database)=>Promise<void>}){
  const { t, label } = usePreferences();
  const grant = useAccess();

 const [editing,setEditing]=useState<Customer|null|undefined>(undefined);const[history,setHistory]=useState<Customer|null>(null);const[repay,setRepay]=useState<Customer|null>(null);
 const [message,setMessage]=useState('');
 const manageCustomer = async (customer: Customer, active?: boolean) => {
   const customers = active === undefined ? db.customers.filter((item) => item.id !== customer.id)
     : db.customers.map((item) => item.id === customer.id ? { ...item, active } : item);
   const action = active === undefined ? 'Customer deleted.' : active ? 'Customer restored.' : 'Customer archived.';
   await onSave(audited({ ...db, customers }, action, customer.id));
   setMessage(t(action));
 };
 const filtered=db.customers.filter(c=>`${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(search.toLowerCase()));
 const saveCustomer=async(customer:Customer)=>{await onSave({...db,customers:db.customers.some(c=>c.id===customer.id)?db.customers.map(c=>c.id===customer.id?customer:c):[customer,...db.customers]});setEditing(undefined);};
 const saveRepayment=async(customer:Customer,amount:number,method:PaymentRecord['method'])=>{const payment:PaymentRecord={id:`pay-${Date.now()}`,customerId:customer.id,amount,method,kind:'Credit repayment',receivedAt:new Date().toISOString()};await onSave({...db,customers:db.customers.map(c=>c.id===customer.id?{...c,outstanding:Math.max(0,Math.round(c.outstanding*100)-Math.round(amount*100))/100}:c),payments:[payment,...db.payments]});setRepay(null);};
 return <div className="page-content module-page"><div className="page-heading"><div><div className="eyebrow">{t("RELATIONSHIPS")} <span className="live-dot"/> {db.customers.length} {t("CUSTOMERS")}</div><h1>{label("Customers")}</h1><p>{t("Profiles, sale history, credit balances and repayments.")}</p></div>{grant('customers.edit') && <button className="primary-button" onClick={()=>setEditing(null)}><Plus size={16}/> {label("Add customer")}</button>}</div><div className="finance-stat-grid"><div className="finance-metric"><span className="finance-metric-icon blue"><UserRound size={18}/></span><small>{t("Customer records")}</small><strong>{db.customers.length}</strong></div><div className="finance-metric"><span className="finance-metric-icon amber"><CreditCard size={18}/></span><small>{t("Outstanding credit")}</small><strong>{money(db.customers.reduce((s,c)=>s+c.outstanding,0))}</strong></div><div className="finance-metric"><span className="finance-metric-icon green"><Receipt size={18}/></span><small>{t("Sales linked to customers")}</small><strong>{db.sales.filter(s=>s.customerId).length}</strong></div></div>
 {message && <p role="status">{message}</p>}
 <section className="panel table-panel"><div className="table-toolbar"><div><strong className="toolbar-title">{t("Customer directory")}</strong><p>{t("Search is shared with the top bar.")}</p></div><span className="result-count">{filtered.length} {t("customers")}</span></div><div className="table-wrap" tabIndex={0} role="region" aria-label={t("Scrollable table")}><table><thead><tr><th>{t("CUSTOMER")}</th><th>{t("PHONE")}</th><th>{t("EMAIL")}</th><th>{t("CREDIT LIMIT")}</th><th>{t("OUTSTANDING")}</th></tr></thead><tbody>{filtered.map(customer=><tr key={customer.id}><td className="record-cell"><div className="table-product"><div className="customer-avatar">{customer.name.split(' ').map(p=>p[0]).slice(0,2).join('')}</div><strong>{customer.name}{customer.active === false && <small className="barcode">{t("Archived")}</small>}</strong></div><div className="record-actions">{grant('customers.credit') && <button className="subtle-button" onClick={()=>setHistory(customer)}><Clock3 size={13}/> {t("History")}</button>}{canManageLeases&&<Link className="subtle-button" to={'/leases?customer='+encodeURIComponent(customer.id)}>
   {t("Customer leases")}</Link>}{grant('customers.pay')&&customer.outstanding>0&&<button className="subtle-button" onClick={()=>setRepay(customer)}><CreditCard size={13}/> {t("Repay")}</button>}{grant('customers.edit') && <button className="icon-button" aria-label={t('Edit {name}', { name: customer.name })} onClick={()=>setEditing(customer)}><Pencil size={24}/>{t("Edit")}</button>}
   {grant('customers.archive') && <RecordAction action={customer.active === false ? 'Restore' : 'Archive'} recordType="Customer" name={customer.name}
     details={customer.active === false ? 'This customer can be selected for new transactions again.' : 'This customer will be hidden for new sales, reloads and repairs. Their history is retained.'}
     blocked={customer.active !== false && customer.outstanding !== 0 ? 'Settle the outstanding balance before removing this customer.' : undefined}
     onConfirm={() => manageCustomer(customer, customer.active === false)}/>}
   {grant('customers.delete') && <RecordAction action="Delete" recordType="Customer" name={customer.name}
     details="Permanently delete this unused customer." blocked={removalBlock(db, 'customers', customer)}
     onConfirm={() => manageCustomer(customer)}/>}
   </div></td><td>{customer.phone}</td><td>{customer.email||'—'}</td><td>{grant('customers.credit') ? money(customer.creditLimit) : '—'}</td><td className={customer.outstanding?'orange-text price-cell':'price-cell'}>{grant('customers.credit') ? money(customer.outstanding) : '—'}</td></tr>)}</tbody></table>{filtered.length===0&&<div className="table-empty">{t("No customers match this search.")}</div>}</div></section>
 {editing!==undefined&&<CustomerForm customer={editing} onClose={()=>setEditing(undefined)} onSave={saveCustomer}/>}
 {repay&&<Repayment customer={repay} onClose={()=>setRepay(null)} onSave={(amount,method)=>saveRepayment(repay,amount,method)}/>}
 {history&&<HistoryModal customer={history} db={db} connection={historyConnection} onClose={()=>setHistory(null)}/>}
 </div>;
}
function CustomerForm({customer,onClose,onSave}:{customer:Customer|null;onClose:()=>void;onSave:(customer:Customer)=>Promise<void>}){
  const { t, label } = usePreferences();
  const grant = useAccess();
const[name,setName]=useState(customer?.name??'');const[phone,setPhone]=useState(customer?.phone??'');const[email,setEmail]=useState(customer?.email??'');const[address,setAddress]=useState(customer?.address??'');const[limit,setLimit]=useState(String(customer?.creditLimit??0));const[error,setError]=useState('');const submit=async(e:React.FormEvent)=>{e.preventDefault();const creditLimit=Number(limit);if(!Number.isInteger(creditLimit)||creditLimit<0){setError(t("Enter a valid credit limit."));return;}if (!name.trim() || !phone.trim()) { setError(t('Enter a customer name and phone number.')); return; }
try { await onSave({...customer,id:customer?.id??`cus-${Date.now()}`,name:name.trim(),phone:phone.trim(),email:email.trim(),creditLimit,outstanding:customer?.outstanding??0,address:address.trim()}); } catch {setError(t("Could not save changes in this browser."));}};return <Modal title={t(customer?'Edit customer':'Add customer')} onClose={onClose}><form className="module-form" onSubmit={submit}><label>{t("Name")}<input required value={name} onChange={e=>setName(e.target.value)}/></label><label>{t("Phone")}<input required value={phone} onChange={e=>setPhone(e.target.value)} placeholder={t("+94...")}/></label><label>{t("Email")}<input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>{t("Address")}<input value={address} onChange={e=>setAddress(e.target.value)}/></label><label>{t("Credit limit (LKR)")}<input type="number" min="0" step="1" readOnly={!grant('customers.credit')} value={limit} onChange={e=>setLimit(e.target.value)}/></label>{error&&<div className="form-error form-wide" role="alert">{error}</div>}<footer className="modal-footer form-wide"><button className="secondary-button" type="button" onClick={onClose}>{t("Cancel")}</button><button className="primary-button" type="submit">{label("Save customer")}</button></footer></form></Modal>}
function Repayment({customer,onClose,onSave}:{customer:Customer;onClose:()=>void;onSave:(amount:number,method:PaymentRecord['method'])=>Promise<void>}){
  const { t, label } = usePreferences();
const[amount,setAmount]=useState(String(customer.outstanding));const[method,setMethod]=useState<PaymentRecord['method']>('Cash');const[error,setError]=useState('');const submit=async(e:React.FormEvent)=>{e.preventDefault();const n=Number(amount);if(!Number.isSafeInteger(Math.round(n*100))||Math.abs(n*100-Math.round(n*100))>0.00001||n<=0||n>customer.outstanding){setError(t('Enter an amount between 1 and {amount}.', { amount: customer.outstanding }));return;}try { await onSave(n,method); } catch {setError(t("Could not save changes in this browser."));}};return <Modal title={t('Receive credit · {name}', { name: customer.name })} onClose={onClose}><form className="module-form" onSubmit={submit}><p className="form-wide credit-reminder">{t("Outstanding balance:")} <strong>{money(customer.outstanding)}</strong></p><label>{t("Amount (LKR)")}<input type="number" min="0.01" max={customer.outstanding} step="0.01" value={amount} onChange={e=>setAmount(e.target.value)}/></label><label>{t("Received by")}<select value={method} onChange={e=>setMethod(e.target.value as PaymentRecord['method'])}><option value={"Cash"}>{t("Cash")}</option><option value={"Card"}>{t("Card")}</option></select></label>{error&&<div className="form-error form-wide" role="alert">{error}</div>}<footer className="modal-footer form-wide"><button type="button" className="secondary-button" onClick={onClose}>{t("Cancel")}</button><button className="primary-button" type="submit">{label("Record repayment")}</button></footer></form></Modal>}
function HistoryModal({ customer, db, onClose, connection }: {
  customer: Customer; db: Database; onClose: () => void; connection?: AtlasConnection;
}) {
  const { t } = usePreferences();
  const [showPayments, setShowPayments] = useState(false);
  const sales = useHistoryPage<SaleRecord>(showPayments ? undefined : connection, 'sales', { customerId: customer.id }, db.revision);
  const payments = useHistoryPage<PaymentRecord>(showPayments ? connection : undefined, 'payments', { customerId: customer.id }, db.revision);
  const selectedPage = showPayments ? payments : sales;
  const localSales = connection ? [] : db.sales.filter((sale) => sale.customerId === customer.id ||
    (!sale.customerId && sale.customerName === customer.name));
  const rows = showPayments ? (connection?payments.records:db.payments.filter((row)=>row.customerId===customer.id)).map((payment) => ({
    id: payment.id, reference: payment.kind.startsWith('Lease ')?leaseReceipt(payment):payment.id, date: payment.receivedAt, amount: paymentMovement(payment),
  })) : (connection ? sales.records : localSales).map((sale) => ({
    id: sale.id, reference: sale.invoiceNumber, date: sale.soldAt, amount: sale.total,
  }));
  return <Modal title={t('Purchase history · {name}', { name: customer.name })} onClose={onClose}>
    <div className="history-content">
      <div className="credit-reminder">{t('Current outstanding:')} <strong>{money(customer.outstanding)}</strong></div>
      {<div className="period-switch">
        <button type="button" className={!showPayments ? 'selected' : ''} aria-pressed={!showPayments} onClick={() => setShowPayments(false)}>{t('Sales history')}</button>
        <button type="button" className={showPayments ? 'selected' : ''} aria-pressed={showPayments} onClick={() => setShowPayments(true)}>{t('Payment history')}</button>
      </div>}
      {rows.map((row) => <div className="customer-history-row" key={row.id}><span><strong>{row.reference}</strong>
        <small>{new Date(row.date).toLocaleDateString('en-LK', { timeZone: 'Asia/Colombo' })}</small></span>
        <strong>{money(row.amount)}</strong></div>)}
      {connection && <HistoryStatus {...selectedPage}/>}
      {rows.length === 0 && !selectedPage.loading && !selectedPage.error && <div className="table-empty">
        {t(showPayments ? 'No matching payments.' : 'No sales linked to this customer yet.')}</div>}
      {connection && <HistoryControls {...selectedPage}/>}
    </div>
    <footer className="modal-footer"><button type="button" className="secondary-button" onClick={onClose}>{t('Close')}</button></footer>
  </Modal>;
}
function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:React.ReactNode}){
  const { t } = usePreferences();
return <ModalBackdrop onClose={onClose}><section className="repair-modal module-modal" role="dialog" aria-modal="true"><header className="modal-header"><div><span className="eyebrow">{t("CUSTOMER MANAGEMENT")}</span><h2>{title}</h2></div><button className="icon-button" aria-label={t("Close")} onClick={onClose}><X size={18}/></button></header>{children}</section></ModalBackdrop>}
