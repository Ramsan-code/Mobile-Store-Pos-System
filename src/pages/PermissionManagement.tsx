import type { DiscountPolicy } from '../../shared/checkout-pricing.mjs';
import { useEffect, useState } from 'react';
import { actions, delegable, effectiveGrants, normalizeGrants, pages } from '../../shared/employee-access.mjs';
import { useDraftGuard } from '../components/useDraftGuard';
import { usePreferences } from '../locales/Preferences';
import { atlasMessage, type AtlasConnection } from '../repositories/atlasRepository';
import type { AccountProfile } from '../repositories/firebaseAuth';
import type { Employee } from '../types/database';

export type PermissionAudit = {
  actor: string; at: string; details: { employeeId: string | null; version: number; reason: string; granted: string[]; revoked: string[]; discountPolicy?: DiscountPolicy | null };
};
type Role = AccountProfile['role'];

export default function PermissionManagement({ connection, profiles, employees, templates, templateVersion, reload }: {
  connection: AtlasConnection; profiles: AccountProfile[]; employees: Employee[];
  templates: Partial<Record<Role,string[]>>; templateVersion: number; reload: () => Promise<void>;
}) {
  const { t, label, preferences } = usePreferences();
  const [uid,setUid] = useState('');
  const [draft,setDraft] = useState<string[]>([]);
  const [version,setVersion] = useState(0);
  const [baseline,setBaseline] = useState<string[]>([]);
  const [search,setSearch] = useState('');
  const [manualDiscount,setManualDiscount] = useState(false);
  const [limit,setLimit] = useState('');
  const [reason,setReason] = useState('');
  const [error,setError] = useState('');
  const [status,setStatus] = useState('');
  const [busy,setBusy] = useState(false);
  const [history,setHistory] = useState<PermissionAudit[]>([]);
  const selected = profiles.find((profile) => profile.firebaseUid === uid);
  const savedPolicy = selected?.discountPolicy;
  const discountChanged = manualDiscount !== (savedPolicy?.manual ?? false) ||
    limit !== (savedPolicy ? String(savedPolicy.maximumBps/100) : '');
  const dirty = discountChanged || draft.join('\n') !== baseline.join('\n') || !!reason.trim();
  useDraftGuard(dirty);
  const locked = !selected || selected.role === 'admin';
  const employee = employees.find(({id}) => id === selected?.employeeId);
  const localize = ({label: en,tamil}: {label:string;tamil:string}) => preferences.language === 'en' ? en
    : preferences.language === 'ta' ? tamil : tamil + ' · ' + en;
  const title = (id: string) => {
    const entry = id.startsWith('page.') ? pages.find((item) => 'page.' + item.id === id) : actions.find((item) => item.id === id);
    return entry ? localize(entry) : id;
  };
  useEffect(() => {
    if (!uid || locked) return;
    const abort = new AbortController();
    void connection.request<{ events:PermissionAudit[] }>('account:permission-history',{ uid },abort.signal)
      .then(({events}) => { if (!abort.signal.aborted) setHistory(events); })
      .catch((failure) => { if (!abort.signal.aborted) setError(atlasMessage(failure)); });
    return () => abort.abort();
  },[uid,locked,connection,version]);
  function select(next: string) {
    const account = profiles.find((profile) => profile.firebaseUid === next);
    const grants = account ? effectiveGrants(account) : [];
    setUid(next); setDraft(grants); setBaseline(grants); setVersion(account?.permissionVersion ?? 0);
    setManualDiscount(account?.discountPolicy?.manual ?? false);
    setLimit(account?.discountPolicy ? String(account.discountPolicy.maximumBps/100) : '');
    setReason(''); setError(''); setStatus(''); setHistory([]);
  }
  function update(id: string, checked: boolean) {
    if (selected) setDraft(normalizeGrants(selected.role,checked ? [...draft,id] : draft.filter((entry) => entry !== id)));
  }
  async function save(template = false) {
    if (!selected || locked || busy || !reason.trim()) return;
    const numeric = Number(limit);
    if (!template && (limit !== '' && (!/^\d+(?:\.\d{1,2})?$/.test(limit) || numeric > 100) || limit === '' && manualDiscount)) {
      setError('Enter a discount limit from 0 to 100 with up to two decimal places.');
      return;
    }
    if (!window.confirm(t(template ? 'Save this role template for future use?' : 'Apply these permissions to this employee?'))) return;
    setBusy(true); setError(''); setStatus('');
    try {
      if (template) {
        await connection.request('account:template',{ role:selected.role, version:templateVersion, grants:draft, reason });
        await reload();
        setStatus('Role template saved.');
      } else {
        const updated = await connection.request<AccountProfile>('account:permissions',{ uid, version, grants:draft, reason, ...(limit !== '' || savedPolicy ? {discountPolicy:{manual:manualDiscount,maximumBps:Math.round(numeric*100)}} : {}) });
        const grants = effectiveGrants(updated);
        setDraft(grants); setBaseline(grants); setVersion(updated.permissionVersion ?? 0);
        await reload();
        setStatus('Permissions saved.');
      }
      setReason('');
    } catch (failure) {
      setError(atlasMessage(failure));
      await reload();
    }
    finally { setBusy(false); }
  }
  const matches = (entry: {label:string;tamil:string}) => (entry.label + ' ' + entry.tamil).toLowerCase().includes(search.trim().toLowerCase());
  return <section id="employee-permissions" className="panel settings-panel">
    <h2>{label('Permission management')}</h2>
    <p>{t('Account roles and payroll job titles are managed separately.')}</p>
    <div className="settings-grid">
      <label>{label('Employee account')}<select aria-label={t('Employee account')} value={uid} disabled={busy} onChange={(event) => {
        if (!dirty || window.confirm(t('Discard unsaved changes?'))) select(event.target.value);
      }}>
        <option value="">{t('Select an employee account')}</option>
        {profiles.map((account) => <option value={account.firebaseUid} key={account.firebaseUid}>{account.fullName}</option>)}
      </select></label>
      {selected && <div><strong>{selected.fullName}</strong><p>{employee?.position ?? t('No employee linked')} · {t(selected.role === 'repairer' ? 'Repairer' : selected.role === 'admin' ? 'Administrator' : selected.role === 'manager' ? 'Manager' : 'Cashier')} · {t(selected.status === 'active' ? 'Active' : 'Disabled')}</p>
        <p>{t(selected.permissionMode === 'legacy' ? 'Uses legacy role permissions' : selected.permissionMode === 'protected' ? 'Protected Owner account' : 'Uses individual permissions')}</p>
        {selected.permissionsUpdatedAt && <p>{t('Last updated')} <time dateTime={selected.permissionsUpdatedAt}>{new Date(selected.permissionsUpdatedAt).toLocaleString(preferences.language === 'en' ? 'en-LK' : 'ta-LK',{ timeZone:'Asia/Colombo' })}</time></p>}</div>}
    </div>
    {selected && <>
      <p>{t('Locked permissions are reserved for the Owner or excluded by the employee role policy.')}</p>
      <div className="admin-links">
        {!locked && <>
          <button type="button" className="secondary-button" disabled={busy} onClick={() => setDraft(normalizeGrants(selected.role,[...pages.map(({id}) => 'page.' + id),...actions.map(({id}) => id)]))}>{t('Select all delegable permissions')}</button>
          <button type="button" className="secondary-button" disabled={busy} onClick={() => setDraft([])}>{t('Remove all permissions')}</button>
          <button type="button" className="secondary-button" disabled={busy} onClick={() => setDraft(templates[selected.role] ?? [])}>{t('Apply role template')}</button>
          <button type="button" className="secondary-button" disabled={!dirty || busy} onClick={() => { if (window.confirm(t('Discard unsaved changes?'))) select(uid); }}>{t('Reset unsaved changes')}</button>
        </>}
      </div>
      <label className="permission-search">{label('Search permissions')}<input value={search} onChange={(event) => setSearch(event.target.value)}/></label>
      <div className="permission-grid">{pages.map((page) => {
        const pageId = 'page.' + page.id;
        const entries = actions.filter((entry) => entry.scope === page.id);
        const shown = matches(page) ? entries : entries.filter((entry) => matches(entry));
        if (!matches(page) && !shown.length) return null;
        const allowPage = draft.includes(pageId);
        return <fieldset key={page.id}>
          <legend>{localize(page)}</legend>
          <label className="checkbox-line"><input type="checkbox" disabled={busy || !delegable(selected.role,pageId)}
            checked={allowPage} onChange={(event) => update(pageId,event.target.checked)}/>{t('Page access')}
            {!delegable(selected.role,pageId) && <small>{t('Locked')}</small>}</label>
          {shown.map((entry) => <label className="checkbox-line" key={entry.id}>
            <input type="checkbox" checked={draft.includes(entry.id)} disabled={busy || (!allowPage && entry.id !== 'printer.test') || !delegable(selected.role,entry.id) ||
              entry.id === 'catalog.cost.write' && !draft.includes('catalog.cost') || entry.id === 'customers.pay' && !draft.includes('customers.credit') ||
              entry.id === 'repairs.parts' && !draft.includes('repairs.cost') ||
              entry.id === 'inventory.cost.write' && !draft.includes('inventory.cost') ||
              entry.id === 'reports.cost' && !draft.includes('reports.financial')}
              onChange={(event) => update(entry.id,event.target.checked)}/>
            {localize(entry)} {!delegable(selected.role,entry.id) && <small>{t('Locked')}</small>}
          </label>)}
        </fieldset>;
      })}</div>
      <h3>{label('Current permissions')}</h3><p>{baseline.filter((id) => id.startsWith('page.')).length} {t('pages')} · {baseline.filter((id) => !id.startsWith('page.')).length} {t('actions')}</p>
      <h3>{label('Employee sidebar preview')}</h3>
      <ul>{pages.filter((page) => draft.includes('page.' + page.id)).map((page) => <li key={page.id}>{localize(page)}</li>)}
        <li>{t('Settings')}</li><li>{t('Sign out')}</li></ul>
      {!locked && <>
        <h3>{label('Checkout discount settings')}</h3>
        <p>{t('Enable total bill discount in Point of Sale permissions above. A limit is required for employee discounts.')}</p>
        <div className="settings-grid">
          <label className="checkbox-line"><input type="checkbox" checked={manualDiscount} disabled={busy}
            onChange={(event) => setManualDiscount(event.target.checked)}/>{label('Allow manual discount entry')}</label>
          <label>{label('Maximum employee discount (%)')}<input type="number" min="0" max="100" step="0.01" value={limit}
            disabled={busy} onChange={(event) => setLimit(event.target.value)}/></label>
        </div>
        <label className="permission-search">{label('Reason for change')}<textarea required value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)}/></label>
        <div className="admin-links">
          <button type="button" className="primary-button" disabled={busy || !reason.trim()} onClick={() => void save()}>{t('Save permissions')}</button>
          <button type="button" className="secondary-button" disabled={busy || !reason.trim()} onClick={() => void save(true)}>{t('Save as role template')}</button>
        </div>
        {error && <p role="alert" className="form-error">{t(error)}</p>}
        {(busy || status) && <p role="status">{t(busy ? 'Please wait…' : status)}</p>}
        <h3>{label('Permission change history')}</h3>
        {history.length ? <ul className="cloud-media-list">{history.map(({actor,at,details}) => <li key={details.version}>
          <div><time dateTime={at}>{new Date(at).toLocaleString(preferences.language === 'en' ? 'en-LK' : 'ta-LK',{timeZone:'Asia/Colombo'})}</time>
          <p>{profiles.find((account) => account.firebaseUid === actor)?.fullName ?? actor} · {t('Version')} {details.version}</p>
          <p>{details.reason}</p>{details.discountPolicy && <p>{t('Maximum employee discount (%)')} {details.discountPolicy.maximumBps / 100}</p>}</div>
          <p>{t('Granted')} {details.granted.map(title).join(', ') || '—'}</p>
          <p>{t('Revoked')} {details.revoked.map(title).join(', ') || '—'}</p>
        </li>)}</ul> : <p>{t('No permission changes recorded.')}</p>}
      </>}
    </>}
  </section>;
}
