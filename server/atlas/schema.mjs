import { validSticker } from '../../shared/sticker-settings.mjs';
import { duplicateCode } from '../../shared/retail-labels.mjs';
import { validWarrantyRecords } from '../../shared/warranty-workflow.mjs';
import { validWarrantyPolicy, validWarrantyLine } from '../../shared/warranty-policy.mjs';
import { validStoredLeases } from '../../shared/phone-leasing.mjs';
import { reloadNetworks, reloadQuote, settlementMethods } from '../../shared/reload-commission.mjs';
import { colomboRepairDay, validRepairDay } from '../../shared/repair-dates.mjs';
import { priceTypes } from '../../shared/pos-pricing.mjs';
import { removalBlock } from '../../shared/record-removal.mjs';
import { duplicateCategoryName, validCategoryHierarchy } from '../../shared/catalog-categories.mjs';
import { cloudinaryDeliveryUrl } from '../../shared/cloudinary-folders.mjs';
import { isDeepStrictEqual } from 'node:util';
import { AtlasError } from './connection.mjs';

export const collections = {
  users: 'users', categories: 'categories', media: 'media', employees: 'employees', customers: 'customers',
  suppliers: 'suppliers', products: 'products', stockUnits: 'stock_units', stockMovements: 'stock_movements',
  sales: 'sales', payments: 'payments', returns: 'returns', expenses: 'expenses', incomes: 'incomes',
  repairs: 'repairs', reloads: 'reloads', salaryPayments: 'salary_payments', auditLogs: 'audit_logs',
};
const strings = {
  users: 'name username role', categories: 'en ta', media: 'storageProvider storageKey fileName mimeType purpose createdAt updatedAt',
  employees: 'name phone position startDate', customers: 'name phone email', products: 'name category sku barcode',
  stockUnits: 'productId imei serialNumber color condition status receivedAt', stockMovements: 'productId type occurredAt note',
  sales: 'invoiceNumber soldAt customerName paymentMethod', payments: 'method kind receivedAt',
  expenses: 'date category description paymentMethod', incomes: 'date category description paymentMethod',
  repairs: 'ticketNumber customerId customerName customerPhone device issue status receivedAt dueDate notes',
  reloads: 'provider mobileNumber status createdAt reference paymentMethod', salaryPayments: 'employeeId employeeName type date note',
};
const amounts = {
  employees: 'monthlySalary', customers: 'creditLimit outstanding', products: 'unitPrice costPrice', stockUnits: 'costPrice',
  sales: 'total amountPaid', payments: 'amount', expenses: 'amount', incomes: 'amount', repairs: 'estimatedCost actualCost charge amountPaid',
  reloads: 'amount providerCost chargedAmount', salaryPayments: 'amount',
};
const optional = {
  users: 'employeeId', categories: 'parentId', media: 'syncStatus cloudinaryPublicId secureUrl', employees: 'email', customers: 'address active',
  products: 'serialized description brand model warranty warrantyPolicy imageId creditPrice discountPrice minimumPrice pricingVersion', stockUnits: 'imei2 purchaseId purchaseLineId purchasePricing ownership inspectionStatus inspection replacementFor supplierReturnId intakeBrand intakeModel ram storage', stockMovements: 'unitId quantityChange repairId warrantyClaimId purchaseId',
  sales: 'customerId customerPhone origin items subtotal discount invoiceBrand lossApproval lease pricing', payments: 'saleId customerId actor at sequence reference notes components allocations reverses reason reversalKind', repairs: 'imei paidAt batteryReceived memoryCardReceived receivedAccessories collectedOn parts',
  incomes: 'reloadId party reference notes', expenses: 'party reference notes', reloads: 'customerId employeeId commissionMethod commissionRateBps expectedCommission commissionNote', auditLogs: 'action target at actor', suppliers: 'name phone email address active type businessName notes',
  returns: 'saleId date amount note items',
};
const extra = {
  users: 'active', categories: 'order active', media: 'size', employees: 'active', products: 'stock lowStockAt active',
  reloads: 'profit',
};
const fields = (map, key) => map[key]?.split(' ') ?? [];
export const minor = (value) => {
  const cents = Math.round(value * 100);
  if (typeof value !== 'number' || !Number.isSafeInteger(cents) || Math.abs(value * 100 - cents) > 0.00001 || Math.abs(cents) > 100_000_000_000_000) {
    throw new AtlasError(422, 'money');
  }
  return cents;
};
const validId = (value) => typeof value === 'string' && value.length > 0 && value.length <= 150 && !/[\u0000-\u001f]/.test(value);
const text = (value) => typeof value === 'string' && value.length <= 5000;
const fail = (code = 'invalid') => { throw new AtlasError(422, code); };
const isObject = (value) => value && typeof value === 'object' && !Array.isArray(value);
const forbidden = /^(?:\$|__proto__$|constructor$|prototype$)|\./;
function inspect(value, depth = 0) {
  if (depth > 10) fail();
  if (Array.isArray(value)) { for (const item of value) inspect(item, depth + 1); }
  else if (isObject(value)) for (const [key, entry] of Object.entries(value)) {
    if (forbidden.test(key)) fail();
    inspect(entry, depth + 1);
  }
}
const unique = (rows, key, code) => {
  const values = new Set();
  for (const row of rows) {
    const value = row[key]?.trim().toLowerCase();
    if (!value) continue;
    if (values.has(value)) fail(code);
    values.add(value);
  }
};
const boolFields = new Set(['active', 'serialized', 'batteryReceived', 'memoryCardReceived']);
const integerFields = new Set(['stock', 'lowStockAt', 'order', 'size', 'quantityChange','sequence']);
const enumFields = {
  role: ['admin', 'manager', 'cashier'], storageProvider: ['local', 'hybrid'],
  paymentMethod: ['Cash', 'Card', 'Credit', 'Bank transfer', 'Lease'], method: ['Cash', 'Card', 'Bank transfer'],
  provider: ['Dialog', 'Mobitel', 'Hutch', 'Airtel'], purpose: ['shop-logo', 'background', 'product', 'invoice-logo'],
};

