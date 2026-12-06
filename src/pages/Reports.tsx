import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ReportTable from '../components/ReportTable';
import SalesChart from '../components/SalesChart';
import { dayInColombo as dayKey, money } from '../utils/presentation';
import { CalendarDays, ChartNoAxesCombined, Download } from 'lucide-react';
import type { Database } from '../types/database';
import { calculateProfit } from '../utils/finance';
export default function Reports({db}:{db:Database}){
 const today=dayKey(new Date());const[period,setPeriod]=useState<'day'|'month'>('day');const[selected,setSelected]=useState(today);
 const start=period==='day'?selected:`${selected.slice(0,7)}-01`;const end=period==='day'?selected:`${selected.slice(0,7)}-31`;const inPeriod=(date:string)=>date>=start&&date<=end;
 const sales=db.sales.filter(s=>inPeriod(dayKey(s.soldAt)));const operating=db.expenses.filter(e=>inPeriod(e.date));const incomes=db.incomes.filter(e=>inPeriod(e.date));const payroll=db.salaryPayments.filter(p=>p.type==='Salary'&&inPeriod(p.date));const reloads=db.reloads.filter(r=>r.status==='Completed'&&inPeriod(dayKey(r.createdAt)));const repairs=db.repairs.filter(r=>r.amountPaid>0&&inPeriod(r.paidAt??r.receivedAt));const payments=db.payments.filter(p=>inPeriod(dayKey(p.receivedAt)));
 const salesValue=sales.reduce((s,x)=>s+x.total,0);const cogs=sales.reduce((s,sale)=>s+(sale.items??[]).reduce((v,item)=>v+(item.unitCost??db.products.find(p=>p.id===item.productId)?.costPrice??0)*item.quantity,0),0);const repairEarnings=repairs.reduce((s,r)=>s+r.amountPaid,0);const repairCosts=db.repairs.filter(r=>inPeriod(r.paidAt??r.receivedAt)).reduce((s,r)=>s+r.actualCost,0);const reloadProfit=reloads.reduce((s,r)=>s+r.profit,0);const incomeValue=incomes.reduce((s,x)=>s+x.amount,0);const operatingValue=operating.reduce((s,x)=>s+x.amount,0);const salaryValue=payroll.reduce((s,x)=>s+x.amount,0);const productProfit=salesValue-cogs;const net=productProfit+repairEarnings-repairCosts+reloadProfit+incomeValue-operatingValue-salaryValue;
 const received=payments.reduce((s,p)=>s+p.amount,0)+repairs.reduce((s,r)=>s+r.amountPaid,0)+incomes.reduce((s,x)=>s+x.amount,0)+reloads.filter(r=>r.paymentMethod!=='Credit').reduce((s,r)=>s+r.chargedAmount,0);
 const rows=useMemo(()=>{const keys=new Set<string>();sales.forEach(s=>keys.add(dayKey(s.soldAt)));operating.forEach(x=>keys.add(x.date));incomes.forEach(x=>keys.add(x.date));payroll.forEach(x=>keys.add(x.date));reloads.forEach(x=>keys.add(dayKey(x.createdAt)));repairs.forEach(x=>keys.add(x.paidAt??x.receivedAt));payments.forEach(x=>keys.add(dayKey(x.receivedAt)));if(period==='day')keys.add(selected);return [...keys].sort((a,b)=>b.localeCompare(a)).map(date=>{const daySales=sales.filter(s=>dayKey(s.soldAt)===date).reduce((s,x)=>s+x.total,0);const dayCogs=sales.filter(s=>dayKey(s.soldAt)===date).reduce((s,sale)=>s+(sale.items??[]).reduce((v,item)=>v+(item.unitCost??db.products.find(p=>p.id===item.productId)?.costPrice??0)*item.quantity,0),0);const dayRepair=repairs.filter(r=>(r.paidAt??r.receivedAt)===date).reduce((s,r)=>s+r.amountPaid,0);const dayRepairCost=db.repairs.filter(r=>(r.paidAt??r.receivedAt)===date).reduce((s,r)=>s+r.actualCost,0);const dayReload=reloads.filter(r=>dayKey(r.createdAt)===date).reduce((s,r)=>s+r.profit,0);const dayIncome=incomes.filter(x=>x.date===date).reduce((s,x)=>s+x.amount,0);const dayExpense=operating.filter(x=>x.date===date).reduce((s,x)=>s+x.amount,0);const daySalary=payroll.filter(x=>x.date===date).reduce((s,x)=>s+x.amount,0);const dayNet=daySales-dayCogs+dayRepair-dayRepairCost+dayReload+dayIncome-dayExpense-daySalary;return{date,sales:daySales,expenses:dayExpense+daySalary+dayRepairCost+reloads.filter(r=>dayKey(r.createdAt)===date).reduce((s,r)=>s+r.providerCost,0),reloadProfit:dayReload,repair:dayRepair,net:dayNet};});},[db.products,db.repairs,incomes,operating,payments,payroll,period,repairs,reloads,sales,selected]);
 const exportCsv=()=>{const csv=['Date,Sales,Expenses,Repair earnings,Reload profit,Net profit',...rows.map(r=>`${r.date},${r.sales},${r.expenses},${r.repair},${r.reloadProfit},${r.net}`)].join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download=`mobile-store-${period}-report-${selected}.csv`;a.click();URL.revokeObjectURL(url);};
 const allTime=calculateProfit(db);
 return <div className="page-content module-page"><div className="page-heading"><div><div className="eyebrow">BUSINESS PERFORMANCE <span className="live-dot"/></div><h1>Reports</h1><p>Daily and monthly sales, expense and estimated profit summaries.</p></div><button className="secondary-button" onClick={exportCsv}><Download size={15}/> Export CSV</button></div><div className="period-toolbar"><div className="period-switch"><button className={period==='day'?'selected':''} onClick={()=>setPeriod('day')}>Daily report</button><button className={period==='month'?'selected':''} onClick={()=>setPeriod('month')}>Monthly report</button></div><label className="date-picker"><CalendarDays size={15}/><input aria-label={period === 'day' ? 'Report date' : 'Report month'} type={period==='day'?'date':'month'} value={period==='day'?selected:selected.slice(0,7)} onChange={e=>setSelected(period==='day'?e.target.value:`${e.target.value}-01`)}/></label></div>
 <div className="finance-stat-grid report-metrics"><div className="finance-metric"><span className="finance-metric-icon blue"><ChartNoAxesCombined size={18}/></span><small>Sales revenue</small><strong>{money(salesValue)}</strong></div><div className="finance-metric"><span className="finance-metric-icon green"><span className="metric-letter">R</span></span><small>Money received</small><strong>{money(received)}</strong></div><div className="finance-metric"><span className="finance-metric-icon amber"><span className="metric-letter">−</span></span><small>Expenses & costs</small><strong>{money(operatingValue+salaryValue+repairCosts+reloads.reduce((s,r)=>s+r.providerCost,0))}</strong></div><div className="finance-metric"><span className={`finance-metric-icon ${net<0?'red':'violet'}`}><span className="metric-letter">=</span></span><small>Estimated net profit</small><strong>{money(net)}</strong></div></div>
 <section className="panel dashboard-panel report-sales-chart">
   <div className="panel-heading"><div><h2>Sales by day</h2><p>Selected report period</p></div></div>
   <SalesChart points={[...rows].reverse().map((row) => ({ key: row.date, label: row.date.slice(8), amount: row.sales }))} />
 </section>
 <section className="panel report-panel"><div className="panel-heading"><div><h2>{period==='day'?'Daily summary':'Monthly summary'}</h2><p>All figures use dates in Asia/Colombo · current all-time estimate {money(allTime.netProfit)}</p></div><span className="simulated-badge">DEMO REPORT</span></div><div className="table-wrap"><table><thead><tr><th>DATE</th><th>SALES</th><th>EXPENSES & COSTS</th><th>REPAIR EARNINGS</th><th>RELOAD PROFIT</th><th>NET PROFIT</th></tr></thead><tbody>{rows.map(r=><tr key={r.date}><td>{new Date(`${r.date}T12:00:00`).toLocaleDateString('en-LK',{timeZone:'Asia/Colombo',dateStyle:'medium'})}</td><td>{money(r.sales)}</td><td>{money(r.expenses)}</td><td>{money(r.repair)}</td><td>{money(r.reloadProfit)}</td><td className={r.net<0?'orange-text':'green-text'}>{money(r.net)}</td></tr>)}</tbody></table>{rows.length===0&&<div className="table-empty">No activity recorded for this period.</div>}</div></section><p className="report-note">Net profit is a demo estimate. Seed sale records without item lines have no cost of goods sold, and legacy repair payments use their received date unless a payment date was recorded.</p>
 <section className="panel dashboard-panel report-snapshot">
   <div className="panel-heading"><div><h2>Current inventory and credit</h2><p>Live balances across all records</p></div></div>
   <div className="dashboard-quick">
     <Link to="/inventory">Inventory <strong>{db.products.filter((product) => product.stock <= product.lowStockAt).length} low-stock products</strong></Link>
     <Link to="/customers">Customer credit <strong>{money(db.customers.reduce((total, customer) => total + customer.outstanding, 0))} outstanding</strong></Link>
   </div>
 </section>
 <div className="report-details">
   <ReportTable title="Inventory levels" columns={['Product', 'SKU', 'In stock', 'Reorder threshold', 'Status']}
     rows={db.products.map((product) => ({
       id: product.id,
       cells: [product.name, product.sku, product.stock, product.lowStockAt, product.stock === 0 ? 'Out of stock' : product.stock <= product.lowStockAt ? 'Low stock' : 'In stock'],
     }))} empty="No products recorded." />
   <ReportTable title="Outstanding customer credit" columns={['Customer', 'Credit limit', 'Outstanding']}
     rows={db.customers.filter((customer) => customer.outstanding > 0).map((customer) => ({
       id: customer.id, cells: [customer.name, money(customer.creditLimit), money(customer.outstanding)],
     }))} empty="No outstanding customer credit." />
   <ReportTable title="Repair receipts in period" columns={['Ticket', 'Device', 'Payment date', 'Received']}
     rows={repairs.map((repair) => ({ id: repair.id, cells: [repair.ticketNumber, repair.device, repair.paidAt ?? repair.receivedAt, money(repair.amountPaid)] }))}
     empty="No repair receipts recorded in this period." />
   <ReportTable title="Completed reloads in period" columns={['Reference', 'Provider', 'Date', 'Charged', 'Profit']}
     rows={reloads.map((reload) => ({
       id: reload.id, cells: [reload.reference, reload.provider, dayKey(reload.createdAt), money(reload.chargedAmount), money(reload.profit)],
     }))} empty="No simulated reloads recorded in this period." />
 </div></div>;
}
