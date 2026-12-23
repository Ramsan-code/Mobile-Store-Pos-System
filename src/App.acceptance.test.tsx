// @vitest-environment jsdom

import { AccessProvider } from './components/EmployeeAccess';
import Settings from './pages/Settings';
import { tests } from './pages/PrinterSamples';
import { LabelSource } from './components/LabelPrinter';
import Purchasing from './pages/Purchasing';
import type { AtlasConnection } from './repositories/atlasRepository';
import { deviceCode, productCode, retailLabels } from '../shared/retail-labels.mjs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { PreferencesProvider } from './locales/Preferences';
import { loadDatabase, saveDatabase } from './repositories/databaseRepository';
import { atlasConnection } from './repositories/atlasRepository';
import { mediaRepository } from './repositories/mediaRepository';
import { money } from './utils/presentation';
import practicalFixture from '../docs/fixtures/practical-qa.json';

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
    vi.useRealTimers();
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

function rowContaining(text: string) {
  const row = [...document.querySelectorAll<HTMLTableRowElement>('tbody tr')].find((item) => item.textContent?.includes(text));
  if (!row) throw new Error('Missing row ' + text);
  return row;
}

async function selectImage(label: string) {
  const input = field(label);
  const file = new File(['local media fixture'], 'fixture.png', { type: 'image/png' });
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  await act(() => input.dispatchEvent(new Event('change', { bubbles: true })));
}

async function importDemoBackup(content: string, name: string) {
  const input = element<HTMLInputElement>('input[type="file"]');
  const file = new File([content], name, { type: 'application/json' });
  Object.defineProperty(file, 'text', { value: async () => content });
  Object.defineProperty(input, 'files', { value: [file] });
  await act(() => input.dispatchEvent(new Event('change', { bubbles: true })));
}

