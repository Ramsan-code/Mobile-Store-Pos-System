import { pricingProduct } from './pos-pricing.mjs';
import { warrantySaleFields } from './warranty-policy.mjs';
import { colomboRepairDay, validRepairDay } from './repair-dates.mjs';

export const leaseComponents = ['phone','service','interest'];
export const leaseMethods = ['Cash','Card','Bank transfer'];
export const leaseStatuses = ['Active','Overdue','Completed'];
const empty = () => ({ phone:0, service:0, interest:0 });
export const componentTotal = (value) => leaseComponents.reduce((sum,key) => sum+value[key],0);
const zero = (value) => Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000_000_000;
const validDate = (value) => typeof value === 'string' && /^20\d{2}-/.test(value) && validRepairDay(value);
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/;
const id = (value) => typeof value === 'string' && value.length > 0 && value.length <= 150 && !/[\u0000-\u001f]/.test(value);
const text = (value,max) => typeof value === 'string' && value.length <= max && !value.includes('\0');

export class LeaseError extends Error {
  constructor(code, status = 422) { super(code); this.code = code; this.status = status; }
}
const reject = (code='lease_terms', status) => { throw new LeaseError(code,status); };
const fields = (value, keys) => !!value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).every((key) => keys.includes(key));

const round = (value, denominator) => Number((value + denominator / 2n) / denominator);
const inCents = (value) => Math.round(value*100);
const signed = (payment) => payment.kind === 'Lease reversal' ? -1 : 1;
export const paymentMovement = (payment) => signed(payment)*payment.amount;
export function leaseIncome(payments) {
  return payments.reduce((sum, payment) => ({
    service: sum.service + signed(payment)*(payment.components?.service ?? 0),
    interest: sum.interest + signed(payment)*(payment.components?.interest ?? 0),
  }), { service: 0, interest: 0 });
}

export function leaseDueDate(day, months) {
  const [year,month,number] = day.split('-').map(Number);
  const last = new Date(Date.UTC(year,month+months,0)).getUTCDate();
  return new Date(Date.UTC(year,month+months-1,Math.min(last,number))).toISOString().slice(0,10);
}

// Assign each installment its proportional share, distributing spare cents by
// largest remainder in component-priority order. The last installment clears every component.
function spread(amount, outstanding) {
  const total = BigInt(componentTotal(outstanding));
  if (!total) return empty();
  const entries = leaseComponents.map((key) => {
    const scaled = BigInt(amount)*BigInt(outstanding[key]);
    return { key, share:Number(scaled/total), remainder:scaled%total };
  });
  let pennies = amount-entries.reduce((sum,entry)=>sum+entry.share,0);
  entries.sort((left,right)=>left.remainder === right.remainder ? 0 : left.remainder > right.remainder ? -1 : 1);
  for (const entry of entries) {
    if (pennies && entry.share < outstanding[entry.key]) { entry.share++; pennies--; }
  }
  return Object.fromEntries(entries.map(({key,share})=>[key,share]));
}

export function quoteLease(input) {
  const { price, service, downMode, down, rateBps, months, start, firstDue } = input;
  if (!zero(price) || !price || !zero(service) || !zero(down) || !zero(rateBps) || rateBps > 10000 ||
      ![6,12].includes(months) || !['amount','percentage'].includes(downMode) ||
      (downMode === 'percentage' && down > 10000) ||
      !validDate(start) || !validDate(firstDue) || firstDue <= start) reject();
  const base = price+service;
  const downCents = downMode === 'amount' ? down : round(BigInt(base)*BigInt(down),10000n);
  if (downCents >= base || !zero(base)) reject();
  const principal = base-downCents;
  const interest = round(BigInt(principal)*BigInt(rateBps)*BigInt(months),10000n);
  const balance = principal+interest;
  if (!zero(balance+downCents)) reject();
  const downSplit = { phone:Math.min(price,downCents), service:Math.max(0,downCents-price), interest:0 };
  const outstanding = { phone:price-downSplit.phone, service:service-downSplit.service, interest };
  const average = round(BigInt(balance),BigInt(months));
  const regular = Math.min(average,Math.floor(balance/(months-1)));
  const remaining = { ...outstanding };
  const schedule = Array.from({length:months}, (_,index) => {
    const amount = index === months-1 ? balance-regular*(months-1) : regular;
    const parts = spread(amount,remaining);
    for (const key of leaseComponents) remaining[key] -= parts[key];
    return { number:index+1, due:leaseDueDate(firstDue,index), amount, parts };
  });
  return { price, service, downMode, down, downCents, rateBps, months, start, firstDue, principal,
    interest, balance, total:balance+downCents, downSplit, outstanding, schedule };
}

