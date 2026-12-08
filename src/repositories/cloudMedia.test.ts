import { expect, it, vi } from 'vitest';
import { forgetCloudUpload, hasUnlinkedCloudUploads, pendingCloudUpload, rememberCloudUpload } from './cloudMedia';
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
