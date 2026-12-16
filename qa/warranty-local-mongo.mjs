import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, open, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { MongoClient } from 'mongodb';
import { atlasRepository, ensureCollections } from '../server/atlas/repository.mjs';
import { collections } from '../server/atlas/schema.mjs';
import { randomUUID } from 'node:crypto';
import { counterFixture } from './counter-fixture.mjs';
import { colomboRepairDay } from '../shared/repair-dates.mjs';
import { validWarrantyRecords } from '../shared/warranty-workflow.mjs';

const report = resolve(process.env.POS_QA_REPORT || 'QA_REPORTS/warranty-claims');
const temporary = await mkdtemp('/tmp/gunam-warranty-mongo.');
const replica = 'qaWarrantyClaims';
const listener = createServer();
await new Promise((ready, reject) => listener.once('error', reject).listen(0, '127.0.0.1', ready));
const { port } = listener.address();
await new Promise((done) => listener.close(done));
await mkdir(resolve(report,'logs'),{recursive:true});
const log = await open(resolve(report, 'logs', 'local-mongo-server.log'), 'w');
const mongod = spawn('mongod', ['--dbpath', temporary, '--bind_ip', '127.0.0.1', '--port', String(port), '--replSet', replica,
  '--wiredTigerCacheSizeGB', '0.25', '--nounixsocket'], { stdio: ['ignore', log.fd, log.fd] });
let spawnError;
const exit = new Promise((done) => {
  mongod.once('error', (error) => { spawnError = error; done(); });
  mongod.once('exit', done);
});
const client = new MongoClient(`mongodb://127.0.0.1:${port}/?directConnection=true`, {
  serverSelectionTimeoutMS: 1000, connectTimeoutMS: 1000, monitorCommands: true,
});
async function retry(operation) {
  let failure;
  for (let i = 0; i < 30; i++) {
    if (spawnError) throw spawnError;
    if (mongod.exitCode !== null) throw new Error('Disposable MongoDB exited early');
    try { return await operation(); }
    catch (error) { failure = error; await wait(350); }
  }
  throw failure;
}

