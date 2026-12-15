import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.POS_QA_PLAYWRIGHT || 'playwright');
const origin = process.env.POS_QA_ORIGIN || 'http://127.0.0.1:4188';
assert.ok(['http://127.0.0.1:4188', 'http://127.0.0.1:4190', 'http://127.0.0.1:4191'].includes(origin), 'Use an isolated QA loopback port');
const report = process.env.POS_QA_REPORT || 'QA_REPORTS/headed';
const fixture = JSON.parse(await readFile(new URL('../docs/fixtures/practical-qa.json', import.meta.url), 'utf8'));
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAAH0lEQVR4nGMQSQmgCmIYNWjUoFGDRg0aNWjUoIE3CACyBcIQjugp9gAAAABJRU5ErkJggg==', 'base64');
const routes = ['/login', '/', '/pos', '/products', '/inventory', '/customers', '/repairs', '/finance',
  '/reloads', '/employees', '/reports', '/invoices', '/users', '/backup', '/settings', '/qa-unrecognized-page'];
const allowed = new Set(routes);
const selector = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=tab], [role=button], [contenteditable=true], [role=region][tabindex="0"]';
const dataKey = 'mobile-store-pos-db-v1';
for (const dir of ['logs', 'screenshots', 'traces', 'test-results']) await mkdir(path.join(report, dir), { recursive: true });

const browser = await chromium.launch({
  headless: process.env.POS_QA_HEADED !== '1',
  args: ['--disable-background-networking', '--no-sandbox'],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true, timezoneId: 'Asia/Colombo' });
await context.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  if (url.origin === origin && !url.pathname.startsWith('/api/')) await route.continue();
  else await route.abort();
});
await context.addInitScript(({ db, key }) => {
  localStorage.setItem(key, JSON.stringify(db));
  localStorage.removeItem('mobile-store-pos-preferences-v1');
  window.print = () => window.dispatchEvent(new Event('qa-print-request'));
  if (location.pathname === '/login') sessionStorage.removeItem('mobile-store-demo-entered');
  else {
    sessionStorage.setItem('mobile-store-demo-entered', 'yes');
    sessionStorage.setItem('mobile-store-demo-profile', 'usr-admin');
  }
}, { db: fixture, key: dataKey });

const page = await context.newPage();
page.setDefaultTimeout(1100);
await page.exposeBinding('recordQaPrint', () => { if (events) events.printRequests += 1; });
await context.addInitScript(() => window.addEventListener('qa-print-request', () => void window.recordQaPrint()));
let events;
let chooseFile;
let acceptPrompt = false;
page.on('dialog', async (dialog) => {
  events?.prompts.push({ type: dialog.type(), text: dialog.message() });
  if (dialog.type() === 'beforeunload' || acceptPrompt) await dialog.accept();
  else await dialog.dismiss();
});
page.on('filechooser', async (chooser) => {
  if (chooseFile) await chooser.setFiles(chooseFile).catch(() => {});
});
page.on('download', (download) => events?.downloads.push(download.suggestedFilename()));
page.on('response', (response) => {
  const url = new URL(response.url());
  if (url.pathname.startsWith('/api/') || response.request().isNavigationRequest() || response.status() >= 400)
    events?.responses.push({ path: url.pathname, status: response.status() });
});
page.on('request', (request) => {
  const url = new URL(request.url());
  if (url.pathname.startsWith('/api/') || url.origin !== origin) events?.requests.push({ path: url.pathname, method: request.method() });
});
page.on('requestfailed', (request) => events?.failedRequests.push({ path: new URL(request.url()).pathname, error: request.failure()?.errorText }));
page.on('console', (message) => {
  if (['error', 'warning'].includes(message.type())) events?.console.push({ type: message.type(), text: message.text().slice(0, 240) });
});
page.on('pageerror', (error) => events?.console.push({ type: 'pageerror', text: error.message.slice(0, 240) }));

