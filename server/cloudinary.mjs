import { cloudinaryAssetFolders, cloudinaryDeliveryUrl } from '../shared/cloudinary-folders.mjs';
import { createHash, timingSafeEqual } from 'node:crypto';

import { requestProfile, requirePermission, verifyOrigin } from './auth/identity.mjs';
import { recordActivity } from './auth/accounts.mjs';

const maxBytes = 4 * 1024 * 1024;
const folders = new Map(Object.entries(cloudinaryAssetFolders));
const limits = new Map();

function reply(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(data));
}

function sameSecret(expected, supplied) {
  const hash = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(expected), hash(supplied));
}

function imageFormat(bytes) {
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return 'jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export async function cloudinaryAccountStatus(env, send = fetch) {
  const authorization = 'Basic ' + Buffer.from(env.CLOUDINARY_API_KEY + ':' + env.CLOUDINARY_API_SECRET).toString('base64');
  const result = await send(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/resources/image/upload?max_results=1`, {
    headers: { Authorization: authorization }, redirect: 'error', signal: AbortSignal.timeout(8000),
  });
  await result.body?.cancel();
  return result.status;
}

export function signedCloudinaryForm(env, params, file) {
  const signingInput = Object.entries(params).sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`).join('&');
  const signature = createHash('sha256').update(signingInput + env.CLOUDINARY_API_SECRET).digest('hex');
  const form = new FormData();
  for (const [key, value] of Object.entries(params)) form.set(key, value);
  form.set('api_key', env.CLOUDINARY_API_KEY);
  form.set('signature', signature);
  if (file) form.set('file', file.blob, file.name);
  return form;
}

export function cloudinaryHandler(env, { local = false, identity, fetchUpload = fetch } = {}) {
  const authenticate = requestProfile(env, identity);
  return async function handle(req, res) {
    const cloud = env.CLOUDINARY_CLOUD_NAME;
    const token = env.CLOUDINARY_DEV_TOKEN;
    const production = env.POS_AUTH_MODE === 'firebase';
    if (!production && env.POS_AUTH_MODE && env.POS_AUTH_MODE !== 'demo') {
      return reply(res, 503, { error: 'unconfigured' });
    }
    let context;
    if (production) {
      try {
        verifyOrigin(req, env, local);
        if (req.method !== 'POST') return reply(res, 405, { error: 'method' });
        context = await authenticate(req);
        const purpose = req.headers['x-media-purpose'];
        if (req.headers['x-media-action'] !== 'upload' || !folders.has(purpose)) return reply(res, 403, { error: 'forbidden' });
        requirePermission(context.profile, purpose === 'product' ? 'media:product' : 'media:branding');
      } catch (error) {
        return reply(res, error.status ?? 503, { error: error.status ? error.code : 'unavailable' });
      }
    }
    const host = req.headers.host ?? '';
    const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket?.remoteAddress);
    if (!production && (!local || !loopback || !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host))) {
      return reply(res, 403, { error: 'disabled' });
    }
    if (!cloud || !/^[a-zA-Z0-9_-]+$/.test(cloud) || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET || (!production && (!token || token.length < 32))) {
      return reply(res, 503, { error: 'unconfigured' });
    }
    if (!production && req.headers.origin !== `http://${host}`) return reply(res, 403, { error: 'origin' });
    if (req.method !== 'POST') return reply(res, 405, { error: 'method' });

    const now = Date.now();
    const limitKey = context?.profile._id ?? req.socket.remoteAddress;
    for (const [key, entry] of limits) if (entry.until <= now) limits.delete(key);
    const previous = limits.get(limitKey);
    const limit = previous && now < previous.until ? previous : { count: 0, until: now + 60_000 };
    limit.count++;
    limits.set(limitKey, limit);
    if (limit.count > 24) return reply(res, 429, { error: 'rate-limit' });
    if (!production && !sameSecret(`Bearer ${token}`, req.headers.authorization ?? '')) return reply(res, 401, { error: 'unauthorized' });

    const action = req.headers['x-media-action'];
    if (action === 'authorize') {
      try {
        const status = await cloudinaryAccountStatus(env, fetchUpload);
        if (status === 401 || status === 403) return reply(res, 502, { error: 'provider_auth' });
        if (status !== 200) return reply(res, 502, { error: 'provider' });
        return reply(res, 200, { authorized: true });
      } catch { return reply(res, 502, { error: 'provider' }); }
    }
    // Reference ownership cannot be proven from a browser database.
    if (action === 'delete') return reply(res, 409, { error: 'retention' });
    const folder = folders.get(req.headers['x-media-purpose']);
    const mime = req.headers['content-type'];
    if (action !== 'upload' || !folder || !['image/jpeg', 'image/png', 'image/webp'].includes(mime)) return reply(res, 400, { error: 'image' });
    const length = Number(req.headers['content-length']);
    if (!Number.isInteger(length) || length < 12 || length > maxBytes) return reply(res, 413, { error: 'size' });

    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > length || size > maxBytes) return reply(res, 413, { error: 'size' });
        chunks.push(chunk);
      }
      const bytes = Buffer.concat(chunks);
      const format = imageFormat(bytes);
      if (size !== length || !format || mime !== `image/${format}`) return reply(res, 400, { error: 'image' });
      const digest = createHash('sha256').update(bytes).digest('hex');
      const publicId = `${folder}/${digest}`;
      const params = {
        allowed_formats: 'jpg,jpeg,png,webp', asset_folder: folder,
        overwrite: 'false', public_id: publicId, timestamp: String(Math.floor(now / 1000)),
      };
      const form = signedCloudinaryForm(env, params, { blob: new Blob([bytes], { type: mime }), name: `image.${format}` });
      const result = await fetchUpload(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
        method: 'POST', body: form, signal: AbortSignal.timeout(25_000),
      });
      if (!result.ok) {
        await result.body?.cancel();
        return reply(res, 502, { error: result.status === 403 ? 'provider_permission' : 'provider' });
      }
      const asset = await result.json();
      const secureUrl = cloudinaryDeliveryUrl(publicId, asset.secure_url);
      if (asset.public_id !== publicId || !secureUrl ||
          !new URL(secureUrl).pathname.startsWith(`/${cloud}/image/upload/`)) return reply(res, 502, { error: 'provider' });
      if (context) {
        const { db, client, profile } = context;
        await client.withSession((session) => session.withTransaction(async () => {
          await db.collection('cloud_upload_receipts').updateOne({ _id: publicId }, {
            $setOnInsert: { shopId: profile.shopId, purpose: req.headers['x-media-purpose'], secureUrl },
          }, { upsert: true, session });
          await recordActivity(db, profile._id, 'image_uploaded', publicId, session);
        }));
      }
      return reply(res, 200, { cloudinaryPublicId: publicId, secureUrl });
    } catch {
      return reply(res, 502, { error: 'provider' });
    }
  };
}
