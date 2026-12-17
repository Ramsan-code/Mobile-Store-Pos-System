import { warrantyMutation,WarrantyError } from '../shared/warranty-workflow.mjs';
import type { WarrantyCommand } from './types/warranty';
import { leaseMutation, LeaseError, type LeaseCommand, type LeaseOperation } from '../shared/phone-leasing.mjs';
import type { FinancePerson } from '../shared/finance-ledger.mjs';
import CloudMediaPanel from './components/CloudMediaPanel';
import ModalBackdrop from './components/ModalBackdrop';
import { usePreferences } from './locales/Preferences';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { collectionDeadline, collectionDaysLeft } from '../shared/repair-dates.mjs';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Bell, CalendarDays, LayoutDashboard, Menu, Package, PanelLeftClose, PanelLeftOpen, Plus, Search, ShoppingCart, Users, Wrench, X, ClipboardList, Smartphone, Banknote, Pencil, RotateCw, Wallet, FileText, UserRound, ChartNoAxesCombined, ShieldCheck, DatabaseBackup, Boxes, Settings2 } from 'lucide-react';
import StoreBrand from './components/StoreBrand';
import DemoEntry from './pages/DemoEntry';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import { LocalizedLabel } from './locales/Preferences';
import { dayInColombo, money as currency } from './utils/presentation';
import { loadDatabase, saveDatabase } from './repositories/databaseRepository';
import type { Database, RepairJob, RepairStatus, StockUnit, StockUnitStatus } from './types/database';
import Pos from './pages/Pos';
import Inventory from './pages/Inventory';
import Finance from './pages/Finance';
import PhoneLeasing from './pages/PhoneLeasing';
import WarrantyClaims from './pages/WarrantyClaims';
import Reloads from './pages/Reloads';
import RepairParts, { repairPartCost } from './pages/RepairParts';
import Employees from './pages/Employees';
import Reports from './pages/Reports';
import Invoices from './pages/Invoices';
import UsersPage from './pages/UsersPage';
import Backup from './pages/Backup';
import CustomerManager from './pages/CustomerManager';
import { atlasMessage, AtlasRequestError } from './repositories/atlasRepository';
import type { AtlasConnection, CheckoutRequest, CounterReceipt } from './repositories/atlasRepository';
import './pos.css';
import './admin.css';
import { audited, brandPalette, canOpen, tracksUnits } from './repositories/shopSettings';
import { CatalogControls } from './pages/CatalogAdmin';
import CategoryFilters, { type CategorySelection } from './components/CategoryFilters';
import { catalogCategoryColor, categoryLabel, matchesCategory, matchesProductSearch } from './utils/catalogCategories';
import { cloudSession } from './repositories/cloudMedia';
import { MediaCatalog } from './components/MediaImage';
import RecordAction from './components/RecordAction';
import { removalBlock } from '../shared/record-removal.mjs';
import ProductImage from './components/ProductImage';
import type { CSSProperties } from 'react';
import { canAccessPath, hasAccess } from '../shared/employee-access.mjs';
import { accountHome, accountScope, type WorkspaceScope } from './repositories/employeeAccess';
import { AccessProvider, useAccess, useEmployeeAccount } from './components/EmployeeAccess';
import type { AccountProfile } from './repositories/firebaseAuth';
import Accounts from './pages/Accounts';

const navItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Point of Sale', path: '/pos', icon: ShoppingCart },
  { label: 'Products', path: '/products', icon: Package },
  { label: 'Customers', path: '/customers', icon: Users },
  { label: 'Phone Leasing', path: '/leases', icon: Smartphone },
  { label: 'Repairs', path: '/repairs', icon: Wrench },
  { label: 'Warranty Claims', path: '/warranty', icon: ShieldCheck },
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

