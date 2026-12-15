import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import seed from '../data/db.json';
import type { Database, MediaRecord } from '../types/database';
import { exportDatabase, prepareImportedDatabase } from './databaseRepository';
import { packMedia, restoreMedia } from './mediaRepository';

const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4UCECAAPYAX17rTskAAAAAElFTkSuQmCC';
const pngData = 'data:image/png;base64,' + png;
const image = () => new Blob([Uint8Array.from(atob(png), (char) => char.charCodeAt(0))], { type: 'image/png' });
const publicId = 'gunam-mobile/branding/logos/' + 'a'.repeat(64);
const secureUrl = 'https://res.cloudinary.com/qa-pos/image/upload/v123/' + publicId + '.png';
const cloudName = 'qa-pos';
const fetchImage = vi.fn<typeof fetch>();
const cache = new Map<string, Blob>();
const pngResponse = () => new Response(image(), { headers: { 'Content-Type': 'image/png' } });

function fixture(overrides: Partial<MediaRecord> = {}): Database {
  const database = structuredClone(seed) as Database;
  database.settings.branding.logoId = 'logo';
  database.media = [{
    id: 'logo', storageKey: 'logo', storageProvider: 'hybrid', syncStatus: 'synced', fileName: 'logo.png',
    mimeType: 'image/png', purpose: 'shop-logo', size: image().size, createdAt: '2026-12-15', updatedAt: '2026-12-15',
    cloudinaryPublicId: publicId, secureUrl, ...overrides,
  }];
  return database;
}

function stubBrowserStorage() {
  vi.stubGlobal('indexedDB', {
    open() {
      const request = { onsuccess: () => {}, result: {
        close() {},
        transaction() {
          const pending = new Map(cache);
          let aborted = false;
          const transaction = {
            oncomplete: () => {},
            onabort: () => {},
            abort() { aborted = true; queueMicrotask(() => transaction.onabort()); },
            objectStore: () => ({
              get: (key: string) => ({ result: pending.get(key) }),
              add(blob: Blob, key: string) {
                if (pending.has(key)) throw new Error('Duplicate key');
                pending.set(key, blob);
              },
              delete: (key: string) => { pending.delete(key); },
            }),
          };
          queueMicrotask(() => {
            if (aborted) return;
            cache.clear();
            for (const [key, value] of pending) cache.set(key, value);
            transaction.oncomplete();
          });
          return transaction;
        },
      } };
      queueMicrotask(() => request.onsuccess());
      return request;
    },
  });
}

