import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, open, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { MongoClient } from 'mongodb';
import { atlasRepository, ensureCollections } from '../server/atlas/repository.mjs';
import { collections } from '../server/atlas/schema.mjs';
import { historyFixture } from './history-fixture.mjs';

const report = resolve(process.env.POS_QA_REPORT || 'QA_REPORTS/bounded-workspace/stage-b');
const temporary = await mkdtemp('/tmp/gunam-stage-b-mongo.');
const replica = 'qaHistoryStageB';
const listener = createServer();
await new Promise((ready, reject) => listener.once('error', reject).listen(0, '127.0.0.1', ready));
const { port } = listener.address();
await new Promise((done) => listener.close(done));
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

const flattenExplain = (document) => {
  const plans = new Set();
  const keys = new Set();
  function walk(value) {
    if (!value || typeof value !== 'object') return;
    if (typeof value.stage === 'string') plans.add(value.stage);
    if (typeof value.indexName === 'string') keys.add(value.indexName);
    for (const entry of Object.values(value)) walk(entry);
  }
  walk(document);
  return { stages: [...plans], indexes: [...keys] };
};

try {
  await retry(() => client.db('admin').command({ ping: 1 }));
  await client.db('admin').command({ replSetInitiate: { _id: replica, members: [{ _id: 0, host: `127.0.0.1:${port}` }] } });
  await retry(async () => assert.equal((await client.db('admin').command({ hello: 1 })).isWritablePrimary, true));
  const db = client.db('gunam_history_stage_b_synthetic');
  const snapshot = historyFixture({ sales: 3000 });
  await ensureCollections(db, { firebase: true });
  await db.collection('shop_settings').insertOne({ _id: 'shop', revision: snapshot.revision, schemaVersion: snapshot.schemaVersion, settings: snapshot.settings });
  for (const [key, name] of Object.entries(collections)) {
    if (!snapshot[key].length) continue;
    await db.collection(name).insertMany(snapshot[key].map((record, order) => ({
      _id: record.id, order, record, ...(name === 'sales' && { invoiceNumberKey: record.invoiceNumber.toLowerCase() }),
    })));
  }
  const queries = [];
  client.on('commandStarted', (event) => {
    if (['find', 'aggregate'].includes(event.commandName)) queries.push(event.command);
  });
  const store = atlasRepository({ client, db });
  const profile = { _id: 'owner', shopId: 'shop', role: 'admin' };
  const secret = 'synthetic-history-replica';
  const first = await store.history('sales', { from: '2024-02-29', to: '2024-03-01', limit: 1 }, profile, secret);
  const second = await store.history('sales', { from: '2024-02-29', to: '2024-03-01', limit: 1, cursor: first.next }, profile, secret);
  assert.deepEqual([...first.records, ...second.records].map(({ invoiceNumber }) => invoiceNumber), ['INV-20240301-001','INV-20240229-003']);
  const invoice = await store.history('invoice', { invoice: 'inv-20240229-003' }, profile, secret);
  assert.equal(invoice.sale.total, 26000);
  assert.equal(invoice.units[0].serialNumber, 'QA-HISTORY-SERIAL-99');
  const payments = await store.history('payments', { saleId: invoice.sale.id }, profile, secret);
  assert.equal(payments.records[0].amount, 25000);
  const units = await store.history('units', { query: 'qa-history-serial-99' }, profile, secret);
  assert.equal(units.records[0].id, 'qa-unit-sold');
  const imeiSales = await store.history('sales', { imei: '990000000000099' }, profile, secret);
  assert.equal(imeiSales.records[0].id, 'qa-historical-credit');
  const exact = queries.find(({ find, filter }) => find === 'sales' && filter.invoiceNumberKey);
  const serial = queries.find(({ find, filter }) => find === 'stock_units' && filter['record.serialNumber']);
  const date = queries.find(({ aggregate }) => aggregate === 'sales');
  const payment = queries.find(({ aggregate }) => aggregate === 'payments');
  const imei = queries.find(({ aggregate, pipeline }) => aggregate === 'sales' && JSON.stringify(pipeline[0]).includes('record.items.imei'));
  const plans = {
    exact: flattenExplain(await db.collection('sales').find(exact.filter).explain('executionStats')),
    serial: flattenExplain(await db.collection('stock_units').find(serial.filter).collation(serial.collation).explain('executionStats')),
    date: flattenExplain(await db.collection('sales').aggregate(date.pipeline).explain('executionStats')),
    payment: flattenExplain(await db.collection('payments').aggregate(payment.pipeline).explain('executionStats')),
    imei: flattenExplain(await db.collection('sales').aggregate(imei.pipeline).explain('executionStats')),
  };
  const indexSizes = {};
  for (const name of ['sales','payments','stock_units']) indexSizes[name] = (await db.command({ collStats: name })).indexSizes;
  const result = { scope: 'Disposable local replica set bound to loopback. No existing MongoDB service or provider accessed.',
    version: (await client.db('admin').command({ buildInfo: 1 })).version, addedSales: 3000,
    checks: ['inclusive Colombo date', 'cross-page order', 'exact invoice', 'linked payment', 'case-insensitive serial', 'historical IMEI'], plans, indexSizes };
  await writeFile(resolve(report, 'test-results', 'local-mongo.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
} finally {
  await client.close().catch(() => {});
  if (mongod.exitCode === null && !spawnError) mongod.kill();
  await exit;
  await log.close();
  await rm(temporary, { recursive: true, force: true });
}
