import { sellingPrice } from './pos-pricing.mjs';
import { hasAccess } from './employee-access.mjs';

export const pricingFields = ['unitPrice','creditPrice','discountPrice','costPrice','minimumPrice'];

export class PricingError extends Error {
  constructor(code, index) {
    super(code);
    this.code = code;
    this.index = index;
  }
}

export function pricingCents(value) {
  const cents = Math.round(value * 100);
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1e12 ||
      cents / 100 !== value) throw new PricingError('discount_value');
  return cents;
}

export function validDiscountPolicy(policy) {
  return !!policy && Object.keys(policy).length === 2 && typeof policy.manual === 'boolean' &&
    Number.isInteger(policy.maximumBps) && policy.maximumBps >= 0 && policy.maximumBps <= 10000;
}

function roundedPercent(cents, bps) {
  return Number((BigInt(cents) * BigInt(bps) + 5000n) / 10000n);
}

function discountAmount(base, adjustment) {
  if (adjustment === undefined) return 0;
  if (!adjustment || !['percent','fixed'].includes(adjustment.kind) ||
      Object.keys(adjustment).length !== 2) throw new PricingError('discount_value');
  const value = pricingCents(adjustment.value);
  if ((adjustment.kind === 'percent' && value > 10000) ||
      (adjustment.kind === 'fixed' && value > base)) throw new PricingError('discount_value');
  return adjustment.kind === 'fixed' ? value : roundedPercent(base,value);
}

function authorize(profile, scope, kind, value) {
  if (!profile || profile.role === 'admin') return;
  if (!hasAccess(profile,'pos.discount') || !validDiscountPolicy(profile.discountPolicy) ||
      (scope !== 'preset' && !profile.discountPolicy.manual) ||
      (scope !== 'preset' && !hasAccess(profile,'pos.discount.' + scope)) ||
      (kind && !hasAccess(profile,'pos.discount.' + kind))) throw new PricingError('discount_forbidden');
  if (kind === 'percent' && pricingCents(value) > profile.discountPolicy.maximumBps) throw new PricingError('discount_limit');
}