export default function App({ atlas, initialDatabase, initialCounterSaleCount, initialScope, initialFinance, account, onLogout, accountError }: {
  atlas?: AtlasConnection; initialDatabase?: Database; initialCounterSaleCount?: number;
  initialScope?: WorkspaceScope; initialFinance?: FinancePerson[]; account?: AccountProfile; onLogout?: () => Promise<void>; accountError?: string;
}) {
  const { t } = usePreferences();

  const [db, setDb] = useState<Database>(() => initialDatabase ?? loadDatabase());
  const [scope, setScope] = useState<WorkspaceScope>(initialScope ?? 'full');
  const [financeDirectory, setFinanceDirectory] = useState(initialFinance);
  const [counterSaleCount, setCounterSaleCount] = useState(initialCounterSaleCount ?? 0);
  const [activeUserId, setActiveUserId] = useState(() => sessionStorage.getItem('mobile-store-demo-profile') ?? 'usr-admin');
  const [online, setOnline] = useState(navigator.onLine);
  const [atlasStatus, setAtlasStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const writeLock = useRef(false);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [demoEntered, setDemoEntered] = useState(() => sessionStorage.getItem('mobile-store-demo-entered') === 'yes');
  const [search, setSearch] = useState('');
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const closeNavigation = () => {
    setSidebarOpen(false);
    requestAnimationFrame(() => menuButton.current?.focus());
  };
  useEffect(() => {
    if (!sidebarOpen) return;
    closeButton.current?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeNavigation();
      }
    }
    const desktop = window.matchMedia('(min-width: 821px)');
    const closeOnDesktop = () => { if (desktop.matches) setSidebarOpen(false); };
    desktop.addEventListener('change', closeOnDesktop);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      desktop.removeEventListener('change', closeOnDesktop);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [sidebarOpen]);
  const activeUser = account ? { name: account.fullName, id: account.firebaseUid, role: account.role, active: true } : atlas ? db.users.find((user) => user.role === 'admin' && user.active) :
    db.users.find((user) => user.id === activeUserId && user.active) ?? (!demoEntered ? db.users.find((user) => user.active) : undefined);
  const roleLabel = t(activeUser ? activeUser.role === 'admin' ? 'Administrator' : activeUser.role === 'manager' ? 'Manager' : activeUser.role === 'repairer' ? 'Repairer' : 'Cashier' : 'Demo workspace');
  const allowed = (path: string) => account ? canAccessPath(account,path) : canOpen(activeUser?.role,path);
  const grant = (permission: string) => !account || hasAccess(account,permission);
  const home = account ? accountHome(account,[...navItems,...manageItems].map(({path}) => path)) : '/';
  const currentScopePath = pathname !== '/login' && allowed(pathname) ? pathname : home;
  const targetScope = account ? accountScope(account,currentScopePath) : 'full';
  const scopeReady = scope === targetScope;
  const [loadingScope, setLoadingScope] = useState(false);
  const loadAtlasWorkspace = useCallback(async (target: WorkspaceScope, signal?: AbortSignal) => {
    if (!atlas) return;
    if (target === 'counter') {
      const result = await atlas.counter(signal);
      signal?.throwIfAborted();
      setDb(result.database);
      setCounterSaleCount(result.saleCount);
    } else if (target === 'finance') {
      const finance = await atlas.financeSession(signal);
      signal?.throwIfAborted();
      setDb(finance.database);
      setFinanceDirectory(finance.parties);
    } else {
      const database = target === 'history' ? await atlas.historySession(signal) : target === 'full' ? await atlas.read(signal)
        : await atlas.scopedWorkspace(target.slice('employee:'.length),signal);
      signal?.throwIfAborted();
      setDb(database);
    }
    setScope(target);
    setConflict(false);
  }, [atlas]);
  useEffect(() => {
    if (!atlas || scopeReady || !online || saving) return;
    const request = new AbortController();
    let active = true;
    const deadline = window.setTimeout(() => request.abort(), 25_000);
    setLoadingScope(true);
    setAtlasStatus('');
    void loadAtlasWorkspace(targetScope, request.signal).catch((failure) => {
      if (active) setAtlasStatus(atlasMessage(failure));
    }).finally(() => {
      window.clearTimeout(deadline);
      if (active) setLoadingScope(false);
    });
    return () => {
      active = false;
      window.clearTimeout(deadline);
      request.abort();
      setLoadingScope(false);
    };
  }, [atlas, loadAtlasWorkspace, online, saving, scopeReady, targetScope]);
  useEffect(() => { document.title = db.settings.shopName; }, [db.settings.shopName]);
  const palette = brandPalette(db.settings.branding) as CSSProperties;
  const initials = activeUser?.name.split(' ').map((part) => part[0]).slice(0, 2).join('');
  const currentPage = [...navItems, ...manageItems].find((item) => item.path === pathname)?.label ?? (pathname === '/settings' ? 'Settings' : 'Workspace');
  const canSearch = ['/products', '/inventory', '/customers', '/repairs'].includes(pathname);
  const setProfile = (id: string) => {
    if (id !== activeUserId) cloudSession.clear();
    setActiveUserId(id);
    sessionStorage.setItem('mobile-store-demo-profile', id);
  };
  async function atlasOperation<T>(run: () => Promise<T>): Promise<T> {
    if (writeLock.current) throw new AtlasRequestError('conflict');
    writeLock.current = true;
    setSaving(true);
    setAtlasStatus('');
    try { return await run(); }
    catch (error) {
      if (error instanceof AtlasRequestError && ['conflict', 'price_changed', 'unavailable', 'atlas_unavailable'].includes(error.code)) setConflict(true);
      setAtlasStatus(atlasMessage(error));
      throw error;
    } finally {
      writeLock.current = false;
      setSaving(false);
    }
  }
  const persist = async (next: Database,minimumPriceReasons?:Record<string,string>) => {
    if (!atlas) {
      const potentialDuplicates=(db.warrantyClaims??[]).flatMap(({replacement})=>replacement?.source==='Supplier'?[replacement]:[]);
      if(potentialDuplicates.length&&next.stockUnits.some((unit)=>potentialDuplicates.some((replacement)=>
          (unit.imei&&replacement.imei===unit.imei)||(unit.serialNumber&&replacement.serial.toLowerCase()===unit.serialNumber.toLowerCase())))){
        throw new Error('Check the IMEI or serial number.');
      }
      if (minimumPriceReasons) {
        if (activeUser?.role !== 'admin') throw new AtlasRequestError('forbidden');
        for (const row of next.products) {
          if (!Object.hasOwn(minimumPriceReasons,row.id)) continue;
          const before = db.products.find(({id})=>id === row.id);
          next = audited(next,'minimum_price_changed',row.id);
          row.pricingVersion = (before?.pricingVersion ?? 0)+1;
        }
      }
      setDb(saveDatabase(next, db.revision));return;
    }
    if (scope !== 'full' && !scope.startsWith('employee:')) throw new AtlasRequestError('conflict');
    const pending = account && grant('catalog.media') ? {
      ...next, media: next.media.map((item) =>
        !db.media.some((previous) => previous.id === item.id) && item.storageProvider === 'local'
          ? { ...item, syncStatus: 'pending' as const } : item),
    } : next;
    await atlasOperation(async () => { setDb(scope === 'full' ? await atlas.save(pending,minimumPriceReasons) : await atlas.scopedSave(scope.slice('employee:'.length),db,pending)); });
  };
  const localLeasePosting = !atlas && activeUser?.role === 'admin' && ['127.0.0.1','localhost','[::1]'].includes(window.location.hostname);
  const localWarrantyPosting = !atlas && ['admin','manager'].includes(activeUser?.role??'') &&
    ['127.0.0.1','localhost','[::1]'].includes(window.location.hostname);
  const writeWarranty = async (command:WarrantyCommand) => {
    if(!activeUser||!allowed('/warranty')) throw new Error('You do not have permission to access this workspace or perform this action.');
    if(account&&atlas) return atlasOperation(async()=>{
      const result=await atlas.warrantyWrite(command);
      try { await loadAtlasWorkspace(targetScope); }
      catch(failure) { setConflict(true);setAtlasStatus(atlasMessage(failure)); }
      return result;
    }).catch((failure)=>{throw new Error(atlasMessage(failure));});
    if(!localWarrantyPosting || !['admin','manager'].includes(activeUser.role))throw new Error('Warranty changes are disabled in this workspace.');
    if(command.revision!==db.revision)throw new Error(atlasMessage(new AtlasRequestError('conflict')));
    try {
      const result=warrantyMutation({
        sales:db.sales,claims:db.warrantyClaims??[],verifications:db.warrantyVerifications??[],
        units:db.stockUnits,products:db.products,customers:db.customers,
      },command,{id:activeUser.id,name:activeUser.name,role:activeUser.role === 'admin' ? 'admin' : 'manager'},new Date());
      const replace=<T extends {id:string},>(items:T[],item?:T)=>item
        ? [...items.filter(({id})=>id!==item.id),item] : items;
      await persist(audited({...db,warrantyClaims:replace(db.warrantyClaims??[],result.claim),
        warrantyVerifications:replace(db.warrantyVerifications??[],result.verification),
        products:result.product?db.products.map((item)=>item.id===result.product!.id?result.product!:item):db.products,
        stockUnits:result.unit?db.stockUnits.map((item)=>item.id===result.unit!.id?result.unit!:item):db.stockUnits,
        stockMovements:result.movement?[...db.stockMovements,result.movement]:db.stockMovements,
      },'warranty_'+command.action,result.claim?.id??result.verification?.id));
      return {...result,revision:db.revision+1};
    } catch(failure) {
      throw new Error(failure instanceof WarrantyError?atlasMessage(new AtlasRequestError(failure.code)):'Could not save changes in this browser.');
    }
  };
  const writeLease = async (operation:LeaseOperation, command:LeaseCommand) => {
    if (!activeUser || (account ? !grant('leases.' + operation) : activeUser.role !== 'admin')) throw new Error('This account cannot manage leases.');
    if (account && atlas) {
      return atlasOperation(async()=>{
        const result=await atlas.leaseWrite(operation,command);
        try { await loadAtlasWorkspace(targetScope); }
        catch (failure) { setConflict(true); setAtlasStatus(atlasMessage(failure)); }
        return result.sale;
      }).catch((failure)=>{throw new Error(atlasMessage(failure));});
    }
    if (!localLeasePosting) throw new Error('Lease posting is disabled in this workspace.');
    try {
      const result=leaseMutation(db,operation,command,activeUser.id,new Date());
      const next={...db,
        sales:operation==='create'?[...db.sales,result.sale]:db.sales,
        products:result.product?db.products.map((row)=>row.id===result.product!.id?result.product!:row):db.products,
        stockUnits:result.unit?db.stockUnits.map((row)=>row.id===result.unit!.id?result.unit!:row):db.stockUnits,
        stockMovements:result.movement?[...db.stockMovements,result.movement]:db.stockMovements,
        payments:result.payment?[...db.payments,result.payment]:db.payments,
      };
      await persist(audited(next,operation==='create'?'lease_created':operation==='pay'?'lease_payment_recorded':'lease_payment_reversed',result.payment?.id??result.sale.id));
      return result.sale;
    } catch(failure) {
      throw new Error(failure instanceof LeaseError?atlasMessage(new AtlasRequestError(failure.code)):'Could not save changes in this browser.');
    }
  };
  const counterReceipt = async (result: CounterReceipt) => {
    if (result.changes && result.revision === db.revision + 1) {
      const { products, stockUnits, customers } = result.changes;
      const stock = new Map(products.map((row) => [row.id, row.stock]));
      const units = new Map(stockUnits.map((row) => [row.id, row.status]));
      const credit = new Map(customers.map((row) => [row.id, row.outstanding]));
      setDb((current) => ({
        ...current, revision: result.revision,
        products: current.products.map((row) => ({ ...row, stock: stock.get(row.id) ?? row.stock })),
        stockUnits: current.stockUnits.map((row) => ({ ...row, status: units.get(row.id) ?? row.status })),
        customers: current.customers.map((row) => ({ ...row, outstanding: credit.get(row.id) ?? row.outstanding })),
      }));
      setCounterSaleCount((count) => count + 1);
    } else {
      // Replay and lookup identify the receipt without asserting that unrelated stock is current.
      try { await loadAtlasWorkspace('counter'); }
      catch (failure) { setAtlasStatus(atlasMessage(failure)); }
    }
    const media = result.media;
    if (media) setDb((current) => ({
      ...current, media: [...current.media.filter((item) => item.id !== media.id), media],
    }));
    return result.sale;
  };
  const recoverCheckout = atlas ? async () => atlasOperation(async () => {
    if (scope === 'counter') return counterReceipt(await atlas.recoverCounter());
    const result = await atlas.recoverCheckout();
    setDb(result.database);
    return result.sale;
  }) : undefined;
  const checkout = atlas ? async (request: CheckoutRequest) => atlasOperation(async () => {
    if (scope === 'counter') return counterReceipt(await atlas.checkoutCounter(request, db.revision));
    const result = await atlas.checkout(request, db.revision);
    setDb(result.database);
    return result.sale;
  }) : undefined;
  const lowStock = db.products.filter((product) => product.active && product.stock <= product.lowStockAt);

  if (!atlas && (pathname === '/login' || (pathname === '/' && !demoEntered))) {
    return <MediaCatalog.Provider value={db.media}><DemoEntry settings={db.settings} palette={palette} users={db.users.filter((user) => user.active)} currentId={activeUser?.active ? activeUser.id : undefined} onEnter={(id) => {
      setProfile(id);
      sessionStorage.setItem('mobile-store-demo-entered', 'yes');
      setDemoEntered(true);
      navigate('/', { replace: true });
    }} /></MediaCatalog.Provider>;
  }

  const renderLinks = (items: typeof navItems) => items.filter(({ path }) => allowed(path)).map(({ label, path, icon: Icon }) =>
    <NavLink key={path} to={path} end={path === '/'} aria-label={t(label)} title={collapsed ? t(label) : undefined}
      onClick={() => { setSearch(''); setSidebarOpen(false); }} className="nav-link">
      <Icon size={19} strokeWidth={1.8} /><LocalizedLabel copy={label} />
      {label === 'Products' && lowStock.length > 0 && <i>{lowStock.length}</i>}
    </NavLink>
  );

  return <AccessProvider value={account}><MediaCatalog.Provider value={db.media}><div style={palette} className={`app-shell${collapsed ? ' rail-collapsed' : ''}`}>
    <aside id="workspace-navigation" className={`sidebar${sidebarOpen ? ' sidebar-open' : ''}`}>
      <div className="brand"><NavLink to="/" onClick={() => setSidebarOpen(false)} aria-label={db.settings.shopName}><StoreBrand settings={db.settings} /></NavLink>
        <button ref={closeButton} className="icon-button sidebar-close" onClick={closeNavigation} aria-label={t("Close navigation")}><X size={20} /></button>
      </div>
      <div className="sidebar-scroll">
        {navItems.some(({path}) => allowed(path)) && <nav aria-label={t("Workspace")}><div className="nav-label">{t("Workspace")}</div><div className="nav-list">{renderLinks(navItems)}</div></nav>}
        {manageItems.some(({path}) => allowed(path)) && <nav aria-label={t("Management")}><div className="nav-label">{t("Management")}</div><div className="nav-list">{renderLinks(manageItems)}</div></nav>}
      </div>
      <div className="sidebar-bottom">
        <NavLink to="/settings" className="nav-link settings-link" aria-label={t('Settings')} onClick={() => setSidebarOpen(false)}>
          <Settings2 size={24} /><LocalizedLabel copy="Settings" />
        </NavLink>
        {account ? <button type="button" className="secondary-button" onClick={() => void onLogout?.()}>{t('Sign out')}</button> :
        <NavLink to={atlas ? "/settings" : "/login"} onClick={() => setSidebarOpen(false)} className="profile" aria-label={t('Switch demo profile. {name} {role}', { name: activeUser?.name ?? '', role: roleLabel })}>
          <div className="profile-avatar">{initials || <UserRound size={16} />}</div>
          <div className="profile-copy"><strong>{activeUser?.name ?? t('Choose a profile')}</strong><span>{roleLabel} {t("· Demo")}</span></div>
        </NavLink>}
      </div>
    </aside>
    {sidebarOpen && <button className="scrim" aria-label={t("Close menu")} onClick={closeNavigation} />}
    {!sidebarOpen && <a className="skip-link" href="#main-content">{t('Skip to main content')}</a>}
    <main id="main-content" tabIndex={-1} className="main-area" inert={sidebarOpen}>
      <header className="topbar">
        <div className="topbar-left">
          <button ref={menuButton} className="icon-button menu-button" onClick={() => setSidebarOpen(true)} aria-controls="workspace-navigation" aria-expanded={sidebarOpen} aria-label={t("Open navigation")}><Menu size={24} /><span>{t("Menu")}</span></button>
          <button className="icon-button rail-toggle" onClick={() => setCollapsed(!collapsed)} aria-controls="workspace-navigation" aria-expanded={!collapsed} aria-label={t(collapsed ? 'Expand navigation' : 'Collapse navigation')}>{collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}</button>
          <div className="breadcrumb"><span>{t("Workspace")}</span><b aria-hidden="true">/</b><strong>{t(currentPage)}</strong></div>
        </div>
        <div className="topbar-right">
          {canSearch && allowed(pathname) && <label className="searchbox"><Search size={16} /><input aria-label={t('Search {page}', { page: t(currentPage) })} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('Search {page}', { page: t(currentPage) })} /></label>}
          {allowed("/products") && <NavLink to="/products" className="icon-button notification" aria-label={t('{count} low stock alerts', { count: lowStock.length })}><Bell size={19} />{lowStock.length > 0 && <i />}</NavLink>}
          <NavLink to={atlas ? "/settings" : "/login"} className="top-profile" aria-label={t(account ? "Settings" : "Switch demo profile")}><div className="profile-avatar">{initials || <UserRound size={16} />}</div><div><strong>{activeUser?.name ?? t('Demo profile')}</strong><span>{roleLabel}</span></div></NavLink>
        </div>
      </header>
      {account && home === '/settings' && <p className="form-hint" role="status">{t('No business pages are assigned. Contact your POS administrator.')}</p>}
      {accountError && <p className="form-error" role="alert">{t(accountError)}</p>}
      {atlas && <section className="panel atlas-status">
        <strong>{t(account ? 'Authenticated workspace' : 'Atlas development workspace')}</strong>
        <span role={atlasStatus ? 'alert' : 'status'}>{t(!online ? 'Offline. Atlas changes and checkout are paused.'
          : saving || loadingScope ? 'Atlas operation pending' : atlasStatus || 'Atlas records loaded')}</span>
        <button className="secondary-button" disabled={!online || saving || loadingScope} onClick={() => {
          void atlasOperation(() => loadAtlasWorkspace(targetScope)).catch(() => {});
        }}>{t('Reload Atlas records')}</button>
        {!account && <a className="secondary-button" href="/?mode=demo">{t('Open browser demo')}</a>}
      </section>}
      <div inert={!!atlas && (!online || saving || conflict)}>
      {!allowed(pathname) ? <Navigate to={account ? home : demoEntered ? '/' : '/login'} replace/> : scopeReady && <Routes><Route path="/login" element={<Navigate to={home} replace/>}/><Route path="/" element={<Dashboard db={db} canManage={allowed("/products")} excludePayroll={!!account && account.role !== 'admin'} />} /><Route path="/pos" element={<Pos canApproveLoss={account ? account.role === 'admin' : atlas ? true : activeUser?.role === 'admin'} canSeeCost={grant('pos.cost')} db={db} onSave={persist} atlasCheckout={checkout} quoteCheckout={account ? atlas?.quoteCheckout : undefined} savedSaleCount={scope === 'counter' ? counterSaleCount : undefined} authenticated={!!account} recoverCheckout={atlas?.hasPendingCheckout() ? recoverCheckout : undefined} />} /><Route path="/products" element={<Products db={db} search={search} onSave={persist} owner={activeUser?.role === "admin"} />} /><Route path="/inventory" element={<Inventory db={db} search={search} onSave={persist} />} /><Route path="/customers" element={<CustomerManager canManageLeases={allowed("/leases")} db={db} search={search} onSave={persist} historyConnection={initialCounterSaleCount === undefined || !allowed("/invoices") ? undefined : atlas} />} /><Route path="/leases/:leaseId?" element={<PhoneLeasing db={db} connection={account ? atlas : undefined}
    localPosting={localLeasePosting} onWrite={writeLease}/>}/><Route path="/repairs" element={<Repairs canManageParts={account ? grant('repairs.parts') && grant('repairs.cost') : allowed('/inventory')} db={db} search={search} onSave={persist} preserveRecords={!!atlas} hideCosts={!grant('repairs.cost')} />} /><Route path="/warranty/:claimId?" element={<WarrantyClaims db={db} owner={activeUser?.role==='admin'} connection={account?atlas:undefined}
    localPosting={localWarrantyPosting} onWrite={writeWarranty}/>}/><Route path="/finance" element={<Finance db={db} onSave={persist} connection={scope === 'finance' ? atlas : undefined}
    directory={scope === 'finance' ? financeDirectory : undefined} connected={!!atlas}
    canCreate={account ? grant('finance.income') || grant('finance.expense') : activeUser?.role === 'admin'} canEdit={activeUser?.role === 'admin' && (!atlas || scope === 'finance')}/>} /><Route path="/reloads" element={<Reloads canConfigure={account ? grant('reloads.setup') : activeUser?.role === "admin"} db={db} onSave={persist} authenticated={!!account} hideProfit={!grant('reloads.cost')} />} /><Route path="/employees" element={<Employees db={db} onSave={persist} />} /><Route path="/reports" element={<Reports db={db} excludePayroll={!!account && account.role !== 'admin'} authenticated={!!account} />} /><Route path="/invoices" element={<Invoices canManageLeases={allowed("/leases")} db={db} authenticated={!!account} connection={initialCounterSaleCount === undefined ? undefined : atlas} canReadLedger={account ? grant('customers.credit') : allowed('/customers')} canFindStock={allowed("/inventory")} />} /><Route path="/users" element={account && atlas ? <Accounts connection={atlas} employees={db.employees}/> : <UsersPage db={db} onSave={persist} />} /><Route path="/backup" element={<Backup db={db} onSave={persist} atlas={!!atlas} serverExport={account ? atlas?.backup : undefined} />} /><Route path="/settings" element={<Settings db={db} onSave={persist} admin={activeUser?.role === "admin"} atlas={!!atlas}/>} /><Route path="*" element={<ComingSoon />} /></Routes>}
        {scopeReady && (scope === 'full' || scope === 'employee:products') && (account ? grant('catalog.media') : activeUser?.role === 'admin') && <div className="page-content settings-page" hidden={pathname !== '/settings' || scope === 'employee:products'}>
          <CloudMediaPanel db={db} onSave={persist} atlas={!!atlas} paused={saving || conflict} getToken={account ? atlas?.getToken : undefined} productOnly={!!account && account.role !== 'admin'}/>
        </div>}
      </div>
    </main>
  </div></MediaCatalog.Provider></AccessProvider>;
}

