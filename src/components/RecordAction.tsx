import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePreferences } from '../locales/Preferences';
import { AtlasRequestError, atlasMessage } from '../repositories/atlasRepository';
import { DatabaseConflictError } from '../repositories/databaseRepository';
import ModalBackdrop from './ModalBackdrop';

export default function RecordAction({ action, recordType, name, details, blocked, disabled, onConfirm }: {
  action: string;
  recordType: string;
  name: string;
  details: string;
  blocked?: string;
  disabled?: boolean;
  onConfirm: () => Promise<void>;
}) {
  const { t } = usePreferences();
  const title = useId();
  const description = useId();
  const lock = useRef(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const destructive = !['Restore', 'Activate account'].includes(action);
  const close = () => { if (!lock.current) setOpen(false); };
  const confirm = async () => {
    if (blocked || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      setOpen(false);
    } catch (failure) {
      if (failure instanceof AtlasRequestError) setError(t(atlasMessage(failure)));
      else if (failure instanceof DatabaseConflictError) setError(t('The saved database changed in another tab. Reload before saving.'));
      else setError(t('Could not save changes in this browser.'));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const label = t('{action} {name}', { action: t(action), name });
  return <>
    <button type="button" className={destructive ? 'secondary-button record-danger' : 'secondary-button'}
      aria-label={label} aria-haspopup="dialog" disabled={disabled}
      onClick={(event) => { event.currentTarget.focus(); setError(''); setOpen(true); }}>{t(action)}</button>
    {open && createPortal(<ModalBackdrop onClose={close}>
      <section role="dialog" aria-modal="true" aria-labelledby={title} aria-describedby={description} className="repair-modal record-action-dialog">
        <header className="modal-header"><h2 id={title}>{t(action)} · {t(recordType)}</h2></header>
        <div className="record-action-copy" id={description}>
          <strong>{name}</strong>
          <p>{t(blocked ?? details)}</p>
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>
        <footer className="modal-footer">
          <button type="button" className="secondary-button" disabled={busy} onClick={close}>{t(blocked ? 'Close' : 'Cancel')}</button>
          {!blocked && <button type="button" className={destructive ? 'primary-button record-danger-confirm' : 'primary-button'}
            disabled={busy} onClick={() => void confirm()}>{t(busy ? 'Please wait…' : 'Confirm {action}', { action: t(action) })}</button>}
        </footer>
      </section>
    </ModalBackdrop>, document.body)}
  </>;
}
