import { warrantySaleFields } from '../../shared/warranty-policy.mjs';
import { priceTypes,pricingProduct } from '../../shared/pos-pricing.mjs';
import { evaluatePricing, linePricingSnapshot, maximumBillBps, PricingError } from '../../shared/checkout-pricing.mjs';
import { hasAccess } from '../../shared/employee-access.mjs';
import { AtlasError } from './connection.mjs';
import { minor } from './schema.mjs';

export function checkoutInvoicePrefix(now) {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  return 'INV-' + date.replaceAll('-','') + '-';
}

export function validateCheckoutRequest(request) {
  const fail = (code) => { throw new AtlasError(422, code); };
  if (!request || typeof request !== 'object') fail('checkout');
  const { key, revision, lines, customerId, method } = request;
  if (Object.keys(request).some((field) => !['key','revision','lines','customerId','method','discount','billDiscount','paid','lossApprovalReason'].includes(field)) ||
      typeof key !== 'string' || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(key) ||
      !Number.isSafeInteger(revision) || !Array.isArray(lines) || lines.length < 1 || lines.length > 250 ||
      (request.lossApprovalReason !== undefined && (typeof request.lossApprovalReason !== 'string' || request.lossApprovalReason.length > 240)) ||
      (request.billDiscount !== undefined && request.discount !== undefined && request.discount !== 0) ||
      typeof customerId !== 'string' || !['Cash','Card','Credit'].includes(method)) fail('checkout');
  for (const line of lines) {
    if (!line || typeof line.productId !== 'string' || Object.keys(line).some((field) => !['productId','unitId','quantity','priceType','priceOverride','lineDiscount','pricingVersion'].includes(field)) ||
        (line.pricingVersion !== undefined && (!Number.isSafeInteger(line.pricingVersion) || line.pricingVersion < 0)) ||
        (line.priceType !== undefined && !priceTypes.includes(line.priceType)) ||
        (line.unitId !== undefined && typeof line.unitId !== 'string') ||
        !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 10000) fail('checkout');
  }
}

export function checkoutPricing(current, request, profile, { quote = false } = {}) {
  const fail = (code) => { throw new AtlasError(code === 'price_changed' ? 409 : 422, code); };
  const quantities = new Map();
  const units = new Set();
  const input = request.lines.map((line) => {
    const product = current.products.find((item) => item.id === line.productId);
    const category = current.categories.find((item) => item.id === product?.category && item.active);
    if (!product?.active || !category || category.parentId && !current.categories.some((item) => item.id === category.parentId && item.active)) fail('stock');
    if (line.pricingVersion !== undefined && line.pricingVersion !== (product.pricingVersion ?? 0)) fail('price_changed');
    const quantity = (quantities.get(product.id) ?? 0) + line.quantity;
    if (quantity > product.stock) fail('stock');
    quantities.set(product.id,quantity);
    const tracked = product.serialized ?? product.category === 'Mobile Phones';
    const unit = tracked ? current.stockUnits.find((item) => item.id === line.unitId && item.productId === product.id) : undefined;
    if (tracked && (!unit || !unit.imei || unit.status !== 'In stock' || line.quantity !== 1 || units.has(unit.id))) fail('stock');
    if (!tracked && line.unitId !== undefined) fail('checkout');
    if (unit) units.add(unit.id);
    return { ...line,product:pricingProduct(product,unit),unit,unitCost:unit?.costPrice ?? product.costPrice };
  });
  try {
    const pricing = evaluatePricing(input,request.billDiscount ?? {kind:'fixed',value:request.discount ?? 0},profile,{
      quote, legacy:request.billDiscount === undefined && request.discount !== undefined,
    });
    if (!quote) return { input,pricing,quantities,units };
    const canSeeSafe = hasAccess(profile,'pos.minimum.view') && hasAccess(profile,'pos.cost') && hasAccess(profile,'pos.discount');
    return { version:1, total:pricing.total/100, ...(canSeeSafe && { maximumBillBps:maximumBillBps(input,profile) }) };
  } catch (error) {
    if (!(error instanceof PricingError)) throw error;
    const failure = new AtlasError(error.code === 'discount_forbidden' ? 403 : 422,error.code);
    if (error.code === 'minimum_price' && error.index !== undefined) failure.product = input[error.index].product.name;
    throw failure;
  }
}

