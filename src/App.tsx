import { useMemo, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { Activity, ArrowDownRight, ArrowUpRight, Bell, ChevronDown, CircleDollarSign, Clock3, LayoutDashboard, Menu, Package, Plus, Search, ShoppingBag, ShoppingCart, Users, Wrench, X, ClipboardList, Smartphone, CalendarDays, Banknote, Pencil, Trash2, RotateCw, Wallet, FileText, UserRound, ChartNoAxesCombined, ShieldCheck, DatabaseBackup, Boxes } from 'lucide-react';
import { loadDatabase, saveDatabase } from './repositories/databaseRepository';
import type { Database, RepairJob, RepairStatus, StockUnit, StockUnitStatus } from './types/database';
import Pos from './pages/Pos';
import Inventory from './pages/Inventory';
import Finance from './pages/Finance';
import Reloads from './pages/Reloads';
import Employees from './pages/Employees';
import Reports from './pages/Reports';
import Invoices from './pages/Invoices';
import UsersPage from './pages/UsersPage';
import Backup from './pages/Backup';
import CustomerManager from './pages/CustomerManager';
import './pos.css';

const navItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Point of Sale', path: '/pos', icon: ShoppingCart },
  { label: 'Products', path: '/products', icon: Package },
  { label: 'Customers', path: '/customers', icon: Users },
  { label: 'Repairs', path: '/repairs', icon: Wrench },
  { label: 'Mobile Reloads', path: '/reloads', icon: RotateCw },
];
const manageItems = [
  { label: 'Inventory', path: '/inventory', icon: Boxes },
  { label: 'Finance', path: '/finance', icon: Wallet },
  { label: 'Invoices', path: '/invoices', icon: FileText },
  { label: 'Employees', path: '/employees', icon: UserRound },
  { label: 'Reports', path: '/reports', icon: ChartNoAxesCombined },
  { label: 'Users', path: '/users', icon: ShieldCheck },
  { label: 'Backup', path: '/backup', icon: DatabaseBackup },
];
const currency = (amount: number) => new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', maximumFractionDigits: 0 }).format(amount);

