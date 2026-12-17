import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { counterBackend, counterFixture } from './counter-fixture.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.POS_QA_PLAYWRIGHT ?? 'playwright');
const build = resolve(process.env.POS_QA_BUILD ?? '/tmp/gunam-employee-dist');
const directory = resolve('QA_REPORTS/employee-access-control');
const shots = resolve(directory,'10_SCREENSHOTS');
const evidence = { headed:true, workers:1, mode:'Built Firebase app, simulated identity and transactional workspace API on loopback', results:[], api:[], pageErrors:[] };
await mkdir(shots,{recursive:true});
await mkdir(resolve(directory,'evidence'),{recursive:true});
const mimes = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf'};
const server = createServer(async (req,res) => {
  try {
    const pathname = new URL(req.url,origin).pathname;
    if (pathname === '/api/atlas') return await backend.handle(req,res);
    const file = pathname.startsWith('/assets/') ? resolve(build,'.'+pathname) : resolve(build,'index.html');
    if (!file.startsWith(build+'/')) throw new Error('Path');
    res.writeHead(200,{'Content-Type':mimes[extname(file)]??'application/octet-stream'});
    res.end(await readFile(file));
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end();
  }
});
await new Promise((done,reject)=>server.once('error',reject).listen(0,'127.0.0.1',done));
const origin = 'http://127.0.0.1:'+server.address().port;
const backend = counterBackend(counterFixture(),origin,{local:true});
const contexts = [];
let browser;
function token(actor) {
  const now = Math.floor(Date.now()/1000);
  const encode = (value)=>Buffer.from(JSON.stringify(value)).toString('base64url');
  return [encode({alg:'none'}),encode({sub:actor,user_id:actor,iat:now,exp:now+3600,auth_time:now,email_verified:true,
    firebase:{sign_in_provider:'password'}}),'fixture'].join('.');
}
async function visit(actor,path,viewport,language='en') {
  const ctx = await browser.newContext({viewport,timezoneId:'Asia/Colombo'});
  contexts.push({ ctx,actor });
  await ctx.tracing.start({screenshots:true,snapshots:true});
  const key = 'synthetic-counter-key';
  const now = Date.now();
  const email = actor+'@qa.example.invalid';
  const user = {uid:actor,email,emailVerified:true,displayName:'QA '+actor,isAnonymous:false,
    providerData:[{uid:email,providerId:'password',email}],
    stsTokenManager:{accessToken:token(actor),refreshToken:'fixture',expirationTime:now+3600000},
    apiKey:key,appName:'[DEFAULT]',createdAt:String(now),lastLoginAt:String(now)};
  await ctx.addInitScript(({user,language}) => {
    const auth = 'firebase:authUser:synthetic-counter-key:[DEFAULT]';
    if (!localStorage.getItem(auth) && !sessionStorage.getItem('qa-auth-seeded')) {
      localStorage.setItem(auth,JSON.stringify(user));
      sessionStorage.setItem('qa-auth-seeded','1');
    }
    const prefs = 'mobile-store-pos-preferences-v1';
    if (!localStorage.getItem(prefs)) localStorage.setItem(prefs,JSON.stringify({schemaVersion:1,language,displaySize:'large'}));
  },{user,language});
  await ctx.route('**/*',async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.hostname === 'identitytoolkit.googleapis.com' && url.pathname.endsWith('/accounts:lookup')) {
      return route.fulfill({json:{users:[{localId:actor,email,emailVerified:true,displayName:user.displayName,
        providerUserInfo:[{providerId:'password',rawId:email,email}]}]}});
    }
    return route.abort();
  });
  const page = await ctx.newPage();
  contexts.at(-1).page = page;
  page.setDefaultTimeout(9000);
  page.on('dialog',(dialog)=>void dialog.accept());
  page.on('pageerror',(error)=>evidence.pageErrors.push({actor,message:error.message}));
  page.on('response',(response)=>{
    const req=response.request();
    if (req.url().endsWith('/api/atlas')) evidence.api.push({actor,action:req.headers()['x-atlas-action'],status:response.status()});
  });
  await page.goto(origin+path);
  return page;
}
const check = (name)=>evidence.results.push(name);
const button = (page,name)=>page.getByRole('button',{name,exact:true});
const heading = (page,name)=>page.getByRole('heading',{name,exact:true}).waitFor();
const nav = (page)=>page.locator('#workspace-navigation nav a').evaluateAll((items)=>items.map((item)=>item.getAttribute('href')));
const screenshot = (page,name)=>page.screenshot({path:resolve(shots,name+'.png'),fullPage:true,animations:'disabled'});
async function update(page, uid, grants) {
  await page.getByLabel('Employee account',{exact:true}).selectOption(uid);
  await button(page,'Remove all permissions').click();
  for (const id of grants) {
    const group = page.locator('#employee-permissions fieldset').filter({has:page.locator('legend',{hasText:id})});
    assert.equal(await group.count(),1);
    await group.getByRole('checkbox',{name:'Page access',exact:false}).check();
  }
  if (uid === 'repairer' && grants.includes('Repairs')) {
    await page.getByRole('checkbox',{name:'Register repairs',exact:true}).check();
    await page.getByRole('checkbox',{name:'Update repair status',exact:true}).check();
  }
  if (uid === 'cashier' && grants.includes('Point of Sale')) {
    await page.getByRole('checkbox',{name:'Complete sales',exact:true}).check();
  }
  await page.getByLabel('Reason for change',{exact:true}).fill('Synthetic browser acceptance');
  const saved = page.waitForResponse((res)=>res.request().headers()['x-atlas-action'] === 'account:permissions');
  await button(page,'Save permissions').click();
  assert.equal((await saved).status(),200);
  await page.getByRole('status').filter({hasText:'Permissions saved.'}).waitFor();
}
try {
  browser = await chromium.launch({headless:false,args:['--no-sandbox','--disable-background-networking']});
  evidence.browser=browser.version();
  const owner = await visit('owner','/users',{width:1440,height:1050});
  await heading(owner,'Permission management');
  assert.equal((await nav(owner)).length,15);
  await update(owner,'repairer',['Repairs']);
  await screenshot(owner,'01-owner-permission-management');
  check('Owner authenticated, sees business sidebar, assigns Repairer page and two actions, and saves under the active account');
  const repairer = await visit('repairer','/repairs',{width:1280,height:850});
  await heading(repairer,'Repairs');
  assert.deepEqual(await nav(repairer),['/repairs']);
  assert.equal(await repairer.getByRole('button',{name:'Edit QA-REPAIR-01'}).count(),0);
  await button(repairer,'New repair job').click();
  const form = repairer.getByRole('dialog');
  await form.getByRole('textbox',{name:'Device model'}).fill('QA permission repair');
  await form.getByRole('textbox',{name:'Reported issue'}).fill('Synthetic intake only');
  await form.getByRole('combobox',{name:'Customer',exact:true}).selectOption('qa-customer-cash');
  const intake = repairer.waitForResponse((res)=>res.request().headers()['x-atlas-action']==='workspace:v1:save');
  await button(form,'Create repair ticket').click();
  assert.equal((await intake).status(),200);
  await repairer.getByText('QA permission repair',{exact:true}).waitFor();
  await repairer.goto(origin+'/warranty/secret');
  await repairer.waitForURL(origin+'/repairs');
  await heading(repairer,'Repairs');
  await screenshot(repairer,'02-repairer-assigned-page');
  check('Repairer opens only Repairs, registers a synthetic job, has no edit button and is redirected away from a nested Warranty URL');

  await update(owner,'cashier',['Point of Sale','Products, categories']);
  const cashier = await visit('cashier','/products',{width:820,height:1100});
  await heading(cashier,'Products');
  assert.deepEqual(await nav(cashier),['/pos','/products']);
  assert.equal(await cashier.getByRole('columnheader',{name:'PURCHASE COST'}).count(),0);
  assert.equal(await cashier.getByRole('button',{name:'Add product'}).count(),0);
  await screenshot(cashier,'03-cashier-products-tablet');
  await cashier.reload();
  await heading(cashier,'Products');
  await cashier.goto(origin+'/pos');
  await heading(cashier,'Point of Sale');
  const barcode = cashier.getByRole('textbox',{name:'Scan barcode or search products'});
  await barcode.fill('2026121500012');
  await barcode.press('Enter');
  assert.equal(await cashier.getByLabel('Discount (LKR)').isDisabled(),true);
  await cashier.locator('.checkout-button').click();
  const checkout = cashier.waitForResponse((res)=>res.request().headers()['x-atlas-action']==='counter:v1:checkout');
  await button(cashier.getByRole('dialog'),'Complete sale').click();
  assert.equal((await checkout).status(),200);
  await cashier.getByRole('heading',{name:'Sale completed'}).waitFor();
  assert.equal(await cashier.getByRole('button',{name:'Print invoice'}).count(),0);
  check('Cashier grants persist after refresh, catalogue hides costs and mutations, barcode sale posts and discount and print controls remain restricted');

  await update(owner,'repairer',[]);
  await repairer.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await repairer.waitForURL(origin+'/settings');
  await repairer.getByText('No business pages are assigned. Contact your POS administrator.',{exact:true}).waitFor();
  assert.deepEqual(await nav(repairer),[]);
  assert.equal(await repairer.getByRole('heading',{name:'Repairs',exact:true}).count(),0);
  await screenshot(repairer,'04-revoked-safe-account');
  await button(repairer,'Sign out').click();
  await repairer.waitForURL(origin+'/login');
  check('Focus refresh revokes the open Repairer page, removes both navigation groups, and leaves Settings and sign-out available');

  const tamil = await visit('owner','/users',{width:390,height:844},'ta');
  await heading(tamil,'அனுமதி மேலாண்மை');
  await tamil.getByLabel('ஊழியர் கணக்கு',{exact:true}).selectOption('cashier');
  await tamil.getByRole('checkbox',{name:'பக்க அணுகல்',exact:false}).first().waitFor();
  assert.equal(await tamil.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth),true);
  await screenshot(tamil,'05-owner-tamil-mobile');
  check('Tamil permission controls display at 390 CSS pixels without document-level horizontal overflow');
  assert.deepEqual(evidence.pageErrors,[]);
} catch (error) {
  evidence.failure=String(error.stack??error);
  for (const {page,actor} of contexts) await page?.screenshot({path:resolve(shots,'failure-'+actor+'.png'),fullPage:true}).catch(()=>{});
  throw error;
} finally {
  for (let i=0;i<contexts.length;i++) {
    const {ctx,actor}=contexts[i];
    await ctx.tracing.stop(evidence.failure ? {path:resolve(directory,'evidence',`failure-${actor}-${i}.zip`)} : {}).catch(()=>{});
    await ctx.close();
  }
  await browser?.close();
  await new Promise((done)=>server.close(done));
  await writeFile(resolve(directory,'evidence','headed-browser.json'),JSON.stringify(evidence,null,2)+'\n');
  console.log(JSON.stringify({results:evidence.results,failure:evidence.failure,pageErrors:evidence.pageErrors}));
}
