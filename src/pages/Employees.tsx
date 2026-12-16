import RecordAction from '../components/RecordAction';
import { audited, validPhone } from '../repositories/shopSettings';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import { useState } from 'react';
import { BadgeDollarSign, CalendarDays, Pencil, Plus, UserRound, X } from 'lucide-react';
import type { Database, Employee, SalaryPayment } from '../types/database';

const dateToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Colombo'}).format(new Date());
const money=(n:number)=>new Intl.NumberFormat('en-LK',{style:'currency',currency:'LKR',maximumFractionDigits:0}).format(n);

function advanceBalances(payments: SalaryPayment[]) {
  // New records are prepended. Process same-date entries in their original entry order.
  const chronological = [...payments].reverse().sort((a, b) => a.date.localeCompare(b.date));
  const balances = new Map<string, number>();
  for (const payment of chronological) {
    if (payment.type === 'Salary') continue;
    const outstanding = balances.get(payment.employeeId) ?? 0;
    const change = payment.type === 'Advance' ? payment.amount : -payment.amount;
    balances.set(payment.employeeId, Math.max(0, outstanding + change));
  }
  return balances;
}

export default function Employees({db,onSave}:{db:Database;onSave:(database:Database)=>Promise<void>}){
  const { t, label } = usePreferences();

 const [employeeModal,setEmployeeModal]=useState<Employee|null|undefined>(undefined);const [paymentEmployee,setPaymentEmployee]=useState<Employee|null>(null);const [month,setMonth]=useState(dateToday().slice(0,7));
 const [message,setMessage]=useState('');
 const active=db.employees.filter(e=>e.active);const payroll=active.reduce((sum,e)=>sum+e.monthlySalary,0);const paidThisMonth=db.salaryPayments.filter(p=>p.type==='Salary'&&p.date.slice(0,7)===month).reduce((sum,p)=>sum+p.amount,0);
 const advances = advanceBalances(db.salaryPayments);
 const saveEmployee=async(employee:Employee)=>{await onSave(audited({...db,employees:db.employees.some(e=>e.id===employee.id)?db.employees.map(e=>e.id===employee.id?employee:e):[employee,...db.employees]}, "Employee saved", employee.id));setEmployeeModal(undefined);};
 const pay=async(payment:SalaryPayment)=>{await onSave({...db,salaryPayments:[payment,...db.salaryPayments]});setPaymentEmployee(null);};
 return <div className="page-content module-page"><div className="page-heading"><div><div className="eyebrow">{t("TEAM & PAYROLL")} <span className="live-dot"/></div><h1>{label("Employees")}</h1><p>{t("Manage staff profiles, monthly salaries and salary advances.")}</p></div><button className="primary-button" onClick={()=>setEmployeeModal(null)}><Plus size={16}/> {label("Add employee")}</button></div>
 <div className="employee-stat-grid"><div className="finance-metric"><span className="finance-metric-icon blue"><UserRound size={18}/></span><small>{t("Active employees")}</small><strong>{active.length}</strong></div><div className="finance-metric"><span className="finance-metric-icon violet"><BadgeDollarSign size={18}/></span><small>{t("Monthly payroll")}</small><strong>{money(payroll)}</strong></div><div className="finance-metric"><span className="finance-metric-icon green"><CalendarDays size={18}/></span><small>{t("Salary paid this month")}</small><strong>{money(paidThisMonth)}</strong></div></div>
 {message && <p role="status">{message}</p>}
 <section className="panel employee-panel"><div className="panel-heading"><div><h2>{t("Team directory")}</h2><p>{t("Employee records and salary actions")}</p></div><label className="date-picker"><CalendarDays size={15}/><input type="month" aria-label={t("Select a month")} value={month} onChange={e=>setMonth(e.target.value)}/></label></div><div className="table-wrap" tabIndex={0} role="region" aria-label={t("Scrollable table")}><table><thead><tr><th>{t("EMPLOYEE")}</th><th>{t("POSITION")}</th><th>{t("PHONE")}</th><th>{t("STARTED")}</th><th>{t("MONTHLY SALARY")}</th><th>{t("ADVANCE BALANCE")}</th></tr></thead><tbody>{db.employees.map(employee=><tr key={employee.id}><td className="record-cell"><div className="table-product"><div className="customer-avatar">{employee.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</div><strong>{employee.name}<small className="barcode">{employee.id} · {t(employee.active ? "Active" : "Inactive")}</small></strong></div><div className="record-actions"><button className="subtle-button" onClick={()=>setPaymentEmployee(employee)}><BadgeDollarSign size={13}/> {t("Pay")}</button><button className="icon-button" aria-label={t('Edit {name}', { name: employee.name })} onClick={()=>setEmployeeModal(employee)}><Pencil size={24}/>{t("Edit")}</button>
   <RecordAction action={employee.active ? 'Archive' : 'Restore'} recordType="Employee" name={employee.name}
     details={employee.active ? 'This employee will leave the active payroll list. Salary, advances and login access are retained.'
       : 'This employee will return to the active payroll list.'}
     onConfirm={async () => {
       const action = employee.active ? 'Employee archived.' : 'Employee restored.';
       await onSave(audited({ ...db, employees: db.employees.map((item) => item.id === employee.id ? { ...item, active: !item.active } : item) }, action, employee.id));
       setMessage(t(action));
     }}/>
   </div></td><td>{employee.position}</td><td>{employee.phone}</td><td>{employee.startDate}</td><td className="price-cell">{money(employee.monthlySalary)}</td><td>{money(advances.get(employee.id)??0)}</td></tr>)}</tbody></table>{db.employees.length===0&&<div className="table-empty">{t("No employees added yet.")}</div>}</div></section>
 <section className="panel salary-history"><div className="panel-heading"><div><h2>{t("Recent salary activity")}</h2><p>{t("Salary, advance and repayment records")}</p></div></div><div className="table-wrap" tabIndex={0} role="region" aria-label={t("Scrollable table")}><table><thead><tr><th>{t("DATE")}</th><th>{t("EMPLOYEE")}</th><th>{t("TYPE")}</th><th>{t("NOTE")}</th><th>{t("AMOUNT")}</th></tr></thead><tbody>{[...db.salaryPayments].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).map(p=><tr key={p.id}><td>{p.date}</td><td>{p.employeeName}</td><td><span className={`status ${p.type==='Salary'?'status-green':p.type==='Advance'?'status-amber':'status-blue'}`}><i/>{t(p.type)}</span></td><td>{p.note}</td><td className="price-cell">{money(p.amount)}</td></tr>)}</tbody></table>{db.salaryPayments.length===0&&<div className="table-empty">{t("No salary records yet.")}</div>}</div></section>
 {employeeModal!==undefined&&<EmployeeForm employee={employeeModal} onClose={()=>setEmployeeModal(undefined)} onSave={saveEmployee}/>}
 {paymentEmployee&&<PaymentForm employee={paymentEmployee} onClose={()=>setPaymentEmployee(null)} onSave={pay}/>}
 </div>;
}
function EmployeeForm({employee,onClose,onSave}:{employee:Employee|null;onClose:()=>void;onSave:(e:Employee)=>Promise<void>}){
  const { t, label } = usePreferences();
const [name,setName]=useState(employee?.name??'');const[phone,setPhone]=useState(employee?.phone??'');const[email,setEmail]=useState(employee?.email??'');const[position,setPosition]=useState(employee?.position??'');const[salary,setSalary]=useState(employee?String(employee.monthlySalary):'');const[start,setStart]=useState(employee?.startDate??dateToday());const[active,setActive]=useState(employee?.active??true);const[error,setError]=useState('');const submit=async(e:React.FormEvent)=>{e.preventDefault();const n=Number(salary);if(!Number.isInteger(n)||n<0){setError(t("Enter a valid monthly salary."));return;}if (!name.trim() || !position.trim() || (phone.trim() && !validPhone(phone))) { setError(t('Enter a name, position and valid phone number.')); return; }
try { await onSave({id:employee?.id??`emp-${Date.now()}`,name:name.trim(),phone:phone.trim(),position:position.trim(),email:email.trim(),monthlySalary:n,startDate:start,active}); } catch {setError(t('Could not save changes in this browser.'));}};return <Modal title={t(employee?'Edit employee':'Add employee')} onClose={onClose}><form className="module-form" onSubmit={submit}><label>{t("Name")}<input required value={name} onChange={e=>setName(e.target.value)}/></label><label>{t("Phone")}<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder={t("+94...")}/></label><label>{t("Email")}<input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>{t("Position")}<input required value={position} onChange={e=>setPosition(e.target.value)}/></label><label>{t("Monthly salary (LKR)")}<input type="number" min="0" step="1" required value={salary} onChange={e=>setSalary(e.target.value)}/></label><label>{t("Start date")}<input type="date" required value={start} onChange={e=>setStart(e.target.value)}/></label><label className="checkbox-line"><input type="checkbox" checked={active} disabled={!!employee} onChange={e=>setActive(e.target.checked)}/> {t("Active employee")}</label>{error&&<div className="form-error form-wide" role="alert">{error}</div>}<footer className="modal-footer form-wide"><button type="button" className="secondary-button" onClick={onClose}>{t("Cancel")}</button><button className="primary-button" type="submit">{label("Save employee")}</button></footer></form></Modal>}
function PaymentForm({employee,onClose,onSave}:{employee:Employee;onClose:()=>void;onSave:(p:SalaryPayment)=>Promise<void>}){
  const { t, label } = usePreferences();
const[type,setType]=useState<SalaryPayment['type']>('Salary');const[amount,setAmount]=useState(String(employee.monthlySalary));const[date,setDate]=useState(dateToday());const[note,setNote]=useState('');const[error,setError]=useState('');const submit=async(e:React.FormEvent)=>{e.preventDefault();const n=Number(amount);if(!Number.isInteger(n)||n<=0){setError(t("Enter a positive whole LKR amount."));return;}try { await onSave({id:`sal-${Date.now()}`,employeeId:employee.id,employeeName:employee.name,type,amount:n,date,note:note.trim()}); } catch {setError(t("Could not save changes in this browser."));}};return <Modal title={t('Record payment · {name}', { name: employee.name })} onClose={onClose}><form className="module-form" onSubmit={submit}><label>{t("Payment type")}<select value={type} onChange={e=>setType(e.target.value as SalaryPayment['type'])}><option value={"Salary"}>{t("Salary")}</option><option value={"Advance"}>{t("Advance")}</option><option value={"Advance repayment"}>{t("Advance repayment")}</option></select></label><label>{t("Amount (LKR)")}<input type="number" min="1" step="1" required value={amount} onChange={e=>setAmount(e.target.value)}/></label><label>{t("Date")}<input type="date" required value={date} onChange={e=>setDate(e.target.value)}/></label><label>{t("Note")}<input value={note} onChange={e=>setNote(e.target.value)} placeholder={t("Optional note")}/></label>{error&&<div className="form-error form-wide" role="alert">{error}</div>}<footer className="modal-footer form-wide"><button type="button" className="secondary-button" onClick={onClose}>{t("Cancel")}</button><button className="primary-button" type="submit">{label("Save payment")}</button></footer></form></Modal>}
function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:React.ReactNode}){
  const { t } = usePreferences();
return <ModalBackdrop onClose={onClose}><section className="repair-modal module-modal" role="dialog" aria-modal="true"><header className="modal-header"><div><span className="eyebrow">{t("EMPLOYEE MANAGEMENT")}</span><h2>{title}</h2></div><button className="icon-button" aria-label={t("Close")} onClick={onClose}><X size={18}/></button></header>{children}</section></ModalBackdrop>}