export function leaseBalance(sale, payments, today) {
  const terms = sale.lease;
  const paidByNumber = new Map(terms.schedule.map(({number})=>[number,empty()]));
  let collected = 0;
  for (const event of payments) {
    if (event.saleId !== sale.id || !event.components) continue;
    const direction = signed(event);
    collected += direction*inCents(event.amount);
    for (const installment of event.allocations ?? []) {
      const paid = paidByNumber.get(installment.number);
      if (!paid) continue;
      for (const key of leaseComponents) paid[key] += direction*installment.parts[key];
    }
  }
  const outstanding = empty();
  const installments = terms.schedule.map((line)=>{
    const partsPaid = paidByNumber.get(line.number);
    const due = Object.fromEntries(leaseComponents.map((key)=>[key,line.parts[key]-partsPaid[key]]));
    for (const key of leaseComponents) outstanding[key] += due[key];
    const balance = componentTotal(due);
    const status = balance === 0 ? 'Paid' : line.due < today ? 'Overdue' : balance < line.amount ? 'Partially paid' : 'Unpaid';
    return { ...line, balance, dueParts:due, paid:line.amount-balance, status };
  });
  const balance = componentTotal(outstanding);
  const overdue = installments.filter(({status})=>status==='Overdue').length;
  return { installments, outstanding, balance, collected, overdue,
    upcoming:installments.filter((item)=>item.balance>0 && item.due>=today && item.due<=futureWeek(today)).length,
    status:balance===0 ? 'Completed' : overdue ? 'Overdue' : 'Active',
    nextDue:installments.find((item)=>item.balance>0)?.due,
  };
}

function futureWeek(day) {
  return new Date(Date.parse(day)+7*86400000).toISOString().slice(0,10);
}

function allocate(installments, amount) {
  const components = empty();
  const allocations = [];
  let left = amount;
  for (const row of installments) {
    if (!left) break;
    const parts = empty();
    for (const key of leaseComponents) {
      const take = Math.min(left,row.dueParts[key]);
      parts[key] = take;
      components[key] += take;
      left -= take;
    }
    if (componentTotal(parts)) allocations.push({ number:row.number, parts });
  }
  if (left) reject('lease_overpayment');
  return { components, allocations };
}

export function leaseReceipt(event) {
  return (event.kind === 'Lease reversal' ? 'LRV-' : 'LPR-') + event.id.slice(3).toUpperCase();
}

const paymentDate = (date) => new Date(date+'T00:00:00+05:30').toISOString();

export function validateLeaseCommand(operation, input) {
  if (!fields(input,['key','revision','entry']) || !uuid.test(input.key) || typeof input.key !== 'string' ||
      !Number.isSafeInteger(input.revision) || input.revision < 0) reject('lease_terms');
  const {entry:body}=input;
  if (operation==='create') {
    if (!fields(body,['customerId','productId','unitId','price','service','downMode','down','rateBps','months','start','firstDue','method','lossReason']) ||
        !id(body.customerId) || !id(body.productId) || !id(body.unitId) || !leaseMethods.includes(body.method) ||
        (body.lossReason !== undefined && !text(body.lossReason,240))) reject();
    quoteLease(body);
  } else if (operation==='pay') {
    if (!fields(body,['saleId','amount','date','method','reference','notes']) || !id(body.saleId) || !zero(body.amount) ||
        !body.amount || !validDate(body.date) || !leaseMethods.includes(body.method) || !text(body.reference,100) || !text(body.notes,1000)) reject('lease_payment');
  } else if (operation==='reverse') {
    if (!fields(body,['saleId','paymentId','reason','confirmed','reversalKind']) || !id(body.saleId) || !id(body.paymentId) ||
        !text(body.reason,240) || !body.reason.trim() || body.confirmed !== true ||
        !['Correction','Customer refund'].includes(body.reversalKind)) reject('lease_reversal');
  } else reject('action',400);
}

