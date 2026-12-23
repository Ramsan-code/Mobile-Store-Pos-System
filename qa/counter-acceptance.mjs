import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { counterBackend, counterFixture } from './counter-fixture.mjs';
import { leaseDueDate } from '../shared/phone-leasing.mjs';
import { pages } from '../shared/employee-access.mjs';
import { historyFixture } from './history-fixture.mjs';

const report = resolve(process.env.POS_QA_REPORT || 'QA_REPORTS/bounded-workspace');
const build = resolve(process.env.POS_QA_COUNTER_BUILD || 'dist-counter');
const mode = process.argv[2];
if (!mode?.endsWith('benchmark')) await readFile(resolve(build, 'index.html'));
const sections = ['categories', 'products', 'stockUnits', 'customers', 'media'];
const prefix = 'counter:v1:';
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const results = { timestamp: new Date().toISOString(), node: process.version, cases: [], measurements: [],
  environment: 'Loopback only. Actual built app and checkout handlers. Synthetic Firebase identity and serial transactional in-memory adapter.' };
for (const folder of ['test-results', 'screenshots', 'traces', 'receipts']) await mkdir(resolve(report, folder), { recursive: true });
const file = resolve(report, 'test-results', (mode?.startsWith('currency-') ? mode+'-' : mode==='purchase-browser' ? 'purchase-' : mode?.startsWith('catalog') ? mode + '-' : mode === 'pricing-browser' ? 'pricing-' : mode === 'finance-browser' ? 'finance-' : mode?.startsWith('history-') ? 'stage-b-' : 'stage-a-') + (mode?.endsWith('benchmark') ? 'capacity' : 'browser') + '.json');
const persist = () => writeFile(file, JSON.stringify(results, null, 2) + '\n');
let backend;
const server = createServer(async (req, res) => {
  const url = new URL(req.url, origin);
  if (url.pathname === '/api/atlas') return backend.handle(req, res).catch(() => res.destroy());
  try {
    const path = url.pathname.startsWith('/assets/') ? resolve(build, 'assets', url.pathname.slice(8)) : resolve(build, 'index.html');
    if (!path.startsWith(build + '/')) throw new Error('invalid static path');
    const content = await readFile(path);
    res.writeHead(200, { 'Content-Type': type[extname(path)] || 'application/octet-stream' });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((done, fail) => server.once('error', fail).listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + server.address().port;
const reset = (fixture, options = {}) => { backend = counterBackend(fixture, origin, { local: true, ...options }); };

async function api(action, body, actor = 'owner') {
  const payload = body === undefined ? undefined : JSON.stringify(body);
  const start = performance.now();
  const response = await fetch(origin + '/api/atlas', {
    method: 'POST', signal: AbortSignal.timeout(20_000), body: payload,
    headers: { Origin: origin, Authorization: `Bearer ${actor}.fixture.token`,
      'Content-Type': 'application/json', 'X-Atlas-Action': action },
  });
  const text = await response.text();
  return { status: response.status, requestBytes: Buffer.byteLength(payload ?? ''), responseBytes: Buffer.byteLength(text),
    elapsedMs: Math.round((performance.now() - start) * 10) / 10, data: JSON.parse(text) };
}

function measured({ data, ...sample }) { return sample; }
async function benchmark({ sales, catalog = 0, nameLength = 0, trials = 1, lines = 1 }) {
  const snapshot = counterFixture({ sales, catalog, nameLength });
  snapshot.products[0].stock = 100;
  reset(snapshot);
  const root = await api(prefix + 'bootstrap');
  assert.equal(root.status, 200);
  const read = await api('read');
  assert.equal(read.status, 200);
  const checkoutInput = (key, revision) => ({
    key, revision, method: 'Cash', customerId: '', discount: 0,
    paid: lines * snapshot.products[0].unitPrice,
    lines: (lines > 1 ? snapshot.products.slice(-lines) : snapshot.products.slice(0, 1)).map(({ id }) => ({ productId: id, quantity: 1 })),
  });
  let legacyCheckout;
  if (sales === 32400 && !catalog) {
    const key = randomUUID();
    const checkout = await api('checkout', checkoutInput(key, root.data.revision));
    assert.equal(checkout.status, 200);
    const lookup = await api('lookup_checkout', { key });
    assert.equal(lookup.status, 200);
    assert.equal(lookup.data.sale.id, checkout.data.sale.id);
    legacyCheckout = { checkout: measured(checkout), lookup: measured(lookup) };
    reset(snapshot);
  }
  const pages = [];
  for (const section of sections) {
    let after;
    do {
      const response = await api(prefix + 'page', { section, revision: root.data.revision, after });
      assert.equal(response.status, 200);
      assert.ok(response.responseBytes <= 1024 ** 2);
      pages.push({ section, ...measured(response) });
      after = response.data.next ?? undefined;
    } while (after);
  }
  const samples = [];
  for (let run = 0; run < trials; run++) {
    const key = randomUUID();
    const checkout = await api(prefix + 'checkout', checkoutInput(key, root.data.revision + run));
    assert.equal(checkout.status, 200, JSON.stringify(checkout.data));
    assert.ok(checkout.requestBytes <= 256 * 1024 && checkout.responseBytes <= 1024 ** 2);
    const lookup = await api(prefix + 'lookup', { key });
    assert.equal(lookup.data.sale.id, checkout.data.sale.id);
    assert.ok(lookup.responseBytes <= 1024 ** 2);
    samples.push({ checkout: measured(checkout), lookup: measured(lookup) });
  }
  const durations = samples.map(({ checkout }) => checkout.elapsedMs).sort((a, b) => a - b);
  const p = (q) => durations[Math.ceil(q * durations.length) - 1];
  const row = { addedSales: sales, addedCatalog: catalog, lines, trials, legacyRead: measured(read),
    bootstrap: measured(root), legacyCheckout,
    allCounterPageResponseBytes: pages.reduce((sum, page) => sum + page.responseBytes, 0),
    maxPageResponseBytes: Math.max(...pages.map((page) => page.responseBytes)), pages, samples,
    localCheckoutMs: trials >= 20 ? { p50: p(0.5), p95: p(0.95) } : { observed: durations[0] } };
  results.measurements.push(row);
  await persist();
  console.log(JSON.stringify({ sales, catalog, lines, trials, bootstrap: row.bootstrap.responseBytes,
    maxPage: row.maxPageResponseBytes, legacyRead: row.legacyRead.responseBytes, checkout: row.samples[0].checkout.responseBytes,
    lookup: row.samples[0].lookup.responseBytes, timing: row.localCheckoutMs }));
}

const require = createRequire(import.meta.url);
let browser;
const authKey = 'synthetic-counter-key';
function userFixture(actor) {
  const now = Math.floor(Date.now() / 1000);
  const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const authBody = { sub: actor, user_id: actor, iat: now, exp: now + 3600, auth_time: now, email_verified: true,
    firebase: { sign_in_provider: 'password' } };
  const token = [encode({ alg: 'none' }), encode(authBody), 'fixture'].join('.');
  const email = `${actor}@qa.example.invalid`;
  return { uid: actor, email, emailVerified: true, isAnonymous: false, displayName: 'QA ' + actor,
    providerData: [{ uid: email, providerId: 'password', email, displayName: 'QA ' + actor }],
    stsTokenManager: { accessToken: token, refreshToken: 'synthetic-refresh', expirationTime: (now + 3600) * 1000 },
    apiKey: authKey, appName: '[DEFAULT]', createdAt: String(now * 1000), lastLoginAt: String(now * 1000) };
}

let active;
async function openCounter(actor = 'cashier', slug = '/pos', { viewport, language = 'en', displaySize = 'large', seedIdentity = true } = {}) {
  const context = await browser.newContext({ timezoneId: 'Asia/Colombo', viewport });
  active.contexts.push(context);
  const user = userFixture(actor);
  const authStorage = `firebase:authUser:${authKey}:[DEFAULT]`;
  await context.addInitScript(({ user, authStorage, language, displaySize, seedIdentity }) => {
    if (seedIdentity&&!localStorage.getItem(authStorage)) localStorage.setItem(authStorage, JSON.stringify(user));
    const prefKey = 'mobile-store-pos-preferences-v1';
    if (!localStorage.getItem(prefKey)) localStorage.setItem(prefKey, JSON.stringify({ schemaVersion: 1, language, displaySize }));
  }, { user, authStorage, language, displaySize, seedIdentity });
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.hostname === 'identitytoolkit.googleapis.com' && url.pathname.endsWith('/accounts:signInWithPassword')) {
      const form=route.request().postDataJSON();
      if(form.email!==user.email||form.password!=='local-qa-password') return route.fulfill({status:400,json:{error:{message:'INVALID_LOGIN_CREDENTIALS'}}});
      return route.fulfill({json:{localId:actor,email:user.email,displayName:user.displayName,registered:true,
        idToken:user.stsTokenManager.accessToken,refreshToken:user.stsTokenManager.refreshToken,expiresIn:'3600'}});
    }
    if (url.hostname === 'identitytoolkit.googleapis.com' && url.pathname.endsWith('/accounts:lookup')) {
      return route.fulfill({ json: { users: [{ localId: actor, email: user.email, emailVerified: true, displayName: user.displayName,
        providerUserInfo: [{ providerId: 'password', rawId: user.email, email: user.email }] }] } });
    }
    if (url.hostname === 'res.cloudinary.com' && url.pathname.startsWith('/qa-catalogue/image/upload/')) {
      return route.fulfill({contentType:'image/png',body:Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAAH0lEQVR4nGMQSQmgCmIYNWjUoIE3CACyBcIQjugp9gAAAABJRU5ErkJggg==','base64')});
    }
    return route.abort();
  });
  await context.tracing.start({ screenshots: true, snapshots: true });
  const page = await context.newPage();
  active.pages.push(page);
  page.setDefaultTimeout(8_000);
  page.on('pageerror', (error) => active.console.push(error.message));
  page.on('console', (entry) => {
    if (entry.type() === 'error' || entry.type() === 'warning') active.console.push(entry.text().slice(0, 300));
  });
  page.on('response', (res) => {
    const req = res.request();
    if (new URL(res.url()).pathname === '/api/atlas') active.network.push({
      action: req.headers()['x-atlas-action'], status: res.status(), requestBytes: req.postDataBuffer()?.length ?? 0,
    });
  });
  await page.goto(origin + slug);
  return page;
}

const button = (page, name) => page.getByRole('button', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const tableRow = (page, value) => page.getByRole('row').filter({ hasText: value });
const waitCounter = (page) => heading(page, 'Point of Sale').waitFor();
async function add(page, barcode = '2026121500012') {
  const scan = page.getByRole('textbox', { name: 'Scan barcode or search products' });
  await scan.fill(barcode);
  await scan.press('Enter');
}
async function pay(page, method = 'Cash') {
  await page.locator('.checkout-button:visible').click();
  if (method !== 'Cash') await button(page, method).click();
  if (method === 'Credit') {
    await page.getByRole('combobox', { name: 'Customer' }).selectOption('qa-customer-credit');
    await page.getByLabel('Amount received (LKR)').fill('500');
  }
  await button(page, 'Complete sale').click();
}

async function checkCase(id, body) {
  active = { id, contexts: [], pages: [], console: [], network: [] };
  const start = performance.now();
  try {
    await body();
    active.status = 'PASS';
  } catch (error) {
    active.status = 'FAIL';
    active.error = error.message.split('\n').slice(0, 6).join(' ');
    console.error(id, active.error);
  } finally {
    for (const [index, page] of active.pages.entries()) {
      await page.screenshot({ path: resolve(report, 'screenshots', `${id}-${index + 1}-${active.status.toLowerCase()}.png`), timeout: 4000 }).catch(() => {});
    }
    for (const [index, context] of active.contexts.entries()) {
      await context.tracing.stop({ path: resolve(report, 'traces', `${id}-${index + 1}.zip`) }).catch(() => {});
      await context.close();
    }
    const { contexts: _contexts, pages: _pages, ...result } = active;
    results.cases.push({ ...result, durationMs: Math.round(performance.now() - start) });
    await persist();
    console.log(id, result.status);
  }
}

async function launchBrowser() {
  const { chromium } = require(process.env.POS_QA_PLAYWRIGHT || 'playwright');
  const headed = process.env.POS_QA_HEADED === '1';
  browser = await chromium.launch({ headless: !headed, args: ['--no-sandbox', '--disable-background-networking'] });
  results.chromium = browser.version();
  results.headed = headed;
  results.workers = 1;
}

async function browserTests() {
  await launchBrowser();
  await checkCase('A01-cash-readback', async () => {
    const fixture = counterFixture({ sales: 100 });
    reset(fixture);
    const page = await openCounter('cashier');
    await waitCounter(page);
    await add(page);
    await pay(page);
    await heading(page, 'Sale completed').waitFor();
    const invoice = await page.getByRole('dialog').locator('p strong').first().innerText();
    assert.equal(backend.documents.get('payments').size, fixture.payments.length + 1);
    assert.equal(backend.documents.get('products').get('qa-cable').record.stock, fixture.products[0].stock - 1);
    assert.ok(!active.network.some(({ action }) => action === 'read'));
    const readback = await openCounter('manager', '/invoices');
    await tableRow(readback, invoice).waitFor();
    await tableRow(readback, invoice).getByRole('button', { name: 'Reprint' }).click();
    await heading(readback, invoice).waitFor();
  });
  await checkCase('A02-card-concurrent-imei', async () => {
    const fixture = counterFixture();
    reset(fixture);
    const first = await openCounter('cashier');
    const second = await openCounter('manager');
    await Promise.all([waitCounter(first), waitCounter(second)]);
    const unit = fixture.stockUnits.find(({ status }) => status === 'In stock');
    for (const page of [first, second]) {
      await add(page, '2026121500029');
      await page.locator('.picker-unit').filter({ hasText: unit.imei }).click();
    }
    await Promise.all([pay(first, 'Card'), pay(second, 'Card')]);
    await Promise.race([heading(first, 'Sale completed').waitFor(), heading(second, 'Sale completed').waitFor()]);
    const stale = async (page) => {
      await page.locator('.atlas-status [role="alert"]').getByText('Another device changed the data.', { exact: false }).waitFor();
      return page;
    };
    const stalePage = await Promise.any([stale(first), stale(second)]);
    await button(stalePage, 'Reload Atlas records').click();
    await stalePage.locator('.pos-error').getByText('Stock changed or the item is unavailable.', { exact: false }).waitFor();
    assert.equal(backend.documents.get('stock_units').get(unit.id).record.status, 'Sold');
    assert.equal(backend.documents.get('sales').size, fixture.sales.length + 1);
  });
  await checkCase('A03-credit-cashier-authorization', async () => {
    const fixture = counterFixture();
    reset(fixture);
    const page = await openCounter('cashier', '/reports');
    await waitCounter(page);
    assert.equal(new URL(page.url()).pathname, '/pos');
    assert.equal(await page.locator('#workspace-navigation a[href="/reports"]').count(), 0);
    await add(page);
    await pay(page, 'Credit');
    await heading(page, 'Sale completed').waitFor();
    const original = fixture.customers.find(({ id }) => id === 'qa-customer-credit');
    assert.equal(Number(backend.documents.get('customers').get(original.id).record.outstanding.toString()), original.outstanding + 1000);
    assert.ok(!active.network.some(({ action }) => action === 'read'));
  });
  for (const phase of ['before', 'after']) await checkCase(`A04-loss-${phase}-commit`, async () => {
    const fixture = counterFixture();
    reset(fixture);
    const page = await openCounter();
    await waitCounter(page);
    const requests = [];
    await page.route('**/api/atlas', async (route) => {
      const req = route.request();
      if (req.headers()['x-atlas-action'] !== prefix + 'checkout') return route.fallback();
      requests.push(req.postDataJSON());
      if (requests.length > 1) return route.fallback();
      if (phase === 'after') assert.equal((await route.fetch()).status(), 200);
      return route.abort('failed');
    });
    await add(page);
    await pay(page);
    await page.locator('.atlas-status [role="alert"]').getByText('Atlas is unavailable.', { exact: false }).waitFor();
    assert.equal(backend.documents.get('sales').size, fixture.sales.length + Number(phase === 'after'));
    await button(page, 'Reload Atlas records').click();
    await page.locator('.atlas-status [role="status"]').getByText('Atlas records loaded', { exact: true }).waitFor();
    if (phase === 'after') {
      await button(page, 'Close checkout').click();
      await button(page, 'Check previous checkout').click();
    } else {
      await button(page, 'Complete sale').click();
      assert.equal(await page.waitForFunction(() => Boolean(document.querySelector('.sale-success'))).then(() => true), true);
      assert.equal(requests[0].key, requests[1].key);
    }
    await heading(page, 'Sale completed').waitFor();
    assert.equal(backend.documents.get('sales').size, fixture.sales.length + 1);
    assert.equal(backend.documents.get('checkout_requests').size, 1);
  });
  await checkCase('A05-unsupported-server', async () => {
    reset(counterFixture(), { onlyLegacy: true });
    const page = await openCounter();
    await page.getByRole('alert').getByText('The POS server version does not match this app.', { exact: false }).waitFor();
    assert.ok(!active.network.some(({ action }) => action === 'read' || action?.includes('checkout')));
    assert.equal(backend.documents.get('checkout_requests').size, 0);
  });
  await checkCase('A06-owner-dashboard-and-counter-transition', async () => {
    const fixture = counterFixture();
    reset(fixture);
    const page = await openCounter('owner', '/');
    await page.getByRole('heading', { name: /QA Counter Only overview/i }).waitFor();
    assert.ok(active.network.some(({ action }) => action === 'read'));
    const nav = page.locator('#workspace-navigation a[href="/pos"]:visible').first();
    await nav.click();
    await waitCounter(page);
    const before = active.network.filter(({ action }) => action === 'read').length;
    await button(page, 'Reload Atlas records').click();
    await page.locator('.atlas-status [role="status"]').getByText('Atlas records loaded', { exact: true }).waitFor();
    assert.equal(active.network.filter(({ action }) => action === 'read').length, before);
    assert.ok(active.network.filter(({ action }) => action === prefix + 'bootstrap').length >= 2);
  });
  await checkCase('A07-owner-volume-counter', async () => {
    const fixture = counterFixture({ sales: 32400, catalog: 50 });
    reset(fixture);
    const start = performance.now();
    const page = await openCounter('owner');
    await waitCounter(page);
    const ready = performance.now();
    const cdp = await page.context().newCDPSession(page);
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    assert.match(await page.locator('.pos-today').innerText(), /32402 saved sales/i);
    const search = page.getByRole('textbox', { name: 'Scan barcode or search products' });
    await search.fill('QA Product 49');
    await page.getByRole('button', { name: /^QA Product 49 / }).waitFor();
    const searchDone = performance.now();
    await add(page);
    await pay(page);
    await heading(page, 'Sale completed').waitFor();
    assert.equal(backend.documents.get('sales').size, 32403);
    assert.ok(!active.network.some(({ action }) => action === 'read'));
    active.measurement = { openAndReadyMs: Math.round(ready - start), searchMs: Math.round(searchDone - ready),
      readyJsHeapMiB: Math.round(usedSize / 1024 ** 2 * 10) / 10 };
  });
  if (results.cases.some(({ status }) => status === 'FAIL')) process.exitCode = 1;
}

const history = 'history:v1:';
const invoiceSearch = (page) => page.getByRole('textbox', { name: 'Search invoice, customer or IMEI' });
const salesRows = (page) => page.locator('.table-panel tbody tr');
const noFullRead = () => assert.ok(!active.network.some(({ action }) => action === 'read' || action === prefix + 'page'));
const readyInvoices = async (page) => {
  await heading(page, 'Invoices').waitFor();
  await salesRows(page).first().waitFor();
};
async function rowIds(page) { return salesRows(page).locator('td:first-child').allTextContents(); }

async function historyBrowser() {
  await launchBrowser();
  for (const size of [32400, 54000]) await checkCase('B-volume-' + size, async () => {
    reset(historyFixture({ sales: size }));
    const start = performance.now();
    const page = await openCounter('owner', '/invoices');
    await readyInvoices(page);
    const ready = performance.now();
    const cdp = await page.context().newCDPSession(page);
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    const first = await rowIds(page);
    assert.equal(first.length, 30);
    const nextStart = performance.now();
    await button(page, 'Next page').press('Enter');
    await salesRows(page).first().waitFor();
    const second = await rowIds(page);
    assert.equal(second.length, 30);
    assert.ok(second.every((id) => !first.includes(id)));
    const nextMs = performance.now() - nextStart;
    await button(page, 'Previous page').click();
    await salesRows(page).first().waitFor();
    assert.deepEqual(await rowIds(page), first);
    if (size === 32400) {
      const head = await api(prefix + 'bootstrap');
      const added = await api(prefix + 'checkout', {
        key: randomUUID(), revision: head.data.revision, lines: [{ productId: 'qa-cable', quantity: 1 }],
        method: 'Cash', customerId: '', paid: 1500, discount: 0,
      });
      assert.equal(added.status, 200);
      await button(page, 'Next page').click();
      await page.getByRole('alert').filter({ hasText: 'History changed.' }).waitFor();
      await button(page, 'Retry').click();
      await tableRow(page, added.data.sale.invoiceNumber).waitFor();
      assert.equal((await rowIds(page))[0], added.data.sale.invoiceNumber);
      active.historyRestart = true;
    }
    await page.getByLabel('From date').fill('2024-02-29');
    const dateResponse = page.waitForResponse((response) => {
      const req = response.request();
      return req.headers()['x-atlas-action'] === history + 'sales' && req.postDataJSON().to === '2024-02-29';
    });
    await page.getByLabel('To date').fill('2024-02-29');
    const dated = await (await dateResponse).json();
    assert.ok(dated.records.length && dated.records.every(({ soldAt }) =>
      Date.parse(soldAt) >= Date.parse('2024-02-29T00:00:00+05:30') && Date.parse(soldAt) < Date.parse('2024-03-01T00:00:00+05:30')));
    await tableRow(page, 'INV-20240229-003').waitFor();
    await page.getByLabel('Exact invoice number').fill('INV-20240229-003');
    const receiptStart = performance.now();
    await button(page, 'Open invoice').click();
    await heading(page, 'INV-20240229-003').waitFor();
    assert.match(await page.locator('.invoice-item-preview').innerText(), /QA-HISTORY-SERIAL-99/);
    noFullRead();
    active.measurement = { openMs: Math.round(ready - start), nextPageMs: Math.round(nextMs),
      invoiceOpenMs: Math.round(performance.now() - receiptStart), initialJsHeapMiB: Math.round(usedSize / 1024 ** 2 * 10) / 10 };
  });
  await checkCase('B-payment-and-customer', async () => {
    reset(historyFixture({ sales: 100 }));
    const page = await openCounter('manager', '/invoices');
    await readyInvoices(page);
    await page.getByText('Customer and device lookup', { exact: true }).click();
    await page.getByRole('textbox', { name: 'Find customer', exact: true }).fill('வாடிக்கையாளர்');
    await page.getByRole('button', { name: /QA Credit வாடிக்கையாளர்/ }).click();
    await button(page, 'Payment history').click();
    await page.getByLabel('From date').fill('2024-02-29');
    await page.getByLabel('To date').fill('2024-03-01');
    const repayment = tableRow(page, 'qa-historical-repayment');
    await repayment.waitFor();
    assert.match(await repayment.innerText(), /600/);
    const payment = tableRow(page, 'qa-historical-payment-credit');
    await button(payment, 'Open invoice').click();
    await heading(page, 'INV-20240229-003').waitFor();
    await button(page, 'View invoice payments').click();
    await payment.waitFor();
    assert.equal(await repayment.count(), 0);
    noFullRead();
  });
  await checkCase('B-stock-imei-and-serial', async () => {
    reset(historyFixture());
    const page = await openCounter('manager', '/invoices');
    await readyInvoices(page);
    await page.getByText('Customer and device lookup', { exact: true }).click();
    const field = page.getByRole('textbox', { name: 'Find IMEI or serial number', exact: true });
    await field.fill('990000000000001');
    await page.getByRole('button', { name: /990000000000001.*In stock/i }).waitFor();
    await field.fill('unknown-qa');
    await page.getByText('No matching devices.', { exact: true }).waitFor();
    await field.fill('qa-history-serial-99');
    await page.getByRole('button', { name: /QA-HISTORY-SERIAL-99.*Sold/i }).click();
    await tableRow(page, 'INV-20240229-003').waitFor();
    assert.deepEqual(await rowIds(page), ['INV-20240229-003']);
    noFullRead();
  });
  await checkCase('B-role-and-legacy-server', async () => {
    reset(historyFixture());
    const page = await openCounter('cashier', '/invoices');
    await readyInvoices(page);
    assert.equal(await button(page, 'Payment history').count(), 0);
    assert.equal(await page.getByText('Customer and device lookup', { exact: true }).count(), 0);
    const statuses = await page.evaluate(async () => Promise.all(['payments','customers','units'].map(async (mode) => {
      const key = 'firebase:authUser:synthetic-counter-key:[DEFAULT]';
      const token = JSON.parse(localStorage.getItem(key)).stsTokenManager.accessToken;
      const res = await fetch('/api/atlas', { method: 'POST', body: '{}', headers: {
        'content-type': 'application/json', 'x-atlas-action': 'history:v1:' + mode, Authorization: 'Bearer ' + token,
      } });
      return res.status;
    })));
    assert.deepEqual(statuses, [403,403,403]);
    noFullRead();
    reset(historyFixture(), { noHistory: true });
    const incompatible = await openCounter('manager', '/invoices');
    await incompatible.getByRole('alert').filter({ hasText: 'The POS server version does not match this app.' }).waitFor();
    noFullRead();
  });
  await checkCase('B-search-race-and-retry', async () => {
    reset(historyFixture());
    const page = await openCounter('cashier', '/invoices');
    await readyInvoices(page);
    await page.route('**/api/atlas', async (route) => {
      const req = route.request();
      if (req.headers()['x-atlas-action'] !== history + 'sales') return route.fallback();
      const search = req.postDataJSON().query;
      if (search === 'unavailable') return route.abort('failed');
      if (search === 'INV-20240229-003') {
        const response = await route.fetch();
        await new Promise((done) => setTimeout(done, 600));
        return route.fulfill({ response }).catch(() => {});
      }
      return route.fallback();
    });
    const search = invoiceSearch(page);
    const pending = page.waitForRequest((req) => req.headers()['x-atlas-action'] === history + 'sales' && req.postDataJSON().query === 'INV-20240229-003');
    await search.fill('INV-20240229-003');
    await pending;
    await search.fill('INV-20240301-001');
    await tableRow(page, 'INV-20240301-001').waitFor();
    await new Promise((done) => setTimeout(done, 650));
    assert.deepEqual(await rowIds(page), ['INV-20240301-001']);
    await search.fill('unavailable');
    await page.getByRole('alert').filter({ hasText: 'Atlas is unavailable.' }).waitFor();
    await page.unroute('**/api/atlas');
    await button(page, 'Retry').click();
    await page.getByText('No invoices match your search.', { exact: true }).waitFor();
    noFullRead();
  });
  await checkCase('B-responsive-tamil', async () => {
    reset(historyFixture({ sales: 40 }));
    const page = await openCounter('owner', '/invoices', { viewport: { width: 320, height: 900 }, language: 'ta', displaySize: 'extra-large' });
    await salesRows(page).first().waitFor();
    assert.equal(await page.locator('html').getAttribute('lang'), 'ta-LK');
    assert.match(await page.locator('.history-pagination').innerText(), /அடுத்த பக்கம்/);
    const viewports = [];
    for (const width of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const size = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      assert.ok(size.document <= size.viewport + 1, JSON.stringify(size));
      viewports.push(size);
    }
    const extraScales = [];
    for (const displaySize of ['normal', 'large']) {
      await page.setViewportSize({ width: 320, height: 900 });
      await page.evaluate((value) => {
        const key = 'mobile-store-pos-preferences-v1';
        localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), displaySize: value }));
      }, displaySize);
      await page.reload();
      await salesRows(page).first().waitFor();
      const size = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      assert.ok(size.document <= size.viewport + 1, JSON.stringify(size));
      extraScales.push({ displaySize, ...size });
    }
    active.measurement = { viewports, extraScales, displaySize: '130%', locale: 'ta-LK' };
    noFullRead();
  });
  await checkCase('B-historical-print', async () => {
    const fixture = historyFixture();
    const large = fixture.sales.find((sale) => sale.id === 'qa-historical-credit');
    fixture.sales.push({ ...large, id: 'qa-large-receipt', invoiceNumber: 'QA-LARGE-RECEIPT',
      items: Array.from({ length: 40 }, () => ({ ...large.items[0], unitPrice: 650, lineTotal: 650 })),
      subtotal: 26000, discount: 0 });
    reset(fixture);
    for (const language of ['en', 'ta']) {
      const page = await openCounter('manager', '/invoices', { language });
      await tableRow(page, 'INV-20240229-003').waitFor();
      await tableRow(page, 'INV-20240229-003').getByRole('button').click();
      await heading(page, 'INV-20240229-003').waitFor();
      await page.evaluate(() => { window.print = () => { window.qaPrintCalled = true; }; });
      await page.getByRole('dialog').locator('.primary-button').click();
      assert.equal(await page.evaluate(() => window.qaPrintCalled), true);
      const printed = page.locator('.print-invoice');
      assert.match(await printed.textContent(), /26,000/);
      assert.match(await printed.textContent(), /25,000/);
      assert.match(await printed.textContent(), /1,000/);
      assert.match(await printed.textContent(), /QA-HISTORY-SERIAL-99/);
      for (const width of [58,80]) {
        await page.emulateMedia({ media: 'print' });
        await page.pdf({ path: resolve(report, 'receipts', `history-${language}-${width}.pdf`),
          width: width + 'mm', height: '176mm', printBackground: true, margin: { left: '0mm', right: '0mm', top: '0mm', bottom: '0mm' } });
      }
      await page.emulateMedia({ media: 'screen' });
      if (language === 'en') {
        await button(page, 'Close invoice preview').click();
        for (const id of ['INV-20261215-001', 'INV-20240301-001', 'QA-LARGE-RECEIPT']) {
          const match = tableRow(page, id);
          await button(match, 'Reprint').click();
          await heading(page, id).waitFor();
          const content = page.locator('.print-invoice');
          assert.equal(await content.locator('tbody tr').count(), id === 'QA-LARGE-RECEIPT' ? 40 : 1);
          assert.match(await content.textContent(), id === 'INV-20240301-001' ? /Card/ : id === 'INV-20261215-001' ? /Cash/ : /26,000/);
          await page.emulateMedia({ media: 'print' });
          await page.pdf({ path: resolve(report, 'receipts', `history-${id}.pdf`), width: '80mm', height: '176mm' });
          await page.emulateMedia({ media: 'screen' });
          await button(page, 'Close invoice preview').click();
        }
      }
    }
    noFullRead();
  });
  if (results.cases.some(({ status }) => status === 'FAIL')) process.exitCode = 1;
}

