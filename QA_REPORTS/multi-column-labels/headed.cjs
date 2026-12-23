const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const out=process.cwd()+'/QA_REPORTS/multi-column-labels/';
const data=require(process.cwd()+'/docs/fixtures/practical-qa.json');
Object.assign(data.products[0],{unitPrice:850,barcode:'12'});
(async()=>{const browser=await chromium.launch({headless:false});try{
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(4500);
await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:5267/')?r.continue():r.abort());
page.on('pageerror',e=>console.error(e.message));
await page.addInitScript(d=>{
sessionStorage.setItem('mobile-store-demo-entered','yes');
if(!localStorage.getItem('mobile-store-pos-db-v1'))localStorage.setItem('mobile-store-pos-db-v1',JSON.stringify(d));
window.print=()=>window.calls=(window.calls??0)+1;
},data);
const visit=path=>page.goto('http://127.0.0.1:5267/'+path+'?mode=demo');
const root=page.locator('.printer-panel');
const dlg=page.locator('.label-dialog');
const test=page.locator('.printer-dialog');
const btn=(parent,name)=>parent.getByRole('button',{name,exact:true});
const field=(parent,name)=>parent.getByRole('spinbutton',{name,exact:true});
const size=parent=>parent.getByRole('combobox',{name:'Label size',exact:true});
const db=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mobile-store-pos-db-v1')));
await visit('settings');
await root.waitFor();
console.log('Chromium',browser.version());
const before=await db();
const preset=()=>btn(root,'3 columns · 30 × 15 mm').click();
const columns=root.getByRole('combobox',{name:'Columns',exact:true});
const set=async values=>{for(const [label,value] of Object.entries(values)) await field(root,label).fill(String(value))};
async function capture(dialog,name,counts,calibration=false,button=dialog.locator('.primary-button')){
 const previous=await page.evaluate(()=>window.calls||0);
 await button.click();
 await page.waitForFunction(n=>window.calls===n+1,previous);
 const rows=page.locator('.printer-job .sticker-row, .tag-roll .sticker-row');
 assert.deepEqual(await rows.evaluateAll(nodes=>nodes.map(x=>x.children.length)),counts);
 const slots=rows.locator('.sticker-slot');
 if(calibration)assert.deepEqual(await slots.allTextContents(),Array.from({length:await slots.count()},(_,i)=>String(i+1)));
 else {
   assert.equal(await slots.locator('svg').count(),await slots.count());
   assert.equal(await slots.locator('.tag-amount').count(),await slots.count());
   if(dialog===test)assert((await slots.allTextContents()).every(t=>t.includes('DEMO-0001')&&t.includes('Rs. 2,350.00')));
 }
 console.log(name,counts,await slots.locator('.tag-code').allTextContents());
 await page.pdf({path:out+name+'.pdf',preferCSSPageSize:true,printBackground:true});
 await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
 await btn(dialog,'Cancel').click();
}
const demo=()=>btn(root,'Test Barcode Label Print').click();
await preset();
await btn(root,'Save shop sticker default').click();
await root.getByText('Shop sticker defaults saved.').waitFor();
const saved=await db();
for(const key of ['products','stockUnits','sales','payments','expenses','incomes','stockMovements'])assert.deepEqual(saved[key],before[key]);
await page.reload();
assert.equal(await columns.inputValue(),'3');
await root.locator('.calibration-panel').screenshot({path:out+'calibration.png'});
for(const n of [1,3]){
 await btn(root,'Print '+(n===1?'one':'three')+' calibration row'+(n===1?'':'s')).click();
 await capture(test,'calibration-'+n,Array(n).fill(3),true);
}
await demo();
await test.screenshot({path:out+'demo.png'});
await capture(test,'demo',[3]);
await demo();
await capture(test,'single',[1],false,btn(test,'Print one test sticker'));
await set({'Label copies':30});
await demo();
await capture(test,'bulk',Array(10).fill(3));
await set({'Label copies':1});
const controls=root.locator('.printer-controls');
await controls.locator('summary').first().click();
await controls.locator('summary').last().click();
await set({'Printer DPI':203});
await demo();
assert(await test.locator('.primary-button').isDisabled());
await btn(test,'Cancel').click();
await set({'Printer DPI':300,'Width (mm)':30.25,'Height (mm)':15.5,'Horizontal gap (mm)':1.5,'Vertical gap (mm)':1.75,'Left media margin (mm)':1,'Right media margin (mm)':1.5,'Calibration X (mm)':.25,'Calibration Y (mm)':-.25});
for(const n of [1,2,4]){
 await columns.selectOption(String(n));
 await set({'Roll width (mm)':n*31.75+1});
 await demo();
 await capture(test,'custom-'+n,[n]);
}
await set({'Roll width (mm)':127.9});
assert(await btn(root,'Save calibration').isDisabled());
await set({'Roll width (mm)':128});
await btn(root,'Save calibration').click();
await page.reload();
assert.equal(await columns.inputValue(),'4');
assert.equal(await field(root,'Calibration X (mm)').inputValue(),'0.25');
await btn(root,'Reset calibration').click();
assert.equal(await field(root,'Calibration X (mm)').inputValue(),'0');
await preset();
await btn(root,'Save Settings').click();
assert.deepEqual(await db(),saved);
await visit('products');
await btn(page,'Print labels').click();
const quantities=dlg.locator('.tag-items input[type=number]');
await quantities.first().waitFor();
assert.equal(await quantities.count(),4);
for(let i=0;i<4;i++)await quantities.nth(i).fill(String(i+1));
await dlg.screenshot({path:out+'products.png'});
await capture(dlg,'products',[3,3,3,1]);
assert.deepEqual(await db(),saved);
console.log('PASS, demo database unchanged after print jobs');
}finally{await browser.close()}})()
