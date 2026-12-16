import { availableQuantity } from '../../shared/stock-consumption.mjs';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { usePreferences } from '../locales/Preferences';
import { tracksUnits } from '../repositories/shopSettings';
import type { Database, RepairJob, RepairPart, StockMovement } from '../types/database';
import { money } from '../utils/presentation';

export function repairPartCost(job?: RepairJob | null) {
  return (job?.parts ?? []).reduce((sum, part) => sum + Math.round(part.unitCost * 100) * part.quantity, 0) / 100;
}

export default function RepairParts({ db, job, allowed, onSave }: {
  db: Database; job: RepairJob; allowed: boolean; onSave: (next: Database) => Promise<void>;
}) {
  const { t } = usePreferences();
  const [source, setSource] = useState('stock');
  const [saleId, setSaleId] = useState('');
  const [productId, setProductId] = useState('');
  const [amount, setAmount] = useState('1');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const invoices = db.sales.filter((sale) => sale.customerId === job.customerId && sale.items?.some((line) => !line.unitId));
  const options = source === 'stock'
    ? db.products.filter((product) => product.active && !tracksUnits(product)).map((product) => ({
      id: product.id, name: product.name, cost: product.costPrice, available: product.stock,
    }))
    : (invoices.find((sale) => sale.id === saleId)?.items ?? []).filter((part) => !part.unitId).map((part) => ({
      id: part.productId, name: part.productName, cost: 0, available: part.quantity - db.repairs.reduce((sum, repair) =>
        sum + (repair.parts ?? []).filter((posted) => posted.saleId === saleId && posted.productId === part.productId)
          .reduce((used, posted) => used + posted.quantity, 0), 0),
    }));
  const selected = options.find((item) => item.id === productId);
  const post = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving.current || !allowed || job.status === 'Collected') return;
    const quantity = Number(amount);
    const prior = job.parts?.find((part) => part.productId === productId);
    if (!selected || !availableQuantity({ active:true, stock:selected.available },quantity)) {
      setMessage(t('Choose a part and enter a quantity within its available stock or invoice balance.')); return;
    }
    if (prior && Boolean(prior.saleId) !== (source === 'pos')) {
      setMessage(t('This repair already uses a different source for that part.')); return;
    }
    const consumedAt = new Date().toISOString();
    const part: RepairPart = { id: crypto.randomUUID(), productId, productName: selected.name,
      unitCost: selected.cost, quantity, consumedAt, ...(source === 'pos' && { saleId }),
    };
    const movement: StockMovement = { id: part.id, repairId: job.id, productId, type: 'Repair part consumed',
      quantityChange: -quantity, occurredAt: consumedAt, note: job.ticketNumber,
    };
    saving.current = true;
    setBusy(true);
    setMessage('');
    try {
      await onSave({
        ...db,
        ...(source === 'stock' && {
          products: db.products.map((product) => product.id === productId ? { ...product, stock: product.stock - quantity } : product),
          stockMovements: [...db.stockMovements, movement],
        }),
        repairs: db.repairs.map((repair) => repair.id === job.id ? { ...repair, parts: [...(repair.parts ?? []), part],
          actualCost: (Math.round(repair.actualCost * 100) + Math.round(part.unitCost * 100) * quantity) / 100,
        } : repair),
      });
      setProductId(''); setAmount('1');
    } catch {
      setMessage(t('The part could not be recorded. Check available stock and refresh before retrying.'));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  return <section className="repair-parts">
    <h3>{t('Repair parts')}</h3>
    {!!job.parts?.length && <ul>{job.parts.map((part) => <li key={part.id}>
      {part.productName} × {part.quantity} · {part.saleId
        ? t('Billed through POS') + ' · ' + (invoices.find((sale) => sale.id === part.saleId)?.invoiceNumber ?? part.saleId)
        : money(part.unitCost * part.quantity)}
    </li>)}</ul>}
    {allowed && job.status !== 'Collected' && <form className="repair-form-grid" onSubmit={post}>
      <label>{t('Part source')}<select value={source} onChange={(event) => { setSource(event.target.value); setProductId(''); }}>
        <option value="stock">{t('Use shop stock')}</option><option value="pos">{t('Link an existing POS invoice')}</option>
      </select></label>
      {source === 'pos' && <label>{t('POS invoice')}<select required value={saleId} onChange={(event) => { setSaleId(event.target.value); setProductId(''); }}>
        <option value="">{t('Select an invoice')}</option>{invoices.map((sale) => <option key={sale.id} value={sale.id}>{sale.invoiceNumber}</option>)}
      </select></label>}
      <label>{t('Inventory part')}<select required value={productId} onChange={(event) => setProductId(event.target.value)}>
        <option value="">{t('Select a part')}</option>{options.map((part) => <option key={part.id} value={part.id}>{part.name} · {part.available} {t('available')}</option>)}
      </select></label>
      <label>{t('Quantity used')}<input required type="number" min="1" max={selected?.available} step="1" value={amount} onChange={(event) => setAmount(event.target.value)}/></label>
      {selected && source === 'stock' && <p>{t('Unit cost')} {money(selected.cost)}</p>}
      <p className="form-wide">{t(source === 'stock'
        ? 'Use this option for unbilled parts. Update the repair charge separately if needed.'
        : 'The linked invoice already accounts for this part. Keep its charge out of the repair total.')}</p>
      {message && <p className="form-error form-wide" role="alert">{message}</p>}
      <button className="primary-button" disabled={busy || !selected}>{t(source === 'stock' ? 'Confirm part consumption' : 'Link billed part')}</button>
    </form>}
  </section>;
}