function Products({ db, search, onSave, owner }: { db: Database; search: string; owner: boolean; onSave: (database: Database,minimumPriceReasons?:Record<string,string>) => Promise<void> }) {
  const { t, label, preferences } = usePreferences();
  const grant = useAccess();
  const [missingMinimum, setMissingMinimum] = useState(false);
  const employee = useEmployeeAccount();
  const maySeeMinimum = owner || !!employee && grant('catalog.minimum.view');
  const [selection, setSelection] = useState<CategorySelection>({ parent: '', child: '' });
  const [unitProduct, setUnitProduct] = useState<Database['products'][number] | null>(null);
  const categories = useMemo(() => new Map(db.categories.map((item) => [item.id, item])), [db.categories]);
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState<Database['products'][number] | null>(null);
  const filtered = useMemo(() => db.products.filter((product) =>
    matchesCategory(product, categories, selection.parent, selection.child) && matchesProductSearch(product, search) &&
      (!missingMinimum || product.minimumPrice === undefined)),
  [db.products, categories, selection, search,missingMinimum]);
  const saveProductState = async (product: Database['products'][number], active?: boolean) => {
    const products = active === undefined ? db.products.filter((item) => item.id !== product.id)
      : db.products.map((item) => item.id === product.id ? { ...item, active } : item);
    const action = active === undefined ? 'Product deleted.' : active ? 'Product restored.' : 'Product archived.';
    await onSave(audited({ ...db, products }, action, product.id));
    setMessage(t(action));
  };
  const persistUnits = async (units: StockUnit[], productId: string) => {
    const inStock = units.filter((unit) => unit.productId === productId && unit.status === 'In stock').length;
    const oldUnits = db.stockUnits.filter((unit) => unit.productId === productId);
    const newUnits = units.filter((unit) => unit.productId === productId);
    const now = new Date().toISOString();
    const added = newUnits.filter((unit) => !oldUnits.some((old) => old.id === unit.id)).map((unit) => ({ id: `mov-${Date.now()}-${unit.id}`, productId, unitId: unit.id, quantityChange: 1, type: 'Stock received' as const, occurredAt: now, note: `IMEI ${unit.imei || 'not recorded'} received` }));
    const removed = oldUnits.filter((unit) => !newUnits.some((next) => next.id === unit.id)).map((unit) => ({ id: `mov-${Date.now()}-${unit.id}`, productId, unitId: unit.id, quantityChange: -1, type: 'Stock removed' as const, occurredAt: now, note: `IMEI ${unit.imei || 'not recorded'} removed` }));
    const changed = newUnits.flatMap((unit) => { const old = oldUnits.find((item) => item.id === unit.id); return old && old.status !== unit.status ? [{ id: `mov-${Date.now()}-${unit.id}`, productId, unitId: unit.id, quantityChange: (unit.status === 'In stock' ? 1 : 0) - (old.status === 'In stock' ? 1 : 0), type: 'Status changed' as const, occurredAt: now, note: `IMEI ${unit.imei || 'not recorded'}: ${old.status} → ${unit.status}` }] : []; });
    await onSave({ ...db, stockUnits: units, stockMovements: [...added, ...removed, ...changed, ...db.stockMovements], products: db.products.map((product) => product.id === productId ? { ...product, stock: inStock } : product) });
  };
  return <div className="page-content"><div className="page-heading"><div><div className="eyebrow">{t("CATALOGUE")} <span className="live-dot"/> {db.products.length} {t("PRODUCTS")}</div><h1>{label("Products")}</h1><p>{t("Keep your catalogue, individual phone IMEIs and stock levels in one place.")}</p></div></div>{message && <p role="status">{message}</p>}<CatalogControls db={db} onSave={onSave} owner={owner} maySeeMinimum={maySeeMinimum} editing={editing} setEditing={setEditing}/><section className="panel table-panel"><div className="table-toolbar"><CategoryFilters categories={db.categories} selection={selection} onSelect={setSelection}/>{maySeeMinimum && <label className="checkbox-line"><input type="checkbox" checked={missingMinimum} onChange={(event) => setMissingMinimum(event.target.checked)}/>{t('Without a minimum price')}</label>}<span className="result-count">{filtered.length} {t("products")}</span></div><div className="table-wrap" tabIndex={0} role="region" aria-label={t("Scrollable table")}><table><thead><tr><th>{t("PRODUCT")}</th><th>{t("SKU / BARCODE")}</th><th>{t("CATEGORY")}</th><th>{t("Cash selling price")}</th>{grant('catalog.cost') && <th>{t("PURCHASE COST")}</th>}{maySeeMinimum && <th>{t('Minimum selling price')}</th>}<th>{t("IN STOCK")}</th><th>{t("IMEI TRACKING")}</th><th>{t("STATUS")}</th></tr></thead><tbody>{filtered.map((product) => { const isPhone = tracksUnits(product); const item = categories.get(product.category); const parent = item?.parentId ? categories.get(item.parentId) : undefined; const units = db.stockUnits.filter((unit) => unit.productId === product.id); return <tr key={product.id}><td className="record-cell"><div className="table-product"><ProductImage product={product} categories={db.categories} fallback={<div className="product-thumb" aria-hidden="true">{isPhone ? <Smartphone size={17}/> : <Package size={17}/>}</div>}/><strong>{product.name}</strong></div><div className="record-actions">{['catalog.edit','catalog.price','catalog.cost.write','catalog.media'].some(grant) && <button className="subtle-button" onClick={() => setEditing(product)} aria-label={t("Edit {name}", { name: product.name })}><Pencil size={18}/>{t("Edit")}</button>}
    {grant('catalog.archive') && <RecordAction action={product.active ? 'Archive' : 'Restore'} recordType="Product" name={product.name}
      details={product.active ? 'This product will leave the POS catalogue. Stock, photos and history are retained. You can restore it.' : 'This product will return to the POS catalogue.'}
      blocked={!product.active && (!item?.active || (parent && !parent.active)) ? 'Restore the category before restoring this product.' : undefined}
      onConfirm={() => saveProductState(product, !product.active)}/>}
    {grant('catalog.delete') && <RecordAction action="Delete" recordType="Product" name={product.name}
      details="Permanently delete this unused product. Its saved photo is retained." blocked={product.minimumPrice !== undefined ? 'Remove the configured minimum price before deleting this product.' : removalBlock(db, 'products', product)}
      onConfirm={() => saveProductState(product)}/>}
    </div></td><td><span className="mono">{product.sku}</span><small className="barcode">{product.barcode}</small></td><td><span className="category-badge" data-category-color={item && catalogCategoryColor(item)}>{parent && `${categoryLabel(parent, preferences.language)} / `}{item ? categoryLabel(item, preferences.language) : product.category}</span></td><td className="price-cell">{currency(product.unitPrice)}
      {product.creditPrice !== undefined && <small className="barcode">{t('Credit price')}: {currency(product.creditPrice)}</small>}
      {product.discountPrice !== undefined && <small className="barcode">{t('Discount price')}: {currency(product.discountPrice)}</small>}
    </td>{grant('catalog.cost') && <td>{currency(product.costPrice)}</td>}{maySeeMinimum && <td>{product.minimumPrice === undefined ? t('Not configured') : currency(product.minimumPrice)}</td>}<td><strong>{product.stock}</strong><span className="muted"> {t("units")}</span></td><td>{isPhone && grant('inventory.move') ? <button className="imei-link" onClick={() => setUnitProduct(product)}><Smartphone size={13}/>{units.length} {t("devices")}</button> : <span className="muted">—</span>}</td><td><span className={`status ${product.stock === 0 ? 'status-red' : product.stock <= product.lowStockAt ? 'status-amber' : 'status-green'}`}><i/>{t(!product.active ? 'Inactive' : product.stock === 0 ? 'Out of stock' : product.stock <= product.lowStockAt ? 'Low stock' : 'In stock')}</span></td></tr>; })}</tbody></table>{filtered.length === 0 && <div className="table-empty">{t("No products match this search.")}</div>}</div></section><div className="repair-note"><span className="simulated-badge">{t("IMEI INVENTORY")}</span><span>{t("Phones are tracked per device. Accessories remain quantity-based.")}</span></div>{unitProduct && grant('inventory.move') && <PhoneUnits db={db} product={unitProduct} onClose={() => setUnitProduct(null)} onSave={persistUnits}/>}</div>;
}

