import { isDeepStrictEqual } from 'node:util';
import { hasAccess } from '../../shared/employee-access.mjs';
import { requireAccess } from './identity.mjs';
import { reloadQuote } from '../../shared/reload-commission.mjs';
import { AtlasError } from '../atlas/connection.mjs';

const layouts = {
  account: [],
  catalog: ['categories','media'],
  dashboard: ['sales','products','customers','repairs','reloads','media','incomes','expenses','payments'],
  products: ['products','categories','stockUnits','stockMovements','media'],
  inventory: ['products','categories','stockUnits','stockMovements','media'],
  customers: ['customers','sales','payments'],
  repairs: ['repairs','customers','products','categories','stockMovements','sales'],
  reloads: ['reloads','customers'],
  leases: ['customers','products','categories','stockUnits','media'],
  warranty: ['products','categories','stockUnits','media'],
  reports: ['sales','products','customers','repairs','reloads','incomes','expenses','payments'],
};

const allowedWrites = {
  products: ['products','categories','stockUnits','stockMovements','media'],
  inventory: ['products','stockUnits','stockMovements'],
  customers: ['customers','payments'],
  repairs: ['repairs','products','stockMovements'],
  reloads: ['reloads','customers'],
};
const analytics = (scope) => ['dashboard','reports'].includes(scope);
const costScope = { products:'catalog.cost', inventory:'inventory.cost', pos:'pos.cost', invoices:'invoices.cost' };
const costPermission = (profile, scope) => !!costScope[scope] && hasAccess(profile,costScope[scope]);
const priceFields = ['unitPrice','creditPrice','discountPrice'];
const repairStatus = ['status','collectedOn'];
const repairPaid = ['amountPaid','paidAt'];
const repairCost = ['estimatedCost','actualCost'];
const repairCharges = [...repairCost,'charge'];
const reloadMoney = ['expectedCommission','commissionRateBps','commissionMethod','commissionNote','profit','providerCost'];
const own = (object, key) => Object.hasOwn(object, key);
const deny = () => { throw new AtlasError(403,'forbidden'); };
const bad = () => { throw new AtlasError(422,'invalid'); };
const pick = (row, fields) => Object.fromEntries(fields.filter((field) => own(row, field)).map((field) => [field, row[field]]));
const omit = (row, fields) => Object.fromEntries(Object.entries(row).filter(([field]) => !fields.includes(field)));

export function workspaceSections(profile, scope) {
  if (!own(layouts, scope)) deny();
  if (scope !== 'account') requireAccess(profile,'page.' + (scope === 'catalog' ? 'products' : scope));
  return layouts[scope].filter((key) => {
    const see = (id) => hasAccess(profile,id);
    if (analytics(scope)) {
      if (['incomes','expenses','payments'].includes(key)) return see('page.reports') && see('reports.financial');
      if (key === 'products') return see('page.inventory') || see('page.products');
      if (key === 'sales') return see('page.invoices') || see('page.reports') && see('reports.financial');
      if (key === 'customers') return see('customers.credit');
      if (key === 'repairs') return see('page.repairs') || see('reports.financial');
      if (key === 'reloads') return see('reports.financial');
    }
    if (scope === 'products' && ['stockUnits','stockMovements'].includes(key)) return see('page.inventory');
    if (scope === 'customers' && key !== 'customers') return see('customers.credit');
    if (scope === 'repairs' && ['products','categories','stockMovements','sales'].includes(key)) return see('repairs.parts');
    if (scope === 'leases' && key !== 'media') return see('leases.create');
    if (scope === 'warranty' && key !== 'media') return see('warranty.request');
    return true;
  });
}

export function scopedSettings(settings, profile, scope) {
  if (profile.role === 'admin' || scope === 'reloads' && hasAccess(profile,'reloads.cost')) return settings;
  return omit(settings,['reloadCommissions']);
}