// Both sides use integer cents. Allocations follow the submitted line order, over post-line-discount values.
export function evaluatePricing(lines, bill, profile, { legacy = false, quote = false } = {}) {
  if (legacy && bill?.value && lines.some((line) => line.priceType === 'discount')) throw new PricingError('price_discount');
  const prepared = lines.map(({product,unitCost,quantity,priceType,priceOverride,lineDiscount},index) => {
    if (priceType === 'discount') authorize(profile,'preset');
    const selected = sellingPrice(product,priceType);
    if (selected === undefined) throw new PricingError('price',index);
    const special = priceType === 'discount';
    const baseline = Math.max(pricingCents(product.unitPrice),pricingCents(selected));
    const configured = pricingCents(selected);
    const entered = priceOverride === undefined ? configured : pricingCents(priceOverride);
    if (priceOverride !== undefined && profile && !hasAccess(profile,'pos.price.adjust')) throw new PricingError('discount_forbidden',index);
    if (special && (priceOverride !== undefined || lineDiscount?.value)) throw new PricingError('price_discount',index);
    if (entered < baseline && !special) authorize(profile,priceOverride !== undefined ? 'adjust' : 'preset');
    const gross = Math.max(configured,entered) * quantity;
    const manual = gross - entered * quantity;
    const productDiscount = discountAmount(entered * quantity,lineDiscount);
    if (lineDiscount?.value) authorize(profile,'line',lineDiscount.kind,lineDiscount.value);
    return {
      selected: configured, original: baseline, gross, manual, productDiscount, special,
      eligible: special ? 0 : entered * quantity - productDiscount,
      preBill: entered * quantity - productDiscount,
      minimum: product.minimumPrice === undefined ? undefined : pricingCents(product.minimumPrice),
      cost: pricingCents(unitCost) * quantity, quantity, priceVersion:product.pricingVersion ?? 0,
      ...(lineDiscount?.kind === 'percent' && { linePercentBps:pricingCents(lineDiscount.value) }),
    };
  });
  const initial = prepared.reduce((result,line) => ({
    subtotal:result.subtotal+line.gross, eligible:result.eligible+line.eligible, cost:result.cost+line.cost,
    reference:result.reference+line.original*line.quantity,
  }),{subtotal:0,eligible:0,cost:0,reference:0});
  if (Object.values(initial).some((value) => !Number.isSafeInteger(value))) throw new PricingError('money');
  const invoiceDiscount = discountAmount(initial.eligible,bill);
  if (bill?.value) authorize(profile,'bill',bill.kind,bill.value);
  if (bill?.value && !initial.eligible) throw new PricingError('price_discount');

  let running = 0n;
  let applied = 0n;
  const details = prepared.map((line,index) => {
    running += BigInt(line.eligible);
    const next = initial.eligible ? BigInt(invoiceDiscount) * running / BigInt(initial.eligible) : 0n;
    const allocation = Number(next-applied);
    applied = next;
    const net = line.preBill-allocation;
    if (line.minimum !== undefined && net < line.minimum * line.quantity) throw new PricingError('minimum_price',index);
    if (profile && profile.role !== 'admin') {
      const base = line.original * line.quantity;
      const reduction = base-net;
      if (reduction > roundedPercent(base,profile.discountPolicy?.maximumBps ?? 0)) throw new PricingError('discount_limit',index);
    }
    const loss = Math.max(0,line.cost-net);
    if (quote && profile && profile.role !== 'admin' && loss) throw new PricingError('loss_approval',index);
    return { ...line, net, allocation, loss };
  });
  if (profile && profile.role !== 'admin') {
    const reduction = details.reduce((sum,line) => sum+Math.max(0,line.original*line.quantity-line.net),0);
    if (reduction > roundedPercent(initial.reference,profile.discountPolicy?.maximumBps ?? 0)) throw new PricingError('discount_limit');
  }
  const total = details.reduce((sum,line) => sum+line.net,0);
  if (total <= 0) throw new PricingError('payment');
  return { ...initial, total, discount:initial.subtotal-total, invoiceDiscount, lines:details,
    ...(bill?.kind === 'percent' && bill.value > 0 && { billPercentBps:pricingCents(bill.value) }) };
}

export function linePricingSnapshot(line) {
  return {
    referenceUnitPrice:line.original/100, configuredUnitPrice:line.selected/100, manualDiscount:line.manual/100,
    productDiscount:line.productDiscount/100, invoiceDiscount:line.allocation/100,
    netAmount:line.net/100, ...(line.minimum !== undefined && { minimumPrice:line.minimum/100 }),
    pricingVersion:line.priceVersion, ...(line.linePercentBps !== undefined && { linePercentBps:line.linePercentBps }),
  };
}

export function maximumBillBps(lines, profile) {
  try { authorize(profile,'bill','percent',0); }
  catch { return 0; }
  let prepared;
  try { prepared = evaluatePricing(lines,undefined,profile,{quote:true}); }
  catch (error) {
    if (error instanceof PricingError) return 0;
    throw error;
  }
  let upper = profile && profile.role !== 'admin' ? profile.discountPolicy.maximumBps : 10000;
  for (const line of prepared.lines) {
    if (!line.eligible) continue;
    const reference = line.original * line.quantity;
    const allowed = profile && profile.role !== 'admin'
      ? reference - roundedPercent(reference,profile.discountPolicy.maximumBps) : 0;
    const room = line.net - Math.max((line.minimum ?? 0)*line.quantity,line.cost,allowed);
    if (room < 0) return 0;
    upper = Math.min(upper,Math.ceil((room+2)/line.eligible*10000));
  }
  for (let bps = upper; bps >= 0; bps--) {
    try {
      const result = evaluatePricing(lines,{kind:'percent',value:bps/100},profile,{quote:true});
      if (!result.lines.some((line) => line.loss)) return bps;
    } catch (error) {
      if (!(error instanceof PricingError)) throw error;
      if (!['minimum_price','discount_limit','loss_approval','payment'].includes(error.code)) return 0;
    }
  }
  return 0;
}
