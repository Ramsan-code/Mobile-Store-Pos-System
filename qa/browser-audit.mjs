import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium, firefox, webkit } = require(process.env.POS_QA_PLAYWRIGHT || 'playwright');
const origin = process.env.POS_QA_ORIGIN || 'http://127.0.0.1:4188';
assert.ok(['http://127.0.0.1:4188', 'http://127.0.0.1:4190', 'http://127.0.0.1:4192'].includes(origin));
const report = process.env.POS_QA_REPORT || 'QA_REPORTS';
const suite = process.argv[2] || 'workflows';
const fixtures = new URL('../docs/fixtures/practical-qa.json', import.meta.url);
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAAH0lEQVR4nGMQSQmgCmIYNWjUoFGDRg0aNWjUoIE3CACyBcIQjugp9gAAAABJRU5ErkJggg==', 'base64');
const routes = [
  ['/', 'Dashboard'], ['/pos', 'Point of Sale'], ['/products', 'Products'],
  ['/inventory', 'Inventory'], ['/customers', 'Customers'], ['/repairs', 'Repairs'],
  ['/finance', 'Finance'], ['/reloads', 'Mobile Reloads'], ['/employees', 'Employees'],
  ['/reports', 'Reports'], ['/invoices', 'Invoices'], ['/users', 'Users'],
  ['/backup', 'Backup'], ['/settings', 'Settings'],
];
for (const folder of ['screenshots', 'traces', 'logs', 'test-results']) await mkdir(path.join(report, folder), { recursive: true });

const engines = { chromium, firefox, webkit, chrome: chromium, edge: chromium };
const engine = process.env.POS_QA_ENGINE || 'chromium';
const binary = process.env.POS_QA_EXECUTABLE;
const browser = await engines[engine].launch({
  channel: engine === 'chrome' ? 'chrome' : engine === 'edge' ? 'msedge' : undefined,
  executablePath: binary,
  headless: process.env.POS_QA_HEADED !== '1',
  args: ['chromium', 'chrome', 'edge'].includes(engine) ? ['--disable-background-networking', '--no-sandbox'] : [],
});
const results = { engine, version: browser.version(), suite, headed: process.env.POS_QA_HEADED === '1', workers: 1,
  cases: [], actions: [], inventory: [], layout: [], console: [], network: [], perf: [] };
const resultPath = path.join(report, 'test-results', `${engine}-${suite}${origin.endsWith(':4190') ? '-preview' : ''}.json`);
let page;
const b = (name, scope = page) => scope.getByRole('button', { name, exact: true });
const dialog = () => page.getByRole('dialog');
const field = (name, scope = page) => scope.getByLabel(name, { exact: true });
const current = () => new URL(page.url()).pathname;
const db = () => page.evaluate(() => JSON.parse(localStorage.getItem('mobile-store-pos-db-v1')));
const resetFixture = async (target) => {
  const data = JSON.parse(await readFile(fixtures, 'utf8'));
  await target.addInitScript((value) => {
    const key = 'mobile-store-pos-db-v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
  }, data);
};
async function ready() {
  await page.locator('h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
}
async function open(route) {
  await page.goto(origin + route, { waitUntil: 'domcontentloaded' });
  await ready();
}
async function click(loc, label) {
  await loc.click();
  results.actions.push({ case: activeCase, page: current(), control: label, interaction: 'click' });
}
async function fill(name, value, scope = page) {
  await field(name, scope).fill(value);
  results.actions.push({ case: activeCase, page: current(), control: name, interaction: 'fill' });
}
async function choose(name, value, scope = page) {
  await scope.getByLabel(new RegExp('^' + RegExp.escape(name))).and(scope.locator('select')).filter({ visible: true }).selectOption(value);
  results.actions.push({ case: activeCase, page: current(), control: name, interaction: 'select' });
}
async function press(loc, key, name) {
  await loc.press(key);
  results.actions.push({ case: activeCase, page: current(), control: name, interaction: key });
}
async function enter(role = 'admin') {
  await open('/login');
  const profile = page.locator('#entry-profile');
  await profile.selectOption('usr-' + role);
  results.actions.push({ case: activeCase, page: current(), control: 'Demo profile', interaction: 'select' });
  await click(b('Enter workspace'), 'Enter workspace');
  await page.waitForURL(origin + '/');
  await ready();
}
async function includes(loc, substring) {
  await loc.filter({ hasText: substring }).first().waitFor();
}
const body = () => page.locator('body');
const row = (text) => page.getByRole('row').filter({ hasText: text });
const shot = (name) => page.screenshot({ path: path.join(report, 'screenshots', `${engine}-${name}.png`), animations: 'disabled' });
let activeCase;
async function run(id, description, callback, options = {}) {
  if (process.env.POS_QA_CASES && !process.env.POS_QA_CASES.split(',').includes(id)) return;
  activeCase = id;
  const context = await browser.newContext({
    viewport: options.viewport || { width: 1440, height: 900 },
    hasTouch: options.hasTouch || false,
    reducedMotion: 'reduce', acceptDownloads: true, timezoneId: 'Asia/Colombo',
  });
  if (options.seed !== false) await resetFixture(context);
  await context.route('**/*', (request) => new URL(request.request().url()).origin === origin ? request.continue() : request.abort());
  await context.tracing.start({ screenshots: true, snapshots: true });
  page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('console', (event) => {
    if (['error', 'warning'].includes(event.type())) results.console.push({ case: id, type: event.type(), text: event.text().slice(0, 350) });
  });
  page.on('pageerror', (error) => results.console.push({ case: id, type: 'pageerror', text: error.message }));
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.pathname.startsWith('/api/') || response.status() >= 400) results.network.push({ case: id, path: url.pathname, status: response.status() });
  });
  const start = Date.now();
  try {
    await callback(context);
    results.cases.push({ id, description, status: 'PASS', durationMs: Date.now() - start });
    await context.tracing.stop(options.keepTrace ? { path: path.join(report, 'traces', `${engine}-${id}.zip`) } : undefined);
  } catch (error) {
    const message = error.message.split('\n').slice(0, 4).join(' ');
    results.cases.push({ id, description, status: 'FAIL', message, durationMs: Date.now() - start });
    await shot(`${id}-failure`).catch(() => {});
    await context.tracing.stop({ path: path.join(report, 'traces', `${engine}-${id}.zip`) }).catch(() => {});
    console.error(id, message);
  } finally {
    await context.close();
    await writeFile(resultPath, JSON.stringify(results, null, 2) + '\n');
  }
}
async function scan(code) {
  const input = field('Scan barcode or search products');
  await input.pressSequentially(code);
  await press(input, 'Enter', 'Scan barcode or search products');
}
async function checkout() {
  const control = page.locator('.checkout-button:visible').first();
  await click(control, 'Checkout');
}
async function navigate(label, route) {
  const links = page.locator(`#workspace-navigation a[href="${route}"]:visible`);
  await click(route === '/' ? links.last() : links.first(), label);
  await page.waitForURL(origin + route);
  await ready();
}
async function inspect(label) {
  const data = await page.evaluate(() => {
    const root = document.body;
    const seen = new Map();
    const selectors = 'a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=switch],[role=tab],summary,[contenteditable=true]';
    const normalize = (value) => value?.trim().replace(/\s+/g, ' ') || '';
    for (const el of root.querySelectorAll(selectors)) {
      if (!el.getClientRects().length || getComputedStyle(el).visibility !== 'visible') continue;
      const item = { kind: el.getAttribute('role') || el.getAttribute('type') || el.tagName.toLowerCase(),
        name: normalize(el.getAttribute('aria-label') || [...(el.labels || [])].map((l) => l.innerText).join(' ')
          || el.getAttribute('title') || el.getAttribute('placeholder') || (el.matches('select,input,textarea') ? '' : el.innerText)),
        disabled: el.disabled === true || el.getAttribute('aria-disabled') === 'true' };
      const key = JSON.stringify(item);
      seen.set(key, (seen.get(key) || 0) + 1);
    }
    return { title: document.querySelector('h1')?.textContent, lang: document.documentElement.lang,
      controls: [...seen].map(([key, count]) => ({ ...JSON.parse(key), count })),
      brokenImages: [...document.images].filter((image) => image.complete && !image.naturalWidth).length,
      duplicateIds: [...document.querySelectorAll('[id]')].map((e) => e.id).filter((id, index, ids) => ids.indexOf(id) !== index),
      missingAlt: [...document.images].filter((image) => !image.hasAttribute('alt')).length,
      viewport: innerWidth, pageWidth: document.documentElement.scrollWidth,
    };
  });
  results.inventory.push({ route: current(), state: label, ...data });
  return data;
}

