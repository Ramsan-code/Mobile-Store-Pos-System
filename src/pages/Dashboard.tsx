import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Banknote, Boxes, CalendarDays, CircleDollarSign, FileText, Plus, RotateCw, ShoppingCart, Wallet, Wrench } from 'lucide-react';
import interior from '../assets/shop/interior.webp';
import { storeName } from '../components/StoreBrand';
import SalesChart from '../components/SalesChart';
import type { Database } from '../types/database';
import { calculateProfit } from '../utils/finance';
import { dayInColombo, money } from '../utils/presentation';

const weekday = new Intl.DateTimeFormat('en-LK', { weekday: 'short', timeZone: 'Asia/Colombo' });
const dateLabel = new Intl.DateTimeFormat('en-LK', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Colombo' });

export default function Dashboard({ db }: { db: Database }) {
  const now = new Date();
  const today = dayInColombo(now);
  const salesByDay = new Map<string, number>();
  for (const sale of db.sales) {
    const day = dayInColombo(sale.soldAt);
    salesByDay.set(day, (salesByDay.get(day) ?? 0) + sale.total);
  }
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getTime() - (6 - index) * 86_400_000);
    const key = dayInColombo(date);
    return { key, label: weekday.format(date), amount: salesByDay.get(key) ?? 0 };
  });

  const finance = calculateProfit(db);
  const reloads = db.reloads.filter((reload) => reload.status === 'Completed');
  const waitingRepairs = db.repairs.filter((job) => job.status !== 'Collected');
  const recentRepairs = [...db.repairs].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)).slice(0, 3);
  const lowStock = db.products.filter((product) => product.stock <= product.lowStockAt);
  const recent = [...db.sales].sort((a, b) => b.soldAt.localeCompare(a.soldAt)).slice(0, 5);
  const metrics = [
    { label: 'Sales today', value: salesByDay.get(today) ?? 0, icon: ShoppingCart, note: 'Colombo business date', tone: 'primary' },
    { label: 'Total income', value: finance.salesRevenue + finance.repairRevenue + finance.otherIncome + reloads.reduce((sum, reload) => sum + reload.chargedAmount, 0), icon: ArrowUpRight, note: 'Recorded revenue · all time', tone: 'primary' },
    { label: 'Expenses & costs', value: finance.operatingExpenses + finance.salaryExpenses + finance.repairCost + finance.costOfGoodsSold + reloads.reduce((sum, reload) => sum + reload.providerCost, 0), icon: ArrowDownRight, note: 'Recorded costs · all time', tone: 'warning' },
    { label: 'Estimated net profit', value: finance.netProfit, icon: CircleDollarSign, note: 'All time', tone: finance.netProfit < 0 ? 'warning' : 'primary' },
    { label: 'Customer credit', value: db.customers.reduce((sum, customer) => sum + customer.outstanding, 0), icon: Wallet, note: 'Outstanding balance', tone: 'neutral' },
  ];

  return <div className="page-content dashboard">
    <section className="dashboard-welcome">
      <img src={interior} alt="" />
      <div className="welcome-copy">
        <p><CalendarDays size={15} /> {dateLabel.format(now)}</p>
        <h1>{storeName} overview</h1>
        <Link className="primary-button" to="/pos"><Plus size={18} /> New sale</Link>
      </div>
    </section>

    <div className="dashboard-metrics">
      {metrics.map(({ label, value, icon: Icon, note, tone }) => <section className="stat-card dashboard-metric" key={label}>
        <div className="stat-top"><h2>{label}</h2><span className={`dashboard-icon ${tone}`}><Icon size={18} aria-hidden="true" /></span></div>
        <strong className="stat-value">{money(value)}</strong><p>{note}</p>
      </section>)}
    </div>

    <div className="dashboard-actions">
      <Link to="/products"><span className="dashboard-icon warning"><Boxes size={18} /></span><span><strong>Low stock alerts</strong><small>{lowStock.length} products at or below threshold</small></span><ArrowRight size={16} /></Link>
      <Link to="/repairs"><span className="dashboard-icon primary"><Wrench size={18} /></span><span><strong>Pending repairs</strong><small>{waitingRepairs.length} uncollected · {waitingRepairs.filter((job) => job.status === 'Ready for pickup').length} ready</small></span><ArrowRight size={16} /></Link>
      <Link to="/reloads"><span className="dashboard-icon neutral"><RotateCw size={18} /></span><span><strong>Simulated mobile reloads</strong><small>{reloads.length} completed · {money(finance.reloadProfit)} margin</small></span><ArrowRight size={16} /></Link>
    </div>

    <div className="dashboard-columns">
      <section className="panel dashboard-panel">
        <div className="panel-heading"><div><h2>Sales overview</h2><p>Last 7 days · {money(week.reduce((sum, point) => sum + point.amount, 0))}</p></div><Link className="text-link" to="/reports">Reports <ArrowUpRight size={15} /></Link></div>
        <SalesChart points={week} />
      </section>
      <section className="panel dashboard-panel">
        <div className="panel-heading"><div><h2>Quick actions</h2></div></div>
        <div className="dashboard-quick">
          <Link to="/pos"><ShoppingCart size={17} /> Open checkout <ArrowRight size={15} /></Link>
          <Link to="/inventory"><Boxes size={17} /> Adjust inventory <ArrowRight size={15} /></Link>
          <Link to="/finance"><Banknote size={17} /> Record income or expense <ArrowRight size={15} /></Link>
          <Link to="/invoices"><FileText size={17} /> Find an invoice <ArrowRight size={15} /></Link>
        </div>
      </section>
    </div>

    <div className="dashboard-columns">
    <section className="panel dashboard-panel recent-sales">
      <div className="panel-heading"><div><h2>Recent sales transactions</h2><p>{db.sales.length} sales · {money(finance.salesRevenue)} recorded all time</p></div><Link className="text-link" to="/invoices">All invoices <ArrowUpRight size={15} /></Link></div>
      {recent.length ? <div className="table-wrap"><table><thead><tr><th scope="col">Invoice</th><th scope="col">Customer</th><th scope="col">Payment</th><th scope="col">Total</th></tr></thead><tbody>
        {recent.map((sale) => <tr key={sale.id}><td className="mono">{sale.invoiceNumber}</td><td>{sale.customerName}</td><td>{sale.paymentMethod}</td><td className="price-cell">{money(sale.total)}</td></tr>)}
      </tbody></table></div> : <p className="table-empty">No sales transactions recorded.</p>}
    </section>
    <section className="panel dashboard-panel">
      <div className="panel-heading"><div><h2>Recent repairs</h2><p>{money(finance.repairRevenue)} received all time</p></div><Link className="text-link" to="/repairs">All repairs <ArrowUpRight size={15} /></Link></div>
      <div className="dashboard-quick">
        {recentRepairs.map((job) => <Link to="/repairs" key={job.id}><Wrench size={16} /><span>{job.device}</span><span className={`repair-status status-${job.status.toLowerCase().replaceAll(' ', '-')}`}>{job.status}</span></Link>)}
        {recentRepairs.length === 0 && <p className="table-empty">No repair activity recorded.</p>}
      </div>
    </section>
    </div>

    {lowStock.length > 0 && <section className="panel dashboard-panel">
      <div className="panel-heading"><div><h2>Products that need restocking</h2></div><Link className="text-link" to="/products">View products <ArrowUpRight size={15} /></Link></div>
      <div className="dashboard-quick">
        {lowStock.slice(0, 4).map((product) => <Link to="/products" key={product.id}><Boxes size={16} /><span>{product.name}</span><span className="stock-pill">{product.stock > 0 ? `${product.stock} left` : 'Out of stock'}</span></Link>)}
      </div>
    </section>}
  </div>;
}
