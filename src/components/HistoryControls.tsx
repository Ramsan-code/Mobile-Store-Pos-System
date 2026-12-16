import { usePreferences } from '../locales/Preferences';

export function HistoryStatus({ loading, error, retry }: { loading: boolean; error?: string; retry: () => void }) {
  const { t } = usePreferences();
  if (loading) return <p className="table-empty" role="status">{t('Loading history…')}</p>;
  if (error) return <div className="table-empty"><p role="alert">{t(error)}</p><button type="button" className="secondary-button" onClick={retry}>{t('Retry')}</button></div>;
  return null;
}

export function HistoryControls({ pageNumber, previous, next }: { pageNumber: number; previous?: () => void; next?: () => void }) {
  const { t } = usePreferences();
  return <nav className="history-pagination" aria-label={t('History pages')}>
    <button type="button" className="secondary-button" disabled={!previous} onClick={previous}>{t('Previous page')}</button>
    <span role="status">{t('Page {number}', { number: pageNumber })}</span>
    <button type="button" className="secondary-button" disabled={!next} onClick={next}>{t('Next page')}</button>
  </nav>;
}
