import { cloudSession } from './cloudMedia';
import { cloudinaryDeliveryUrl } from '../../shared/cloudinary-folders.mjs';
import type { Database, MediaRecord } from '../types/database';

export interface MediaRepository {
  validate(blob: Blob): Promise<ImageBitmap>;
  get(id: string): Promise<Blob | undefined>;
  upload(file: File, purpose: MediaRecord['purpose']): Promise<MediaRecord>;
  replace(id: string, file: File, purpose: MediaRecord['purpose']): Promise<MediaRecord>;
  remove(id: string): Promise<void>;
  list(): Promise<string[]>;
}

function openMedia(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('mobile-store-pos-media', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Media storage is blocked.'));
  });
}

async function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T> | void) {
  const db = await openMedia();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction('images', mode);
      let request: IDBRequest<T> | void;
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error);
      try { request = run(tx.objectStore('images')); }
      catch (error) { tx.abort(); reject(error); }
    });
  } finally {
    db.close();
  }
}

const supported = ['image/jpeg', 'image/png', 'image/webp'];
const maxImageBytes = 10 * 1024 * 1024;
const maxCloudBytes = 4 * 1024 * 1024;
async function validate(blob: Blob) {
  if (!supported.includes(blob.type) || blob.size === 0 || blob.size > maxImageBytes) throw new Error('invalid');
  const signature = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  const ascii = String.fromCharCode(...signature);
  const matches = blob.type === 'image/jpeg' ? signature[0] === 255 && signature[1] === 216 && signature[2] === 255
    : blob.type === 'image/png' ? ascii.startsWith('\x89PNG\r\n\x1a\n')
    : ascii.startsWith('RIFF') && ascii.slice(8) === 'WEBP';
  if (!matches) throw new Error('invalid');
  const bitmap = await createImageBitmap(blob).catch(() => { throw new Error('invalid'); });
  if (bitmap.width * bitmap.height > 60_000_000) {
    bitmap.close();
    throw new Error('invalid');
  }
  return bitmap;
}

async function upload(file: File, purpose: MediaRecord['purpose']): Promise<MediaRecord> {
  const bitmap = await validate(file);
  let blob: Blob = file;
  try {
    const ratio = Math.min(1, (purpose === 'background' ? 1920 : 1000) / Math.max(bitmap.width, bitmap.height));
    if (ratio < 1 || file.size > maxCloudBytes) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Image resize unavailable.');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Image resize failed.')), 'image/webp', 0.88));
    }
  } finally {
    bitmap.close();
  }
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await transaction('readwrite', (store) => store.add(blob, id));
  return { id, storageKey: id, storageProvider: 'local' as const, fileName: file.name, mimeType: blob.type, size: blob.size, purpose, syncStatus: cloudSession.token ? 'pending' : 'local-only', createdAt: now, updatedAt: now };
}

export const mediaRepository: MediaRepository = {
  validate, upload,
  get: (id) => transaction<Blob | undefined>('readonly', (store) => store.get(id)),
  replace: (_id, file, purpose) => upload(file, purpose),
  remove: async (id) => { await transaction('readwrite', (store) => store.delete(id)); },
  list: async () => await transaction('readonly', (store) => store.getAllKeys() as IDBRequest<string[]>) ?? [],
};

export function referencedMedia(db: Database) {
  const { branding, invoice } = db.settings;
  return new Set([
    branding.logoId, branding.activeBackground, ...branding.backgrounds, invoice.logoId, db.settings.legacyInvoice?.logoId,
    ...db.products.map((product) => product.imageId), ...db.sales.map((sale) => sale.invoiceBrand?.logoId),
  ].filter((id): id is string => !!id));
}

export class BackupMediaError extends Error {
  constructor(public code: 'offline' | 'unavailable' | 'invalid') { super(code); }
}

function originalCloudUrl(record: MediaRecord, cloudName?: string) {
  const url = cloudinaryDeliveryUrl(record.cloudinaryPublicId, record.secureUrl);
  if (!url || url !== record.secureUrl) return;
  const { pathname } = new URL(url);
  const match = /^\/([\w-]+)\/image\/upload\/(?:v\d+\/)?(.+)\.(jpe?g|png|webp)$/.exec(pathname);
  if (!match || match[2] !== record.cloudinaryPublicId || (cloudName && match[1] !== cloudName) ||
      url !== 'https://res.cloudinary.com' + pathname) return;
  return { url, type: match[3] === 'jpg' ? 'image/jpeg' : 'image/' + match[3] };
}