function PhoneUnits({ db, product, onClose, onSave }: { db: Database; product: Database['products'][number]; onClose: () => void; onSave: (units: StockUnit[], productId: string) => Promise<void> }) {
  const { t, label } = usePreferences();
  const grant = useAccess();

  const [imei, setImei] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [color, setColor] = useState('');
  const [condition, setCondition] = useState<StockUnit['condition']>('New');
  const [costPrice, setCostPrice] = useState(grant('inventory.cost.write') ? String(product.costPrice) : '0');
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [editingImei, setEditingImei] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const units = db.stockUnits.filter((unit) => unit.productId === product.id);
  const changeStatus = (unit: StockUnit, status: StockUnitStatus) => {
    if (['Sold','Warranty issued'].includes(unit.status)||['Sold','Warranty issued'].includes(status)) return;
    void onSave(db.stockUnits.map((item) => item.id === unit.id ? { ...item, status } : item), product.id).catch(() => setError(t("Could not save changes in this browser."))); };
  const saveLegacyImei = async (unit: StockUnit) => {
    if (unit.status==='Warranty issued') return;
    const value = editingImei.trim();
    if (!/^\d{14,16}$/.test(value)) { setError(t("IMEI must contain 14 to 16 digits.")); return; }
    if (db.stockUnits.some((item) => item.id !== unit.id && item.imei === value)) { setError(t("That IMEI is already recorded in inventory.")); return; }
    try { await onSave(db.stockUnits.map((item) => item.id === unit.id ? { ...item, imei: value } : item), product.id); } catch { setError(t("Could not save changes in this browser.")); return; } setEditingUnitId(null); setEditingImei(''); setError('');
  };
  const addUnit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (db.stockUnits.some((unit) => unit.imei.trim() === imei.trim())) { setError(t("That IMEI is already recorded in inventory.")); return; }
    if (serialNumber.trim() && db.stockUnits.some((unit) => unit.serialNumber.trim().toLowerCase() === serialNumber.trim().toLowerCase())) {
      setError(t('That serial number is already recorded in inventory.')); return;
    }
    const amount = Number(costPrice);
    if (!Number.isFinite(amount) || amount < 0) { setError(t("Enter a valid non-negative cost.")); return; }
    const unit: StockUnit = { id: `unit-${Date.now()}`, productId: product.id, imei: imei.trim(), serialNumber: serialNumber.trim(), color: color.trim(), condition, status: 'In stock', costPrice: amount, receivedAt: todayInColombo() };
    try { await onSave([...db.stockUnits, unit], product.id); } catch { setError(t("Could not save changes in this browser.")); return; } setImei(''); setSerialNumber(''); setColor(''); setError('');
  };
  return <ModalBackdrop onClose={onClose}><section className="repair-modal unit-modal" role="dialog" aria-modal="true" aria-labelledby="unit-modal-title"><header className="modal-header"><div><span className="eyebrow">{t("SERIALIZED INVENTORY ·")} {units.length} {t("DEVICES")}</span><h2 id="unit-modal-title">{product.name}</h2><p>{t("Each physical phone is recorded by its unique IMEI.")}</p></div><button className="icon-button" aria-label={t("Close IMEI inventory")} onClick={onClose}><X size={19}/></button></header>{message && <p className="record-action-copy" role="status">{message}</p>}<div className="unit-list">{units.map((unit) => <div className="unit-row" key={unit.id}><div className="unit-phone-icon"><Smartphone size={17}/></div><div className="unit-ident">{unit.imei ? <strong>{t("IMEI")} {unit.imei}</strong> : unit.status==='Warranty issued' ? <strong>{t('Warranty issued')}</strong> : editingUnitId === unit.id ? <div className="legacy-imei-edit"><input autoFocus aria-label={t("Enter device IMEI")} inputMode="numeric" maxLength={16} value={editingImei} onChange={(event) => setEditingImei(event.target.value.replace(/\D/g, ''))} placeholder={t("Enter IMEI")}/><button type="button" onClick={() => saveLegacyImei(unit)}>{t("Save")}</button></div> : <button className="record-imei" onClick={() => { setEditingUnitId(unit.id); setEditingImei(''); setError(''); }}>{t("+ Record IMEI")}</button>}<small>{unit.color || t('Color not recorded')} · {t(unit.condition)}{unit.serialNumber ? ` · S/N ${unit.serialNumber}` : ''}</small></div><div className="unit-received"><small>{t("Received")}</small><span>{unit.receivedAt || t('Legacy stock')}</span></div><select disabled={(unit.status === 'Sold'||unit.status === 'Warranty issued')} aria-label={t('Set IMEI {imei} status', { imei: unit.imei || t('Not recorded') })} value={unit.status} onChange={(event) => changeStatus(unit, event.target.value as StockUnitStatus)}>{(['In stock', 'Reserved', 'Sold', 'In repair', 'Warranty issued'] as StockUnitStatus[]).map((status) => <option key={status} value={status} disabled={status === 'Sold'||status === 'Warranty issued'}>{t(status)}</option>)}</select><RecordAction action="Remove" recordType="IMEI" name={unit.imei || unit.serialNumber || unit.id}
      details="Permanently remove this inventory unit and record a stock movement of minus one."
      blocked={removalBlock(db, 'stockUnits', unit)}
      onConfirm={async () => {
        await onSave(db.stockUnits.filter((item) => item.id !== unit.id), product.id);
        setMessage(t('Inventory unit removed.'));
      }}/></div>)}{units.length === 0 && <div className="table-empty">{t("No individual devices recorded yet.")}</div>}</div><form className="unit-add-form" onSubmit={addUnit}><h3><Plus size={15}/> {t("Receive a phone")}</h3><div className="unit-form-grid"><label>{t("IMEI")}<input required inputMode="numeric" pattern="[0-9]{14,16}" maxLength={16} value={imei} onChange={(event) => setImei(event.target.value.replace(/\D/g, ''))} placeholder={t("15 digit IMEI")}/></label><label>{t("Serial number")} <span className="optional">{t("Optional")}</span><input value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} placeholder={t("Serial number")}/></label><label>{t("Color")}<input value={color} onChange={(event) => setColor(event.target.value)} placeholder={t("Device color")}/></label><label>{t("Condition")}<select value={condition} onChange={(event) => setCondition(event.target.value as StockUnit['condition'])}><option value={"New"}>{t("New")}</option><option value={"Used"}>{t("Used")}</option><option value={"Refurbished"}>{t("Refurbished")}</option></select></label>{grant('inventory.cost.write') && <label>{t("Unit cost (LKR)")}<input type="number" min="0" step="1" required value={costPrice} onChange={(event) => setCostPrice(event.target.value)}/></label>}<button className="primary-button" type="submit"><Plus size={15}/> {label("Add device")}</button></div>{error && <div role="alert" className="form-error">{error}</div>}</form><footer className="modal-footer"><button className="secondary-button" onClick={onClose}>{t("Done")}</button></footer></section></ModalBackdrop>;
}