describe('localhost demo acceptance', () => {
  it('prints selected label copies and scans a stable generated code at the current price', async () => {
    const db = loadDatabase();
    const item = db.products.find(product=>product.id==='prd-004')!;
    Object.assign(item,{barcode:'',creditPrice:55000,discountPrice:1200});
    saveDatabase(db);
    const before=loadDatabase();
    await open('/products');
    await act(()=>button('Print price label',rowContaining(item.sku)).click());
    const code=productCode(item);
    expect(element('.tag-preview').textContent).toContain(code);
    await fill(field('Price type'),'credit');
    expect(element('.tag-amount').textContent).toBe('Rs. 55,000.00');
    await fill(field('Price type'),'discount');
    await fill(element<HTMLInputElement>('.tag-items input[type=number]'),'3');
    const print=vi.spyOn(window,'print').mockImplementation(()=>{});
    await act(()=>button('Print (3)').click());
    expect(print).toHaveBeenCalledOnce();
    expect(document.querySelectorAll('.tag-roll .price-tag')).toHaveLength(3);
    expect(element('.tag-roll .tag-amount').textContent).toBe('Rs. 1,200.00');
    expect(loadDatabase()).toEqual(before);
    const updated=loadDatabase();
    updated.products.find(product=>product.id===item.id)!.unitPrice=2900;
    saveDatabase(updated);
    await open('/pos');
    await scanBarcode(code);
    expect(element('.cart-line').textContent).toContain(item.name);
    expect(element('.cart-line').textContent).toContain(money(2900));
  });

  it('scans a device sticker into the same cart unit as the second IMEI',async()=>{
    const db=loadDatabase();
    const unit=db.stockUnits.find(row=>row.status==='In stock' && row.imei)!;
    unit.imei2='990000000000009';
    saveDatabase(db);
    await open('/pos');
    await scanBarcode(deviceCode(unit));
    expect(element('.cart-line').textContent).toContain(unit.imei);
    await scanBarcode(unit.imei2);
    expect(document.querySelectorAll('.cart-line')).toHaveLength(1);
  });

  it('prints a confirmed purchase and individual used device through read-only provider calls',async()=>{
    const db=loadDatabase();
    const item=db.products.find(p=>p.id==='prd-004')!;
    const device=db.stockUnits.find(u=>u.status==='In stock' && u.imei)!;
    Object.assign(device,{condition:'Used',purchaseId:'qa',purchasePricing:{unitPrice:55000,minimumPrice:38500}});
    const record={id:'qa',reference:'QA-ONLY',status:'Confirmed',lines:[
      {id:'a',productId:item.id,productName:item.name,quantity:3,devices:[]},
      {id:'b',productId:device.productId,productName:'Phone',quantity:1,devices:[{...device,unitId:device.id}]},
    ]};
    const purchasing=vi.fn(async(action:string)=>action==='detail'?{record}:{records:action==='list'?[record]:[],revision:1,page:1,total:1});
    const labels=vi.fn(async(ids:string[])=>retailLabels(db.products.filter(p=>ids.includes(p.id)),db.stockUnits,'QA ONLY'));
    const connection={purchasing,labels} as unknown as AtlasConnection;
    root=createRoot(element('#app'));
    const router=createBrowserRouter([{path:'*',element:<LabelSource.Provider value={{db,allowed:true,connection}}>
      <Purchasing mode="list" connection={connection}/></LabelSource.Provider>}]);
    await act(()=>root?.render(<PreferencesProvider><RouterProvider router={router}/></PreferencesProvider>));
    await act(()=>button('View').click());
    await act(()=>button('Print labels').click());
    const print=vi.spyOn(window,'print').mockImplementation(()=>{});
    await act(async()=>{button('Print (4)').click();});
    expect(document.querySelectorAll('.tag-roll .price-tag')).toHaveLength(4);
    expect(element('.tag-roll').textContent).toContain(money(55000));
    expect(element('.tag-roll').textContent).not.toContain(device.imei);
    expect(element('.tag-roll').textContent).not.toContain(money(38500));
    await act(()=>button('Cancel',element('.label-dialog')).click());
    await act(()=>button('Print price label').click());
    expect(element('.tag-preview').textContent).toContain(deviceCode(device));
    device.purchasePricing!.unitPrice=56000;
    await act(async()=>{button('Print (1)').click();});
    expect(print).toHaveBeenCalledOnce();
    expect(element('.tag-preview').textContent).toContain(money(56000));
    await act(async()=>{button('Print (1)').click();});
    expect(print).toHaveBeenCalledTimes(2);
    expect(purchasing.mock.calls.every(([op])=>['list','detail','supplier-options','catalogue'].includes(op))).toBe(true);
  });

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
    await fill(field('Cash selling price'), '2000');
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

  it('opens all nine test prints with isolated sample data and no financial or stock writes',async()=>{
    await open('/settings');
    const before=loadDatabase();
    const print=vi.spyOn(window,'print').mockImplementation(()=>{});
    for (const [kind,name] of Object.entries(tests)) {
      await act(()=>button(name).click());
      const dialog=element('.printer-dialog');
      const label=kind==='price'||kind==='barcode';
      expect(dialog.textContent).toContain(label?'TEST LABEL':'TEST PRINT — NOT A VALID INVOICE');
      expect(document.querySelector('.printer-job')).toBeNull();
      await act(()=>button(label?'Print (1)':'Print',dialog).click());
      const job=element('.printer-job');
      expect(job.textContent).toContain(label?'DEMO-0001':'TEST PRINT — NOT A VALID INVOICE');
      if (kind==='receipt') expect(job.textContent).toContain('Rs. 2,350.00');
      if (kind==='report') expect(job.textContent).toContain('Rs. 123,521,089.95');
      await act(()=>button('Cancel',dialog).click());
      expect(document.querySelector('.printer-job')).toBeNull();
    }
    expect(print).toHaveBeenCalledTimes(9);
    expect(loadDatabase()).toEqual(before);
  });

  it('saves printer preferences separately and resets them without changing the database',async()=>{
    await open('/settings');
    const before=loadDatabase();
    await fill(field('Receipt paper size'),'58');
    await fill(field('Label copies'),'3');
    await fill(field('Width (mm)'),'57');
    await act(()=>button('Save Settings').click());
    await open('/settings');
    expect(field('Receipt paper size').value).toBe('58');
    expect(field('Label copies').value).toBe('3');
    expect(field('Width (mm)').value).toBe('57');
    await act(()=>button('Reset to Defaults').click());
    expect(field('Label copies').value).toBe('1');
    await act(()=>button('Save Settings').click());
    expect(loadDatabase()).toEqual(before);
  });

  it('opens legacy printer settings with four matching margins and keeps hidden barcode digits hidden',async()=>{
    localStorage.setItem('gunam-printer-v1',JSON.stringify({width:43.2,height:23,inset:1.3,gap:.75,barcode:false}));
    await open('/settings');
    for (const edge of ['Top','Bottom','Left','Right']) expect(field(edge+' margin (mm)').value).toBe('1.3');
    expect(field('Vertical gap (mm)').value).toBe('0.75');
    await act(()=>button('Test Price Label Print').click());
    expect(document.querySelector('.printer-dialog .price-tag svg')).toBeNull();
    expect(element('.printer-dialog .price-tag').textContent).not.toContain('DEMO-0001');
  });

  it('saves shop sticker defaults without applying unsaved business changes and reuses them across pages',async()=>{
    await open('/settings');
    const before=loadDatabase();
    await fill(field('Shop name'),'Unsaved');
    await fill(field('Width (mm)'),'42.5');
    await fill(field('Height (mm)'),'15.25');
    await fill(field('Label copies'),'3');
    await act(()=>button('Price + Barcode').click());
    await act(()=>button('Save shop sticker default').click());
    const saved=loadDatabase();
    expect(saved.settings.sticker).toMatchObject({width:42.5,height:15.25,shop:false,price:true,barcode:true,readable:false});
    expect(saved.settings.shopName).toBe(before.settings.shopName);
    expect(saved.sales).toEqual(before.sales);
    expect(saved.products).toEqual(before.products);
    expect(field('Shop name').value).toBe('Unsaved');
    await act(()=>button('Save changes').click());
    expect(loadDatabase().settings.sticker).toEqual(saved.settings.sticker);
    await open('/settings');
    expect(field('Width (mm)').value).toBe('42.5');
    await act(()=>button('Test Barcode Label Print').click());
    vi.spyOn(window,'print').mockImplementation(()=>{});
    await act(()=>button('Print one test sticker').click());
    expect(document.querySelectorAll('.printer-job .price-tag')).toHaveLength(1);
    expect(element('.printer-job').textContent).toContain('TEST LABEL');
    for(const page of ['/products','/inventory']) {
      await open(page);
      await act(()=>button('Print price label',rowContaining(before.products.find(p=>p.id==='prd-004')!.sku)).click());
      expect(field('Width (mm)').value).toBe('42.5');
      expect(element('.tag-preview svg')).toBeTruthy();
      expect(element('.tag-amount').textContent).toContain('Rs.');
      expect(button('Print (3)').disabled).toBe(false);
    }
  });

  it('reserves the demo barcode and never adds it to the POS cart',async()=>{
    await open('/pos');
    await scanBarcode('DEMO-0001');
    expect(document.querySelector('.cart-line')).toBeNull();
    expect(document.body.textContent).toContain('Test label only.');
  });

  it('allows only test actions with the printer grant and blocks a revoked print',async()=>{
    const db=loadDatabase();
    const request=vi.fn().mockRejectedValueOnce(new Error('revoked')).mockResolvedValue({allowed:true});
    const connection={request} as unknown as AtlasConnection;
    const print=vi.spyOn(window,'print').mockImplementation(()=>{});
    root=createRoot(element('#app'));
    const show=(permissions:string[])=>act(()=>root?.render(<PreferencesProvider>
      <AccessProvider value={{firebaseUid:'fixture',role:'cashier',status:'active',fullName:'QA',email:'qa@example.invalid',permissionMode:'explicit',permissionVersion:1,permissions}}>
        <Settings db={db} onSave={vi.fn()} admin={false} atlas connection={connection}/>
      </AccessProvider></PreferencesProvider>));
    await show([]);
    expect(document.querySelector('.printer-panel')).toBeNull();
    await show(['printer.test']);
    expect(document.querySelector('.printer-controls')).toBeNull();
    await act(()=>button('Test Receipt Print').click());
    await act(async()=>{button('Print',element('.printer-dialog')).click();});
    expect(print).not.toHaveBeenCalled();
    await act(async()=>{button('Print',element('.printer-dialog')).click();});
    expect(print).toHaveBeenCalledOnce();
    expect(request.mock.calls).toEqual([['printer:test'],['printer:test']]);
    expect(localStorage.getItem('gunam-printer-v1')).toBeNull();
  });

  it('prints a sample bill from unsaved settings without changing the shop database', async () => {
    await open('/settings');
    const before = loadDatabase();
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    await fill(field('Shop name'), 'Draft Shop');
    await fill(field('Invoice footer'), 'Draft footer');
    await act(() => button('Print Sample Bill').click());
    expect(print).toHaveBeenCalledOnce();
    const receipt = element('body > .print-invoice');
    expect(receipt.textContent).toBe(element('.invoice-settings-preview').textContent);
    for (const text of ['Draft Shop', 'Demo sales invoice', 'INV-000', 'Sample product', 'Draft footer']) {
      expect(receipt.textContent).toContain(text);
    }
    expect(loadDatabase()).toEqual(before);
  });

  it('saves shop settings and Tamil display preferences across a remount', async () => {
    await open('/settings');
    await fill(field('Shop name'), 'QA Mobile Shop');
    await fill(field('Primary phone'), '0770000000');
    await fill(field('Email'), 'qa-shop@example.invalid');
    await fill(field('Shop address'), 'QA fixture address');
    await act(() => button('Save changes').click());
    expect(loadDatabase().settings).toMatchObject({
      shopName: 'QA Mobile Shop', phone: '0770000000', email: 'qa-shop@example.invalid', address: 'QA fixture address',
    });
    await fill(field('Display size'), 'extra-large');
    await fill(field('Icon size'), 'normal');
    await fill(field('Language'), 'ta');
    await open('/settings');
    expect(document.title).toBe('QA Mobile Shop');
    expect(document.documentElement.lang).toBe('ta-LK');
    expect(element('h1').textContent).toBe('அமைப்புகள்');
    expect(document.documentElement.style.getPropertyValue('--ui-scale')).toBe('1.3');
    expect(Number(document.documentElement.style.getPropertyValue('--icon-ratio'))).toBeCloseTo(1 / 1.3);
    await fill(element<HTMLSelectElement>('.settings-grid select'), 'en');
    expect(document.documentElement.lang).toBe('en-LK');
    expect(element('h1').textContent).toBe('Settings');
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
      await importDemoBackup(serialized, 'qa-backup.json');
      expect(element('[role="status"]').textContent).toContain('qa-backup.json');
      expect(loadDatabase()).toMatchObject({ settings: original.settings, sales: original.sales, payments: original.payments });
    } finally {
      Reflect.deleteProperty(URL, 'createObjectURL');
      Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  });

  it('imports the practical QA fixture and adds one item from keyboard barcode input', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await open('/backup');
    await importDemoBackup(JSON.stringify(practicalFixture), 'practical-qa.json');
    expect(element('[role="status"]').textContent).toContain('practical-qa.json');
    const restored = loadDatabase();
    expect(restored.settings.shopName).toContain('QA ONLY');
    expect(restored.sales.every(({ soldAt }) => Number.isFinite(Date.parse(soldAt)))).toBe(true);
    expect(restored.sales).toEqual(practicalFixture.sales);
    expect(restored.payments).toEqual(practicalFixture.payments);
    const cable = restored.products.find(({ sku }) => sku === 'QA-CAB-01')!;

    await open('/invoices');
    await act(() => button('Reprint', rowContaining('INV-20261215-002')).click());
    const receipt = element('.print-invoice');
    expect(receipt.textContent).toContain(money(26_000));
    expect(receipt.textContent).not.toContain('Invalid Date');
    expect([...receipt.querySelectorAll('tbody tr:last-child td')].slice(1).map((cell) => cell.textContent))
      .toEqual(['1', 'Rs. 25,000.00', 'Rs. 25,000.00']);

    await open('/pos');
    const scan = element<HTMLInputElement>('input[aria-label="Scan barcode or search products"]');
    for (const digit of cable.barcode) await fill(scan, scan.value + digit);
    await act(() => scan.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
    await act(() => scan.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
    expect(scan.value).toBe('');
    expect(document.querySelectorAll('.cart-line')).toHaveLength(1);
    expect(element('.cart-total').textContent).toContain(money(cable.unitPrice));
    await scanBarcode('0000000000000');
    expect(element('[role="alert"]').textContent).toContain('No product found');
    expect(document.querySelectorAll('.cart-line')).toHaveLength(1);
    expect(loadDatabase().sales).toEqual(restored.sales);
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

  it('records card settlement and sends the invoice reprint to the browser print entry point', async () => {
    const product = loadDatabase().products.find(({ id }) => id === 'prd-004')!;
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    await open('/pos');
    await scanBarcode(product.barcode);
    await openCheckout();
    await act(() => button('Card').click());
    await act(() => button('Complete sale').click());
    const saved = loadDatabase();
    const sale = saved.sales.at(-1)!;
    expect(sale).toMatchObject({ paymentMethod: 'Card', amountPaid: product.unitPrice });
    expect(saved.payments.at(-1)).toMatchObject({ method: 'Card', saleId: sale.id });
    await open('/invoices');
    await act(() => button('Reprint', rowContaining(sale.invoiceNumber)).click());
    expect(element('.print-invoice').textContent).toContain(sale.invoiceNumber);
    await act(() => button('Print invoice', element('[role="dialog"]')).click());
    expect(print).toHaveBeenCalledOnce();
  });

  it('rejects negative resulting stock, then records an accessory adjustment and its reason', async () => {
    const product = loadDatabase().products.find(({ id }) => id === 'prd-004')!;
    await open('/inventory');
    await fill(field('Product'), product.id);
    await fill(field('Unit change'), String(-product.stock - 1));
    await act(() => button('Save stock movement').click());
    expect(element('[role="alert"]').textContent).toContain('Cannot remove more');
    expect(loadDatabase().products.find(({ id }) => id === product.id)?.stock).toBe(product.stock);
    await fill(field('Unit change'), '2');
    await fill(field('Reason'), 'QA counted stock');
    await act(() => button('Save stock movement').click());
    const saved = loadDatabase();
    expect(saved.products.find(({ id }) => id === product.id)?.stock).toBe(product.stock + 2);
    expect(saved.stockMovements[0]).toMatchObject({ productId: product.id, quantityChange: 2, note: 'QA counted stock' });
  });

  it('creates a customer and records a separate repayment against existing credit', async () => {
    const before = loadDatabase();
    const customer = before.customers.find(({ outstanding }) => outstanding > 0)!;
    await open('/customers');
    await act(() => button('Add customer').click());
    await fill(field('Name'), 'QA customer');
    await fill(field('Phone'), '0770000000');
    await fill(field('Credit limit (LKR)'), '3000');
    await act(() => button('Save customer').click());
    expect(loadDatabase().customers).toContainEqual(expect.objectContaining({ name: 'QA customer', creditLimit: 3000, outstanding: 0 }));

    await act(() => button('Repay', rowContaining(customer.name)).click());
    await fill(field('Amount (LKR)'), '500');
    await act(() => button('Record repayment').click());
    const saved = loadDatabase();
    expect(saved.customers.find(({ id }) => id === customer.id)?.outstanding).toBe(customer.outstanding - 500);
    expect(saved.payments).toContainEqual(expect.objectContaining({ customerId: customer.id, kind: 'Credit repayment', amount: 500 }));
    expect(saved.sales).toEqual(before.sales);
  });

  it('reports income and estimated profit by Colombo day and month', async () => {
    const fixture = loadDatabase();
    fixture.sales = [];
    fixture.payments = [];
    fixture.repairs = [];
    fixture.reloads = [];
    fixture.incomes = [];
    fixture.expenses = [];
    fixture.salaryPayments = [];
    saveDatabase(fixture);
    vi.setSystemTime(new Date('2026-12-14T19:00:00Z'));
    await open('/finance');
    await act(() => button('Add income').click());
    await fill(field('Description'), 'QA service income');
    await fill(field('Amount (LKR)'), '1000');
    await act(() => button('Save', element('[role="dialog"]')).click());
    const saved = loadDatabase();
    expect(saved.incomes[0]).toMatchObject({ date: '2026-12-15', amount: 1000 });
    saved.expenses.push({ id: 'qa-prior-day', date: '2026-12-14', category: 'Supplies', description: 'QA expense', amount: 300, paymentMethod: 'Cash' });
    saveDatabase(saved);

    await open('/reports');
    const metrics = () => element('.report-metrics').textContent;
    expect(metrics()).toContain(money(1000));
    expect(metrics()).not.toContain(money(700));
    await act(() => button('Monthly report').click());
    expect(metrics()).toContain(money(700));
    expect(element('.report-panel h2').textContent).toBe('Monthly summary');
    await act(() => button('Daily report').click());
    expect(element('.report-panel h2').textContent).toBe('Daily summary');
  });

  it('creates a repair ticket, validates the receipt cap and advances its status', async () => {
    await open('/repairs');
    await act(() => button('New repair job').click());
    await fill(field('Device model'), 'QA handset');
    await fill(field('Reported issue'), 'Intermittent charge');
    await fill(field('Customer charge (LKR)'), '1500');
    await fill(field('Amount received (LKR)'), '1800');
    await act(() => button('Create repair ticket').click());
    expect(element('[role="alert"]').textContent).toContain('cannot exceed');
    await fill(field('Amount received (LKR)'), '500');
    await act(() => button('Create repair ticket').click());
    const ticket = loadDatabase().repairs.find(({ device }) => device === 'QA handset')!;
    expect(ticket).toMatchObject({ charge: 1500, amountPaid: 500, status: 'Received' });
    await fill(element<HTMLSelectElement>(`select[aria-label="Update ${ticket.ticketNumber} status"]`), 'Ready for pickup');
    expect(loadDatabase().repairs.find(({ id }) => id === ticket.id)?.status).toBe('Ready for pickup');
  });

  it('reports a rejected repair status save and preserves the persisted ticket', async () => {
    const before = loadDatabase();
    const ticket = before.repairs.find(({ status }) => status !== 'Ready for pickup')!;
    await open('/repairs');
    saveDatabase(before);
    await fill(element<HTMLSelectElement>(`select[aria-label="Update ${ticket.ticketNumber} status"]`), 'Ready for pickup');
    expect(element('[role="alert"]').textContent).toContain('Could not save changes');
    expect(loadDatabase().repairs).toEqual(before.repairs);
  });

  it('records a staff salary and checks the cashier demo route boundary', async () => {
    const before = loadDatabase();
    const employee = before.employees.find(({ active }) => active)!;
    await open('/employees');
    await act(() => button('Pay', rowContaining(employee.name)).click());
    await fill(field('Amount (LKR)'), '2500');
    await act(() => button('Save payment').click());
    expect(loadDatabase().salaryPayments).toContainEqual(expect.objectContaining({ employeeId: employee.id, type: 'Salary', amount: 2500 }));
    await open('/users');
    expect(element('h1').textContent).toBe('Demo accounts');
    sessionStorage.setItem('mobile-store-demo-profile', 'usr-cashier');
    await open('/users');
    expect(window.location.pathname).toBe('/');
    expect(document.querySelector('nav a[href="/users"]')).toBeNull();
    await open('/pos');
    expect(element('h1').textContent).toBe('Point of Sale');
  });

  it('deducts same-day advance repayments from the displayed employee balance', async () => {
    const before = loadDatabase();
    const employee = before.employees.find(({ active }) => active);
    if (!employee) throw new Error('The payroll fixture requires an active employee.');
    saveDatabase({ ...before, salaryPayments: [] });
    await open('/employees');

    const entries = [
      { type: 'Advance', amount: 2500, remaining: 2500 },
      { type: 'Advance repayment', amount: 750, remaining: 1750 },
      { type: 'Advance repayment', amount: 1750, remaining: 0 },
      { type: 'Advance repayment', amount: 100, remaining: 0 },
      { type: 'Advance', amount: 525, remaining: 525 },
    ];
    for (const { type, amount, remaining } of entries) {
      await act(() => button('Pay', rowContaining(employee.name)).click());
      await fill(field('Payment type'), type);
      await fill(field('Amount (LKR)'), String(amount));
      await act(() => button('Save payment').click());
      expect(rowContaining(employee.name).cells[5].textContent).toBe(money(remaining));
    }

    const payments = loadDatabase().salaryPayments;
    expect(payments.map(({ type, amount }) => ({ type, amount }))).toEqual(
      [...entries].reverse().map(({ type, amount }) => ({ type, amount })),
    );
    await open('/employees');
    expect(rowContaining(employee.name).cells[5].textContent).toBe(money(525));
    expect(loadDatabase().salaryPayments).toEqual(payments);
  });

  it('stages all four image controls and preserves historical references when a logo is replaced', async () => {
    let sequence = 0;
    vi.spyOn(mediaRepository, 'get').mockResolvedValue(undefined);
    const upload = vi.spyOn(mediaRepository, 'upload').mockImplementation(async (file, purpose) => {
      const id = `qa-image-${++sequence}`;
      return { id, storageKey: id, storageProvider: 'local', fileName: file.name, mimeType: file.type, size: file.size,
        purpose, createdAt: '2026-12-15', updatedAt: '2026-12-15' };
    });
    const replace = vi.spyOn(mediaRepository, 'replace').mockImplementation((_id, file, purpose) => upload(file, purpose));
    await open('/settings');
    await selectImage('Upload shop logo');
    await selectImage('Add background photo');
    const useShopLogo = document.querySelectorAll<HTMLInputElement>('.admin-editor input[type="checkbox"]');
    const invoiceToggle = [...useShopLogo].find((element) => element.parentElement?.textContent?.trim() === 'Use shop logo')!;
    if (invoiceToggle.checked) await act(() => invoiceToggle.click());
    await selectImage('Upload invoice logo');
    await act(() => button('Save changes').click());

    let saved = loadDatabase();
    const firstLogo = saved.settings.branding.logoId;
    expect(firstLogo).toBe('qa-image-1');
    expect(saved.settings.branding.activeBackground).toBe('qa-image-2');
    expect(saved.settings.invoice.logoId).toBe('qa-image-3');
    await open('/pos');
    await scanBarcode(saved.products.find(({ id }) => id === 'prd-004')!.barcode);
    await openCheckout();
    await act(() => button('Complete sale').click());
    saved = loadDatabase();
    const historical = saved.sales;
    expect(historical.at(-1)?.invoiceBrand?.logoId).toBe('qa-image-3');
    await open('/settings');
    await selectImage('Upload invoice logo');
    await act(() => button('Save changes').click());
    expect(replace).toHaveBeenCalledWith('qa-image-3', expect.any(File), 'invoice-logo');
    expect(loadDatabase().settings.invoice.logoId).toBe('qa-image-4');
    expect(loadDatabase().media).toContainEqual(expect.objectContaining({ id: 'qa-image-3', purpose: 'invoice-logo' }));
    expect(loadDatabase().sales).toEqual(historical);

    await open('/products');
    await act(() => button('Add product').click());
    await fill(field('Name'), 'QA image product');
    await fill(field('SKU'), 'QA-IMAGE-SKU');
    await selectImage('Upload product image');
    await act(() => button('Save', element('[role="dialog"]')).click());
    saved = loadDatabase();
    expect(saved.products.find(({ sku }) => sku === 'QA-IMAGE-SKU')?.imageId).toBe('qa-image-5');
    expect(saved.media).toContainEqual(expect.objectContaining({ id: 'qa-image-5', purpose: 'product', storageProvider: 'local' }));
  });

  it('allows a local demo checkout offline and rejects an offline Atlas save before sending a request', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const before = loadDatabase();
    await open('/pos');
    await scanBarcode(before.products.find(({ id }) => id === 'prd-004')!.barcode);
    await openCheckout();
    await act(() => button('Complete sale').click());
    expect(loadDatabase().sales).toHaveLength(before.sales.length + 1);
    const getToken = vi.fn(async () => 'fixture-token');
    await expect(atlasConnection(getToken).save(before)).rejects.toMatchObject({ code: 'offline' });
    expect(getToken).not.toHaveBeenCalled();
  });
});