export default function App() {
  const [db, setDb] = useState<Database>(loadDatabase);
  const [activeUserId, setActiveUserId] = useState('usr-admin');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const activeUser = db.users.find((user) => user.id === activeUserId && user.active) ?? db.users.find((user) => user.active) ?? db.users[0];
  const role = activeUser?.role ?? 'admin';
  const persist = (next: Database) => setDb(saveDatabase(next));
  const lowStock = db.products.filter((product) => product.stock <= product.lowStockAt);

  return <div className="app-shell">
    <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><ShoppingBag size={20} /></div><div><strong>mobilehub</strong><span>STORE MANAGEMENT</span></div><button className="icon-button sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"><X size={18} /></button></div>
      <div className="store-select"><div className="store-avatar">M</div><div className="store-copy"><strong>{db.settings.shopName}</strong><span>Colombo 04, Sri Lanka</span></div><ChevronDown size={15} /></div>
      <div className="nav-label">WORKSPACE</div><nav className="nav-list">{navItems.map(({ label, path, icon: Icon }) => <NavLink key={path} to={path} end={path === '/'} onClick={() => setSidebarOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={18} strokeWidth={1.9} /><span>{label}</span>{label === 'Products' && lowStock.length > 0 && <i>{lowStock.length}</i>}</NavLink>)}</nav>
      <div className="nav-label nav-label-spaced">MANAGE</div><nav className="nav-list muted-nav">{manageItems.map(({ label, path, icon: Icon }) => <NavLink key={path} to={path} onClick={() => setSidebarOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Bell size={16} /></div><strong>Need a hand?</strong><p>Your store workspace is ready. More tools are on the way.</p><button onClick={() => alert('Demo workspace · Contact your system administrator for help.')}>View help center <span>↗</span></button></div><div className="profile"><div className="profile-avatar">{activeUser?.name.split(' ').map((part) => part[0]).slice(0,2).join('')}</div><div className="profile-copy"><strong>{activeUser?.name}</strong><span>{role === 'admin' ? 'Administrator' : 'Cashier'}</span></div><select aria-label="Switch demo user" value={activeUser?.id ?? ''} onChange={(event) => setActiveUserId(event.target.value)}>{db.users.filter((user) => user.active).map((user) => <option key={user.id} value={user.id}>{user.name} ({user.role})</option>)}</select></div></div>
    </aside>
    {sidebarOpen && <button className="scrim" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}
    <main className="main-area"><header className="topbar"><div className="topbar-left"><button className="icon-button menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu size={21} /></button><div className="breadcrumb"><span>Workspace</span><b>/</b><strong>Overview</strong></div></div><div className="topbar-right"><label className="searchbox"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search anything..." /><kbd>⌘ K</kbd></label><button className="icon-button notification" aria-label={`${lowStock.length} low stock alerts`}><Bell size={19} />{lowStock.length > 0 && <i />}</button><div className="top-profile"><div className="profile-avatar">{role === 'admin' ? 'SA' : 'NP'}</div><div><strong>{activeUser?.name}</strong><span>{role === 'admin' ? 'Administrator' : 'Cashier'}</span></div><ChevronDown size={15} /></div></div></header>
      <Routes><Route path="/" element={<Dashboard db={db} lowStock={lowStock.length} />} /><Route path="/pos" element={<Pos db={db} onSave={persist} />} /><Route path="/products" element={<Products db={db} search={search} onSave={persist} />} /><Route path="/inventory" element={<Inventory db={db} onSave={persist} />} /><Route path="/customers" element={<CustomerManager db={db} search={search} onSave={persist} />} /><Route path="/repairs" element={<Repairs db={db} search={search} onSave={persist} />} /><Route path="/finance" element={<Finance db={db} onSave={persist} />} /><Route path="/reloads" element={<Reloads db={db} onSave={persist} />} /><Route path="/employees" element={<Employees db={db} onSave={persist} />} /><Route path="/reports" element={<Reports db={db} />} /><Route path="/invoices" element={<Invoices db={db} />} /><Route path="/users" element={<UsersPage db={db} onSave={persist} />} /><Route path="/backup" element={<Backup db={db} onSave={persist} />} /><Route path="*" element={<ComingSoon />} /></Routes>
    </main>
  </div>;
}

function Dashboard({ db, lowStock }: { db: Database; lowStock: number }) {
  const salesTotal = db.sales.reduce((sum, sale) => sum + sale.total, 0);
  const repairEarnings = db.repairs.reduce((sum, repair) => sum + repair.amountPaid, 0);
  const salesToday = db.sales.filter((sale) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date(sale.soldAt)) === todayInColombo());
  const latestRepairs = [...db.repairs].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)).slice(0, 3);
  const weeklySales = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.now() - (6 - index) * 86_400_000);
    const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(date);
    return { dayKey, label: new Intl.DateTimeFormat('en-LK', { weekday: 'short', timeZone: 'Asia/Colombo' }).format(date), total: db.sales.filter((sale) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date(sale.soldAt)) === dayKey).reduce((sum, sale) => sum + sale.total, 0) };
  });
  const weeklyMax = Math.max(...weeklySales.map((day) => day.total), 1);
  const weeklyTotal = weeklySales.reduce((sum, day) => sum + day.total, 0);
  const todayLabel = new Intl.DateTimeFormat('en-LK', { weekday: 'long', year: 'numeric', month: 'long', day: '2-digit', timeZone: 'Asia/Colombo' }).format(new Date()).toUpperCase();
  return <div className="page-content"><div className="page-heading"><div><div className="eyebrow">{todayLabel} <span className="live-dot" /> STORE OPEN</div><h1>Good morning, {db.users.find((user) => user.role === 'admin')?.name.split(' ')[1]} <span className="wave">✦</span></h1><p>Here’s what’s happening with your store today.</p></div><button className="primary-button" onClick={() => window.location.assign('/pos')}><Plus size={17} /> New sale</button></div>
    <div className="stat-grid"><StatCard label="Total sales" value={currency(salesTotal)} change={`${salesToday.length} recorded today`} icon="sales" positive /><StatCard label="Transactions" value={String(db.sales.length)} change="Recorded sales" icon="orders" /><StatCard label="Repair earnings" value={currency(repairEarnings)} change={`${db.repairs.filter((repair) => repair.amountPaid > 0).length} jobs with payments`} icon="inventory" /><StatCard label="Low stock alerts" value={String(lowStock)} change={lowStock ? 'Items need attention' : 'All stock levels healthy'} icon="alerts" alert={lowStock > 0} /></div>
    <div className="dashboard-grid"><section className="panel sales-panel"><div className="panel-heading"><div><h2>Sales overview</h2><p>Last 7 days · {currency(weeklyTotal)}</p></div><span className="chart-period"><Activity size={13}/> Daily sales</span></div><div className="chart-empty sales-chart"><div className="chart-gridline one"/><div className="chart-gridline two"/><div className="chart-gridline three"/><div className="sales-bars">{weeklySales.map((day) => <div className="sales-bar-column" key={day.dayKey} title={`${day.label}: ${currency(day.total)}`}><div className="sales-bar-track"><i style={{ height: `${day.total ? Math.max(8, day.total / weeklyMax * 100) : 2}%` }} className={day.dayKey === todayInColombo() ? 'today-bar' : ''}/></div><small>{day.label}</small></div>)}</div>{weeklyTotal === 0 && <span className="chart-no-data">No sales have been recorded this week.</span>}</div></section>
      <section className="panel stock-panel"><div className="panel-heading"><div><h2>Stock at a glance</h2><p>Products that may need a restock</p></div><NavLink to="/products" className="text-link">View all <span>→</span></NavLink></div><div className="stock-list">{db.products.filter((product) => product.stock <= product.lowStockAt).slice(0, 4).map((product) => <div className="stock-row" key={product.id}><div className="product-thumb"><Package size={18}/></div><div className="stock-product"><strong>{product.name}</strong><span>{product.sku}</span></div><div className={`stock-pill ${product.stock === 0 ? 'out' : ''}`}>{product.stock === 0 ? 'Out of stock' : `${product.stock} left`}</div></div>)}{lowStock === 0 && <div className="stock-empty">Everything is comfortably stocked.</div>}</div><div className="stock-footer"><span><i className="orange-dot"/> {lowStock} products need attention</span><NavLink to="/products">Manage stock</NavLink></div></section></div>
    <div className="bottom-grid"><section className="panel activity-panel"><div className="panel-heading"><div><h2>Repair activity</h2><p>Latest jobs and their current status</p></div><NavLink className="text-link" to="/repairs">All repairs →</NavLink></div><div className="dashboard-repair-list">{latestRepairs.map((repair) => <NavLink className="dashboard-repair-row" to="/repairs" key={repair.id}><span className="dashboard-repair-icon"><Wrench size={15}/></span><span className="dashboard-repair-copy"><strong>{repair.device}</strong><small>{repair.ticketNumber} · {repair.customerName}</small></span><span className={`repair-status status-${repair.status.toLowerCase().replaceAll(' ', '-')}`}><i/>{repair.status}</span></NavLink>)}{latestRepairs.length === 0 && <div className="empty-activity"><div className="activity-icon"><Clock3 size={20}/></div><div><strong>No repair activity</strong><span>New repair tickets will appear here.</span></div></div>}</div></section><section className="panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Common tasks, right at your fingertips</p></div></div><div className="quick-actions"><NavLink to="/pos"><span className="quick-icon blue"><ShoppingCart size={18}/></span><span><strong>Create a sale</strong><small>Ring up a customer</small></span><b>→</b></NavLink><NavLink to="/products"><span className="quick-icon violet"><Package size={18}/></span><span><strong>Manage inventory</strong><small>Check phones and stock</small></span><b>→</b></NavLink><NavLink to="/repairs"><span className="quick-icon green"><Wrench size={18}/></span><span><strong>New repair job</strong><small>Track a device repair</small></span><b>→</b></NavLink></div></section></div>
  </div>;
}