const repairStatuses: RepairStatus[] = ['Received', 'Diagnosing', 'Waiting for parts', 'In progress', 'Ready for pickup', 'Collected'];
const todayInColombo = () => dayInColombo(new Date());
const money = (amount: number) => currency(amount);

function Repairs({ db, search, onSave, preserveRecords, hideCosts, canManageParts }: { canManageParts: boolean; db: Database; search: string; onSave: (database: Database) => Promise<void>; preserveRecords: boolean; hideCosts?: boolean }) {
  const { t, label } = usePreferences();
  const grant = useAccess();
  const mayEdit = ['repairs.notes','repairs.charge','repairs.pay'].some(grant);

  const [statusFilter, setStatusFilter] = useState('All jobs');
  const [statusError, setStatusError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<RepairJob | null>(null);
  const [selectedId, setSelectedJob] = useState<string | null>(null);
  const selectedJob = db.repairs.find((job) => job.id === selectedId);
  const jobs = db.repairs.filter((job) => (statusFilter === 'All jobs' || job.status === statusFilter) && `${job.ticketNumber} ${job.customerName} ${job.customerPhone} ${job.device} ${job.imei ?? ''} ${job.issue}`.toLowerCase().includes(search.toLowerCase()));
  const activeJobs = db.repairs.filter((job) => job.status !== 'Collected').length;
  const readyJobs = db.repairs.filter((job) => job.status === 'Ready for pickup').length;
  const dueToday = db.repairs.filter((job) => job.dueDate <= todayInColombo() && job.status !== 'Collected').length;
  const updateStatus = async (job: RepairJob, status: RepairStatus) => {
    setStatusError('');
    try {
      await onSave({ ...db, repairs: db.repairs.map((item) => item.id === job.id ? { ...item, status, ...(status === 'Collected' && !item.collectedOn && { collectedOn: todayInColombo() }) } : item) });
    } catch {
      if (!preserveRecords) setStatusError(t('Could not save changes in this browser.'));
    }
  };
  const saveJob = async (job: RepairJob) => {
    const previous = db.repairs.find((item) => item.id === job.id);
    const savedJob = previous && job.amountPaid > previous.amountPaid ? { ...job, paidAt: todayInColombo() } : job;
    const exists = Boolean(previous);
    await onSave({ ...db, repairs: exists ? db.repairs.map((item) => item.id === job.id ? savedJob : item) : [savedJob, ...db.repairs] });
    setShowForm(false); setEditing(null);
  };
  const openNew = () => { setEditing(null); setShowForm(true); };
  const openEdit = (job: RepairJob) => { setEditing(job); setShowForm(true); setSelectedJob(null); };
  return <div className="page-content repairs-page">
    <div className="page-heading"><div><div className="eyebrow">{t("SERVICE DESK")} <span className="live-dot"/> {activeJobs} {t("OPEN JOBS")}</div><h1>{label("Repairs")}</h1><p>{t("Track repair jobs from device drop-off through customer collection.")}</p></div>{grant('repairs.intake') && <button className="primary-button" onClick={openNew}><Plus size={17}/> {label("New repair job")}</button>}</div>
    <div className="repair-stats"><div className="repair-stat"><span className="repair-stat-icon blue"><ClipboardList size={17}/></span><div><small>{t("Active jobs")}</small><strong>{activeJobs}</strong></div></div><div className="repair-stat"><span className="repair-stat-icon green"><Smartphone size={17}/></span><div><small>{t("Ready for pickup")}</small><strong>{readyJobs}</strong></div></div><div className="repair-stat"><span className="repair-stat-icon amber"><CalendarDays size={17}/></span><div><small>{t("Due today / overdue")}</small><strong>{dueToday}</strong></div></div><div className="repair-stat"><span className="repair-stat-icon violet"><Banknote size={17}/></span><div><small>{t("Potential charges")}</small><strong>{money(db.repairs.filter((job) => job.status !== 'Collected').reduce((sum, job) => sum + job.charge, 0))}</strong></div></div></div>
    <section className="panel repair-panel"><div className="repair-toolbar"><div className="repair-filters">{['All jobs', ...repairStatuses].map((status) => <button key={status} className={statusFilter === status ? 'selected' : ''} onClick={() => setStatusFilter(status)}>{t(status)}<span>{status === 'All jobs' ? db.repairs.length : db.repairs.filter((job) => job.status === status).length}</span></button>)}</div><span className="result-count">{jobs.length} {t(jobs.length === 1 ? 'job' : 'jobs')}</span></div>
      {statusError && <p className="form-error" role="alert">{statusError}</p>}
      {jobs.length ? <div className="repair-list">{jobs.map((job) => <article className="repair-card" key={job.id}>
        <div className="repair-card-main"><div className="repair-device-icon"><Smartphone size={21}/></div><div className="repair-primary"><div className="repair-ticket-line"><button className="ticket-link" onClick={() => setSelectedJob(job.id)}>{job.ticketNumber}</button><span className={`repair-status status-${job.status.toLowerCase().replaceAll(' ', '-')}`}><i/>{t(job.status)}</span></div><h3>{job.device}</h3><p>{job.issue}</p></div><div className="repair-customer"><span>{t("CUSTOMER")}</span><strong>{job.customerName}</strong><small>{job.customerPhone}</small></div><div className="repair-due"><span>{t('Collection deadline')}</span><strong className={job.dueDate <= todayInColombo() && job.status !== 'Collected' ? 'overdue' : ''}>{new Date(`${job.dueDate}T12:00:00`).toLocaleDateString('en-LK',{day:'2-digit',month:'short',year:'numeric'})}</strong><small>{job.status === 'Collected' ? (job.collectedOn ?? '') :
          collectionDaysLeft(job.dueDate) < 0 ? t('Collection overdue') : t('{days} days remaining', { days: collectionDaysLeft(job.dueDate) })}</small></div><div className="repair-charge"><span>{t("EST. CHARGE")}</span><strong>{money(job.charge)}</strong></div><div className="repair-actions">{grant('repairs.status') && <select aria-label={t('Update {ticket} status', { ticket: job.ticketNumber })} value={job.status} onChange={(event) => updateStatus(job, event.target.value as RepairStatus)}>{repairStatuses.map((status) => <option key={status} value={status}>{t(status)}</option>)}</select>}{mayEdit && <button className="icon-button" aria-label={t('Edit {ticket}', { ticket: job.ticketNumber })} onClick={() => openEdit(job)}><Pencil size={24}/>{t("Edit")}</button>}</div></div>
        <div className="repair-card-meta"><span><CalendarDays size={13}/> {t("Received")} {new Date(`${job.receivedAt}T12:00:00`).toLocaleDateString('en-LK',{day:'2-digit',month:'short'})}</span>{job.imei && <span><Smartphone size={13}/> {t("IMEI")} {job.imei}</span>}{job.estimatedCost > 0 && <span>{t("Est. cost")} {money(job.estimatedCost)}</span>}</div>
      </article>)}</div> : <div className="repair-empty"><div className="empty-repair-icon"><Wrench size={22}/></div><strong>{t(db.repairs.length ? 'No matching repair jobs' : 'No repair jobs yet')}</strong><p>{t(db.repairs.length ? 'Try a different filter or search term.' : 'Register a customer device to start tracking its repair.')}</p>{!db.repairs.length && grant('repairs.intake') && <button className="primary-button" onClick={openNew}><Plus size={16}/> {label("Create first repair job")}</button>}</div>}
    </section>
    <div className="repair-note">{!preserveRecords && <span className="simulated-badge">{t("DEMO TRACKING")}</span>}<span>{t("Record consumed parts from stock or link an existing POS invoice in the repair ticket.")}</span></div>
    {showForm && <RepairForm hideCosts={hideCosts} db={db} job={editing} onClose={() => { setShowForm(false); setEditing(null); }} onSave={saveJob}/>}
    {selectedJob && <RepairDetail parts={<RepairParts db={db} job={selectedJob} allowed={canManageParts} onSave={onSave}/>} shopName={db.settings.shopName} hideCosts={hideCosts} job={selectedJob} onClose={() => setSelectedJob(null)} onEdit={() => openEdit(selectedJob)}/>}
  </div>;
}

function RepairForm({ hideCosts, db, job, onClose, onSave }: { hideCosts?: boolean; db: Database; job: RepairJob | null; onClose: () => void; onSave: (job: RepairJob) => Promise<void> }) {
  const { t } = usePreferences();
  const grant = useAccess();
  const notesEditable = !job || grant('repairs.notes');
  const chargeEditable = grant('repairs.charge');
  const payEditable = grant('repairs.pay');

  const [customerId, setCustomerId] = useState(job?.customerId ?? db.customers.find((customer) => customer.active !== false)?.id ?? '');
  const selectableCustomers = db.customers.filter((customer) => customer.active !== false || customer.id === job?.customerId);
  const selectedCustomer = selectableCustomers.find((customer) => customer.id === customerId);
  const [device, setDevice] = useState(job?.device ?? '');
  const [imei, setImei] = useState(job?.imei ?? '');
  const [issue, setIssue] = useState(job?.issue ?? '');
  const [status, setStatus] = useState<RepairStatus>(job?.status ?? 'Received');
  const [receivedAt, setReceivedAt] = useState(job?.receivedAt ?? todayInColombo());
  const [dueDate, setDueDate] = useState(job?.dueDate ?? collectionDeadline(receivedAt));
  const [batteryReceived, setBatteryReceived] = useState(job?.batteryReceived ?? false);
  const [memoryCardReceived, setMemoryCardReceived] = useState(job?.memoryCardReceived ?? false);
  const [receivedAccessories, setReceivedAccessories] = useState(job?.receivedAccessories ?? '');
  const [estimatedCost, setEstimatedCost] = useState(job?.estimatedCost ? String(job.estimatedCost) : '');
  const enrolledPartsCost = repairPartCost(job);
  const otherCost = Math.round(((job?.actualCost ?? 0) - enrolledPartsCost) * 100) / 100;
  const [actualCost, setActualCost] = useState(otherCost ? String(otherCost) : '');
  const [charge, setCharge] = useState(job?.charge ? String(job.charge) : '');
  const [amountPaid, setAmountPaid] = useState(job?.amountPaid ? String(job.amountPaid) : '');
  const [notes, setNotes] = useState(job?.notes ?? '');
  const [error, setError] = useState('');
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedCustomer || (selectedCustomer.active === false && job?.customerId !== selectedCustomer.id)) { setError(t("Choose a customer before saving.")); return; }
    const nCharge = Number(charge), nCost = Number(estimatedCost || 0), nOtherCost = Number(actualCost || 0), nAmountPaid = Number(amountPaid || 0);
    if ([nCharge, nCost, nOtherCost, nAmountPaid].some((amount) => !Number.isFinite(amount) || amount < 0)) { setError(t("Enter valid non-negative LKR amounts.")); return; }
    if (nAmountPaid > nCharge) { setError(t("Amount received cannot exceed the customer charge.")); return; }
    if (job && nAmountPaid < job.amountPaid) { setError(t("Previously received amounts cannot be removed.")); return; }
    const now = todayInColombo();
    if (receivedAt > now || dueDate < receivedAt) { setError(t('Check the received date and collection deadline.')); return; }
    const collectedOn = job?.collectedOn ?? (status === 'Collected' && job?.status !== 'Collected' ? now : undefined);
    const id = job?.id ?? `rep-${Date.now()}`;
    const ticketPrefix = `RPR-${now.slice(0, 7).replace('-', '')}-`;
    const latestSequence = db.repairs.reduce((latest, item) => item.ticketNumber.startsWith(ticketPrefix) ? Math.max(latest, Number(item.ticketNumber.slice(ticketPrefix.length)) || 0) : latest, 0);
    const sequence = String(latestSequence + 1).padStart(3, '0');
    const repair: RepairJob = { ...job, id, ticketNumber: job?.ticketNumber ?? `${ticketPrefix}${sequence}`, customerId, customerName: job?.amountPaid ? job.customerName : selectedCustomer.name, customerPhone: job?.amountPaid ? job.customerPhone : selectedCustomer.phone, device: device.trim(), ...(imei.trim() ? { imei: imei.trim() } : {}), issue: issue.trim(), status, receivedAt, dueDate, batteryReceived, memoryCardReceived, receivedAccessories: receivedAccessories.trim(), ...(collectedOn && { collectedOn }), estimatedCost: nCost, actualCost: (Math.round(nOtherCost * 100) + Math.round(enrolledPartsCost * 100)) / 100, ...(job?.parts && { parts: job.parts }), charge: nCharge, amountPaid: nAmountPaid, notes: notes.trim() };
    if (job && !notesEditable) {
      for (const field of ['device','imei','issue','notes','customerName','customerId','customerPhone','dueDate','batteryReceived','memoryCardReceived','receivedAccessories'] as const) {
        if (job[field] === undefined) delete repair[field as keyof Partial<RepairJob>];
        else Object.assign(repair,{ [field]:job[field] });
      }
    } else if (!imei.trim()) delete repair.imei;
    try { await onSave(repair); } catch { setError(t("Could not save changes in this browser.")); }
  };
  return <ModalBackdrop onClose={onClose}><section className="repair-modal" role="dialog" aria-modal="true" aria-labelledby="repair-form-title"><header className="modal-header"><div><span className="eyebrow">{t("SERVICE DESK")}</span><h2 id="repair-form-title">{t(job ? 'Update repair job' : 'New repair job')}</h2><p>{t("Capture the device, issue, service costs and any payment received.")}</p></div><button className="icon-button" aria-label={t("Close form")} onClick={onClose}><X size={19}/></button></header><form onSubmit={submit}><div className="repair-form-grid"><label className="form-wide">{t("Customer")}<select aria-label={t("Customer")} required disabled={!notesEditable || !!job?.amountPaid} value={customerId} onChange={(event) => setCustomerId(event.target.value)}><option value="" disabled>{t("Select a customer")}</option>{selectableCustomers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone}</option>)}</select>{selectableCustomers.length === 0 && <small>{t("Add a customer record before registering a repair.")}</small>}</label><label>{t("Device model")}<input required readOnly={!notesEditable} value={device} onChange={(event) => setDevice(event.target.value)} placeholder={t("e.g. Samsung Galaxy A55")}/></label><label>{t("IMEI / serial")} <span className="optional">{t("Optional")}</span><input readOnly={!notesEditable} value={imei} onChange={(event) => setImei(event.target.value)} placeholder={t("Device identifier")}/></label><label className="form-wide">{t("Reported issue")}<textarea required rows={2} readOnly={!notesEditable} value={issue} onChange={(event) => setIssue(event.target.value)} placeholder={t("Describe the fault reported by the customer")}/></label>{grant('repairs.status') && <label>{t("Status")}<select value={status} onChange={(event) => setStatus(event.target.value as RepairStatus)}>{repairStatuses.map((value) => <option key={value} value={value}>{t(value)}</option>)}</select></label>}<label>{t('Received date')}<input required type="date" max={todayInColombo()} readOnly={Boolean(job)} value={receivedAt} onChange={(event) => {
      setReceivedAt(event.target.value); setDueDate(collectionDeadline(event.target.value));
    }}/></label><label>{t('Collection deadline')}<input required type="date" min={receivedAt} readOnly={!notesEditable} value={dueDate} onChange={(event) => setDueDate(event.target.value)}/></label><label className="checkbox-line"><input type="checkbox" disabled={!notesEditable} checked={batteryReceived} onChange={(event) => setBatteryReceived(event.target.checked)}/>{t('Battery received')}</label>
    <label className="checkbox-line"><input type="checkbox" disabled={!notesEditable} checked={memoryCardReceived} onChange={(event) => setMemoryCardReceived(event.target.checked)}/>{t('Memory card received')}</label>
    <label className="form-wide">{t('Other accessories received')}<input maxLength={240} readOnly={!notesEditable} value={receivedAccessories} onChange={(event) => setReceivedAccessories(event.target.value)}/></label>
    {!hideCosts && <><label>{t("Estimated parts / cost (LKR)")}<input type="number" min="0" step="1" readOnly={!chargeEditable} value={estimatedCost} onChange={(event) => setEstimatedCost(event.target.value)} placeholder={t("0")}/></label><label>{t(enrolledPartsCost ? "Other actual cost (LKR)" : "Actual parts / cost (LKR)")}<input type="number" min="0" step="1" readOnly={!chargeEditable} value={actualCost} onChange={(event) => setActualCost(event.target.value)} placeholder={t("0")}/></label></>}<label>{t("Customer charge (LKR)")}<input required={chargeEditable} readOnly={!chargeEditable} type="number" min="0" step="1" value={charge} onChange={(event) => setCharge(event.target.value)} placeholder={t("0")}/></label><label>{t("Amount received (LKR)")}<input type="number" min="0" step="1" readOnly={!payEditable} value={amountPaid} onChange={(event) => setAmountPaid(event.target.value)} placeholder={t("0")}/></label><label className="form-wide">{t("Technician notes")} <span className="optional">{t("Optional")}</span><textarea rows={2} readOnly={!notesEditable} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={t("Parts, checks or customer instructions")}/></label></div>{error && <div className="form-error" role="alert">{error}</div>}<footer className="modal-footer"><button className="secondary-button" type="button" onClick={onClose}>{t("Cancel")}</button><button className="primary-button" type="submit" disabled={!selectableCustomers.length}>{t(job ? 'Save changes' : 'Create repair ticket')}</button></footer></form></section></ModalBackdrop>;
}

