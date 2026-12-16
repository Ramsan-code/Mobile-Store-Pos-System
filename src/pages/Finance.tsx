import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Banknote, CalendarDays, CircleDollarSign, Plus, Receipt, TrendingUp, X } from 'lucide-react';
import type { Database, ExpenseRecord, IncomeRecord } from '../types/database';
import { dayInColombo } from '../utils/presentation';
import { calculateProfit, repairCostsByDate } from '../utils/finance';

type EntryType = 'income' | 'expense';
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());
const money = (value: number) => new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);

export default function Finance({ db, onSave }: { db: Database; onSave: (database: Database) => Promise<void> }) {
  const { t, label } = usePreferences();

  const [period, setPeriod] = useState<'day'|'month'>('day');
  const [entryType, setEntryType] = useState<EntryType|null>(null);
  const [selectedDate, setSelectedDate] = useState(today());
  const allProfit = calculateProfit(db);
  const inPeriod = (date: string) => period === 'day' ? date === selectedDate : date.slice(0,7) === selectedDate.slice(0,7);
  const incomes = db.incomes.filter((entry) => inPeriod(entry.date)).sort((a,b)=>b.date.localeCompare(a.date));
  const expenses = db.expenses.filter((entry) => inPeriod(entry.date)).sort((a,b)=>b.date.localeCompare(a.date));
  const received = db.payments.filter((payment) => inPeriod(dayInColombo(payment.receivedAt))).reduce((sum,payment)=>sum+payment.amount,0)
    + db.repairs.filter(repair=>repair.amountPaid>0 && inPeriod(repair.paidAt??repair.receivedAt)).reduce((sum,repair)=>sum+repair.amountPaid,0) + incomes.reduce((sum,entry)=>sum+entry.amount,0)
    + db.reloads.filter((reload)=>reload.status==='Completed' && reload.paymentMethod!=='Credit' && inPeriod(dayInColombo(reload.createdAt))).reduce((sum,reload)=>sum+reload.chargedAmount,0);
  const periodExpenses = expenses.reduce((sum,entry)=>sum+entry.amount,0)
    + db.salaryPayments.filter((payment)=>payment.type==='Salary' && inPeriod(payment.date)).reduce((sum,payment)=>sum+payment.amount,0)
    + [...repairCostsByDate(db.repairs)].reduce((sum,[date,cost])=>sum+(inPeriod(date)?cost:0),0)
    + db.reloads.filter((reload)=>reload.status==='Completed' && inPeriod(dayInColombo(reload.createdAt))).reduce((sum,reload)=>sum+reload.providerCost,0);
  const saveEntry = async (entry: ExpenseRecord|IncomeRecord, type: EntryType) => {
    await onSave(type === 'income' ? {...db, incomes:[entry as IncomeRecord,...db.incomes]} : {...db, expenses:[entry as ExpenseRecord,...db.expenses]});
    setEntryType(null);
  };
  const monthLabel = useMemo(() => new Intl.DateTimeFormat('en-LK',{month:'long',year:'numeric',timeZone:'Asia/Colombo'}).format(new Date(`${selectedDate}T12:00:00`)),[selectedDate]);
  return <div className="page-content module-page"><div className="page-heading"><div><div className="eyebrow">{t("MONEY & PERFORMANCE")} <span className="live-dot"/></div><h1>{label("Finance")}</h1><p>{t("Track daily cash flow, operating costs and estimated business profit.")}</p></div><div className="finance-actions"><button className="secondary-button" onClick={()=>setEntryType('income')}><Plus size={15}/> {t("Add income")}</button><button className="primary-button" onClick={()=>setEntryType('expense')}><Plus size={15}/> {label("Add expense")}</button></div></div>
    <div className="period-toolbar"><div className="period-switch"><button className={period==='day'?'selected':''} onClick={()=>setPeriod('day')}>{t("Daily")}</button><button className={period==='month'?'selected':''} onClick={()=>setPeriod('month')}>{t("Monthly")}</button></div>{period==='day'?<label className="date-picker"><CalendarDays size={15}/><input type="date" aria-label={t("Select a date")} value={selectedDate} onChange={(event)=>setSelectedDate(event.target.value)}/></label>:<strong className="period-name">{monthLabel}</strong>}</div>
    <div className="finance-stat-grid"><Metric icon={<Banknote size={18}/>} label={period==='day'?'Money received today':'Money received this month'} value={money(received)} tone="green"/><Metric icon={<ArrowDownRight size={18}/>} label={period==='day'?'Recorded outflow':'Recorded outflow this month'} value={money(periodExpenses)} tone="amber"/><Metric icon={<TrendingUp size={18}/>} label="Estimated net profit (all records)" value={money(allProfit.netProfit)} tone={allProfit.netProfit<0?'red':'blue'}/><Metric icon={<CircleDollarSign size={18}/>} label="Gross product profit (all records)" value={money(allProfit.productGrossProfit)} tone="violet"/></div>
    <div className="finance-breakdown panel"><div className="panel-heading"><div><h2>{t("Profit calculation")}</h2><p>{t("Calculated from current demo records; credit sales are revenue, not cash received.")}</p></div><span className="simulated-badge">{t("DEMO ESTIMATE")}</span></div><div className="profit-rows"><ProfitRow label="Product sales" value={allProfit.salesRevenue}/><ProfitRow label="Cost of goods sold" value={-allProfit.costOfGoodsSold}/><ProfitRow label="Repair payments received" value={allProfit.repairRevenue}/><ProfitRow label="Repair actual costs" value={-allProfit.repairCost}/><ProfitRow label="Mobile reload profit" value={allProfit.reloadProfit}/><ProfitRow label="Other income" value={allProfit.otherIncome}/><ProfitRow label="Operating expenses" value={-allProfit.operatingExpenses}/><ProfitRow label="Salary paid" value={-allProfit.salaryExpenses}/><ProfitRow label="Estimated net profit" value={allProfit.netProfit} total/></div></div>
    <div className="finance-ledgers"><Ledger title="Income" icon={<ArrowUpRight size={17}/>} entries={incomes} onAdd={()=>setEntryType('income')}/><Ledger title="Expenses" icon={<ArrowDownRight size={17}/>} entries={expenses} onAdd={()=>setEntryType('expense')}/></div>
    {entryType&&<EntryForm type={entryType} date={selectedDate} onClose={()=>setEntryType(null)} onSave={saveEntry}/>}
  </div>;
}

