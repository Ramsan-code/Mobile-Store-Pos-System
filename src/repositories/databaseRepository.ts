import seed from '../data/db.json';
import type { Database } from '../types/database';

const STORAGE_KEY = 'mobile-store-pos-db-v1';
const seedDatabase = seed as Database;

export function validateDatabase(value: unknown): value is Database {
  if (!value || typeof value !== 'object') return false;
  const db = value as Partial<Database>;
  return (db.schemaVersion === 1 || db.schemaVersion === 2 || db.schemaVersion === 3) && typeof db.revision === 'number' && !!db.settings &&
    ['users', 'employees', 'customers', 'suppliers', 'products', 'stockUnits', 'stockMovements', 'sales', 'payments', 'returns', 'expenses', 'incomes', 'repairs', 'reloads', 'salaryPayments', 'auditLogs'].every((key) => Array.isArray((db as Record<string, unknown>)[key]));
}

function migrateDatabase(database: Database): Database {
  if (database.schemaVersion >= 3) return database;
  let next: Database = database;
  if (database.schemaVersion < 2) {
    const stockUnits = [...database.stockUnits];
    for (const product of database.products.filter((item) => item.category === 'Mobile Phones')) {
      const tracked = stockUnits.filter((unit) => unit.productId === product.id && unit.status === 'In stock').length;
      for (let index = tracked; index < product.stock; index += 1) {
        stockUnits.push({ id: `legacy-${product.id}-${index + 1}`, productId: product.id, imei: '', serialNumber: '', color: 'Not recorded', condition: 'New', status: 'In stock', costPrice: product.costPrice, receivedAt: '' });
      }
    }
    next = { ...database, schemaVersion: 2, stockUnits, repairs: database.repairs.map((repair) => ({ ...repair, actualCost: repair.actualCost ?? 0, amountPaid: repair.amountPaid ?? 0 })) };
  }
  return { ...next, schemaVersion: 3 };
}

export function prepareImportedDatabase(value: unknown): Database | null {
  return validateDatabase(value) ? migrateDatabase(value) : null;
}

export function loadDatabase(): Database {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (validateDatabase(parsed)) {
        const migrated = migrateDatabase(parsed);
        if (migrated !== parsed) localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch { /* Use the bundled seed when storage is unavailable or invalid. */ }
  return structuredClone(seedDatabase);
}

export function saveDatabase(database: Database): Database {
  const next = { ...database, revision: database.revision + 1 };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function exportDatabase(database: Database): void {
  const blob = new Blob([JSON.stringify(database, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `mobile-store-pos-backup-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
