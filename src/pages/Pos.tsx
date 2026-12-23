import { deviceCode, productCode, testCode } from '../../shared/retail-labels.mjs';
import { savedPrinter } from '../utils/printer';
import MoneyInput from '../components/MoneyInput';
import { money } from '../utils/presentation';
import { useAccess, useEmployeeAccount } from '../components/EmployeeAccess';
import { warrantySaleFields } from '../../shared/warranty-policy.mjs';
import { priceTypes, pricingProduct, sellingPrice } from '../../shared/pos-pricing.mjs';
import { evaluatePricing, linePricingSnapshot, PricingError, type DiscountAdjustment } from '../../shared/checkout-pricing.mjs';
import { AtlasRequestError, atlasMessage, type AtlasConnection } from '../repositories/atlasRepository';
import type { CheckoutRequest } from '../repositories/atlasRepository';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import { createPortal } from 'react-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Banknote, Check, CreditCard, Minus, Plus, Printer, ScanBarcode, Search, ShoppingCart, Smartphone, Trash2, UserRound, X } from 'lucide-react';
import { tracksUnits, invoiceBrand, legacyInvoiceBrand } from '../repositories/shopSettings';
import CategoryFilters, { type CategorySelection } from '../components/CategoryFilters';
import { matchesCategory, matchesProductSearch } from '../utils/catalogCategories';
import MediaImage from '../components/MediaImage';
import ProductImage from '../components/ProductImage';
import { counterLogo } from '../components/StoreBrand';
import type { Database, PaymentMethod, PaymentRecord, PriceType, Product, SaleLine, SaleRecord, StockMovement, StockUnit } from '../types/database';

type CartLine = CheckoutRequest['lines'][number];
const priceLabel = { cash: 'Cash price', credit: 'Credit price', discount: 'Discount price' } as const;
const colomboDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());

