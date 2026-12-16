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
  products: 'serialized description brand model warranty imageId', stockMovements: 'unitId quantityChange',
  sales: 'customerId items subtotal discount invoiceBrand', payments: 'saleId customerId', repairs: 'imei paidAt',
  reloads: 'customerId employeeId', auditLogs: 'action target at actor', suppliers: 'name phone email address active',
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
const boolFields = new Set(['active', 'serialized']);
const integerFields = new Set(['stock', 'lowStockAt', 'order', 'size', 'quantityChange']);
const enumFields = {
  role: ['admin', 'manager', 'cashier'], storageProvider: ['local', 'hybrid'],
  paymentMethod: ['Cash', 'Card', 'Credit', 'Bank transfer'], method: ['Cash', 'Card'],
  provider: ['Dialog', 'Mobitel', 'Hutch', 'Airtel'], purpose: ['shop-logo', 'background', 'product', 'invoice-logo'],
};
const settingsKeys = new Set(['shopName','phone','secondaryPhone','additionalPhones','email','address','currency','timezone','branding','invoice','legacyInvoice','defaultLanguage','defaultDisplaySize']);
export function validateSnapshot(data, { migration = false, requireLegacyAdmin = true } = {}) {
  inspect(data);
  if (!isObject(data) || data.schemaVersion !== 4 || !Number.isSafeInteger(data.revision) || data.revision < 0 ||
      Object.keys(data).some((key) => !['settings','schemaVersion','revision',...Object.keys(collections)].includes(key))) fail();
  const settings = data.settings;
  if (!isObject(settings) || Object.keys(settings).some((key) => !settingsKeys.has(key)) ||
      !text(settings.shopName) || !settings.shopName.trim() || settings.currency !== 'LKR' || settings.timezone !== 'Asia/Colombo' ||
      !['phone','secondaryPhone','email','address'].every((key) => text(settings[key])) ||
      !Array.isArray(settings.additionalPhones) || !settings.additionalPhones.every(text) ||
      (settings.defaultLanguage !== undefined && !['en','ta','dual'].includes(settings.defaultLanguage)) ||
      (settings.defaultDisplaySize !== undefined && !['normal','large','extra-large'].includes(settings.defaultDisplaySize)) ||
      !isObject(settings.branding) || !Array.isArray(settings.branding.backgrounds) || !isObject(settings.invoice)) fail('settings');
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
        if (!requiredMoney.includes(field) && !boolFields.has(field) && !integerFields.has(field) &&
            !['subtotal','discount','profit','items','invoiceBrand'].includes(field) && !text(value)) fail(key);
      }
      if (key === 'repairs' && (minor(row.amountPaid) > minor(row.charge) ||
          !['Received','Diagnosing','Waiting for parts','In progress','Ready for pickup','Collected'].includes(row.status))) fail(key);
      if (key === 'stockUnits' && !['In stock','Reserved','Sold','In repair'].includes(row.status)) fail(key);
      if (key === 'stockUnits' && row.imei && !/^\d{14,16}$/.test(row.imei)) fail('imei');
      if (key === 'media' && row.storageProvider === 'hybrid' &&
          !cloudinaryDeliveryUrl(row.cloudinaryPublicId, row.secureUrl)) fail('media');
      if (key === 'sales' && row.items !== undefined) {
        if (!Array.isArray(row.items)) fail('sales');
        for (const line of row.items) {
          if (!isObject(line) || Object.keys(line).some((field) => !['productId','productName','sku','unitId','imei','quantity','unitPrice','unitCost','lineTotal'].includes(field)) ||
            !validId(line.productId) || !text(line.productName) || !text(line.sku) || !Number.isSafeInteger(line.quantity) || line.quantity < 1 ||
            minor(line.unitPrice) < 0 || minor(line.lineTotal) < 0 || (line.unitCost !== undefined && minor(line.unitCost) < 0)) fail('sales');
        }
      }
    }
  }
  unique(data.products,'barcode','barcode'); unique(data.products,'sku','sku'); unique(data.stockUnits,'imei','imei');
  unique(data.sales,'invoiceNumber','invoice'); unique(data.users,'username','username');
  if (!validCategoryHierarchy(data.categories)) fail('category_hierarchy');
  const includes = (key, id) => data[key].some((record) => record.id === id);
  if (requireLegacyAdmin && !data.users.some((user) => user.active && user.role === 'admin')) fail('owner');
  if (data.products.some((row) => !includes('categories',row.category)) ||
      data.stockUnits.some((row) => !includes('products',row.productId)) ||
      data.stockMovements.some((row) => !includes('products',row.productId)) ||
      data.sales.some((sale) => sale.items?.some((line) => !includes('products',line.productId))) ||
      data.salaryPayments.some((row) => !includes('employees',row.employeeId))) fail('relationship');
  const mediaIds = [branding.logoId, branding.activeBackground, ...branding.backgrounds, invoice.logoId,
    ...data.products.map((row) => row.imageId), ...data.sales.map((row) => row.invoiceBrand?.logoId)];
  if (mediaIds.some((id) => id != null && (!validId(id) || !includes('media',id)))) fail('media');
  if (migration && mediaIds.some((id) => id && !data.media.some((item) => item.id === id && item.storageProvider === 'hybrid'))) fail('local_media');
  return data;
}

export function validateUpdate(current, next, options) {
  validateSnapshot(next, options);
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
      if (!updated.has(id)) {
        if (!removable.has(key)) fail('delete');
        if (removalBlock(current, key, row)) fail('record_in_use');
        if (key === 'stockUnits') removedUnits.set(id, row);
        continue;
      }
      if (immutable.has(key) && !isDeepStrictEqual(row,updated.get(id))) fail('history');
      if (key === 'stockUnits' && row.status === 'Sold' && !isDeepStrictEqual(row,updated.get(id))) fail('history');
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
  if (next.stockUnits.some((unit) => unit.status === 'Sold' && !current.stockUnits.some((old) => old.id === unit.id && old.status === 'Sold'))) fail('checkout');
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
  if (movements.some((row) => row.type === 'Sold' || !Number.isSafeInteger(row.quantityChange))) fail('stock');
  const removals = movements.filter((row) => row.type === 'Stock removed');
  if (removals.length !== removedUnits.size ||
      new Set(removals.map((row) => row.unitId)).size !== removals.length ||
      removals.some((row) => removedUnits.get(row.unitId)?.productId !== row.productId || row.quantityChange !== -1)) fail('stock');

  for (const product of next.products) {
    const old = current.products.find((row) => row.id === product.id);
    const change = movements.filter((row) => row.productId === product.id).reduce((sum,row) => sum+row.quantityChange,0);
    const tracked = product.serialized ?? product.category === 'Mobile Phones';
    if (product.active && (!old?.active || old.category !== product.category) && !nextCategories.get(product.category)?.active) fail('category_in_use');
    if (old && old.category !== product.category && tracked !== (old.serialized ?? old.category === 'Mobile Phones') &&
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
    if (repair.customerId !== oldRepairs.get(repair.id)?.customerId && (!customerById.has(repair.customerId) ||
        customerById.get(repair.customerId).active === false)) fail('customer_inactive');
  }
  const reloads = added('reloads');
  if (reloads.some(({ amount, providerCost, chargedAmount }) =>
    ![amount, providerCost, chargedAmount].every(Number.isInteger) ||
    amount <= 0 || chargedAmount < amount || providerCost > chargedAmount)) fail('money');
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
