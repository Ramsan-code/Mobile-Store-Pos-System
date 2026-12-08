import { MongoClient } from 'mongodb';

export class AtlasError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

export function atlasConfig(env) {
  const uri = env.MONGODB_URI;
  const name = env.MONGODB_DB || 'kunam_mobiles_pos';
  if ((env.POS_AUTH_MODE === 'firebase' && !env.MONGODB_DB) || !uri || !/^mongodb(?:\+srv)?:\/\//.test(uri) || !/^[a-zA-Z0-9_-]{1,63}$/.test(name)) {
    throw new AtlasError(503, 'configuration');
  }
  return { uri, name };
}

const pools = new Map();
export async function connectAtlas(env) {
  const { uri, name } = atlasConfig(env);
  let pending = pools.get(uri);
  if (!pending) {
    let client;
    try {
      client = new MongoClient(uri, {
        maxPoolSize: 8, minPoolSize: 0, maxConnecting: 2, serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000, waitQueueTimeoutMS: 3500, socketTimeoutMS: 12000,
      });
    } catch { throw new AtlasError(503, 'configuration'); }
    pending = client.connect().catch(async (error) => {
      pools.delete(uri);
      await client.close().catch(() => {});
      throw error;
    });
    pools.set(uri, pending);
  }
  const client = await pending;
  return { client, db: client.db(name) };
}