async function recoverCloudImage(record: MediaRecord, cloudName?: string) {
  if (!cloudName || record.storageProvider !== 'hybrid' || (record.syncStatus && record.syncStatus !== 'synced')) {
    throw new BackupMediaError('unavailable');
  }
  const asset = originalCloudUrl(record, cloudName);
  if (!asset) throw new BackupMediaError('invalid');
  if (!navigator.onLine) throw new BackupMediaError('offline');
  try {
    const response = await fetch(asset.url, {
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15_000),
    });
    if (response.status !== 200 || !response.body) {
      await response.body?.cancel().catch(() => {});
      throw new BackupMediaError('unavailable');
    }
    const size = response.headers.get('content-length');
    if (response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== asset.type ||
        (size !== null && (!/^\d+$/.test(size) || Number(size) === 0 || Number(size) > maxCloudBytes))) {
      await response.body.cancel().catch(() => {});
      throw new BackupMediaError('invalid');
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let length = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > maxCloudBytes) {
          await reader.cancel().catch(() => {});
          throw new BackupMediaError('invalid');
        }
        chunks.push(new Uint8Array(value));
      }
    } finally { reader.releaseLock(); }
    return new Blob(chunks, { type: asset.type });
  } catch (error) {
    if (error instanceof BackupMediaError) throw error;
    throw new BackupMediaError(navigator.onLine ? 'unavailable' : 'offline');
  }
}

export async function packMedia(db: Database, cloudName?: string) {
  const records = new Map(db.media.map((record) => [record.id, record]));
  const media: MediaRecord[] = [];
  const bytes: [string, string][] = [];
  for (const id of referencedMedia(db)) {
    const record = records.get(id);
    if (!record) throw new BackupMediaError('unavailable');
    if (record.secureUrl !== undefined && !originalCloudUrl(record)) throw new BackupMediaError('invalid');
    const blob = await mediaRepository.get(id).catch(() => undefined) ?? await recoverCloudImage(record, cloudName);
    try { (await validate(blob)).close(); }
    catch { throw new BackupMediaError('invalid'); }
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    bytes.push([id, data]);
    const { storageProvider, syncStatus, cloudinaryPublicId, secureUrl, storageKey, fileName, purpose, createdAt, updatedAt } = record;
    media.push({ id, storageProvider, syncStatus, cloudinaryPublicId, secureUrl, storageKey, fileName,
      mimeType: blob.type, size: blob.size, purpose, createdAt, updatedAt });
  }
  return { ...db, media, mediaBackup: Object.fromEntries(bytes) };
}

export async function restoreMedia(db: Database, packed: unknown, save: (database: Database) => Promise<void>) {
  const entries = packed && typeof packed === 'object' ? packed as Record<string, unknown> : {};
  const mapped = new Map<string, { record: MediaRecord; blob: Blob }>();
  for (const id of referencedMedia(db)) {
    const data = entries[id];
    if (typeof data !== 'string' || data.length > 14_000_000) throw new Error('Missing or invalid backup image.');
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(data);
    if (!match) throw new Error('Missing or invalid backup image.');
    const record = db.media.find((item) => item.id === id);
    if (!record) throw new Error('Missing media metadata.');
    const blob = new Blob([Uint8Array.from(atob(match[2]), (char) => char.charCodeAt(0))], { type: match[1] });
    (await validate(blob)).close();
    const localId = crypto.randomUUID();
    mapped.set(id, { record: { ...record, id: localId, storageKey: localId, mimeType: blob.type, size: blob.size }, blob });
  }
  const remap = (id: string | null | undefined) => id ? mapped.get(id)!.record.id : null;
  const { settings } = db;
  const restored: Database = {
    ...db, media: [...mapped.values()].map(({ record }) => record),
    settings: { ...settings,
      branding: { ...settings.branding, logoId: remap(settings.branding.logoId), activeBackground: remap(settings.branding.activeBackground), backgrounds: settings.branding.backgrounds.map((id) => remap(id)!) },
      invoice: { ...settings.invoice, logoId: remap(settings.invoice.logoId) },
      ...(settings.legacyInvoice && { legacyInvoice: { ...settings.legacyInvoice, logoId: remap(settings.legacyInvoice.logoId) } }),
    },
    products: db.products.map((product) => ({ ...product, imageId: remap(product.imageId) ?? undefined })),
    sales: db.sales.map((sale) => sale.invoiceBrand?.logoId
      ? { ...sale, invoiceBrand: { ...sale.invoiceBrand, logoId: remap(sale.invoiceBrand.logoId) } } : sale),
  };
  if (mapped.size) await transaction('readwrite', (store) => {
    for (const { record, blob } of mapped.values()) store.add(blob, record.storageKey);
  });
  try { await save(restored); }
  catch (error) {
    if (mapped.size) await transaction('readwrite', (store) => {
      for (const { record } of mapped.values()) store.delete(record.storageKey);
    });
    throw error;
  }
  return restored;
}
