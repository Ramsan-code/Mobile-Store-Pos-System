// @vitest-environment jsdom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { PreferencesProvider } from './locales/Preferences';
import { loadDatabase, saveDatabase } from './repositories/databaseRepository';

let root: Root | undefined;
const network = vi.fn(() => Promise.reject(new Error('The demo must stay local.')));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  sessionStorage.setItem('mobile-store-demo-entered', 'yes');
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', network);
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  document.body.innerHTML = '<div id="app"></div>';
});

afterEach(async () => {
  if (root) await act(() => root?.unmount());
  root = undefined;
  try { expect(network).not.toHaveBeenCalled(); }
  finally {
    network.mockClear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

async function open(path: string) {
  if (root) await act(() => root?.unmount());
  window.history.replaceState(null, '', path);
  root = createRoot(document.querySelector('#app')!);
  const router = createBrowserRouter([{ path: '*', element: <App/> }]);
  await act(() => root?.render(<PreferencesProvider><RouterProvider router={router}/></PreferencesProvider>));
}

function element<T extends Element>(selector: string): T {
  const result = document.querySelector<T>(selector);
  if (!result) throw new Error('Missing control ' + selector);
  return result;
}

function button(label: string, container: ParentNode = document) {
  const result = [...container.querySelectorAll('button')].find((node) => node.textContent?.trim() === label);
  if (!result) throw new Error('Missing button ' + label);
  return result;
}

function field(label: string) {
  const result = [...document.querySelectorAll('label')].find((node) => node.firstChild?.textContent?.trim() === label)?.control;
  if (!result) throw new Error('Missing field ' + label);
  return result as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
}

async function fill(control: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
  await act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), 'value')!.set!.call(control, value);
    control.dispatchEvent(new Event(control instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  });
}

async function scanBarcode(barcode: string) {
  const scan = element<HTMLInputElement>('input[aria-label="Scan barcode or search products"]');
  await fill(scan, barcode);
  await act(() => scan.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
}

async function openCheckout() {
  await act(() => element<HTMLButtonElement>('.checkout-button').click());
}

describe('localhost demo acceptance', () => {
  it('scans a barcode and persists a cash sale, payment, stock movement and invoice together', async () => {
    const before = loadDatabase();
    const item = before.products.find(({ id }) => id === 'prd-004')!;
    await open('/pos');
    await scanBarcode(item.barcode);
    await openCheckout();
    await act(() => button('Complete sale').click());

    const after = loadDatabase();
    const sale = after.sales.at(-1)!;
    expect(after.sales.slice(0, -1)).toEqual(before.sales);
    expect(sale).toMatchObject({ total: item.unitPrice, amountPaid: item.unitPrice, paymentMethod: 'Cash' });
    expect(sale.items).toMatchObject([{ productId: item.id, quantity: 1, unitPrice: item.unitPrice }]);
    expect(after.payments.at(-1)).toMatchObject({ saleId: sale.id, kind: 'Sale payment', amount: item.unitPrice });
    expect(after.products.find(({ id }) => id === item.id)?.stock).toBe(item.stock - 1);
    expect(after.stockMovements.at(-1)).toMatchObject({ productId: item.id, type: 'Sold', quantityChange: -1 });
    expect(element('[role="dialog"]').textContent).toContain(sale.invoiceNumber);
    await open('/invoices');
    expect(document.body.textContent).toContain(sale.invoiceNumber);
  });

  it('requires a customer for credit and records only the received payment', async () => {
    const before = loadDatabase();
    const customer = before.customers[0];
    await open('/pos');
    await scanBarcode(before.products.find(({ id }) => id === 'prd-004')!.barcode);
    await openCheckout();
    await act(() => button('Credit').click());
    await act(() => button('Complete sale').click());
    expect(element('[role="alert"]').textContent).toContain('Choose a customer');
    expect(loadDatabase().sales).toEqual(before.sales);

    await fill(element<HTMLSelectElement>('select[aria-label="Customer"]'), customer.id);
    await fill(element<HTMLInputElement>('[role="dialog"] input[type="number"]'), '500');
    await act(() => button('Complete sale').click());
    const after = loadDatabase();
    expect(after.sales.at(-1)).toMatchObject({ customerId: customer.id, total: 1500, amountPaid: 500, paymentMethod: 'Credit' });
    expect(after.payments.at(-1)).toMatchObject({ customerId: customer.id, amount: 500 });
    expect(after.customers.find(({ id }) => id === customer.id)?.outstanding).toBe(customer.outstanding + 1000);
  });

  it('sells one selected IMEI and leaves the other units in stock', async () => {
    const before = loadDatabase();
    const phone = before.products.find(({ id }) => id === 'prd-001')!;
    const unit = before.stockUnits.find(({ productId, status, imei }) => productId === phone.id && status === 'In stock' && imei)!;
    await open('/pos');
    await scanBarcode(phone.barcode);
    const select = [...document.querySelectorAll<HTMLButtonElement>('.picker-unit')].find((item) => item.textContent?.includes(unit.imei));
    expect(select).toBeDefined();
    await act(() => select!.click());
    await openCheckout();
    await act(() => button('Complete sale').click());
    const after = loadDatabase();
    expect(after.sales.at(-1)?.items?.[0]).toMatchObject({ productId: phone.id, unitId: unit.id, imei: unit.imei });
    expect(after.stockUnits).toEqual(before.stockUnits.map((item) => item.id === unit.id ? { ...item, status: 'Sold' } : item));
    expect(after.products.find(({ id }) => id === phone.id)?.stock).toBe(phone.stock - 1);
  });

  it('creates a bilingual category and product and keeps historical sales intact', async () => {
    const before = loadDatabase();
    await open('/products');
    await act(() => button('Manage categories').click());
    await fill(field('English category name'), 'QA accessories');
    await fill(field('Tamil category name'), 'சோதனை உபகரணங்கள்');
    await act(() => button('Save category').click());
    const category = loadDatabase().categories.find(({ en }) => en === 'QA accessories');
    expect(category).toMatchObject({ ta: 'சோதனை உபகரணங்கள்', active: true });
    await act(() => button('Close', element('[role="dialog"]')).click());
    await act(() => button('Add product').click());
    await fill(field('Name'), 'QA phone case');
    await fill(field('SKU'), 'QA-CASE-01');
    await fill(field('Category'), category!.id);
    await fill(field('Selling price'), '2000');
    await act(() => button('Save', element('[role="dialog"]')).click());
    const after = loadDatabase();
    expect(after.products.find(({ sku }) => sku === 'QA-CASE-01')).toMatchObject({ category: category!.id, stock: 0, unitPrice: 2000 });
    expect(after.sales).toEqual(before.sales);
  });

  it('saves an operating expense without recording a sale or customer payment', async () => {
    const before = loadDatabase();
    await open('/finance');
    await act(() => button('Add expense').click());
    await fill(field('Description'), 'QA counter supplies');
    await fill(field('Amount (LKR)'), '250');
    await act(() => button('Save', element('[role="dialog"]')).click());
    const after = loadDatabase();
    expect(after.expenses).toContainEqual(expect.objectContaining({ description: 'QA counter supplies', amount: 250 }));
    expect(after.sales).toEqual(before.sales);
    expect(after.payments).toEqual(before.payments);
  });

  it('saves shop settings and Tamil display preferences across a remount', async () => {
    await open('/settings');
    await fill(field('Shop name'), 'QA Mobile Shop');
    await act(() => button('Save changes').click());
    expect(loadDatabase().settings.shopName).toBe('QA Mobile Shop');
    await fill(field('Display size'), 'extra-large');
    await fill(field('Language'), 'ta');
    await open('/settings');
    expect(document.title).toBe('QA Mobile Shop');
    expect(document.documentElement.lang).toBe('ta-LK');
    expect(document.documentElement.style.getPropertyValue('--ui-scale')).toBe('1.3');
  });

  it('records a simulated reload without connecting to a carrier', async () => {
    const before = loadDatabase();
    await open('/reloads');
    await fill(element<HTMLInputElement>('input[inputmode="tel"]'), '0770000000');
    await fill(field('Reload value (LKR)'), '500');
    await fill(field('Provider cost'), '450');
    await act(() => element<HTMLButtonElement>('.reload-submit').click());
    const after = loadDatabase();
    expect(after.reloads).toHaveLength(before.reloads.length + 1);
    expect(after.reloads[0]).toMatchObject({ amount: 500, providerCost: 450, profit: 50, status: 'Completed' });
  });

  it('downloads a demo JSON backup and restores the previous records through the backup page', async () => {
    const original = loadDatabase();
    const createURL = vi.fn<(blob: Blob) => string>(() => 'blob:qa-backup');
    Object.defineProperties(URL, {
      createObjectURL: { configurable: true, value: createURL },
      revokeObjectURL: { configurable: true, value: vi.fn() },
    });
    const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    try {
      await open('/backup');
      await act(() => button('Download backup').click());
      expect(download).toHaveBeenCalledOnce();
      const serialized = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(createURL.mock.calls[0][0]);
      });
      expect(JSON.parse(serialized)).toMatchObject({ sales: original.sales, payments: original.payments });
      saveDatabase({ ...original, settings: { ...original.settings, shopName: 'Temporary QA name' } });
      await open('/backup');
      const input = element<HTMLInputElement>('input[type="file"]');
      const file = new File([serialized], 'qa-backup.json', { type: 'application/json' });
      Object.defineProperty(file, 'text', { value: async () => serialized });
      Object.defineProperty(input, 'files', { value: [file] });
      await act(() => input.dispatchEvent(new Event('change', { bubbles: true })));
      expect(element('[role="status"]').textContent).toContain('qa-backup.json');
      expect(loadDatabase()).toMatchObject({ settings: original.settings, sales: original.sales, payments: original.payments });
    } finally {
      Reflect.deleteProperty(URL, 'createObjectURL');
      Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  });

  it('opens the remaining Owner demo modules through their normal routes', async () => {
    for (const [path, heading] of [
      ['/products', 'Products'],
      ['/inventory', 'Inventory'],
      ['/customers', 'Customers'],
      ['/repairs', 'Repairs'],
      ['/finance', 'Finance'],
      ['/employees', 'Employees'],
      ['/reports', 'Reports'],
      ['/users', 'Demo accounts'],
      ['/backup', 'Backup & restore'],
    ]) {
      await open(path);
      const title = element('h1').textContent;
      expect(title, path).toBeTruthy();
      expect(title, path).toContain(heading);
    }
  });
});
