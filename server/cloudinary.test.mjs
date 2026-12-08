import { Readable } from 'node:stream';
import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import liveEntry from '../api/cloudinary.mjs';
import { cloudinaryHandler } from './cloudinary.mjs';

const env = {
  CLOUDINARY_CLOUD_NAME: 'pos-test',
  CLOUDINARY_API_KEY: 'fake-key',
  CLOUDINARY_API_SECRET: 'mock-only-secret',
  CLOUDINARY_DEV_TOKEN: 'mock-development-token-at-least-32-chars',
};
const jpeg = Buffer.from([255, 216, 255, 224, 0, 0, 0, 0, 0, 0, 255, 217]);

async function request(handler, headers = {}, bytes = jpeg, address = '127.0.0.1') {
  const req = Object.assign(Readable.from([bytes]), {
    method: 'POST', socket: { remoteAddress: address },
    headers: {
      host: '127.0.0.1:5173', origin: 'http://127.0.0.1:5173',
      authorization: `Bearer ${env.CLOUDINARY_DEV_TOKEN}`, 'x-media-action': 'upload',
      'x-media-purpose': 'product', 'content-type': 'image/jpeg', 'content-length': String(bytes.length), ...headers,
    },
  });
  const res = { writeHead(status) { this.status = status; }, end(raw) { this.data = JSON.parse(raw); } };
  await handler(req, res);
  return res;
}

describe('Cloudinary server boundary', () => {
  it('fails closed on the public Vercel handler and rejects remote, cross-origin and unauthorized requests', async () => {
    const fetchUpload = vi.fn();
    const handler = cloudinaryHandler(env, { local: true, fetchUpload });
    expect((await request(liveEntry)).status).toBe(403);
    expect((await request(handler, {}, jpeg, '192.168.0.5')).status).toBe(403);
    expect((await request(handler, { origin: 'https://other.invalid' })).status).toBe(403);
    expect((await request(handler, { authorization: '' })).status).toBe(401);
    expect(fetchUpload).not.toHaveBeenCalled();
    fetchUpload.mockResolvedValueOnce(new Response(null, { status: 401 }));
    const unauthorized = await request(handler, { 'x-media-action': 'authorize' });
    expect(unauthorized).toMatchObject({ status: 502, data: { error: 'provider_auth' } });
    fetchUpload.mockResolvedValueOnce(new Response(null, { status: 200 }));
    expect((await request(handler, { 'x-media-action': 'authorize' })).status).toBe(200);
  });

  it('rejects arbitrary folders, invalid bytes and sizes, and protects committed assets from deletion', async () => {
    const fetchUpload = vi.fn();
    const handler = cloudinaryHandler(env, { local: true, fetchUpload });
    expect((await request(handler, { 'x-media-purpose': '../private' })).status).toBe(400);
    expect((await request(handler, {}, Buffer.alloc(12))).status).toBe(400);
    expect((await request(handler, { 'content-length': '9000000' })).status).toBe(413);
    expect((await request(handler, { 'x-media-action': 'delete' })).status).toBe(409);
    expect(fetchUpload).not.toHaveBeenCalled();
  });

  it.each([
    ['shop-logo', 'gunam-mobile/branding/logos'],
    ['background', 'gunam-mobile/branding/backgrounds'],
    ['product', 'gunam-mobile/products'],
    ['invoice-logo', 'gunam-mobile/invoices'],
  ])('signs server-controlled parameters for %s and uses the same immutable asset ID on retry', async (purpose, folder) => {
    const fetchUpload = vi.fn(async (origin, { body }) => {
      expect(origin).toBe('https://api.cloudinary.com/v1_1/pos-test/image/upload');
      const fields = ['allowed_formats', 'asset_folder', 'overwrite', 'public_id', 'timestamp'];
      const signed = fields.map((field) => `${field}=${body.get(field)}`).join('&');
      expect(body.get('signature')).toBe(createHash('sha256').update(signed + env.CLOUDINARY_API_SECRET).digest('hex'));
      expect(body.get('overwrite')).toBe('false');
      expect(body.get('asset_folder')).toBe(folder);
      expect(body.get('file').size).toBe(jpeg.length);
      const public_id = body.get('public_id');
      return Response.json({ public_id, secure_url: `https://res.cloudinary.com/pos-test/image/upload/v1/${public_id}.jpg` });
    });
    const handler = cloudinaryHandler(env, { local: true, fetchUpload });
    const headers = { 'x-media-purpose': purpose };
    const first = await request(handler, headers);
    const retry = await request(handler, headers);
    expect(first.status).toBe(200);
    expect(first.data).toEqual(retry.data);
    expect(first.data.cloudinaryPublicId).toBe(folder + '/' + createHash('sha256').update(jpeg).digest('hex'));
    expect(Object.keys(first.data).sort()).toEqual(['cloudinaryPublicId', 'secureUrl']);
  });

  it('rejects delivery metadata from a different origin', async () => {
    const handler = cloudinaryHandler(env, { local: true, fetchUpload: async (_url, { body }) =>
      Response.json({ public_id: body.get('public_id'), secure_url: 'https://unrelated.invalid/test.jpg' }) });
    expect((await request(handler)).status).toBe(502);
  });
});

it('reports signed upload permission failures without forwarding the provider response', async () => {
  const handler = cloudinaryHandler(env, { local: true, fetchUpload: async () =>
    new Response(JSON.stringify({ error: { message: 'private provider details' } }), { status: 403 }) });
  const result = await request(handler);
  expect(result).toMatchObject({ status: 502, data: { error: 'provider_permission' } });
});
