import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../locales/Preferences';
import { mediaRepository } from '../repositories/mediaRepository';
import type { MediaRecord } from '../types/database';

export default function ImageUpload({ title, purpose, replacing, onUpload, onBusy }: {
  title: string; purpose: MediaRecord['purpose']; replacing?: string | null;
  onUpload: (record: MediaRecord) => void; onBusy: (busy: boolean) => void;
}) {
  const { label, t } = usePreferences();
  const [error, setError] = useState('');
  const [staged, setStaged] = useState<string>();
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  return <label className="image-upload">{label(title)}
    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async (event) => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = '';
      if (!file) return;
      setBusy(true);
      onBusy(true);
      setError('');
      try {
        const image = await (replacing ? mediaRepository.replace(replacing, file, purpose) : mediaRepository.upload(file, purpose));
        if (mounted.current) {
          onUpload(image);
          setStaged(image.id);
        }
        else await mediaRepository.remove(image.id);
      } catch (error) {
        if (mounted.current) setError(t(error instanceof Error && error.message === 'invalid'
          ? 'Choose a valid JPG, PNG or WebP image up to 10 MB.' : 'Could not store the image in this browser.'));
      } finally {
        if (mounted.current) setBusy(false);
        onBusy(false);
      }
    }} />
    {!import.meta.env.DEV && <span>{t('Cloud uploads are disabled on this deployment.')}</span>}
    {busy && <span role="status">{t('Preparing image preview…')}</span>}
    {!busy && staged && (replacing === undefined || replacing === staged) && <span role="status">{t('Preview ready. Save your changes to keep the image.')}</span>}
    {error && <span className="form-error" role="alert">{error}</span>}
  </label>;
}
