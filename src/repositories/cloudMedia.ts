import type { MediaRecord } from '../types/database';

let token = '';

export const cloudSession = {
  get token() { return token; },
  clear() { token = ''; },
  async authorize(candidate: string) {
    token = '';
    const response = await fetch('/api/cloudinary', {
      method: 'POST', headers: { Authorization: `Bearer ${candidate}`, 'X-Media-Action': 'authorize' },
      signal: AbortSignal.timeout(10_000),
    });
    const result = await response.json();
    if (!response.ok || !result.authorized) throw new Error(result.error === 'provider_auth'
      ? 'Cloudinary rejected the configured credentials.' : 'Could not authorize cloud sync.');
    token = candidate;
  },
};

export function cloudImageUrl(record?: MediaRecord) {
  if (record?.storageProvider !== 'hybrid' || !record.secureUrl || !record.cloudinaryPublicId) return undefined;
  try {
    const url = new URL(record.secureUrl);
    return url.origin === 'https://res.cloudinary.com' && url.pathname.includes('/image/upload/') &&
      /^kunam-mobiles\/(branding\/(logos|backgrounds)|products|invoices)\/[a-f0-9]{64}$/.test(record.cloudinaryPublicId) &&
      /^\.(jpe?g|png|webp)$/.test(url.pathname.split(`/${record.cloudinaryPublicId}`).at(1) ?? '')
      ? url.href : undefined;
  } catch { return undefined; }
}

export function uploadCloudImage(record: MediaRecord, blob: Blob, onProgress: (value: number) => void): Promise<MediaRecord> {
  return new Promise((resolve, reject) => {
    if (!token || !navigator.onLine) return reject(new Error('Cloud unavailable.'));
    const request = new XMLHttpRequest();
    request.open('POST', '/api/cloudinary');
    request.timeout = 35_000;
    request.setRequestHeader('Authorization', `Bearer ${token}`);
    request.setRequestHeader('X-Media-Action', 'upload');
    request.setRequestHeader('X-Media-Purpose', record.purpose);
    request.setRequestHeader('Content-Type', blob.type);
    request.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(event.loaded / event.total); };
    request.onload = () => {
      try {
        const result = JSON.parse(request.responseText);
        if (request.status !== 200) throw new Error(result.error === 'provider_permission'
          ? 'Cloudinary denied signed uploads for this configuration.' : 'Cloud upload rejected.');
        const { cloudinaryPublicId, secureUrl } = result;
        const uploaded: MediaRecord = { ...record, storageProvider: 'hybrid', syncStatus: 'synced',
          cloudinaryPublicId, secureUrl, updatedAt: new Date().toISOString() };
        if (!cloudImageUrl(uploaded)) throw new Error('Invalid delivery URL.');
        resolve(uploaded);
      } catch (error) { reject(error); }
    };
    request.onerror = request.ontimeout = request.onabort = () => reject(new Error('Cloud upload interrupted.'));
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
