import { validSticker } from '../../shared/sticker-settings.mjs';
import { validWarrantyLine,validWarrantyPolicy } from '../../shared/warranty-policy.mjs';
import { validWarrantyRecords } from '../../shared/warranty-workflow.mjs';
import { validStoredLeases } from '../../shared/phone-leasing.mjs';
import { partyTypes } from '../../shared/finance-ledger.mjs';
import { validCategoryHierarchy } from '../../shared/catalog-categories.mjs';
import { defaultBranding, defaultInvoice, defaultProfile, legacyInvoiceBrand, tracksUnits } from './shopSettings';
import { packMedia } from './mediaRepository';
import seed from '../data/db.json';
import type { Database, FinanceMetadata } from '../types/database';

const STORAGE_KEY = 'mobile-store-pos-db-v1';
const seedDatabase = seed as Database;
const collections = ['users', 'employees', 'customers', 'suppliers', 'products', 'stockUnits', 'stockMovements', 'sales', 'payments', 'returns', 'expenses', 'incomes', 'repairs', 'reloads', 'salaryPayments', 'auditLogs'] as const;
const legacyOptional = new Set(['stockUnits', 'stockMovements', 'payments', 'returns', 'expenses', 'incomes', 'reloads', 'salaryPayments', 'auditLogs']);
const credentialFields = new Set([
  'authorization', 'credentials', 'password', 'passwordhash', 'passphrase', 'apikey', 'apisecret', 'clientsecret',
  'privatekey', 'accesstoken', 'refreshtoken', 'idtoken', 'authtoken', 'firebasetoken', 'devtoken', 'mongodburi', 'cloudinaryurl',
]);