try {
  if (suite === 'layout') {
    await run('R01', 'Viewport and overflow sweep', async () => {
      await enter();
      for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920, 2560]) {
        await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
        for (const [route, label] of routes) {
          if (current() !== route) {
            const menu = b('Open navigation');
            if (await menu.isVisible()) await click(menu, 'Open navigation');
            await navigate(label, route);
          }
          const dims = await page.evaluate(() => ({
            viewport: innerWidth, pageWidth: document.documentElement.scrollWidth,
            wide: [...document.querySelectorAll('main h1,main input,main select,main .primary-button')].filter((el) => {
              const rect = el.getBoundingClientRect();
              return rect.width && rect.right > innerWidth + 2 && !el.closest('.table-wrap');
            }).map((el) => el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.textContent.slice(0, 35)).slice(0, 8),
          }));
          results.layout.push({ route, ...dims });
          if (width === 320 || dims.pageWidth > width + 2) await shot(`layout-${width}-${route.slice(1) || 'dashboard'}`);
        }
      }
      assert.ok(results.layout.every(({ pageWidth, viewport }) => pageWidth <= viewport + 2), 'Horizontal document overflow in viewport sweep');
    });
    for (const [id, viewport] of [['R02', { width: 390, height: 844 }], ['R03', { width: 768, height: 1024 }], ['R04', { width: 844, height: 390 }]]) {
      await run(id, 'Drawer keyboard dismissal and mobile POS scan', async () => {
        await enter();
        const menu = page.getByRole('button', { name: /open navigation|open menu/i });
        if (viewport.width <= 820) {
          await menu.waitFor();
          await click(menu, 'Open navigation');
          await page.locator('.menu-button[aria-expanded="true"]').waitFor();
          await page.keyboard.press('Escape');
          results.actions.push({ case: activeCase, page: current(), control: 'Navigation drawer', interaction: 'Escape' });
          await page.locator('.menu-button[aria-expanded="false"]:focus').waitFor();
          assert.equal(await menu.evaluate((el) => el === document.activeElement), true);
          await click(menu, 'Open navigation');
          await page.locator('.menu-button[aria-expanded="true"]').waitFor();
        }
        await navigate('Point of Sale', '/pos');
        await scan('2026121500012');
        await includes(body(), 'QA USB-C cable');
        await shot(id + '-pos');
      }, { viewport });
    }
    await run('R05', 'Read the complete monthly payroll amount at 320 px', async () => {
      await enter();
      await open('/employees');
      const amount = page.locator('.employee-stat-grid .finance-metric strong').nth(1);
      const metrics = await amount.evaluate((node) => ({
        text: node.textContent,
        visibleWidth: node.clientWidth,
        contentWidth: node.scrollWidth,
        overflow: getComputedStyle(node).textOverflow,
      }));
      await inspect('320 px payroll');
      assert.ok(metrics.contentWidth <= metrics.visibleWidth,
        `Monthly payroll ${JSON.stringify(metrics)} is clipped`);
      assert.match(metrics.text, /20,000/);
      assert.notEqual(metrics.overflow, 'ellipsis');
      await shot('R05-payroll-320-fixed');
    }, { viewport: { width: 320, height: 844 } });
    await run('R06', 'Keep the invoice preview table inside its card at 130% Tamil display size', async () => {
      await enter();
      await navigate('Settings', '/settings');
      await choose('Display size', 'extra-large');
      await choose('Language', 'ta');
      await ready();
      const preview = page.locator('.invoice-settings-preview');
      await preview.locator('table').scrollIntoViewIfNeeded();
      const bounds = await preview.evaluate((card) => ({
        cardRight: Math.round(card.getBoundingClientRect().right),
        tableRight: Math.round(card.querySelector('table').getBoundingClientRect().right),
      }));
      assert.ok(bounds.tableRight <= bounds.cardRight, `Invoice preview bounds ${JSON.stringify(bounds)}`);
      await page.setViewportSize({width:1440,height:1100});
      await preview.evaluate((card) => card.scrollIntoView({block:'center'}));
      await preview.screenshot({ path: path.join(report, 'screenshots', `${engine}-R06-tamil-preview-fixed.png`), animations:'disabled' });
    });
    await run('R07', 'Preserve all employee summary values in English, Tamil and bilingual display sizes', async () => {
      await enter();
      for (const language of ['en', 'ta', 'dual']) {
        for (const size of ['normal', 'large', 'extra-large']) {
          await open('/settings');
          const preferences = page.locator('.settings-panel[aria-labelledby="display-heading"] select');
          await preferences.nth(0).selectOption(language);
          await preferences.nth(1).selectOption(size);
          await open('/employees');
          for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
            await page.setViewportSize({ width, height: 900 });
            const values = await page.locator('.employee-stat-grid strong').evaluateAll((nodes) =>
              nodes.map((node) => ({
                text: node.textContent, width: node.clientWidth, contentWidth: node.scrollWidth,
                overflow: getComputedStyle(node).textOverflow,
              })));
            results.layout.push({ case:'R07', width, language, size, values });
            assert.match(values[1].text, /20,000/);
            assert.ok(values.every((value) => value.contentWidth <= value.width + 1 && value.overflow !== 'ellipsis'));
            if (size === 'extra-large' && ((width === 320 && language === 'ta') || (width === 1440 && language === 'en')))
              await shot(`R07-payroll-${language}-${width}`);
          }
        }
      }
    });
    await run('R08', 'Contain invoice preview text across languages and display sizes', async () => {
      await enter();
      await navigate('Settings', '/settings');
      const preferences = page.locator('.settings-panel[aria-labelledby="display-heading"] select');
      const preview = page.locator('.invoice-settings-preview');
      for (const language of ['en','ta','dual']) {
        for (const size of ['normal','large','extra-large']) {
          await preferences.nth(0).selectOption(language);
          await preferences.nth(1).selectOption(size);
          await ready();
          for (const width of [320,1440]) {
            await page.setViewportSize({width,height:900});
            const metrics = await preview.evaluate((card) => {
              const region = card.querySelector('.table-wrap');
              const table = card.querySelector('table');
              const right = region.getBoundingClientRect().right - card.getBoundingClientRect().right;
              const clipped = [...table.querySelectorAll('th,td')].filter((cell) => cell.scrollWidth > cell.clientWidth + 1);
              return { right, clipped: clipped.map((cell) => cell.textContent), rows:table.tBodies[0].rows.length,
                scrollable:region.scrollWidth > region.clientWidth };
            });
            results.layout.push({case:'R08',language,size,width,...metrics});
            assert.ok(metrics.right <= 1 && metrics.clipped.length === 0 && metrics.rows === 1, JSON.stringify(metrics));
            if (width === 1440) assert.equal(metrics.scrollable,false,JSON.stringify(metrics));
            if (metrics.scrollable) {
              const region = preview.getByRole('region');
              await region.focus();
              await region.press('ArrowRight');
              await page.waitForFunction((node) => node.scrollLeft > 0, await region.elementHandle());
            }
            if (language === 'ta' && size === 'extra-large' && width === 320) {
              const region = preview.getByRole('region');
              await region.evaluate((node) => {
                node.scrollLeft = 0;
                node.scrollIntoView({block:'center',inline:'nearest'});
              });
              await shot('R08-tamil-preview-320');
              await region.evaluate((node) => { node.scrollLeft = node.scrollWidth; });
              await shot('R08-tamil-preview-320-right');
            }
          }
        }
      }
    });
  } else if (suite === 'print-regression') {
    await run('R09', 'Render historical invoice in English and Tamil at 58 mm and 80 mm', async () => {
      assert.ok(process.env.POS_QA_PRINT_TEMP?.startsWith('/tmp/'));
      await enter();
      for (const language of ['en','ta']) {
        await open('/settings');
        await page.locator('.settings-panel[aria-labelledby="display-heading"] select').first().selectOption(language);
        await open('/invoices');
        await row('INV-20261215-002').getByRole('button').click();
        const receipt = page.locator('.print-invoice');
        await receipt.waitFor({state:'attached'});
        assert.match(await receipt.textContent(), /INV-20261215-002/);
        assert.match(await receipt.locator('.print-totals').textContent(), /26,000/);
        await page.emulateMedia({media:'print'});
        await page.evaluate(() => document.fonts.ready);
        for (const width of [58,80]) {
          await page.pdf({
            path:path.join(process.env.POS_QA_PRINT_TEMP,`receipt-${language}-${width}.pdf`),
            width:`${width}mm`,height:'160mm',printBackground:true,
          });
        }
        await page.emulateMedia({media:'screen'});
      }
    });
  } else if (suite === 'resume-edge') {
    await run('D14', 'Show salary payments only in the selected month', async () => {
      await enter();
      await navigate('Employees','/employees');
      const employee = row('QA Staff').first();
      for (const [date,amount] of [['2026-11-30','1234'],['2026-12-01','2345']]) {
        await click(b('Pay',employee),'Record salary on '+date);
        await fill('Date',date,dialog());
        await fill('Amount (LKR)',amount,dialog());
        await click(b('Save payment',dialog()),'Save salary for '+date);
        await dialog().waitFor({state:'hidden'});
      }
      const metric = () => page.locator('.finance-metric').filter({hasText:'Salary paid this month'});
      await fill('Select a month','2026-11');
      await includes(metric(),'1,234');
      await fill('Select a month','2026-12');
      await includes(metric(),'2,345');
    });
    await run('D15', 'Reject backup with corrupt image bytes and preserve the current image and records', async () => {
      await enter();
      await navigate('Settings','/settings');
      await page.getByLabel(/^Upload shop logo/).setInputFiles({name:'qa-original.png',mimeType:'image/png',buffer:png});
      await includes(page.getByRole('status'),'Preview ready');
      await click(b('Save changes'),'Save original logo');
      await includes(page.getByRole('status'),'Settings saved');
      const before = await db();
      await navigate('Backup','/backup');
      const [download] = await Promise.all([page.waitForEvent('download'),click(b('Download backup'),'Download image backup')]);
      const backup = JSON.parse(await readFile(await download.path(),'utf8'));
      backup.mediaBackup[before.settings.branding.logoId] = 'data:image/png;base64,AAAA';
      page.once('dialog',(prompt) => prompt.accept());
      await page.locator('input[type=file]').setInputFiles({
        name:'qa-invalid-image-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup)),
      });
      await page.getByRole('alert').waitFor();
      assert.deepEqual(await db(),before);
      await page.reload();
      const stored = await page.evaluate((id) => new Promise((resolve, reject) => {
        const open = indexedDB.open('mobile-store-pos-media');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const connection = open.result;
          const request = connection.transaction('images').objectStore('images').get(id);
          request.onerror = () => reject(request.error);
          request.onsuccess = () => { connection.close(); resolve(request.result?.size); };
        };
      }),before.settings.branding.logoId);
      assert.equal(stored,png.byteLength);
    });
    await run('D16', 'Guard a dirty Settings form when using browser Back after a skip link', async () => {
      await enter();
      await navigate('Settings','/settings');
      const originals = (await db()).settings;
      await page.locator('a[href="#main-content"]').focus();
      await press(page.locator('a[href="#main-content"]'),'Enter','Settings skip link');
      await page.waitForURL(origin + '/settings#main-content');
      const name = 'QA unsaved browser back';
      await fill('Shop name',name);
      page.once('dialog',(prompt) => prompt.accept());
      await page.evaluate(() => history.back());
      await page.waitForURL(origin + '/settings');
      assert.equal(await field('Shop name').inputValue(),name);
      page.removeAllListeners('dialog');
      const confirmation = page.waitForEvent('dialog',{timeout:4500});
      page.once('dialog',(prompt) => prompt.dismiss());
      await page.evaluate(() => history.back());
      assert.match((await confirmation).message(),/Discard unsaved changes/);
      await page.waitForURL(origin + '/settings');
      assert.equal(await field('Shop name').inputValue(),name);
      assert.deepEqual((await db()).settings,originals);
    });
  } else if (suite === 'resume-ui') {
    await run('D09', 'Use touch navigation, cart jump and rotation in an emulated mobile viewport', async () => {
      await enter();
      const menu = b('Open navigation');
      await menu.tap();
      assert.equal(await menu.getAttribute('aria-expanded'), 'true');
      await page.locator('#workspace-navigation a[href="/pos"]').tap();
      await page.waitForURL(origin + '/pos');
      await page.getByRole('button', {name:/QA USB-C cable/}).tap();
      const jump = page.getByRole('link', {name:/Current sale/});
      await jump.tap();
      assert.equal(new URL(page.url()).hash, '#pos-cart');
      await includes(page.locator('.cart-line'),'QA-CAB-01');
      await page.setViewportSize({width:844,height:390});
      await includes(page.locator('.cart-line'),'QA-CAB-01');
      await shot('D09-touch-rotation');
    }, { viewport:{width:390,height:844}, hasTouch:true });
    await run('D10', 'Keep Tab and Shift+Tab within product modal and restore focus on Escape', async () => {
      await enter();
      await navigate('Products','/products');
      const opener = b('Add product');
      await opener.focus();
      await press(opener,'Enter','Open product editor');
      await dialog().waitFor();
      const last = b('Save',dialog());
      await page.keyboard.press('Shift+Tab');
      assert.equal(await last.evaluate((node) => document.activeElement === node),true);
      await page.keyboard.press('Tab');
      assert.equal(await field('Name',dialog()).evaluate((node) => document.activeElement === node),true);
      await page.keyboard.press('Escape');
      await dialog().waitFor({state:'hidden'});
      assert.equal(await opener.evaluate((node) => document.activeElement === node),true);
    });
    await run('D11', 'Identify the off-screen Settings control at 320 px and check visible form controls', async () => {
      await enter();
      await open('/settings');
      const bounds = await page.evaluate(() => [...document.querySelectorAll('main input,main select,main textarea,main button')].flatMap((el) => {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return box.width && box.right > innerWidth + 2 && style.visibility === 'visible' ? [{
          type: el.type, label: el.getAttribute('aria-label') || el.labels?.[0]?.innerText || el.textContent,
          width: box.width, right: box.right, visuallyHidden: box.width <= 1 || style.opacity === '0' || style.clipPath !== 'none',
        }] : [];
      }));
      results.layout.push({ case: 'D11', viewport: 320, offscreen: bounds });
      if (bounds.some((item) => item.label === 'Development access token')) {
        await page.getByRole('heading', {name:'Cloud image sync'}).evaluate((heading) => heading.scrollIntoView({block:'start',inline:'nearest'}));
        await shot('D11-token-field');
      }
      assert.deepEqual(bounds.filter((item) => !item.visuallyHidden),[]);
      const token = page.getByLabel('Development access token', {exact:true});
      await token.focus();
      await token.scrollIntoViewIfNeeded();
      await shot('D11-token-field-fixed');
    }, { viewport:{width:320,height:844} });
    await run('D12', 'Read browser accessibility roles for checkout and Settings and toggle high contrast', async () => {
      await enter();
      await navigate('Point of Sale','/pos');
      const counter = await page.locator('main').ariaSnapshot();
      assert.match(counter,/textbox "Scan barcode or search products"/);
      assert.match(counter,/heading "Point of Sale"/);
      await navigate('Settings','/settings');
      const settings = await page.locator('main').ariaSnapshot();
      assert.match(settings,/checkbox "High contrast"/);
      assert.match(settings,/combobox "Language"/);
      await click(page.getByRole('checkbox',{ name: 'High contrast' }), 'High contrast');
      assert.equal(await page.getByRole('checkbox',{ name: 'High contrast' }).isChecked(),true);
      await page.reload();
      assert.equal(await page.getByRole('checkbox',{ name: 'High contrast' }).isChecked(),true);
      results.inventory.push({ case:'D12', counter, settings });
      await shot('D12-high-contrast');
    });
    await run('D13', 'Measure one cold throttled POS navigation against the local production build', async (context) => {
      assert.equal(origin,'http://127.0.0.1:4190','Use the credential-free build preview for performance');
      await enter();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:95000});
      await context.addInitScript(() => {
        window.qaPerf = {lcp:null,cls:0};
        new PerformanceObserver((list) => {
          const entry = list.getEntries().at(-1);
          if (entry) window.qaPerf.lcp = entry.startTime;
        }).observe({type:'largest-contentful-paint',buffered:true});
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.qaPerf.cls += entry.value;
        }).observe({type:'layout-shift',buffered:true});
      });
      await page.goto(origin + '/pos',{waitUntil:'load'});
      await ready();
      await page.waitForFunction(() => window.qaPerf.lcp > 0);
      const metrics = await page.evaluate(() => ({
        ...window.qaPerf, fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
        ttfb:performance.getEntriesByType('navigation')[0].responseStart,
      }));
      results.perf.push({ case:'D13',latencyMs:100,downloadBytesPerSec:200000,...metrics });
      assert.ok(metrics.fcp > 0 && metrics.ttfb > 0);
    });
    await run('D18', 'Keep focused cloud authorization input within its card and receive the safe local response', async () => {
      await enter();
      await open('/settings');
      const preferences = page.locator('.settings-panel[aria-labelledby="display-heading"] select');
      const token = page.locator('.cloud-media-auth input');
      for (const width of [320,375,1440]) {
        for (const language of ['en','ta']) {
          await page.setViewportSize({width,height:900});
          await preferences.nth(0).selectOption(language);
          await preferences.nth(1).selectOption('extra-large');
          await token.focus();
          const bounds = await token.evaluate((input) => {
            const rect = input.getBoundingClientRect();
            return { left:rect.left,right:rect.right,viewport:innerWidth,
              cardRight:input.closest('.settings-panel').getBoundingClientRect().right,
              focused:input === document.activeElement };
          });
          results.layout.push({case:'D18',width,language,...bounds});
          assert.ok(bounds.focused && bounds.left >= 0 && bounds.right <= Math.min(bounds.viewport,bounds.cardRight));
        }
      }
      await preferences.nth(0).selectOption('en');
      await page.setViewportSize({width:320,height:900});
      const placeholder = 'qa-only-placeholder-with-no-provider-access-'.repeat(8);
      await token.fill(placeholder);
      assert.equal(await token.inputValue(), placeholder);
      assert.equal(await token.getAttribute('type'), 'password');
      const submit = b('Connect cloud sync');
      await token.press('Tab');
      assert.equal(await submit.evaluate((node) => node === document.activeElement), true);
      await submit.press('Shift+Tab');
      assert.equal(await token.evaluate((node) => node === document.activeElement), true);
      await token.press('Tab');
      const [reply] = await Promise.all([
        page.waitForResponse((response) => new URL(response.url()).pathname === '/api/cloudinary'),
        press(submit, 'Enter', 'Submit the synthetic token to the local guard'),
      ]);
      assert.equal(reply.status(),503);
      assert.equal((await reply.json()).error,'unconfigured');
      await page.getByRole('alert').filter({hasText:/cloud/i}).waitFor();
      await shot('D18-cloud-guard-320');
    });
  } else if (suite === 'resume') {
    await run('D01', 'Verify full demo navigation allowlist and denied direct routes by role', async () => {
      const counter = ['/', '/pos', '/customers', '/repairs', '/reloads', '/invoices', '/settings'];
      const management = ['/products', '/inventory', '/finance', '/reports'];
      for (const [role, allowed] of [
        ['cashier', counter], ['manager', [...counter, ...management]], ['admin', routes.map(([route]) => route)],
      ]) {
        await enter(role);
        await page.locator('#workspace-navigation a[href="/"]').first().waitFor({state:'attached'});
        for (const [route] of routes) {
          assert.equal(await page.locator(`#workspace-navigation a[href="${route}"]`).count() > 0, allowed.includes(route), role + ' menu ' + route);
          await open(route);
          await page.waitForURL(origin + (allowed.includes(route) ? route : '/'));
        }
        if (role !== 'admin') assert.equal(await field('Shop name').count(), 0, role + ' lacks branding form');
      }
    });
    await run('D02', 'Hold Enter on Complete sale and verify one sale and one stock decrement', async () => {
      await enter();
      await navigate('Point of Sale', '/pos');
      const before = await db();
      await scan('2026121500012');
      await checkout();
      const complete = b('Complete sale', dialog());
      await complete.focus();
      await page.keyboard.down('Enter');
      await page.keyboard.down('Enter');
      await page.keyboard.up('Enter');
      await includes(dialog(), 'Sale completed');
      const after = await db();
      assert.equal(after.sales.length, before.sales.length + 1);
      assert.equal(after.payments.length, before.payments.length + 1);
      assert.equal(after.products.find(({sku}) => sku === 'QA-CAB-01').stock, before.products.find(({sku}) => sku === 'QA-CAB-01').stock - 1);
    });
    await run('D03', 'Reject a stale second-tab sale without overwriting the committed transaction', async (context) => {
      const first = page;
      await enter();
      await navigate('Point of Sale', '/pos');
      await scan('2026121500012');
      await checkout();
      const second = await context.newPage();
      second.setDefaultTimeout(5000);
      try {
        page = second;
        await enter();
        await navigate('Point of Sale', '/pos');
        await scan('2026121500012');
        await checkout();
        page = first;
        await click(b('Complete sale', dialog()), 'Complete sale in first tab');
        await includes(dialog(), 'Sale completed');
        const committed = await db();
        page = second;
        await click(b('Complete sale', dialog()), 'Attempt stale sale in second tab');
        await dialog().getByRole('alert').waitFor();
        assert.deepEqual(await db(), committed);
        assert.equal(await dialog().getByRole('heading', {name:'Sale completed'}).count(), 0);
        await shot('D03-stale-tab');
      } finally {
        page = first;
      }
    });
    await run('D04', 'Receive, reserve and remove a disposable IMEI and reject duplicates', async () => {
      await enter();
      await navigate('Products', '/products');
      const before = await db();
      const duplicate = before.stockUnits.find(({imei}) => imei).imei;
      const fresh = '356789012345674';
      await click(row('QA-PHN-01').getByRole('button', {name:/devices/i}), 'Open phone devices');
      await fill('IMEI', duplicate, dialog());
      await fill('Unit cost (LKR)', '12345', dialog());
      await click(b('Add device', dialog()), 'Reject duplicate IMEI');
      await includes(dialog().getByRole('alert'), 'already');
      await fill('IMEI', fresh, dialog());
      await click(b('Add device', dialog()), 'Receive new IMEI');
      const status = field('Set IMEI ' + fresh + ' status', dialog());
      await status.waitFor();
      assert.equal((await db()).stockUnits.find(({imei}) => imei === fresh).costPrice, 12345);
      await choose('Set IMEI ' + fresh + ' status', 'Reserved', dialog());
      assert.equal((await db()).stockUnits.find(({imei}) => imei === fresh).status, 'Reserved');
      assert.equal(await b('Remove IMEI ' + fresh, dialog()).count(), 0);
      await choose('Set IMEI ' + fresh + ' status', 'In stock', dialog());
      page.once('dialog', (prompt) => prompt.accept());
      await click(b('Remove IMEI ' + fresh, dialog()), 'Confirm removal of received IMEI');
      await status.waitFor({state:'hidden'});
      assert.deepEqual((await db()).stockUnits, before.stockUnits);
      assert.deepEqual((await db()).sales, before.sales);
    });
    await run('D05', 'Record employee advance and repayment without changing salary paid', async () => {
      await enter();
      await navigate('Employees', '/employees');
      const employee = row('QA Staff').first();
      for (const [kind, amount] of [['Advance','2500'],['Advance repayment','750']]) {
        await click(b('Pay', employee), 'Open payroll record for ' + kind);
        await choose('Payment type', kind, dialog());
        await fill('Amount (LKR)', amount, dialog());
        await click(b('Save payment', dialog()), 'Save ' + kind);
        await dialog().waitFor({state:'hidden'});
      }
      const after = await db();
      assert.ok(after.salaryPayments.some(({type,amount}) => type === 'Advance' && amount === 2500));
      assert.ok(after.salaryPayments.some(({type,amount}) => type === 'Advance repayment' && amount === 750));
      assert.equal(after.salaryPayments.filter(({type}) => type === 'Salary').length, 0);
      assert.match(await employee.getByRole('cell').nth(5).innerText(), /1,750/, 'Advance balance after same-day repayment');
      await shot('D05-payroll-advance-fixed');
      const balance = employee.getByRole('cell').nth(5);
      for (const [kind, amount, expected] of [
        ['Advance repayment', '1750', '0'],
        ['Advance repayment', '100', '0'],
        ['Advance', '525', '525'],
      ]) {
        await click(b('Pay', employee), `Open payroll record for ${kind}`);
        await choose('Payment type', kind, dialog());
        await fill('Amount (LKR)', amount, dialog());
        await click(b('Save payment', dialog()), `Save ${kind}`);
        await dialog().waitFor({state:'hidden'});
        assert.equal((await balance.innerText()).replace(/\s+/g,' '), `LKR ${expected}`);
      }
      const recorded = (await db()).salaryPayments;
      assert.equal(recorded.length, after.salaryPayments.length + 3);
      assert.deepEqual(recorded.slice(-after.salaryPayments.length), after.salaryPayments);
      await page.reload();
      assert.equal((await balance.innerText()).replace(/\s+/g,' '), 'LKR 525');
      assert.deepEqual((await db()).salaryPayments, recorded);
      await shot('D05-payroll-advance-reload');
    });
    await run('D17', 'Apply backdated advances and cap repayments at the balance on their date', async () => {
      await enter();
      await navigate('Employees','/employees');
      const employee = row('QA Staff').first();
      for (const [kind, date, amount] of [
        ['Advance', '2026-12-03', '900'],
        ['Advance', '2026-12-01', '300'],
        ['Advance repayment', '2026-12-02', '400'],
      ]) {
        await click(b('Pay', employee), `Open payroll record for ${kind}`);
        await choose('Payment type', kind, dialog());
        await fill('Date', date, dialog());
        await fill('Amount (LKR)', amount, dialog());
        await click(b('Save payment', dialog()), `Save dated ${kind}`);
        await dialog().waitFor({state:'hidden'});
      }
      await page.reload();
      await includes(employee.getByRole('cell').nth(5), '900');
      assert.equal((await db()).salaryPayments.length, 3);
    });
    await run('D06', 'Edit customer details and inspect linked invoice history after reload', async () => {
      await enter();
      await navigate('Customers', '/customers');
      const before = await db();
      await click(b('Edit QA Credit Customer', row('QA Credit Customer')), 'Edit customer with unpaid sale');
      await fill('Name', 'QA Credit Customer Updated', dialog());
      await click(b('Save customer', dialog()), 'Save renamed customer');
      await dialog().waitFor({state:'hidden'});
      await page.reload();
      const customer = row('QA Credit Customer Updated');
      await customer.waitFor();
      await click(b('History', customer), 'Open purchase history');
      await includes(dialog(), 'INV-20261215-002');
      const after = await db();
      assert.deepEqual(after.sales,before.sales);
      assert.deepEqual(after.payments,before.payments);
    });
    await run('D07', 'Archive and reactivate a catalog listing without rewriting historical sales', async () => {
      await enter();
      await navigate('Products', '/products');
      const before = await db();
      const product = row('QA-CAB-01');
      for (const desired of [false, true]) {
        await click(product.getByRole('button', {name:/^Edit QA USB-C cable/}), 'Edit cable listing');
        await dialog().getByRole('checkbox', {name:'Active',exact:true}).setChecked(desired);
        if (!desired) page.once('dialog', (prompt) => prompt.accept());
        await click(b('Save',dialog()), 'Save listing active state ' + desired);
        await dialog().waitFor({state:'hidden'});
        assert.equal((await db()).products.find(({sku}) => sku === 'QA-CAB-01').active, desired);
      }
      assert.deepEqual((await db()).sales,before.sales);
    });
    await run('D08', 'Restore a downloaded image-inclusive backup into a fresh browser profile', async () => {
      const first = page;
      await enter();
      await navigate('Settings', '/settings');
      await page.getByLabel(/^Upload shop logo/).setInputFiles({name:'qa-checkpoint.png',mimeType:'image/png',buffer:png});
      await includes(page.getByRole('status'), 'Preview ready');
      await click(b('Save changes'), 'Save staged PNG');
      await includes(page.getByRole('status'), 'Settings saved');
      const original = await db();
      await navigate('Backup', '/backup');
      const [download] = await Promise.all([page.waitForEvent('download'),click(b('Download backup'),'Download portable image backup')]);
      const bytes = await readFile(await download.path());
      const fresh = await browser.newContext();
      await fresh.route('**/*', (request) => new URL(request.request().url()).origin === origin ? request.continue() : request.abort());
      try {
        page = await fresh.newPage();
        page.setDefaultTimeout(5000);
        await enter();
        await navigate('Backup', '/backup');
        page.once('dialog', (prompt) => prompt.accept());
        await page.locator('input[type=file]').setInputFiles({name:'portable-qa-checkpoint.json',mimeType:'application/json',buffer:bytes});
        await includes(page.getByRole('status'),'Imported portable-qa-checkpoint.json');
        await page.reload();
        const restored = await db();
        assert.deepEqual(restored.sales,original.sales);
        const logo = restored.settings.branding.logoId;
        assert.ok(logo);
        const restoredBytes = await page.evaluate((id) => new Promise((resolve, reject) => {
          const open = indexedDB.open('mobile-store-pos-media');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const connection = open.result;
            const request = connection.transaction('images').objectStore('images').get(id);
            request.onerror = () => reject(request.error);
            request.onsuccess = async () => {
              connection.close();
              resolve([...new Uint8Array(await request.result.arrayBuffer())]);
            };
          };
        }), logo);
        assert.deepEqual(restoredBytes,[...png]);
      } finally {
        page = first;
        await fresh.close();
      }
    });
  } else if (suite === 'controls') {
    await run('C01', 'Keyboard skip link moves focus to main on all workspace routes', async () => {
      await enter();
      for (const [route] of routes) {
        await open(route);
        const skip = page.locator('a[href="#main-content"]');
        await skip.focus();
        await press(skip, 'Enter', 'Skip to main content');
        assert.equal(await page.evaluate(() => location.hash), '#main-content');
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'main-content');
      }
    });
    await run('C02', 'Cart quantity, discount, removal and payment controls', async () => {
      await enter();
      await navigate('Point of Sale', '/pos');
      await scan('2026121500012');
      const rowTotal = page.locator('.cart-line-total');
      await click(b('Increase quantity'), 'Increase quantity');
      await includes(rowTotal, '3,000');
      await click(b('Decrease quantity'), 'Decrease quantity');
      await includes(rowTotal, '1,500');
      await fill('Discount (LKR)', '100');
      await includes(page.locator('.cart-total'), '1,400');
      await checkout();
      for (const name of ['Card', 'Credit', 'Cash']) {
        await click(b(name, dialog()), name);
        assert.equal(await b(name, dialog()).getAttribute('aria-pressed'), 'true');
      }
      await click(b('Back to sale', dialog()), 'Back to sale');
      await dialog().waitFor({ state: 'hidden' });
      await checkout();
      await click(b('Close checkout', dialog()), 'Close checkout');
      await dialog().waitFor({ state: 'hidden' });
      await scan('2026121500029');
      await click(b('Close device selector', dialog()), 'Close device selector');
      await scan('2026121500029');
      await click(b('Cancel', dialog()), 'Cancel device selection');
      await scan('2026121500029');
      await click(page.locator('.picker-unit:not(:disabled)').first(), 'Select phone IMEI');
      await click(b('Remove QA Android handset'), 'Remove QA Android handset');
      assert.equal(await page.locator('.cart-line').count(), 1);
      await click(b('Clear'), 'Clear');
      await includes(page.locator('.cart-empty'), 'Your cart is ready');
    });
    await run('C03', 'Receipt actions call browser print and return to a new cart', async (context) => {
      await context.addInitScript(() => { window.print = () => { window.qaPrintCalls = (window.qaPrintCalls ?? 0) + 1; }; });
      await enter();
      await navigate('Point of Sale', '/pos');
      await scan('2026121500012');
      await checkout();
      await click(b('Complete sale', dialog()), 'Complete sale');
      await dialog().filter({ hasText: 'Sale completed' }).waitFor();
      await click(b('Print invoice', dialog()), 'Print invoice');
      await page.waitForFunction(() => window.qaPrintCalls === 1);
      await click(b('Start another sale', dialog()), 'Start another sale');
      await dialog().waitFor({ state: 'hidden' });
      await includes(page.locator('.cart-empty'), 'Your cart is ready');
      await navigate('Invoices', '/invoices');
      await click(b('Reprint', row('INV-20261215-002')), 'Reprint');
      await click(b('Print invoice', dialog()), 'Print invoice');
      await page.waitForFunction(() => window.qaPrintCalls === 2);
    });
    await run('C04', 'Table regions accept focus and keyboard scrolling when columns overflow', async () => {
      await enter();
      await page.setViewportSize({ width: 390, height: 844 });
      for (const route of ['/', '/products', '/inventory', '/customers', '/finance', '/reloads', '/employees', '/reports', '/invoices', '/users']) {
        await open(route);
        const regions = page.locator('.table-wrap[tabindex="0"]:visible');
        for (let index = 0; index < await regions.count(); index++) {
          const region = regions.nth(index);
          await region.focus();
          const metrics = await region.evaluate((node) => ({
            focused: document.activeElement === node, overflows: node.scrollWidth > node.clientWidth, x: node.scrollLeft,
          }));
          assert.equal(metrics.focused, true);
          if (!metrics.overflows) continue;
          await press(region, 'ArrowRight', 'Scrollable table');
          await page.waitForFunction((node) => node.scrollLeft > 0, await region.elementHandle());
        }
      }
    });
    await run('C05', 'Archive a disposable catalog listing while preserving its historical sale', async () => {
      await enter();
      await navigate('Products', '/products');
      const before = await db();
      await click(page.getByRole('button', { name: /^Edit QA USB-C cable/ }), 'Edit cable archive target');
      await dialog().getByRole('checkbox', { name: 'Active', exact: true }).uncheck();
      results.actions.push({ case: activeCase, page: current(), control: 'Active', interaction: 'uncheck' });
      page.once('dialog', (prompt) => prompt.accept());
      await click(b('Save', dialog()), 'Archive product');
      await dialog().waitFor({ state: 'hidden' });
      const after = await db();
      assert.equal(after.products.find(({ sku }) => sku === 'QA-CAB-01').active, false);
      assert.deepEqual(after.sales, before.sales);
    });
    await run('C06', 'Repair filters and confirmed deletion of the synthetic repair', async () => {
      await enter();
      await navigate('Repairs', '/repairs');
      await click(page.getByRole('button', { name: /^Ready for pickup/ }), 'Ready for pickup filter');
      assert.equal(await b('QA-REP-001').count(), 0);
      await click(page.getByRole('button', { name: /^All jobs/ }), 'All jobs filter');
      await b('QA-REP-001').waitFor();
      page.once('dialog', (prompt) => prompt.accept());
      await click(b('Delete QA-REP-001'), 'Delete QA-REP-001');
      await b('QA-REP-001').waitFor({ state: 'hidden' });
      assert.equal((await db()).repairs.some(({ ticketNumber }) => ticketNumber === 'QA-REP-001'), false);
    });
    await run('C07', 'Change display toggles and restore defaults', async () => {
      await enter();
      await navigate('Settings', '/settings');
      for (const name of ['High contrast', 'Reduce motion']) {
        const toggle = page.getByRole('checkbox', { name });
        await click(toggle, name);
        assert.equal(await toggle.isChecked(), true);
      }
      await choose('Icon size', 'extra-large');
      await choose('Display size', 'normal');
      await click(b('Restore display defaults'), 'Restore display defaults');
      assert.equal(await page.getByRole('checkbox', { name: 'High contrast' }).isChecked(), false);
      assert.equal(await page.getByRole('checkbox', { name: 'Reduce motion' }).isChecked(), false);
      assert.equal(await page.locator('html').evaluate((element) => element.style.getPropertyValue('--ui-scale')), '1.15');
    });
    await run('C08', 'Toggle every report disclosure and inspect its corresponding content', async () => {
      await enter();
      await navigate('Reports', '/reports');
      const summaries = page.locator('details > summary');
      assert.ok(await summaries.count() > 0);
      for (let index = 0; index < await summaries.count(); index++) {
        const summary = summaries.nth(index);
        const details = summary.locator('..');
        const initial = await details.evaluate((node) => node.open);
        const name = await summary.innerText();
        await click(summary, name);
        assert.equal(await details.evaluate((node) => node.open), !initial);
        const region = details.locator('.table-wrap');
        if (await region.isVisible()) {
          await region.focus();
          assert.equal(await region.evaluate((node) => document.activeElement === node), true);
        }
        await click(summary, name);
        assert.equal(await details.evaluate((node) => node.open), initial);
      }
    });
    await run('C09', 'Exercise unconfigured localhost cloud and Atlas forms with a synthetic placeholder', async () => {
      await enter();
      await navigate('Settings', '/settings');
      const placeholder = 'qa-only-placeholder-with-no-provider-access';
      await fill('Development access token', placeholder);
      const [cloud] = await Promise.all([
        page.waitForResponse((response) => new URL(response.url()).pathname === '/api/cloudinary'),
        click(b('Connect cloud sync'), 'Connect cloud sync'),
      ]);
      assert.equal(cloud.status(), 503);
      assert.equal((await cloud.json()).error, 'unconfigured');
      await page.getByRole('alert').filter({ hasText: /cloud/i }).waitFor();
      await click(page.getByRole('link', { name: 'Open Atlas workspace' }), 'Open Atlas workspace link');
      await includes(page.getByRole('heading'), 'Atlas development workspace');
      await fill('Atlas development token', placeholder);
      const [atlas] = await Promise.all([
        page.waitForResponse((response) => new URL(response.url()).pathname === '/api/atlas'),
        click(b('Open Atlas workspace'), 'Open Atlas workspace form'),
      ]);
      assert.equal(atlas.status(), 503);
      assert.equal((await atlas.json()).error, 'configuration');
      await includes(page.getByRole('alert'), 'Atlas configuration is missing or invalid');
      await click(page.getByRole('link', { name: 'Open browser demo' }), 'Open browser demo');
      await includes(page.getByRole('heading'), 'Overview');
    });
    await run('C10', 'Discard shop draft and verify named color presets', async () => {
      await enter();
      await navigate('Settings', '/settings');
      const originals = (await db()).settings;
      await fill('Shop name', 'QA unsaved shop');
      await includes(body(), 'Unsaved changes');
      page.once('dialog', (prompt) => prompt.accept());
      await click(b('Cancel'), 'Cancel shop draft');
      assert.equal(await field('Shop name').inputValue(), originals.shopName);
      assert.deepEqual((await db()).settings, originals);
      await click(b('Blue preset'), 'Blue preset');
      assert.equal(await field('Primary color').inputValue(), '#1d4e89');
      await click(b('Default colors'), 'Default colors');
      assert.notEqual(await field('Primary color').inputValue(), '#1d4e89');
    });
    await run('C11', 'Add, select, replace and remove a disposable background image', async () => {
      await enter();
      await navigate('Settings', '/settings');
      async function upload(name) {
        await page.getByLabel(new RegExp('^' + name))
          .setInputFiles({ name: 'qa-background.png', mimeType: 'image/png', buffer: png });
        results.actions.push({ case: activeCase, page: current(), control: name, interaction: 'select file' });
      }
      await upload('Add background photo');
      await b('Use photo').waitFor();
      await click(b('Save changes'), 'Save background');
      await includes(page.getByRole('status'), 'Settings saved');
      const first = (await db()).settings.branding.activeBackground;
      assert.ok(first);
      await click(b('Restore original background'), 'Restore original background');
      assert.equal(await b('Use photo').getAttribute('aria-pressed'), 'false');
      await click(b('Use photo'), 'Use photo');
      assert.equal(await b('Use photo').getAttribute('aria-pressed'), 'true');
      await upload('Replace photo');
      await includes(page.getByRole('status'), 'Preview ready');
      await click(b('Save changes'), 'Save replacement');
      await includes(page.getByRole('status'), 'Settings saved');
      const replacement = (await db()).settings.branding.activeBackground;
      assert.ok(replacement && replacement !== first);
      page.once('dialog', (prompt) => prompt.accept());
      await click(b('Remove', page.locator('.photo-gallery')), 'Remove background');
      await click(b('Save changes'), 'Save background removal');
      await includes(page.getByRole('status'), 'Settings saved');
      assert.deepEqual((await db()).settings.branding.backgrounds, []);
    });
    await run('C12', 'Verify default filter controls and disabled checkout and out-of-stock states', async () => {
      await enter();
      await navigate('Point of Sale', '/pos');
      assert.equal(await page.locator('.checkout-button').isDisabled(), true);
      assert.equal(await field('Discount (LKR)').isDisabled(), true);
      const outOfStock = page.getByRole('button', { name: /QA Out-of-stock adapter/ });
      assert.equal(await outOfStock.isDisabled(), true);
      const phone = page.getByRole('button', { name: /QA Android handset/ });
      await click(b('QA Phones'), 'QA Phones filter');
      assert.equal(await outOfStock.count(), 0);
      assert.equal(await phone.count(), 1);
      await click(b('QA Accessories'), 'QA Accessories filter');
      assert.equal(await phone.count(), 0);
      assert.equal(await outOfStock.count(), 1);
      await click(b('All'), 'All products in POS');
      assert.equal(await outOfStock.count(), 1);
      assert.equal(await phone.count(), 1);
      await click(page.getByRole('button', { name: /QA USB-C cable/ }), 'Add QA cable tile');
      await includes(page.locator('.cart-line'), 'QA-CAB-01');
      await navigate('Products', '/products');
      await click(b('QA Phones'), 'QA Phones catalog filter');
      assert.equal(await row('QA-CAB-01').count(), 0);
      await click(b('QA Accessories'), 'QA Accessories catalog filter');
      assert.equal(await row('QA-PHN-01').count(), 0);
      assert.equal(await row('QA-CAB-01').count(), 1);
      await click(b('All products'), 'All products');
      assert.equal(await row('QA-CAB-01').count(), 1);
      assert.equal(await row('QA-PHN-01').count(), 1);
      await navigate('Repairs', '/repairs');
      for (const status of ['Received', 'Waiting for parts', 'In progress', 'Ready for pickup', 'Collected']) {
        await click(page.getByRole('button', { name: new RegExp('^' + status) }), status + ' filter');
        assert.equal(await b('QA-REP-001').count(), 0);
      }
      await click(page.getByRole('button', { name: /^Diagnosing/ }), 'Diagnosing filter');
      await b('QA-REP-001').waitFor();
      await navigate('Finance', '/finance');
      await click(b('Monthly'), 'Monthly finance');
      await page.getByText('Money received this month', { exact: true }).waitFor();
      assert.equal(await page.locator('input[type=date]').count(), 0);
      await click(b('Daily'), 'Daily finance');
      await page.locator('input[type=date]').waitFor();
      await navigate('Mobile Reloads', '/reloads');
      for (const carrier of ['Mobitel', 'Hutch', 'Airtel', 'Dialog']) {
        await click(page.getByRole('button', { name: new RegExp(carrier) }).first(), carrier);
        await b(`Record ${carrier} reload`).waitFor();
      }
    });
    await run('C13', 'Select both category drafts and clear them with New category', async () => {
      await enter();
      await navigate('Products', '/products');
      await click(b('Manage categories'), 'Manage categories');
      for (const name of ['QA Accessories', 'QA Phones']) {
        await click(b(name, dialog()), name);
        assert.equal(await field('English category name', dialog()).inputValue(), name);
      }
      await click(b('New category', dialog()), 'New category');
      assert.equal(await field('English category name', dialog()).inputValue(), '');
      assert.equal(await field('Tamil category name', dialog()).inputValue(), '');
    });
    await run('C14', 'Restore business and invoice draft defaults with the original records preserved', async () => {
      await enter();
      await navigate('Settings', '/settings');
      const before = await db();
      await fill('Shop name', 'Temporary QA draft');
      await click(b('Restore default business profile'), 'Restore default business profile');
      assert.equal(await field('Shop name').inputValue(), 'Gunam Mobile');
      await page.getByRole('textbox', { name: /^Invoice footer/ }).fill('Temporary QA receipt footer');
      await click(b('Restore default invoice settings'), 'Restore default invoice settings');
      assert.notEqual(await page.getByRole('textbox', { name: /^Invoice footer/ }).inputValue(), 'Temporary QA receipt footer');
      assert.deepEqual((await db()).settings, before.settings);
      page.once('dialog', (prompt) => prompt.accept());
      await click(b('Cancel'), 'Cancel restored defaults');
      assert.equal(await field('Shop name').inputValue(), before.settings.shopName);
    });
    await run('C15', 'Check draft protection after activating the Settings skip link', async () => {
      await enter();
      await navigate('Settings', '/settings');
      const before = (await db()).settings;
      const skip = page.locator('a[href="#main-content"]');
      await skip.focus();
      await press(skip, 'Enter', 'Skip to main content');
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'main-content');
      const draft = 'QA retain this draft';
      await fill('Shop name', draft);
      const discardPrompt = page.waitForEvent('dialog');
      page.once('dialog', (prompt) => prompt.dismiss());
      await click(page.locator('#workspace-navigation a[href="/pos"]'), 'Point of Sale with unsaved draft');
      assert.match((await discardPrompt).message(), /Discard unsaved changes/);
      assert.equal(current(), '/settings');
      assert.equal(await field('Shop name').inputValue(), draft);
      assert.deepEqual((await db()).settings, before);
    });
  } else if (suite === 'extended') {
    await run('F14', 'Catalog search, empty state, price edit and history preservation', async () => {
      await enter();
      await navigate('Products', '/products');
      const before = await db();
      await fill('Search Products', 'QA-NONMATCH');
      await includes(body(), 'No products match this search.');
      await fill('Search Products', 'QA-CAB-01');
      await click(page.getByRole('button', { name: /^Edit QA USB-C cable/ }), 'Edit cable');
      await fill('Selling price', '1550', dialog());
      await click(b('Save', dialog()), 'Save product edit');
      await dialog().waitFor({ state: 'hidden' });
      const after = await db();
      assert.equal(after.products.find(({ sku }) => sku === 'QA-CAB-01').unitPrice, 1550);
      assert.deepEqual(after.sales, before.sales);
    });
    await run('F15', 'Create demo account, reject duplicate and disable the disposable profile', async () => {
      await enter();
      await navigate('Users', '/users');
      await click(b('Add user'), 'Add user');
      await inspect('add demo user');
      await fill('Name', 'QA New Clerk', dialog());
      await fill('Username', 'qa-owner', dialog());
      await click(b('Save profile', dialog()), 'Save profile');
      await includes(page.getByRole('alert'), 'already in use');
      await fill('Username', 'qa-browser-clerk', dialog());
      await choose('Role', 'cashier', dialog());
      await click(b('Save profile', dialog()), 'Save profile');
      await includes(page.getByRole('status'), 'Demo account saved');
      await click(b('Edit', row('QA New Clerk')), 'Edit demo clerk');
      await dialog().getByRole('checkbox', { name: 'Active profile' }).uncheck();
      results.actions.push({ case: activeCase, page: current(), control: 'Active profile', interaction: 'uncheck' });
      page.once('dialog', (prompt) => prompt.accept());
      await click(b('Save profile', dialog()), 'Disable demo clerk');
      await dialog().waitFor({ state: 'hidden' });
      assert.equal((await db()).users.find(({ username }) => username === 'qa-browser-clerk').active, false);
    });
    await run('F16', 'Download report CSV and search an invoice', async () => {
      await enter();
      await navigate('Reports', '/reports');
      await fill('Report date', '2026-12-15');
      const [download] = await Promise.all([page.waitForEvent('download'), click(b('Export CSV'), 'Export CSV')]);
      const csv = await readFile(await download.path(), 'utf8');
      assert.match(csv, /2026-12-15,28900\.00,/);
      await navigate('Invoices', '/invoices');
      await fill('Search invoice, customer or IMEI', 'INV-20261215-002');
      assert.equal(await row('INV-20261215-002').count(), 1);
      assert.equal(await row('INV-20261215-001').count(), 0);
    });
    await run('F17', 'Reject invalid restore and rehearse simulated backup copy', async () => {
      await enter();
      await navigate('Backup', '/backup');
      const before = await db();
      await page.locator('input[type=file]').setInputFiles({ name: 'invalid-qa.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
      results.actions.push({ case: activeCase, page: current(), control: 'Choose backup file', interaction: 'select invalid file' });
      await includes(page.getByRole('alert'), 'not a supported');
      assert.deepEqual(await db(), before);
      await click(b('Save simulated copy'), 'Save simulated copy');
      await includes(page.getByRole('status'), 'Simulated backup saved');
      page.once('dialog', (prompt) => prompt.accept());
      await click(b('Restore copy'), 'Restore copy');
      await includes(page.getByRole('status'), 'Simulated browser backup restored');
      assert.deepEqual((await db()).sales, before.sales);
    });
    await run('F18', 'Use all four local image controls and reject a non-image', async () => {
      await enter();
      await navigate('Settings', '/settings');
      const file = { name: 'qa-swatch.png', mimeType: 'image/png', buffer: png };
      async function upload(name) {
        const control = page.getByLabel(new RegExp('^' + name));
        await control.setInputFiles(file);
        results.actions.push({ case: activeCase, page: current(), control: name, interaction: 'select file' });
        await includes(control.locator('..').getByRole('status'), 'Preview ready');
      }
      await page.getByLabel(/^Upload shop logo/).setInputFiles({ name: 'invalid.txt', mimeType: 'text/plain', buffer: Buffer.from('QA') });
      await includes(page.getByRole('alert'), 'Choose a valid');
      await upload('Upload shop logo');
      await upload('Add background photo');
      await page.getByRole('checkbox', { name: 'Use shop logo' }).uncheck();
      results.actions.push({ case: activeCase, page: current(), control: 'Use shop logo', interaction: 'uncheck' });
      await upload('Upload invoice logo');
      await click(b('Save changes'), 'Save changes');
      await includes(page.getByRole('status'), 'Settings saved.');
      await navigate('Products', '/products');
      await click(page.getByRole('button', { name: /^Edit QA USB-C cable/ }), 'Edit cable');
      await upload('Upload product image');
      await click(b('Save', dialog()), 'Save product edit');
      await dialog().waitFor({ state: 'hidden' });
      const after = await db();
      const refs = [after.settings.branding.logoId, after.settings.branding.activeBackground, after.settings.invoice.logoId,
        after.products.find(({ sku }) => sku === 'QA-CAB-01').imageId];
      assert.equal(new Set(refs).size, 4);
      assert.deepEqual(refs.map((id) => after.media.find((record) => record.id === id)?.purpose),
        ['shop-logo', 'background', 'invoice-logo', 'product']);
    });
  } else {
    await run('S01', 'Entry, desktop navigation and screenshots for each Owner route', async () => {
      await open('/login');
      await inspect('entry');
      await shot('login');
      await enter();
      for (const [route, label] of routes) {
        if (route !== '/') await navigate(label, route);
        await inspect('desktop default');
        await shot(route.slice(1) || 'dashboard');
      }
      const menu = page.getByRole('button', { name: /collapse sidebar|collapse navigation/i });
      if (await menu.isVisible()) await click(menu, 'Collapse navigation');
    });
    await run('A01', 'Cashier POS access, hidden Users, direct route redirect', async () => {
      await enter('cashier');
      await navigate('Point of Sale', '/pos');
      assert.equal(await page.locator('nav a[href="/users"]').count(), 0);
      await open('/users');
      await page.waitForURL(origin + '/');
      await inspect('cashier dashboard');
    });
    await run('A02', 'Manager authorized Products and Owner-only routes hidden', async () => {
      await enter('manager');
      await navigate('Products', '/products');
      assert.equal(await page.locator('nav a[href="/users"]').count(), 0);
      await open('/users');
      await page.waitForURL(origin + '/');
    });
    await run('F01', 'Cash barcode sale, sequential keyboard, refresh and persisted records', async () => {
      await enter();
      await navigate('Point of Sale', '/pos');
      await scan('2026121500012');
      await press(field('Scan barcode or search products'), 'Enter', 'Empty scanner field');
      await scan('0000000000000');
      await includes(page.getByRole('alert'), 'No product found');
      await checkout();
      await inspect('cash checkout');
      await click(b('Complete sale'), 'Complete sale');
      await includes(dialog(), 'INV-');
      await shot('cash-sale');
      const after = await db();
      const sale = after.sales.at(-1);
      assert.equal(sale.paymentMethod, 'Cash');
      assert.equal(sale.items[0].quantity, 1);
      assert.equal(after.payments.at(-1).saleId, sale.id);
      assert.equal(after.products.find((p) => p.sku === 'QA-CAB-01').stock, 7);
      await open('/invoices');
      await click(b('Reprint', row(sale.invoiceNumber)), 'Reprint');
      await page.locator('.print-invoice').filter({ hasText: sale.invoiceNumber }).waitFor({ state: 'attached' });
      await page.emulateMedia({ media: 'print' });
      await shot('receipt-print-css');
    });
    await run('F02', 'Select serialized phone and finish card sale', async () => {
      await enter();
      await navigate('Point of Sale', '/pos');
      await scan('2026121500029');
      await inspect('IMEI picker');
      const before = await db();
      const unit = before.stockUnits.find((u) => u.status === 'In stock');
      await click(page.locator('.picker-unit').filter({ hasText: unit.imei }), 'Available IMEI');
      await checkout();
      await click(b('Card'), 'Card');
      await click(b('Complete sale'), 'Complete sale');
      await includes(dialog(), 'INV-');
      const after = await db();
      assert.equal(after.sales.at(-1).items[0].imei, unit.imei);
      assert.equal(after.sales.at(-1).paymentMethod, 'Card');
      assert.equal(after.stockUnits.find((u) => u.id === unit.id).status, 'Sold');
    });
    await run('F03', 'Credit validation and partial payment', async () => {
      await enter();
      await navigate('Point of Sale', '/pos');
      await scan('2026121500012');
      await checkout();
      await click(b('Credit'), 'Credit');
      await click(b('Complete sale'), 'Complete sale');
      await includes(page.getByRole('alert'), 'Choose a customer');
      const before = await db();
      const customer = before.customers.find((c) => c.outstanding > 0);
      await choose('Customer', customer.id, dialog());
      await dialog().locator('input[type=number]').fill('500');
      await click(b('Complete sale'), 'Complete sale');
      await includes(dialog(), 'INV-');
      const after = await db();
      assert.equal(after.sales.at(-1).amountPaid, 500);
      assert.equal(after.customers.find(({ id }) => id === customer.id).outstanding, customer.outstanding + 1000);
    });
    await run('F04', 'Accessory quantity validation and adjustment', async () => {
      await enter();
      await navigate('Inventory', '/inventory');
      const before = await db();
      const product = before.products.find(({ sku }) => sku === 'QA-CAB-01');
      await choose('Product', product.id);
      await fill('Unit change', '-9');
      await click(b('Save stock movement'), 'Save stock movement');
      await includes(page.getByRole('alert'), 'Cannot remove more');
      await fill('Unit change', '2');
      await fill('Reason', 'QA counted stock');
      await click(b('Save stock movement'), 'Save stock movement');
      assert.equal((await db()).products.find(({ id }) => id === product.id).stock, 10);
    });
    await run('F05', 'Create bilingual category and disposable product', async () => {
      await enter();
      await navigate('Products', '/products');
      await click(b('Manage categories'), 'Manage categories');
      await inspect('manage categories');
      await fill('English category name', 'QA cases');
      await fill('Tamil category name', 'சோதனை');
      await click(b('Save category'), 'Save category');
      const category = (await db()).categories.find((entry) => entry.en === 'QA cases');
      assert.ok(category);
      await click(b('Close', dialog()), 'Close category dialog');
      await click(b('Add product'), 'Add product');
      await inspect('add product');
      await fill('Name', 'QA clear case');
      await fill('SKU', 'QA-BROWSER-CASE');
      await choose('Category', category.id, dialog());
      await fill('Selling price', '2000');
      await click(b('Save', dialog()), 'Save product');
      await includes(body(), 'QA clear case');
      assert.equal((await db()).products.find((p) => p.sku === 'QA-BROWSER-CASE').unitPrice, 2000);
    });
    await run('F06', 'Create customer and record separate repayment', async () => {
      await enter();
      await navigate('Customers', '/customers');
      await click(b('Add customer'), 'Add customer');
      await inspect('add customer');
      await fill('Name', 'QA Browser Customer');
      await fill('Phone', '0770000000');
      await fill('Credit limit (LKR)', '3000');
      await click(b('Save customer'), 'Save customer');
      await includes(body(), 'QA Browser Customer');
      const before = await db();
      await click(b('Repay', row('QA Credit Customer')), 'Repay');
      await fill('Amount (LKR)', '500');
      await click(b('Record repayment'), 'Record repayment');
      const after = await db();
      assert.equal(after.customers.find((c) => c.name === 'QA Credit Customer').outstanding, 500);
      assert.deepEqual(after.sales, before.sales);
    });
    await run('F07', 'Reject repair overpayment, create ticket and advance status', async () => {
      await enter();
      await navigate('Repairs', '/repairs');
      await click(b('New repair job'), 'New repair job');
      await inspect('new repair');
      await fill('Device model', 'QA browser handset');
      await fill('Reported issue', 'Intermittent charging');
      await fill('Customer charge (LKR)', '1500');
      await fill('Amount received (LKR)', '1800');
      await click(b('Create repair ticket'), 'Create repair ticket');
      await includes(page.getByRole('alert'), 'cannot exceed');
      await fill('Amount received (LKR)', '500');
      await click(b('Create repair ticket'), 'Create repair ticket');
      const ticket = (await db()).repairs.find(({ device }) => device === 'QA browser handset');
      assert.ok(ticket);
      await choose(`Update ${ticket.ticketNumber} status`, 'Ready for pickup');
      assert.equal((await db()).repairs.find(({ id }) => id === ticket.id).status, 'Ready for pickup');
    });
    await run('F08', 'Income, expenses and report period controls', async () => {
      await enter();
      await navigate('Finance', '/finance');
      for (const [kind, value] of [['income', '1000'], ['expense', '250']]) {
        await click(b(`Add ${kind}`), `Add ${kind}`);
        await fill('Description', `QA browser ${kind}`);
        await fill('Amount (LKR)', value);
        await click(b('Save', dialog()), `Save ${kind}`);
        assert.ok((await db())[`${kind}s`].some((entry) => entry.description === `QA browser ${kind}`));
      }
      await navigate('Reports', '/reports');
      await click(b('Monthly report'), 'Monthly report');
      await includes(page.getByRole('heading'), 'Monthly summary');
      await click(b('Daily report'), 'Daily report');
      await includes(page.getByRole('heading'), 'Daily summary');
    });
    await run('F09', 'Record synthetic mobile reload and staff salary', async () => {
      await enter();
      await navigate('Mobile Reloads', '/reloads');
      await page.locator('input[inputmode=tel]').fill('0770000000');
      await fill('Reload value (LKR)', '500');
      await fill('Provider cost', '450');
      await click(page.locator('.reload-submit'), 'Record reload');
      assert.equal((await db()).reloads[0].profit, 50);
      await navigate('Employees', '/employees');
      const employee = (await db()).employees.find(({ active }) => active);
      await click(b('Pay', row(employee.name)), 'Pay');
      await fill('Amount (LKR)', '2500');
      await click(b('Save payment'), 'Save payment');
      assert.ok((await db()).salaryPayments.some((entry) => entry.employeeId === employee.id && entry.amount === 2500));
    });
    await run('F19', 'Reject invalid reload inputs and reconcile a valid reload after refresh', async () => {
      await enter();
      await navigate('Mobile Reloads', '/reloads');
      const before = await db();
      await page.locator('input[inputmode=tel]').fill('0770000001');
      await fill('Reload value (LKR)', '500');
      await fill('Charge customer', '499');
      await click(page.locator('.reload-submit'), 'Reject charge below face value');
      await includes(page.getByRole('alert'), 'Check the reload value, provider cost and customer charge.');
      assert.deepEqual(await db(), before);
      await shot('reload-invalid-amount');
      await fill('Charge customer', '515');
      await fill('Provider cost', '515.25');
      await click(page.locator('.reload-submit'), 'Reject fractional provider cost');
      await includes(page.getByRole('alert'), 'Check the reload value, provider cost and customer charge.');
      assert.deepEqual(await db(), before);
      await fill('Provider cost', '480');
      await click(page.locator('.reload-submit'), 'Record valid reload');
      await includes(page.getByRole('status'), 'Dialog reload recorded');
      const { reference, amount, providerCost, chargedAmount, profit } = (await db()).reloads[0];
      assert.deepEqual({ amount, providerCost, chargedAmount, profit },
        { amount: 500, providerCost: 480, chargedAmount: 515, profit: 35 });
      await page.reload();
      await row(reference).waitFor();
      await includes(row(reference), '515');
      await includes(row(reference), '35');
      await shot('reload-valid-after-refresh');
      await navigate('Reports', '/reports');
      await click(page.locator('summary').filter({ hasText: 'Completed reloads in period' }), 'Expand completed reloads');
      await includes(row(reference), '515');
      await includes(row(reference), '35');
      await includes(page.locator('.finance-metric').filter({ hasText: 'Expenses & costs' }), '480');
      await includes(page.locator('.finance-metric').filter({ hasText: 'Money received' }), '515');
      await includes(page.locator('.finance-metric').filter({ hasText: 'Estimated net profit' }), '35');
      await shot('reload-report-reconciliation');
    }, { keepTrace: true });
    await run('F10', 'Save shop profile and persist Tamil and display preferences', async () => {
      await enter();
      await navigate('Settings', '/settings');
      await fill('Shop name', 'QA Browser Shop');
      await fill('Primary phone', '0770000000');
      await fill('Email', 'qa-browser@example.invalid');
      await page.getByRole('textbox', { name: /^Shop address/ }).fill('QA browser address');
      results.actions.push({ case: activeCase, page: current(), control: 'Shop address', interaction: 'fill' });
      await click(b('Save changes'), 'Save changes');
      await choose('Display size', 'extra-large');
      await choose('Icon size', 'normal');
      await choose('Language', 'ta');
      await page.reload();
      await ready();
      assert.equal(await page.locator('html').getAttribute('lang'), 'ta-LK');
      assert.equal((await db()).settings.shopName, 'QA Browser Shop');
      await shot('settings-tamil-130');
    });
    await run('F11', 'Portable backup download and UI restore', async () => {
      await enter();
      await navigate('Backup', '/backup');
      const [download] = await Promise.all([page.waitForEvent('download'), click(page.getByRole('button', { name: /download.*backup/i }).first(), 'Download backup')]);
      const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
      assert.ok(JSON.stringify(backup).includes('INV-20261215-002'));
      page.once('dialog', (prompt) => prompt.accept());
      await page.locator('input[type=file]').setInputFiles({ name: 'qa-browser-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
      await includes(page.getByRole('status'), 'qa-browser-backup.json');
      assert.ok((await db()).sales.some((sale) => sale.invoiceNumber === 'INV-20261215-002'));
    });
    await run('F12', 'Offline checkout without network call', async (context) => {
      await enter();
      await navigate('Point of Sale', '/pos');
      await context.setOffline(true);
      await scan('2026121500012');
      await checkout();
      await click(b('Complete sale'), 'Complete sale');
      await includes(dialog(), 'INV-');
      assert.equal((await db()).sales.length, 3);
      await context.setOffline(false);
    });
    await run('F13', 'Local image upload and IndexedDB persistence', async () => {
      await enter();
      await navigate('Settings', '/settings');
      const upload = page.getByLabel(/Upload shop logo/);
      await upload.setInputFiles({ name: 'qa-pixel.png', mimeType: 'image/png', buffer: png });
      results.actions.push({ case: activeCase, page: current(), control: 'Upload shop logo', interaction: 'select file' });
      await includes(page.getByRole('status'), 'Preview ready');
      await click(b('Save changes'), 'Save changes after image selection');
      await includes(page.getByRole('status'), 'Settings saved.');
      const saved = await db();
      const logoId = saved.settings.branding.logoId;
      assert.ok(saved.media.some((record) => record.id === logoId && record.storageProvider === 'local'));
      await page.reload();
      await ready();
      const byteCount = await page.evaluate((id) => new Promise((resolve, reject) => {
        const open = indexedDB.open('mobile-store-pos-media', 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const connection = open.result;
          const read = connection.transaction('images').objectStore('images').get(id);
          read.onsuccess = () => { connection.close(); resolve(read.result?.size ?? 0); };
          read.onerror = () => { connection.close(); reject(read.error); };
        };
      }), logoId);
      assert.equal(byteCount, png.byteLength);
      await shot('local-image-reload');
    });
    await run('E01', 'Browser history navigation and direct unknown URL', async () => {
      await enter();
      await navigate('Products', '/products');
      await navigate('Customers', '/customers');
      await page.goBack();
      await page.waitForURL(origin + '/products');
      await page.goForward();
      await page.waitForURL(origin + '/customers');
      await open('/qa-unrecognized-page');
      assert.ok((await page.locator('h1').innerText()).trim());
      await inspect('unknown route resolution');
    });
    await run('X01', 'Keyboard modal Escape and focus restoration', async () => {
      await enter();
      await navigate('Products', '/products');
      const trigger = b('Add product');
      await trigger.focus();
      await press(trigger, 'Enter', 'Add product');
      await dialog().waitFor();
      assert.equal(await dialog().evaluate((el) => el.contains(document.activeElement)), true);
      await page.keyboard.press('Escape');
      results.actions.push({ case: activeCase, page: current(), control: 'Product modal', interaction: 'Escape' });
      await dialog().waitFor({ state: 'hidden' });
      assert.equal(await trigger.evaluate((el) => el === document.activeElement), true);
    });
    await run('P01', 'Local browser navigation timings', async () => {
      for (let index = 0; index < 3; index++) {
        await page.goto(origin + '/login', { waitUntil: 'load' });
        await ready();
        const metrics = await page.evaluate(async () => {
          const navigation = performance.getEntriesByType('navigation')[0];
          const paint = performance.getEntriesByType('paint').find((entry) => entry.name === 'first-contentful-paint');
          return { ttfbMs: navigation.responseStart, loadMs: navigation.loadEventEnd,
            fcpMs: paint?.startTime ?? null, transferBytes: navigation.transferSize };
        });
        results.perf.push(metrics);
      }
    });
  }
} finally {
  await browser.close();
}
if (results.cases.some(({ status }) => status === 'FAIL')) process.exitCode = 1;