async function financeBrowser() {
  await launchBrowser();
  await checkCase('finance-owner-bounded', async () => {
    const fixture = counterFixture({ sales: 300 });
    const day = new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Colombo' }).format(new Date());
    fixture.incomes = Array.from({ length:12 }, (_, index) => ({
      id:'fixture-income-'+index, date:day, amount:25, paymentMethod:'Cash', category:'Test income',
      description:'QA hosted fixture '+index,
    }));
    reset(fixture);
    const page = await openCounter('owner','/finance');
    await heading(page,'Finance').waitFor();
    await page.getByText('Atlas records',{ exact:true }).waitFor();
    await page.getByText('Page 1 of 2 · 12 matching',{ exact:true }).waitFor();
    await button(page,'Add expense').click();
    const form = page.getByRole('dialog');
    await form.getByLabel('Description').fill('QA loopback expense');
    await form.getByLabel('Transaction reference').fill('LOOPBACK-ONLY');
    await form.getByLabel('Amount (LKR)').fill('75');
    await button(form,'Save').click();
    await form.waitFor({ state:'hidden' });
    await page.getByText('Page 1 of 2 · 13 matching',{ exact:true }).waitFor();
    await page.getByRole('searchbox').fill('LOOPBACK-ONLY');
    const row = tableRow(page,'LOOPBACK-ONLY');
    await button(row,'Edit').click();
    await form.getByLabel('Description').fill('QA edited loopback expense');
    await button(form,'Save').click();
    await form.waitFor({ state:'hidden' });
    await page.reload();
    await page.getByRole('searchbox').fill('LOOPBACK-ONLY');
    await row.getByText('QA edited loopback expense',{ exact:true }).waitFor();
    const actions = active.network.map(({ action }) => action);
    for (const action of ['finance:v1:session','finance:v1:page','finance:v1:create','finance:v1:edit']) assert.ok(actions.includes(action));
    assert.ok(actions.every((action) => action === 'account:session' || action.startsWith('finance:v1:')));
    assert.ok(active.network.every(({status})=>status === 200));
    assert.ok(!active.console.some((message)=>/Uncaught|TypeError|ReferenceError/.test(message)));
    const documents = [...backend.documents.get('expenses').values()];
    const posted = documents.find(({ record })=>record.reference==='LOOPBACK-ONLY').record;
    assert.equal(Number(posted.amount.toString()),75);
    assert.equal(backend.documents.get('sales').size,fixture.sales.length);
  });
  await checkCase('finance-manager-blocked', async () => {
    reset(counterFixture());
    const page = await openCounter('manager','/finance');
    await page.waitForURL(origin+'/');
    const response = await api('finance:v1:session',{},'manager');
    assert.equal(response.status,403);
    assert.ok(active.network.every(({action})=>!action.startsWith('finance:v1:')));
  });
  if (results.cases.some(({status})=>status==='FAIL')) process.exitCode=1;
}