const output = path.join(report, 'test-results', 'interaction-controls.json');
const result = process.env.POS_QA_RESUME === '1' ? JSON.parse(await readFile(output, 'utf8'))
  : { browser: browser.version(), headed: process.env.POS_QA_HEADED === '1', workers: 1, pages: [], rows: [] };
const persist = () => writeFile(output, JSON.stringify(result, null, 2) + '\n');
const selectedRoutes = (process.env.POS_QA_ROUTES?.split(',') ?? routes)
  .filter((route) => !result.pages.some((pageResult) => pageResult.route === route && pageResult.completed && !pageResult.error));
const open = async (route) => {
  await page.goto(origin + route, { waitUntil: 'domcontentloaded', timeout: 8000 });
  await page.locator('h1').first().waitFor({ timeout: 6000 });
};
const quietFrame = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const snapshot = async () => page.evaluate((key) => ({
  path: location.pathname + location.search, heading: document.querySelector('h1')?.innerText,
  modal: [...document.querySelectorAll('[role=dialog] h2,[role=dialog] h3')].map((el) => el.innerText.trim()).filter(Boolean).join(' / '),
  status: [...document.querySelectorAll('[role=status],[role=alert]')].filter((el) => el.getClientRects().length).map((el) => el.innerText.trim()),
  counts: [...document.querySelectorAll('table tbody')].map((el) => el.rows.length),
  state: document.body.innerText.replace(/\s+/g, ' ').slice(0, 13000),
  db: localStorage.getItem(key), lang: document.documentElement.lang,
  controls: [...document.querySelectorAll('button[aria-expanded]')].map((el) => el.getAttribute('aria-expanded')).join(','),
}), dataKey);