export function leaseMutation(db, operation, input, actor, now) {
  validateLeaseCommand(operation,input);
  if (input.revision !== db.revision) reject('conflict',409);
  const {entry,key}=input;
  const today=colomboRepairDay(now);
  const at=now.toISOString();
  const booking = {
    id:'lp-'+key, actor, at,
    ...(entry.method && { method:entry.method }),
  };
  if (operation==='create') {
    const customer=db.customers.find((row)=>row.id===entry.customerId && row.active!==false);
    const product=db.products.find((row)=>row.id===entry.productId && row.active && row.stock>0);
    const unit=db.stockUnits.find((row)=>row.id===entry.unitId && row.productId===entry.productId && row.status==='In stock');
    const category=product && db.categories.find((row)=>row.id===product.category && row.active);
    const serialized = product && (product.serialized ?? product.category==='Mobile Phones');
    if (!customer || !serialized || !category || !unit || !/^\d{14,16}$/.test(unit.imei) || entry.start>today ||
        !zero(inCents(unit.costPrice))) reject('lease_stock');
    const terms=quoteLease(entry);
    const deviceProduct=pricingProduct(product,unit);
    if (unit.condition==='Used' && unit.purchaseId && terms.price!==inCents(deviceProduct.unitPrice)) reject('lease_terms');
    if (deviceProduct.minimumPrice !== undefined && terms.price<inCents(deviceProduct.minimumPrice)) reject('minimum_price');
    const cost=inCents(unit.costPrice);
    const lossReason=entry.lossReason?.trim();
    if (terms.price<cost && !lossReason) reject('loss_approval');
    const prefix='INV-'+today.replaceAll('-','')+'-';
    const seq=db.sales.reduce((highest,sale)=>sale.invoiceNumber.startsWith(prefix)
      ? Math.max(highest,Number(sale.invoiceNumber.slice(prefix.length))||0):highest,0);
    const suffix=prefix.slice(4)+String(seq+1).padStart(3,'0');
    const invoiceNumber='INV-'+suffix;
    const invoice=db.settings.invoice;
    const sale={
      id:'sale-'+key, invoiceNumber, origin:'gunam-pos', soldAt:at, customerId:customer.id, customerName:customer.name, customerPhone:customer.phone,
      items:[{ productId:product.id, productName:product.name, sku:product.sku, unitId:unit.id, imei:unit.imei,
        quantity:1,unitPrice:terms.price/100,unitCost:cost/100,lineTotal:terms.price/100,
        pricing:{ referenceUnitPrice:product.unitPrice,configuredUnitPrice:terms.price/100,manualDiscount:0,productDiscount:0,invoiceDiscount:0,
          netAmount:terms.price/100,pricingVersion:product.pricingVersion??0,...(product.minimumPrice !== undefined && {minimumPrice:product.minimumPrice}) },
        ...warrantySaleFields(product,unit,db.categories,at) }],
      subtotal:terms.price/100, discount:0, total:terms.price/100, amountPaid:terms.downSplit.phone/100, paymentMethod:'Lease',
      lease:{ ...terms, number:'LSE-'+suffix, actor, customerPhone:customer.phone, customerEmail:customer.email,
        serial:unit.serialNumber, ...(product.model && { model:product.model }) },
      ...(terms.price<cost && { lossApproval:{ actor, reason:lossReason, at, lines:[{ productId:product.id, unitId:unit.id,
        quantity:1, netAmount:terms.price/100, totalCost:cost/100, lossAmount:(cost-terms.price)/100 }] } }),
      invoiceBrand:{ shopName:db.settings.shopName, phones:invoice.showPhone?[db.settings.phone,db.settings.secondaryPhone,...db.settings.additionalPhones].filter(Boolean):[],
        email:invoice.showEmail?db.settings.email:'',address:invoice.showAddress?db.settings.address:'',
        logoId:invoice.useShopLogo?db.settings.branding.logoId:invoice.logoId,footer:invoice.footer,thanks:invoice.thanks },
    };
    const payment=terms.downCents ? { ...booking,saleId:sale.id,customerId:customer.id,receivedAt:at,kind:'Lease down payment',sequence:1,
      amount:terms.downCents/100,components:terms.downSplit,allocations:[] }: undefined;
    const movement={id:'mov-'+key+'-0',productId:product.id,unitId:unit.id,quantityChange:-1,type:'Sold',occurredAt:at,note:invoiceNumber};
    return { sale,payment,movement,product:{...product,stock:product.stock-1},unit:{...unit,status:'Sold'} };
  }
  const sale=db.sales.find((row)=>row.id===entry.saleId && row.lease);
  if (!sale) reject('lease_missing',404);
  const history=db.payments.filter((event)=>event.saleId===sale.id && event.components);
  if (operation==='pay') {
    if (entry.date<colomboRepairDay(new Date(sale.soldAt)) || entry.date>today) reject('lease_payment_date');
    const balance=leaseBalance(sale,history,today);
    if (entry.amount>balance.balance) reject('lease_overpayment');
    const reference=entry.reference.trim();
    if (reference && history.some((event)=>event.kind==='Lease repayment' && event.method===entry.method &&
        event.reference?.toLowerCase()===reference.toLowerCase() && !history.some((item)=>item.reverses===event.id))) reject('lease_duplicate',409);
    return { sale,payment:{ ...booking,saleId:sale.id,customerId:sale.customerId,receivedAt:paymentDate(entry.date),
      kind:'Lease repayment', sequence:history.length+1, amount:entry.amount/100, reference,notes:entry.notes.trim(), ...allocate(balance.installments,entry.amount) } };
  }
  const original=history.find((event)=>event.id===entry.paymentId && event.kind==='Lease repayment');
  if (!original || history.some((event)=>event.reverses===original.id)) reject('lease_reversal',409);
  return { sale,payment:{ ...booking,saleId:sale.id,customerId:sale.customerId,receivedAt:at,kind:'Lease reversal', sequence:history.length+1,
    method:original.method, amount:original.amount, components:original.components, allocations:original.allocations,
    reverses:original.id,reason:entry.reason.trim(),reversalKind:entry.reversalKind } };
}

