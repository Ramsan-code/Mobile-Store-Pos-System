import { useEffect } from 'react';
import { useBlocker } from 'react-router-dom';
import { usePreferences } from '../locales/Preferences';

export function useDraftGuard(dirty: boolean) {
  const { t } = usePreferences();
  const warning = t('Discard unsaved changes?');
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm(warning)) blocker.proceed();
    else blocker.reset();
  }, [blocker, warning]);
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);
}
