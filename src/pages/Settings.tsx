import { usePreferences } from '../locales/Preferences';
import type { DisplaySize, Language } from '../locales/Preferences';

import { audited } from '../repositories/shopSettings';
import PrinterPanel from './PrinterPanel';
import { useAccess, useEmployeeAccount } from '../components/EmployeeAccess';
import type { AtlasConnection } from '../repositories/atlasRepository';
import ShopAdmin from './ShopAdmin';
import type { Database } from '../types/database';

export default function Settings({ db, onSave, admin, atlas, connection }: { connection?:AtlasConnection; db: Database; onSave: (db: Database) => Promise<void>; admin: boolean; atlas: boolean }) {
  const { preferences, update, t, label } = usePreferences();
  const account = useEmployeeAccount();
  const grant = useAccess();
  return <div className="page-content module-page settings-page">
    <div className="page-heading"><h1>{label('Settings')}</h1></div>
    <section className="panel settings-panel" aria-labelledby="display-heading">
      <h2 id="display-heading">{t('Display & language')}</h2>
      <div className="settings-grid">
        <label>{t('Language')}
          <select value={preferences.language} onChange={(event) => update({ language: event.target.value as Language })}>
            <option value="ta" lang="ta">தமிழ்</option>
            <option value="en" lang="en">English</option>
            <option value="dual">தமிழ் + English</option>
          </select>
        </label>
        <label>{t('Display size')}
          <select value={preferences.displaySize} onChange={(event) => update({ displaySize: event.target.value as DisplaySize })}>
            <option value="normal">{t('Normal')} · 100%</option>
            <option value="large">{t('Large')} · 115%</option>
            <option value="extra-large">{t('Extra large')} · 130%</option>
          </select>
        </label>
        <label>{label('Icon size')}
          <select value={preferences.iconSize} onChange={(event) => update({ iconSize: event.target.value as DisplaySize })}>
            <option value="normal">{t('Normal')}</option>
            <option value="large">{t('Large')}</option>
            <option value="extra-large">{t('Extra large')}</option>
          </select>
        </label>
        <label className="settings-check"><input type="checkbox" checked={preferences.highContrast} onChange={(event) => update({ highContrast: event.target.checked })} />{t('High contrast')}</label>
        <label className="settings-check"><input type="checkbox" checked={preferences.reducedMotion} onChange={(event) => update({ reducedMotion: event.target.checked })} />{t('Reduce motion')}</label>
      </div>
      <p>{t('Changes are saved on this device.')}</p>
      <button className="secondary-button" onClick={() => update({
        language: 'en', displaySize: 'large', iconSize: 'large', highContrast: false, reducedMotion: false,
      })}>{label('Restore display defaults')}</button>
    </section>
    {(account ? !!connection && grant('printer.test') : admin) &&
      <PrinterPanel settings={db.settings} saveShop={sticker=>onSave(audited({
        ...db,settings:{...db.settings,sticker},
      },'Sticker defaults updated'))} admin={account ? account.role==='admin' : admin} connection={connection}/>}
    {admin && !atlas && import.meta.env.DEV && <a className="secondary-button" href="/?mode=atlas">{label('Open Atlas workspace')}</a>}
    {admin && <ShopAdmin db={db} onSave={onSave} atlas={atlas}/>}
  </div>;
}
