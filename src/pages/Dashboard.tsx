import { useAccess } from '../components/EmployeeAccess';
import { usePreferences } from '../locales/Preferences';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Banknote, Boxes, CalendarDays, CircleDollarSign, FileText, Minus, Plus, Receipt, RotateCw, ShoppingCart, TrendingDown, TrendingUp, Users, Wallet, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import interior from '../assets/shop/interior.webp';
import BrandPhoto from '../components/BrandPhoto';
import SalesChart from '../components/SalesChart';
import type { Database } from '../types/database';
import { calculateProfit } from '../utils/finance';
import { dayInColombo, money } from '../utils/presentation';


export default function Dashboard({ db, canManage, excludePayroll }: { db: Database; canManage: boolean; excludePayroll?: boolean }) {
  const grant = useAccess();
  const { t, label, preferences } = usePreferences();
  const locale = preferences.language === 'en' ? 'en-LK' : 'ta-LK';

  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'Asia/Colombo' });
  const dateLabel = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Colombo' });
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
  const profit = finance.netProfit > 0
    ? { tone: 'profit', icon: TrendingUp, status: 'Profit' }
    : finance.netProfit < 0
      ? { tone: 'loss', icon: TrendingDown, status: 'Loss' }
      : { tone: 'break-even', icon: Minus, status: 'Break-even' };
  const metrics: { label: string; value: number; icon: LucideIcon; note: string; tone: string; status?: string }[] = [
    { label: 'Sales today', value: salesByDay.get(today) ?? 0, icon: ShoppingCart, note: 'Colombo business date', tone: 'sales' },
    { label: 'Total income', value: finance.salesRevenue + finance.repairRevenue + finance.otherIncome + reloads.reduce((sum, reload) => sum + reload.chargedAmount, 0), icon: Wallet, note: 'Recorded revenue · all time', tone: 'income' },
    ...(grant('reports.cost') ? [{ label: 'Expenses & costs', value: finance.operatingExpenses + finance.salaryExpenses + finance.repairCost + finance.costOfGoodsSold + reloads.reduce((sum, reload) => sum + reload.providerCost, 0), icon: Receipt, note: excludePayroll ? 'Costs before payroll · all time' : 'Recorded costs · all time', tone: 'expenses' }] : []),
    ...(grant('reports.cost') ? [{ label: excludePayroll ? 'Estimated profit before payroll' : 'Estimated net profit', value: finance.netProfit, note: 'All time', ...profit }] : []),
    ...(grant('customers.credit') ? [{ label: 'Customer credit', value: db.customers.reduce((sum, customer) => sum + customer.outstanding, 0), icon: Users, note: 'Outstanding balance', tone: 'credit' }] : []),
  ];

  return <div className="page-content dashboard">
    <section className="dashboard-welcome">
      <BrandPhoto branding={db.settings.branding} defaultSrc={interior}/>
      <div className="welcome-copy">
        <p><CalendarDays size={15} /> {dateLabel.format(now)}</p>
        <h1>{db.settings.shopName} {label("overview")}</h1>
        <p className="shop-contact">{[db.settings.phone, db.settings.secondaryPhone, ...db.settings.additionalPhones, db.settings.email, db.settings.address].filter(Boolean).join(' · ')}</p>
        {grant('page.pos') && <Link className="primary-button" to="/pos"><Plus size={18} /> {t("New sale")}</Link>}
      </div>
    </section>

    <div className="dashboard-metrics">
      {metrics.map(({ label, value, icon: Icon, note, tone, status }) => <section className="stat-card dashboard-metric" data-metric-tone={tone} key={label}>
        <div className="stat-top"><h2>{t(label)}</h2><span className="dashboard-icon"><Icon size={18} aria-hidden="true" /></span></div>
        <strong className="stat-value">{money(value)}</strong><p>{status && `${t(status)} · `}{t(note)}</p>
      </section>)}
    </div>

    <div className="dashboard-actions">
      {(canManage || grant('page.pos')) && <Link to={canManage ? "/products" : "/pos"}><span className="dashboard-icon warning"><Boxes size={18} /></span><span><strong>{t("Low stock alerts")}</strong><small>{lowStock.length} {t("products at or below threshold")}</small></span><ArrowRight size={16} /></Link>}
      {grant('page.repairs') && <Link to="/repairs"><span className="dashboard-icon primary"><Wrench size={18} /></span><span><strong>{t("Pending repairs")}</strong><small>{waitingRepairs.length} {t("uncollected ·")} {waitingRepairs.filter((job) => job.status === 'Ready for pickup').length} {t("ready")}</small></span><ArrowRight size={16} /></Link>}
      {grant('page.reloads') && <Link to="/reloads"><span className="dashboard-icon neutral"><RotateCw size={18} /></span><span><strong>{t("Simulated mobile reloads")}</strong><small>{reloads.length} {t("completed ·")} {grant('reports.financial') && <>{money(finance.reloadProfit)} {t("margin")}</>}</small></span><ArrowRight size={16} /></Link>}
    </div>

    <div className="dashboard-columns">
      <section className="panel dashboard-panel">
        <div className="panel-heading"><div><h2>{t("Sales overview")}</h2><p>{t("Last 7 days ·")} {money(week.reduce((sum, point) => sum + point.amount, 0))}</p></div>{grant('page.reports') && <Link className="text-link" to="/reports">{t("Reports")} <ArrowUpRight size={15} /></Link>}</div>
        <SalesChart points={week} />
      </section>
      <section className="panel dashboard-panel">
        <div className="panel-heading"><div><h2>{t("Quick actions")}</h2></div></div>
        <div className="dashboard-quick">
          {grant('page.pos') && <Link to="/pos"><ShoppingCart size={17} /> {t("Open checkout")} <ArrowRight size={15} /></Link>}
          {grant('page.inventory') && <Link to="/inventory"><Boxes size={17} /> {t("Adjust inventory")} <ArrowRight size={15} /></Link>}
          {grant('page.reports') && <Link to="/reports"><CircleDollarSign size={17} /> {t("See today's profit")} <ArrowRight size={15} /></Link>}
          {grant('page.finance') && <Link to="/finance"><Banknote size={17} /> {t("Record income or expense")} <ArrowRight size={15} /></Link>}
          {grant('page.invoices') && <Link to="/invoices"><FileText size={17} /> {t("Find an invoice")} <ArrowRight size={15} /></Link>}
        </div>
      </section>
    </div>

    <div className="dashboard-columns">
    <section className="panel dashboard-panel recent-sales">
      <div className="panel-heading"><div><h2>{t("Recent sales transactions")}</h2><p>{db.sales.length} {t("sales ·")} {money(finance.salesRevenue)} {t("recorded all time")}</p></div>{grant('page.invoices') && <Link className="text-link" to="/invoices">{t("All invoices")} <ArrowUpRight size={15} /></Link>}</div>
      {recent.length ? <div className="table-wrap" tabIndex={0} role="region" aria-label={t("Scrollable table")}><table><thead><tr><th scope="col">{t("Invoice")}</th><th scope="col">{t("Customer")}</th><th scope="col">{t("Payment")}</th><th scope="col">{t("Total")}</th></tr></thead><tbody>
        {recent.map((sale) => <tr key={sale.id}><td className="mono">{sale.invoiceNumber}</td><td>{!sale.customerId && sale.customerName === 'Walk-in customer' ? t('Walk-in customer') : sale.customerName}</td><td>{t(sale.paymentMethod)}</td><td className="price-cell">{money(sale.total)}</td></tr>)}
      </tbody></table></div> : <p className="table-empty">{t("No sales transactions recorded.")}</p>}
    </section>
    <section className="panel dashboard-panel">
      <div className="panel-heading"><div><h2>{t("Recent repairs")}</h2><p>{money(finance.repairRevenue)} {t("received all time")}</p></div>{grant('page.repairs') && <Link className="text-link" to="/repairs">{t("All repairs")} <ArrowUpRight size={15} /></Link>}</div>
      <div className="dashboard-quick">
        {recentRepairs.map((job) => <Link to="/repairs" key={job.id}><Wrench size={16} /><span>{job.device}</span><span className={`repair-status status-${job.status.toLowerCase().replaceAll(' ', '-')}`}>{t(job.status)}</span></Link>)}
        {recentRepairs.length === 0 && <p className="table-empty">{t("No repair activity recorded.")}</p>}
      </div>
    </section>
    </div>

    {lowStock.length > 0 && <section className="panel dashboard-panel">
      <div className="panel-heading"><div><h2>{t("Products that need restocking")}</h2></div><Link className="text-link" to={canManage ? "/products" : "/pos"}>{t("View products")} <ArrowUpRight size={15} /></Link></div>
      <div className="dashboard-quick">
        {lowStock.slice(0, 4).map((product) => <Link to={canManage ? "/products" : "/pos"} key={product.id}><Boxes size={16} /><span>{product.name}</span><span className="stock-pill">{product.stock > 0 ? t('{count} left', { count: product.stock }) : t('Out of stock')}</span></Link>)}
      </div>
    </section>}
  </div>;
}
