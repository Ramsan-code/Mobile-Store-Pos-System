import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { counterBackend, counterFixture } from './counter-fixture.mjs';

const report = resolve(process.env.POS_QA_REPORT || 'QA_REPORTS/bounded-workspace');
const build = resolve(process.env.POS_QA_COUNTER_BUILD || 'dist-counter');
if (process.argv[2] !== 'benchmark') await readFile(resolve(build, 'index.html'));
const sections = ['categories', 'products', 'stockUnits', 'customers', 'media'];
const prefix = 'counter:v1:';
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const results = { timestamp: new Date().toISOString(), node: process.version, cases: [], measurements: [],
  environment: 'Loopback only. Actual built app and checkout handlers. Synthetic Firebase identity and serial transactional in-memory adapter.' };
for (const folder of ['test-results', 'screenshots', 'traces']) await mkdir(resolve(report, folder), { recursive: true });
const file = resolve(report, 'test-results', 'stage-a-' + (process.argv[2] === 'benchmark' ? 'capacity' : 'browser') + '.json');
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
async function openCounter(actor = 'cashier', slug = '/pos') {
  const context = await browser.newContext({ timezoneId: 'Asia/Colombo' });
  active.contexts.push(context);
  const user = userFixture(actor);
  const authStorage = `firebase:authUser:${authKey}:[DEFAULT]`;
  await context.addInitScript(({ user, authStorage }) => {
    if (!localStorage.getItem(authStorage)) localStorage.setItem(authStorage, JSON.stringify(user));
  }, { user, authStorage });
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.hostname === 'identitytoolkit.googleapis.com' && url.pathname.endsWith('/accounts:lookup')) {
      return route.fulfill({ json: { users: [{ localId: actor, email: user.email, emailVerified: true, displayName: user.displayName,
        providerUserInfo: [{ providerId: 'password', rawId: user.email, email: user.email }] }] } });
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

async function browserTests() {
  const { chromium } = require(process.env.POS_QA_PLAYWRIGHT || 'playwright');
  const headed = process.env.POS_QA_HEADED === '1';
  browser = await chromium.launch({ headless: !headed, args: ['--no-sandbox', '--disable-background-networking'] });
  results.chromium = browser.version();
  results.headed = headed;
  results.workers = 1;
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

try {
  if (process.argv[2] === 'benchmark') {
    for (const sales of [100, 500, 1000, 2500, 4500, 5000, 10000, 25000, 32400, 50000, 54000]) {
      await benchmark({ sales, trials: sales === 32400 ? 20 : 1 });
    }
    await benchmark({ sales: 100, catalog: 1500, nameLength: 200, lines: 250 });
  } else await browserTests();
} finally {
  await browser?.close();
  await new Promise((done) => server.close(done));
}