function RepairDetail({ parts, shopName, hideCosts, job, onClose, onEdit }: { parts: React.ReactNode; shopName: string; hideCosts?: boolean; job: RepairJob; onClose: () => void; onEdit: () => void }) {
  const { t, label } = usePreferences();
  const grant = useAccess();

  const accessories = [job.batteryReceived && t('Battery'), job.memoryCardReceived && t('Memory card'), job.receivedAccessories].filter(Boolean).join(', ');
  const receipt = [
    [t('Customer'), `${job.customerName} · ${job.customerPhone}`],
    [t('Device model'), job.device],
    [t('IMEI / serial'), job.imei],
    [t('Reported issue'), job.issue],
    [t('Accessories received'), accessories || t('Not recorded')],
    [t('Received date'), job.receivedAt],
    [t('Collection deadline'), job.dueDate],
    [t('Collection date'), job.collectedOn],
    [t('Customer charge (LKR)'), money(job.charge)],
    [t('Amount received (LKR)'), money(job.amountPaid)],
  ];
  return <ModalBackdrop onClose={onClose}>{createPortal(<article className="print-invoice repair-receipt">
    <header><h1>{shopName}</h1><p>{t('Repair receipt')} · {job.ticketNumber}</p></header>
    {receipt.map(([name, value]) => value && <p key={name}><strong>{name}</strong><br/>{value}</p>)}
  </article>, document.body)}<section className="repair-modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="repair-detail-title"><header className="modal-header"><div><span className="eyebrow">{t("REPAIR TICKET ·")} {job.ticketNumber}</span><h2 id="repair-detail-title">{job.device}</h2><p>{job.customerName} · {job.customerPhone}</p></div><button className="icon-button" aria-label={t("Close details")} onClick={onClose}><X size={19}/></button></header><div className="detail-status"><span className={`repair-status status-${job.status.toLowerCase().replaceAll(' ', '-')}`}><i/>{t(job.status)}</span></div><div className="detail-grid"><div><small>{t("REPORTED ISSUE")}</small><strong>{job.issue}</strong></div><div><small>{t("IMEI / SERIAL")}</small><strong>{job.imei || t('Not recorded')}</strong></div><div><small>{t("RECEIVED")}</small><strong>{job.receivedAt}</strong></div><div><small>{t('Collection deadline')}</small><strong>{job.dueDate}</strong></div>
    {job.collectedOn && <div><small>{t('Collection date')}</small><strong>{job.collectedOn}</strong></div>}
    <div><small>{t('Accessories received')}</small><strong>{accessories || t('Not recorded')}</strong></div>{!hideCosts && <><div><small>{t("ESTIMATED COST")}</small><strong>{money(job.estimatedCost)}</strong></div><div><small>{t("ACTUAL COST")}</small><strong>{money(job.actualCost)}</strong></div></>}<div><small>{t("CUSTOMER CHARGE")}</small><strong>{money(job.charge)}</strong></div><div><small>{t("AMOUNT RECEIVED")}</small><strong>{money(job.amountPaid)}</strong></div><div className="detail-notes"><small>{t("TECHNICIAN NOTES")}</small><p>{job.notes || t('No notes added.')}</p></div></div>{!hideCosts && parts}<footer className="modal-footer"><button className="secondary-button" onClick={onClose}>{t("Close")}</button>{grant('repairs.print') && <button className="secondary-button" onClick={() => window.print()}>{t('Print repair receipt')}</button>}{['repairs.notes','repairs.charge','repairs.pay'].some(grant) && <button className="primary-button" onClick={onEdit}><Pencil size={15}/> {label("Edit ticket")}</button>}</footer></section></ModalBackdrop>;
}

function ComingSoon() {
  const { t, label } = usePreferences();
 return <div className="page-content"><div className="page-heading"><div><div className="eyebrow">{t("WORKSPACE")}</div><h1>{label("Point of Sale")}</h1><p>{t("This module is planned for an upcoming milestone.")}</p></div></div><div className="coming-card"><div className="coming-icon"><ShoppingCart size={24}/></div><h2>{t("Good things are in the works")}</h2><p>{t("Checkout, billing and invoice tools will be added in the POS & Billing milestone.")}</p><span className="coming-badge">{t("FOUNDATION PREVIEW")}</span></div></div>; }