export default function Pos({ db, onSave, atlasCheckout, quoteCheckout, recoverCheckout, savedSaleCount, authenticated, canApproveLoss, canSeeCost }: { canApproveLoss?: boolean; canSeeCost?: boolean; db: Database; authenticated?: boolean; savedSaleCount?: number; onSave: (database: Database) => Promise<void>; atlasCheckout?: (request: CheckoutRequest) => Promise<SaleRecord>; quoteCheckout?: AtlasConnection['quoteCheckout']; recoverCheckout?: () => Promise<SaleRecord> }) {
  const { t, label } = usePreferences();
  const grant = useAccess();
  const profile = useEmployeeAccount();

  const [term, setTerm] = useState('');
  const [selection, setSelection] = useState<CategorySelection>({ parent: '', child: '' });
  const [cart, setCart] = useState<CartLine[]>([]);
  const [phonePicker, setPhonePicker] = useState<Product | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [discount, setDiscount] = useState('');
  const [discountKind,setDiscountKind] = useState<DiscountAdjustment['kind']>('percent');
  const [verifiedQuote,setVerifiedQuote] = useState<{key:string;error?:AtlasRequestError;maximumBillBps?:number}>();
  const manualEntry = !profile || profile.role === 'admin' || profile.discountPolicy?.manual === true;
  const employeeLimit = profile?.discountPolicy?.maximumBps;
  const billAllowed = grant('pos.discount') && grant('pos.discount.bill') && manualEntry;
  const lineAllowed = grant('pos.discount') && grant('pos.discount.line') && manualEntry;
  const canPercent = grant('pos.discount.percent');
  const canFixed = grant('pos.discount.fixed');
  const invoiceKind = canPercent ? discountKind : 'fixed';
  const [lossReason, setLossReason] = useState('');
  const [lossConfirmed, setLossConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [lastSale, setLastSale] = useState<SaleRecord | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const availableCategories = useMemo(() => new Map(db.categories.filter((item) => item.active).map((item) => [item.id, item])), [db.categories]);
  const categories = [...availableCategories.values()].filter((item) => !item.parentId || availableCategories.has(item.parentId));
  const categoryAvailable = (product: Product) => {
    const item = availableCategories.get(product.category);
    return item && (!item.parentId || availableCategories.has(item.parentId));
  };
  const parent = availableCategories.has(selection.parent) ? selection.parent : '';
  const child = parent && availableCategories.get(selection.child)?.parentId === parent ? selection.child : '';
  const visibleProducts = useMemo(() => db.products.filter((product) => {
    const item = availableCategories.get(product.category);
    return product.active && item && (!item.parentId || availableCategories.has(item.parentId)) &&
      matchesCategory(product, availableCategories, parent, child) && matchesProductSearch(product, term);
  }), [db.products, availableCategories, parent, child, term]);
  useEffect(() => {
    const available = cart.filter((line) => db.products.some((item) => item.id === line.productId && item.active) &&
      (!line.unitId || db.stockUnits.some((unit) => unit.id === line.unitId && unit.status === 'In stock')));
    if (available.length === cart.length) return;
    setCart(available);
    setPhonePicker(null);
    setCheckoutOpen(false);
    setError(t('Stock changed or the item is unavailable.'));
  }, [cart, db.products, db.stockUnits, t]);
  const cartDetails = cart.flatMap((line) => {
    const product = db.products.find((item) => item.id === line.productId);
    if (!product) return [];
    const unit = line.unitId ? db.stockUnits.find((item) => item.id === line.unitId) : undefined;
    const priced=pricingProduct(product,unit);
    const unitPrice = sellingPrice(priced,line.priceType);
    return [{ ...line, product:priced, unit, unitPrice, lineTotal: Math.round((unitPrice ?? 0) * 100) * line.quantity / 100 }];
  });
  const billDiscount: DiscountAdjustment | undefined = discount === '' || Number(discount) === 0
    ? undefined : {kind:invoiceKind,value:Number(discount)};
  const pricingLines = cartDetails.map((line) => ({...line,unitCost:line.unit?.costPrice ?? line.product.costPrice}));
  const missingPrice = cartDetails.some((line) => line.unitPrice === undefined);
  const preview = (() => {
    if (!pricingLines.length) return {};
    try {
      const amounts = evaluatePricing(pricingLines.map((line) => ({ ...line, product:{...line.product,minimumPrice:undefined} })),billDiscount);
      try {
        evaluatePricing(pricingLines,billDiscount,profile);
        return {amounts};
      } catch (failure) { return {amounts,failure}; }
    } catch (failure) { return {failure}; }
  })();
  const subtotal = (preview.amounts?.subtotal ?? Math.round(cartDetails.reduce((sum,line) => sum+line.lineTotal,0)*100))/100;
  const safeDiscount = (preview.amounts?.discount ?? 0)/100;
  const total = (preview.amounts?.total ?? Math.round(subtotal*100))/100;
  const margins = canSeeCost ? preview.amounts?.lines : undefined;
  const hasLoss = margins?.some((line) => line.loss > 0) ?? false;
  const checkoutLines = cart.map((line) => ({
    ...line,pricingVersion:db.products.find(({id}) => id === line.productId)?.pricingVersion ?? 0,
  }));
  const quoteKey = JSON.stringify({lines:checkoutLines,billDiscount});
  const quoteRequired = !!quoteCheckout && !!cart.length && !preview.failure && !missingPrice;
  const currentQuote = verifiedQuote?.key === quoteKey+'@'+db.revision ? verifiedQuote : undefined;
  useEffect(() => {
    if (!quoteCheckout || !quoteRequired) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void quoteCheckout(JSON.parse(quoteKey) as Pick<CheckoutRequest,'lines'|'billDiscount'>,db.revision,controller.signal)
        .then((result) => { if (!controller.signal.aborted) setVerifiedQuote({key:quoteKey+'@'+db.revision,maximumBillBps:result.maximumBillBps}); })
        .catch((failure: unknown) => {
          if (!controller.signal.aborted) setVerifiedQuote({key:quoteKey+'@'+db.revision,error:failure instanceof AtlasRequestError ? failure : new AtlasRequestError('unavailable')});
        });
    },150);
    return () => { window.clearTimeout(timer); controller.abort(); };
  },[quoteCheckout,quoteRequired,quoteKey,db.revision]);
  const pricingError = preview.failure instanceof PricingError
    ? new AtlasRequestError(preview.failure.code,preview.failure.index !== undefined ? pricingLines[preview.failure.index]?.product.name : undefined)
    : currentQuote?.error;
  const formatError = (failure: unknown) => failure instanceof AtlasRequestError && failure.code === 'minimum_price' && failure.product
    ? t('{name} is below its minimum selling price.',{name:failure.product}) : t(atlasMessage(failure));
  const maximum = currentQuote?.maximumBillBps;
  const checkoutBlocked = missingPrice || !!pricingError || quoteRequired && !currentQuote;
  const hasDiscountPrice = cart.some((line) => line.priceType === 'discount');
  const mayUseDiscountPrice = grant('pos.discount') && (!profile || profile.role === 'admin' || employeeLimit !== undefined);
  const chosenCustomer = db.customers.find((customer) => customer.id === customerId && customer.active !== false);
  const paidAmount = Number(amountPaid || 0);
  const dueAmount = Math.max(0, Math.round(total * 100) - Math.round(paidAmount * 100)) / 100;

  const addAccessory = (product: Product) => {
    const current = cart.filter((line) => line.productId === product.id).reduce((sum, line) => sum + line.quantity, 0);
    if (current >= product.stock) { setError(t('Only {count} {product} available.', { count: product.stock, product: product.name })); return; }
    setCart((items) => {
      const index = items.findIndex((line) => line.productId === product.id && !line.unitId);
      return index < 0 ? [...items, { productId: product.id, quantity: 1 }] : items.map((line, lineIndex) => lineIndex === index ? { ...line, quantity: line.quantity + 1 } : line);
    });
    setError('');
  };
  const addProduct = (product: Product) => {
    if (tracksUnits(product)) { setPhonePicker(product); setError(''); return; }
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
    if (value === testCode.toLowerCase()) {
      setTerm(''); setError(t('Test label only. Use the scanner test in Settings.')); return;
    }
    const eligible = (product: Product) => product.active && categoryAvailable(product);
    const products = db.products.filter(item => eligible(item) &&
      [productCode(item),item.sku].some(code => code.toLowerCase() === value));
    const devices = value.startsWith('gd') ? db.stockUnits.filter(item=>deviceCode(item).toLowerCase()===value) : [];
    if (products.length + devices.length > 1) {
      setError(t('That SKU or barcode is already in use.')); return;
    }
    const exact = products[0];
    if (exact) { addProduct(exact); setTerm(''); return; }

    const unit = devices[0] ?? db.stockUnits.find((item) => item.imei === value || item.imei2 === value) ??
      db.stockUnits.find((item) => item.serialNumber.toLowerCase() === value);
    if (unit) {
      const product = db.products.find((item) => item.id === unit.productId && eligible(item) && tracksUnits(item));
      if (!product || !unit.imei || unit.status !== 'In stock' || cart.some((line) => line.unitId === unit.id)) {
        setError(t('Stock changed or the item is unavailable.')); return;
      }
      addPhoneUnit(product, unit); setTerm(''); return;
    }

    const match = db.products.find((item) => eligible(item) && item.name.toLowerCase().includes(value));
    if (!match) { setError(t('No product found for “{query}”.', { query: term.trim() })); return; }
    addProduct(match); setTerm('');
  };
  const resumeScanner = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key.length !== 1 || event.key === ' ' || event.ctrlKey || event.metaKey || event.altKey ||
      event.nativeEvent.isComposing || !searchRef.current) return;
    event.preventDefault();
    setTerm(event.key);
    setError('');
    searchRef.current.focus();
  };
  const removeLine = (line: CartLine) => setCart((items) => items.filter((item) => !(item.productId === line.productId && item.unitId === line.unitId)));
  const changeQuantity = (product: Product, delta: number) => {
    const line = cart.find((item) => item.productId === product.id && !item.unitId);
    if (!line) return;
    const next = line.quantity + delta;
    if (next > product.stock) { setError(t('Only {count} {product} available.', { count: product.stock, product: product.name })); return; }
    if (next <= 0) removeLine(line);
    else setCart((items) => items.map((item) => item === line ? { ...item, quantity: next } : item));
    setError('');
  };
  const patchLine = (line:CartLine,patch:Partial<CartLine>) => {
    setCart((items) => items.map((item) => item.productId===line.productId && item.unitId===line.unitId ? {...item,...patch} : item));
    setError('');
  };
  const selectPrice = (line: CartLine, type: PriceType) => {
    setCart((items) => items.map((item) => item.productId === line.productId && item.unitId === line.unitId
      ? { ...item, priceType: type === 'cash' ? undefined : type, ...(type === 'discount' && {lineDiscount:undefined,priceOverride:undefined}) } : item));
    setError('');
  };
  const openCheckout = () => {
    if (!cart.length || checkoutBlocked) return;
    setLossReason(''); setLossConfirmed(false); setPaymentMethod('Cash'); setAmountPaid(String(total)); setError(''); setCheckoutOpen(true);
  };
  const complete = (sale: SaleRecord) => {
    setLastSale(sale); setCart([]); setDiscount(''); setCheckoutOpen(false); setCustomerId(''); setError('');
  };
  const finishSale = async () => {
    if (missingPrice) { setError(t('A selected selling price is no longer available.')); return; }
    if (cartDetails.length !== cart.length || !cartDetails.length || total <= 0) { setError(t("Add items and make sure the total is greater than zero.")); return; }
    if (checkoutBlocked || !preview.amounts) {
      if (pricingError) setError(formatError(pricingError));
      return;
    }
    if (!Number.isFinite(paidAmount) || paidAmount < 0 || paidAmount > total) { setError(t("Enter a valid payment amount no greater than the sale total.")); return; }
    if (paymentMethod !== 'Credit' && paidAmount !== total) { setError(t("Cash and card sales must be paid in full. Choose Credit for a balance.")); return; }
    if ((customerId || paymentMethod === 'Credit') && !chosenCustomer) { setError(t("Choose a customer for a credit sale.")); return; }
    if (paymentMethod === 'Credit' && chosenCustomer && chosenCustomer.outstanding + dueAmount > chosenCustomer.creditLimit) { setError(t('This sale exceeds {name}’s available credit of {amount}.', { name: chosenCustomer.name, amount: money(Math.max(0, chosenCustomer.creditLimit - chosenCustomer.outstanding)) })); return; }
    if (hasLoss && (!canApproveLoss || !lossConfirmed || !lossReason.trim())) {
      setError(t('A below-cost sale requires owner approval and a reason.')); return;
    }
    const lossApprovalReason = hasLoss ? lossReason.trim() : undefined;
    if (atlasCheckout) {
      try { complete(await atlasCheckout({ lines:checkoutLines, customerId, method:paymentMethod, billDiscount, paid: paidAmount, lossApprovalReason })); }
      catch (error) {
        const message = atlasMessage(error);
        setError(t(message === 'A below-cost sale requires owner approval and a reason.' &&
          !canApproveLoss && grant('pos.request') ? 'Ask the Owner to complete this below-cost sale.' : message));
        if (error instanceof AtlasRequestError && error.code === 'minimum_price') setError(formatError(error));
      }
      return;
    }
    const today = colomboDate();
    const invoicePrefix = `INV-${today.replaceAll('-', '')}-`;
    const lastSequence = db.sales.reduce((max, sale) => sale.invoiceNumber.startsWith(invoicePrefix) ? Math.max(max, Number(sale.invoiceNumber.slice(invoicePrefix.length)) || 0) : max, 0);
    const invoiceNumber = `${invoicePrefix}${String(lastSequence + 1).padStart(3, '0')}`;
    const id = `sale-${Date.now()}`;
    const soldAt = new Date().toISOString();
    const saleLines: SaleLine[] = cartDetails.map((item,index) => ({ productId: item.productId, productName: item.product.name, sku: item.product.sku, ...(item.unit ? { unitId: item.unit.id, imei: item.unit.imei } : {}), quantity: item.quantity, unitPrice: (preview.amounts!.lines[index].gross / item.quantity)/100, ...(item.priceType && { priceType: item.priceType }), unitCost: item.unit?.costPrice ?? item.product.costPrice, lineTotal:preview.amounts!.lines[index].gross/100, pricing:linePricingSnapshot(preview.amounts!.lines[index]), ...warrantySaleFields(item.product,item.unit,db.categories,soldAt) }));
    const lossApproval = lossApprovalReason && margins ? { actor: sessionStorage.getItem('mobile-store-demo-profile') ?? 'demo-owner',
      at: soldAt, reason: lossApprovalReason, lines: margins.flatMap((line, index) => {
        const { productId, unitId, quantity } = saleLines[index];
        return line.loss ? [{ productId, ...(unitId && { unitId }), quantity, netAmount: line.net / 100,
          totalCost: line.cost / 100, lossAmount: line.loss / 100 }] : [];
      }) } : undefined;
    const sale: SaleRecord = { ...(lossApproval && { lossApproval }), id, invoiceNumber, origin:'gunam-pos', invoiceBrand: invoiceBrand(db.settings), soldAt, customerName: chosenCustomer?.name ?? 'Walk-in customer', ...(chosenCustomer ? { customerId: chosenCustomer.id, customerPhone:chosenCustomer.phone } : {}), items: saleLines, pricing:{actor:'local-demo',grossProfit:(preview.amounts.total-preview.amounts.cost)/100,
      invoiceDiscount:preview.amounts.invoiceDiscount/100,...(preview.amounts.billPercentBps && {billPercentBps:preview.amounts.billPercentBps})},
      subtotal, discount: safeDiscount, total, amountPaid: paidAmount, paymentMethod };
    const paymentMethodRecorded = paymentMethod === 'Credit' ? 'Cash' : paymentMethod;
    const newPayments: PaymentRecord[] = paidAmount > 0 ? [{ id: `pay-${Date.now()}`, saleId: id, ...(chosenCustomer ? { customerId: chosenCustomer.id } : {}), amount: paidAmount, method: paymentMethodRecorded, kind: 'Sale payment', receivedAt: new Date().toISOString() }] : [];
    const soldUnitIds = new Set(cart.filter((line) => line.unitId).map((line) => line.unitId));
    const stockUnits = db.stockUnits.map((unit) => soldUnitIds.has(unit.id) ? { ...unit, status: 'Sold' as const } : unit);
    const soldAccessoryQty = new Map<string, number>();
    cart.filter((line) => !line.unitId).forEach((line) => soldAccessoryQty.set(line.productId, (soldAccessoryQty.get(line.productId) ?? 0) + line.quantity));
    const products = db.products.map((product) => tracksUnits(product)
      ? { ...product, stock: stockUnits.filter((unit) => unit.productId === product.id && unit.status === 'In stock').length }
      : { ...product, stock: Math.max(0, product.stock - (soldAccessoryQty.get(product.id) ?? 0)) });
    const soldAccessories: StockMovement[] = [...soldAccessoryQty.entries()].map(([productId, quantity]) => ({ id: `mov-${Date.now()}-${productId}`, productId, quantityChange: -quantity, type: 'Sold', occurredAt: new Date().toISOString(), note: `${quantity} unit(s) on ${invoiceNumber}` }));
    const soldPhones: StockMovement[] = [...soldUnitIds].map((unitId) => { const unit = db.stockUnits.find((item) => item.id === unitId)!; return { id: `mov-${Date.now()}-${unitId}`, productId: unit.productId, unitId, quantityChange: -1, type: 'Sold', occurredAt: new Date().toISOString(), note: `IMEI ${unit.imei} on ${invoiceNumber}` }; });
    const customers = db.customers.map((customer) => customer.id === chosenCustomer?.id && paymentMethod === 'Credit' ? { ...customer, outstanding: customer.outstanding + dueAmount } : customer);
    const next: Database = { ...db, products, stockUnits, stockMovements: [...db.stockMovements, ...soldAccessories, ...soldPhones], sales: [...db.sales, sale], payments: [...db.payments, ...newPayments], customers };
    try { await onSave(next); } catch { setError(t('Could not save changes in this browser.')); return; }
    complete(sale);
  };
  const printInvoice = () => window.print();

  return <div className="page-content pos-page">
    <div className="page-heading"><div><div className="eyebrow">{t("SALES COUNTER")} <span className="live-dot"/> {!authenticated && t("DEMO CHECKOUT")}</div><h1>{label("Point of Sale")}</h1><p>{t("Scan a barcode or add products, then review and complete the sale.")}</p></div><div className="pos-today"><Banknote size={17}/><span>{savedSaleCount ?? db.sales.length} {t("saved sales")}</span></div></div>
    <a className="secondary-button cart-shortcut" href="#pos-cart"><ShoppingCart size={24} /> {t('Current sale')} · {cart.length} · {money(total)}</a>
    {recoverCheckout && <button className="secondary-button" onClick={async () => {
      try { complete(await recoverCheckout()); } catch { /* The workspace displays the recovery result. */ }
    }}>{label('Check previous checkout')}</button>}
    <div className="pos-layout">
      <section className="panel catalog-panel"><div className="pos-catalog-head"><div><h2>{t("Products")}</h2><p>{t("Choose an item or scan its barcode")}</p></div><span className="pos-count"><PackageCount/> {visibleProducts.length} {t("items")}</span></div>
        <label className="pos-search"><ScanBarcode size={18}/><input aria-label={t("Scan barcode or search products")} ref={searchRef} value={term} onChange={(event) => { setTerm(event.target.value); setError(''); }} onKeyDown={scanProduct} placeholder={t("Scan barcode or search name / SKU")}/><kbd>{t("ENTER")}</kbd></label>
        <CategoryFilters categories={categories} selection={{ parent, child }} onSelect={setSelection} pos/>
        {error && !checkoutOpen && <div className="pos-error" role="alert">{error}</div>}
        <div className="pos-product-grid">{visibleProducts.map((product) => {
          const isPhone = tracksUnits(product);
          const inCart = cart.filter((line) => line.productId === product.id).reduce((sum, line) => sum + line.quantity, 0);
          const availablePhoneUnits = db.stockUnits.filter((unit) => unit.productId === product.id && unit.status === 'In stock' && !cart.some((line) => line.unitId === unit.id)).length;
          const available = isPhone ? availablePhoneUnits : Math.max(0, product.stock - inCart);
          return <div key={product.id} className="pos-product-card">
            <button className={`pos-product ${available === 0 ? 'unavailable' : ''}`} disabled={available === 0} onClick={() => addProduct(product)}>
              {product.imageId ? <span className="pos-image-slot" aria-hidden="true"/> : <span className={`pos-product-icon ${isPhone ? 'phone' : ''}`} aria-hidden="true">
                {isPhone ? <Smartphone size={20}/> : <ShoppingCart size={19}/>}
              </span>}
              <span className="pos-product-name">{product.name}</span><span className="pos-product-sku">{product.sku}</span>
              <span className="pos-product-bottom"><strong>{money(product.unitPrice)}</strong><small>{available} {t("available")}</small></span>
              {isPhone && <span className="imei-caption">{t("IMEI selection")}</span>}
            </button>
            {product.imageId && <ProductImage product={product} categories={db.categories} onPreviewKey={resumeScanner} className="pos-image-trigger"/>}
          </div>;
        })}{visibleProducts.length === 0 && <div className="pos-empty"><Search size={22}/><strong>{t("No matching products")}</strong><span>{t("Try a different search or category.")}</span></div>}</div>
      </section>
      <section className="panel cart-panel" id="pos-cart" tabIndex={-1}><div className="cart-heading"><div><span className="cart-heading-icon"><ShoppingCart size={18}/></span><div><h2>{t("Current sale")}</h2><p>{cart.length} {t(cart.length === 1 ? 'line item' : 'line items')}</p></div></div>{cart.length > 0 && <button className="clear-cart" onClick={() => { setCart([]); setError(''); }}>{t("Clear")}</button>}</div>
        <div className="cart-lines">{cartDetails.map((item,index) => <article className="cart-line" key={`${item.productId}:${item.unitId ?? 'bulk'}`}><div className="cart-line-copy"><strong>{item.product.name}</strong><small>{item.unit ? `IMEI ${item.unit.imei}` : item.product.sku}</small><span>{item.unitPrice === undefined ? t('Price unavailable') : `${money(item.unitPrice)} ${t('each')}`}</span>
          {item.product.creditPrice !== undefined || item.product.discountPrice !== undefined || item.priceType ? <label className="cart-price-type">
            {t('Selling price type')}<select aria-label={t('Selling price for {name}', { name: item.product.name })}
              value={item.priceType ?? 'cash'} onChange={(event) => selectPrice(item, event.target.value as PriceType)}>
              {priceTypes.filter((type) => sellingPrice(item.product, type) !== undefined || type === item.priceType)
                .map((type) => <option key={type} value={type} disabled={sellingPrice(item.product, type) === undefined || type === 'discount' && !mayUseDiscountPrice}>{t(priceLabel[type])}</option>)}
            </select>
          </label> : <small>{t('Cash price')}</small>}
          {item.priceType !== 'discount' && (grant('pos.price.adjust') || lineAllowed && (canFixed || canPercent)) && <details className="pos-line-adjustment">
            <summary>{t('Adjust {name}',{name:item.product.name})}</summary>
            {grant('pos.price.adjust') && <label>{t('Adjusted selling price (LKR)')}<MoneyInput min="0" step="0.01"
              value={item.priceOverride ?? ''} placeholder={String(item.unitPrice ?? '')} onChange={(event) => patchLine(item,{priceOverride:event.target.value === '' ? undefined : event.target.valueAsNumber})}/></label>}
            {lineAllowed && (canFixed || canPercent) && <DiscountControls
              kind={item.lineDiscount?.kind ?? (canPercent ? 'percent' : 'fixed')}
              value={item.lineDiscount?.value ? String(item.lineDiscount.value) : ''} canFixed={canFixed} canPercent={canPercent}
              onKind={(kind) => patchLine(item,{lineDiscount:{kind,value:0}})}
              onValue={(value) => patchLine(item,{lineDiscount:{kind:item.lineDiscount?.kind ?? (canPercent ? 'percent' : 'fixed'),value:Number(value)}})}/>}
          </details>}
          {(profile ? grant('pos.minimum.view') : canApproveLoss) && item.product.minimumPrice !== undefined && <small>{t('Minimum selling price')} {money(item.product.minimumPrice)}</small>}
</div>{item.unit ? <button className="icon-button cart-remove" aria-label={t('Remove {name}', { name: item.product.name })} onClick={() => removeLine(item)}><Trash2 size={15}/></button> : <div className="quantity-control"><button aria-label={t("Decrease quantity")} onClick={() => changeQuantity(item.product, -1)}><Minus size={13}/></button><span>{item.quantity}</span><button aria-label={t("Increase quantity")} onClick={() => changeQuantity(item.product, 1)}><Plus size={13}/></button></div>}<strong className="cart-line-total">{money((preview.amounts?.lines[index]?.net ?? Math.round(item.lineTotal*100))/100)}</strong></article>)}{cart.length === 0 && <div className="cart-empty"><span><ShoppingCart size={23}/></span><strong>{t("Your cart is ready")}</strong><small>{t("Choose a product to start a sale.")}</small></div>}</div>
        <div className="cart-summary">
          {billAllowed && (canFixed || canPercent) && <fieldset className="pos-discount-box">
            <legend>{label('Total bill discount')}</legend>
            <DiscountControls kind={invoiceKind} value={discount} canFixed={canFixed} canPercent={canPercent}
              onKind={(kind) => {setDiscountKind(kind);setDiscount('');setError('');}} onValue={(value) => {setDiscount(value);setError('');}}/>
            <button type="button" className="secondary-button" onClick={() => setDiscount('')}>{t('Clear discount')}</button>
            {maximum !== undefined && grant('pos.minimum.view') && <small>{t('Maximum safe total bill discount')} {maximum/100}%</small>}
          </fieldset>}
          {hasDiscountPrice && <p className="pos-secure-note">{t('Items using the discount selling price are excluded from additional discounts.')}</p>}
          {pricingError && <p className="form-error" role="alert">{pricingError.code === 'loss_approval' && grant('pos.request')
            ? t('Ask the Owner to complete this below-cost sale.') : formatError(pricingError)}</p>}
          {quoteRequired && !currentQuote && <p role="status">{t('Checking checkout prices…')}</p>}
          <div><span>{t("Subtotal")}</span><strong>{money(subtotal)}</strong></div><div><span>{t("Discount")}</span><strong className="discount-value">{money(-safeDiscount)}</strong></div>{canSeeCost && grant('pos.profit') && preview.amounts && <div><span>{t('Gross profit')}</span><strong>{money((preview.amounts.total-preview.amounts.cost)/100)}</strong></div>}<div className="cart-total"><span>{t("Total due")}</span><strong>{money(total)}</strong></div><button className="primary-button checkout-button" disabled={!grant('pos.sell') || !cart.length || checkoutBlocked} onClick={openCheckout}><CreditCard size={17}/> {label("Continue to payment")} <span>{money(total)}</span></button><p className="pos-secure-note">{t(authenticated ? "Payments are recorded in the POS." : "Demo checkout · no external payment is processed")}</p></div>
      </section>
    </div>
    {phonePicker && <ModalBackdrop onClose={() => setPhonePicker(null)}><section className="repair-modal phone-picker" role="dialog" aria-modal="true" aria-labelledby="phone-picker-title"><header className="modal-header"><div><span className="eyebrow">{t("SELECT INDIVIDUAL DEVICE")}</span><h2 id="phone-picker-title">{phonePicker.name}</h2><p>{t("Select the IMEI being sold. Each device can only be sold once.")}</p></div><button className="icon-button" onClick={() => setPhonePicker(null)} aria-label={t("Close device selector")}><X size={19}/></button></header><div className="picker-units">{db.stockUnits.filter((unit) => unit.productId === phonePicker.id && unit.status === 'In stock' && !cart.some((line) => line.unitId === unit.id)).map((unit) => <button className="picker-unit" key={unit.id} onClick={() => addPhoneUnit(phonePicker, unit)} disabled={!unit.imei}><span className="picker-phone-icon"><Smartphone size={18}/></span><span><strong>{unit.imei ? `IMEI ${unit.imei}` : t('IMEI required before sale')}</strong><small>{unit.color} · {t(unit.condition)}{unit.serialNumber ? ` · S/N ${unit.serialNumber}` : ''}</small></span><span className={`picker-unit-state ${unit.imei ? '' : 'needs-imei'}`}>{t(unit.imei ? 'Select' : 'Update stock')}</span></button>)}{db.stockUnits.filter((unit) => unit.productId === phonePicker.id && unit.status === 'In stock' && !cart.some((line) => line.unitId === unit.id)).length === 0 && <div className="pos-empty"><Smartphone size={22}/><strong>{t("No sellable phones available")}</strong><span>{t("Check the unit statuses in Products.")}</span></div>}</div><footer className="modal-footer"><button className="secondary-button" onClick={() => setPhonePicker(null)}>{t("Cancel")}</button></footer></section></ModalBackdrop>}
    {grant('pos.sell') && checkoutOpen && <ModalBackdrop onClose={() => setCheckoutOpen(false)}><section className="repair-modal checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title"><header className="modal-header"><div><span className="eyebrow">{t("PAYMENT")}</span><h2 id="checkout-title">{t("Complete sale")}</h2><p>{cart.length} {t("items · Amount due")} <strong>{money(total)}</strong></p></div><button className="icon-button" onClick={() => setCheckoutOpen(false)} aria-label={t("Close checkout")}><X size={19}/></button></header><div className="checkout-form"><label className="checkout-label"><span><UserRound size={15}/> {t("Customer")}</span><select aria-label={t("Customer")} value={customerId} onChange={(event) => setCustomerId(event.target.value)}><option value="">{t("Walk-in customer")}</option>{db.customers.filter((customer) => customer.active !== false).map((customer) => <option key={customer.id} value={customer.id}>{customer.name} {t("· Credit")} {money(Math.max(0, customer.creditLimit - customer.outstanding))}</option>)}</select></label><div className="checkout-label"><span>{t("Payment type")}</span><div className="payment-options">{(['Cash', 'Card', 'Credit'] as PaymentMethod[]).map((method) => <button key={method} aria-pressed={paymentMethod === method} className={paymentMethod === method ? 'selected' : ''} onClick={() => { setPaymentMethod(method); setAmountPaid(method === 'Credit' ? '0' : String(total)); setError(''); }}><i>{method === 'Cash' ? <Banknote size={16}/> : method === 'Card' ? <CreditCard size={16}/> : <UserRound size={16}/>}</i>{t(method)}</button>)}</div></div><label className="checkout-label"><span>{t("Amount received (LKR)")}</span><MoneyInput min="0" max={total} step="0.01" value={amountPaid} onChange={(event) => setAmountPaid(event.target.value)} /></label>{paymentMethod === 'Credit' && <div className="credit-summary"><span>{t("Remaining on this sale")}</span><strong>{money(dueAmount)}</strong>{chosenCustomer && <small>{t("Available credit:")} {money(Math.max(0, chosenCustomer.creditLimit - chosenCustomer.outstanding))}</small>}</div>}{hasLoss && <div className="checkout-label">
      <p className="form-error">{t('This sale includes a price below cost.')}</p>
      {canApproveLoss && <>
        <label>{t('Reason for below-cost sale')}<input maxLength={240} value={lossReason} onChange={(event) => { setLossReason(event.target.value); setLossConfirmed(false); }}/></label>
        <label className="checkbox-line"><input type="checkbox" checked={lossConfirmed} onChange={(event) => setLossConfirmed(event.target.checked)}/>{t('Approve below-cost sale')}</label>
      </>}
    </div>}{error && <div className="form-error" role="alert">{error}</div>}<div className="checkout-total"><span>{t("Total")}</span><strong>{money(total)}</strong></div></div><footer className="modal-footer"><button className="secondary-button" onClick={() => setCheckoutOpen(false)}>{t("Back to sale")}</button><button className="primary-button" disabled={checkoutBlocked} onClick={finishSale}><Check size={16}/> {label("Complete sale")}</button></footer></section></ModalBackdrop>}
    {lastSale && <ModalBackdrop onClose={() => setLastSale(null)} receipt><section className="repair-modal sale-success" role="dialog" aria-modal="true" aria-labelledby="sale-success-title"><div className="success-mark"><Check size={24}/></div><h2 id="sale-success-title">{t("Sale completed")}</h2><p>{t("Invoice")} <strong>{lastSale.invoiceNumber}</strong> {t("has been saved.")}</p><div className="success-total">{money(lastSale.total)}</div>{lastSale.total > lastSale.amountPaid && <div className="success-credit">{t("Credit balance:")} {money(lastSale.total - lastSale.amountPaid)}</div>}{grant('pos.print') && <button className="primary-button print-button" onClick={printInvoice}><Printer size={16}/> {label("Print invoice")}</button>}<button className="secondary-button new-sale-button" onClick={() => setLastSale(null)}>{t("Start another sale")}</button>{grant('pos.print') && <InvoicePrint sale={lastSale} authenticated={authenticated}/>}</section></ModalBackdrop>}
  </div>;
}