export function checkout(current, request, now = new Date(), profile) {
  validateCheckoutRequest(request);
  const fail = (code) => { throw new AtlasError(422, code); };
  const { key, customerId, method, paid } = request;
  const paidCents = minor(paid);
  const timestamp = now.toISOString();
  const prefix = checkoutInvoicePrefix(now);
  const seq = current.sales.reduce((highest, sale) => sale.invoiceNumber.startsWith(prefix)
    ? Math.max(highest, Number(sale.invoiceNumber.slice(prefix.length)) || 0) : highest, 0);
  const invoiceNumber = prefix + String(seq + 1).padStart(3,'0');
  const { input, pricing, quantities, units } = checkoutPricing(current,request,profile);
  const { subtotal, total, discount, billPercentBps, invoiceDiscount, lines:margins } = pricing;
  const items = input.map(({product,unit,quantity,priceType,unitCost},index) => {
    const line = margins[index];
    return {
      productId:product.id, productName:product.name, sku:product.sku, quantity,
      unitPrice:line.gross / quantity / 100, ...(priceType && { priceType }), unitCost, lineTotal:line.gross/100,
      pricing:linePricingSnapshot(line),
      ...warrantySaleFields(product,unit,current.categories,timestamp),
      ...(unit ? {unitId:unit.id,imei:unit.imei} : {}),
    };
  });
  if (paidCents < 0 || paidCents > total || (method !== 'Credit' && paidCents !== total)) fail('payment');
  const losses = margins.flatMap((item, index) => {
    if (!item.loss) return [];
    const { productId, unitId, quantity } = items[index];
    return [{ productId, ...(unitId && { unitId }), quantity, netAmount: item.net / 100,
      totalCost: item.cost / 100, lossAmount: item.loss / 100 }];
  });
  const reason = request.lossApprovalReason?.trim();
  if (losses.length && ((!reason || (profile && profile.role !== 'admin')))) fail('loss_approval');
  const lossApproval = losses.length ? { actor: profile?._id ?? 'local-atlas-operator', reason, at: timestamp, lines: losses } : undefined;
  const customer = current.customers.find((item) => item.id === customerId);
  const due = total - paidCents;
  if ((customerId && (!customer || customer.active === false)) || (method === 'Credit' && (!customer || minor(customer.outstanding) + due > minor(customer.creditLimit)))) fail('credit');

  const settings = current.settings;
  const invoice = settings.invoice;
  const id = 'sale-' + key;
  const sale = {
    id, invoiceNumber, origin:'gunam-pos', soldAt: timestamp, customerName: customer?.name ?? 'Walk-in customer',
    ...(customer ? { customerId: customer.id, customerPhone:customer.phone } : {}),
    ...(lossApproval && { lossApproval }), items, subtotal: subtotal/100, discount:discount/100, total: total/100, amountPaid: paid, paymentMethod: method,
    pricing:{ actor:profile?._id ?? 'local-atlas-operator',invoiceDiscount:invoiceDiscount/100,
      ...(billPercentBps !== undefined && {billPercentBps}),grossProfit:(total-pricing.cost)/100 },
    invoiceBrand: {
      shopName: settings.shopName, phones: invoice.showPhone ? [settings.phone, settings.secondaryPhone, ...settings.additionalPhones].filter(Boolean) : [],
      address: invoice.showAddress ? settings.address : '', email: invoice.showEmail ? settings.email : '',
      logoId: invoice.useShopLogo ? settings.branding.logoId : invoice.logoId, footer: invoice.footer, thanks: invoice.thanks,
    },
  };
  const next = {
    ...current,
    products: current.products.map((row) => quantities.has(row.id) ? { ...row, stock: row.stock - quantities.get(row.id) } : row),
    stockUnits: current.stockUnits.map((row) => units.has(row.id) ? { ...row, status: 'Sold' } : row),
    customers: current.customers.map((row) => row.id === customer?.id && method === 'Credit'
      ? { ...row, outstanding: (minor(row.outstanding) + due)/100 } : row),
    sales: [...current.sales, sale],
    payments: paidCents ? [...current.payments, { id: 'pay-' + key, saleId: id, ...(customer ? { customerId: customer.id } : {}),
      amount: paid, method: method === 'Credit' ? 'Cash' : method, kind: 'Sale payment', receivedAt: timestamp }] : current.payments,
    stockMovements: [...current.stockMovements, ...items.map((line,index) => ({
      id: 'mov-' + key + '-' + index, type: 'Sold', occurredAt: timestamp, note: invoiceNumber, productId: line.productId,
      quantityChange: -line.quantity, ...(line.unitId ? { unitId: line.unitId } : {}),
    }))],
  };
  return { sale, next };
}
