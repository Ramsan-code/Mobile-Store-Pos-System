import PermissionManagement from './PermissionManagement';
import RecordAction from '../components/RecordAction';
import { useEffect, useState } from 'react';
import { usePreferences } from '../locales/Preferences';
import { atlasMessage } from '../repositories/atlasRepository';
import type { AtlasConnection } from '../repositories/atlasRepository';
import type { AccountProfile } from '../repositories/firebaseAuth';
import { money } from '../utils/presentation';
import type { Employee, LossApproval } from '../types/database';

type Activity = { actor: string; action: string; target: string; at: string; details?: LossApproval };
type AccountList = { profiles: AccountProfile[]; events: Activity[]; templates: Partial<Record<AccountProfile['role'],string[]>>; templateVersion: number };
const empty = { fullName: '', email: '', phoneNumber: '', employeeId: '', role: 'cashier' as AccountProfile['role'] };
const activityLabels: Record<string, string> = {
  record_deleted: 'Record removed', record_archived: 'Record archived', record_restored: 'Record restored',
  owner_initialized: 'Owner initialized', account_edited: 'Account updated', role_changed: 'Role changed',
  account_created: 'Account created', account_activated: 'Account activated', account_disabled: 'Account disabled',
  password_reset_requested: 'Password reset requested', shop_profile_changed: 'Shop profile updated',
  media_reference_changed: 'Image reference updated', image_uploaded: 'Image uploaded', product_price_changed: 'Product price changed',
  lease_created: 'Lease created', lease_payment_recorded: 'Lease repayment recorded.', lease_payment_reversed: 'Repayment reversed.',
  finance_entry_created: 'Finance entry recorded', finance_metadata_edited: 'Finance details edited',
  below_cost_sale_approved: 'Below-cost sale approved',
  stock_adjusted: 'Stock adjusted', backup_exported: 'Backup exported', backup_snapshot_issued: 'Backup snapshot issued', workspace_saved: 'Workspace saved',
};

