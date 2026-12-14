import { parseEnv } from 'node:util';
import { readFileSync } from 'node:fs';
import { AtlasError, connectAtlas } from '../server/atlas/connection.mjs';
import { atlasRepository, ensureCollections, workspaceInitializationState } from '../server/atlas/repository.mjs';

const shopSettings = {
  shopName: 'Gunam Mobile',
  address: '',
  phone: '',
  secondaryPhone: '',
  additionalPhones: [],
  email: '',
  currency: 'LKR',
  timezone: 'Asia/Colombo',
  defaultLanguage: 'en',
  defaultDisplaySize: 'large',
  branding: {
    logoId: null, backgrounds: [], activeBackground: null, enabled: true,
    opacity: 0.65, blur: 0, position: 'center', overlay: 0.25,
    primary: '#126348', secondary: '#102e25', accent: '#f2c54b',
  },
  invoice: {
    useShopLogo: true, logoId: null, footer: '', thanks: '',
    showPhone: true, showEmail: true, showAddress: true,
  },
};

let client;
try {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && !['--dry-run', '--apply'].includes(args[0]))) {
    throw new AtlasError(400, 'usage');
  }
  const apply = args[0] === '--apply';
  const env = process.env;
  const configured = parseEnv(readFileSync(new URL('../.env', import.meta.url), 'utf8'));
  if (env.POS_AUTH_MODE !== 'firebase' || !/_(?:dev|staging|test)(?:_\w+)?$/.test(env.MONGODB_DB ?? '') ||
      env.MONGODB_DB !== configured.MONGODB_DB || env.MONGODB_URI !== configured.MONGODB_URI) {
    throw new AtlasError(400, 'development_target');
  }
  const connection = await connectAtlas(env);
  const { db } = connection;
  client = connection.client;
  await db.command({ ping: 1 }, { timeoutMS: 8000 });
  console.log('Atlas ping succeeded for the configured development database.');

  const state = await workspaceInitializationState(db);
  if (state === 'existing_data') throw new AtlasError(409, 'existing_data');
  if (state === 'initialized') {
    console.log('The workspace is already initialized. No changes were made.');
  } else if (!apply) {
    console.log('Dry run passed. The workspace is empty. Use npm run db:init -- --apply after approval.');
  } else {
    await ensureCollections(db, { firebase: true });
    const repo = atlasRepository(connection);
    try {
      const { applied } = await repo.initializeEmpty(shopSettings);
      console.log(applied ? 'Empty Gunam Mobile workspace committed and read back.'
        : 'Another invocation already initialized the workspace.');
    } catch (error) {
      if (error.code !== 11000 || await workspaceInitializationState(db) !== 'initialized') throw error;
      console.log('Another invocation already initialized the workspace.');
    }
  }
} catch (error) {
  const failures = {
    usage: 'Use npm run db:init -- --dry-run or npm run db:init -- --apply.',
    development_target: 'Use Firebase server mode and the explicit development, staging or test target from the existing .env.',
    configuration: 'Check the existing Atlas configuration.',
    existing_data: 'Existing workspace data requires review. No shop settings were written.',
    initialization_verification: 'Workspace readback failed. The settings transaction rolled back.',
  };
  const detail = Object.hasOwn(failures, error.code) ? failures[error.code]
    : error.code === 13 ? 'Atlas denied a required database permission.'
    : error.name === 'MongoServerSelectionError' ? 'Atlas server selection timed out.'
    : 'Check Atlas connectivity, authentication and database permissions.';
  console.error('Initialization stopped. ' + detail);
  process.exitCode = 1;
} finally {
  await client?.close();
}