export function leaseList(sales,payments,filters,today) {
  const grouped=new Map();
  for (const payment of payments) {
    if (!payment.components) continue;
    const events=grouped.get(payment.saleId) ?? [];
    events.push(payment);
    grouped.set(payment.saleId,events);
  }
  const search=filters.search.trim().toLowerCase();
  const totals={ active:0,balance:0,collected:0,upcoming:0,overdue:0,completed:0 };
  const matching=[];
  for (const sale of sales) {
    if (!sale.lease || (filters.customer && filters.customer!==sale.customerId) ||
        (filters.from && sale.lease.start<filters.from) || (filters.to && sale.lease.start>filters.to)) continue;
    const line=sale.items[0];
    if (search && ![sale.lease.number,sale.customerName,sale.lease.customerPhone,sale.invoiceNumber,line.productName,line.imei,sale.lease.serial]
      .some((value)=>value?.toLowerCase().includes(search))) continue;
    const balance=leaseBalance(sale,grouped.get(sale.id)??[],today);
    if (balance.status==='Completed') totals.completed++; else totals.active++;
    for (const key of ['balance','upcoming','overdue']) totals[key]+=balance[key];
    totals.collected+=balance.collected-sale.lease.downCents;
    if (filters.status && filters.status!==balance.status) continue;
    matching.push({ id:sale.id,number:sale.lease.number,customer:sale.customerName,phone:line.productName,
      start:sale.lease.start,status:balance.status,balance:balance.balance,nextDue:balance.nextDue });
  }
  matching.sort((a,b)=>b.start.localeCompare(a.start)||b.number.localeCompare(a.number)||a.id.localeCompare(b.id));
  const page=Math.min(filters.page,Math.max(1,Math.ceil(matching.length/filters.size)));
  return { page,count:matching.length,records:matching.slice((page-1)*filters.size,page*filters.size),totals };
}

