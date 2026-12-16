const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.POS_QA_PLAYWRIGHT || 'playwright');

const origin = process.env.POS_QA_ORIGIN || 'http://127.0.0.1:4192';
assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(origin).hostname));
const folder = process.env.POS_QA_OUT || 'QA_REPORTS/finance-enhancement';
fs.mkdirSync(folder,{ recursive:true });
const fixture = require('../docs/fixtures/practical-qa.json');
const day = '2026-12-16';
const person = { name:'QA Same Name', phone:'0700000000', creditLimit:1000, outstanding:0, email:'' };
fixture.customers.push({ ...person,id:'person-one' },{ ...person,id:'person-two' });
fixture.incomes = Array.from({length:61},(_,i)=>({
  id:'qa-income-'+String(i).padStart(2,'0'), reference:'IND-'+String(i).padStart(2,'0'), amount:100,
  date:day, description:'QA same-name service '+i, category:'Synthetic service', paymentMethod:'Bank transfer',
  party:{ type:'customer', id:'person-one', name:person.name },
}));
fixture.incomes.push({ ...fixture.incomes[0],id:'qa-twin',reference:'TWIN-ONE',amount:999,party:{ type:'customer',id:'person-two',name:person.name } });
fixture.expenses = [{ id:'qa-old',reference:'OLD',date:'2026-11-30',amount:9000,description:'Outside period',category:'Supplies',paymentMethod:'Cash' }];
fixture.sales=[];fixture.payments=[];fixture.repairs=[];fixture.reloads=[];fixture.salaryPayments=[];

