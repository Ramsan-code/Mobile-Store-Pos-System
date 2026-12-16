import { createHash, timingSafeEqual } from 'node:crypto';
import { MongoNetworkError, MongoOperationTimeoutError, MongoServerSelectionError } from 'mongodb';
import { AtlasError, connectAtlas } from './connection.mjs';
import { atlasRepository } from './repository.mjs';
import { requestProfile, requirePermission, verifyOrigin } from '../auth/identity.mjs';
import { accountsAction } from '../auth/accounts.mjs';

const limit = 4 * 1024 * 1024;
const counterCommandLimit = 256 * 1024;
function atlasFailure(res, error) {
  if (error instanceof AtlasError) return reply(res,error.status,{error:error.code});
  if (error.code === 11000 || error.code === 'auth/email-already-exists') return reply(res,409,{error:'duplicate'});
  if (error instanceof MongoServerSelectionError || error instanceof MongoNetworkError || error instanceof MongoOperationTimeoutError) {
    return reply(res,503,{error:'atlas_unavailable'});
  }
  return reply(res,503,{error:'unavailable'});
}

function reply(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
}

async function payload(req, maxBytes = limit) {
  if (req.headers['content-type'] !== 'application/json') throw new AtlasError(415,'content_type');
  if (Number(req.headers['content-length']) > maxBytes) throw new AtlasError(413,'size');
  const parts = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw new AtlasError(413,'size');
    parts.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(parts).toString('utf8')); }
  catch { throw new AtlasError(400,'json'); }
}

export function atlasHandler(env, { local = false, testLeasePosting = false, testWarrantyPosting = false, identity, repository = async () => atlasRepository(await connectAtlas(env)) } = {}) {
  const authenticate = requestProfile(env, identity);
  let windowEnd = 0;
  let attempts = 0;
  return async (req,res) => {
    if (env.POS_AUTH_MODE === 'firebase') {
      if (req.method !== 'POST') return reply(res,405,{error:'method'});
      try {
        verifyOrigin(req, env, local);
        const context = await authenticate(req);
        const action = req.headers['x-atlas-action'];
        if (action !== 'account:session' && req.headers['x-pos-expected-role'] &&
            req.headers['x-pos-expected-role'] !== context.profile.role) throw new AtlasError(409, 'profile_changed');
        const repo = atlasRepository(context);
        if (typeof action === 'string' && action.startsWith('counter:v1:')) {
          requirePermission(context.profile, 'checkout');
          if (action === 'counter:v1:bootstrap') return reply(res,200,await repo.counterBootstrap());
          const input = await payload(req, counterCommandLimit);
          if (action === 'counter:v1:page') return reply(res,200,await repo.counterPage(input, context.profile));
          if (action === 'counter:v1:checkout') return reply(res,200,await repo.counterCheckout(input, context.profile));
          if (action === 'counter:v1:lookup') return reply(res,200,await repo.counterLookup(input?.key, context.profile));
          throw new AtlasError(400,'action');
        }
        if (typeof action === 'string' && action.startsWith('history:v1:')) {
          const input = await payload(req, counterCommandLimit);
          const key = env.HISTORY_CURSOR_SECRET || env.FIREBASE_PRIVATE_KEY;
          return reply(res, 200, await repo.history(action.slice('history:v1:'.length), input, context.profile, key));
        }
        if (typeof action==='string'&&action.startsWith('warranty:v1:')) {
          requirePermission(context.profile,'warranty:manage');
          const writable=local&&testWarrantyPosting&&env.VERCEL_ENV!=='production';
          return reply(res,200,await repo.warranty(action.slice('warranty:v1:'.length),await payload(req,200*1024),context.profile,writable));
        }
        if (typeof action === 'string' && action.startsWith('lease:v1:')) {
          requirePermission(context.profile,'finance');
          // Hosted Vercel handlers never enable lease posting. Only opted-in loopback QA can exercise writes.
          const posting=local && testLeasePosting && env.VERCEL_ENV!=='production';
          return reply(res,200,await repo.lease(action.slice('lease:v1:'.length),await payload(req,16*1024),context.profile,posting));
        }
        if (typeof action === 'string' && action.startsWith('finance:v1:')) {
          requirePermission(context.profile, 'finance');
          return reply(res, 200, await repo.finance(action.slice('finance:v1:'.length), await payload(req, 16 * 1024), context.profile));
        }
        if (action === 'read') return reply(res,200,await repo.read(context.profile));
        if (action === 'backup') {
          requirePermission(context.profile, 'backup');
          const database = await repo.backup(context.profile);
          return reply(res,200,{ ...database, backupMediaCloud: env.CLOUDINARY_CLOUD_NAME });
        }
        if (action === 'save') return reply(res,200,await repo.save(await payload(req), context.profile));
        if (action === 'checkout' || action === 'lookup_checkout') {
          requirePermission(context.profile, 'checkout');
          const input = await payload(req);
          const result = action === 'checkout' ? await repo.checkout(input, context.profile) : await repo.lookupCheckout(input?.key, context.profile);
          return reply(res,200,result);
        }
        if (typeof action === 'string' && action.startsWith('account:')) {
          const operation = action.slice(8);
          if (operation !== 'session') requirePermission(context.profile, 'accounts');
          const input = ['session','list'].includes(operation) ? null : await payload(req);
          return reply(res,200,await accountsAction(operation, input, context, env));
        }
        throw new AtlasError(400,'action');
      } catch (error) {
        return atlasFailure(res, error);
      }
    }
    if (env.POS_AUTH_MODE && env.POS_AUTH_MODE !== 'demo') return reply(res,503,{error:'configuration'});
    const host = req.headers.host ?? '';
    if (!local || !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket?.remoteAddress) ||
        !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)) return reply(res,403,{error:'disabled'});
    if (req.method !== 'POST') return reply(res,405,{error:'method'});
    if (req.headers.origin !== 'http://' + host) return reply(res,403,{error:'origin'});
    const secret = env.MONGODB_DEV_TOKEN;
    if (!secret || secret.length < 32 || !/_(?:dev|staging|test)(?:_\w+)?$/.test(env.MONGODB_DB ?? '')) return reply(res,503,{error:'configuration'});
    if (Date.now() >= windowEnd) { windowEnd = Date.now()+60000; attempts=0; }
    const hash = (value) => createHash('sha256').update(value).digest();
    // A developer token grants full read/write access to the explicitly named dev database only.
    if (!timingSafeEqual(hash('Bearer '+secret),hash(req.headers.authorization ?? ''))) {
      if (++attempts > 20) return reply(res,429,{error:'rate'});
      return reply(res,401,{error:'unauthorized'});
    }
    try {
      const action = req.headers['x-atlas-action'];
      if (!['read','save','checkout','lookup_checkout'].includes(action)) throw new AtlasError(400,'action');
      const input = action === 'read' ? null : await payload(req);
      const repo = await repository();
      const data = action === 'read' ? await repo.read() : action === 'save' ? await repo.save(input) : action === 'checkout' ? await repo.checkout(input) : await repo.lookupCheckout(input?.key);
      return reply(res,200,data);
    } catch (error) {
      return atlasFailure(res, error);
    }
  };
}