function catalogueFixture() {
  const snapshot = counterFixture({catalog:24});
  snapshot.categories.find(({id})=>id==='qa-phones').en='New Phones';
  snapshot.categories.push(
    {id:'qa-samsung',en:'Samsung',ta:'சாம்சங்',parentId:'qa-phones',order:3,active:true},
    {id:'qa-vivo',en:'Vivo',ta:'விவோ',parentId:'qa-phones',order:4,active:true},
    {id:'qa-empty',en:'Honor',ta:'ஹானர்',parentId:'qa-phones',order:5,active:true},
  );
  const phone = snapshot.products.find(({id})=>id==='qa-phone');
  Object.assign(phone,{name:'QA Samsung legacy phone',model:'A55'});
  snapshot.products.push({...phone,id:'qa-vivo-phone',name:'QA Vivo Y28',category:'qa-vivo',model:'Y28',sku:'QA-VIVO',barcode:'990004000001',stock:0});
  return snapshot;
}

async function catalogueBefore() {
  await launchBrowser();
  reset(catalogueFixture());
  await checkCase('before-parent-only-samsung',async()=>{
    const page=await openCounter('owner','/products',{viewport:{width:1440,height:1000}});
    await button(page,'New Phones').click();
    await page.getByText('QA Samsung legacy phone',{exact:true}).waitFor();
    await button(page,'Samsung').click();
    await page.getByText('No products match this search.',{exact:true}).waitFor();
    await button(page,'Add product').click();
    assert.equal(await page.getByRole('dialog').getByRole('combobox').first().inputValue(),'qa-accessories');
    await page.keyboard.press('Escape');
  });
  if (results.cases.some(({status})=>status==='FAIL')) process.exitCode=1;
}