(async()=>{
 const browser = await chromium.launch({headless:false,args:['--disable-background-networking','--no-sandbox']});
 const context = await browser.newContext({viewport:{width:1440,height:1000},timezoneId:'Asia/Colombo'});
 const results={browser:browser.version(),headed:true,workers:1,cases:[],errors:[],apiRequests:[]};
 await context.route('**/*', (route)=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 await context.addInitScript((data)=>{
   const key='mobile-store-pos-db-v1';
   if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(data));
 },fixture);
 await context.tracing.start({screenshots:true,snapshots:true});
 const page=await context.newPage();page.setDefaultTimeout(6000);
 page.on('pageerror',failure=>results.errors.push(failure.message));
 page.on('console',event=>{if(event.type()==='error')results.errors.push(event.text());});
 page.on('request',request=>{if(new URL(request.url()).pathname.startsWith('/api/')) results.apiRequests.push(request.url());});
 const button=(name,scope=page)=>scope.getByRole('button',{name,exact:true});
 const form=page.getByRole('dialog');
 const from=page.getByLabel('From date',{exact:true}), to=page.getByLabel('To date',{exact:true});
 const search=page.getByLabel('Search by reference or description');
 const byPerson=page.getByLabel('Person or organization',{exact:true});
 const count=page.locator('.finance-pagination [role=status]');
 const rows=page.locator('.finance-table tbody tr');
 const money=(value)=>new Intl.NumberFormat('en-LK',{style:'currency',currency:'LKR',maximumFractionDigits:2,minimumFractionDigits:0}).format(value);
 const db=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mobile-store-pos-db-v1')));
 try {
   await page.clock.setFixedTime(new Date('2026-12-16T05:30:00Z'));
   await page.goto(origin+'/login');
   await page.locator('#entry-profile').selectOption('usr-admin');
   await button('Enter workspace').click();
   await page.getByRole('link',{name:'Finance',exact:true}).click();
   await page.getByText('Demo records',{exact:true}).waitFor();
   await assert.doesNotReject(()=>count.getByText(/Page 1 of 7 · 62 matching/).waitFor());
   await page.getByText('Money received',{exact:true}).waitFor();
   assert.equal(await rows.count(),10);
   await page.screenshot({path:folder+'/after-desktop.png',fullPage:true});
   await button('Next').click();
   assert.match(await count.textContent(),/Page 2 of 7/);
   await button('Previous').click();
   await page.getByLabel('Rows per page').selectOption('25');
   assert.equal(await rows.count(),25); assert.match(await count.textContent(),/Page 1 of 3/);
   await page.getByLabel('Rows per page').selectOption('50');
   assert.equal(await rows.count(),50); assert.match(await count.textContent(),/Page 1 of 2/);
   await byPerson.selectOption('customer:person-one');
   assert.match(await count.textContent(),/61 matching/);
   const net=page.locator('.finance-statement .finance-stat-grid').getByText(money(6100),{exact:true});
   assert.equal(await net.count(),2);
   await button('Next').click();
   assert.equal(await rows.count(),11);
   assert.equal(await net.count(),2);
   const exportEvent=page.waitForEvent('download');
   await button('Export statement CSV').click();
   const csv=fs.readFileSync(await (await exportEvent).path(),'utf8');
   assert.ok(csv.includes('IND-00')&&csv.includes('IND-60')&&!csv.includes('TWIN-ONE'));
   assert.ok(csv.includes('6100.00'));
   await byPerson.selectOption('customer:person-two');
   assert.equal(await rows.count(),1);
   assert.match(await rows.first().textContent(),/TWIN-ONE/);
   await byPerson.selectOption('customer:person-one');
   await search.fill('IND-01 service');
   assert.equal(await rows.count(),1);
   await page.getByLabel('Payment method',{exact:true}).selectOption('Cash');
   await page.getByText('No matching transactions.').waitFor();
   await button('Clear filters').click();
   await button('Expenses').click();
   await from.fill('2026-11-30');await to.fill('2026-11-30');
   await page.getByText('Outside period',{exact:true}).waitFor();
   assert.equal(await page.locator('[data-tone=negative] strong').first().textContent(),money(-9000));
   await page.getByLabel('Date period').selectOption('Yesterday');
   await page.getByText('No matching transactions.').waitFor();
   assert.equal(await page.locator('[data-tone=neutral] strong').first().textContent(),money(0));
   results.cases.push('10/25/50 and stable totals, duplicate names isolated by IDs, complete export, combined filters, empty and negative/zero period states');

   await button('Clear filters').click();
   await button('Add income').click();
   await form.getByLabel('Description').fill('QA new income');
   await form.getByLabel('Amount (LKR)').fill('125');
   await form.getByLabel('Transaction reference').fill('NEW-001');
   await form.getByLabel('Person or organization').selectOption('customer:person-one');
   await button('Save',form).click(); await form.waitFor({state:'hidden'});
   await button('Add expense').click();
   await form.getByLabel('Description').fill('QA general expense');
   await form.getByLabel('Amount (LKR)').fill('25');
   await button('Save',form).click(); await form.waitFor({state:'hidden'});
   await search.fill('NEW-001');
   await button('View',rows.first()).click();
   await form.getByText('QA new income',{exact:true}).waitFor();
   await page.keyboard.press('Escape');
   await form.waitFor({state:'hidden'});
   await button('Edit',rows.first()).click();
   await form.getByLabel('Description').fill('QA corrected income description');
   await form.getByLabel('Notes').fill('QA metadata correction');
   assert.equal(await form.getByLabel('Amount (LKR)').count(),0);
   await button('Save',form).click(); await form.waitFor({state:'hidden'});
   await page.reload();await search.fill('NEW-001');
   await page.getByText('QA corrected income description',{exact:true}).waitFor();
   await rows.first().getByRole('button',{name:/Open statement for QA Same Name/}).click();
   await page.getByRole('heading',{name:'Individual finance statement'}).waitFor();
   assert.equal(await byPerson.inputValue(),'customer:person-one');
   const stored=await db();
   assert.equal(stored.incomes.find(({reference})=>reference==='NEW-001').amount,125);
   assert.equal(stored.expenses.find(({description})=>description==='QA general expense').party,undefined);
   assert.deepEqual(stored.customers,fixture.customers);
   assert.ok(stored.auditLogs.some(({action})=>action==='finance_metadata_edited'));
   assert.deepEqual(await page.locator('.finance-statement [data-tone=positive] strong').allTextContents(),[money(125),money(125)]);
   await page.screenshot({path:folder+'/after-statement.png',fullPage:true});
   results.cases.push('Owner creates income and general expense, views entry, corrects metadata without changing amount, opens statement from row and verifies refresh');

   await button('Clear filters').click();
   await page.getByLabel('Date period').selectOption('This month');
   assert.equal(await from.inputValue(),'2026-12-01');
   assert.equal(await to.inputValue(),'2026-12-31');
   assert.ok(await page.locator('.finance-stat-grid [data-tone=positive] strong').count()>1);
   for(const width of [1280,768,390]){
     await page.setViewportSize({width,height:900});
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   }
   await page.evaluate(()=>localStorage.setItem('mobile-store-pos-preferences-v1',JSON.stringify({
     schemaVersion:1,language:'ta',displaySize:'extra-large',iconSize:'extra-large',highContrast:true,
   })));
   await page.reload();
   await page.locator('html[lang="ta-LK"]').waitFor();
   await page.getByText('மாதிரிப் பதிவுகள்',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.screenshot({path:folder+'/after-mobile-tamil.png',fullPage:true});
   assert.deepEqual(results.errors,[]);
   assert.deepEqual(results.apiRequests,[]);
   results.cases.push('Month preset, semantic positive state and no page overflow on desktop, laptop, tablet and Tamil 130% mobile');
 } catch(failure){
   results.failure=failure.message;
   await page.screenshot({path:folder+'/browser-failure.png'}).catch(()=>{});
   await context.tracing.stop({path:folder+'/browser-failure.zip'}).catch(()=>{});
   throw failure;
 } finally {
   fs.writeFileSync(folder+'/browser.json',JSON.stringify(results,null,2)+'\n');
   await browser.close();
 }
})().catch(failure=>{console.error(failure);process.exitCode=1;});
