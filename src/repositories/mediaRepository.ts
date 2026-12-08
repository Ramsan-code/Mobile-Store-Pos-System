import { cloudSession } from './cloudMedia';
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

async function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openMedia();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('images', mode);
      const request = run(tx.objectStore('images'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

const supported = ['image/jpeg', 'image/png', 'image/webp'];
async function validate(blob: Blob) {
  if (!supported.includes(blob.type) || blob.size === 0 || blob.size > 10 * 1024 * 1024) throw new Error('invalid');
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
    if (ratio < 1 || file.size > 4 * 1024 * 1024) {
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
  list: () => transaction('readonly', (store) => store.getAllKeys() as IDBRequest<string[]>),
};

export function referencedMedia(db: Database) {
  const { branding, invoice } = db.settings;
  return new Set([
    branding.logoId, branding.activeBackground, ...branding.backgrounds, invoice.logoId,
    ...db.products.map((product) => product.imageId), ...db.sales.map((sale) => sale.invoiceBrand?.logoId),
  ].filter((id): id is string => !!id));
}

export async function packMedia(db: Database) {
  const media = await Promise.all([...referencedMedia(db)].map(async (id) => {
    const blob = await mediaRepository.get(id);
    if (!blob) throw new Error('Missing image.');
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    return [id, data];
  }));
  return { ...db, media: db.media.filter((record) => media.some(([id]) => id === record.id)), mediaBackup: Object.fromEntries(media) };
}

export async function restoreMedia(db: Database, packed: unknown): Promise<Database> {
  const entries = packed && typeof packed === 'object' ? packed as Record<string, unknown> : {};
  const mapped = new Map<string, MediaRecord>();
  try {
    for (const id of referencedMedia(db)) {
      const data = entries[id];
      if (typeof data !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(data) || data.length > 14_000_000) throw new Error('Missing or invalid backup image.');
      const record = db.media.find((item) => item.id === id);
      if (!record) throw new Error('Missing media metadata.');
      const blob = await (await fetch(data)).blob();
      const local = await upload(new File([blob], record.fileName, { type: blob.type }), record.purpose);
      mapped.set(id, { ...record, ...local, storageProvider: record.storageProvider, syncStatus: record.syncStatus ?? 'local-only' });
    }
  } catch (error) {
    await Promise.allSettled([...mapped.values()].map((record) => mediaRepository.remove(record.id)));
    throw error;
  }
  const remap = (id: string | null | undefined) => id ? mapped.get(id)!.id : null;
  const { settings } = db;
  return {
    ...db, media: [...mapped.values()],
    settings: { ...settings,
      branding: { ...settings.branding, logoId: remap(settings.branding.logoId), activeBackground: remap(settings.branding.activeBackground), backgrounds: settings.branding.backgrounds.map((id) => remap(id)!) },
      invoice: { ...settings.invoice, logoId: remap(settings.invoice.logoId) },
    },
    products: db.products.map((product) => ({ ...product, imageId: remap(product.imageId) ?? undefined })),
    sales: db.sales.map((sale) => sale.invoiceBrand?.logoId
      ? { ...sale, invoiceBrand: { ...sale.invoiceBrand, logoId: remap(sale.invoiceBrand.logoId) } } : sale),
  };
}