async function catalogueBrowser() {
  await launchBrowser();
  const fixture=catalogueFixture();
  fixture.products[1].imageId='qa-catalogue-image';
  const publicId='gunam-mobile/products/'+'a'.repeat(64);
  fixture.products[1].minimumPrice=21000;
  fixture.media.push({id:'qa-catalogue-image',storageKey:'qa-catalogue-image',storageProvider:'hybrid',purpose:'product',
    secureUrl:'https://res.cloudinary.com/qa-catalogue/image/upload/v1/'+publicId+'.png',cloudinaryPublicId:publicId,
    fileName:'qa-image.png',mimeType:'image/png',size:77,createdAt:'2026-12-16T00:00:00.000Z',updatedAt:'2026-12-16T00:00:00.000Z',syncStatus:'synced'});
  reset(fixture);
  await checkCase('after-category-filtering-editor',async()=>{
    const page=await openCounter('owner','/products',{viewport:{width:1440,height:1000}});
    await page.getByRole('button',{name:/^New Phones/}).click();
    await page.getByText('QA Samsung legacy phone',{exact:true}).waitFor();
    await page.getByRole('button',{name:/^Samsung/}).click();
    await page.getByText('No products in this subcategory.',{exact:true}).waitFor();
    await page.screenshot({path:resolve(report,'screenshots','after-empty-samsung.png')});
    await button(page,'Add product').click();
    const form=page.getByRole('dialog');
    const selects=form.locator('select');
    assert.equal(await selects.nth(0).inputValue(),'qa-phones');
    assert.equal(await selects.nth(1).inputValue(),'qa-samsung');
    await form.getByLabel('Name',{exact:true}).fill('QA Samsung Galaxy A16');
    await form.getByLabel('Model',{exact:true}).fill('A16');
    await form.getByLabel('SKU',{exact:true}).fill('QA-SAM-A16');
    await form.getByLabel('Barcode',{exact:true}).fill('9000000000008');
    await form.getByLabel('Cash selling price',{exact:true}).fill('45000');
    const created=page.waitForResponse((res)=>res.request().headers()['x-atlas-action']==='workspace:v1:save');
    await button(form,'Save').click();
    const writeResult=await created;
    assert.equal(writeResult.status(),200,await writeResult.text());
    await page.getByText('QA Samsung Galaxy A16',{exact:true}).waitFor();
    await page.screenshot({path:resolve(report,'screenshots','after-samsung-assignment.png')});
    await button(page,'Edit QA Samsung Galaxy A16').click();
    await selects.nth(1).selectOption('qa-vivo');
    await button(form,'Save').click();
    await form.waitFor({state:'hidden'});
    await page.getByText('No products in this subcategory.',{exact:true}).waitFor();
    await page.getByRole('button',{name:/^Vivo/}).click();
    await page.getByText('QA Samsung Galaxy A16',{exact:true}).waitFor();
    await page.getByText('QA Vivo Y28',{exact:true}).waitFor();
    const search=page.getByRole('searchbox',{name:/search products/i});
    await search.fill('9000000000008');
    await page.getByText('1 product',{exact:true}).waitFor();
    await search.fill('does not exist');
    await page.getByText('No products match this search.',{exact:true}).waitFor();
    await button(page,'Clear filters').click();
    assert.equal(await search.inputValue(),'');
    await page.getByLabel('Products per page').selectOption('10');
    await button(page,'Next page').click();
    await page.getByText('Page 2 of 3',{exact:true}).waitFor();
    await page.getByLabel('Products per page').selectOption('25');
    await page.getByText('Page 1 of 2',{exact:true}).waitFor();
    assert.ok(active.network.every(({action})=>action!=='read' && action!=='save'));
    assert.equal(backend.documents.get('stock_units').size,2);
    assert.ok(!active.console.some((error)=>/TypeError|ReferenceError|Uncaught/.test(error)));
  });

  await checkCase('grid-details-image-zoom-and-imei',async()=>{
    const page=await openCounter('owner','/products',{viewport:{width:1024,height:850}});
    const search=page.getByRole('searchbox',{name:/search products/i});
    await search.fill('990000000000001');
    await page.getByText('QA Samsung legacy phone',{exact:true}).waitFor();
    await button(page,'Grid').click();
    const thumb=page.locator('.catalogue-card-image img');
    await thumb.waitFor();
    assert.match(await thumb.getAttribute('src'),/w_160,h_160/);
    await button(page,'View product QA Samsung legacy phone').click();
    const info=page.getByRole('dialog',{name:'QA Samsung legacy phone'});
    await info.getByText('Minimum selling price',{exact:true}).waitFor();
    await button(info,'Show devices').click();
    await info.getByText(/990000000000001/).waitFor();
    await page.screenshot({path:resolve(report,'screenshots','owner-product-detail.png')});
    await button(info,'Preview image of QA Samsung legacy phone').click();
    const viewer=page.locator('.product-image-dialog');
    await viewer.locator('img').waitFor();
    assert.match(await viewer.locator('img').getAttribute('src'),/w_1600,h_1600/);
    const plus=button(viewer,'Zoom in');
    await page.waitForFunction(()=>document.querySelector('.product-image-dialog [aria-label="Zoom in"]')?.getAttribute('aria-disabled')==='false');
    await plus.click();
    await viewer.getByText('150% zoom',{exact:true}).waitFor();
    await page.screenshot({path:resolve(report,'screenshots','product-image-zoom.png')});
    await page.keyboard.press('Escape');
    await info.waitFor();
    await page.keyboard.press('Escape');
    await button(page,'List').click();
    assert.equal(backend.documents.get('stock_units').size,2);
  });

  await checkCase('cashier-catalogue-and-tamil-mobile',async()=>{
    const profile=backend.documents.get('auth_profiles').get('cashier');
    profile.access={version:1,grants:['page.pos','pos.sell','page.products']};
    const page=await openCounter('cashier','/products',{viewport:{width:390,height:844},language:'ta'});
    await page.getByRole('heading',{name:'பொருட்கள்',exact:true}).waitFor();
    await page.locator('.catalogue-search input').fill('A55');
    await page.getByText('QA Samsung legacy phone',{exact:true}).waitFor();
    await page.locator('.period-switch button').nth(1).click();
    await page.locator('.catalogue-card button').last().click();
    const info=page.getByRole('dialog');
    await info.getByText('QA Samsung legacy phone',{exact:true}).waitFor();
    assert.doesNotMatch(await info.textContent(),/குறைந்தபட்ச விற்பனை விலை|கொள்முதல் செலவு|990000000000001/u);
    for (const width of [390,768,1440]) {
      await page.setViewportSize({width,height:900});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    }
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:resolve(report,'screenshots','cashier-tamil-mobile-detail.png')});
    await page.keyboard.press('Escape');
    await page.goto(origin+'/pos');
    await page.locator('.pos-search input').fill('2026121500012');
    await page.locator('.pos-search input').press('Enter');
    await page.locator('.cart-line').filter({hasText:'QA USB-C cable'}).waitFor();
    const repairer=await openCounter('repairer','/products',{viewport:{width:800,height:950}});
    await repairer.getByText('You do not have permission to view products.',{exact:true}).waitFor();
    assert.ok(!active.network.some(({status})=>status>=500));
  });
  if (results.cases.some(({status})=>status==='FAIL')) process.exitCode=1;
}