try{
  await retry(()=>client.db('admin').command({ping:1}));
  await client.db('admin').command({replSetInitiate:{_id:replica,members:[{_id:0,host:`127.0.0.1:${port}`}]}});
  await retry(async()=>assert.equal((await client.db('admin').command({hello:1})).isWritablePrimary,true));
  const db=client.db('gunam_warranty_synthetic');
  const seed=counterFixture();
  seed.products.find(({id})=>id==='qa-phone').warrantyPolicy={available:true,duration:1,unit:'Years',provider:'Supplier',terms:'Fixture coverage',exclusions:''};
  await ensureCollections(db,{firebase:true});
  await db.collection('shop_settings').insertOne({_id:'shop',revision:0,schemaVersion:seed.schemaVersion,settings:seed.settings});
  for(const [key,name] of Object.entries(collections)){
    if(seed[key].length)await db.collection(name).insertMany(seed[key].map((record,order)=>({_id:record.id,order,record,
      ...(name==='sales'&&{invoiceNumberKey:record.invoiceNumber.toLowerCase()})})));
  }
  const repo=atlasRepository({client,db});
  const owner={_id:'qa-owner',fullName:'QA Owner',role:'admin'};
  const manager={_id:'qa-manager',fullName:'QA Manager',role:'manager'};
  const posted=await repo.counterCheckout({key:randomUUID(),revision:0,customerId:'qa-customer-credit',method:'Cash',paid:25000,discount:0,
    lines:[{productId:'qa-phone',unitId:'qa-unit-1',quantity:1}]},owner);
  const sale=posted.sale;
  const today=colomboRepairDay();
  assert.equal(sale.items[0].warranty.provider,'Supplier');
  let revision=posted.revision;
  const step=async(action,data,id,profile=manager)=>{
    const result=await repo.warranty('write',{key:randomUUID(),revision,action,data,...(id&&{id})},profile,true);
    revision=result.revision;
    return result.claim;
  };
  const created=await step('create',{saleId:sale.id,line:0,quantity:1,identifier:sale.items[0].imei,
    customer:'QA Customer',contact:'0700000000',received:today,provisional:false,intake:{complaint:'Synthetic fault',condition:'Used',
      damage:'None',accessories:'Cable',inspection:'',expected:'',assignee:'QA Staff',notes:''}});
  const id=created.id;
  await step('inspect',{inspection:'Defect reproduced',condition:'Used',damage:''},id);
  await step('coverage',{decision:'Approved',reason:'Verified covered fault'},id,owner);
  await step('plan-replacement',{reason:'Cannot repair'},id);
  const requested=await step('request',{kind:'replace',reason:'Switch available serialized unit',details:{
    productId:'qa-phone',unitId:'qa-unit-2',quantity:1,source:'Shop',product:'',imei:'',serial:'',supplierRef:'',
    policy:'Continue Original Warranty',duration:0,unit:'Months',start:'',disposition:'Retained by shop in quarantine',
  }},id);
  const decision={key:randomUUID(),revision,action:'approval',id,data:{requestId:requested.pending.id,decision:'Approved',reason:'Exact serialized replacement',confirmed:true}};
  const candidates=[decision,{...decision,key:randomUUID()}];
  const competing=await Promise.allSettled(candidates.map((entry)=>repo.warranty('write',entry,owner,true)));
  assert.equal(competing.filter(({status})=>status==='fulfilled').length,1);
  assert.equal(competing.find(({status})=>status==='rejected').reason.code,'conflict');
  const replaced=competing.find(({status})=>status==='fulfilled').value.claim;
  const replay=await repo.warranty('write',candidates[competing.findIndex(({status})=>status==='fulfilled')],owner,true);
  assert.equal(replay.claim.replacement.imei,replaced.replacement.imei);
  revision=replay.revision;
  const collected=await step('collect',{recipient:'QA',acknowledgment:'Signed',confirmed:true,reason:''},id);
  assert.equal(collected.status,'Completed');
  const backup=await repo.backup(owner);
  assert.ok(validWarrantyRecords(backup.warrantyClaims,backup.warrantyVerifications??[],backup.sales));
  assert.deepEqual(backup.sales.find(({id})=>id===sale.id),sale);
  assert.equal(backup.stockUnits.find(({id})=>id==='qa-unit-2').status,'Warranty issued');
  assert.equal(backup.stockMovements.filter((row)=>row.warrantyClaimId===id).length,1);
  assert.equal(backup.products.find(({id})=>id==='qa-phone').stock,0);
  assert.equal(backup.payments.length,seed.payments.length+1);
  const lookup=await repo.warranty('lookup',{search:collected.replacement.imei},owner,false);
  assert.equal(lookup.records.find(({replacementId})=>replacementId===id).warranty.expires,sale.items[0].warranty.expires);
  const listed=await repo.warranty('list',{search:'',from:today,to:today,customer:'',category:'',status:'Completed',validity:'',supplier:'',
    pending:false,page:1,size:10},owner,false);
  assert.equal(listed.count,1);
  const build=await client.db('admin').command({buildInfo:1});
  const result={version:build.version,environment:'Disposable loopback replica set with synthetic fixtures, no hosted connection',
    checks:['Checkout warranty snapshot persisted','Concurrent serialized approval resulted in one stock movement','Retry returned the existing authorized replacement',
      'Original invoice and payments preserved','Collection closed the claim','Replacement resolves to original warranty','Protected backup includes claims','Indexed list returned the completed claim']};
  await writeFile(resolve(report,'local-mongo.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result));
} finally {
  await client.close().catch(() => {});
  if (mongod.exitCode === null && !spawnError) mongod.kill();
  await exit;
  await log.close();
  await rm(temporary, { recursive: true, force: true });
}
