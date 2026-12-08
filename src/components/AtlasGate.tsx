import { useState } from 'react';
import App from '../App';
import { usePreferences } from '../locales/Preferences';
import { atlasConnection, atlasMessage } from '../repositories/atlasRepository';
import type { AtlasConnection } from '../repositories/atlasRepository';
import type { Database } from '../types/database';

const modeKey = 'pos-atlas-workspace';
const hasDevicePreferences = Boolean(localStorage.getItem('mobile-store-pos-preferences-v1'));
const query = new URLSearchParams(location.search).get('mode');
if (query === 'atlas') sessionStorage.setItem(modeKey, 'atlas');
if (query === 'demo') sessionStorage.removeItem(modeKey);

export default function AtlasGate() {
  const { t, label, update } = usePreferences();
  const [token, setToken] = useState('');
  const [session, setSession] = useState<{ connection: AtlasConnection; database: Database }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (sessionStorage.getItem(modeKey) !== 'atlas') return <App/>;
  if (session) return <App atlas={session.connection} initialDatabase={session.database}/>;
  return <main className="page-content settings-page">
    <section className="panel settings-panel">
      <h1>{label('Atlas development workspace')}</h1>
      {import.meta.env.DEV ? <form className="settings-grid" onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
          const connection = atlasConnection(token.trim());
          const database = await connection.read();
          if (!hasDevicePreferences) {
            update({ language: database.settings.defaultLanguage ?? 'en', displaySize: database.settings.defaultDisplaySize ?? 'large' });
          }
          setSession({ connection, database });
          setToken('');
        } catch (failure) { setError(atlasMessage(failure)); }
        finally { setBusy(false); }
      }}>
        <label>{label('Atlas development token')}<input type="password" autoComplete="off" required
          value={token} onChange={(event) => setToken(event.target.value)}/></label>
        <button className="primary-button" disabled={busy}>{label('Open Atlas workspace')}</button>
      </form> : <p>{t('Hosted Atlas access is disabled.')}</p>}
      {error && <p role="alert" className="form-error">{t(error)}</p>}
      <a className="secondary-button" href="/?mode=demo">{label('Open browser demo')}</a>
    </section>
  </main>;
}
