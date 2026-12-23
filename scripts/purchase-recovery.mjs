import { readFile } from 'node:fs/promises';
import { connectAtlas } from '../server/atlas/connection.mjs';
import { ensureCollections,recoveryCollections } from '../server/atlas/repository.mjs';
import { openRecovery,restoreRecovery } from '../server/atlas/recovery.mjs';

const env=process.env;
const [file,mode,...extra]=process.argv.slice(2);
let client;
try {
  if (!file || extra.length || (mode && mode!=='--apply-isolated')) throw new Error();
  const {archive}=JSON.parse(await readFile(file,'utf8'));
  const rows=openRecovery(archive,recoveryCollections,env);
  console.log('Archive authenticated. Collections verified:',Object.keys(rows).length);
  if (mode) {
    const target=new URL(env.POS_RESTORE_URI);
    if (env.VERCEL_ENV || target.protocol!=='mongodb+srv:' || !target.hostname.endsWith('.mongodb.net') ||
        !/^[a-z0-9_]+_restore_test$/.test(env.POS_RESTORE_DB) || env.POS_RESTORE_DB===env.MONGODB_DB ||
        env.POS_RESTORE_TARGET!==target.hostname+'|'+env.POS_RESTORE_DB) throw new Error();
    const connection=await connectAtlas({POS_AUTH_MODE:'firebase',MONGODB_URI:env.POS_RESTORE_URI,MONGODB_DB:env.POS_RESTORE_DB});
    client=connection.client;
    const {db}=connection;
    if ((await db.listCollections({},{nameOnly:true}).toArray()).length) throw new Error();
    await ensureCollections(db,{firebase:true});
    console.log('Isolated transaction verified.',await restoreRecovery(connection,archive,recoveryCollections,env));
  }
} catch {
  console.error('Recovery stopped. Check archive, source bindings, both keys and the empty isolated restore target.');
  process.exitCode=1;
} finally {await client?.close();}
