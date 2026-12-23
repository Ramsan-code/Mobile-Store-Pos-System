import { createHash, timingSafeEqual } from 'node:crypto';
import { MongoNetworkError, MongoOperationTimeoutError, MongoServerSelectionError } from 'mongodb';
import { AtlasError, connectAtlas } from './connection.mjs';
import { purchaseWritable } from './purchase-access.mjs';
import { atlasRepository } from './repository.mjs';
import { requestProfile, requireAccess, requirePermission, verifyOrigin } from '../auth/identity.mjs';
import { accessVersion, warrantyPermissions } from '../../shared/employee-access.mjs';
import { accountsAction } from '../auth/accounts.mjs';

const limit = 4 * 1024 * 1024;
const counterCommandLimit = 256 * 1024;
function atlasFailure(res, error) {
  if (error instanceof AtlasError) return reply(res,error.status,{error:error.code,...(error.product && {product:error.product})});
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

export function atlasHandler(env, { local = false, testLeasePosting = false, testWarrantyPosting = false, testPurchasePosting = false, identity, repository = async () => atlasRepository(await connectAtlas(env)) } = {}) {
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
        const profile = context.profile;
        const expectedRole = req.headers['x-pos-expected-role'];
        const expectedVersion = req.headers['x-pos-permission-version'];
        if (action !== 'account:session' && (expectedRole && expectedRole !== profile.role ||
            expectedVersion !== undefined && expectedVersion !== String(accessVersion(profile)))) throw new AtlasError(409, 'profile_changed');
        if (action === 'printer:test' || action === 'printer:configure') {
          requireAccess(profile,action === 'printer:test' ? 'printer.test' : 'page.shop');
          return reply(res,200,{allowed:true});
        }
        const repo = atlasRepository(context);
        if (typeof action === 'string' && action.startsWith('purchase:v1:')) {
          const operation = action.slice('purchase:v1:'.length);
          const input = await payload(req,256*1024);
          const writable = (!local || identity || req.headers.origin === env.POS_ALLOWED_ORIGIN) && purchaseWritable(env, profile, { local, testPurchasePosting, identity });
          return reply(res,200,await repo.purchase(operation,input,profile,writable,env));
        }
        if (typeof action === 'string' && action.startsWith('catalog:v1:')) {
          requireAccess(profile,'page.products');
          const input = await payload(req,8192);
          return reply(res,200,await repo.catalogue(action.slice('catalog:v1:'.length),input,profile));
        }
        if (typeof action === 'string' && action.startsWith('workspace:v1:')) {
          const operation = action.slice('workspace:v1:'.length);
          const input = await payload(req, operation === 'save' ? counterCommandLimit : 8192);
          if (operation === 'root') return reply(res,200,await repo.scopeRoot(input?.scope,profile));
          if (operation === 'page') return reply(res,200,await repo.scopePage(input,profile));
          if (operation === 'save') return reply(res,200,await repo.scopeSave(input,profile));
          throw new AtlasError(400,'action');
        }
        if (typeof action === 'string' && action.startsWith('counter:v1:')) {
          requireAccess(profile, 'page.pos');
          if (action === 'counter:v1:bootstrap') return reply(res,200,await repo.counterBootstrap(profile));
          const input = await payload(req, counterCommandLimit);
          if (action === 'counter:v1:page') return reply(res,200,await repo.counterPage(input,profile));
          requireAccess(profile,'pos.sell');
          if (action === 'counter:v1:quote') return reply(res,200,await repo.counterQuote(input,profile));
          if (action === 'counter:v1:checkout') return reply(res,200,await repo.counterCheckout(input,profile));
          if (action === 'counter:v1:lookup') return reply(res,200,await repo.counterLookup(input?.key,profile));
          throw new AtlasError(400,'action');
        }
        if (typeof action === 'string' && action.startsWith('history:v1:')) {
          const input = await payload(req, counterCommandLimit);
          const key = env.HISTORY_CURSOR_SECRET || env.FIREBASE_PRIVATE_KEY;
          return reply(res, 200, await repo.history(action.slice('history:v1:'.length),input,profile,key));
        }
        if (typeof action==='string'&&action.startsWith('warranty:v1:')) {
          requireAccess(profile,'page.warranty');
          const operation = action.slice('warranty:v1:'.length);
          const input = await payload(req,200*1024);
          if (operation === 'lookup') requireAccess(profile,'warranty.intake');
          if (operation === 'verification') requireAccess(profile,'warranty.request');
          if (operation === 'write') requireAccess(profile,Object.hasOwn(warrantyPermissions,input?.action) ? warrantyPermissions[input.action] : '');
          const writable=local&&testWarrantyPosting&&env.VERCEL_ENV!=='production';
          return reply(res,200,await repo.warranty(operation,input,profile,writable));
        }
        if (typeof action === 'string' && action.startsWith('lease:v1:')) {
          requireAccess(profile,'page.leases');
          const operation = action.slice('lease:v1:'.length);
          if (!['list','detail'].includes(operation)) requireAccess(profile,['create','pay','reverse'].includes(operation) ? 'leases.' + operation : '');
          const posting=local && testLeasePosting && env.VERCEL_ENV!=='production';
          return reply(res,200,await repo.lease(operation,await payload(req,16*1024),profile,posting));
        }
        if (typeof action === 'string' && action.startsWith('finance:v1:')) {
          requireAccess(profile,'page.finance');
          const operation = action.slice('finance:v1:'.length);
          const input = await payload(req,16*1024);
          if (operation === 'edit') requireAccess(profile,'finance.correct');
          if (operation === 'export') requireAccess(profile,'finance.export');
          if (operation === 'create') requireAccess(profile,['income','expense'].includes(input?.type) ? 'finance.' + input.type : '');
          return reply(res,200,await repo.finance(operation === 'export' ? 'page' : operation,input,profile));
        }
        if (['read','save','checkout','lookup_checkout','backup'].includes(action)) {
          requirePermission(profile, 'accounts');
          if (action === 'read') return reply(res,200,await repo.read(profile));
          if (action === 'save') {
            const input = await payload(req);
            return reply(res,200,await repo.save(input?.snapshot ?? input,profile,input?.minimumPriceReasons));
          }
          if (action === 'backup') {
            const database = await repo.backup(profile,env);
            return reply(res,200,{ ...database, backupMediaCloud:env.CLOUDINARY_CLOUD_NAME });
          }
          const input = await payload(req);
          const result = action === 'checkout' ? await repo.checkout(input,profile) : await repo.lookupCheckout(input?.key,profile);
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
      const data = action === 'read' ? await repo.read() : action === 'save' ? await repo.save(input?.snapshot ?? input,undefined,input?.minimumPriceReasons) : action === 'checkout' ? await repo.checkout(input) : await repo.lookupCheckout(input?.key);
      return reply(res,200,data);
    } catch (error) {
      return atlasFailure(res, error);
    }
  };
}
