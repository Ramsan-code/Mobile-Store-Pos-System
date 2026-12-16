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
import { leaseBalance, leaseDueDate, leaseIncome, validStoredLeases } from '../shared/phone-leasing.mjs';

const report = resolve(process.env.POS_QA_REPORT || 'QA_REPORTS/phone-leasing');
const temporary = await mkdtemp('/tmp/gunam-lease-mongo.');
const replica = 'qaPhoneLease';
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

try {
  await retry(() => client.db('admin').command({ ping:1 }));
  await client.db('admin').command({ replSetInitiate:{ _id:replica,members:[{_id:0,host:`127.0.0.1:${port}`}] } });
  await retry(async()=>assert.equal((await client.db('admin').command({hello:1})).isWritablePrimary,true));
  const db=client.db('gunam_leasing_synthetic');
  const seed=counterFixture();
  await ensureCollections(db,{firebase:true});
  await db.collection('shop_settings').insertOne({_id:'shop',revision:seed.revision,schemaVersion:seed.schemaVersion,settings:seed.settings});
  for(const [key,name] of Object.entries(collections)) {
    if(seed[key].length) await db.collection(name).insertMany(seed[key].map((record,order)=>({_id:record.id,order,record,
      ...(name==='sales'&&{invoiceNumberKey:record.invoiceNumber.toLowerCase()}),
    })));
  }
  const store=atlasRepository({client,db});
  const profile={_id:'qa-mongo-owner',shopId:'shop',role:'admin'};
  const date=colomboRepairDay();
  const request=(revision,entry)=>({key:randomUUID(),revision,entry});
  const terms={customerId:'qa-customer-credit',productId:'qa-phone',unitId:'qa-unit-1',price:5850000,service:290000,
    rateBps:400,months:6,start:date,firstDue:leaseDueDate(date,1),downMode:'percentage',down:3000,method:'Cash'};
  const command=request(0,terms);
  const races=await Promise.allSettled([store.lease('create',command,profile,true),store.lease('create',request(0,terms),profile,true)]);
  assert.equal(races.filter(({status})=>status==='fulfilled').length,1);
  assert.equal(races.find(({status})=>status==='rejected').reason.code,'conflict');
  const {sale}=races.find(({status})=>status==='fulfilled').value;
  assert.equal(sale.lease.balance,5329520);
  const payCommand=request(1,{saleId:sale.id,amount:5329520,date,method:'Bank transfer',reference:'LOCAL-QA',notes:''});
  const paid=await store.lease('pay',payCommand,profile,true);
  assert.equal((await store.lease('pay',payCommand,profile,true)).payment.id,paid.payment.id);
  const completed=await store.lease('detail',{id:sale.id},profile,false);
  assert.equal(leaseBalance(sale,completed.payments,date).status,'Completed');
  assert.deepEqual(leaseIncome(completed.payments),{ service:290000,interest:1031520 });
  const reverse=await store.lease('reverse',request(2,{saleId:sale.id,paymentId:paid.payment.id,
    confirmed:true,reason:'Disposable reconciliation',reversalKind:'Correction'}),profile,true);
  assert.deepEqual(reverse.payment.allocations,paid.payment.allocations);
  const stored=await store.read(profile);
  assert.equal(stored.revision,3);
  assert.equal(stored.customers.find(({id})=>id===terms.customerId).outstanding,seed.customers[1].outstanding);
  assert.equal(stored.products.find(({id})=>id===terms.productId).stock,1);
  assert.equal(stored.stockUnits.find(({id})=>id===terms.unitId).status,'Sold');
  assert.equal(stored.sales.length,seed.sales.length+1);
  assert.equal(stored.stockMovements.length,seed.stockMovements.length+1);
  assert.equal(leaseBalance(sale,stored.payments,date).balance,5329520);
  assert.equal(validStoredLeases(stored.sales,stored.payments),true);
  assert.equal((await store.lease('list',{search:'LSE-',customer:terms.customerId,from:date,to:date,status:'Active',
    page:1,size:10},profile,false)).count,1);
  const audit=await db.collection('auth_audit').findOne({action:'lease_payment_reversed'});
  assert.equal(audit.details.originalPaymentId,paid.payment.id);
  const version=(await client.db('admin').command({buildInfo:1})).version;
  const result={environment:'Disposable loopback replica set, generated data, repository calls only',version,
    cases:['Concurrent handover protects stock and IMEI','Repayment commits and replays once','Completed lease reopens on exact audited reversal',
      'MongoDB persists sale, receipt allocations, stock movements and revision','Customer credit remains unchanged','Read-only list and restoration validation'],
    reopenedBalance:53295.2};
  await writeFile(resolve(report,'local-mongo.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result));
} finally {
  await client.close().catch(() => {});
  if (mongod.exitCode === null && !spawnError) mongod.kill();
  await exit;
  await log.close();
  await rm(temporary, { recursive: true, force: true });
}