export function scopedFilter(scope, section, settings) {
  if (section !== 'media') return {};
  const branding = [settings.branding.logoId, settings.invoice.logoId, settings.legacyInvoice?.logoId,
    settings.branding.activeBackground, ...settings.branding.backgrounds].filter(Boolean);
  const clauses = [{ _id: { $in: branding } }];
  if (['pos','products','inventory','warranty','leases'].includes(scope)) clauses.push({ 'record.purpose': 'product' });
  return { $or: clauses };
}

export function scopedSale(row, profile, scope) {
  if (!row || profile.role === 'admin') return row;
  const safe = omit(row,['lossApproval','lease']);
  if (safe.pricing) safe.pricing = omit(safe.pricing,hasAccess(profile,'pos.profit') && scope === 'pos' ? ['actor'] : ['actor','grossProfit']);
  if (safe.items) safe.items = safe.items.map((line) => {
    const projected = costPermission(profile,scope) ? { ...line } : omit(line,['unitCost']);
    if (projected.pricing) projected.pricing = omit(projected.pricing,[
      ...(scope === 'pos' && hasAccess(profile,'pos.minimum.view') ? [] : ['minimumPrice']), 'pricingVersion',
    ]);
    return projected;
  });
  return safe;
}

export function scopedRow(key, row, profile, scope) {
  if (profile.role === 'admin') return row;
  const see = (id) => hasAccess(profile,id);
  if (analytics(scope)) {
    const financial = see('reports.cost');
    if (key === 'sales') return {
      ...pick(row,['id','soldAt','invoiceNumber','total','amountPaid','paymentMethod']),
      ...(see('page.invoices') && pick(row,['customerName'])),
      items: (row.items ?? []).map((line) => pick(line,['productId','productName','quantity','unitPrice','lineTotal',...(see('reports.cost') ? ['unitCost'] : [])])),
    };
    if (key === 'customers') return pick(row,['id','name','creditLimit','outstanding']);
    if (key === 'products') return { ...pick(row,['id','name','sku','stock','lowStockAt','category','active']), costPrice: 0 };
    if (key === 'repairs') return {
      ...pick(row,['id','device','ticketNumber','status','receivedAt','paidAt','amountPaid',...(financial ? ['estimatedCost','actualCost'] : [])]),
      ...(financial && { parts: row.parts?.map((part) => pick(part,['consumedAt','quantity','unitCost','saleId'])) }),
    };
    if (key === 'reloads') return pick(row,['id','createdAt','status','chargedAmount','profit','providerCost','paymentMethod','reference','provider']);
    if (key === 'payments') return pick(row,['id','kind','amount','method','receivedAt','components']);
    if (key === 'incomes' || key === 'expenses') return pick(row,['id','date','amount','category']);
  }
  if (key === 'products' || key === 'stockUnits') {
    const stock = key === 'stockUnits' ? {...omit(row,['inspection','ownership','inspectionStatus']),
      ...(row.purchasePricing&&{purchasePricing:omit(row.purchasePricing,scope==='pos'&&see('pos.minimum.view')?[]:['minimumPrice'])})} : row;
    const safe = key === 'products' && !(scope === 'products' && see('catalog.minimum.view') || scope === 'pos' && see('pos.minimum.view'))
      ? omit(row,['minimumPrice']) : stock;
    return costPermission(profile,scope) || scope === 'repairs' && see('repairs.parts') ? safe : { ...safe,costPrice:0 };
  }
  if (key === 'customers') {
    if (scope === 'repairs' || scope === 'pos' && !see('pos.sell') || scope === 'reloads' && !see('reloads.record')) {
      return { ...pick(row,['id','name','phone','active']),email:'',creditLimit:0,outstanding:0 };
    }
    if (scope !== 'customers') return { ...pick(row,['id','name','phone','active','creditLimit','outstanding']), email: '' };
    return see('customers.credit') ? row : { ...row, creditLimit: 0, outstanding: 0 };
  }
  if (key === 'sales' && scope === 'repairs') return { ...pick(row,['id','invoiceNumber','customerId']),
    items:(row.items ?? []).map((line)=>pick(line,['productId','productName','quantity','lineTotal','unitPrice'])) };
  if (key === 'sales') return scopedSale(row,profile,scope);
  if (key === 'payments' && row.components) return pick(row,['id','saleId','customerId','kind','receivedAt','amount','method','components','reversalOf']);
  if (key === 'repairs' && !see('repairs.cost')) return { ...omit(row,['parts']), estimatedCost: 0, actualCost: 0 };
  if (key === 'reloads' && !see('reloads.cost')) return { ...omit(row,reloadMoney), providerCost: 0, profit: 0 };
  if (key === 'stockMovements' && !costPermission(profile,scope)) return { ...row, note: '' };
  return row;
}