export function validStoredLeases(sales,payments) {
  const leases=new Map(sales.filter((sale)=>sale?.paymentMethod==='Lease' || sale?.lease).map((sale)=>[sale.id,sale]));
  const events=new Map();
  const equalParts=(left,right)=>fields(left,leaseComponents)&&leaseComponents.every((key)=>left[key]===right[key]);
  const equalAllocations=(left,right)=>Array.isArray(left)&&left.length===right.length&&left.every((row,index)=>
    fields(row,['number','parts'])&&row.number===right[index].number&&equalParts(row.parts,right[index].parts));
  try {
    for (const event of payments) {
      if (!event?.kind?.startsWith('Lease ')) continue;
      if (!leases.has(event.saleId)) return false;
      const history=events.get(event.saleId)??[];
      history.push(event);
      events.set(event.saleId,history);
    }
    for (const sale of leases.values()) {
      const {lease}=sale;
      if (!lease || sale.paymentMethod!=='Lease' || !id(sale.customerId) || !id(lease.actor) ||
          !text(lease.number,150) || !text(lease.customerPhone,5000) || !text(lease.customerEmail,5000) ||
          !text(lease.serial,5000) || (lease.model!==undefined&&!text(lease.model,5000)) ||
          !Number.isFinite(Date.parse(sale.soldAt)) || sale.items?.length!==1 || !id(sale.items[0].unitId)) return false;
      const quote=quoteLease(lease);
      const keys=[...Object.keys(quote),'number','actor','customerPhone','customerEmail','serial','model'];
      if (!fields(lease,keys)||quote.price!==inCents(sale.total)||quote.downSplit.phone!==inCents(sale.amountPaid) ||
          !Object.entries(quote).every(([key,value])=>{
            if (key==='outstanding'||key==='downSplit') return equalParts(lease[key],value);
            if (key==='schedule') return Array.isArray(lease.schedule)&&lease.schedule.length===value.length&&lease.schedule.every((row,i)=>
              fields(row,['number','due','amount','parts'])&&row.number===value[i].number && row.due===value[i].due &&
              row.amount===value[i].amount && equalParts(row.parts,value[i].parts));
            return lease[key]===value;
          })) return false;
      const history=(events.get(sale.id)??[]).sort((left,right)=>left.sequence-right.sequence);
      if (quote.downCents>0&&history[0]?.kind!=='Lease down payment') return false;
      const reversed=new Set();
      const prior=[];
      for (const event of history) {
        if (event.sequence!==prior.length+1 || !id(event.actor) || !Number.isFinite(Date.parse(event.at)) ||
            !Number.isFinite(Date.parse(event.receivedAt)) || !leaseMethods.includes(event.method) ||
            event.customerId!==sale.customerId || !zero(inCents(event.amount)) || !event.amount ||
            !equalParts(event.components,event.components??empty()) || !leaseComponents.every((key)=>zero(event.components[key])) ||
            componentTotal(event.components)!==inCents(event.amount)) return false;
        if (event.kind==='Lease down payment') {
          if (prior.length || !quote.downCents || !equalParts(event.components,quote.downSplit) || !equalAllocations(event.allocations,[])) return false;
        } else if (event.kind==='Lease repayment') {
          const before=leaseBalance(sale,prior,colomboRepairDay(new Date(event.receivedAt)));
          const expected=allocate(before.installments,inCents(event.amount));
          if (!equalParts(event.components,expected.components)||!equalAllocations(event.allocations,expected.allocations)) return false;
        } else if (event.kind==='Lease reversal') {
          const original=prior.find((row)=>row.id===event.reverses&&row.kind==='Lease repayment');
          if (!original || reversed.has(original.id) || original.method!==event.method || !event.reason?.trim() ||
              !['Correction','Customer refund'].includes(event.reversalKind) ||
              !equalParts(event.components,original.components)||!equalAllocations(event.allocations,original.allocations)) return false;
          reversed.add(original.id);
        } else return false;
        prior.push(event);
      }
    }
    return true;
  } catch { return false; }
}
