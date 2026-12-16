import { cloudinaryDeliveryUrl } from '../../shared/cloudinary-folders.mjs';
import type { MediaRecord } from '../types/database';

export const cloudUploadMessages = {
  offline: 'Internet unavailable. Your image is still on this device.',
  unauthorized: 'Cloud authentication required. Reconnect cloud sync.',
  disabled: 'Cloud uploads are disabled on this deployment.',
  permission: 'Cloudinary denied signed uploads for this configuration.',
  providerAuth: 'Cloudinary rejected the configured credentials.',
  failed: 'Cloud upload failed.',
} as const;

function cloudError(status: number, code: unknown) {
  if (status === 401) return new Error(cloudUploadMessages.unauthorized);
  if (code === 'disabled') return new Error(cloudUploadMessages.disabled);
  if (status === 403 || code === 'provider_permission') return new Error(cloudUploadMessages.permission);
  if (code === 'provider_auth') return new Error(cloudUploadMessages.providerAuth);
  return new Error(cloudUploadMessages.failed);
}

let token = '';

export const cloudSession = {
  get token() { return token; },
  clear() { token = ''; },
  async authorize(candidate: string) {
    token = '';
    if (!navigator.onLine) throw new Error(cloudUploadMessages.offline);
    const response = await fetch('/api/cloudinary', {
      method: 'POST', headers: { Authorization: `Bearer ${candidate}`, 'X-Media-Action': 'authorize' },
      signal: AbortSignal.timeout(10_000),
    });
    const result = await response.json();
    if (!response.ok || !result.authorized) throw cloudError(response.status, result.error);
    token = candidate;
  },
};

export function cloudImageUrl(record?: MediaRecord) {
  return record?.storageProvider === 'hybrid'
    ? cloudinaryDeliveryUrl(record.cloudinaryPublicId, record.secureUrl) : undefined;
}

export type ProductImageSize = 'thumbnail' | 'preview';

export function productImageUrl(record: MediaRecord | undefined, size: ProductImageSize) {
  const original = cloudImageUrl(record);
  if (!original || record?.purpose !== 'product') return undefined;
  const url = new URL(original);
  const prefix = url.pathname.match(/^\/[\w-]+\/image\/upload\//)?.[0];
  if (!prefix || url.search || url.hash) return original;
  const asset = url.pathname.slice(prefix.length);
  const unversioned = asset.replace(/^v[0-9]+\//, '');
  // Keep saved signed or transformed links intact. Only insert a transform for original delivery paths.
  if (unversioned.replace(/\.(?:jpe?g|png|webp)$/, '') !== record.cloudinaryPublicId) return original;
  const limit = size === 'thumbnail' ? 160 : 1600;
  url.pathname = `${prefix}c_limit,w_${limit},h_${limit}/q_auto/f_auto/${asset}`;
  return url.href;
}

export function uploadCloudImage(record: MediaRecord, blob: Blob, onProgress: (value: number) => void, authorization = token): Promise<MediaRecord> {
  return new Promise((resolve, reject) => {
    if (!navigator.onLine) return reject(new Error(cloudUploadMessages.offline));
    if (!authorization) return reject(new Error(cloudUploadMessages.unauthorized));
    const request = new XMLHttpRequest();
    request.open('POST', '/api/cloudinary');
    request.timeout = 35_000;
    request.setRequestHeader('Authorization', `Bearer ${authorization}`);
    request.setRequestHeader('X-Media-Action', 'upload');
    request.setRequestHeader('X-Media-Purpose', record.purpose);
    request.setRequestHeader('Content-Type', blob.type);
    request.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(event.loaded / event.total); };
    request.onload = () => {
      try {
        const result = JSON.parse(request.responseText);
        if (request.status !== 200) throw cloudError(request.status, result.error);
        const { cloudinaryPublicId, secureUrl } = result;
        const uploaded: MediaRecord = { ...record, storageProvider: 'hybrid', syncStatus: 'synced',
          cloudinaryPublicId, secureUrl, updatedAt: new Date().toISOString() };
        if (!cloudImageUrl(uploaded)) throw new Error('Invalid delivery URL.');
        resolve(uploaded);
      } catch (error) { reject(error); }
    };
    request.onerror = request.ontimeout = request.onabort = () => reject(new Error(navigator.onLine ? cloudUploadMessages.failed : cloudUploadMessages.offline));
    request.send(blob);
  });
}

const receiptPrefix = 'pos-cloud-upload-receipt:';

export function rememberCloudUpload(record: MediaRecord) {
  try { localStorage.setItem(receiptPrefix + record.id, JSON.stringify(record)); } catch { /* Sync can still commit using the in-memory receipt. */ }
}

export function pendingCloudUpload(record: MediaRecord): MediaRecord | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(receiptPrefix + record.id) ?? 'null') as MediaRecord | null;
    if (saved?.id === record.id && saved.storageKey === record.storageKey && saved.purpose === record.purpose && cloudImageUrl(saved)) return saved;
  } catch { /* Invalid local receipts cannot be replayed. */ }
}

export function forgetCloudUpload(id: string) {
  try { localStorage.removeItem(receiptPrefix + id); } catch { /* An already-committed receipt is harmless. */ }
}

export function hasUnlinkedCloudUploads(referenced: Set<string>) {
  try {
    return Object.keys(localStorage).some((key) => key.startsWith(receiptPrefix) && !referenced.has(key.slice(receiptPrefix.length)));
  } catch { return false; }
}