function productPermission(scope, profile, after, keys) {
  const check = (id) => requireAccess(profile,id);
  if (!after) { if (scope !== 'products') deny(); return check('catalog.delete'); }
  if (keys.includes('stock')) check(scope === 'repairs' ? 'repairs.parts' : 'inventory.move');
  if (scope !== 'products') {
    if (keys.some((key) => key !== 'stock')) deny();
    return;
  }
  if (keys.includes('active')) check('catalog.archive');
  if (keys.some((key) => priceFields.includes(key))) check('catalog.price');
  if (keys.includes('costPrice')) check('catalog.cost.write');
  if (keys.includes('imageId')) check('catalog.media');
  if (keys.some((key) => !['stock','active','costPrice','imageId','minimumPrice',...priceFields].includes(key))) check('catalog.edit');
}

function authorizeChange(scope, key, before, after, keys, profile) {
  const check = (id) => requireAccess(profile,id);
  if (key === 'products') {
    if (profile.role !== 'admin' && ((!before && after && (own(after,'minimumPrice') || own(after,'pricingVersion'))) ||
        (before && !after && before.minimumPrice !== undefined) ||
        keys.some((field) => ['minimumPrice','pricingVersion'].includes(field)))) deny();
    if (!before) {
      if (scope !== 'products') deny();
      check('catalog.create');
      check('catalog.price');
      if (after.costPrice) check('catalog.cost.write');
      if (after.imageId) check('catalog.media');
      if (after.stock) check('inventory.move');
      return;
    }
    return productPermission(scope,profile,after,keys);
  }
  if (key === 'customers') {
    if (!after) { if (scope !== 'customers') deny(); return check('customers.delete'); }
    if (scope === 'reloads') { check('reloads.record'); if (!before || keys.some((field) => field !== 'outstanding')) deny(); }
    else if (!before) { check('customers.edit'); if (after.outstanding) deny(); if (after.creditLimit) check('customers.credit'); }
    else {
      if (keys.includes('active')) check('customers.archive');
      if (keys.includes('creditLimit')) { check('customers.edit'); check('customers.credit'); }
      if (keys.includes('outstanding')) check('customers.pay');
      if (keys.some((field) => !['active','creditLimit','outstanding'].includes(field))) check('customers.edit');
    }
    return;
  }
  if (key === 'repairs') {
    if (!after) return deny();
    if (!before) {
      check('repairs.intake');
      if (after.status !== 'Received') check('repairs.status');
      if (after.charge || after.estimatedCost || after.actualCost) check('repairs.charge');
      if (after.estimatedCost || after.actualCost) check('repairs.cost');
      if (after.amountPaid) check('repairs.pay');
      if (after.parts?.length) deny();
      return;
    }
    if (keys.some((field) => repairStatus.includes(field))) check('repairs.status');
    if (keys.some((field) => repairPaid.includes(field))) check('repairs.pay');
    if (keys.some((field) => repairCharges.includes(field) && !(field === 'actualCost' && keys.includes('parts')))) check('repairs.charge');
    if (keys.some((field) => repairCost.includes(field))) check('repairs.cost');
    if (keys.includes('parts')) { check('repairs.parts'); check('repairs.cost'); }
    if (keys.some((field) => ![...repairStatus,...repairPaid,...repairCharges,'parts'].includes(field))) check('repairs.notes');
    return;
  }
  if (key === 'reloads') {
    if (!after || before) deny();
    check('reloads.record');
    return;
  }
  if (key === 'media') {
    check('catalog.media');
    if (!after || after.purpose !== 'product' || before && before.purpose !== 'product') deny();
    return;
  }
  if (key === 'stockMovements') {
    check(scope === 'repairs' ? 'repairs.parts' : 'inventory.move');
    if (before || !after || (scope === 'repairs') !== (after.type === 'Repair part consumed')) deny();
    return;
  }
  if (key === 'stockUnits') {
    check('inventory.move');
    if (after && (before ? !isDeepStrictEqual(before.costPrice,after.costPrice) : after.costPrice !== 0)) {
      check('inventory.cost.write');
    }
    return;
  }
  if (key === 'payments') {
    check('customers.pay');
    if (before || after?.kind !== 'Credit repayment') deny();
    return;
  }
  if (key === 'categories') return check('catalog.categories');
  deny();
}

