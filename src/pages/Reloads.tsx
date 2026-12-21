import MoneyInput from '../components/MoneyInput';
import { money } from '../utils/presentation';
import { useAccess } from '../components/EmployeeAccess';
import { usePreferences } from '../locales/Preferences';
import { useMemo, useRef, useState } from 'react';
import { History, Phone, RotateCw, Search, Smartphone } from 'lucide-react';
import { reloadNetworks as carriers, reloadQuote, settlementMethods, type SettlementMethod } from '../../shared/reload-commission.mjs';
import type { Database, PaymentMethod, ReloadRecord } from '../types/database';

const settlementLabels = { upfront: 'Upfront discount', deferred: 'Deferred commission', manual: 'Manual / Other' };
const logos: Record<ReloadRecord['provider'], string> = { Dialog: 'D', Mobitel: 'M', Hutch: 'H', Airtel: 'A' };
const dateNow = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());

export default function Reloads({ db, onSave, hideProfit, authenticated, canConfigure }: { db: Database; hideProfit?: boolean; canConfigure?: boolean; authenticated?: boolean; onSave: (database: Database) => Promise<void> }) {
  const { t, label } = usePreferences();
  const grant = useAccess();

  const [carrier, setCarrier] = useState<ReloadRecord['provider']>('Dialog');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [cost, setCost] = useState('');
  const [charged, setCharged] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [customerId, setCustomerId] = useState('');
  const [filter, setFilter] = useState('');
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const records = useMemo(() => [...db.reloads].filter((r) => `${r.reference} ${r.provider} ${r.mobileNumber}`.toLowerCase().includes(filter.toLowerCase())).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [db.reloads, filter]);

  const [commissionNote, setCommissionNote] = useState('');
  const [editingCommission, setEditingCommission] = useState(false);
  const [rate, setRate] = useState('');
  const [settlement, setSettlement] = useState<SettlementMethod | ''>('');
  const [receiving, setReceiving] = useState('');
  const [receivedAmount, setReceivedAmount] = useState('');
  const [receiptMethod, setReceiptMethod] = useState<'Cash' | 'Bank transfer'>('Cash');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const quote = reloadQuote(db.settings.reloadCommissions?.[carrier], Number(amount));
  const effectiveCost = quote?.commissionMethod === 'upfront' ? Number(amount) - quote.expectedCommission : cost;
  const receivedFor = (id: string) => db.incomes.filter((item) => item.reloadId === id).reduce((sum, item) => sum + item.amount, 0);

  const persist = async (next: Database) => {
    if (saving.current) return false;
    saving.current = true;
    setBusy(true);
    try { await onSave(next); return true; }
    catch { setFailed(true); setMessage(t('Could not save changes in this browser.')); return false; }
    finally { saving.current = false; setBusy(false); }
  };
  const saveConfig = async () => {
    const basisPoints = Math.round(Number(rate) * 100);
    if (rate !== '' && (!/^\d+(?:\.\d{1,2})?$/.test(rate) || basisPoints < 0 || basisPoints > 10000)) {
      setFailed(true); setMessage(t('Enter a commission rate between 0 and 100 with at most two decimal places.')); return;
    }
    const configs = { ...db.settings.reloadCommissions };
    if (!settlement && rate === '') delete configs[carrier];
    else configs[carrier] = { ...(settlement && { settlement }), ...(rate !== '' && { rateBps: basisPoints }) };
    if (await persist({ ...db, settings: { ...db.settings, reloadCommissions: configs } })) {
      setEditingCommission(false); setFailed(false); setMessage(t('Commission settings saved.'));
    }
  };
  const receiveCommission = async () => {
    const reload = db.reloads.find((item) => item.id === receiving);
    const receiptAmount = Number(receivedAmount);
    if (!reload || !Number.isSafeInteger(receiptAmount) || receiptAmount <= 0 ||
        receiptAmount > (reload.expectedCommission ?? 0) - receivedFor(reload.id)) {
      setFailed(true); setMessage(t('Enter a whole-LKR amount within the outstanding commission.')); return;
    }
    if (await persist({ ...db, incomes: [...db.incomes, {
      id: crypto.randomUUID(), reloadId: reload.id, date: dateNow(), amount: receiptAmount,
      description: reload.reference, category: 'Reload commission', paymentMethod: receiptMethod,
    }] })) {
      setReceiving(''); setFailed(false); setMessage(t('Commission receipt recorded.'));
    }
  };
  const save = async () => {
    setFailed(true);
    const value = Number(amount), providerCost = Number(effectiveCost), charge = Number(charged);
    const cleanPhone = phone.replace(/[\s()-]/g, '');
    if (!/^((\+94|0)?7\d{8})$/.test(cleanPhone)) { setMessage(t("Enter a valid Sri Lankan mobile number.")); return; }
    if (!Number.isInteger(value) || value <= 0 || !Number.isInteger(providerCost) || providerCost < 0 || !Number.isInteger(charge) || charge < value || providerCost > charge) { setMessage(t("Check the reload value, provider cost and customer charge.")); return; }
    const customer = db.customers.find((c) => c.id === customerId && c.active !== false);
    if (method === 'Credit' && !customer) { setMessage(t("Choose a customer for a credit reload.")); return; }
    if (method === 'Credit' && customer && customer.outstanding + charge > customer.creditLimit) { setMessage(t('{name} does not have enough available credit.', { name: customer.name })); return; }
    const day = dateNow().replaceAll('-', ''), prefix = `RLD-${day}-`;
    const sequence = db.reloads.filter((r) => r.reference.startsWith(prefix)).length + 1;
    const record: ReloadRecord = { id: crypto.randomUUID(), ...quote, ...(quote?.commissionMethod === 'manual' && commissionNote.trim() ? { commissionNote: commissionNote.trim() } : {}), provider: carrier, mobileNumber: cleanPhone, amount: value, providerCost, chargedAmount: charge, profit: charge - providerCost, status: 'Completed', createdAt: new Date().toISOString(), reference: `${prefix}${String(sequence).padStart(3, '0')}`, paymentMethod: method, ...(method === 'Credit' && customer ? { customerId: customer.id } : {}) };
    if (!await persist({ ...db, reloads: [record, ...db.reloads], customers: method === 'Credit' && customer ? db.customers.map((c) => c.id === customer.id ? { ...c, outstanding: (Math.round(c.outstanding * 100) + charge * 100) / 100 } : c) : db.customers })) return;
    setFailed(false); setPhone(''); setAmount(''); setCost(''); setCharged(''); setCustomerId(''); setCommissionNote(''); setMessage(t('{carrier} reload recorded · {reference}', { carrier, reference: record.reference }));
  };

  const estimatedProfit=charged.trim() && String(effectiveCost).trim() ? Number(charged)-Number(effectiveCost) : undefined;
  const profitTone=(value:number|undefined)=> value!==undefined&&value<0?'negative-money':value!==undefined&&value>0?'green-text':undefined;
  const completedProfit=db.reloads.filter((record)=>record.status==='Completed').reduce((sum,record)=>sum+record.profit,0);
  return <div className="page-content module-page"><div className="page-heading"><div><div className="eyebrow">{t("SIMULATED SERVICE")} <span className="live-dot"/> {!authenticated && t("LOCAL DEMO")}</div><h1>{label("Mobile reloads")}</h1><p>{t("Record Dialog, Mobitel, Hutch and Airtel reload sales and service profit.")}</p></div><span className="simulated-badge">{t("NO CARRIER CONNECTION")}</span></div>
    <div className="reload-layout">{(grant('reloads.record') || canConfigure) && <section className="panel reload-form-panel"><div className="panel-heading"><div><h2>{t("New reload")}</h2><p>{t("Choose a carrier and record the transaction")}</p></div><RotateCw size={19} className="reload-head-icon"/></div><div className="carrier-grid">{carriers.map((name) => <button key={name} aria-pressed={carrier === name} className={`carrier-button carrier-${name.toLowerCase()} ${carrier === name ? 'selected' : ''}`} onClick={() => { setCarrier(name); setEditingCommission(false); setCommissionNote(''); }}><b>{logos[name]}</b><span>{name}</span></button>)}</div>
      <label className="reload-label">{t("Mobile number")}<div className="reload-input-wrap"><Phone size={15}/><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t("07X XXX XXXX")} inputMode="tel"/></div></label>
      <label className="reload-label">{t("Reload value (LKR)")}<div className="reload-input-wrap"><MoneyInput min="1" step="1" value={amount} onChange={(e) => { setAmount(e.target.value); setCharged(e.target.value); setCost(e.target.value); }} placeholder={t("e.g. 500")}/></div></label>
      <div className="reload-two-col"><label className="reload-label">{t("Provider cost")}<MoneyInput min="0" step="1" value={effectiveCost} readOnly={quote?.commissionMethod === 'upfront'} onChange={(e) => setCost(e.target.value)}/></label><label className="reload-label">{t("Charge customer")}<MoneyInput min="0" step="1" value={charged} onChange={(e) => setCharged(e.target.value)}/></label></div>
      {quote && <p>{t(settlementLabels[quote.commissionMethod])} · {t('Expected commission')} {money(quote.expectedCommission)}</p>}
      {quote?.commissionMethod === 'manual' && <label className="reload-label">{t('Commission details')}<input maxLength={240} value={commissionNote} onChange={(event) => setCommissionNote(event.target.value)}/></label>}
      <label className="reload-label">{t("Received by")}<select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}><option value={"Cash"}>{t("Cash")}</option><option value={"Card"}>{t("Card")}</option><option value={"Credit"}>{t("Credit")}</option></select></label>
      {method === 'Credit' && <label className="reload-label">{t("Customer")}<select value={customerId} onChange={(e) => setCustomerId(e.target.value)}><option value="">{t("Select a customer")}</option>{db.customers.filter((c) => c.active !== false).map((c) => <option key={c.id} value={c.id}>{c.name} · {money(Math.max(0, c.creditLimit - c.outstanding))} {t("available")}</option>)}</select></label>}
      {!hideProfit && <div className="reload-profit-preview"><span>{t("Estimated service profit")}</span><strong className={profitTone(estimatedProfit)}>{money(estimatedProfit)}</strong></div>}{message && <div className={failed ? 'form-error' : 'reload-success'} role={failed ? 'alert' : 'status'}>{message}</div>}<button className="primary-button reload-submit" onClick={save} disabled={busy}><RotateCw size={16}/> {t('Record {carrier} reload', { carrier })}</button><p className="reload-disclaimer">{t("Simulated only: this does not send a reload or contact a carrier. Credit reloads update the local customer balance.")}</p>
      {canConfigure && <><button type="button" className="secondary-button" onClick={() => {
        const config = db.settings.reloadCommissions?.[carrier];
        setRate(config?.rateBps === undefined ? '' : String(config.rateBps / 100));
        setSettlement(config?.settlement ?? ''); setEditingCommission(!editingCommission);
      }}>{t('Configure commission')} · {carrier}</button>
      {editingCommission && <div>
        <label className="reload-label">{t('Commission rate (%)')}<input type="number" min="0" max="100" step="0.01" value={rate} onChange={(event) => setRate(event.target.value)}/></label>
        <label className="reload-label">{t('Commission settlement')}<select value={settlement} onChange={(event) => setSettlement(event.target.value as SettlementMethod | '')}>
          <option value="">{t('Unset')}</option>{settlementMethods.map((method) => <option key={method} value={method}>{t(settlementLabels[method])}</option>)}
        </select></label>
        <button type="button" className="secondary-button" disabled={busy} onClick={saveConfig}>{t('Save commission settings')}</button>
      </div>}</>}
      {receiving && <div><label className="reload-label">{t('Commission received (LKR)')}<MoneyInput min="1" step="1" value={receivedAmount} onChange={(event) => setReceivedAmount(event.target.value)}/></label>
        <label className="reload-label">{t('Commission received by')}<select value={receiptMethod} onChange={(event) => setReceiptMethod(event.target.value as 'Cash' | 'Bank transfer')}>
          <option value="Cash">{t('Cash')}</option><option value="Bank transfer">{t('Bank transfer')}</option>
        </select></label>
        <button type="button" className="primary-button" onClick={receiveCommission} disabled={busy}>{t('Save commission receipt')}</button>
        <button type="button" className="secondary-button" onClick={() => setReceiving('')}>{t('Cancel')}</button></div>}
    </section>}
    <section className="panel reload-history"><div className="panel-heading"><div><h2><History size={15}/> {t("Recent reloads")}</h2><p>{db.reloads.length} {t("recorded transactions")}</p></div><label className="reload-search"><Search size={14}/><input aria-label={t("Search")} value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("Search")}/></label></div><div className="table-wrap" tabIndex={0} role="region" aria-label={t("Scrollable table")}><table><thead><tr><th>{t("REFERENCE")}</th><th>{t("CARRIER / MOBILE")}</th><th>{t("VALUE")}</th>{!hideProfit && <th>{t("PROFIT")}</th>}<th>{t("STATUS")}</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td className="mono">{record.reference}</td><td><div className="carrier-cell"><span className={`carrier-mini carrier-${record.provider.toLowerCase()}`}>{logos[record.provider]}</span><span><strong>{record.provider}</strong><small>{record.mobileNumber}</small></span></div></td><td className="price-cell">{money(record.chargedAmount)}</td>{!hideProfit && <td className={`reload-commission-cell ${record.profit < 0 ? 'negative-money' : record.profit > 0 ? 'green-text' : ''}`}>{money(record.profit)}<small>{record.commissionMethod && <>{t(settlementLabels[record.commissionMethod])} · {t('Expected commission')} {money(record.expectedCommission ?? 0)}{record.commissionNote && <> · {record.commissionNote}</>}</>}</small>
      {record.commissionMethod === 'deferred' && <small>{t('Commission received')} {money(receivedFor(record.id))}{canConfigure && (record.expectedCommission ?? 0) > receivedFor(record.id) && <button type="button" className="secondary-button" onClick={() => { setReceiving(record.id); setReceivedAmount(''); setReceiptMethod('Cash'); }}>{t('Record commission receipt')}</button>}</small>}</td>}<td><span className="status status-green"><i/>{t(record.status)}</span></td></tr>)}</tbody></table>{records.length === 0 && <div className="table-empty">{t("No reloads recorded yet.")}</div>}</div><div className="reload-summary"><span><Smartphone size={14}/> {t("Completed reloads")}</span><strong>{db.reloads.filter((r) => r.status === 'Completed').length}</strong>{!hideProfit && <><span>{t("Profit")}</span><strong className={profitTone(completedProfit)}>{money(completedProfit)}</strong></>}</div></section></div>
  </div>;
}
