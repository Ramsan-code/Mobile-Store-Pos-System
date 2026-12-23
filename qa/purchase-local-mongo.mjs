import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, open, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { MongoClient } from 'mongodb';
import { atlasRepository, ensureCollections, recoveryCollections } from '../server/atlas/repository.mjs';
import { collections } from '../server/atlas/schema.mjs';
import { randomUUID } from 'node:crypto';
import { counterFixture } from './counter-fixture.mjs';
import { colomboRepairDay } from '../shared/repair-dates.mjs';
import { restoreRecovery } from '../server/atlas/recovery.mjs';

const report = resolve(process.env.POS_QA_REPORT || 'QA_REPORTS/purchase-management/test-results');
const temporary = await mkdtemp('/tmp/gunam-purchase-mongo.');
const replica = 'qaPurchases';
const listener = createServer();
await new Promise((ready, reject) => listener.once('error', reject).listen(0, '127.0.0.1', ready));
const { port } = listener.address();
await new Promise((done) => listener.close(done));
await mkdir(report,{recursive:true});
const log = await open(resolve(temporary,'mongo.log'), 'w');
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
  const db=client.db('gunam_purchase_synthetic');
  const seed=counterFixture();
  await ensureCollections(db,{firebase:true});
  await db.collection('shop_settings').insertOne({_id:'shop',revision:0,schemaVersion:seed.schemaVersion,settings:seed.settings});
  for(const [key,name] of Object.entries(collections)){
    if(seed[key].length)await db.collection(name).insertMany(seed[key].map((record,order)=>({_id:record.id,order,record,
      ...(name==='sales'&&{invoiceNumberKey:record.invoiceNumber.toLowerCase()})})));
  }
  const repo=atlasRepository({client,db});
  const owner={_id:'qa-owner',email:'owner@example.invalid',fullName:'QA Owner',role:'admin',status:'active',shopId:'shop'};
  await db.collection('auth_profiles').insertOne(owner);
  const env={FIREBASE_PROJECT_ID:'synthetic',MONGODB_DB:db.databaseName,POS_RESTORE_DB:'gunam_restore_test',
    POS_RECOVERY_KEY:'cd34'.repeat(16),POS_PURCHASE_PRIVATE_KEY:'ab12'.repeat(16)};
  const date=colomboRepairDay();
  let revision=0;
  const write=async(operation,entry)=>{
    const result=await repo.purchase(operation,{key:randomUUID(),revision,entry},owner,true,env);
    revision=result.revision;
    return result.id;
  };
  const supplierId=await write('supplier',{name:'Local synthetic',phone:'0710009876',type:'Company'});
  const lines=[{productId:'qa-phone',quantity:1,unitCost:10000,devices:[{imei:'888000000000123',imei2:'889000000000123',condition:'Used'}]},
    {productId:'qa-cable',quantity:2,unitCost:250}];
  const id=await write('draft',{supplierId,date,lines});
  const stock=async database=>(await database.collection('products').findOne({_id:'qa-cable'})).record.stock;
  // Force a late failure after inventory writes and before the transaction can commit.
  await db.command({collMod:'supplier_ledger',validator:{_id:{$type:'int'}}});
  await assert.rejects(write('confirm',{id}),error=>error.code===121);
  assert.equal(await stock(db),8);
  assert.equal(await db.collection('stock_units').countDocuments({}),2);
  assert.equal((await db.collection('shop_settings').findOne({_id:'shop'})).revision,revision);
  await db.command({collMod:'supplier_ledger',validator:{}});
  const requests=[0,1].map(()=>({key:randomUUID(),revision,entry:{id}}));
  const race=await Promise.allSettled(requests.map(body=>repo.purchase('confirm',body,owner,true,env)));
  assert.equal(race.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(race.find(r=>r.status==='rejected').reason.code,'conflict');
  const winning=requests[race.findIndex(r=>r.status==='fulfilled')];
  revision=(await repo.purchase('confirm',winning,owner,true,env)).revision;
  assert.equal(await stock(db),10);
  assert.equal(await db.collection('supplier_ledger').countDocuments({}),1);
  const unit=await db.collection('stock_units').findOne({'record.purchaseId':id});
  await write('ownership',{unitId:unit._id,decision:'Verified',proofType:'Seller declaration',reference:'synthetic evidence'});
  const duplicate=await write('draft',{supplierId,date,lines});
  await assert.rejects(write('confirm',{id:duplicate}),error=>error.code==='purchase_imei');
  await write('payments',{purchaseId:id,date,amount:500,method:'Cash',reference:'synthetic-payment'});
  const returnId=await write('request-return',{purchaseId:id,items:[{lineId:'line-1',quantity:1}],resolution:'Credit',reason:'Damaged',defect:'Box',date});
  await write('approve-return',{id:returnId,reason:'Confirmed'});
  await write('resolve',{id:returnId,reason:'Supplier confirmed',reference:'synthetic-credit',resolution:'Credit',amount:250});
  const {archive}=await repo.backup(owner,env);
  const target=client.db(env.POS_RESTORE_DB);
  await ensureCollections(target,{firebase:true});
  const restore=()=>restoreRecovery({client,db:target},archive,recoveryCollections,env);
  await target.command({collMod:'supplier_ledger',validator:{_id:{$type:'int'}}});
  await assert.rejects(restore(),error=>error.code===121);
  assert.equal(await target.collection('shop_settings').countDocuments({}),0);
  await target.command({collMod:'supplier_ledger',validator:{}});
  const restored=await restore();
  await assert.rejects(restore(),error=>error.code==='purchase_backup');
  const recovered=atlasRepository({client,db:target});
  assert.equal(await stock(target),9);
  assert.equal((await recovered.purchase('statement',{supplier:supplierId,page:1,size:10},owner,false,env)).closing,975000);
  assert.equal((await recovered.purchase('identity',{id:unit._id},owner,true,env)).reference,'synthetic evidence');
  assert.equal((await recovered.purchase('confirm',winning,owner,true,env)).id,id);
  assert.equal(await target.collection('supplier_ledger').countDocuments({}),3);
  const result={version:(await client.db('admin').command({buildInfo:1})).version,
    environment:'Disposable loopback MongoDB replica set, synthetic Owner, no provider connections',
    restored,checks:['Late ledger failure rolled back','Concurrent confirmation and replay posted once','Duplicate IMEI rejected',
      'Payment and credit reconciled to LKR 9750','Restore failure rolled back','All collections read back before commit',
      'Existing target refused','Recovered stock, evidence, statement and replay verified after commit']};
  await writeFile(resolve(report,'purchase-local-mongo.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result));
} finally {
  await client.close().catch(() => {});
  if (mongod.exitCode === null && !spawnError) mongod.kill();
  await exit;
  await log.close();
  await rm(temporary, { recursive: true, force: true });
}
