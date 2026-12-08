import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { connectAtlas } from '../server/atlas/connection.mjs';
import { atlasRepository, ensureCollections } from '../server/atlas/repository.mjs';
import { collections, minor, validateSnapshot } from '../server/atlas/schema.mjs';

let client;
try {
  const [file, ...args] = process.argv.slice(2);
  const apply = args.includes('--apply-dev');
  if (!file) throw new Error('usage');
  const { mediaBackup: _mediaBackup, ...snapshot } = JSON.parse(readFileSync(file, 'utf8'));
  validateSnapshot(snapshot, { migration: true });
  const totals = (rows, key) => rows.reduce((sum, row) => sum + BigInt(minor(row[key])), 0n).toString();
  console.log(JSON.stringify({
    records: Object.fromEntries(Object.keys(collections).map((key) => [key,snapshot[key].length])),
    salesMinorLKR: totals(snapshot.sales,'total'),
    creditMinorLKR: totals(snapshot.customers,'outstanding'),
    onHand: snapshot.products.reduce((sum,row) => sum + row.stock,0),
    mode: apply ? 'development import' : 'dry run',
  },null,2));
  if (apply) {
    const envPath = args.find((arg) => arg.startsWith('--env-file='))?.slice(11);
    const env = { ...(envPath ? parseEnv(readFileSync(envPath,'utf8')) : {}), ...process.env };
    if (!/_(?:dev|staging|test)(?:_\w+)?$/.test(env.MONGODB_DB ?? '')) throw new Error('development_database_required');
    if (!args.includes('--allow-demo') && /"usr-admin"/.test(JSON.stringify(snapshot.users))) throw new Error('demo_profiles_require_explicit_approval');
    const connected = await connectAtlas(env);
    client = connected.client;
    await ensureCollections(connected.db);
    const result = await atlasRepository(connected).migrate(snapshot);
    console.log(result.applied ? 'Migration committed and verified.' : 'This source was already migrated.');
  }
} catch (error) {
  const code = ['configuration','local_media','initialized','migration_verification','development_database_required','demo_profiles_require_explicit_approval'].find((item) => item === error.code || item === error.message);
  console.error('Migration stopped.', code ?? 'Check source format, validation and database connectivity.');
  process.exitCode = 1;
} finally { await client?.close(); }