export async function scopedUpdate(current, input, profile, verifyMedia) {
  const { scope, changes } = input;
  const sections = workspaceSections(profile,scope);
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) bad();
  const next = { ...current };
  for (const [key, mutations] of Object.entries(changes)) {
    if (!allowedWrites[scope]?.includes(key)) deny();
    if (!Array.isArray(mutations) || mutations.length > 256) bad();
    const rows = new Map(current[key].map((row) => [row.id,row]));
    const seen = new Set();
    for (const change of mutations) {
      if (!change || Object.keys(change).some((field) => !['id','record'].includes(field))) bad();
      const { id, record } = change;
      if (typeof id !== 'string' || !id || id.length > 150 || seen.has(id) ||
          record !== null && (!record || record.id !== id || Array.isArray(record))) bad();
      seen.add(id);
      const original = rows.get(id);
      if (!original && !record) bad();
      if (original && !sections.includes(key)) deny();
      const projected = original && scopedRow(key,original,profile,scope);
      const keys = projected && record ? [...new Set([...Object.keys(projected),...Object.keys(record)])]
        .filter((field) => !isDeepStrictEqual(projected[field],record[field])) : [];
      if (projected && record && !keys.length) continue;
      let after = projected && record ? { ...original } : record;
      if (projected && record) {
        for (const field of keys) {
          if (own(original,field) && !own(projected,field)) deny();
          if (own(projected,field) && !isDeepStrictEqual(original[field],projected[field])) deny();
          if (own(record,field)) Object.defineProperty(after,field,{ value:record[field],enumerable:true,configurable:true,writable:true });
          else delete after[field];
        }
      }
      authorizeChange(scope,key,original,after,keys,profile);
      if (key === 'repairs' && after && (!original || keys.some((field) => ['customerId','customerName','customerPhone'].includes(field)))) {
        const customer = current.customers.find((row) => row.id === after.customerId);
        if (!customer || after.customerName !== customer.name || after.customerPhone !== customer.phone) deny();
      }
      if (key === 'reloads' && !original && !hasAccess(profile,'reloads.cost')) {
        const quote = reloadQuote(current.settings.reloadCommissions?.[after.provider],after.amount);
        if (quote) {
          const providerCost = quote.commissionMethod === 'upfront' ? after.amount - quote.expectedCommission : after.providerCost;
          after = { ...omit(after,reloadMoney), ...quote, providerCost, profit:after.chargedAmount - providerCost };
        }
      }
      if (key === 'products' && after?.imageId && original?.imageId !== after.imageId &&
          ![...next.media,...(changes.media ?? []).flatMap((entry) => entry?.record ? [entry.record] : [])]
            .some((image) => image.id === after.imageId && image.purpose === 'product')) deny();
      if (key === 'media' && after?.storageProvider === 'hybrid') await verifyMedia(after);
      if (after) rows.set(id,after);
      else rows.delete(id);
    }
    next[key] = [...rows.values()];
  }
  return { next, actions: ['employee_workspace_' + scope] };
}
