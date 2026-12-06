import { createPortal } from 'react-dom';
import { useMemo, useRef, useState } from 'react';
import { Banknote, Check, CreditCard, Minus, Plus, Printer, ScanBarcode, Search, ShoppingCart, Smartphone, Trash2, UserRound, X } from 'lucide-react';
import { counterLogo, storeName } from '../components/StoreBrand';
import type { Database, PaymentMethod, PaymentRecord, Product, SaleLine, SaleRecord, StockMovement, StockUnit } from '../types/database';

type CartLine = { productId: string; unitId?: string; quantity: number };
const money = (amount: number) => new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', maximumFractionDigits: 0 }).format(amount);
const colomboDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());

export default function Pos({ db, onSave }: { db: Database; onSave: (database: Database) => void }) {
  const [term, setTerm] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [phonePicker, setPhonePicker] = useState<Product | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [discount, setDiscount] = useState('0');
  const [error, setError] = useState('');
  const [lastSale, setLastSale] = useState<SaleRecord | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const categories = ['All', ...new Set(db.products.map((product) => product.category))];
  const visibleProducts = useMemo(() => db.products.filter((product) => product.active && (category === 'All' || product.category === category) && `${product.name} ${product.sku} ${product.barcode}`.toLowerCase().includes(term.toLowerCase())), [db.products, category, term]);
  const cartDetails = cart.map((line) => {
    const product = db.products.find((item) => item.id === line.productId)!;
    const unit = line.unitId ? db.stockUnits.find((item) => item.id === line.unitId) : undefined;
    return { ...line, product, unit, lineTotal: product.unitPrice * line.quantity };
  });
  const subtotal = cartDetails.reduce((sum, item) => sum + item.lineTotal, 0);
  const safeDiscount = Math.min(Math.max(Number(discount) || 0, 0), subtotal);
  const total = subtotal - safeDiscount;
  const chosenCustomer = db.customers.find((customer) => customer.id === customerId);
  const paidAmount = Number(amountPaid || 0);
  const dueAmount = Math.max(0, total - paidAmount);

  const addAccessory = (product: Product) => {
    const current = cart.filter((line) => line.productId === product.id).reduce((sum, line) => sum + line.quantity, 0);
    if (current >= product.stock) { setError(`Only ${product.stock} ${product.name} available.`); return; }
    setCart((items) => {
      const index = items.findIndex((line) => line.productId === product.id && !line.unitId);
      return index < 0 ? [...items, { productId: product.id, quantity: 1 }] : items.map((line, lineIndex) => lineIndex === index ? { ...line, quantity: line.quantity + 1 } : line);
    });
    setError('');
  };
  const addProduct = (product: Product) => {
    if (product.category === 'Mobile Phones') { setPhonePicker(product); setError(''); return; }
    addAccessory(product);
  };
  const addPhoneUnit = (product: Product, unit: StockUnit) => {
    setCart((items) => [...items, { productId: product.id, unitId: unit.id, quantity: 1 }]);
    setPhonePicker(null); setError('');
  };
  const scanProduct = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    const value = term.trim().toLowerCase();
    if (!value) return;
    const product = db.products.find((item) => item.active && [item.barcode, item.sku].some((code) => code.toLowerCase() === value))
      ?? db.products.find((item) => item.active && item.name.toLowerCase().includes(value));
    if (!product) { setError(`No product found for “${term.trim()}”.`); return; }
    addProduct(product); setTerm('');
  };
  const removeLine = (line: CartLine) => setCart((items) => items.filter((item) => !(item.productId === line.productId && item.unitId === line.unitId)));
  const changeQuantity = (product: Product, delta: number) => {
    const line = cart.find((item) => item.productId === product.id && !item.unitId);
    if (!line) return;
    const next = line.quantity + delta;
    if (next > product.stock) { setError(`Only ${product.stock} ${product.name} available.`); return; }
    if (next <= 0) removeLine(line);
    else setCart((items) => items.map((item) => item === line ? { ...item, quantity: next } : item));
    setError('');
  };
  const openCheckout = () => {
    if (!cart.length) return;
    setPaymentMethod('Cash'); setAmountPaid(String(total)); setError(''); setCheckoutOpen(true);
  };
  const finishSale = () => {
    if (!cartDetails.length || total <= 0) { setError('Add items and make sure the total is greater than zero.'); return; }
    const enteredDiscount = Number(discount || 0);
    if (!Number.isFinite(enteredDiscount) || enteredDiscount < 0 || enteredDiscount >= subtotal) { setError('Enter a non-negative discount lower than the subtotal.'); return; }
    if (!Number.isFinite(paidAmount) || paidAmount < 0 || paidAmount > total) { setError('Enter a valid payment amount no greater than the sale total.'); return; }
    if (paymentMethod !== 'Credit' && paidAmount !== total) { setError('Cash and card sales must be paid in full. Choose Credit for a balance.'); return; }
    if (paymentMethod === 'Credit' && !chosenCustomer) { setError('Choose a customer for a credit sale.'); return; }
    if (paymentMethod === 'Credit' && chosenCustomer && chosenCustomer.outstanding + dueAmount > chosenCustomer.creditLimit) { setError(`This sale exceeds ${chosenCustomer.name}’s available credit of ${money(Math.max(0, chosenCustomer.creditLimit - chosenCustomer.outstanding))}.`); return; }
    const today = colomboDate();
    const invoicePrefix = `INV-${today.replaceAll('-', '')}-`;
    const lastSequence = db.sales.reduce((max, sale) => sale.invoiceNumber.startsWith(invoicePrefix) ? Math.max(max, Number(sale.invoiceNumber.slice(invoicePrefix.length)) || 0) : max, 0);
    const invoiceNumber = `${invoicePrefix}${String(lastSequence + 1).padStart(3, '0')}`;
    const id = `sale-${Date.now()}`;
    const saleLines: SaleLine[] = cartDetails.map((item) => ({ productId: item.productId, productName: item.product.name, sku: item.product.sku, ...(item.unit ? { unitId: item.unit.id, imei: item.unit.imei } : {}), quantity: item.quantity, unitPrice: item.product.unitPrice, unitCost: item.unit?.costPrice ?? item.product.costPrice, lineTotal: item.lineTotal }));
    const sale: SaleRecord = { id, invoiceNumber, soldAt: new Date().toISOString(), customerName: chosenCustomer?.name ?? 'Walk-in customer', ...(chosenCustomer ? { customerId: chosenCustomer.id } : {}), items: saleLines, subtotal, discount: safeDiscount, total, amountPaid: paidAmount, paymentMethod };
    const paymentMethodRecorded = paymentMethod === 'Credit' ? 'Cash' : paymentMethod;
    const newPayments: PaymentRecord[] = paidAmount > 0 ? [{ id: `pay-${Date.now()}`, saleId: id, ...(chosenCustomer ? { customerId: chosenCustomer.id } : {}), amount: paidAmount, method: paymentMethodRecorded, kind: 'Sale payment', receivedAt: new Date().toISOString() }] : [];
    const soldUnitIds = new Set(cart.filter((line) => line.unitId).map((line) => line.unitId));
    const stockUnits = db.stockUnits.map((unit) => soldUnitIds.has(unit.id) ? { ...unit, status: 'Sold' as const } : unit);
    const soldAccessoryQty = new Map<string, number>();
    cart.filter((line) => !line.unitId).forEach((line) => soldAccessoryQty.set(line.productId, (soldAccessoryQty.get(line.productId) ?? 0) + line.quantity));
    const products = db.products.map((product) => product.category === 'Mobile Phones'
      ? { ...product, stock: stockUnits.filter((unit) => unit.productId === product.id && unit.status === 'In stock').length }
      : { ...product, stock: Math.max(0, product.stock - (soldAccessoryQty.get(product.id) ?? 0)) });
    const soldAccessories: StockMovement[] = [...soldAccessoryQty.entries()].map(([productId, quantity]) => ({ id: `mov-${Date.now()}-${productId}`, productId, quantityChange: -quantity, type: 'Sold', occurredAt: new Date().toISOString(), note: `${quantity} unit(s) on ${invoiceNumber}` }));
    const soldPhones: StockMovement[] = [...soldUnitIds].map((unitId) => { const unit = db.stockUnits.find((item) => item.id === unitId)!; return { id: `mov-${Date.now()}-${unitId}`, productId: unit.productId, unitId, quantityChange: -1, type: 'Sold', occurredAt: new Date().toISOString(), note: `IMEI ${unit.imei} on ${invoiceNumber}` }; });
    const customers = db.customers.map((customer) => customer.id === chosenCustomer?.id && paymentMethod === 'Credit' ? { ...customer, outstanding: customer.outstanding + dueAmount } : customer);
    const next: Database = { ...db, products, stockUnits, stockMovements: [...db.stockMovements, ...soldAccessories, ...soldPhones], sales: [...db.sales, sale], payments: [...db.payments, ...newPayments], customers };
    onSave(next); setLastSale(sale); setCart([]); setDiscount('0'); setCheckoutOpen(false); setCustomerId(''); setError('');
  };
  const printInvoice = () => window.print();

  return <div className="page-content pos-page">
    <div className="page-heading"><div><div className="eyebrow">SALES COUNTER <span className="live-dot"/> DEMO CHECKOUT</div><h1>Point of Sale</h1><p>Scan a barcode or add products, then review and complete the sale.</p></div><div className="pos-today"><Banknote size={17}/><span>{db.sales.length} saved sales</span></div></div>
    <div className="pos-layout">
      <section className="panel catalog-panel"><div className="pos-catalog-head"><div><h2>Products</h2><p>Choose an item or scan its barcode</p></div><span className="pos-count"><PackageCount/> {visibleProducts.length} items</span></div>
        <label className="pos-search"><ScanBarcode size={18}/><input aria-label="Scan barcode or search products" ref={searchRef} value={term} onChange={(event) => { setTerm(event.target.value); setError(''); }} onKeyDown={scanProduct} placeholder="Scan barcode or search name / SKU"/><kbd>ENTER</kbd></label>
        <div className="pos-categories">{categories.map((item) => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div>
        {error && !checkoutOpen && <div className="pos-error" role="alert">{error}</div>}
        <div className="pos-product-grid">{visibleProducts.map((product) => {
          const isPhone = product.category === 'Mobile Phones';
          const inCart = cart.filter((line) => line.productId === product.id).reduce((sum, line) => sum + line.quantity, 0);
          const availablePhoneUnits = db.stockUnits.filter((unit) => unit.productId === product.id && unit.status === 'In stock' && !cart.some((line) => line.unitId === unit.id)).length;
          const available = isPhone ? availablePhoneUnits : Math.max(0, product.stock - inCart);
          return <button key={product.id} className={`pos-product ${available === 0 ? 'unavailable' : ''}`} disabled={available === 0} onClick={() => addProduct(product)}><span className={`pos-product-icon ${isPhone ? 'phone' : ''}`}>{isPhone ? <Smartphone size={20}/> : <ShoppingCart size={19}/>}</span><span className="pos-product-name">{product.name}</span><span className="pos-product-sku">{product.sku}</span><span className="pos-product-bottom"><strong>{money(product.unitPrice)}</strong><small>{available} available</small></span>{isPhone && <span className="imei-caption">IMEI selection</span>}</button>;
        })}{visibleProducts.length === 0 && <div className="pos-empty"><Search size={22}/><strong>No matching products</strong><span>Try a different search or category.</span></div>}</div>
      </section>
      <section className="panel cart-panel"><div className="cart-heading"><div><span className="cart-heading-icon"><ShoppingCart size={18}/></span><div><h2>Current sale</h2><p>{cart.length} {cart.length === 1 ? 'line item' : 'line items'}</p></div></div>{cart.length > 0 && <button className="clear-cart" onClick={() => { setCart([]); setError(''); }}>Clear</button>}</div>
        <div className="cart-lines">{cartDetails.map((item) => <article className="cart-line" key={`${item.productId}:${item.unitId ?? 'bulk'}`}><div className="cart-line-copy"><strong>{item.product.name}</strong><small>{item.unit ? `IMEI ${item.unit.imei}` : item.product.sku}</small><span>{money(item.product.unitPrice)} each</span></div>{item.unit ? <button className="icon-button cart-remove" aria-label={`Remove ${item.product.name}`} onClick={() => removeLine(item)}><Trash2 size={15}/></button> : <div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => changeQuantity(item.product, -1)}><Minus size={13}/></button><span>{item.quantity}</span><button aria-label="Increase quantity" onClick={() => changeQuantity(item.product, 1)}><Plus size={13}/></button></div>}<strong className="cart-line-total">{money(item.lineTotal)}</strong></article>)}{cart.length === 0 && <div className="cart-empty"><span><ShoppingCart size={23}/></span><strong>Your cart is ready</strong><small>Choose a product to start a sale.</small></div>}</div>
        <div className="cart-summary"><label className="discount-row"><span>Discount (LKR)</span><input type="number" min="0" max={subtotal} step="1" value={discount} onChange={(event) => setDiscount(event.target.value)} disabled={!subtotal}/></label><div><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div><span>Discount</span><strong className="discount-value">− {money(safeDiscount)}</strong></div><div className="cart-total"><span>Total due</span><strong>{money(total)}</strong></div><button className="primary-button checkout-button" disabled={!cart.length} onClick={openCheckout}><CreditCard size={17}/> Continue to payment <span>{money(total)}</span></button><p className="pos-secure-note">Demo checkout · no external payment is processed</p></div>
      </section>
    </div>
    {phonePicker && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPhonePicker(null); }}><section className="repair-modal phone-picker" role="dialog" aria-modal="true" aria-labelledby="phone-picker-title"><header className="modal-header"><div><span className="eyebrow">SELECT INDIVIDUAL DEVICE</span><h2 id="phone-picker-title">{phonePicker.name}</h2><p>Select the IMEI being sold. Each device can only be sold once.</p></div><button className="icon-button" onClick={() => setPhonePicker(null)} aria-label="Close device selector"><X size={19}/></button></header><div className="picker-units">{db.stockUnits.filter((unit) => unit.productId === phonePicker.id && unit.status === 'In stock' && !cart.some((line) => line.unitId === unit.id)).map((unit) => <button className="picker-unit" key={unit.id} onClick={() => addPhoneUnit(phonePicker, unit)} disabled={!unit.imei}><span className="picker-phone-icon"><Smartphone size={18}/></span><span><strong>{unit.imei ? `IMEI ${unit.imei}` : 'IMEI required before sale'}</strong><small>{unit.color} · {unit.condition}{unit.serialNumber ? ` · S/N ${unit.serialNumber}` : ''}</small></span><span className={`picker-unit-state ${unit.imei ? '' : 'needs-imei'}`}>{unit.imei ? 'Select' : 'Update stock'}</span></button>)}{db.stockUnits.filter((unit) => unit.productId === phonePicker.id && unit.status === 'In stock' && !cart.some((line) => line.unitId === unit.id)).length === 0 && <div className="pos-empty"><Smartphone size={22}/><strong>No sellable phones available</strong><span>Check the unit statuses in Products.</span></div>}</div><footer className="modal-footer"><button className="secondary-button" onClick={() => setPhonePicker(null)}>Cancel</button></footer></section></div>}
    {checkoutOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false); }}><section className="repair-modal checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title"><header className="modal-header"><div><span className="eyebrow">PAYMENT</span><h2 id="checkout-title">Complete sale</h2><p>{cart.length} items · Amount due <strong>{money(total)}</strong></p></div><button className="icon-button" onClick={() => setCheckoutOpen(false)} aria-label="Close checkout"><X size={19}/></button></header><div className="checkout-form"><label className="checkout-label"><span><UserRound size={15}/> Customer</span><select value={customerId} onChange={(event) => setCustomerId(event.target.value)}><option value="">Walk-in customer</option>{db.customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · Credit {money(Math.max(0, customer.creditLimit - customer.outstanding))}</option>)}</select></label><div className="checkout-label"><span>Payment type</span><div className="payment-options">{(['Cash', 'Card', 'Credit'] as PaymentMethod[]).map((method) => <button key={method} aria-pressed={paymentMethod === method} className={paymentMethod === method ? 'selected' : ''} onClick={() => { setPaymentMethod(method); setAmountPaid(method === 'Credit' ? '0' : String(total)); setError(''); }}><i>{method === 'Cash' ? <Banknote size={16}/> : method === 'Card' ? <CreditCard size={16}/> : <UserRound size={16}/>}</i>{method}</button>)}</div></div><label className="checkout-label"><span>Amount received (LKR)</span><input type="number" min="0" max={total} step="1" value={amountPaid} onChange={(event) => setAmountPaid(event.target.value)} /></label>{paymentMethod === 'Credit' && <div className="credit-summary"><span>Remaining on this sale</span><strong>{money(dueAmount)}</strong>{chosenCustomer && <small>Available credit: {money(Math.max(0, chosenCustomer.creditLimit - chosenCustomer.outstanding))}</small>}</div>}{error && <div className="form-error" role="alert">{error}</div>}<div className="checkout-total"><span>Total</span><strong>{money(total)}</strong></div></div><footer className="modal-footer"><button className="secondary-button" onClick={() => setCheckoutOpen(false)}>Back to sale</button><button className="primary-button" onClick={finishSale}><Check size={16}/> Complete sale</button></footer></section></div>}
    {lastSale && <div className="modal-backdrop receipt-backdrop"><section className="repair-modal sale-success" role="dialog" aria-modal="true" aria-labelledby="sale-success-title"><div className="success-mark"><Check size={24}/></div><h2 id="sale-success-title">Sale completed</h2><p>Invoice <strong>{lastSale.invoiceNumber}</strong> has been saved.</p><div className="success-total">{money(lastSale.total)}</div>{lastSale.total > lastSale.amountPaid && <div className="success-credit">Credit balance: {money(lastSale.total - lastSale.amountPaid)}</div>}<button className="primary-button print-button" onClick={printInvoice}><Printer size={16}/> Print invoice</button><button className="secondary-button new-sale-button" onClick={() => setLastSale(null)}>Start another sale</button><InvoicePrint db={db} sale={lastSale}/></section></div>}
  </div>;
}