function PackageCount() { return <ShoppingCart size={14}/>; }

function DiscountControls({kind,value,canFixed,canPercent,onKind,onValue}: {
  kind:DiscountAdjustment['kind'];value:string;canFixed:boolean;canPercent:boolean;
  onKind:(kind:DiscountAdjustment['kind'])=>void;onValue:(value:string)=>void;
}) {
  const {t}=usePreferences();
  const DiscountInput = kind === 'fixed' ? MoneyInput : 'input';
  return <>
    <label>{t('Discount type')}<select value={kind} onChange={(event) => onKind(event.target.value as DiscountAdjustment['kind'])}>
      {canPercent && <option value="percent">{t('Percentage (%)')}</option>}
      {canFixed && <option value="fixed">{t('Fixed amount (LKR)')}</option>}
    </select></label>
    <label>{t(kind === 'percent' ? 'Discount percentage (%)' : 'Discount (LKR)')}
      <DiscountInput type="number" min="0" step="0.01" max={kind === 'percent' ? 100 : undefined}
        inputMode="decimal" value={value} onChange={(event) => onValue(event.target.value)}/>
    </label>
  </>;
}

export function InvoicePrint({ sale, preview = false, authenticated, legacyBrand = legacyInvoiceBrand, serialNumbers }: { serialNumbers?: Record<string, string>; sale: SaleRecord; preview?: boolean; authenticated?: boolean; legacyBrand?: NonNullable<SaleRecord['invoiceBrand']> }) {
  const { t } = usePreferences();

  const brand = sale.invoiceBrand ?? legacyBrand;
  const printer = preview ? undefined : savedPrinter();

  const lines = (
    <table>
      <thead>
        <tr>
          <th>{t("Item / IMEI")}</th>
          <th>{t("Receipt quantity")}</th>
          <th>{t("Price")}</th>
          <th>{t("Total")}</th>
        </tr>
      </thead>
      <tbody>
        {(sale.items ?? []).map((item, index) => (
          <tr key={`${item.productId}-${index}`}>
            <td>{item.productName}<small>{item.imei ? `IMEI ${item.imei}` : item.sku}</small>{(item.serialNumber || (item.unitId && serialNumbers?.[item.unitId])) && <small>S/N {item.serialNumber ?? serialNumbers?.[item.unitId!]}</small>}
              {item.warranty?.available && <small>{t('Warranty until {date}',{date:item.warranty.expires})} · {item.warranty.duration} {t(item.warranty.unit)} · {t(item.warranty.provider)}
                {item.warranty.terms && <><br/>{item.warranty.terms}</>}{item.warranty.exclusions && <><br/>{t('Warranty exclusions')}: {item.warranty.exclusions}</>}</small>}
              {item.warranty?.available===false && <small>{t('No warranty')}</small>}</td>
            <td>{item.quantity}</td>
            <td>{money(item.unitPrice)}{preview && item.priceType && <small>{t(priceLabel[item.priceType])}</small>}</td>
            <td>{money(item.lineTotal)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  const receipt = (
    <article className={preview ? 'invoice-settings-preview' : 'print-invoice sales-print'}>
      {printer && <style>{`@media print {
        @page saleReceipt { size: ${printer.paper==='A4'?'A4 ':''}${printer.landscape?'landscape':'portrait'}; margin:${printer.margin}mm }
        body > .sales-print {page:saleReceipt; max-width:${printer.paper==='A4'||printer.landscape?'100%':(Number(printer.paper)-2*printer.margin)+'mm'};}
        body > .sales-print :is(header p, .print-totals p, footer) {font-size:${printer.font}pt;line-height:1.2;}
        body > .sales-print :is(header p, .print-totals p, footer p) {margin:1px 0;}
        body > .sales-print :is(th, td) {font-size:${printer.paper==='58'?8:printer.paper==='80'?9:printer.font*4/3}px;}
      }`}</style>}
      <header>
        <MediaImage id={brand.logoId} defaultSrc={counterLogo} className="print-logo" width={75} height={51} alt=""/>
        <h1>{brand.shopName}</h1>
        <h2>{t(authenticated ? "Sales invoice" : "Demo sales invoice")}</h2>
        {[brand.address, brand.phones.join(' · '), brand.email].filter(Boolean).map((line, index) => <p key={index}>{line}</p>)}
        <p>{sale.invoiceNumber}</p>
        <p>{new Date(sale.soldAt).toLocaleString('en-LK', { timeZone: 'Asia/Colombo' })}</p>
        <p>{t("Customer:")} {!sale.customerId && sale.customerName === 'Walk-in customer' ? t('Walk-in customer') : sale.customerName}</p>
      </header>
      {preview ? (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: The preview needs a keyboard scroll target at narrow widths.
        <section className="table-wrap" tabIndex={0} aria-label={t("Invoice preview")}>{lines}</section>
      ) : lines}
      <div className="print-totals">
        <p>{t("Subtotal:")} {money(sale.subtotal ?? sale.total)}</p>
        <p>{t("Discount:")}{!!sale.pricing?.billPercentBps && sale.pricing.invoiceDiscount === sale.discount && ` (${sale.pricing.billPercentBps/100}%)`} {money(-(sale.discount ?? 0))}</p>
        {!!sale.pricing?.billPercentBps && sale.pricing.invoiceDiscount !== sale.discount && <p>{t('Includes total bill discount')} ({sale.pricing.billPercentBps/100}%) {money(-sale.pricing.invoiceDiscount)}</p>}
        <p><strong>{t("Total:")} {money(sale.total)}</strong></p>
        <p>{t(sale.paymentMethod === "Lease" ? "Phone amount received at handover:" : "Received:")} {money(sale.amountPaid)}</p>
        <p>{t(sale.paymentMethod === "Lease" ? "Phone balance at handover:" : "Balance:")} {money(Math.max(0, sale.total - sale.amountPaid))}</p>
        <p>{t("Payment:")} {t(sale.paymentMethod)}</p>
      </div>
      <footer>
        <p>{brand.thanks || t("Thank you for your purchase.")}</p>
        {brand.footer && <p>{brand.footer}</p>}
      </footer>
    </article>
  );
  return preview ? receipt : createPortal(receipt, document.body);
}
