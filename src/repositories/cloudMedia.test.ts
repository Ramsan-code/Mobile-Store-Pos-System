import { expect, it, vi } from 'vitest';
import { cloudImageUrl, forgetCloudUpload, hasUnlinkedCloudUploads, pendingCloudUpload, productImageUrl, rememberCloudUpload } from './cloudMedia';
import type { MediaRecord } from '../types/database';

it('retains a provider receipt after a failed database write and clears it after confirmed retry', () => {
  const storage: Record<string, string> = {};
  Object.defineProperties(storage, {
    getItem: { value: (key: string) => storage[key] ?? null },
    setItem: { value: (key: string, value: string) => { storage[key] = value; } },
    removeItem: { value: (key: string) => { delete storage[key]; } },
  });
  vi.stubGlobal('localStorage',storage);
  const publicId = 'kunam-mobiles/products/' + 'a'.repeat(64);
  const record: MediaRecord = {
    id:'media-id', storageKey:'media-id', fileName:'fixture.png', mimeType:'image/png', purpose:'product',
    size:75, createdAt:'', updatedAt:'', storageProvider:'hybrid', syncStatus:'synced', cloudinaryPublicId:publicId,
    secureUrl:'https://res.cloudinary.com/test/image/upload/v1/' + publicId + '.png',
  };
  rememberCloudUpload(record);
  expect(pendingCloudUpload(record)).toEqual(record);
  expect(hasUnlinkedCloudUploads(new Set())).toBe(true);
  expect(pendingCloudUpload({...record, storageKey:'replacement'})).toBeUndefined();
  forgetCloudUpload(record.id);
  expect(pendingCloudUpload(record)).toBeUndefined();
  vi.unstubAllGlobals();
});

it.each(['kunam-mobiles/invoices', 'gunam-mobile/invoices'])('preserves Cloudinary delivery for %s', (folder) => {
  const publicId = folder + '/' + 'a'.repeat(64);
  const url = 'https://res.cloudinary.com/test/image/upload/v1/' + publicId + '.png';
  const hybrid = { storageProvider:'hybrid', cloudinaryPublicId:publicId, secureUrl:url } as MediaRecord;
  expect(cloudImageUrl(hybrid)).toBe(url);
  expect(cloudImageUrl({...hybrid,secureUrl:url.replace('/image/upload/','/raw/upload/')})).toBeUndefined();
});

it.each(['gunam-mobile/products', 'kunam-mobiles/products'])('sizes canonical product images in %s without changing the stored link', (folder) => {
  const publicId = folder + '/' + 'a'.repeat(64);
  const original = 'https://res.cloudinary.com/test/image/upload/v123/' + publicId + '.png';
  const product = { purpose:'product', storageProvider:'hybrid', cloudinaryPublicId:publicId, secureUrl:original } as MediaRecord;
  expect(productImageUrl(product, 'thumbnail')).toBe(original.replace('/v123/', '/c_limit,w_160,h_160/q_auto/f_auto/v123/'));
  expect(productImageUrl(product, 'preview')).toBe(original.replace('/v123/', '/c_limit,w_1600,h_1600/q_auto/f_auto/v123/'));
  expect(cloudImageUrl(product)).toBe(original);
  expect(productImageUrl({ ...product, secureUrl: original.replace('/v123/', '/v1234/c_scale,w_200/') }, 'thumbnail'))
    .toContain('/v1234/c_scale,w_200/');
  expect(productImageUrl({ ...product, secureUrl: original + '?token=fixture' }, 'preview')).toBe(original + '?token=fixture');
  expect(productImageUrl({ ...product, secureUrl: original.replace('res.cloudinary.com', 'images.example.invalid') }, 'thumbnail')).toBeUndefined();
  expect(productImageUrl({ ...product, purpose: 'invoice-logo' }, 'thumbnail')).toBeUndefined();
});
