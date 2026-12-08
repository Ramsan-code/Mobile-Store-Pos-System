import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { connectAtlas } from '../server/atlas/connection.mjs';

let client;
try {
  const file = process.argv[2];
  const env = { ...(file ? parseEnv(readFileSync(file, 'utf8')) : {}), ...process.env };
  const connected = await connectAtlas(env);
  client = connected.client;
  await connected.db.command({ ping: 1 }, { timeoutMS: 8000 });
  console.log('MongoDB ping succeeded. No collections were written.');
} catch (error) {
  const failure = error.code === 18 || error.code === 8000 ? 'authentication rejected'
    : typeof error.code === 'string' && /^(?:ENOTFOUND|ENODATA|EAI_AGAIN|ECONNREFUSED)$/.test(error.code) ? 'network or DNS unavailable'
    : error.code === 'configuration' ? 'missing or invalid configuration' : 'server selection or connection failed';
  console.error('MongoDB ping failed:', failure);
  process.exitCode = 1;
} finally { await client?.close(); }