async function pricingBrowser() {
  await launchBrowser();
  const fixture = counterFixture();
  reset(fixture);
  await checkCase('owner-minimum-and-employee-limit',async () => {
    const owner = await openCounter('owner','/products',{viewport:{width:1440,height:960}});
    await button(owner,'Edit QA USB-C cable').click();
    const form = owner.getByRole('dialog');
    await form.getByLabel(/Minimum selling price/).fill('1425');
    await owner.screenshot({path:resolve(report,'screenshots','owner-minimum-editor.png')});
    const saved = owner.waitForResponse((res) => res.request().headers()['x-atlas-action'] === 'workspace:v1:save');
    await button(form,'Save').click();
    assert.equal((await saved).status(),200);
    await form.waitFor({state:'hidden'});
    await owner.goto(origin+'/users');
    await owner.getByLabel('Employee account',{exact:true}).selectOption('cashier');
    await owner.getByRole('checkbox',{name:'Allow total bill discount',exact:true}).check();
    await owner.getByRole('checkbox',{name:'Allow percentage discounts',exact:true}).check();
    await owner.getByRole('checkbox',{name:'Allow manual discount entry',exact:true}).check();
    await owner.getByLabel('Maximum employee discount (%)',{exact:true}).fill('7.5');
    await owner.getByLabel('Reason for change',{exact:true}).fill('Synthetic decimal checkout acceptance');
    owner.on('dialog',dialog => void dialog.accept());
    const response = owner.waitForResponse((res) => res.request().headers()['x-atlas-action'] === 'account:permissions');
    await button(owner,'Save permissions').click();
    assert.equal((await response).status(),200);
    await owner.getByRole('status').filter({hasText:'Permissions saved.'}).waitFor();
    assert.equal(Number(backend.documents.get('products').get('qa-cable').record.minimumPrice.toString()),1425);
    assert.equal(backend.documents.get('auth_profiles').get('cashier').discountPolicy.maximumBps,750);
  });
  if (results.cases.some(({status})=>status==='FAIL')) {process.exitCode=1;return;}
  await checkCase('cashier-decimal-and-floor',async () => {
    const page = await openCounter('cashier','/pos',{viewport:{width:1280,height:950}});
    await waitCounter(page);
    await add(page);
    await add(page);
    const amount=page.getByLabel('Discount percentage (%)',{exact:true});
    await amount.fill('7.5');
    await page.getByRole('alert').filter({hasText:'QA USB-C cable is below its minimum selling price.'}).waitFor();
    assert.equal(await page.locator('.checkout-button').isDisabled(),true);
    await page.screenshot({path:resolve(report,'screenshots','cashier-minimum-block.png'),fullPage:true});
    await amount.fill('3.75');
    await pay(page);
    await heading(page,'Sale completed').waitFor();
    const receipt = page.locator('.print-invoice');
    const sale = [...backend.documents.get('sales').values()].at(-1).record;
    assert.equal(Number(sale.total.toString()),2887.5);
    assert.equal(sale.pricing.billPercentBps,375);
    const words = await receipt.textContent();
    assert.match(words,/3\.75%/);
    assert.doesNotMatch(words,/minimum selling price|purchase cost|gross profit/i);
    await page.emulateMedia({media:'print'});
    await page.pdf({path:resolve(report,'receipts','discount-en-80mm.pdf'),width:'80mm',height:'150mm'});
    await page.emulateMedia({media:'screen'});
    await page.goto(origin+'/settings');
    await page.getByRole('combobox',{name:/^Language/}).selectOption('ta');
    await page.setViewportSize({width:390,height:844});
    await page.goto(origin+'/pos');
    const scan = page.locator('.pos-search input');
    await scan.fill('2026121500012');
    await scan.press('Enter');
    await page.getByLabel('தள்ளுபடி சதவீதம் (%)',{exact:true}).fill('2.5');
    const cashierPay = page.locator('.checkout-button');
    await cashierPay.scrollIntoViewIfNeeded();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.screenshot({path:resolve(report,'screenshots','cashier-tamil-mobile.png'),fullPage:true});
    await cashierPay.click();
    await page.getByRole('dialog').locator('footer .primary-button').click();
    await page.locator('.sale-success').waitFor();
    assert.match(await receipt.textContent(),/2\.5%/);
    await page.emulateMedia({media:'print'});
    await page.pdf({path:resolve(report,'receipts','discount-ta-58mm.pdf'),width:'58mm',height:'150mm'});
    assert.ok(!active.console.some((error)=>/TypeError|ReferenceError|Uncaught/.test(error)));
  });
  await checkCase('cashier-active-limit-refresh',async () => {
    const page = await openCounter('cashier','/pos',{viewport:{width:1024,height:920}});
    await waitCounter(page);
    await add(page);
    await page.getByLabel('Discount percentage (%)',{exact:true}).fill('3.75');
    await page.locator('.checkout-button:enabled').waitFor();
    const employee = backend.documents.get('auth_profiles').get('cashier');
    const changed = await api('account:permissions',{
      uid:'cashier', version:employee.access.version, grants:employee.access.grants,
      discountPolicy:{manual:true,maximumBps:200},reason:'Synthetic active-session limit reduction',
    });
    assert.equal(changed.status,200);
    const checked = page.waitForResponse((res) => res.request().headers()['x-atlas-action'] === 'account:session');
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    assert.equal((await (await checked).json()).discountPolicy.maximumBps,200);
    await page.getByText('Your cart is ready',{exact:true}).waitFor();
    await add(page);
    await page.getByLabel('Discount percentage (%)',{exact:true}).fill('3.75');
    await page.getByRole('alert').filter({hasText:'The combined discount exceeds your employee limit.'}).waitFor();
    assert.equal(await page.locator('.checkout-button').isDisabled(),true);
  });
  if (results.cases.some(({status})=>status==='FAIL')) process.exitCode=1;
}