async function inventory(dialogOnly) {
  return page.evaluate(({ selection, dialog }) => {
    const panel = dialog ? document.querySelector('[role=dialog]') : document;
    if (!panel) return [];
    const clean = (s) => (s || '').trim().replace(/\s+/g, ' ');
    return [...panel.querySelectorAll(selection)].flatMap((el, index) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height || getComputedStyle(el).visibility !== 'visible' || el.closest('[inert]')) return [];
      const labels = [...(el.labels ?? [])].map((label) => {
        const text = label.cloneNode(true);
        text.querySelectorAll('select,textarea,input').forEach((field) => field.remove());
        return text.textContent;
      }).join(' ');
      return [{
        index, tag: el.tagName.toLowerCase(), role: el.getAttribute('role') || '', type: el.getAttribute('type') || '', href: el.getAttribute('href') || '',
        label: clean(el.getAttribute('aria-label') || labels || el.getAttribute('title') || el.innerText || el.getAttribute('placeholder')),
        disabled: el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true',
        required: el.required === true, value: el.value, checked: el.checked,
        options: el.tagName === 'SELECT' ? [...el.options].filter((o) => !o.disabled && o.value).map((o) => o.value) : [],
        min: el.getAttribute('min'), max: el.getAttribute('max'), maxLength: el.maxLength,
        isFormSubmit: el.tagName === 'BUTTON' && el.type === 'submit' && !!el.form,
        section: el.closest('nav') ? 'navigation' : el.closest('header') ? 'header' : el.closest('form') ? 'form' : 'content',
      }];
    });
  }, { selection: selector, dialog: dialogOnly });
}
const locate = (control, inside) => (inside ? page.locator('[role=dialog]').first() : page).locator(selector).nth(control.index);
const fileFor = (route) => route === '/backup'
  ? { name: 'practical-qa.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fixture)) }
  : { name: 'qa-control.png', mimeType: 'image/png', buffer: png };

function sample(control) {
  const { label, type, value } = control;
  if (/phone|mobile number/i.test(label) || type === 'tel') return '0770000015';
  if (/imei/i.test(label)) return '356789012345674';
  if (/email/i.test(label) || type === 'email') return 'headed-qa@example.invalid';
  if (type === 'date') return value === '2026-12-15' ? '2026-12-16' : '2026-12-15';
  if (type === 'month') return value === '2026-12' ? '2026-11' : '2026-12';
  if (type === 'number') {
    const min = control.min === null ? 0 : Number(control.min);
    const max = control.max === null ? 999999 : Number(control.max);
    const suitable = /unit change|order|threshold/i.test(label) ? 2 :
      /paid|received|discount/i.test(label) ? 0 : /price|salary|cost|credit|amount/i.test(label) ? 500 : 2;
    return String(Math.max(min, Math.min(max, suitable)));
  }
  if (/barcode/i.test(label)) return '2026121500012';
  if (/sku/i.test(label)) return 'QA-HEADED-01';
  if (/username/i.test(label)) return 'headed-qa-clerk';
  if (/search/i.test(label)) return 'QA';
  return 'QA headed fixture';
}

async function fieldAction(locator, control, route) {
  if (control.tag === 'select') {
    const next = control.options.find((value) => value !== control.value) ?? control.options[0];
    if (!next) return { result: 'BLOCKED', detail: 'No selectable option in this fixture state' };
    await locator.selectOption(next);
    await quietFrame();
    return {
      result: await locator.inputValue() === next ? 'PASS' : 'FAIL',
      detail: 'Selected ' + next + ' and read back ' + await locator.inputValue(),
    };
  }
  if (['checkbox', 'radio'].includes(control.type)) {
    await locator.click();
    await quietFrame();
    const checked = await locator.isChecked();
    return { result: checked === (control.type === 'radio' || !control.checked) ? 'PASS' : 'FAIL', detail: 'Checked state ' + checked };
  }
  if (control.type === 'file') {
    await locator.setInputFiles(fileFor(route));
    if (route === '/backup') await page.getByRole('status').filter({ hasText: 'Imported' }).waitFor({ timeout: 2600 });
    else await locator.locator('..').getByRole('status').filter({ hasText: 'Preview ready' }).waitFor({ timeout: 2600 });
    return { result: 'PASS', detail: route === '/backup' ? 'Import confirmation and success message' : 'Preview ready message' };
  }
  if (control.type === 'range' || control.type === 'color') {
    if (control.type === 'range') {
      await locator.focus();
      await locator.press(Number(control.value) > Number(control.min ?? 0) ? 'Home' : 'End');
    } else await locator.fill(control.value === '#144738' ? '#18382e' : '#144738');
    const current = await locator.inputValue();
    return { result: current !== control.value ? 'PASS' : 'FAIL', detail: 'Read back ' + current };
  }
  const value = sample(control).slice(0, control.maxLength > 0 ? control.maxLength : undefined);
  await locator.fill(value);
  const observed = await locator.inputValue();
  return { result: observed === value ? 'PASS' : 'FAIL', detail: 'Expected field value ' + value + ', observed ' + observed };
}

async function fillForm(button, route) {
  const form = button.locator('xpath=ancestor::form[1]');
  if (!await form.count()) return;
  const inputs = form.locator('input:not([type=hidden]), textarea, select');
  const count = await inputs.count();
  for (let index = 0; index < count; index++) {
    const input = inputs.nth(index);
    if (!await input.isVisible() || !await input.isEnabled()) continue;
    const meta = await input.evaluate((el) => ({
      type: el.getAttribute('type') || '', tag: el.tagName.toLowerCase(), value: el.value,
      label: el.getAttribute('aria-label') || el.labels?.[0]?.textContent?.trim() || '',
      required: el.required, min: el.getAttribute('min'), max: el.getAttribute('max'),
      options: el.tagName === 'SELECT' ? [...el.options].filter((o) => !o.disabled && o.value).map((o) => o.value) : [],
    }));
    if (/development access token/i.test(meta.label) || ['file', 'checkbox', 'radio', 'range', 'color'].includes(meta.type)) continue;
    const fillBlank = !meta.value && (meta.required || !/address|extra|secondary|note|email|warranty/i.test(meta.label));
    if (meta.tag === 'select' && fillBlank && meta.options.length) await input.selectOption(meta.options[0]);
    else if (meta.tag !== 'select' && (fillBlank || /unit change/i.test(meta.label))) await input.fill(sample(meta)).catch(() => {});
  }
  if (route === '/settings' && await button.isDisabled()) await form.getByRole('textbox', { name: 'Shop name', exact: true }).fill('QA headed shop');
}

async function invoke(control, inside, route, forSetup = false) {
  const locator = locate(control, inside);
  if (control.href === '#main-content') {
    await locator.focus();
    await locator.press('Enter');
    const target = await page.evaluate(() => ({ hash: location.hash, focused: document.activeElement?.id }));
    return { result: target.hash === '#main-content' && target.focused === 'main-content' ? 'PASS' : 'FAIL',
      detail: 'Keyboard activation focused element ' + target.focused + ' and set hash ' + target.hash };
  }
  if (control.role === 'region') {
    await locator.focus();
    const before = await locator.evaluate((node) => ({
      focused: node === document.activeElement, offset: node.scrollLeft, overflow: node.scrollWidth > node.clientWidth,
    }));
    if (!before.focused) return { result: 'FAIL', detail: 'Scrollable region did not accept keyboard focus' };
    if (!before.overflow) return { result: 'PASS', detail: 'Scrollable region accepted focus; table fits this viewport' };
    await locator.press('ArrowRight');
    await quietFrame();
    const offset = await locator.evaluate((node) => node.scrollLeft);
    return { result: offset > before.offset ? 'PASS' : 'FAIL', detail: 'Keyboard scroll offset changed from ' + before.offset + ' to ' + offset };
  }
  if (control.disabled) return { result: 'BLOCKED', detail: 'Disabled in this captured state. Interaction requires prerequisites.' };
  if (/development access token|connect cloud sync|open atlas workspace/i.test(control.label)
      || (control.tag === 'a' && !allowed.has(control.href) && !control.href.startsWith('#'))) {
    return { result: 'BLOCKED', detail: 'Excluded provider, external, or undeclared target' };
  }
  if (['input', 'select', 'textarea'].includes(control.tag)) return fieldAction(locator, control, route);
  if (control.isFormSubmit) await fillForm(locator, route);
  const before = await snapshot();
  await locator.click();
  await quietFrame().catch(() => {});
  if (forSetup) return {};
  if (control.tag === 'a' && allowed.has(control.href)) {
    await page.waitForURL((url) => url.pathname === control.href, { timeout: 2200 }).catch(() => {});
  }
  const after = await snapshot();
  const dbChanged = after.db !== before.db;
  if (events.downloads.length) return { result: 'PASS', detail: 'Browser download ' + events.downloads.join(', ') };
  if (events.printRequests) return { result: 'PASS', detail: 'Browser print call observed with the native dialog intercepted' };
  if (events.prompts.length) return { result: 'PASS', detail: 'Confirmation or printing prompt: ' + events.prompts.map((event) => event.text || event.type).join(', '), dbChanged };
  if (control.tag === 'a' && allowed.has(control.href))
    return { result: after.path.split('?')[0] === control.href ? 'PASS' : 'FAIL', detail: 'Expected route ' + control.href + ', observed ' + after.path };
  if (before.path !== after.path) return { result: 'PASS', detail: 'Opened ' + after.path };
  if (before.modal !== after.modal) return { result: 'PASS', detail: after.modal ? 'Opened dialog ' + after.modal : 'Dialog closed' };
  if (dbChanged) return { result: 'PASS', detail: 'Demo record state changed; app displayed ' + after.status.join(' | '), dbChanged };
  if (after.status.join() !== before.status.join()) return { result: 'PASS', detail: 'Visible validation or status response: ' + after.status.join(' | ') };
  if (after.lang !== before.lang || after.controls !== before.controls) return { result: 'PASS', detail: 'Changed document language or expanded state' };
  if (after.state !== before.state || after.counts.join() !== before.counts.join())
    return { result: 'NOT TESTED', detail: 'Clicked and observed a rendered state change; expected behavior still needs a specific assertion.' };
  if (control.tag !== 'a' && /record Dialog reload|complete sale|save/i.test(control.label)) {
    const invalid = await locator.evaluate((el) => el.form ? [...el.form.querySelectorAll(':invalid')].map((e) => e.labels?.[0]?.innerText || e.name) : []);
    if (invalid.length) return { result: 'BLOCKED', detail: 'Native form validation still requires ' + invalid.join(', ') };
  }
  return { result: 'NOT TESTED', detail: 'Clicked. No independently verified UI, network, download, or storage effect in this state.' };
}

let sequence = Math.max(0, ...result.rows.map(({ id }) => Number(id.slice(1))));
const queue = [];
const modalKeys = new Set();

function blankEvents() {
  return { requests: [], responses: [], failedRequests: [], console: [], downloads: [], prompts: [], printRequests: 0 };
}

async function check(route, control, recipe, contextName) {
  const id = 'I' + String(++sequence).padStart(4, '0');
  events = undefined;
  try {
    await open(route);
    for (let i = 0; i < recipe.length; i++) {
      await invoke(recipe[i], i > 0, route, true);
      await page.getByRole('dialog').first().waitFor({ timeout: 1700 });
    }
  } catch (error) {
    result.rows.push({ id, route, state: contextName, control, result: 'BLOCKED', detail: 'Could not recreate captured state: ' + error.message.split('\n')[0] });
    return;
  }
  events = blankEvents();
  chooseFile = fileFor(route);
  acceptPrompt = true;
  const beforePath = new URL(page.url()).pathname;
  let outcome;
  try {
    outcome = await invoke(control, recipe.length > 0, route);
    const modal = page.getByRole('dialog').first();
    if (!control.disabled && recipe.length < 2 && await modal.isVisible()) {
      const name = (await snapshot()).modal || await modal.getAttribute('aria-label') || 'dialog';
      const key = [route, ...recipe.map((entry) => entry.index), control.index, name].join('|');
      if (outcome.detail.startsWith('Opened dialog') && !modalKeys.has(key)) {
        modalKeys.add(key);
        queue.push({ route, recipe: [...recipe, control], name, controls: await inventory(true) });
      }
    }
  } catch (error) {
    outcome = { result: 'FAIL', detail: error.message.split('\n').slice(0, 5).join(' ') };
  }
  acceptPrompt = false;
  if (events.console.some((entry) => entry.type === 'pageerror') || events.responses.some((entry) => entry.status >= 500))
    outcome = { result: 'FAIL', detail: 'Browser runtime error or server failure. ' + outcome.detail };
  if (outcome.result === 'FAIL') {
    outcome.screenshot = await page.screenshot({ path: path.join(report, 'screenshots', id + '.png'), animations: 'disabled', timeout: 2000 })
      .then(() => true, () => false);
  }
  result.rows.push({ id, route, state: contextName, control, beforePath, afterPath: new URL(page.url()).pathname,
    ...outcome, events });
  events = undefined;
  if (result.rows.length % 20 === 0) await persist();
}

try {
  await context.tracing.start({ screenshots: true, snapshots: true });
  for (const route of selectedRoutes) {
    const initialRow = result.rows.length;
    const initialQueue = queue.length;
    let cursor = initialQueue;
    const slug = route.slice(1) || 'dashboard';
    await context.tracing.startChunk({ title: route });
    try {
      await open(route);
      const controls = await inventory(false);
      const pageResult = { route, origin, controls: controls.length, heading: await page.locator('h1').first().innerText() };
      result.pages.push(pageResult);
      for (const control of controls) await check(route, control, [], 'default');
      while (cursor < queue.length) {
        const state = queue[cursor++];
        for (const control of state.controls) await check(route, control, state.recipe, state.name);
      }
      pageResult.completed = true;
    } catch (error) {
      result.pages.push({ route, error: error.message });
    }
    const failures = result.rows.slice(initialRow).filter((row) => row.result === 'FAIL').length;
    await context.tracing.stopChunk(failures ? { path: path.join(report, 'traces', 'controls-' + slug + '.zip') } : {});
    await persist();
    console.log(route, result.rows.length - initialRow, 'controls', failures, 'flagged failures');
  }
} finally {
  await persist();
  await context.close();
  await browser.close();
}
