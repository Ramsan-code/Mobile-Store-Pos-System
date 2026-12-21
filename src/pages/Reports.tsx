import { useAccess } from '../components/EmployeeAccess';
import { leaseIncome, paymentMovement } from '../../shared/phone-leasing.mjs';
import { usePreferences } from '../locales/Preferences';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ReportTable from '../components/ReportTable';
import SalesChart from '../components/SalesChart';
import { dayInColombo as dayKey, money } from '../utils/presentation';
import { CalendarDays, ChartNoAxesCombined, Download } from 'lucide-react';
import type { Database } from '../types/database';
import { calculateProfit, recordedCostOfGoods, repairCostsByDate } from '../utils/finance';
export default function Reports({db,excludePayroll,authenticated}:{db:Database;excludePayroll?:boolean;authenticated?:boolean}){
  const { t, label } = usePreferences();
  const grant = useAccess();
  const financial = grant('reports.financial');
  const showProfit = grant('reports.cost');

 const today=dayKey(new Date());const[period,setPeriod]=useState<'day'|'month'>('day');const[selected,setSelected]=useState(today);
 const start=period==='day'?selected:`${selected.slice(0,7)}-01`;const end=period==='day'?selected:`${selected.slice(0,7)}-31`;const inPeriod=(date:string)=>date>=start&&date<=end;
 const sales=db.sales.filter(s=>inPeriod(dayKey(s.soldAt)));const operating=db.expenses.filter(e=>inPeriod(e.date));const incomes=db.incomes.filter(e=>inPeriod(e.date));const payroll=db.salaryPayments.filter(p=>p.type==='Salary'&&inPeriod(p.date));const reloads=db.reloads.filter(r=>r.status==='Completed'&&inPeriod(dayKey(r.createdAt)));const repairs=db.repairs.filter(r=>r.amountPaid>0&&inPeriod(r.paidAt??r.receivedAt));const payments=db.payments.filter(p=>inPeriod(dayKey(p.receivedAt)));
 const repairLedger = useMemo(() => repairCostsByDate(db.repairs), [db.repairs]);
 const funding=leaseIncome(payments);
 const salesValue=sales.reduce((s,x)=>s+x.total,0);const cogs=recordedCostOfGoods(sales);const repairEarnings=repairs.reduce((s,r)=>s+r.amountPaid,0);const repairCosts=[...repairLedger].reduce((sum,[date,cost])=>sum+(inPeriod(date)?cost:0),0);const reloadProfit=reloads.reduce((s,r)=>s+r.profit,0);const incomeValue=incomes.reduce((s,x)=>s+x.amount,0)+(funding.service+funding.interest)/100;const operatingValue=operating.reduce((s,x)=>s+x.amount,0);const salaryValue=payroll.reduce((s,x)=>s+x.amount,0);const productProfit=salesValue-cogs;const net=productProfit+repairEarnings-repairCosts+reloadProfit+incomeValue-operatingValue-salaryValue;
 const received=payments.reduce((s,p)=>s+paymentMovement(p),0)+repairs.reduce((s,r)=>s+r.amountPaid,0)+incomes.reduce((s,x)=>s+x.amount,0)+reloads.filter(r=>r.paymentMethod!=='Credit').reduce((s,r)=>s+r.chargedAmount,0);
 const rows=useMemo(()=>{const keys=new Set<string>([...repairLedger.keys()].filter(inPeriod));sales.forEach(s=>keys.add(dayKey(s.soldAt)));operating.forEach(x=>keys.add(x.date));incomes.forEach(x=>keys.add(x.date));payroll.forEach(x=>keys.add(x.date));reloads.forEach(x=>keys.add(dayKey(x.createdAt)));repairs.forEach(x=>keys.add(x.paidAt??x.receivedAt));payments.forEach(x=>keys.add(dayKey(x.receivedAt)));if(period==='day')keys.add(selected);return [...keys].sort((a,b)=>b.localeCompare(a)).map(date=>{const daySales=sales.filter(s=>dayKey(s.soldAt)===date).reduce((s,x)=>s+x.total,0);const dayCogs=recordedCostOfGoods(sales.filter(s=>dayKey(s.soldAt)===date));const dayRepair=repairs.filter(r=>(r.paidAt??r.receivedAt)===date).reduce((s,r)=>s+r.amountPaid,0);const dayRepairCost=(repairLedger.get(date) ?? 0);const dayReload=reloads.filter(r=>dayKey(r.createdAt)===date).reduce((s,r)=>s+r.profit,0);const funded=leaseIncome(payments.filter(x=>dayKey(x.receivedAt)===date));const dayIncome=incomes.filter(x=>x.date===date).reduce((s,x)=>s+x.amount,0)+(funded.service+funded.interest)/100;const dayExpense=operating.filter(x=>x.date===date).reduce((s,x)=>s+x.amount,0);const daySalary=payroll.filter(x=>x.date===date).reduce((s,x)=>s+x.amount,0);const dayNet=daySales-dayCogs+dayRepair-dayRepairCost+dayReload+dayIncome-dayExpense-daySalary;return{date,sales:daySales,expenses:dayExpense+daySalary+dayRepairCost+reloads.filter(r=>dayKey(r.createdAt)===date).reduce((s,r)=>s+r.providerCost,0),reloadProfit:dayReload,repair:dayRepair,net:dayNet};});},[db.products,db.repairs,incomes,operating,payments,payroll,period,repairLedger,repairs,reloads,sales,selected]);
 const exportCsv=()=>{if (!financial || !showProfit) return;const csv=['Date,Sales,Expenses,Repair earnings,Reload profit,' + (excludePayroll ? 'Profit before payroll' : 'Net profit'),...rows.map(r=>`${r.date},${r.sales.toFixed(2)},${r.expenses.toFixed(2)},${r.repair.toFixed(2)},${r.reloadProfit.toFixed(2)},${r.net.toFixed(2)}`)].join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download=`mobile-store-${period}-report-${selected}.csv`;a.click();URL.revokeObjectURL(url);};
 const allTime=calculateProfit(db);
 return <div className="page-content module-page"><div className="page-heading"><div><div className="eyebrow">{t("BUSINESS PERFORMANCE")} <span className="live-dot"/></div><h1>{label("Reports")}</h1><strong>{db.settings.shopName}</strong><p>{t("Daily and monthly sales, expense and estimated profit summaries.")}</p></div>{financial && showProfit && grant('reports.export') && <button className="secondary-button" onClick={exportCsv}><Download size={15}/> {t("Export CSV")}</button>}</div><div className="period-toolbar"><div className="period-switch"><button className={period==='day'?'selected':''} onClick={()=>setPeriod('day')}>{t("Daily report")}</button><button className={period==='month'?'selected':''} onClick={()=>setPeriod('month')}>{t("Monthly report")}</button></div><label className="date-picker"><CalendarDays size={15}/><input aria-label={t(period === 'day' ? 'Report date' : 'Report month')} type={period==='day'?'date':'month'} value={period==='day'?selected:selected.slice(0,7)} onChange={e=>setSelected(period==='day'?e.target.value:`${e.target.value}-01`)}/></label></div>
 {financial ? <><div className="finance-stat-grid report-metrics"><div className="finance-metric"><span className="finance-metric-icon blue"><ChartNoAxesCombined size={18}/></span><small>{t("Sales revenue")}</small><strong>{money(salesValue)}</strong></div><div className="finance-metric"><span className="finance-metric-icon green"><span className="metric-letter">{t("R")}</span></span><small>{t("Money received")}</small><strong>{money(received)}</strong></div><div className="finance-metric"><span className="finance-metric-icon amber"><span className="metric-letter">−</span></span><small>{t("Expenses & costs")}</small><strong>{showProfit ? money(operatingValue+salaryValue+repairCosts+reloads.reduce((s,r)=>s+r.providerCost,0)) : '—'}</strong></div><div className="finance-metric"><span className={`finance-metric-icon ${net<0?'red':net>0?'green':'violet'}`}><span className="metric-letter">=</span></span><small>{t(excludePayroll ? "Estimated profit before payroll" : "Estimated net profit")}</small><strong className={net<0?'negative-money':net>0?'green-text':undefined}>{showProfit ? money(net) : '—'}</strong></div></div>
 {payments.some((payment)=>payment.components) && <p className="report-note">
   {t('Lease service charge collected')} {money(funding.service/100)} · {t('Lease interest collected')} {money(funding.interest/100)}
 </p>}
 <section className="panel dashboard-panel report-sales-chart">
   <div className="panel-heading"><div><h2>{t("Sales by day")}</h2><p>{t("Selected report period")}</p></div></div>
   <SalesChart points={[...rows].reverse().map((row) => ({ key: row.date, label: row.date.slice(8), amount: row.sales }))} />
 </section>
 <section className="panel report-panel"><div className="panel-heading"><div><h2>{t(period==='day'?'Daily summary':'Monthly summary')}</h2><p>{t("All figures use dates in Asia/Colombo · current all-time estimate")} {showProfit ? money(allTime.netProfit) : '—'}</p></div>{!authenticated && <span className="simulated-badge">{t("DEMO REPORT")}</span>}</div><div className="table-wrap" tabIndex={0} role="region" aria-label={t("Scrollable table")}><table><thead><tr><th>{t("DATE")}</th><th>{t("SALES")}</th><th>{t("EXPENSES & COSTS")}</th><th>{t("REPAIR EARNINGS")}</th><th>{t("RELOAD PROFIT")}</th><th>{t(excludePayroll ? "Profit before payroll" : "NET PROFIT")}</th></tr></thead><tbody>{rows.map(r=><tr key={r.date}><td>{new Date(`${r.date}T12:00:00`).toLocaleDateString('en-LK',{timeZone:'Asia/Colombo',dateStyle:'medium'})}</td><td>{money(r.sales)}</td><td>{showProfit ? money(r.expenses) : '—'}</td><td>{money(r.repair)}</td><td>{money(r.reloadProfit)}</td><td className={r.net<0?'negative-money':r.net>0?'green-text':''}>{showProfit ? money(r.net) : '—'}</td></tr>)}</tbody></table>{rows.length===0&&<div className="table-empty">{t("No activity recorded for this period.")}</div>}</div></section><p className="report-note">{t(excludePayroll ? "Manager reports exclude payroll." : authenticated ? "Legacy sales and repair records may have incomplete cost or payment details." : "Net profit is a demo estimate. Seed sale records without item lines have no cost of goods sold, and legacy repair payments use their received date unless a payment date was recorded.")}</p>
 </> : <p role="status">{t('Financial totals are restricted.')}</p>}
 {(grant('page.inventory') || grant('customers.credit')) && <section className="panel dashboard-panel report-snapshot">
   <div className="panel-heading"><div><h2>{t("Current inventory and credit")}</h2><p>{t("Live balances across all records")}</p></div></div>
   <div className="dashboard-quick">
     {grant('page.inventory') && <Link to="/inventory">{t("Inventory")} <strong>{db.products.filter((product) => product.stock <= product.lowStockAt).length} {t("low-stock products")}</strong></Link>}
     {grant('customers.credit') && <Link to="/customers">{t("Customer credit")} <strong>{money(db.customers.reduce((total, customer) => total + customer.outstanding, 0))} {t("outstanding")}</strong></Link>}
   </div>
 </section>}
 <div className="report-details">
   {(grant('page.inventory') || grant('page.products')) && <ReportTable title={t("Inventory levels")} columns={['Product', 'SKU', 'In stock', 'Reorder threshold', 'Status']}
     rows={db.products.map((product) => ({
       id: product.id,
       cells: [product.name, product.sku, product.stock, product.lowStockAt, t(product.stock === 0 ? 'Out of stock' : product.stock <= product.lowStockAt ? 'Low stock' : 'In stock')],
     }))} empty={t("No products recorded.")} />}
   {grant('customers.credit') && <ReportTable title={t("Outstanding customer credit")} columns={['Customer', 'Credit limit', 'Outstanding']}
     rows={db.customers.filter((customer) => customer.outstanding > 0).map((customer) => ({
       id: customer.id, cells: [customer.name, money(customer.creditLimit), money(customer.outstanding)],
     }))} empty={t("No outstanding customer credit.")} />}
   {financial && <ReportTable title={t("Repair receipts in period")} columns={['Ticket', 'Device', 'Payment date', 'Received']}
     rows={repairs.map((repair) => ({ id: repair.id, cells: [repair.ticketNumber, repair.device, repair.paidAt ?? repair.receivedAt, money(repair.amountPaid)] }))}
     empty={t("No repair receipts recorded in this period.")} />}
   {financial && <ReportTable title={t("Completed reloads in period")} columns={['Reference', 'Provider', 'Date', 'Charged', 'Profit']}
     rows={reloads.map((reload) => ({
       id: reload.id, cells: [reload.reference, reload.provider, dayKey(reload.createdAt), money(reload.chargedAmount), money(reload.profit)],
     }))} empty={t("No simulated reloads recorded in this period.")} />}
 </div></div>;
}