const settingsKeys = new Set(['sticker','shopName','phone','secondaryPhone','additionalPhones','email','address','currency','timezone','branding','invoice','legacyInvoice','defaultLanguage','defaultDisplaySize','reloadCommissions']);
export function validateSnapshot(data, { migration = false, requireLegacyAdmin = true, historicalCategories } = {}) {
  inspect(data);
  if (!isObject(data) || data.schemaVersion !== 4 || !Number.isSafeInteger(data.revision) || data.revision < 0 ||
      Object.keys(data).some((key) => !['settings','schemaVersion','revision','warrantyClaims','warrantyVerifications',...Object.keys(collections)].includes(key))) fail();
  const settings = data.settings;
  if (!isObject(settings) || Object.keys(settings).some((key) => !settingsKeys.has(key)) ||
      (settings.sticker !== undefined && !validSticker(settings.sticker)) ||
      !text(settings.shopName) || !settings.shopName.trim() || settings.currency !== 'LKR' || settings.timezone !== 'Asia/Colombo' ||
      !['phone','secondaryPhone','email','address'].every((key) => text(settings[key])) ||
      !Array.isArray(settings.additionalPhones) || !settings.additionalPhones.every(text) ||
      (settings.defaultLanguage !== undefined && !['en','ta','dual'].includes(settings.defaultLanguage)) ||
      (settings.defaultDisplaySize !== undefined && !['normal','large','extra-large'].includes(settings.defaultDisplaySize)) ||
      !isObject(settings.branding) || !Array.isArray(settings.branding.backgrounds) || !isObject(settings.invoice)) fail('settings');
  if (settings.reloadCommissions !== undefined && (!isObject(settings.reloadCommissions) ||
      Object.entries(settings.reloadCommissions).some(([network, config]) => !reloadNetworks.includes(network) ||
        !isObject(config) || Object.keys(config).some((key) => !['rateBps','settlement'].includes(key)) ||
        (config.rateBps !== undefined && (!Number.isInteger(config.rateBps) || config.rateBps < 0 || config.rateBps > 10000)) ||
        (config.settlement !== undefined && !settlementMethods.includes(config.settlement))))) fail('settings');
  const branding = settings.branding;
  const invoice = settings.invoice;
  if (Object.keys(branding).some((key) => !['logoId','backgrounds','activeBackground','enabled','opacity','blur','position','overlay','primary','secondary','accent'].includes(key)) ||
      !['primary','secondary','accent'].every((key) => /^#[a-f\d]{6}$/i.test(branding[key])) ||
      !['center','top','bottom'].includes(branding.position) || typeof branding.enabled !== 'boolean' ||
      !['opacity','blur','overlay'].every((key) => typeof branding[key] === 'number' && branding[key] >= 0 && branding[key] <= (key === 'blur' ? 20 : 1)) ||
      Object.keys(invoice).some((key) => !['useShopLogo','logoId','footer','thanks','showPhone','showEmail','showAddress'].includes(key)) ||
      !['useShopLogo','showPhone','showEmail','showAddress'].every((key) => typeof invoice[key] === 'boolean') ||
      !['footer','thanks'].every((key) => text(invoice[key]))) fail('settings');
  for (const key of Object.keys(collections)) {
    const rows = data[key];
    if (!Array.isArray(rows)) fail(key);
    const requiredText = fields(strings,key);
    const requiredMoney = fields(amounts,key);
    const requiredExtra = fields(extra,key);
    const allowed = new Set(['id',...requiredText,...requiredMoney,...requiredExtra,...fields(optional,key)]);
    const ids = new Set();
    for (const row of rows) {
      if (!isObject(row) || !validId(row.id) || ids.has(row.id) ||
          Object.keys(row).some((field) => !allowed.has(field)) || !requiredText.every((field) => text(row[field])) ||
          !requiredMoney.every((field) => minor(row[field]) >= 0) || !requiredExtra.every((field) => Object.hasOwn(row,field))) fail(key);
      ids.add(row.id);
      for (const [field, value] of Object.entries(row)) {
        if (enumFields[field] && !enumFields[field].includes(value)) fail(key);
        if (boolFields.has(field) && typeof value !== 'boolean') fail(key);
        if (integerFields.has(field) && (!Number.isSafeInteger(value) || (field !== 'quantityChange' && value < 0))) fail(key);
        if (['subtotal','discount','profit'].includes(field)) minor(value);
        if (['creditPrice','discountPrice','minimumPrice'].includes(field) && minor(value) < 0) fail('price');
        if (!requiredMoney.includes(field) && !boolFields.has(field) && !integerFields.has(field) &&
            !['subtotal','discount','profit','items','invoiceBrand','creditPrice','discountPrice','minimumPrice','pricingVersion','pricing','lossApproval','commissionRateBps','expectedCommission','parts','party','lease','components','allocations','warrantyPolicy','purchasePricing','inspection'].includes(field) && !text(value)) fail(key);
      }
      if ((key === 'incomes' || key === 'expenses') && row.party !== undefined &&
          (!isObject(row.party) || Object.keys(row.party).some((field) => !['type','id','name'].includes(field)) ||
            !['customer','employee','supplier'].includes(row.party.type) || !validId(row.party.id) ||
            !text(row.party.name) || !row.party.name.trim())) fail('relationship');
      if (key === 'reloads' && ['expectedCommission','commissionRateBps','commissionMethod','commissionNote'].some((field) => Object.hasOwn(row,field))) {
        const quote = reloadQuote({ rateBps: row.commissionRateBps, settlement: row.commissionMethod }, row.amount);
        if (!quote || quote.expectedCommission !== row.expectedCommission ||
            (row.commissionMethod === 'upfront' && row.providerCost !== row.amount - row.expectedCommission) ||
            (row.commissionNote !== undefined && (row.commissionMethod !== 'manual' || row.commissionNote.length > 240))) fail('reloads');
      }
      if (key === 'repairs' && (minor(row.amountPaid) > minor(row.charge) ||
          !['Received','Diagnosing','Waiting for parts','In progress','Ready for pickup','Collected'].includes(row.status))) fail(key);
      if (key === 'repairs' && row.parts !== undefined &&
          (!Array.isArray(row.parts) || row.parts.some((part) => !isObject(part) ||
            Object.keys(part).some((field) => !['id','productId','productName','quantity','unitCost','consumedAt','saleId'].includes(field)) ||
            !validId(part.id) || !validId(part.productId) || !text(part.productName) ||
            !Number.isSafeInteger(part.quantity) || part.quantity < 1 || minor(part.unitCost) < 0 ||
            !text(part.consumedAt) || !Number.isFinite(Date.parse(part.consumedAt)) ||
            (part.saleId !== undefined && !validId(part.saleId))))) fail('repair_parts');
      if (key === 'repairs' && row.collectedOn !== undefined &&
          (!validRepairDay(row.collectedOn) || row.collectedOn < row.receivedAt)) fail('repairs');
      if (key === 'stockMovements' && row.repairId !== undefined && row.type !== 'Repair part consumed') fail('repair_parts');
      if(key==='stockMovements' && (['Warranty part consumed','Warranty replacement'].includes(row.type)
        ? !validId(row.warrantyClaimId)||!Number.isSafeInteger(row.quantityChange)||row.quantityChange>=0 : row.warrantyClaimId!==undefined))fail('stock');
      if (key === 'stockUnits' && !['In stock','Reserved','Sold','In repair','Warranty issued','Pending ownership','Pending inspection','Inspection failed','Supplier return pending','Returned to supplier'].includes(row.status)) fail(key);
      if (key === 'stockUnits' && [row.imei,row.imei2].some((value)=>value && !/^\d{14,16}$/.test(value))) fail('imei');
      if (key === 'stockUnits' && row.purchasePricing) {
        const price=row.purchasePricing;
        if (!isObject(price)||Object.keys(price).some((field)=>!['unitPrice','creditPrice','discountPrice','minimumPrice','warrantyPolicy'].includes(field))||
           minor(price.unitPrice)<=0||!validWarrantyPolicy(price.warrantyPolicy)||
           [price.unitPrice,price.creditPrice,price.discountPrice].some((value)=>value!==undefined&&minor(value)<minor(price.minimumPrice??0))) fail('price');
      }
      if (key === 'media' && row.storageProvider === 'hybrid' &&
          !cloudinaryDeliveryUrl(row.cloudinaryPublicId, row.secureUrl)) fail('media');
      if (key === 'products') {
        if (row.pricingVersion !== undefined && (!Number.isSafeInteger(row.pricingVersion) || row.pricingVersion < 0)) fail('price');
        if (row.minimumPrice !== undefined && [row.unitPrice,row.creditPrice,row.discountPrice]
            .some((price) => price !== undefined && minor(price) < minor(row.minimumPrice))) fail('minimum_config');
      }
      if (key === 'sales' && row.pricing !== undefined) {
        const price = row.pricing;
        if (!isObject(price) || Object.keys(price).some((field) => !['actor','invoiceDiscount','billPercentBps','grossProfit'].includes(field)) ||
          !validId(price.actor) || minor(price.invoiceDiscount)<0 || price.grossProfit !== undefined && !Number.isSafeInteger(minor(price.grossProfit)) ||
          price.billPercentBps !== undefined && (!Number.isInteger(price.billPercentBps) || price.billPercentBps < 0 || price.billPercentBps > 10000)) fail('sales');
      }
      if (key === 'products' && row.warrantyPolicy!==undefined && !validWarrantyPolicy(row.warrantyPolicy)) fail('warranty_policy');
      if (key === 'sales' && row.origin!==undefined && row.origin!=='gunam-pos') fail('sales');
      if (key === 'reloads' && !['Cash','Card','Credit'].includes(row.paymentMethod)) fail('reloads');
      if ((key === 'incomes' || key === 'expenses') && !['Cash','Card','Bank transfer'].includes(row.paymentMethod)) fail(key);
      if (key === 'payments' && !row.kind.startsWith('Lease ') && (!['Sale payment','Credit repayment'].includes(row.kind) ||
          row.method==='Bank transfer' || ['components','allocations','reverses','sequence'].some((key)=>Object.hasOwn(row,key)))) fail('payment');
      if (key === 'sales' && !['Cash','Card','Credit','Lease'].includes(row.paymentMethod)) fail('sales');
      if (key === 'sales' && row.lossApproval !== undefined) {
        const approval = row.lossApproval;
        if (!isObject(approval) || !validId(approval.actor) || !text(approval.reason) ||
            !approval.reason.trim() || approval.reason.length > 240 || approval.at !== row.soldAt ||
            !Array.isArray(approval.lines) || !approval.lines.length ||
            approval.lines.some((line) => !isObject(line) || !validId(line.productId) ||
              (line.unitId !== undefined && !validId(line.unitId)) ||
              !Number.isSafeInteger(line.quantity) || line.quantity < 1 || minor(line.netAmount) < 0 ||
              minor(line.totalCost) - minor(line.netAmount) !== minor(line.lossAmount) || minor(line.lossAmount) <= 0)) fail('sales');
      }
      if (key === 'sales' && row.items !== undefined) {
        if (!Array.isArray(row.items)) fail('sales');
        for (const line of row.items) {
          if (!isObject(line) || Object.keys(line).some((field) => !['productId','productName','sku','unitId','imei','quantity','priceType','unitPrice','unitCost','lineTotal','warranty','categoryId','categoryName','subcategoryName','serialNumber','pricing'].includes(field)) ||
            !validWarrantyLine(line,row.soldAt) || !validId(line.productId) || !text(line.productName) || !text(line.sku) || !Number.isSafeInteger(line.quantity) || line.quantity < 1 ||
            (line.priceType !== undefined && !priceTypes.includes(line.priceType)) ||
            minor(line.unitPrice) < 0 || minor(line.lineTotal) < 0 || (line.unitCost !== undefined && minor(line.unitCost) < 0)) fail('sales');
          if (line.pricing !== undefined) {
            const price = line.pricing;
            const money = ['referenceUnitPrice','configuredUnitPrice','manualDiscount','productDiscount','invoiceDiscount','netAmount'];
            if (!isObject(price) || Object.keys(price).some((field) => ![...money,'minimumPrice','pricingVersion','linePercentBps'].includes(field)) ||
                money.some((field) => minor(price[field]) < 0) || !Number.isSafeInteger(price.pricingVersion) || price.pricingVersion < 0 ||
                (price.minimumPrice !== undefined && (minor(price.minimumPrice)<0 || minor(price.netAmount)<minor(price.minimumPrice)*line.quantity)) ||
                (price.linePercentBps !== undefined && (!Number.isInteger(price.linePercentBps) || price.linePercentBps < 0 || price.linePercentBps > 10000))) fail('sales');
          }
        }
      }
    }
  }
  const identifiers=new Set();
  for (const unit of data.stockUnits) for (const value of [unit.imei,unit.imei2].filter(Boolean)) {
    if (identifiers.has(value)) fail('imei');
    identifiers.add(value);
  }
  unique(data.products,'barcode','barcode'); unique(data.products,'sku','sku'); unique(data.stockUnits,'imei','imei');
  if (duplicateCode(data.products,data.stockUnits)) fail('barcode');
  unique(data.sales,'invoiceNumber','invoice'); unique(data.users,'username','username');
  if (!validCategoryHierarchy(data.categories)) fail('category_hierarchy');
  const includes = (key, id) => data[key].some((record) => record.id === id);
  if (requireLegacyAdmin && !data.users.some((user) => user.active && user.role === 'admin')) fail('owner');
  if (data.products.some((row) => !includes('categories',row.category) &&
      (!historicalCategories?.has(row.id) || historicalCategories.get(row.id) !== row.category)) ||
      data.stockUnits.some((row) => !includes('products',row.productId)) ||
      data.stockMovements.some((row) => !includes('products',row.productId)) ||
      data.sales.some((sale) => sale.items?.some((line) => !includes('products',line.productId))) ||
      data.salaryPayments.some((row) => !includes('employees',row.employeeId))) fail('relationship');
  if (!validStoredLeases(data.sales,data.payments)) fail('lease_terms');
  validateRepairParts(data);
  validateCommissionReceipts(data);
  if(!validWarrantyRecords(data.warrantyClaims??[],data.warrantyVerifications??[],data.sales))fail('warranty_invalid');
  const mediaIds = [branding.logoId, branding.activeBackground, ...branding.backgrounds, invoice.logoId,
    ...data.products.map((row) => row.imageId), ...data.sales.map((row) => row.invoiceBrand?.logoId)];
  if (mediaIds.some((id) => id != null && (!validId(id) || !includes('media',id)))) fail('media');
  if (migration && mediaIds.some((id) => id && !data.media.some((item) => item.id === id && item.storageProvider === 'hybrid'))) fail('local_media');
  return data;
}

function validateCommissionReceipts(data) {
  const reloadsById = new Map(data.reloads.map((row) => [row.id, row]));
  const receivedCommission = new Map();
  for (const receipt of data.incomes) {
    if (!receipt.reloadId) continue;
    const reload = reloadsById.get(receipt.reloadId);
    const amount = (receivedCommission.get(receipt.reloadId) ?? 0) + receipt.amount;
    if (reload?.commissionMethod !== 'deferred' || reload.status !== 'Completed' ||
        receipt.category !== 'Reload commission' || !['Cash','Bank transfer'].includes(receipt.paymentMethod) || !Number.isSafeInteger(receipt.amount) || receipt.amount <= 0 ||
        amount > reload.expectedCommission) fail('reloads');
    receivedCommission.set(receipt.reloadId, amount);
  }
}

function validateRepairParts(data) {
  const products = new Set(data.products.map(({ id }) => id));
  const sales = new Map(data.sales.map((sale) => [sale.id, sale]));
  const movements = new Map(data.stockMovements.filter((move) => move.type === 'Repair part consumed').map((move) => [move.id, move]));
  const seen = new Set();
  const billed = new Map();
  for (const repair of data.repairs) {
    let cost = 0;
    const sourceByProduct = new Map();
    for (const part of repair.parts ?? []) {
      if (seen.has(part.id) || !products.has(part.productId)) fail('repair_parts');
      seen.add(part.id);
      const source = part.saleId ? 'pos' : 'stock';
      const priorSource = sourceByProduct.get(part.productId);
      if (priorSource && priorSource !== source) fail('repair_parts');
      sourceByProduct.set(part.productId, source);
      if (part.saleId) {
        const sale = sales.get(part.saleId);
        const line = sale?.items?.find((item) => item.productId === part.productId && !item.unitId);
        const key = JSON.stringify([part.saleId, part.productId]);
        const quantity = (billed.get(key) ?? 0) + part.quantity;
        if (!sale || sale.customerId !== repair.customerId || !line || line.productName !== part.productName ||
            quantity > line.quantity || part.unitCost !== 0) fail('repair_parts');
        billed.set(key, quantity);
      } else {
        const move = movements.get(part.id);
        if (!move || move.repairId !== repair.id || move.productId !== part.productId ||
            move.unitId || move.quantityChange !== -part.quantity || move.occurredAt !== part.consumedAt) fail('repair_parts');
        movements.delete(part.id);
        cost += minor(part.unitCost) * part.quantity;
      }
    }
    if (!Number.isSafeInteger(cost) || minor(repair.actualCost) < cost) fail('repair_parts');
  }
  if (movements.size) fail('repair_parts');
}

export function validateUpdate(current, next, options) {
  if(Object.hasOwn(next,'warrantyClaims')||Object.hasOwn(next,'warrantyVerifications'))fail('warranty_invalid');
  const previousCategories = new Set(current.categories.map(({id})=>id));
  const historicalCategories = new Map(current.products.filter(({category})=>!previousCategories.has(category)).map(({id,category})=>[id,category]));
  validateSnapshot(next,{...options,historicalCategories});
  const oldCategories = new Map(current.categories.map((item) => [item.id, item]));
  const nextCategories = new Map(next.categories.map((item) => [item.id, item]));
  const assignedCategories = new Set();
  for (const product of next.products) {
    assignedCategories.add(product.category);
    const parentId = nextCategories.get(product.category)?.parentId;
    if (parentId) assignedCategories.add(parentId);
  }
  for (const item of next.categories) {
    const old = oldCategories.get(item.id);
    if (old && (old.parentId === undefined) !== (item.parentId === undefined)) fail('category_hierarchy');
    if (item.parentId !== undefined && item.parentId !== old?.parentId && !nextCategories.get(item.parentId)?.active) fail('category_hierarchy');
    if (!old || old.en !== item.en || old.ta !== item.ta || old.parentId !== item.parentId) {
      if (!item.en.trim() || !item.ta.trim()) fail('category_hierarchy');
      if (duplicateCategoryName(next.categories, item)) fail('category_duplicate');
    }
    if (old?.active && !item.active && assignedCategories.has(item.id)) fail('category_in_use');
  }
  const removable = new Set(['products', 'categories', 'customers', 'stockUnits']);
  const removedUnits = new Map();
  const immutable = new Set(['sales','payments','stockMovements','incomes','expenses','reloads','salaryPayments','auditLogs','returns']);
  for (const key of Object.keys(collections)) {
    const old = new Map(current[key].map((row) => [row.id,row]));
    const updated = new Map(next[key].map((row) => [row.id,row]));
    for (const [id, row] of old) {
      if (key==='stockUnits'&&row.purchaseId) {
        const saved=updated.get(id);
        if (!saved||!isDeepStrictEqual(row,saved)) fail('purchase_stock');
      }
      if (!updated.has(id)) {
        if (!removable.has(key)) fail('delete');
        if (removalBlock(current, key, row)) fail('record_in_use');
        if (key === 'stockUnits') removedUnits.set(id, row);
        continue;
      }
      if (immutable.has(key) && !isDeepStrictEqual(row,updated.get(id))) fail('history');
      if (key === 'stockUnits' && ['Sold','Warranty issued'].includes(row.status) && !isDeepStrictEqual(row,updated.get(id))) fail('history');
      if (key === 'repairs' && row.amountPaid > 0) {
        const updatedRepair = updated.get(id);
        if (minor(updatedRepair.amountPaid) < minor(row.amountPaid) || minor(updatedRepair.charge) < minor(row.amountPaid) ||
            updatedRepair.customerId !== row.customerId || updatedRepair.customerName !== row.customerName ||
            updatedRepair.customerPhone !== row.customerPhone || updatedRepair.ticketNumber !== row.ticketNumber ||
            updatedRepair.receivedAt !== row.receivedAt) fail('history');
      }
    }
    if (key === 'sales' || key === 'returns') { if (old.size !== updated.size) fail('checkout'); }
  }
  const added = (key) => {
    const old = new Set(current[key].map((row) => row.id));
    return next[key].filter((row) => !old.has(row.id));
  };
  for (const key of ['incomes','expenses']) {
    for (const row of added(key)) {
      if (!row.party) continue;
      const collection = { customer: 'customers', employee: 'employees', supplier: 'suppliers' }[row.party.type];
      const person = next[collection].find(({ id }) => id === row.party.id);
      if (!person || person.active === false || person.name !== row.party.name) fail('relationship');
    }
  }
  if (next.stockUnits.some((unit)=>unit.purchaseId&&!current.stockUnits.some(({id})=>id===unit.id))) fail('purchase_stock');
  if (next.stockUnits.some((unit) => ['Sold','Warranty issued'].includes(unit.status) && !current.stockUnits.some((old) => old.id === unit.id && old.status === unit.status))) fail('checkout');
  const oldUnits = new Map(current.stockUnits.map((unit) => [unit.id, unit]));
  const serialCounts = new Map();
  for (const unit of next.stockUnits) {
    const serial = unit.serialNumber.trim().toLowerCase();
    if (serial) serialCounts.set(serial, (serialCounts.get(serial) ?? 0) + 1);
  }
  for (const unit of next.stockUnits) {
    if (oldUnits.get(unit.id)?.serialNumber !== unit.serialNumber &&
        serialCounts.get(unit.serialNumber.trim().toLowerCase()) > 1) fail('serial');
  }
  const movements = added('stockMovements');
  if (movements.some((row) => ['Sold','Warranty part consumed','Warranty replacement','Supplier return'].includes(row.type) || row.purchaseId!==undefined || !Number.isSafeInteger(row.quantityChange))) fail('stock');
  const removals = movements.filter((row) => row.type === 'Stock removed');
  if (removals.length !== removedUnits.size ||
      new Set(removals.map((row) => row.unitId)).size !== removals.length ||
      removals.some((row) => removedUnits.get(row.unitId)?.productId !== row.productId || row.quantityChange !== -1)) fail('stock');

  for (const product of next.products) {
    const old = current.products.find((row) => row.id === product.id);
    const change = movements.filter((row) => row.productId === product.id).reduce((sum,row) => sum+row.quantityChange,0);
    const tracked = product.serialized ?? product.category === 'Mobile Phones';
    if (product.active && (!old?.active || old.category !== product.category) && !nextCategories.get(product.category)?.active) fail('category_in_use');
    if (old && tracked !== (old.serialized ?? old.category === 'Mobile Phones') &&
        (old.stock > 0 || current.stockUnits.some((unit) => unit.productId === product.id) ||
          current.stockMovements.some((move) => move.productId === product.id) ||
          current.sales.some((sale) => sale.items?.some((line) => line.productId === product.id)))) fail('stock');
    if (product.stock !== (old?.stock ?? 0) + change ||
        (tracked && product.stock !== next.stockUnits.filter((unit) => unit.productId === product.id && unit.status === 'In stock').length)) fail('stock');
  }
  const repayments = added('payments');
  if (repayments.some((row) => row.kind !== 'Credit repayment' || row.saleId || minor(row.amount) <= 0 ||
    !next.customers.some((customer) => customer.id === row.customerId))) fail('credit');
  const customerById = new Map(next.customers.map((row) => [row.id, row]));
  const oldRepairs = new Map(current.repairs.map((row) => [row.id, row]));
  for (const repair of next.repairs) {
    const previous = oldRepairs.get(repair.id);
    const day = colomboRepairDay();
    if ((!previous || previous.receivedAt !== repair.receivedAt || previous.dueDate !== repair.dueDate) &&
        (!validRepairDay(repair.receivedAt) || repair.receivedAt > day ||
          !validRepairDay(repair.dueDate) || repair.dueDate < repair.receivedAt)) fail('repairs');
    if (previous?.collectedOn && repair.collectedOn !== previous.collectedOn) fail('history');
    if (!previous?.collectedOn && repair.collectedOn !== undefined &&
        (repair.status !== 'Collected' || previous?.status === 'Collected' || repair.collectedOn !== day)) fail('repairs');
    if (repair.status === 'Collected' && previous?.status !== 'Collected' && !repair.collectedOn) fail('repairs');
    if (repair.customerId !== oldRepairs.get(repair.id)?.customerId && (!customerById.has(repair.customerId) ||
        customerById.get(repair.customerId).active === false)) fail('customer_inactive');
  }
  const consumedByProduct = new Map();
  const repairProducts = new Map(current.products.map((product) => [product.id, product]));
  for (const repair of next.repairs) {
    const previous = oldRepairs.get(repair.id);
    const original = previous?.parts ?? [];
    const parts = repair.parts ?? [];
    if (!isDeepStrictEqual(parts.slice(0, original.length), original)) fail('history');
    const consumed = parts.slice(original.length);
    if (!consumed.length) continue;
    if (!previous || previous.status === 'Collected' || repair.status === 'Collected') fail('repair_parts');
    let extraCost = 0;
    for (const part of consumed) {
      if (part.saleId) continue;
      const product = repairProducts.get(part.productId);
      if (!product?.active || (product.serialized ?? product.category === 'Mobile Phones') ||
          product.name !== part.productName || minor(product.costPrice) !== minor(part.unitCost)) fail('repair_parts');
      const quantity = (consumedByProduct.get(product.id) ?? 0) + part.quantity;
      if (quantity > product.stock) fail('stock');
      consumedByProduct.set(product.id, quantity);
      extraCost += minor(part.unitCost) * part.quantity;
    }
    if (!Number.isSafeInteger(extraCost) || minor(repair.actualCost) !== minor(previous.actualCost) + extraCost) fail('repair_parts');
  }
  const reloads = added('reloads');
  if (reloads.some(({ amount, providerCost, chargedAmount }) =>
    ![amount, providerCost, chargedAmount].every(Number.isInteger) ||
    amount <= 0 || chargedAmount < amount || providerCost > chargedAmount)) fail('money');
  for (const row of reloads) {
    const expected = reloadQuote(next.settings.reloadCommissions?.[row.provider], row.amount);
    if (row.commissionMethod !== expected?.commissionMethod || row.commissionRateBps !== expected?.commissionRateBps ||
        row.expectedCommission !== expected?.expectedCommission) fail('reloads');
  }
  if (reloads.some((row) => minor(row.profit) !== minor(row.chargedAmount)-minor(row.providerCost) ||
      (row.paymentMethod === 'Credit' && (row.status !== 'Completed' || (!customerById.has(row.customerId) || customerById.get(row.customerId).active === false))))) fail('credit');
  for (const customer of next.customers) {
    const previous = current.customers.find((row) => row.id === customer.id);
    if (customer.active === false && minor(customer.outstanding) !== 0) fail('record_in_use');
    const received = repayments.filter((row) => row.customerId === customer.id).reduce((sum,row) => sum+minor(row.amount),0);
    const charged = reloads.filter((row) => row.customerId === customer.id && row.paymentMethod === 'Credit').reduce((sum,row) => sum+minor(row.chargedAmount),0);
    if (minor(customer.outstanding) !== minor(previous?.outstanding ?? 0)-received+charged ||
        (charged > 0 && minor(customer.outstanding) > minor(customer.creditLimit))) fail('credit');
  }
}