beforeEach(() => {
  fetchImage.mockReset();
  cache.clear();
  stubBrowserStorage();
  vi.stubGlobal('navigator', { onLine: true });
  vi.stubGlobal('fetch', fetchImage);
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 1, height: 1, close() {} })));
  vi.stubGlobal('FileReader', class {
    result = '';
    onload = () => {};
    async readAsDataURL(blob: Blob) {
      const binary = Array.from(new Uint8Array(await blob.arrayBuffer()), (byte) => String.fromCharCode(byte)).join('');
      this.result = 'data:' + blob.type + ';base64,' + btoa(binary);
      this.onload();
    }
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('portable backup', () => {
  it('packs local bytes while offline without a provider request', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    cache.set('logo', image());
    const database = fixture();
    const backup = await packMedia(database, cloudName);
    expect(backup.mediaBackup).toEqual({ logo: pngData });
    expect(backup.media).toEqual(database.media);
    expect(fetchImage).not.toHaveBeenCalled();
  });

  it('recovers missing synced bytes without modifying the original reference or cache', async () => {
    fetchImage.mockResolvedValueOnce(pngResponse());
    const database = fixture();
    const backup = await packMedia(database, cloudName);
    expect(backup.mediaBackup).toEqual({ logo: pngData });
    expect(backup.media).toEqual(database.media);
    expect(cache.size).toBe(0);
    expect(fetchImage).toHaveBeenCalledWith(secureUrl, {
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', signal: expect.any(AbortSignal),
    });
  });

  it('uses the authorized cloud image if IndexedDB cannot be opened', async () => {
    vi.stubGlobal('indexedDB', { open() { throw new Error('storage denied'); } });
    fetchImage.mockResolvedValueOnce(pngResponse());
    await expect(packMedia(fixture(), cloudName)).resolves.toMatchObject({ mediaBackup: { logo: pngData } });
  });

  it('refuses recovery from a local or imported snapshot without an Owner cloud scope', async () => {
    await expect(packMedia(fixture())).rejects.toMatchObject({ code: 'unavailable' });
    expect(fetchImage).not.toHaveBeenCalled();
  });

  it('reports offline recovery clearly without issuing a request', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    await expect(packMedia(fixture(), cloudName)).rejects.toMatchObject({ code: 'offline' });
    expect(fetchImage).not.toHaveBeenCalled();
  });

  it.each([
    'https://example.test/',
    secureUrl.replace('/qa-pos/', '/other-cloud/'),
    secureUrl.replace('/v123/', '/w_1/v123/'),
    secureUrl + '?token=fixture',
    secureUrl.replace('https://', 'https://demo:secret@'),
    secureUrl.replace(/a{64}/, 'b'.repeat(64)),
  ])('rejects an unsafe or unscoped delivery URL (%s)', async (url) => {
    await expect(packMedia(fixture({ secureUrl: url }), cloudName)).rejects.toMatchObject({ code: 'invalid' });
    expect(fetchImage).not.toHaveBeenCalled();
  });

  it.each([401, 403, 404, 302])('fails the whole download when the provider returns %s', async (status) => {
    fetchImage.mockResolvedValueOnce(new Response(null, { status }));
    const download = vi.spyOn(URL, 'createObjectURL');
    await expect(exportDatabase(fixture(), cloudName)).rejects.toMatchObject({ code: 'unavailable' });
    expect(download).not.toHaveBeenCalled();
  });

  it('handles network and redirect failures without preparing a file', async () => {
    fetchImage.mockRejectedValueOnce(new TypeError('request blocked'));
    await expect(packMedia(fixture(), cloudName)).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('fails when the media record is missing even if bytes exist', async () => {
    const database = fixture();
    database.media = [];
    cache.set('logo', image());
    await expect(packMedia(database, cloudName)).rejects.toMatchObject({ code: 'unavailable' });
    expect(fetchImage).not.toHaveBeenCalled();
  });

  it('rejects misleading types, invalid bytes and oversized streamed images', async () => {
    const oversize = new ReadableStream({
      start(controller) { controller.enqueue(new Uint8Array(4 * 1024 * 1024 + 1)); controller.close(); },
    });
    for (const response of [
      new Response(image(), { headers: { 'Content-Type': 'image/svg+xml' } }),
      new Response('not an image', { headers: { 'Content-Type': 'image/png' } }),
      new Response(oversize, { headers: { 'Content-Type': 'image/png' } }),
      new Response(image(), { headers: { 'Content-Type': 'image/png', 'Content-Length': '5000000' } }),
    ]) {
      fetchImage.mockResolvedValueOnce(response);
      await expect(packMedia(fixture(), cloudName)).rejects.toMatchObject({ code: 'invalid' });
    }
    cache.set('logo', new Blob(['invalid'], { type: 'image/png' }));
    await expect(packMedia(fixture(), cloudName)).rejects.toMatchObject({ code: 'invalid' });
  });

  it('exports one copy for duplicate references and excludes credential fields', async () => {
    const database = Object.assign(fixture(), { firebaseToken: 'private-root-fixture' });
    Object.assign(database.users[0], { password: 'private-user-fixture' });
    Object.assign(database.media[0], { apiSecret: 'private-media-fixture' });
    Object.assign(database.settings, { private_key: 'private-nested-fixture' });
    database.settings.invoice.logoId = 'logo';
    database.sales[0].invoiceBrand = { ...database.settings.legacyInvoice!, logoId: 'logo' };
    const createURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:fixture');
    const click = vi.fn();
    vi.stubGlobal('document', { createElement: () => ({ click }) });
    fetchImage.mockResolvedValueOnce(pngResponse());
    await exportDatabase(database, cloudName);
    const file = createURL.mock.calls[0][0] as Blob;
    const json = await file.text();
    const parsed = JSON.parse(json);
    expect(click).toHaveBeenCalledOnce();
    expect(fetchImage).toHaveBeenCalledOnce();
    expect(parsed.mediaBackup).toEqual({ logo: pngData });
    expect(parsed.sales).toEqual(database.sales);
    expect(json).not.toContain('private-');
    expect(json).not.toContain('backupMediaCloud');
    expect(prepareImportedDatabase(parsed)?.media[0].secureUrl).toBe(secureUrl);
  });
});

describe('portable restore', () => {
  it('remaps shared image IDs while preserving bytes, cloud metadata and historical records', async () => {
    const database = fixture();
    database.settings.invoice.logoId = 'logo';
    database.sales[0].invoiceBrand = { ...database.settings.legacyInvoice!, logoId: 'logo' };
    const save = vi.fn();
    const restored = await restoreMedia(database, { logo: pngData }, save);
    const newId = restored.settings.branding.logoId!;
    expect(newId).not.toBe('logo');
    expect(restored.settings.invoice.logoId).toBe(newId);
    expect(restored.sales).toEqual([
      { ...database.sales[0], invoiceBrand: { ...database.sales[0].invoiceBrand, logoId: newId } },
      ...database.sales.slice(1),
    ]);
    expect(restored.payments).toEqual(database.payments);
    expect(restored.media[0]).toMatchObject({ secureUrl, cloudinaryPublicId: publicId, storageKey: newId });
    expect(await cache.get(newId)?.arrayBuffer()).toEqual(await image().arrayBuffer());
    expect(save).toHaveBeenCalledExactlyOnceWith(restored);
    expect(fetchImage).not.toHaveBeenCalled();
  });

  it('leaves existing blobs and database untouched when a later embedded image is invalid', async () => {
    const database = fixture();
    database.settings.invoice.logoId = 'missing';
    const existing = image();
    cache.set('existing', existing);
    const save = vi.fn();
    await expect(restoreMedia(database, { logo: pngData, missing: secureUrl }, save)).rejects.toThrow('invalid backup image');
    expect(cache).toEqual(new Map([['existing', existing]]));
    expect(save).not.toHaveBeenCalled();
    expect(fetchImage).not.toHaveBeenCalled();
  });

  it('rolls back newly stored blobs when the database commit fails', async () => {
    const existing = image();
    cache.set('logo', existing);
    const save = vi.fn().mockRejectedValue(new Error('stale revision'));
    await expect(restoreMedia(fixture(), { logo: pngData }, save)).rejects.toThrow('stale revision');
    expect(save).toHaveBeenCalledOnce();
    expect(cache).toEqual(new Map([['logo', existing]]));
  });
});