function Metric({icon,label,value,tone}:{icon:React.ReactNode;label:string;value:string;tone:string}){const { t } = usePreferences(); return <section className="finance-metric"><span className={`finance-metric-icon ${tone}`}>{icon}</span><small>{t(label)}</small><strong>{value}</strong></section>}
function ProfitRow({label,value,total}:{label:string;value:number;total?:boolean}){const { t } = usePreferences(); return <div className={`profit-row ${total?'profit-total':''}`}><span>{t(label)}</span><strong className={value<0?'negative-money':value>0&&total?'green-text':''}>{money(value)}</strong></div>}
function Ledger({title,icon,entries,onAdd}:{title:string;icon:React.ReactNode;entries:(ExpenseRecord|IncomeRecord)[];onAdd:()=>void}){
  const { t } = usePreferences();
return <section className="panel ledger-panel"><div className="panel-heading"><div className="ledger-title">{icon}<div><h2>{t(title)}</h2><p>{t("Entries in the selected period")}</p></div></div><button className="subtle-button" onClick={onAdd}><Plus size={13}/> {t("Add")}</button></div><div className="ledger-list">{entries.map((entry)=><div className="ledger-row" key={entry.id}><span className="ledger-date">{entry.date}</span><span className="ledger-description"><strong>{entry.description}</strong><small>{entry.category} · {t(entry.paymentMethod)}</small></span><strong>{money(entry.amount)}</strong></div>)}{entries.length===0&&<div className="table-empty">{t(title === "Income" ? "No income recorded for this period." : "No expenses recorded for this period.")}</div>}</div></section>}
function EntryForm({type,date,onClose,onSave}:{type:EntryType;date:string;onClose:()=>void;onSave:(entry:ExpenseRecord|IncomeRecord,type:EntryType)=>Promise<void>}){
  const { t, label } = usePreferences();

  const [entryDate,setEntryDate]=useState(date);const [category,setCategory]=useState(type==='income'?'Other income':'Utilities');const [description,setDescription]=useState('');const [amount,setAmount]=useState('');const [paymentMethod,setPaymentMethod]=useState<ExpenseRecord['paymentMethod']>('Cash');const [error,setError]=useState('');
  const submit=async(event:React.FormEvent<HTMLFormElement>)=>{event.preventDefault();const n=Number(amount);if(!Number.isInteger(n)||n<=0){setError(t("Enter a positive whole LKR amount."));return;}const shared={id:`${type==='income'?'inc':'exp'}-${Date.now()}`,date:entryDate,category,description:description.trim(),amount:n,paymentMethod};if(!shared.description){setError(t("Add a short description."));return;}try {await onSave(shared,type);} catch {setError(t("Could not save changes in this browser."));}};
  return <ModalBackdrop onClose={onClose}><section className="repair-modal module-modal" role="dialog" aria-modal="true" aria-labelledby="entry-title"><header className="modal-header"><div><span className="eyebrow">{t("FINANCE ENTRY")}</span><h2 id="entry-title">{t(type === "income" ? "Record income" : "Record expense")}</h2><p>{t("Record an income or operating expense.")}</p></div><button className="icon-button" onClick={onClose} aria-label={t("Close")}><X size={19}/></button></header><form className="module-form" onSubmit={submit}><label>{t("Date")}<input required type="date" value={entryDate} onChange={(event)=>setEntryDate(event.target.value)}/></label><label>{t("Category")}<input required value={category} onChange={(event)=>setCategory(event.target.value)} placeholder={t("e.g. Rent, service income")}/></label><label className="form-wide">{t("Description")}<input required value={description} onChange={(event)=>setDescription(event.target.value)} placeholder={t("What was this for?")}/></label><label>{t("Amount (LKR)")}<input required min="1" step="1" type="number" value={amount} onChange={(event)=>setAmount(event.target.value)}/></label><label>{t("Payment method")}<select value={paymentMethod} onChange={(event)=>setPaymentMethod(event.target.value as ExpenseRecord['paymentMethod'])}><option value={"Cash"}>{t("Cash")}</option><option value={"Card"}>{t("Card")}</option><option value={"Bank transfer"}>{t("Bank transfer")}</option></select></label>{error&&<div className="form-error form-wide" role="alert">{error}</div>}<footer className="modal-footer form-wide"><button type="button" className="secondary-button" onClick={onClose}>{t("Cancel")}</button><button className="primary-button" type="submit"><Receipt size={15}/> {label("Save")}</button></footer></form></section></ModalBackdrop>;
}