function PackageCount() { return <ShoppingCart size={14}/>; }

export function InvoicePrint({ db, sale }: { db: Database; sale: SaleRecord }) {
  return createPortal(<article className="print-invoice"><header><img className="print-logo" src={counterLogo} width="75" height="51" alt="" /><h1>{storeName}</h1><h2>Demo sales invoice</h2><p>{db.settings.shopName} · Demo workspace</p><p>Demo contact: {db.settings.address} · {db.settings.phone}</p><p>{sale.invoiceNumber}</p><p>{new Date(sale.soldAt).toLocaleString('en-LK', { timeZone: 'Asia/Colombo' })}</p><p>Customer: {sale.customerName}</p></header><table><thead><tr><th>Item / IMEI</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>{(sale.items ?? []).map((item, index) => <tr key={`${item.productId}-${index}`}><td>{item.productName}<small>{item.imei ? `IMEI ${item.imei}` : item.sku}</small></td><td>{item.quantity}</td><td>{money(item.unitPrice)}</td><td>{money(item.lineTotal)}</td></tr>)}</tbody></table><div className="print-totals"><p>Subtotal: {money(sale.subtotal ?? sale.total)}</p><p>Discount: {money(sale.discount ?? 0)}</p><p><strong>Total: {money(sale.total)}</strong></p><p>Received: {money(sale.amountPaid)}</p><p>Balance: {money(Math.max(0, sale.total - sale.amountPaid))}</p><p>Payment: {sale.paymentMethod}</p></div><footer>Thank you for your purchase.</footer></article>, document.body);
}