export default function Accounts({ connection, employees }: { connection: AtlasConnection; employees: Employee[] }) {
  const { t, label, preferences: { language } } = usePreferences();
  const [list, setList] = useState<AccountList>();
  const [edit, setEdit] = useState<string>();
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const date = (value: string) => new Date(value).toLocaleString(language === 'en' ? 'en-LK' : 'ta-LK', { timeZone: 'Asia/Colombo' });
  const roleName = (role: AccountProfile['role']) => t(role === 'admin' ? 'Administrator' : role === 'manager' ? 'Manager' : role === 'repairer' ? 'Repairer' : 'Cashier');
  useEffect(() => {
    let active = true;
    void connection.request<AccountList>('account:list')
      .then((result) => { if (active) setList(result); })
      .catch((failure) => { if (active) setError(atlasMessage(failure)); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [connection]);

  async function perform(action: string, input: object, success: string, confirmAction = false) {
    setBusy(true);
    setError('');
    setMessage('');
    let failed: { reason: unknown } | undefined;
    try {
      await connection.request('account:' + action, input);
      setMessage(success);
      if (action === 'edit' || action === 'create') { setEdit(undefined); setForm(empty); }
    } catch (failure) {
      if (confirmAction) failed = { reason: failure };
      else setError(atlasMessage(failure));
    }
    try { setList(await connection.request<AccountList>('account:list')); }
    catch (failure) { setError(atlasMessage(failure)); }
    finally { setBusy(false); }
    if (failed) throw failed.reason;
  }

  async function reload() {
    setBusy(true);
    setError('');
    try { setList(await connection.request<AccountList>('account:list')); }
    catch (failure) { setError(atlasMessage(failure)); }
    finally { setBusy(false); }
  }

  return <div className="page-content settings-page">
    <h1>{label('Employee login accounts')}</h1>
    {error && <p role="alert" className="form-error">{t(error)}</p>}
    {message && <p role="status">{t(message)}</p>}
    {busy && <p role="status">{t('Please wait…')}</p>}
    {!list && !busy && <button type="button" className="secondary-button" onClick={() => void reload()}>{t('Retry')}</button>}
    <section className="panel settings-panel">
      <h2>{label(edit ? 'Edit login account' : 'Create login account')}</h2>
      <form className="settings-grid" onSubmit={(event) => {
        event.preventDefault();
        void perform(edit ? 'edit' : 'create', { ...form, uid: edit }, edit ? 'Account updated' : 'Account created. Activate it and send a password reset link.');
      }}>
        <label>{t('Full name')}<input required maxLength={150} value={form.fullName}
          onChange={(event) => setForm({ ...form, fullName: event.target.value })}/></label>
        <label>{t('Email')}<input required type="email" maxLength={254} readOnly={!!edit} value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}/></label>
        <label>{t('Phone number')}<input type="tel" maxLength={40} value={form.phoneNumber}
          onChange={(event) => setForm({ ...form, phoneNumber: event.target.value })}/></label>
        <label>{t('Employee record')}<select value={form.employeeId} onChange={(event) => setForm({ ...form, employeeId: event.target.value })}>
          <option value="">{t('No employee linked')}</option>
          {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
        </select></label>
        <label>{t('Role')}<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as AccountProfile['role'] })}>
          <option value="cashier">{roleName('cashier')}</option><option value="manager">{roleName('manager')}</option><option value="repairer">{roleName('repairer')}</option>
        </select></label>
        <div className="admin-links">
          <button className="primary-button" disabled={busy}>{label(edit ? 'Save changes' : 'Create account')}</button>
          {edit && <button type="button" className="secondary-button" onClick={() => { setForm(empty); setEdit(undefined); }}>{t('Cancel')}</button>}
        </div>
      </form>
    </section>
    <section className="panel settings-panel">
      <h2>{label('Accounts')}</h2>
      <ul className="cloud-media-list">{list?.profiles.map((profile) => <li key={profile.firebaseUid}>
        <span><strong>{profile.fullName}</strong><br/>{profile.email}</span>
        <span>{roleName(profile.role)} · {t(profile.status === 'active' ? 'Active' : 'Disabled')}</span>
        {profile.lastLoginAt && <span>{t('Last sign-in')} <time dateTime={profile.lastLoginAt}>{date(profile.lastLoginAt)}</time></span>}
        {profile.role !== 'admin' && <div className="admin-links">
          <button type="button" className="secondary-button" disabled={busy} onClick={() => {
            setEdit(profile.firebaseUid);
            setForm({ fullName: profile.fullName, email: profile.email, role: profile.role,
              employeeId: profile.employeeId ?? '', phoneNumber: profile.phoneNumber ?? '' });
          }}>{t('Edit')}</button>
          <RecordAction action={profile.status === 'active' ? 'Disable account' : 'Activate account'} recordType="Login account"
            name={profile.fullName} disabled={busy}
            details={profile.status === 'active' ? 'This account will lose access to the POS. Employee records and audit history are retained.'
              : 'This account will regain POS access under its existing role.'}
            onConfirm={() => {
              const active = profile.status === 'active';
              return perform(active ? 'disable' : 'activate', { uid: profile.firebaseUid }, active ? 'Account disabled' : 'Account activated', true);
            }}/>
          <button type="button" className="secondary-button" disabled={busy || profile.status !== 'active'}
            onClick={() => void perform('reset', { uid: profile.firebaseUid }, 'Password reset requested')}>{t('Send password reset')}</button>
        </div>}
      </li>)}</ul>
    </section>
    {list && <PermissionManagement connection={connection} profiles={list.profiles} employees={employees}
      templates={list.templates ?? {}} templateVersion={list.templateVersion ?? 0} reload={reload}/>}
    <section className="panel settings-panel">
      <h2>{label('Recent account and shop activity')}</h2>
      <ul className="cloud-media-list">{list?.events.map((event, index) => <li key={event.at + index}>
        <span>{t(activityLabels[event.action] ?? 'Workspace saved')}</span>
        <time dateTime={event.at}>{date(event.at)}</time>
        <span>{list.profiles.find((profile) => profile.firebaseUid === event.actor)?.fullName ?? event.actor}</span>
        <span>{list.profiles.find((profile) => profile.firebaseUid === event.target)?.fullName ?? event.target}</span>
        {event.action === 'below_cost_sale_approved' && event.details && <div>
          <strong>{event.details.reason}</strong>
          <ul>{event.details.lines.map((line) => <li key={line.unitId ?? line.productId}>
            {line.productId} × {line.quantity} · {t('Net sale amount')} {money(line.netAmount)} · {t('Cost')} {money(line.totalCost)}
            {' · '}{t('Loss')} <span className="negative-money">{money(line.lossAmount)}</span>
          </li>)}</ul>
        </div>}
      </li>)}</ul>
    </section>
  </div>;
}
