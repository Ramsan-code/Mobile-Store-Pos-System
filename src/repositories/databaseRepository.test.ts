import { beforeEach, describe, expect, it, vi } from 'vitest';
import seed from '../data/db.json';
import { loadDatabase, prepareImportedDatabase, saveDatabase } from './databaseRepository';
import { brandPalette, canOpen, defaultBranding, invoiceBrand, tracksUnits, validPhone } from './shopSettings';

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
});

describe('database customization', () => {
  it.each([1, 2, 3])('migrates version %s without rewriting sales, customers or salary records', (schemaVersion) => {
    const { categories: _categories, media: _media, settings, ...records } = seed;
    const { branding: _branding, invoice: _invoice, ...profile } = settings;
    const previous = { ...records, schemaVersion, settings: { ...profile, shopName: 'Existing shop', address: 'Existing address' } };
    const result = prepareImportedDatabase(previous);
    expect(result?.schemaVersion).toBe(4);
    expect(result?.settings.shopName).toBe('Existing shop');
    expect(result?.settings.legacyInvoice?.address).toBe('Existing address');
    expect(result?.settings.branding).toEqual(defaultBranding);
    expect(result?.sales).toEqual(previous.sales);
    expect(result?.customers).toEqual(previous.customers);
    expect(result?.salaryPayments).toEqual(previous.salaryPayments);
    expect(result?.products.find((item) => item.id === 'prd-001')?.serialized).toBe(true);
  });

  it('preserves settings and refuses to overwrite a newer revision', () => {
    const original = loadDatabase();
    const saved = saveDatabase({ ...original, settings: { ...original.settings, shopName: 'Updated' } });
    expect(loadDatabase()).toEqual(saved);
    expect(() => saveDatabase(original)).toThrow('changed in another tab');
  });

  it('keeps embedded backup bytes out of runtime records and rejects malformed settings', () => {
    const original = loadDatabase();
    const imported = prepareImportedDatabase({ ...original, mediaBackup: { id: 'data:image/png;base64,abc' } });
    expect(imported).toEqual(original);
    expect(prepareImportedDatabase({ ...original, settings: { ...original.settings, branding: null } })).toBeNull();
  });

  it('retains linked finance metadata in a portable v4 snapshot and rejects malformed party references', () => {
    const original = loadDatabase();
    const customer = original.customers[0];
    const snapshot = { ...original, incomes: [{
      id: 'qa-linked-income', date: '2026-12-15', category: 'Service', description: 'Fixture',
      amount: 500, paymentMethod: 'Cash', reference: 'QA-1', notes: 'Fixture notes',
      party: { type: 'customer', id: customer.id, name: customer.name },
    }] };
    expect(prepareImportedDatabase(JSON.parse(JSON.stringify(snapshot)))?.incomes).toEqual(snapshot.incomes);
    expect(prepareImportedDatabase({ ...snapshot, incomes: [{ ...snapshot.incomes[0],party: { type:'free text',name:customer.name } }] })).toBeNull();
    expect(loadDatabase()).toEqual(original);
  });

  it('imports hierarchical v4 JSON and rejects orphaned subcategories without replacing local data', () => {
    const flat = loadDatabase();
    const parent = flat.categories[0];
    const child = { ...parent, id: 'qa-child', parentId: parent.id, en: 'QA child', ta: 'சோதனை' };
    const hierarchy = {
      ...flat,
      categories: [...flat.categories, child],
      products: flat.products.map((product, index) => index === 0 ? { ...product, category: child.id } : product),
    };
    const imported = prepareImportedDatabase(JSON.parse(JSON.stringify(hierarchy)));
    expect(imported).toEqual(hierarchy);
    expect(imported?.sales).toEqual(flat.sales);
    expect(prepareImportedDatabase({ ...hierarchy, categories: [...flat.categories, { ...child, parentId: 'missing' }] })).toBeNull();
    expect(loadDatabase()).toEqual(flat);
  });

  it('imports an archived customer with its transactions and rejects an archived outstanding balance', () => {
    const old = loadDatabase();
    const customer = old.customers[0];
    const newSnapshot = { ...old, customers: [{ ...customer, active: false, outstanding: 0 }, ...old.customers.slice(1)] };
    const imported = prepareImportedDatabase(JSON.parse(JSON.stringify(newSnapshot)));
    expect(imported?.customers[0]).toMatchObject({ id: customer.id, active: false, outstanding: 0 });
    expect(imported?.sales).toEqual(old.sales);
    expect(imported?.payments).toEqual(old.payments);
    expect(prepareImportedDatabase({ ...newSnapshot, customers: [{ ...newSnapshot.customers[0], outstanding: 1 }] })).toBeNull();
  });

  it('captures invoice contact visibility and logo independently of later settings', () => {
    const { settings } = loadDatabase();
    settings.branding.logoId = 'original';
    settings.invoice.showPhone = false;
    settings.invoice.footer = 'Saved footer';
    const receipt = invoiceBrand(settings);
    settings.branding.logoId = 'replacement';
    settings.invoice.footer = 'New footer';
    expect(receipt).toMatchObject({ logoId: 'original', phones: [], footer: 'Saved footer' });
  });

  it('tracks IMEI stock independently of category names and limits admin routes', () => {
    const product = loadDatabase().products[0];
    expect(tracksUnits({ ...product, category: 'new-category', serialized: true })).toBe(true);
    expect(canOpen('cashier', '/products')).toBe(false);
    expect(canOpen('manager', '/products')).toBe(true);
    expect(canOpen('manager', '/users')).toBe(false);
    expect(canOpen('admin', '/users')).toBe(true);
  });

  it('validates local and international phone formats and safeguards branding contrast', () => {
    expect(validPhone('077 123 4567')).toBe(true);
    expect(validPhone('+94 77 123 4567')).toBe(true);
    expect(validPhone('+44 20 7946 0958')).toBe(true);
    expect(validPhone('+94 1234')).toBe(false);
    expect(brandPalette({ ...defaultBranding, primary: '#ffffff' })['--custom-primary']).toBe(defaultBranding.primary);
    expect(brandPalette({ ...defaultBranding, accent: '#ffffff' })['--custom-accent-text']).toBe('#000000');
  });
});