async function purchaseBrowser() {
  await launchBrowser();
  const widths=[['A4','210mm','297mm'],['58 mm','58mm','150mm'],['80 mm','80mm','150mm']];
  const dialog=(page)=>page.getByRole('dialog').last();
  const fill=(page,label,value)=>dialog(page).getByLabel(label,{exact:true}).fill(value);
  const signIn=async(page)=>{
    await page.locator('input[type=email]').fill('owner@qa.example.invalid');
    await page.locator('input[type=password]').fill('local-qa-password');
    await button(page,'Sign in').click();
    await page.locator('.page-content h1').first().waitFor();
  };
  let purchaseId,supplierId,unitId,purchaseReference;
  await checkCase('purchase-owner-receive-and-pay',async()=>{
    const fixture=counterFixture();
    const phone=fixture.products.find(({id})=>id==='qa-phone');
    fixture.products.push({...phone,id:'qa-second-phone',name:'QA Second Model',sku:'QA-PHN-02',barcode:'2100000000011',stock:0});
    reset(fixture,{purchasePosting:true,recovery:true});
    const page=await openCounter('owner','/login',{viewport:{width:1440,height:1000},seedIdentity:false});
    await signIn(page);
    await page.getByRole('link',{name:'Suppliers',exact:true}).click();
    await page.waitForURL(origin+'/suppliers');
    await page.locator('#workspace-navigation a[href="/suppliers"][aria-current="page"]').waitFor({state:'attached'});
    page.on('dialog',(question)=>question.accept());
    await button(page,'New supplier').click();
    await button(dialog(page),'Save supplier').click();
    assert.equal(await dialog(page).locator('input[name="name"]:invalid').count(),1);
    assert.equal(backend.documents.get('suppliers').size,0);
    await fill(page,'Name','QA Browser Supplier');
    await fill(page,'Phone','0710008765');
    await dialog(page).getByLabel('Supplier type',{exact:true}).selectOption('Distributor');
    await button(dialog(page),'Save supplier').click();
    await tableRow(page,'QA Browser Supplier').waitFor();
    supplierId=(await api('purchase:v1:suppliers',{page:1,size:10})).data.records[0].id;
    await page.getByRole('link',{name:'Purchases',exact:true}).click();
    await button(page,'New purchase').click();
    await dialog(page).getByRole('option',{name:'QA Browser Supplier',exact:true}).waitFor({state:'attached'});
    await dialog(page).getByLabel('Supplier',{exact:true}).selectOption(supplierId);
    await fill(page,'Supplier invoice reference','QA-BROWSER-INV');
    await dialog(page).getByRole('option',{name:/QA Android handset/}).waitFor({state:'attached'});
    await dialog(page).getByLabel('Product',{exact:true}).selectOption('qa-phone');
    await fill(page,'Quantity','5');
    await fill(page,'Unit acquisition cost (LKR)','10000');
    await dialog(page).locator('textarea[name="devices-0"]').fill('880000000000001,881000000000001,QA-B-NEW,New,Black\n880000000000002,881000000000002,QA-B-USED,Used,Silver\n880000000000003,,QA-3,New\n880000000000004,,QA-4,New\n880000000000005,,QA-5,New');
    await button(dialog(page),'Add purchase line').click();
    const model=dialog(page).locator('fieldset').nth(1);
    await model.getByRole('option',{name:/QA Second Model/}).waitFor({state:'attached'});
    await model.getByLabel('Product',{exact:true}).selectOption('qa-second-phone');
    await model.getByLabel('Quantity',{exact:true}).fill('5');
    await model.getByLabel('Unit acquisition cost (LKR)',{exact:true}).fill('10000');
    await dialog(page).locator('textarea[name="devices-1"]').fill(Array.from({length:5},(_,i)=>String(884000000000001+i)).join('\n'));
    await button(dialog(page),'Add purchase line').click();
    const second=dialog(page).locator('fieldset').nth(2);
    await second.getByRole('option',{name:/QA USB-C cable/}).waitFor({state:'attached'});
    await second.getByLabel('Product',{exact:true}).selectOption('qa-cable');
    await second.getByLabel('Quantity',{exact:true}).fill('3');
    await second.getByLabel('Unit acquisition cost (LKR)',{exact:true}).fill('250');
    await dialog(page).getByLabel('Include an initial payment').check();
    await fill(page,'Payment amount (LKR)','2000');
    await fill(page,'Payment reference','QA-INITIAL-PAY');
    await button(dialog(page),'Save purchase draft').click();
    await button(dialog(page),'Confirm purchase').waitFor();
    assert.equal(backend.documents.get('stock_units').size,2);
    assert.equal(backend.documents.get('supplier_ledger').size,0);
    await button(dialog(page),'Confirm purchase').click();
    await button(dialog(page),'Verify ownership').waitFor();
    const rows=(await api('purchase:v1:list',{page:1,size:10})).data.records;
    assert.equal(rows.length,1);
    assert.equal(rows[0].status,'Confirmed');
    assert.equal(rows[0].total,10075000);
    assert.equal(rows[0].payable,9875000);
    assert.equal(backend.documents.get('products').get('qa-phone').record.stock,6);
    assert.equal(backend.documents.get('products').get('qa-second-phone').record.stock,5);
    assert.equal(backend.documents.get('products').get('qa-cable').record.stock,11);
    purchaseId=rows[0].id;purchaseReference=rows[0].reference;
    const purchase=(await api('purchase:v1:detail',{id:purchaseId})).data.record;
    unitId=purchase.lines[0].devices[1].unitId;
    assert.equal(backend.documents.get('stock_units').get(unitId).record.status,'Pending ownership');
    await page.screenshot({path:resolve(report,'screenshots','mixed-receipt.png')});
    await button(dialog(page),'Verify ownership').click();
    await fill(page,'NIC last four characters','1234');
    await fill(page,'Private evidence reference','QA-PRIVATE-ORIGINAL');
    await button(dialog(page),'Save').click();
    await button(dialog(page),'Record inspection').click();
    await dialog(page).getByLabel('Inspection decision',{exact:true}).selectOption('Passed');
    for(const check of ['Touchscreen','Camera','Audio','Charging','Network']) await dialog(page).getByLabel(check,{exact:true}).selectOption('Pass');
    await dialog(page).getByLabel('Activation lock',{exact:true}).selectOption('Clear');
    await fill(page,'Selling price (LKR)','18000');
    await fill(page,'Minimum selling price (LKR)','17500');
    const inspected=page.waitForResponse((response)=>response.request().headers()['x-atlas-action']==='purchase:v1:inspect');
    await button(dialog(page),'Save').click();
    assert.equal((await inspected).status(),200);
    assert.equal(backend.documents.get('stock_units').get(unitId).record.status,'In stock');
    await dialog(page).getByRole('link',{name:'Supplier payments',exact:true}).click();
    await button(page,'Record supplier payment').click();
    await dialog(page).getByText('Outstanding Rs. 98,750.00',{exact:true}).waitFor();
    assert.equal(await dialog(page).getByLabel('Related purchase',{exact:true}).inputValue(),purchaseId);
    await fill(page,'Payment amount (LKR)','5000');
    await fill(page,'Payment reference','QA-B-PAY-001');
    await button(dialog(page),'Record supplier payment').click();
    const paymentRow=tableRow(page,/SPV-/).filter({hasText:'5,000'});
    await button(paymentRow,'View payment').click();
    await dialog(page).getByText(/93,750/).waitFor();
    await button(dialog(page),'Print voucher').click();
    await dialog(page).getByText('QA-B-PAY-001',{exact:false}).waitFor();
    for(const [size,width,height] of widths) {
      await dialog(page).getByLabel('Paper size',{exact:true}).selectOption(size);
      await page.evaluate(()=>{window.print=()=>{document.body.dataset.qaPrinted='yes';};});
      await button(dialog(page),'Print').click();
      assert.equal(await page.locator('body').getAttribute('data-qa-printed'),'yes');
      await page.pdf({path:resolve(report,'receipts','supplier-voucher-'+size.replace(' ','')+'.pdf'),width,height,margin:{top:'2mm',bottom:'2mm',left:'2mm',right:'2mm'}});
    }
    await button(dialog(page),'Close').click();
    await button(paymentRow,'Print voucher').click();
    await dialog(page).getByText(/QA-B-PAY-001/).waitFor();
    assert.equal(backend.documents.get('supplier_ledger').size,3);
    await button(dialog(page),'Close').click();
    await page.getByRole('link',{name:'Supplier statements',exact:true}).click();
    await page.getByLabel('Supplier',{exact:true}).selectOption(supplierId);
    await button(page,'Generate statement').click();
    await button(page,'Print statement').click();
    await dialog(page).getByText('Closing outstanding balance',{exact:false}).waitFor();
    assert.match(await dialog(page).innerText(),/93,750/);
    await page.pdf({path:resolve(report,'receipts','supplier-statement-A4.pdf'),format:'A4'});
    await page.goto(origin+'/backup');
    const downloaded=page.waitForEvent('download',{timeout:15000});
    await button(page,'Download backup').click();
    const file=await downloaded;
    const recovery=JSON.parse(await readFile(await file.path(),'utf8'));
    assert.equal(recovery.archive.format,'gunam-atlas-v1');
    assert.ok(recovery.archive.payload.length>100);
    assert.doesNotMatch(JSON.stringify(recovery),/QA-PRIVATE-ORIGINAL|QA Browser Supplier/);
    active.measurement={encryptedDownload:true,purchaseTotal:100750,outstanding:93750,usedRelease:'In stock',voucherPrintLayouts:widths.map(([name])=>name)};
  });
  await checkCase('purchase-return-and-tamil-mobile',async()=>{
    assert.ok(purchaseId&&supplierId);
    const page=await openCounter('owner','/supplier-returns?supplier='+supplierId+'&purchase='+purchaseId,{viewport:{width:1024,height:900}});
    page.on('dialog',(question)=>question.accept());
    await button(page,'New supplier return').click();
    await dialog(page).getByLabel('Return quantity · QA USB-C cable',{exact:true}).fill('1');
    await fill(page,'Reason','QA open box');
    await fill(page,'Defect or condition','Damaged retail packaging');
    await dialog(page).getByLabel('Requested resolution',{exact:true}).selectOption('Credit');
    await button(dialog(page),'Save return draft').click();
    await button(page,'View').click();
    assert.equal(backend.documents.get('products').get('qa-cable').record.stock,11);
    await button(dialog(page),'Submit for approval').click();
    await button(page,'View').click();
    assert.equal(backend.documents.get('products').get('qa-cable').record.stock,11);
    await button(dialog(page),'Approve return').click();
    await fill(page,'Reason','Verified quantity');
    const approved=page.waitForResponse((response)=>response.request().headers()['x-atlas-action']==='purchase:v1:approve-return');
    await button(dialog(page),'Save').click();
    assert.equal((await approved).status(),200);
    assert.equal(backend.documents.get('products').get('qa-cable').record.stock,10);
    await button(page,'View').click();
    await button(dialog(page),'Record dispatch').click();
    await fill(page,'Reference','QA-B-DISPATCH');
    await fill(page,'Dispatch details','Packed and sent');
    await button(dialog(page),'Save').click();
    await button(page,'View').click();
    await button(dialog(page),'Record supplier resolution').click();
    await dialog(page).getByLabel('Supplier resolution',{exact:true}).selectOption('Credit');
    await fill(page,'Reason','Supplier accepted');
    await fill(page,'Supplier response reference','QA-B-CREDIT');
    await fill(page,'Refund or credit amount (LKR)','250');
    await button(dialog(page),'Save').click();
    const browserTa=await openCounter('owner','/supplier-statements?supplier='+supplierId,{viewport:{width:390,height:850},language:'ta',displaySize:'extra-large'});
    await browserTa.locator('.purchasing table tbody tr').last().waitFor();
    assert.doesNotMatch(await browserTa.locator('h1').innerText(),/Supplier statements/);
    assert.match(await browserTa.locator('.purchasing').innerText(),/93,500/);
    await button(browserTa,'அறிக்கையை அச்சிடு').click();
    await heading(browserTa,'வழங்குநர் கணக்கு அறிக்கை').waitFor();
    await browserTa.pdf({path:resolve(report,'receipts','supplier-statement-tamil-A4.pdf'),format:'A4'});
    assert.ok(await browserTa.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const cashier=await openCounter('cashier','/purchases');
    await heading(cashier,'Point of Sale').waitFor();
    assert.equal((await api('purchase:v1:list',{page:1,size:10},'cashier')).status,403);
    active.measurement={supplierCredit:250,outstanding:93500,tamilViewport:390,roleDenied:'cashier'};
  });
  await checkCase('purchase-used-device-secondary-imei-checkout',async()=>{
    assert.ok(unitId);
    const page=await openCounter('owner','/pos',{viewport:{width:1180,height:900}});
    await waitCounter(page);
    await add(page,'881000000000002');
    const cart=page.locator('.cart-panel');
    await cart.getByText('QA Android handset',{exact:true}).waitFor();
    assert.match(await cart.innerText(),/18,000/);
    await pay(page);
    await heading(page,'Sale completed').waitFor();
    assert.equal(backend.documents.get('stock_units').get(unitId).record.status,'Sold');
    const sold=[...backend.documents.get('sales').values()].map(({record})=>record)
      .find((record)=>record.items.some((item)=>item.unitId===unitId));
    assert.equal(Number(sold.items[0].unitPrice.toString()),18000);
    assert.equal(Number(sold.items[0].unitCost.toString()),10000);
    assert.deepEqual(sold.items[0].warranty,{available:false});
    active.measurement={matchedSecondaryImei:true,sellingPrice:18000,acquisitionCost:10000,preservedHistoricalSales:backend.documents.get('sales').size-1};
  });
  await checkCase('action-readback-logout-restricted-roles',async()=>{
    assert.ok(purchaseReference);
    const page=await openCounter('owner','/login',{seedIdentity:false});
    await signIn(page);
    await page.getByRole('link',{name:'Purchases',exact:true}).click();
    await tableRow(page,purchaseReference).waitFor();
    await page.reload();
    await tableRow(page,purchaseReference).waitFor();
    await button(page,'Sign out').click();
    await page.locator('input[type=email]').waitFor();
    await signIn(page);
    await page.getByRole('link',{name:'Purchases',exact:true}).click();
    await tableRow(page,purchaseReference).waitFor();
    const bad=await fetch(origin+'/api/atlas',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Atlas-Action':'purchase:v1:list'},body:'{}'});
    assert.equal(bad.status,401);
    for(const role of ['cashier','repairer']) {
      const restricted=await openCounter(role,'/supplier-payments');
      await restricted.waitForURL((url)=>url.pathname!=='/supplier-payments');
      assert.equal(await restricted.getByRole('link',{name:'Supplier payments',exact:true}).count(),0);
      assert.equal((await api('purchase:v1:payment-purchases',{page:1,size:10,supplier:supplierId},role)).status,403);
    }
  });
  await checkCase('action-owner-archive-and-closed-posting-gate',async()=>{
    assert.ok(supplierId);
    const page=await openCounter('owner','/suppliers',{viewport:{width:1440,height:920}});
    page.on('dialog',(question)=>question.accept());
    await button(tableRow(page,'QA Browser Supplier'),'View').click();
    await button(dialog(page),'Edit').click();
    await fill(page,'Business name','Edited QA supplier');
    await button(dialog(page),'Save supplier').click();
    await button(tableRow(page,'QA Browser Supplier'),'View').click();
    await button(dialog(page),'Archive supplier').click();
    await fill(page,'Reason','Synthetic fixture administration');
    await button(dialog(page),'Save').click();
    await tableRow(page,'QA Browser Supplier').getByText('Archived',{exact:true}).waitFor();
    assert.equal((await api('purchase:v1:supplier-options',{page:1,size:10,activeOnly:true})).data.total,0);
    assert.equal((await api('purchase:v1:statement',{page:1,size:10,supplier:supplierId})).status,200);
    reset(counterFixture(),{purchasePosting:false});
    for(const [path,action] of [['/suppliers','New supplier'],['/purchases','New purchase'],['/supplier-payments','Record supplier payment'],['/supplier-returns','New supplier return']]) {
      await page.goto(origin+path);
      await page.getByText('Purchasing is read-only for this account or workspace.',{exact:true}).waitFor();
      assert.equal(await button(page,action).isVisible(),true);
      assert.equal(await button(page,action).isDisabled(),true);
    }
  });
  await checkCase('action-system-route-visibility-and-empty-state',async()=>{
    reset(counterFixture(),{purchasePosting:true});
    const routes=pages.map(({id,path})=>({id,path}));
    const widths=[320,375,768,1024,1440,1920];
    for(const language of ['en','ta']) {
      const page=await openCounter('owner','/',{language,displaySize:'extra-large',viewport:{width:1440,height:900}});
      for(const {id,path} of routes) {
        await page.goto(origin+path);
        const title=page.locator('.page-content h1').first();
        await title.waitFor();
        assert.equal(new URL(page.url()).pathname,path);
        const viewports=[];
        for(const width of widths) {
          await page.setViewportSize({width,height:900});
          viewports.push(await page.evaluate(()=>({width:innerWidth,document:document.documentElement.scrollWidth})));
          if(id==='dashboard'&&width===320) await page.screenshot({path:resolve(report,'screenshots','dashboard-320-'+language+'.png')});
        }
        const controls=await page.locator('.page-content').getByRole('button').evaluateAll((buttons)=>buttons
          .filter((button)=>button.getClientRects().length)
          .map((button)=>({label:(button.getAttribute('aria-label')||button.textContent).trim(),enabled:!button.disabled})));
        results.measurements.push({id,path,language,title:await title.innerText(),viewports,controls});
      }
      await page.setViewportSize({width:375,height:850});
      await page.locator('.menu-button').click();
      const suppliersLink=page.locator('#workspace-navigation a[href="/suppliers"]');
      await suppliersLink.click();
      await page.waitForURL(origin+'/suppliers');
      await page.locator('#workspace-navigation a[href="/suppliers"][aria-current="page"]').waitFor({state:'attached'});
      await page.goBack();
      await page.waitForURL(origin+'/backup');
      await page.goForward();
      await page.waitForURL(origin+'/suppliers');
    }
    const overflows=results.measurements.flatMap((row)=>row.viewports.filter(({width,document})=>document>width+1)
      .map(({width,document})=>({path:row.path,language:row.language,width,document})));
    assert.deepEqual(overflows,[]);
    const owner=await openCounter('owner','/supplier-statements');
    assert.equal(await button(owner,'Generate statement').isDisabled(),true);
    await owner.getByText('Choose a supplier and date range, then generate the statement.',{exact:true}).waitFor();
    for(const [path,action] of [['/suppliers','New supplier'],['/purchases','New purchase'],['/supplier-payments','Record supplier payment'],['/supplier-returns','New supplier return']]) {
      await owner.goto(origin+path);
      await button(owner,action).click();
      await dialog(owner).waitFor();
      await button(dialog(owner),'Close').click();
    }
    const empty=counterFixture();
    for(const [name,records] of Object.entries(empty)) if(Array.isArray(records)) empty[name]=[];
    reset(empty,{purchasePosting:true});
    const emptyActions={
      '/pos':'Complete sale','/products':'Add product','/customers':'Add customer','/repairs':'New repair job',
      '/warranty':'New warranty claim','/leases':'New lease','/purchases':'New purchase','/suppliers':'New supplier',
      '/supplier-returns':'New supplier return','/supplier-payments':'Record supplier payment',
      '/supplier-statements':'Generate statement','/finance':'Add expense','/employees':'Add employee',
    };
    const emptyRoutes=[];
    for(const {path} of routes) {
      await owner.goto(origin+path);
      await owner.locator('.page-content h1').first().waitFor();
      assert.equal(new URL(owner.url()).pathname,path);
      const action=emptyActions[path];
      let state;
      if(action&&path!=='/pos') {
        const control=button(owner,action);
        await control.waitFor();
        if(path!=='/supplier-statements') {
          await control.click({trial:true});
          state='clickable';
        } else {
          assert.equal(await control.isDisabled(),true);
          state='supplier required';
        }
      }
      if(path==='/purchases') await button(owner,'Register used phone').click({trial:true});
      if(path==='/supplier-payments'||path==='/supplier-statements') {
        const print=button(owner,path==='/supplier-payments'?'Print voucher':'Print statement');
        await print.waitFor();
        assert.equal(await print.isDisabled(),true);
      }
      emptyRoutes.push({path,action,state});
    }
    active.measurement={emptyRoutes};
  });
  await checkCase('action-adjacent-create-dialogs',async()=>{
    reset(counterFixture(),{purchasePosting:true});
    const page=await openCounter('owner','/products');
    const forms=[['/products','Add product'],['/customers','Add customer'],['/repairs','New repair job'],
      ['/warranty','New warranty claim'],['/leases','New lease'],['/finance','Add income'],['/finance','Add expense'],
      ['/employees','Add employee'],['/employees','Pay']];
    const opened=[];
    for(const [path,action] of forms) {
      await page.goto(origin+path);
      await button(page,action).click();
      const form=dialog(page);
      await form.waitFor();
      assert.ok(await form.innerText());
      opened.push({path,action});
      await page.keyboard.press('Escape');
      await form.waitFor({state:'hidden'});
    }
    await page.goto(origin+'/inventory');
    await page.getByRole('link',{name:'Register used phone',exact:true}).click();
    await dialog(page).getByRole('heading',{name:'Register used phone',exact:true}).waitFor();
    await dialog(page).getByRole('option',{name:/QA Android handset/}).waitFor({state:'attached'});
    assert.equal(await dialog(page).getByRole('option',{name:/QA USB-C cable/}).count(),0);
    active.measurement={opened,usedLink:true};
  });
  await checkCase('action-tamil-supplier-and-generate-statement',async()=>{
    reset(counterFixture(),{purchasePosting:true});
    const page=await openCounter('owner','/suppliers',{language:'ta',displaySize:'extra-large',viewport:{width:375,height:900}});
    await button(page,'புதிய வழங்குநர்').click();
    await fill(page,'பெயர்','சோதனை வழங்குநர்');
    await fill(page,'தொலைபேசி','0710003344');
    await button(dialog(page),'வழங்குநரைச் சேமி').click();
    await tableRow(page,'சோதனை வழங்குநர்').waitFor();
    const account=(await api('purchase:v1:suppliers',{page:1,size:10})).data.records[0];
    await page.goto(origin+'/supplier-statements');
    await page.locator('.purchase-picker select').selectOption(account.id);
    await button(page,'கணக்கு அறிக்கையை உருவாக்கு').click();
    await page.getByText(/சோதனை வழங்குநர் ·/).waitFor();
    await button(page,'அறிக்கையை அச்சிடு').click();
    await heading(page,'வழங்குநர் கணக்கு அறிக்கை').waitFor();
    assert.equal(backend.documents.get('supplier_ledger').size,0);
  });
  if(results.cases.some(({status})=>status==='FAIL')) process.exitCode=1;
}

async function currencyBrowser(before) {
  await launchBrowser();
  const fixture=counterFixture();
  const sale=fixture.sales[0];
  const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Colombo'}).format(new Date());
  sale.total=sale.subtotal=sale.amountPaid=1000000.5;
  Object.assign(sale.items[0],{unitPrice:1000000.5,lineTotal:1000000.5});
  fixture.products[0].unitPrice=2500.5;
  fixture.products[0].minimumPrice=1500;
  Object.assign(fixture.repairs[0],{charge:8882.53,amountPaid:2500.5});
  fixture.expenses.push({id:'qa-currency-loss',date,category:'Rent',description:'QA synthetic report expense',amount:5000,paymentMethod:'Cash'});
  reset(fixture);
  const shot=(page,name)=>page.screenshot({path:resolve(report,'screenshots',name+'.png')});
  const phase=before?'before':'after';
  await checkCase('currency-'+phase+'-display-and-input',async()=>{
    const page=await openCounter('owner','/pos',{viewport:{width:1440,height:950}});
    await add(page);
    const cart=page.locator('.cart-summary');
    await cart.getByText(/2,500/).first().waitFor();
    await shot(page,'pos-'+phase);
    if(!before) {
      assert.match(await cart.innerText(),/Rs\. 2,500\.50/);
      await cart.locator('select').selectOption('fixed');
      const input=cart.getByLabel('Discount (LKR)',{exact:true});
      await input.fill('100.50');
      assert.equal(await input.inputValue(),'100.50');
      assert.equal(await input.evaluate((el)=>el.valueAsNumber),100.5);
      assert.match(await cart.innerText(),/Rs\. -100\.50/);
      assert.match(await cart.innerText(),/Rs\. 2,400\.00/);
      assert.equal(await cart.locator('.money-input-prefix').getAttribute('data-prefix'),'Rs.');
      await cart.locator('select').selectOption('percent');
      assert.equal(await cart.locator('.money-input-prefix').count(),0);
    }
    await page.goto(origin+'/reports');
    await page.getByText('QA Counter Only',{exact:true}).first().waitFor();
    const reportMetrics=page.locator('.report-metrics');
    await reportMetrics.getByText(/5,000/).first().waitFor();
    await shot(page,'report-'+phase);
    if(!before) {
      const loss=reportMetrics.locator('strong.negative-money');
      assert.match(await loss.innerText(),/Rs\. -5,000\.00/);
      assert.match(await loss.evaluate((el)=>getComputedStyle(el).color),/172, 48, 62/);
      await page.pdf({path:resolve(report,'receipts','financial-report-A4.pdf'),format:'A4',printBackground:true});
    }
    const tamil=await openCounter('owner','/products',{viewport:{width:390,height:850},language:'ta',displaySize:'extra-large'});
    await tamil.getByText(/2,500/).first().waitFor();
    await shot(tamil,'tamil-catalogue-'+phase);
    if(!before) {
      assert.match(await tamil.locator('.page-content').innerText(),/Rs\. 2,500\.50/);
      for(const width of [390,768,1440]) {
        await tamil.setViewportSize({width,height:850});
        assert.ok(await tamil.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
    }
  });
  await checkCase('currency-'+phase+'-historical-print',async()=>{
    for(const language of ['en','ta']) {
      const page=await openCounter('owner','/invoices',{language,viewport:{width:1024,height:950}});
      const row=tableRow(page,sale.invoiceNumber);
      await row.getByRole('button').click();
      const receipt=page.locator('.print-invoice');
      await receipt.waitFor({state:'attached'});
      const line=receipt.locator('tbody tr').first();
      await line.waitFor({state:'attached'});
      if(!before) {
        assert.equal(await line.locator('td').nth(1).textContent(),'1');
        for(const i of [2,3]) assert.match(await line.locator('td').nth(i).textContent(),/Rs\. 1,000,000\.50/);
      }
      await shot(page,'historical-invoice-'+language+'-'+phase);
      await page.emulateMedia({media:'print'});
      for(const width of [58,80,210]) {
        await page.setViewportSize({width:Math.floor(width*96/25.4),height:900});
        if(!before) {
          const {view,right}=await line.evaluate((el)=>({view:innerWidth,right:el.getBoundingClientRect().right}));
          assert.ok(right<=view+1,JSON.stringify({width,language,view,right}));
          for(const column of [2,3]) {
            const lines=await line.locator('td').nth(column).evaluate((cell)=>{
              const range=document.createRange();
              range.selectNodeContents(cell);
              return new Set([...range.getClientRects()].map(({top})=>top)).size;
            });
            assert.equal(lines,1,JSON.stringify({width,language,column}));
          }
        }
        await page.pdf({path:resolve(report,'receipts','invoice-'+language+'-'+width+'-'+phase+'.pdf'),
          width:width+'mm',height:width===210?'297mm':'180mm',printBackground:true});
      }
    }
  });
  if(results.cases.some(({status})=>status==='FAIL')) process.exitCode=1;
}

async function currencyDocuments() {
  await launchBrowser();
  await checkCase('currency-repair-and-lease-documents',async()=>{
    const fixture=counterFixture();
    Object.assign(fixture.repairs[0],{charge:8882.53,amountPaid:2500.5});
    reset(fixture,{leasePosting:true});
    const repairs=await openCounter('owner','/repairs');
    await button(repairs,'QA-REPAIR-01').click();
    const receipt=repairs.locator('.repair-receipt');
    assert.match(await receipt.textContent(),/Rs\. 8,882\.53/);
    assert.match(await receipt.textContent(),/Rs\. 2,500\.50/);
    await repairs.evaluate(()=>{window.print=()=>{document.body.dataset.qaPrint='yes';};});
    await button(repairs,'Print repair receipt').click();
    assert.equal(await repairs.locator('body').getAttribute('data-qa-print'),'yes');
    await repairs.pdf({path:resolve(report,'receipts','repair-58mm.pdf'),width:'58mm',height:'180mm'});
    const start=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Colombo'}).format(new Date());
    const result=await api('lease:v1:create',{key:randomUUID(),revision:fixture.revision,entry:{
      price:5850000,service:290000,downMode:'percentage',down:3000,rateBps:400,months:6,start,firstDue:leaseDueDate(start,1),
      customerId:'qa-customer-credit',productId:'qa-phone',unitId:'qa-unit-1',method:'Cash',
    }});
    assert.equal(result.status,200,JSON.stringify(result.data));
    const leases=await openCounter('owner','/leases/'+result.data.sale.id);
    const schedule=leases.getByRole('region',{name:'Installment schedule',exact:true});
    await schedule.getByText('Rs. 8,882.53',{exact:true}).first().waitFor();
    await schedule.getByText('Rs. 8,882.55',{exact:true}).first().waitFor();
    await leases.evaluate(()=>{window.print=()=>{document.body.dataset.qaPrint='yes';};});
    await button(leases,'Installment schedule').click();
    assert.equal(await leases.locator('body').getAttribute('data-qa-print'),'yes');
    assert.match(await leases.locator('.lease-print').textContent(),/Rs\. 8,882\.53/);
    await leases.pdf({path:resolve(report,'receipts','lease-schedule-A4.pdf'),format:'A4'});
  });
  if(results.cases.some(({status})=>status==='FAIL')) process.exitCode=1;
}

async function historyBenchmark() {
  for (const addedSales of [100,500,1000,2500,4500,5000,10000,25000,32400,50000,54000]) {
    reset(historyFixture({ sales: addedSales }));
    const old = await api('read');
    assert.equal(old.status, 200);
    const metrics = {};
    const initial = await api(history + 'sales', { limit: 30 });
    assert.equal(initial.status, 200);
    for (const [name, action, input] of [
      ['session','session',{}], ['first','sales',{ limit: 30 }], ['next','sales',{ limit: 30, cursor: initial.data.next }],
      ['invoice','invoice',{ invoice: 'INV-20240229-003' }], ['payments','payments',{ limit: 30 }],
      ['customers','customers',{ query: 'வாடிக்கையாளர்' }], ['imei','units',{ query: '990000000000099' }],
    ]) {
      const samples = [];
      for (let i = 0; i < (addedSales === 32400 ? 20 : 1); i++) {
        const response = await api(history + action, input);
        assert.equal(response.status, 200, JSON.stringify(response.data));
        assert.ok(response.requestBytes <= 256 * 1024 && response.responseBytes <= 1024 ** 2);
        samples.push(measured(response));
      }
      const times = samples.map(({ elapsedMs }) => elapsedMs).sort((a,b) => a - b);
      metrics[name] = { ...samples[0], samples,
        ...(samples.length >= 20 && { p50Ms: times[9], p95Ms: times[18] }) };
    }
    results.measurements.push({ addedSales, legacy: measured(old), metrics });
    await persist();
    console.log(JSON.stringify({ addedSales, legacyBytes: old.responseBytes,
      responses: Object.fromEntries(Object.entries(metrics).map(([name, value]) => [name, value.responseBytes])) }));
  }
}

try {
  if (mode==='currency-before'||mode==='currency-after') await currencyBrowser(mode==='currency-before');
  else if (mode==='currency-documents') await currencyDocuments();
  else if (mode === 'catalog-before') await catalogueBefore();
  else if (mode === 'catalog-browser') await catalogueBrowser();
  else if (mode === 'purchase-browser') await purchaseBrowser();
  else if (mode === 'pricing-browser') await pricingBrowser();
  else if (mode === 'finance-browser') await financeBrowser();
  else if (mode === 'history-browser') await historyBrowser();
  else if (mode === 'history-benchmark') await historyBenchmark();
  else if (mode === 'benchmark') {
    for (const sales of [100, 500, 1000, 2500, 4500, 5000, 10000, 25000, 32400, 50000, 54000]) {
      await benchmark({ sales, trials: sales === 32400 ? 20 : 1 });
    }
    await benchmark({ sales: 100, catalog: 1500, nameLength: 200, lines: 250 });
  } else await browserTests();
} finally {
  await browser?.close();
  await new Promise((done) => server.close(done));
}