function validCustomization(db: Partial<Database>) {
  const settings = db.settings;
  const branding = settings?.branding;
  const invoice = settings?.invoice;
  const imageId = (id: unknown) => id === null || typeof id === 'string';
  return Array.isArray(db.categories) && db.categories.every((item) =>
    item && typeof item.id === 'string' && typeof item.en === 'string' && typeof item.ta === 'string' &&
    Number.isSafeInteger(item.order) && typeof item.active === 'boolean' &&
    (item.parentId === undefined || (typeof item.parentId === 'string' && item.parentId.length > 0))) &&
    validCategoryHierarchy(db.categories) &&
    Array.isArray(db.media) && db.media.every((item) =>
      item && typeof item.id === 'string' && typeof item.fileName === 'string' && ['local', 'hybrid'].includes(item.storageProvider) &&
      (item.syncStatus === undefined || ['local-only', 'pending', 'synced', 'failed'].includes(item.syncStatus)) &&
      (item.storageProvider !== 'hybrid' || (typeof item.cloudinaryPublicId === 'string' && typeof item.secureUrl === 'string'))) &&
    !!settings && (settings.sticker===undefined || validSticker(settings.sticker)) && [settings.phone, settings.secondaryPhone, settings.email, settings.address].every((value) => typeof value === 'string') &&
    Array.isArray(settings.additionalPhones) && settings.additionalPhones.every((phone) => typeof phone === 'string') &&
    !!branding && imageId(branding.logoId) && imageId(branding.activeBackground) &&
    Array.isArray(branding.backgrounds) && branding.backgrounds.every((id) => typeof id === 'string') &&
    ['center', 'top', 'bottom'].includes(branding.position) &&
    [branding.opacity, branding.blur, branding.overlay].every(Number.isFinite) &&
    [branding.primary, branding.secondary, branding.accent].every((color) => /^#[0-9a-f]{6}$/i.test(color)) &&
    typeof branding.enabled === 'boolean' &&
    !!invoice && imageId(invoice.logoId) &&
    [invoice.showAddress, invoice.showEmail, invoice.showPhone, invoice.useShopLogo].every((value) => typeof value === 'boolean') &&
    [invoice.footer, invoice.thanks].every((value) => typeof value === 'string');
}

function validOptionalPrice(price: unknown) {
  return price === undefined || (typeof price === 'number' && price >= 0 &&
    Number.isSafeInteger(Math.round(price * 100)) && Math.abs(price * 100 - Math.round(price * 100)) <= 0.00001);
}

function validProductCategories(categories: Database['categories'], products: Database['products']) {
  const categoryIds = new Set(categories.map((item) => item.id));
  return products.every((product) => product && categoryIds.has(product.category) &&
    validOptionalPrice(product.creditPrice) && validOptionalPrice(product.discountPrice) && validOptionalPrice(product.minimumPrice) &&
    (product.minimumPrice === undefined || [product.unitPrice,product.creditPrice,product.discountPrice].every((price) => price === undefined || price >= product.minimumPrice!)) &&
    (product.warrantyPolicy===undefined||validWarrantyPolicy(product.warrantyPolicy)));
}

function validFinanceMetadata(entry: FinanceMetadata | null) {
  if (!entry) return false;
  const person = entry.party;
  return (entry.reference === undefined || typeof entry.reference === 'string') &&
    (entry.notes === undefined || typeof entry.notes === 'string') &&
    (person === undefined || (person !== null && partyTypes.includes(person.type) &&
      typeof person.id === 'string' && person.id.length > 0 && typeof person.name === 'string' && !!person.name.trim()));
}

export function validateDatabase(value: unknown): value is Database {
  if (!value || typeof value !== 'object') return false;
  const db = value as Partial<Database>;
  return (db.schemaVersion === 1 || db.schemaVersion === 2 || db.schemaVersion === 3 || db.schemaVersion === 4) &&
    Number.isSafeInteger(db.revision) && typeof db.settings?.shopName === 'string' &&
    (db.schemaVersion !== 4 || validCustomization(db)) &&
    collections.every((key) => Array.isArray(db[key]) || (Number(db.schemaVersion) < 3 && db[key] === undefined && legacyOptional.has(key))) &&
    (db.schemaVersion !== 4 || (validWarrantyRecords(db.warrantyClaims??[],db.warrantyVerifications??[],db.sales!) && validStoredLeases(db.sales!,db.payments!) &&
      db.sales!.every((sale)=>sale&&(sale.items===undefined||(Array.isArray(sale.items)&&sale.items.every((line)=>line&&validWarrantyLine(line,sale.soldAt))))) && db.incomes!.every(validFinanceMetadata) && db.expenses!.every(validFinanceMetadata) &&
      validProductCategories(db.categories!, db.products!) &&
      db.repairs!.every((repair) => repair && (repair.parts === undefined || (Array.isArray(repair.parts) &&
        repair.parts.every((part) => part && typeof part.productId === 'string' && typeof part.productName === 'string' &&
          Number.isSafeInteger(part.quantity) && part.quantity > 0 && typeof part.unitCost === 'number' &&
          validOptionalPrice(part.unitCost) && typeof part.consumedAt === 'string' && Number.isFinite(Date.parse(part.consumedAt)))))) &&
      db.customers!.every((customer) => customer && (customer.active === undefined || customer.active === true ||
        (customer.active === false && customer.outstanding === 0)))));
}

function migrateDatabase(database: Database): Database {
  if (database.schemaVersion >= 4) return database;
  let next: Database = {
    stockUnits: [], stockMovements: [], payments: [], returns: [], expenses: [], incomes: [], reloads: [], salaryPayments: [], auditLogs: [],
    ...(database as Partial<Database>),
  } as Database;
  if (database.schemaVersion < 2) {
    const stockUnits = [...next.stockUnits];
    for (const product of database.products.filter((item) => item.category === 'Mobile Phones')) {
      const tracked = stockUnits.filter((unit) => unit.productId === product.id && unit.status === 'In stock').length;
      for (let index = tracked; index < product.stock; index += 1) {
        stockUnits.push({ id: `legacy-${product.id}-${index + 1}`, productId: product.id, imei: '', serialNumber: '', color: 'Not recorded', condition: 'New', status: 'In stock', costPrice: product.costPrice, receivedAt: '' });
      }
    }
    next = { ...next, schemaVersion: 2, stockUnits, repairs: database.repairs.map((repair) => ({ ...repair, actualCost: repair.actualCost ?? 0, amountPaid: repair.amountPaid ?? 0 })) };
  }
  const categories = structuredClone(seedDatabase.categories);
  for (const product of next.products) {
    if (!categories.some((category) => category.id === product.category)) {
      categories.push({ id: product.category, en: product.category, ta: '', order: categories.length, active: true });
    }
  }
  return {
    ...next, schemaVersion: 4, categories, media: [],
    settings: { ...defaultProfile, ...next.settings, legacyInvoice: { ...legacyInvoiceBrand, address: next.settings.address, phones: [next.settings.phone].filter(Boolean) }, branding: { ...defaultBranding, ...next.settings.branding }, invoice: { ...defaultInvoice, ...next.settings.invoice } },
    products: next.products.map((product) => ({ ...product, serialized: tracksUnits(product) })),
  };
}

export function prepareImportedDatabase(value: unknown): Database | null {
  if (!validateDatabase(value)) return null;
  const { mediaBackup: _mediaBackup, ...database } = value as Database & { mediaBackup?: unknown };
  return migrateDatabase(database);
}

export function loadDatabase(): Database {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (validateDatabase(parsed)) {
        const migrated = migrateDatabase(parsed);
        if (migrated !== parsed) {
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated)); } catch { /* Preserve the migrated records in memory. */ }
        }
        return migrated;
      }
    }
  } catch { /* Use the bundled seed when storage is unavailable or invalid. */ }
  return structuredClone(seedDatabase);
}

export class DatabaseConflictError extends Error {
  constructor() { super('The saved database changed in another tab. Reload before saving.'); }
}

export function saveDatabase(database: Database, expectedRevision = database.revision): Database {
  const current: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  if (validateDatabase(current) && current.revision !== expectedRevision) {
    throw new DatabaseConflictError();
  }
  const next = { ...database, revision: expectedRevision + 1 };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export async function exportDatabase(database: Database, cloudName?: string, archive?: object): Promise<void> {
  const { schemaVersion, revision, settings, categories, media, mediaBackup } = await packMedia(database, cloudName);
  if (archive) {
    downloadBackup({archive,mediaBackup},'gunam-recovery');
    return;
  }
  const records = Object.fromEntries(collections.map((key) => [key, database[key]]));
  const users = database.users.map(({ id, name, username, employeeId, role, active }) => ({ id, name, username, employeeId, role, active }));
  const backup = { schemaVersion, revision, settings, categories, ...records, users, media, mediaBackup,
    ...(database.warrantyClaims&&{warrantyClaims:database.warrantyClaims}),
    ...(database.warrantyVerifications&&{warrantyVerifications:database.warrantyVerifications}) };
  downloadBackup(backup,'mobile-store-pos-backup');
}

function downloadBackup(backup:object,prefix:string) {
  const blob = new Blob([JSON.stringify(backup, (key, value: unknown) =>
    credentialFields.has(key.replace(/[_-]/g, '').toLowerCase()) ? undefined : value, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${prefix}-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
