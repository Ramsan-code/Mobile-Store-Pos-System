import { BackupMediaError, restoreMedia } from '../repositories/mediaRepository';
import { usePreferences } from '../locales/Preferences';
import { useRef, useState } from 'react';
import { AlertTriangle, Cloud, Download, FileDown, FileUp, HardDrive, RefreshCw } from 'lucide-react';
import { exportDatabase, prepareImportedDatabase } from '../repositories/databaseRepository';
import { AtlasRequestError, atlasMessage, type AtlasConnection } from '../repositories/atlasRepository';
import type { Database } from '../types/database';
const CLOUD_SIM_KEY='mobile-store-pos-cloud-sim-v1';
export default function Backup({db,onSave,atlas=false,serverExport}:{db:Database;onSave:(database:Database)=>Promise<void>;atlas?:boolean;serverExport?:AtlasConnection['backup']}){
  const { t, label } = usePreferences();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const download = async () => {
    setExporting(true);
    setError('');
    setMessage('');
    try {
      if (serverExport) {
        if (!navigator.onLine) throw new BackupMediaError('offline');
        const { database, cloudName, archive } = await serverExport();
        await exportDatabase(database, cloudName, archive);
        if (archive) setMessage(t('Business records are encrypted. Keep the included images private. Operator restore is required.'));
      } else {
        await exportDatabase(db);
      }
    } catch (failure) {
      if (failure instanceof AtlasRequestError) { setError(t(atlasMessage(failure))); return; }
      const code = failure instanceof BackupMediaError ? failure.code : undefined;
      setError(t(code === 'offline' ? 'Go online and try the backup again.'
        : code === 'unavailable' ? 'A required image is unavailable. No backup was downloaded.'
          : code === 'invalid' ? 'A required image is invalid. No backup was downloaded.'
            : 'Could not export the backup or its images.'));
    } finally { setExporting(false); }
  };
 const createLocalCopy=()=>{try{localStorage.setItem(CLOUD_SIM_KEY,JSON.stringify({...db,revision:db.revision}));setMessage(t('Simulated backup saved in this browser at {time}. It was not uploaded.', { time: new Date().toLocaleString('en-LK', { timeZone: 'Asia/Colombo' }) }));setError('');}catch{setError(t('Could not save changes in this browser.'));}};
 const restoreLocal=async()=>{const raw=localStorage.getItem(CLOUD_SIM_KEY);if(!raw){setError(t("No simulated browser backup is stored on this device."));return;}if(!window.confirm(t("Restore this browser backup and replace the current demo database?")))return;try{const data=prepareImportedDatabase(JSON.parse(raw));if(!data){setError(t("The saved backup file has an unsupported or invalid structure."));return;}await onSave(data);setMessage(t("Simulated browser backup restored."));setError('');}catch{setError(t("Could not read the simulated backup."));}};
 const importFile=async(file?:File)=>{if(!file)return;try{const parsed=JSON.parse(await file.text());const data=prepareImportedDatabase(parsed);if(!data){setError(t("This JSON is not a supported Mobile Store POS database."));setMessage('');return;}if(!window.confirm(t("Import this backup and replace the current local database?")))return;await restoreMedia(data, parsed.mediaBackup, onSave);
 setMessage(t('Imported {file} successfully.', { file: file.name }));setError('');}catch{setError(t("Could not restore this backup or its images."));setMessage('');}finally{if(fileRef.current)fileRef.current.value='';}};
 return <div className="page-content module-page"><div className="page-heading"><div><div className="eyebrow">{t("DATA SAFETY")} <span className="live-dot"/></div><h1>{label("Backup & restore")}</h1><p>{t(serverExport ? "Export a portable JSON backup of business records." : "Export a portable JSON backup or restore a database into this browser.")}</p></div><span className="finance-metric-icon blue"><HardDrive size={19}/></span></div><div className="backup-grid"><section className="panel backup-card"><span className="backup-icon blue"><FileDown size={20}/></span><h2>{t(serverExport ? "Portable JSON backup" : "Offline JSON backup")}</h2><p>{t("Download business records, shop settings and uploaded images.")}</p><button className="primary-button" disabled={exporting} onClick={() => void download()}><Download size={15}/> {label(exporting ? "Preparing backup…" : "Download backup")}</button></section>{!atlas && <><section className="panel backup-card"><span className="backup-icon green"><FileUp size={20}/></span><h2>{t("Restore from JSON")}</h2><p>{t("Select a backup file. Older supported databases are upgraded during restore.")}</p><input ref={fileRef} className="visually-hidden-file" type="file" accept="application/json,.json" onChange={e=>void importFile(e.target.files?.[0])}/><button className="secondary-button" onClick={()=>fileRef.current?.click()}><FileUp size={15}/> {t("Choose backup file")}</button></section><section className="panel backup-card"><span className="backup-icon violet"><Cloud size={20}/></span><h2>{t("Online backup demo")}</h2><p>{t("Demonstrate backup and restore locally. No cloud account or server is connected in this demo.")}</p><div className="backup-actions"><button className="secondary-button" onClick={createLocalCopy}><Cloud size={15}/> {t("Save simulated copy")}</button><button className="subtle-button" onClick={restoreLocal}><RefreshCw size={14}/> {t("Restore copy")}</button></div></section></>}</div>{message&&<div className="backup-message" role="status">{message}</div>}{error&&<div className="backup-error" role="alert"><AlertTriangle size={16}/>{error}</div>}{!atlas && <div className="backup-warning"><AlertTriangle size={17}/><span><strong>{t("Demo storage:")}</strong> {t("LocalStorage is stored only in this browser profile and is not encrypted. The “online” demo copy also stays in this browser; it is not uploaded or protected against device loss.")}</span></div>}</div>;
}
