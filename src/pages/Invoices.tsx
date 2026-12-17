import { useAccess } from '../components/EmployeeAccess';
import { Link } from 'react-router-dom';
import { leaseReceipt,paymentMovement } from '../../shared/phone-leasing.mjs';
import { useEffect, useMemo, useState } from 'react';
import { FileText, Printer, Search } from 'lucide-react';
import ModalBackdrop from '../components/ModalBackdrop';
import { HistoryControls, HistoryStatus } from '../components/HistoryControls';
import { MediaCatalog } from '../components/MediaImage';
import { usePreferences } from '../locales/Preferences';
import { atlasMessage } from '../repositories/atlasRepository';
import type { AtlasConnection, HistoricalInvoice } from '../repositories/atlasRepository';
import { useHistoryPage } from '../repositories/useHistoryPage';
import type { Customer, Database, PaymentRecord, SaleRecord, StockUnit } from '../types/database';
import { money } from '../utils/presentation';
import { InvoicePrint } from './Pos';

type HistorySale = SaleRecord & { lineCount?: number | null };
type InvoiceTarget = { invoice: string; snapshot?: SaleRecord };
const formatDate = (value: string) => new Date(value).toLocaleString('en-LK', { timeZone: 'Asia/Colombo' });

export default function Invoices({ db, authenticated, connection, canReadLedger = false, canFindStock = false, canManageLeases = false }: {
  db: Database; authenticated?: boolean; canManageLeases?:boolean; connection?: AtlasConnection; canReadLedger?: boolean; canFindStock?: boolean;
}) {
  const { t, label } = usePreferences();
  const grant = useAccess();
  const [query, setQuery] = useState('');
  const [exact, setExact] = useState('');
  const [imei, setImei] = useState('');
  const [serial, setSerial] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [method, setMethod] = useState('');
  const [ledger, setLedger] = useState(false);
  const [customer, setCustomer] = useState<Pick<Customer, 'id' | 'name'> | null>(null);
  const [paymentSale, setPaymentSale] = useState<{ id: string; invoiceNumber: string } | null>(null);
  const [selected, setSelected] = useState<InvoiceTarget | null>(null);
  const sales = useHistoryPage<HistorySale>(connection && !ledger ? connection : undefined, 'sales', {
    query: query.trim() || undefined, imei: imei || undefined, serial: serial || undefined, from: from || undefined, to: to || undefined,
    method: method || undefined, customerId: customer?.id,
  }, db.revision);
  const payments = useHistoryPage<PaymentRecord>(connection && ledger ? connection : undefined, 'payments', {
    from: from || undefined, to: to || undefined, method: method || undefined, customerId: customer?.id, saleId: paymentSale?.id,
  }, db.revision);
  const local = useMemo(() => db.sales.filter((sale) =>
    `${sale.invoiceNumber} ${!sale.customerId && sale.customerName === 'Walk-in customer' ? t('Walk-in customer') : sale.customerName} ${(sale.items ?? []).map((item) => item.imei ?? '').join(' ')}`
      .toLowerCase().includes(query.toLowerCase())).sort((a, b) => b.soldAt.localeCompare(a.soldAt)), [db.sales, query, t]);
  const invoices: HistorySale[] = connection ? sales.records : local;
  function showLedger(value: boolean) {
    setLedger(value);
    setMethod('');
    if (!value) setPaymentSale(null);
  }
  const customerName = (sale: SaleRecord) => !sale.customerId && sale.customerName === 'Walk-in customer' ? t('Walk-in customer') : sale.customerName;

  return <div className="page-content module-page">
    <div className="page-heading"><div><div className="eyebrow">{t('BILLING HISTORY')} <span className="live-dot"/></div>
      <h1>{label('Invoices')}</h1><p>{t(authenticated ? 'Review completed sales and reprint invoices.' : 'Review completed sales and reprint their demo invoices.')}</p>
    </div><span className="finance-metric-icon blue"><FileText size={19}/></span></div>
    {connection && <div className="panel history-filters">
      {canReadLedger && <div className="period-switch">
        <button type="button" className={!ledger ? 'selected' : ''} aria-pressed={!ledger} onClick={() => showLedger(false)}>{t('Sales history')}</button>
        <button type="button" className={ledger ? 'selected' : ''} aria-pressed={ledger} onClick={() => showLedger(true)}>{t('Payment history')}</button>
      </div>}
      <div className="module-form history-fields">
        <label>{t('From date')}<input type="date" value={from} onChange={(event) => setFrom(event.target.value)}/></label>
        <label>{t('To date')}<input type="date" value={to} onChange={(event) => setTo(event.target.value)}/></label>
        <label>{t('Payment method')}<select value={method} onChange={(event) => setMethod(event.target.value)}>
          <option value="">{t('All methods')}</option><option value="Cash">{t('Cash')}</option><option value="Card">{t('Card')}</option>
          {!ledger && <><option value="Credit">{t('Credit')}</option><option value="Lease">{t('Lease')}</option></>}
          {ledger&&<option value="Bank transfer">{t('Bank transfer')}</option>}
        </select></label>
        {!ledger && <form className="history-exact" onSubmit={(event) => {
          event.preventDefault();
          if (exact.trim()) setSelected({ invoice: exact.trim() });
        }}>
          <label>{t('Exact invoice number')}<input value={exact} maxLength={150} onChange={(event) => setExact(event.target.value)}/></label>
          <button className="secondary-button" disabled={!exact.trim()}>{t('Open invoice')}</button>
        </form>}
      </div>
      {(canReadLedger || canFindStock) && <HistoryLookup connection={connection} canFindCustomers={canReadLedger} canFindStock={canFindStock}
        onCustomer={setCustomer} onUnit={(unit) => {
          showLedger(false);
          const exactImei = /^\d{14,16}$/.test(unit.imei) ? unit.imei : '';
          setImei(exactImei);
          setSerial(exactImei ? '' : unit.serialNumber);
          setQuery('');
        }}/>}
      {customer && <button type="button" className="subtle-button" onClick={() => setCustomer(null)}>{t('Clear customer filter')} · {customer.name}</button>}
      {serial && !ledger && <button type="button" className="subtle-button" onClick={() => setSerial('')}>{t('Clear serial filter')} · {serial}</button>}
      {imei && !ledger && <button type="button" className="subtle-button" onClick={() => setImei('')}>{t('Clear IMEI filter')} · {imei}</button>}
      {paymentSale && ledger && <button type="button" className="subtle-button" onClick={() => setPaymentSale(null)}>{t('Clear invoice filter')} · {paymentSale.invoiceNumber}</button>}
    </div>}
    {ledger && connection ? <PaymentHistory history={payments} open={(invoice) => setSelected({ invoice })}/> : <section className="panel table-panel">
      <div className="table-toolbar"><label className="invoice-search"><Search size={15}/>
        <input aria-label={t('Search invoice, customer or IMEI')} value={query} maxLength={120}
          onChange={(event) => { setQuery(event.target.value); setImei(''); setSerial(''); }} placeholder={t('Search invoice, customer or IMEI')}/>
      </label><span className="result-count">{invoices.length} {t(connection ? 'invoices on this page' : 'invoices')}</span></div>
      <div className="table-wrap" tabIndex={0} role="region" aria-label={t('Scrollable table')}>
        <table><thead><tr>{['INVOICE', 'DATE / TIME', 'CUSTOMER', 'ITEMS', 'TOTAL', 'RECEIVED', 'PAYMENT', 'ACTION']
          .map((key) => <th key={key} scope="col">{t(key)}</th>)}</tr></thead>
          <tbody>{invoices.map((sale) => <tr key={sale.id}>
            <td className="mono">{sale.invoiceNumber}</td><td>{formatDate(sale.soldAt)}</td><td>{customerName(sale)}</td>
            <td>{sale.lineCount ?? sale.items?.length ?? '—'}</td><td className="price-cell">{money(sale.total)}</td>
            <td>{money(sale.amountPaid)}</td><td>{t(sale.paymentMethod)}</td>
            <td>{sale.paymentMethod==='Lease'&&canManageLeases&&<Link className="subtle-button" to={'/leases/'+sale.id}>{t('Open lease')}</Link>}
            <button type="button" className="subtle-button" onClick={() => setSelected({
              invoice: connection ? sale.id : sale.invoiceNumber, snapshot: connection ? undefined : sale,
            })}>{grant('invoices.print') && <Printer size={13}/>} {t(grant('invoices.print') ? 'Reprint' : 'View invoice')}</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      {connection && <HistoryStatus {...sales}/>}
      {!invoices.length && !sales.loading && !sales.error && <div className="table-empty">{t('No invoices match your search.')}</div>}
      {connection && <HistoryControls {...sales}/>}
    </section>}
    {selected && <InvoiceDialog key={selected.invoice} db={db} target={selected} authenticated={authenticated} connection={connection}
      onClose={() => setSelected(null)} onPayments={canReadLedger ? (sale) => {
        showLedger(true);
        setFrom(''); setTo(''); setCustomer(null);
        setPaymentSale(sale);
        setSelected(null);
      } : undefined}/>}
  </div>;
}

function PaymentHistory({ history, open }: {
  history: ReturnType<typeof useHistoryPage<PaymentRecord>>; open: (id: string) => void;
}) {
  const { t } = usePreferences();
  return <section className="panel table-panel" aria-label={t('Payment history')}>
    <div className="table-wrap" tabIndex={0} role="region" aria-label={t('Scrollable table')}>
      <table><thead><tr>{['DATE / TIME', 'REFERENCE', 'PAYMENT', 'METHOD', 'AMOUNT', 'ACTION']
        .map((key) => <th key={key} scope="col">{t(key)}</th>)}</tr></thead>
        <tbody>{history.records.map((row) => <tr key={row.id}><td>{formatDate(row.receivedAt)}</td>
          <td className="mono">{row.kind.startsWith('Lease ')?leaseReceipt(row):row.id}</td><td>{t(row.kind)}</td><td>{t(row.method)}</td><td>{money(paymentMovement(row))}</td>
          <td>{row.saleId && <button type="button" className="subtle-button" onClick={() => open(row.saleId!)}>{t('Open invoice')}</button>}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <HistoryStatus {...history}/>
    {!history.loading && !history.error && !history.records.length && <p className="table-empty">{t('No matching payments.')}</p>}
    <HistoryControls {...history}/>
  </section>;
}

function HistoryLookup({ connection, canFindCustomers, canFindStock, onCustomer, onUnit }: {
  connection: AtlasConnection; canFindCustomers: boolean; canFindStock: boolean;
  onCustomer: (customer: Customer) => void; onUnit: (unit: StockUnit) => void;
}) {
  const { t } = usePreferences();
  const [customerQuery, setCustomerQuery] = useState('');
  const [unitQuery, setUnitQuery] = useState('');
  const customers = useHistoryPage<Customer>(canFindCustomers && customerQuery.trim() ? connection : undefined,
    'customers', { query: customerQuery.trim(), limit: 10 });
  const units = useHistoryPage<StockUnit>(canFindStock && unitQuery.trim() ? connection : undefined,
    'units', { query: unitQuery.trim(), limit: 10 });
  return <details className="history-lookup"><summary>{t('Customer and device lookup')}</summary>
    {canFindCustomers && <section aria-label={t('Find customer')}>
      <label>{t('Find customer')}<input value={customerQuery} maxLength={120} onChange={(event) => setCustomerQuery(event.target.value)}/></label>
      {!!customerQuery.trim() && <><HistoryStatus {...customers}/><ul>{customers.records.map((customer) =>
        <li key={customer.id}><button type="button" className="subtle-button" onClick={() => onCustomer(customer)}>
          {customer.name} · {customer.phone} · {t('Current outstanding:')} {money(customer.outstanding)}
        </button></li>)}</ul>
        {!customers.loading && !customers.error && !customers.records.length && <p>{t('No customers match this search.')}</p>}
        {(customers.next || customers.previous) && <HistoryControls {...customers}/>}</>}
    </section>}
    {canFindStock && <section aria-label={t('Find IMEI or serial number')}>
      <label>{t('Find IMEI or serial number')}<input value={unitQuery} maxLength={150} onChange={(event) => setUnitQuery(event.target.value)}/></label>
      {!!unitQuery.trim() && <><HistoryStatus {...units}/><ul>{units.records.map((unit) =>
        <li key={unit.id}><button type="button" className="subtle-button" onClick={() => onUnit(unit)}>
          {unit.imei || '—'} · {unit.serialNumber || '—'} · {t(unit.status)}
        </button></li>)}</ul>
        {!units.loading && !units.error && !units.records.length && <p>{t('No matching devices.')}</p>}
        {(units.next || units.previous) && <HistoryControls {...units}/>}</>}
    </section>}
  </details>;
}

function InvoiceDialog({ db, target, authenticated, connection, onClose, onPayments }: {
  db: Database; target: InvoiceTarget; authenticated?: boolean; connection?: AtlasConnection;
  onClose: () => void; onPayments?: (sale: SaleRecord) => void;
}) {
  const { t, label } = usePreferences();
  const grant = useAccess();
  const [result, setResult] = useState<HistoricalInvoice>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!connection) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 25_000);
    let active = true;
    void connection.invoice(target.invoice, controller.signal).then((value) => {
      if (active) setResult(value);
    }).catch((failure: unknown) => {
      if (active) setError(atlasMessage(failure));
    }).finally(() => window.clearTimeout(timer));
    return () => { active = false; controller.abort(); window.clearTimeout(timer); };
  }, [connection, target.invoice, retry]);
  const sale = result?.sale ?? target.snapshot;
  const serialNumbers = Object.fromEntries(result?.units.map((unit) => [unit.id, unit.serialNumber]) ?? []);
  const media = result?.media ? [...db.media.filter(({ id }) => id !== result.media!.id), result.media] : db.media;
  return <ModalBackdrop onClose={onClose}><section className="repair-modal invoice-preview" role="dialog" aria-modal="true" aria-labelledby="invoice-preview-title">
    <header className="modal-header"><div><span className="eyebrow">{t('SAVED SALE')}</span>
      <h2 id="invoice-preview-title">{sale?.invoiceNumber ?? t('Invoice details')}</h2>
      {sale && <p>{!sale.customerId && sale.customerName === 'Walk-in customer' ? t('Walk-in customer') : sale.customerName} · {money(sale.total)}</p>}
    </div><button type="button" className="icon-button" aria-label={t('Close invoice preview')} onClick={onClose}>×</button></header>
    {!sale && <HistoryStatus loading={!error} error={error} retry={() => { setError(''); setRetry((count) => count + 1); }}/>}
    {sale && <><div className="invoice-item-preview">{(sale.items ?? []).map((line, index) => <div className="ledger-row" key={`${line.productId}-${index}`}>
      <span className="ledger-description"><strong>{line.productName}</strong><small>{line.imei ? `IMEI ${line.imei}` : line.sku} {t('· Qty')} {line.quantity}</small>
        {line.unitId && serialNumbers[line.unitId] && <small>S/N {serialNumbers[line.unitId]}</small>}</span>
      <strong>{money(line.lineTotal)}</strong>
    </div>)}
      {!sale.items?.length && <div className="table-empty">{t('This is a legacy demo record without item details.')}</div>}
      {result?.customer && <p>{t('Current outstanding:')} <strong>{money(result.customer.outstanding)}</strong></p>}
    </div>
    <div className="modal-footer"><button type="button" className="secondary-button" onClick={onClose}>{t('Close')}</button>
      {onPayments && <button type="button" className="secondary-button" onClick={() => onPayments(sale)}>{t('View invoice payments')}</button>}
      {grant('invoices.print') && <button type="button" className="primary-button" onClick={() => window.print()}><Printer size={15}/> {label('Print invoice')}</button>}
    </div>
    <MediaCatalog.Provider value={media}><InvoicePrint sale={sale} authenticated={authenticated}
      legacyBrand={result?.legacyBrand ?? db.settings.legacyInvoice} serialNumbers={serialNumbers}/></MediaCatalog.Provider></>}
  </section></ModalBackdrop>;
}
