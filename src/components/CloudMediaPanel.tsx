import { useEffect, useRef, useState } from 'react';
import { CloudUpload } from 'lucide-react';
import { usePreferences } from '../locales/Preferences';
import { cloudSession, cloudUploadMessages, forgetCloudUpload, hasUnlinkedCloudUploads, pendingCloudUpload, rememberCloudUpload, uploadCloudImage } from '../repositories/cloudMedia';
import { mediaRepository, referencedMedia } from '../repositories/mediaRepository';
import type { Database, MediaRecord } from '../types/database';

export default function CloudMediaPanel({ db, onSave, atlas, paused, getToken, productOnly }: { db: Database; onSave: (db: Database) => Promise<void>; atlas: boolean; paused: boolean; getToken?: () => Promise<string>; productOnly?: boolean }) {
  const { t, label } = usePreferences();
  const [token, setToken] = useState('');
  const [enabled, setEnabled] = useState(!!getToken || !!cloudSession.token);
  const [online, setOnline] = useState(navigator.onLine);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string>();
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const latest = useRef({ db, onSave });
  const inFlight = useRef(false);
  useEffect(() => { latest.current = { db, onSave }; }, [db, onSave]);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  const ids = referencedMedia(db);
  const media = db.media.filter((record) => ids.has(record.id) && (!productOnly || record.purpose === 'product'));
  async function saveRecord(record: MediaRecord) {
    const { db: current, onSave: save } = latest.current;
    if (!referencedMedia(current).has(record.id)) return false;
    await save({ ...current, media: current.media.map((item) => item.id === record.id ? record : item) });
    return true;
  }

  useEffect(() => {
    const next = media.find((record) => record.syncStatus === 'pending');
    if (!enabled || (!getToken && !cloudSession.token) || !online || paused || uploading || !next || inFlight.current) return;
    inFlight.current = true;
    setUploading(next.id);
    setProgress(0);
    setMessage('');
    void (async () => {
      let uploaded = pendingCloudUpload(next);
      try {
        if (!uploaded) {
          const blob = await mediaRepository.get(next.storageKey);
          if (!blob || !referencedMedia(latest.current.db).has(next.id)) throw new Error('Missing local image.');
          uploaded = await uploadCloudImage(next, blob, setProgress, await getToken?.());
          rememberCloudUpload(uploaded);
        }
        if (await saveRecord(uploaded)) forgetCloudUpload(next.id);
        else setMessage('An uploaded image is waiting for its record to be linked.');
      } catch (error) {
        if (uploaded) {
          if (!getToken) cloudSession.clear();
          setEnabled(false);
          setMessage(atlas ? 'Image uploaded to Cloudinary, but the database save failed. Reload records and reconnect to retry.'
            : 'Image uploaded, but its record was not saved. Reload records and reconnect to retry.');
        } else {
          try {
            const detail = error instanceof Error ? error.message : '';
            if (detail === cloudUploadMessages.unauthorized) {
              if (!getToken) cloudSession.clear();
              setEnabled(false);
            } else if (navigator.onLine) {
              await saveRecord({ ...next, syncStatus: 'failed' });
            }
            setMessage(Object.values<string>(cloudUploadMessages).includes(detail) ? detail : cloudUploadMessages.failed);
          } catch {
            setEnabled(false);
            setMessage('Could not save cloud sync status. Reload before retrying.');
          }
        }
      } finally {
        inFlight.current = false;
        setUploading(undefined);
      }
    })();
  }, [enabled, online, uploading, db, paused]); // Only persisted records may be synchronized.

  return <section className="panel settings-panel" aria-labelledby="cloud-media-title">
    <h2 id="cloud-media-title">{label('Cloud image sync')}</h2>
    <p>{t('Use approved shop and product images only. Synced images can be viewed by anyone with their link.')}</p>
    {!getToken && !import.meta.env.DEV && <p>{t('Cloud uploads are disabled on this deployment.')}</p>}
    {(getToken || import.meta.env.DEV) && (enabled
      ? <button className="secondary-button" type="button" disabled={!!uploading} onClick={() => {
        if (!getToken) cloudSession.clear(); setEnabled(false);
      }}>{label('Disconnect cloud sync')}</button>
      : getToken ? <button type="button" className="secondary-button" onClick={() => setEnabled(true)}>{label('Connect cloud sync')}</button>
      : <form className="admin-links cloud-media-auth" onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setMessage('');
        try {
          await cloudSession.authorize(token.trim());
          setEnabled(true);
          setToken('');
        } catch (error) {
          const detail = error instanceof Error ? error.message : '';
          setMessage(Object.values<string>(cloudUploadMessages).includes(detail) ? detail : 'Could not authorize cloud sync.');
        }
        finally { setBusy(false); }
      }}>
        <label>{label('Development access token')}<input type="password" required autoComplete="off" value={token}
          onChange={(event) => setToken(event.target.value)}/></label>
        <button type="submit" className="primary-button" disabled={busy}><CloudUpload size={24}/>{label('Connect cloud sync')}</button>
      </form>)}
    {!online && <p role="status">{t('Offline. Images remain available on this device.')}</p>}
    {message && <p role="alert">{t(message)}</p>}
    {(getToken || import.meta.env.DEV) && hasUnlinkedCloudUploads(ids) && <p role="status">{t('An uploaded image is waiting for its record to be linked.')}</p>}
    {media.length > 0 && <ul className="cloud-media-list">{media.map((record) => {
      const status = record.id === uploading ? 'Uploading image…'
        : { 'local-only': 'Saved locally', pending: 'Pending upload', synced: atlas ? 'Uploaded to Cloudinary and saved to Atlas' : 'Uploaded to Cloudinary. Reference saved on this device.', failed: 'Upload failed' }[record.syncStatus ?? 'local-only'];
      return <li key={record.id}>
        <span>{record.fileName}</span>
        <span role="status">{t(status)}</span>
        {record.id === uploading && <progress aria-label={t('Upload progress')} value={progress} max={1}/>}
        {enabled && record.syncStatus !== 'synced' && record.syncStatus !== 'pending' && <button type="button" className="secondary-button" disabled={!!uploading}
          onClick={async () => {
            try { await saveRecord({ ...record, syncStatus: 'pending' }); }
            catch { setMessage('Could not save cloud sync status. Reload before retrying.'); }
          }}>{label(record.syncStatus === 'failed' ? 'Retry upload' : 'Sync image')}</button>}
      </li>;
    })}</ul>}
  </section>;
}