function StatCard({ label, value, change, icon, positive, alert }: { label: string; value: string; change: string; icon: string; positive?: boolean; alert?: boolean }) {
  return <section className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${icon}`}>
    {icon === 'sales' ? <CircleDollarSign size={18}/> : icon === 'orders' ? <ShoppingBag size={18}/> : icon === 'inventory' ? <Package size={18}/> : <Bell size={18}/>}
  </div></div><strong className="stat-value">{value}</strong><div className={`stat-change ${positive ? 'green-text' : alert ? 'orange-text' : ''}`}>{positive ? <ArrowUpRight size={14}/> : alert ? <ArrowDownRight size={14}/> : null}{change}</div></section>;
}

function Products({ db, search, onSave }: { db: Database; search: string; onSave: (database: Database) => void }) {
  const [category, setCategory] = useState('All products');
  const [unitProduct, setUnitProduct] = useState<Database['products'][number] | null>(null);
  const categories = ['All products', ...new Set(db.products.map((product) => product.category))];
  const filtered = useMemo(() => db.products.filter((product) => (category === 'All products' || product.category === category) && `${product.name} ${product.sku} ${product.barcode}`.toLowerCase().includes(search.toLowerCase())), [db.products, category, search]);
  const persistUnits = (units: StockUnit[], productId: string) => {
    const inStock = units.filter((unit) => unit.productId === productId && unit.status === 'In stock').length;
    const oldUnits = db.stockUnits.filter((unit) => unit.productId === productId);
    const newUnits = units.filter((unit) => unit.productId === productId);
    const now = new Date().toISOString();
    const added = newUnits.filter((unit) => !oldUnits.some((old) => old.id === unit.id)).map((unit) => ({ id: `mov-${Date.now()}-${unit.id}`, productId, unitId: unit.id, quantityChange: 1, type: 'Stock received' as const, occurredAt: now, note: `IMEI ${unit.imei || 'not recorded'} received` }));
    const removed = oldUnits.filter((unit) => !newUnits.some((next) => next.id === unit.id)).map((unit) => ({ id: `mov-${Date.now()}-${unit.id}`, productId, unitId: unit.id, quantityChange: -1, type: 'Stock removed' as const, occurredAt: now, note: `IMEI ${unit.imei || 'not recorded'} removed` }));
    const changed = newUnits.flatMap((unit) => { const old = oldUnits.find((item) => item.id === unit.id); return old && old.status !== unit.status ? [{ id: `mov-${Date.now()}-${unit.id}`, productId, unitId: unit.id, quantityChange: (unit.status === 'In stock' ? 1 : 0) - (old.status === 'In stock' ? 1 : 0), type: 'Status changed' as const, occurredAt: now, note: `IMEI ${unit.imei || 'not recorded'}: ${old.status} → ${unit.status}` }] : []; });
    onSave({ ...db, stockUnits: units, stockMovements: [...added, ...removed, ...changed, ...db.stockMovements], products: db.products.map((product) => product.id === productId ? { ...product, stock: inStock } : product) });
  };
  return <div className="page-content"><div className="page-heading"><div><div className="eyebrow">CATALOGUE <span className="live-dot"/> {db.products.length} PRODUCTS</div><h1>Products</h1><p>Keep your catalogue, individual phone IMEIs and stock levels in one place.</p></div><button className="primary-button" onClick={() => alert('Product creation is planned for the Inventory & Customers milestone.')}><Plus size={17}/> Add product</button></div><section className="panel table-panel"><div className="table-toolbar"><div className="tabs">{categories.map((name) => <button key={name} className={category === name ? 'selected' : ''} onClick={() => setCategory(name)}>{name}</button>)}</div><span className="result-count">{filtered.length} products</span></div><div className="table-wrap"><table><thead><tr><th>PRODUCT</th><th>SKU / BARCODE</th><th>CATEGORY</th><th>PRICE</th><th>IN STOCK</th><th>IMEI TRACKING</th><th>STATUS</th></tr></thead><tbody>{filtered.map((product) => { const isPhone = product.category === 'Mobile Phones'; const units = db.stockUnits.filter((unit) => unit.productId === product.id); return <tr key={product.id}><td><div className="table-product"><div className="product-thumb"><Package size={17}/></div><strong>{product.name}</strong></div></td><td><span className="mono">{product.sku}</span><small className="barcode">{product.barcode}</small></td><td>{product.category}</td><td className="price-cell">{currency(product.unitPrice)}</td><td><strong>{product.stock}</strong><span className="muted"> units</span></td><td>{isPhone ? <button className="imei-link" onClick={() => setUnitProduct(product)}><Smartphone size={13}/>{units.length} devices</button> : <span className="muted">—</span>}</td><td><span className={`status ${product.stock === 0 ? 'status-red' : product.stock <= product.lowStockAt ? 'status-amber' : 'status-green'}`}><i/>{product.stock === 0 ? 'Out of stock' : product.stock <= product.lowStockAt ? 'Low stock' : 'In stock'}</span></td></tr>; })}</tbody></table>{filtered.length === 0 && <div className="table-empty">No products match this search.</div>}</div></section><div className="repair-note"><span className="simulated-badge">IMEI INVENTORY</span><span>Phones are tracked per device. Accessories remain quantity-based.</span></div>{unitProduct && <PhoneUnits db={db} product={unitProduct} onClose={() => setUnitProduct(null)} onSave={persistUnits}/>}</div>;
}

function PhoneUnits({ db, product, onClose, onSave }: { db: Database; product: Database['products'][number]; onClose: () => void; onSave: (units: StockUnit[], productId: string) => void }) {
  const [imei, setImei] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [color, setColor] = useState('');
  const [condition, setCondition] = useState<StockUnit['condition']>('New');
  const [costPrice, setCostPrice] = useState(String(product.costPrice));
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [editingImei, setEditingImei] = useState('');
  const [error, setError] = useState('');
  const units = db.stockUnits.filter((unit) => unit.productId === product.id);
  const changeStatus = (unit: StockUnit, status: StockUnitStatus) => onSave(db.stockUnits.map((item) => item.id === unit.id ? { ...item, status } : item), product.id);
  const saveLegacyImei = (unit: StockUnit) => {
    const value = editingImei.trim();
    if (!/^\d{14,16}$/.test(value)) { setError('IMEI must contain 14 to 16 digits.'); return; }
    if (db.stockUnits.some((item) => item.id !== unit.id && item.imei === value)) { setError('That IMEI is already recorded in inventory.'); return; }
    onSave(db.stockUnits.map((item) => item.id === unit.id ? { ...item, imei: value } : item), product.id); setEditingUnitId(null); setEditingImei(''); setError('');
  };
  const addUnit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (db.stockUnits.some((unit) => unit.imei.trim() === imei.trim())) { setError('That IMEI is already recorded in inventory.'); return; }
    const amount = Number(costPrice);
    if (!Number.isFinite(amount) || amount < 0) { setError('Enter a valid non-negative cost.'); return; }
    const unit: StockUnit = { id: `unit-${Date.now()}`, productId: product.id, imei: imei.trim(), serialNumber: serialNumber.trim(), color: color.trim(), condition, status: 'In stock', costPrice: amount, receivedAt: todayInColombo() };
    onSave([...db.stockUnits, unit], product.id); setImei(''); setSerialNumber(''); setColor(''); setError('');
  };
  const removeUnit = (unit: StockUnit) => { if (unit.status !== 'In stock') return; if (window.confirm(`Remove IMEI ${unit.imei} from this inventory?`)) onSave(db.stockUnits.filter((item) => item.id !== unit.id), product.id); };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="repair-modal unit-modal" role="dialog" aria-modal="true" aria-labelledby="unit-modal-title"><header className="modal-header"><div><span className="eyebrow">SERIALIZED INVENTORY · {units.length} DEVICES</span><h2 id="unit-modal-title">{product.name}</h2><p>Each physical phone is recorded by its unique IMEI.</p></div><button className="icon-button" aria-label="Close IMEI inventory" onClick={onClose}><X size={19}/></button></header><div className="unit-list">{units.map((unit) => <div className="unit-row" key={unit.id}><div className="unit-phone-icon"><Smartphone size={17}/></div><div className="unit-ident">{unit.imei ? <strong>IMEI {unit.imei}</strong> : editingUnitId === unit.id ? <div className="legacy-imei-edit"><input autoFocus aria-label="Enter device IMEI" inputMode="numeric" maxLength={16} value={editingImei} onChange={(event) => setEditingImei(event.target.value.replace(/\D/g, ''))} placeholder="Enter IMEI"/><button type="button" onClick={() => saveLegacyImei(unit)}>Save</button></div> : <button className="record-imei" onClick={() => { setEditingUnitId(unit.id); setEditingImei(''); setError(''); }}>+ Record IMEI</button>}<small>{unit.color || 'Color not recorded'} · {unit.condition}{unit.serialNumber ? ` · S/N ${unit.serialNumber}` : ''}</small></div><div className="unit-received"><small>Received</small><span>{unit.receivedAt || 'Legacy stock'}</span></div><select aria-label={`Set IMEI ${unit.imei || 'not recorded'} status`} value={unit.status} onChange={(event) => changeStatus(unit, event.target.value as StockUnitStatus)}>{(['In stock', 'Reserved', 'Sold', 'In repair'] as StockUnitStatus[]).map((status) => <option key={status}>{status}</option>)}</select>{unit.status === 'In stock' && <button className="icon-button delete-repair" aria-label={`Remove IMEI ${unit.imei || 'not recorded'}`} onClick={() => removeUnit(unit)}><Trash2 size={15}/></button>}</div>)}{units.length === 0 && <div className="table-empty">No individual devices recorded yet.</div>}</div><form className="unit-add-form" onSubmit={addUnit}><h3><Plus size={15}/> Receive a phone</h3><div className="unit-form-grid"><label>IMEI<input required inputMode="numeric" pattern="[0-9]{14,16}" maxLength={16} value={imei} onChange={(event) => setImei(event.target.value.replace(/\D/g, ''))} placeholder="15 digit IMEI"/></label><label>Serial number <span className="optional">Optional</span><input value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} placeholder="Serial number"/></label><label>Color<input value={color} onChange={(event) => setColor(event.target.value)} placeholder="Device color"/></label><label>Condition<select value={condition} onChange={(event) => setCondition(event.target.value as StockUnit['condition'])}><option>New</option><option>Used</option><option>Refurbished</option></select></label><label>Unit cost (LKR)<input type="number" min="0" step="1" required value={costPrice} onChange={(event) => setCostPrice(event.target.value)}/></label><button className="primary-button" type="submit"><Plus size={15}/> Add device</button></div>{error && <div role="alert" className="form-error">{error}</div>}</form><footer className="modal-footer"><button className="secondary-button" onClick={onClose}>Done</button></footer></section></div>;
}

const repairStatuses: RepairStatus[] = ['Received', 'Diagnosing', 'Waiting for parts', 'In progress', 'Ready for pickup', 'Collected'];
const todayInColombo = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());
const money = (amount: number) => currency(amount);

function Repairs({ db, search, onSave }: { db: Database; search: string; onSave: (database: Database) => void }) {
  const [statusFilter, setStatusFilter] = useState('All jobs');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<RepairJob | null>(null);
  const [selectedJob, setSelectedJob] = useState<RepairJob | null>(null);
  const jobs = db.repairs.filter((job) => (statusFilter === 'All jobs' || job.status === statusFilter) && `${job.ticketNumber} ${job.customerName} ${job.customerPhone} ${job.device} ${job.imei ?? ''} ${job.issue}`.toLowerCase().includes(search.toLowerCase()));
  const activeJobs = db.repairs.filter((job) => job.status !== 'Collected').length;
  const readyJobs = db.repairs.filter((job) => job.status === 'Ready for pickup').length;
  const dueToday = db.repairs.filter((job) => job.dueDate <= todayInColombo() && job.status !== 'Collected').length;
  const updateStatus = (job: RepairJob, status: RepairStatus) => onSave({ ...db, repairs: db.repairs.map((item) => item.id === job.id ? { ...item, status } : item) });
  const removeJob = (job: RepairJob) => {
    if (window.confirm(`Delete repair ticket ${job.ticketNumber}?`)) onSave({ ...db, repairs: db.repairs.filter((item) => item.id !== job.id) });
  };
  const saveJob = (job: RepairJob) => {
    const previous = db.repairs.find((item) => item.id === job.id);
    const savedJob = previous && job.amountPaid > previous.amountPaid ? { ...job, paidAt: todayInColombo() } : job;
    const exists = Boolean(previous);
    onSave({ ...db, repairs: exists ? db.repairs.map((item) => item.id === job.id ? savedJob : item) : [savedJob, ...db.repairs] });
    setShowForm(false); setEditing(null);
  };
  const openNew = () => { setEditing(null); setShowForm(true); };
  const openEdit = (job: RepairJob) => { setEditing(job); setShowForm(true); setSelectedJob(null); };
  return <div className="page-content repairs-page">
    <div className="page-heading"><div><div className="eyebrow">SERVICE DESK <span className="live-dot"/> {activeJobs} OPEN JOBS</div><h1>Repairs</h1><p>Track repair jobs from device drop-off through customer collection.</p></div><button className="primary-button" onClick={openNew}><Plus size={17}/> New repair job</button></div>
    <div className="repair-stats"><div className="repair-stat"><span className="repair-stat-icon blue"><ClipboardList size={17}/></span><div><small>Active jobs</small><strong>{activeJobs}</strong></div></div><div className="repair-stat"><span className="repair-stat-icon green"><Smartphone size={17}/></span><div><small>Ready for pickup</small><strong>{readyJobs}</strong></div></div><div className="repair-stat"><span className="repair-stat-icon amber"><CalendarDays size={17}/></span><div><small>Due today / overdue</small><strong>{dueToday}</strong></div></div><div className="repair-stat"><span className="repair-stat-icon violet"><Banknote size={17}/></span><div><small>Potential charges</small><strong>{money(db.repairs.filter((job) => job.status !== 'Collected').reduce((sum, job) => sum + job.charge, 0))}</strong></div></div></div>
    <section className="panel repair-panel"><div className="repair-toolbar"><div className="repair-filters">{['All jobs', ...repairStatuses].map((status) => <button key={status} className={statusFilter === status ? 'selected' : ''} onClick={() => setStatusFilter(status)}>{status}<span>{status === 'All jobs' ? db.repairs.length : db.repairs.filter((job) => job.status === status).length}</span></button>)}</div><span className="result-count">{jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}</span></div>
      {jobs.length ? <div className="repair-list">{jobs.map((job) => <article className="repair-card" key={job.id}>
        <div className="repair-card-main"><div className="repair-device-icon"><Smartphone size={21}/></div><div className="repair-primary"><div className="repair-ticket-line"><button className="ticket-link" onClick={() => setSelectedJob(job)}>{job.ticketNumber}</button><span className={`repair-status status-${job.status.toLowerCase().replaceAll(' ', '-')}`}><i/>{job.status}</span></div><h3>{job.device}</h3><p>{job.issue}</p></div><div className="repair-customer"><span>CUSTOMER</span><strong>{job.customerName}</strong><small>{job.customerPhone}</small></div><div className="repair-due"><span>DUE DATE</span><strong className={job.dueDate <= todayInColombo() && job.status !== 'Collected' ? 'overdue' : ''}>{new Date(`${job.dueDate}T12:00:00`).toLocaleDateString('en-LK',{day:'2-digit',month:'short',year:'numeric'})}</strong></div><div className="repair-charge"><span>EST. CHARGE</span><strong>{money(job.charge)}</strong></div><div className="repair-actions"><select aria-label={`Update ${job.ticketNumber} status`} value={job.status} onChange={(event) => updateStatus(job, event.target.value as RepairStatus)}>{repairStatuses.map((status) => <option key={status}>{status}</option>)}</select><button className="icon-button" aria-label={`Edit ${job.ticketNumber}`} onClick={() => openEdit(job)}><Pencil size={15}/></button><button className="icon-button delete-repair" aria-label={`Delete ${job.ticketNumber}`} onClick={() => removeJob(job)}><Trash2 size={15}/></button></div></div>
        <div className="repair-card-meta"><span><CalendarDays size={13}/> Received {new Date(`${job.receivedAt}T12:00:00`).toLocaleDateString('en-LK',{day:'2-digit',month:'short'})}</span>{job.imei && <span><Smartphone size={13}/> IMEI {job.imei}</span>}{job.estimatedCost > 0 && <span>Est. cost {money(job.estimatedCost)}</span>}</div>
      </article>)}</div> : <div className="repair-empty"><div className="empty-repair-icon"><Wrench size={22}/></div><strong>{db.repairs.length ? 'No matching repair jobs' : 'No repair jobs yet'}</strong><p>{db.repairs.length ? 'Try a different filter or search term.' : 'Register a customer device to start tracking its repair.'}</p>{!db.repairs.length && <button className="primary-button" onClick={openNew}><Plus size={16}/> Create first repair job</button>}</div>}
    </section>
    <div className="repair-note"><span className="simulated-badge">DEMO TRACKING</span><span>Repair charges are estimates. Payments and inventory usage are not linked yet.</span></div>
    {showForm && <RepairForm db={db} job={editing} onClose={() => { setShowForm(false); setEditing(null); }} onSave={saveJob}/>}
    {selectedJob && <RepairDetail job={selectedJob} onClose={() => setSelectedJob(null)} onEdit={() => openEdit(selectedJob)}/>}
  </div>;
}

function RepairForm({ db, job, onClose, onSave }: { db: Database; job: RepairJob | null; onClose: () => void; onSave: (job: RepairJob) => void }) {
  const [customerId, setCustomerId] = useState(job?.customerId ?? db.customers[0]?.id ?? '');
  const selectedCustomer = db.customers.find((customer) => customer.id === customerId);
  const [device, setDevice] = useState(job?.device ?? '');
  const [imei, setImei] = useState(job?.imei ?? '');
  const [issue, setIssue] = useState(job?.issue ?? '');
  const [status, setStatus] = useState<RepairStatus>(job?.status ?? 'Received');
  const [dueDate, setDueDate] = useState(job?.dueDate ?? todayInColombo());
  const [estimatedCost, setEstimatedCost] = useState(job?.estimatedCost ? String(job.estimatedCost) : '');
  const [actualCost, setActualCost] = useState(job?.actualCost ? String(job.actualCost) : '');
  const [charge, setCharge] = useState(job?.charge ? String(job.charge) : '');
  const [amountPaid, setAmountPaid] = useState(job?.amountPaid ? String(job.amountPaid) : '');
  const [notes, setNotes] = useState(job?.notes ?? '');
  const [error, setError] = useState('');
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedCustomer) { setError('Choose a customer before saving.'); return; }
    const nCharge = Number(charge), nCost = Number(estimatedCost || 0), nActualCost = Number(actualCost || 0), nAmountPaid = Number(amountPaid || 0);
    if ([nCharge, nCost, nActualCost, nAmountPaid].some((amount) => !Number.isFinite(amount) || amount < 0)) { setError('Enter valid non-negative LKR amounts.'); return; }
    if (nAmountPaid > nCharge) { setError('Amount received cannot exceed the customer charge.'); return; }
    if (job && nAmountPaid < job.amountPaid) { setError('Previously received amounts cannot be removed.'); return; }
    const now = todayInColombo();
    const id = job?.id ?? `rep-${Date.now()}`;
    const ticketPrefix = `RPR-${now.slice(0, 7).replace('-', '')}-`;
    const latestSequence = db.repairs.reduce((latest, item) => item.ticketNumber.startsWith(ticketPrefix) ? Math.max(latest, Number(item.ticketNumber.slice(ticketPrefix.length)) || 0) : latest, 0);
    const sequence = String(latestSequence + 1).padStart(3, '0');
    const repair: RepairJob = { id, ticketNumber: job?.ticketNumber ?? `${ticketPrefix}${sequence}`, customerId, customerName: selectedCustomer.name, customerPhone: selectedCustomer.phone, device: device.trim(), ...(imei.trim() ? { imei: imei.trim() } : {}), issue: issue.trim(), status, receivedAt: job?.receivedAt ?? now, dueDate, estimatedCost: nCost, actualCost: nActualCost, charge: nCharge, amountPaid: nAmountPaid, notes: notes.trim() };
    onSave(repair);
  };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="repair-modal" role="dialog" aria-modal="true" aria-labelledby="repair-form-title"><header className="modal-header"><div><span className="eyebrow">SERVICE DESK</span><h2 id="repair-form-title">{job ? 'Update repair job' : 'New repair job'}</h2><p>Capture the device, issue, service costs and any payment received.</p></div><button className="icon-button" aria-label="Close form" onClick={onClose}><X size={19}/></button></header><form onSubmit={submit}><div className="repair-form-grid"><label className="form-wide">Customer<select required value={customerId} onChange={(event) => setCustomerId(event.target.value)}><option value="" disabled>Select a customer</option>{db.customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone}</option>)}</select>{db.customers.length === 0 && <small>Add a customer record before registering a repair.</small>}</label><label>Device model<input required value={device} onChange={(event) => setDevice(event.target.value)} placeholder="e.g. Samsung Galaxy A55"/></label><label>IMEI / serial <span className="optional">Optional</span><input value={imei} onChange={(event) => setImei(event.target.value)} placeholder="Device identifier"/></label><label className="form-wide">Reported issue<textarea required rows={2} value={issue} onChange={(event) => setIssue(event.target.value)} placeholder="Describe the fault reported by the customer"/></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value as RepairStatus)}>{repairStatuses.map((value) => <option key={value}>{value}</option>)}</select></label><label>Target date<input required type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)}/></label><label>Estimated parts / cost (LKR)<input type="number" min="0" step="1" value={estimatedCost} onChange={(event) => setEstimatedCost(event.target.value)} placeholder="0"/></label><label>Actual parts / cost (LKR)<input type="number" min="0" step="1" value={actualCost} onChange={(event) => setActualCost(event.target.value)} placeholder="0"/></label><label>Customer charge (LKR)<input required type="number" min="0" step="1" value={charge} onChange={(event) => setCharge(event.target.value)} placeholder="0"/></label><label>Amount received (LKR)<input type="number" min="0" step="1" value={amountPaid} onChange={(event) => setAmountPaid(event.target.value)} placeholder="0"/></label><label className="form-wide">Technician notes <span className="optional">Optional</span><textarea rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Parts, checks or customer instructions"/></label></div>{error && <div className="form-error" role="alert">{error}</div>}<footer className="modal-footer"><button className="secondary-button" type="button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit" disabled={!db.customers.length}>{job ? 'Save changes' : 'Create repair ticket'}</button></footer></form></section></div>;
}

function RepairDetail({ job, onClose, onEdit }: { job: RepairJob; onClose: () => void; onEdit: () => void }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="repair-modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="repair-detail-title"><header className="modal-header"><div><span className="eyebrow">REPAIR TICKET · {job.ticketNumber}</span><h2 id="repair-detail-title">{job.device}</h2><p>{job.customerName} · {job.customerPhone}</p></div><button className="icon-button" aria-label="Close details" onClick={onClose}><X size={19}/></button></header><div className="detail-status"><span className={`repair-status status-${job.status.toLowerCase().replaceAll(' ', '-')}`}><i/>{job.status}</span></div><div className="detail-grid"><div><small>REPORTED ISSUE</small><strong>{job.issue}</strong></div><div><small>IMEI / SERIAL</small><strong>{job.imei || 'Not recorded'}</strong></div><div><small>RECEIVED</small><strong>{job.receivedAt}</strong></div><div><small>TARGET DATE</small><strong>{job.dueDate}</strong></div><div><small>ESTIMATED COST</small><strong>{money(job.estimatedCost)}</strong></div><div><small>ACTUAL COST</small><strong>{money(job.actualCost)}</strong></div><div><small>CUSTOMER CHARGE</small><strong>{money(job.charge)}</strong></div><div><small>AMOUNT RECEIVED</small><strong>{money(job.amountPaid)}</strong></div><div className="detail-notes"><small>TECHNICIAN NOTES</small><p>{job.notes || 'No notes added.'}</p></div></div><footer className="modal-footer"><button className="secondary-button" onClick={onClose}>Close</button><button className="primary-button" onClick={onEdit}><Pencil size={15}/> Edit ticket</button></footer></section></div>;
}

function ComingSoon() { return <div className="page-content"><div className="page-heading"><div><div className="eyebrow">WORKSPACE</div><h1>Point of Sale</h1><p>This module is planned for an upcoming milestone.</p></div></div><div className="coming-card"><div className="coming-icon"><ShoppingCart size={24}/></div><h2>Good things are in the works</h2><p>Checkout, billing and invoice tools will be added in the POS & Billing milestone.</p><span className="coming-badge">FOUNDATION PREVIEW</span></div></div>; }
