import { useMemo, useState } from 'react';
import { CircleDollarSign, History, Phone, RotateCw, Search, Smartphone } from 'lucide-react';
import type { Database, PaymentMethod, ReloadRecord } from '../types/database';

const carriers: ReloadRecord['provider'][] = ['Dialog', 'Mobitel', 'Hutch', 'Airtel'];
const logos: Record<ReloadRecord['provider'], string> = { Dialog: 'D', Mobitel: 'M', Hutch: 'H', Airtel: 'A' };
const money = (n: number) => new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', maximumFractionDigits: 0 }).format(n);
const dateNow = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());

export default function Reloads({ db, onSave }: { db: Database; onSave: (database: Database) => void }) {
  const [carrier, setCarrier] = useState<ReloadRecord['provider']>('Dialog');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [cost, setCost] = useState('');
  const [charged, setCharged] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [customerId, setCustomerId] = useState('');
  const [filter, setFilter] = useState('');
  const [message, setMessage] = useState('');
  const records = useMemo(() => [...db.reloads].filter((r) => `${r.reference} ${r.provider} ${r.mobileNumber}`.toLowerCase().includes(filter.toLowerCase())).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [db.reloads, filter]);

  const save = () => {
    const value = Number(amount), providerCost = Number(cost), charge = Number(charged);
    const cleanPhone = phone.replace(/[\s()-]/g, '');
    if (!/^((\+94|0)?7\d{8})$/.test(cleanPhone)) { setMessage('Enter a valid Sri Lankan mobile number.'); return; }
    if (!Number.isInteger(value) || value <= 0 || !Number.isInteger(providerCost) || providerCost < 0 || !Number.isInteger(charge) || charge < value || providerCost > charge) { setMessage('Check the reload value, provider cost and customer charge.'); return; }
    const customer = db.customers.find((c) => c.id === customerId);
    if (method === 'Credit' && !customer) { setMessage('Choose a customer for a credit reload.'); return; }
    if (method === 'Credit' && customer && customer.outstanding + charge > customer.creditLimit) { setMessage(`${customer.name} does not have enough available credit.`); return; }
    const day = dateNow().replaceAll('-', ''), prefix = `RLD-${day}-`;
    const sequence = db.reloads.filter((r) => r.reference.startsWith(prefix)).length + 1;
    const record: ReloadRecord = { id: `reload-${Date.now()}`, provider: carrier, mobileNumber: cleanPhone, amount: value, providerCost, chargedAmount: charge, profit: charge - providerCost, status: 'Completed', createdAt: new Date().toISOString(), reference: `${prefix}${String(sequence).padStart(3, '0')}`, paymentMethod: method, ...(method === 'Credit' && customer ? { customerId: customer.id } : {}) };
    onSave({ ...db, reloads: [record, ...db.reloads], customers: method === 'Credit' && customer ? db.customers.map((c) => c.id === customer.id ? { ...c, outstanding: c.outstanding + charge } : c) : db.customers });
    setPhone(''); setAmount(''); setCost(''); setCharged(''); setCustomerId(''); setMessage(`${carrier} reload recorded · ${record.reference}`);
  };

  return <div className="page-content module-page"><div className="page-heading"><div><div className="eyebrow">SIMULATED SERVICE <span className="live-dot"/> LOCAL DEMO</div><h1>Mobile reloads</h1><p>Record Dialog, Mobitel, Hutch and Airtel reload sales and service profit.</p></div><span className="simulated-badge">NO CARRIER CONNECTION</span></div>
    <div className="reload-layout"><section className="panel reload-form-panel"><div className="panel-heading"><div><h2>New reload</h2><p>Choose a carrier and record the transaction</p></div><RotateCw size={19} className="reload-head-icon"/></div><div className="carrier-grid">{carriers.map((name) => <button key={name} aria-pressed={carrier === name} className={`carrier-button carrier-${name.toLowerCase()} ${carrier === name ? 'selected' : ''}`} onClick={() => setCarrier(name)}><b>{logos[name]}</b><span>{name}</span></button>)}</div>
      <label className="reload-label">Mobile number<div className="reload-input-wrap"><Phone size={15}/><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07X XXX XXXX" inputMode="tel"/></div></label>
      <label className="reload-label">Reload value (LKR)<div className="reload-input-wrap"><CircleDollarSign size={15}/><input type="number" min="1" step="1" value={amount} onChange={(e) => { setAmount(e.target.value); setCharged(e.target.value); setCost(e.target.value); }} placeholder="e.g. 500"/></div></label>
      <div className="reload-two-col"><label className="reload-label">Provider cost<input type="number" min="0" step="1" value={cost} onChange={(e) => setCost(e.target.value)}/></label><label className="reload-label">Charge customer<input type="number" min="0" step="1" value={charged} onChange={(e) => setCharged(e.target.value)}/></label></div>
      <label className="reload-label">Received by<select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}><option>Cash</option><option>Card</option><option>Credit</option></select></label>
      {method === 'Credit' && <label className="reload-label">Customer<select value={customerId} onChange={(e) => setCustomerId(e.target.value)}><option value="">Select a customer</option>{db.customers.map((c) => <option key={c.id} value={c.id}>{c.name} · {money(Math.max(0, c.creditLimit - c.outstanding))} available</option>)}</select></label>}
      <div className="reload-profit-preview"><span>Estimated service profit</span><strong>{money((Number(charged) || 0) - (Number(cost) || 0))}</strong></div>{message && <div className={message.startsWith('Enter') || message.startsWith('Check') || message.includes('credit') ? 'form-error' : 'reload-success'} role="status">{message}</div>}<button className="primary-button reload-submit" onClick={save}><RotateCw size={16}/> Record {carrier} reload</button><p className="reload-disclaimer">Simulated only: this does not send a reload or contact a carrier. Credit reloads update the local customer balance.</p>
    </section>
    <section className="panel reload-history"><div className="panel-heading"><div><h2><History size={15}/> Recent reloads</h2><p>{db.reloads.length} recorded transactions</p></div><label className="reload-search"><Search size={14}/><input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search"/></label></div><div className="table-wrap"><table><thead><tr><th>REFERENCE</th><th>CARRIER / MOBILE</th><th>VALUE</th><th>PROFIT</th><th>STATUS</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td className="mono">{record.reference}</td><td><div className="carrier-cell"><span className={`carrier-mini carrier-${record.provider.toLowerCase()}`}>{logos[record.provider]}</span><span><strong>{record.provider}</strong><small>{record.mobileNumber}</small></span></div></td><td className="price-cell">{money(record.chargedAmount)}</td><td className="green-text price-cell">{money(record.profit)}</td><td><span className="status status-green"><i/>{record.status}</span></td></tr>)}</tbody></table>{records.length === 0 && <div className="table-empty">No reloads recorded yet.</div>}</div><div className="reload-summary"><span><Smartphone size={14}/> Completed reloads</span><strong>{db.reloads.filter((r) => r.status === 'Completed').length}</strong><span>Profit</span><strong>{money(db.reloads.filter((r) => r.status === 'Completed').reduce((s, r) => s + r.profit, 0))}</strong></div></section></div>
  </div>;
}
