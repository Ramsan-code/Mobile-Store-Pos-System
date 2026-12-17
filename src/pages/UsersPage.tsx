import RecordAction from '../components/RecordAction';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Plus, Save, X } from 'lucide-react';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import { audited } from '../repositories/shopSettings';
import type { Database, User, UserRole } from '../types/database';

const roles: Record<UserRole, string> = { admin: 'Administrator', manager: 'Manager', cashier: 'Cashier', repairer: 'Repairer' };

export default function UsersPage({ db, onSave }: { db: Database; onSave: (database: Database) => Promise<void> }) {
  const { t, label } = usePreferences();
  const [editing, setEditing] = useState<User | null>(null);
  const [message, setMessage] = useState('');
  const activeAdmins = db.users.filter((user) => user.active && user.role === 'admin').length;
  const save = async (user: User) => {
    if (!user.name || !user.username) return t('Enter a name and username.');
    if (db.users.some((item) => item.id !== user.id && item.username.toLowerCase() === user.username.toLowerCase())) {
      return t('That username is already in use.');
    }
    if (user.employeeId && db.users.some((item) => item.id !== user.id && item.employeeId === user.employeeId)) {
      return t('This employee already has a demo account.');
    }
    const current = db.users.find((item) => item.id === user.id);
    const users = current ? db.users.map((item) => item.id === user.id ? user : item) : [...db.users, user];
    if (!users.some((item) => item.role === 'admin' && item.active)) return t('Keep at least one active administrator profile.');
    try {
      await onSave(audited({ ...db, users }, 'Demo account saved', user.id));
      setEditing(null);
      setMessage(t('Demo account saved.'));
    } catch { return t('Could not save changes in this browser.'); }
    return '';
  };
  return <div className="page-content module-page">
    <div className="page-heading"><div><h1>{label('Demo accounts')}</h1><p>{t('Manage demo profiles and employee access.')}</p></div>
      <button className="primary-button" onClick={() => setEditing({ id: crypto.randomUUID(), name: '', username: '', role: 'cashier', active: true })}>
        <Plus size={24}/>{label('Add user')}
      </button>
    </div>
    <div className="admin-links"><Link className="secondary-button" to="/employees">{label('Employees')}</Link></div>
    <section className="panel table-panel"><div className="table-wrap" tabIndex={0} role="region" aria-label={t('Scrollable table')}>
      <table><thead><tr>{['User', 'Username', 'Employee', 'Role', 'Status'].map((key) => <th key={key}>{t(key)}</th>)}</tr></thead>
        <tbody>{db.users.map((user) => <tr key={user.id}>
          <td className="record-cell"><strong>{user.name}</strong><div className="record-actions">
            <button className="subtle-button" onClick={() => setEditing(user)}>{label('Edit')}</button>
            <RecordAction action={user.active ? 'Disable account' : 'Activate account'} recordType="Demo account" name={user.name}
              details={user.active ? 'This demo profile will no longer be available to sign in.' : 'This demo profile will be available to sign in again.'}
              blocked={user.active && user.role === 'admin' && activeAdmins === 1 ? 'Keep at least one active administrator profile.' : undefined}
              onConfirm={async () => { const issue = await save({ ...user, active: !user.active }); if (issue) throw new Error(issue); }}/>
          </div></td><td>{user.username}</td>
          <td>{db.employees.find((item) => item.id === user.employeeId)?.name ?? '—'}</td>
          <td>{t(roles[user.role])}</td>
          <td><span className={`status ${user.active ? 'status-green' : 'status-red'}`}><i/>{t(user.active ? 'Active' : 'Inactive')}</span></td>
        </tr>)}</tbody>
      </table>
    </div></section>
    {message && <p role="status">{message}</p>}
    <div className="backup-warning"><KeyRound size={20}/><span>{t('Demo profiles only. Production access requires secure authentication and server permissions.')}</span></div>
    {editing && <UserForm key={editing.id} user={editing} db={db} onClose={() => setEditing(null)} onSave={save}/>}
  </div>;
}

function UserForm({ user, db, onClose, onSave }: { user: User; db: Database; onClose: () => void; onSave: (user: User) => Promise<string> }) {
  const { t, label } = usePreferences();
  const [draft, setDraft] = useState(user);
  const [error, setError] = useState('');
  const patch = (change: Partial<User>) => setDraft((current) => ({ ...current, ...change }));
  const title = db.users.some((item) => item.id === user.id) ? 'Edit user' : 'Add user';
  return <ModalBackdrop onClose={onClose}><section className="repair-modal module-modal" role="dialog" aria-modal="true" aria-labelledby="demo-user-title">
    <header className="modal-header"><h2 id="demo-user-title">{label(title)}</h2>
      <button className="icon-button" onClick={onClose} aria-label={t('Close')}><X size={24}/></button></header>
    <form className="module-form" onSubmit={async (event) => {
      event.preventDefault(); setError(await onSave({ ...draft, name: draft.name.trim(), username: draft.username.trim() }));
    }}>
      <label>{label('Employee')}<select value={draft.employeeId ?? ''} onChange={(event) => {
        const employee = db.employees.find((item) => item.id === event.target.value);
        patch({ employeeId: employee?.id, name: employee?.name ?? draft.name });
      }}><option value="">{t('No employee linked')}</option>{db.employees.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>{label('Name')}<input required value={draft.name} onChange={(event) => patch({ name: event.target.value })}/></label>
      <label>{label('Username')}<input required value={draft.username} onChange={(event) => patch({ username: event.target.value })}/></label>
      <label>{label('Role')}<select value={draft.role} onChange={(event) => patch({ role: event.target.value as UserRole })}>
        {(Object.keys(roles) as UserRole[]).map((role) => <option key={role} value={role}>{t(roles[role])}</option>)}
      </select></label>
      <label className="checkbox-line"><input type="checkbox" checked={draft.active} disabled={title === 'Edit user'} onChange={(event) => patch({ active: event.target.checked })}/>{label('Active profile')}</label>
      {error && <p role="alert" className="form-error form-wide">{error}</p>}
      <footer className="modal-footer form-wide"><button type="button" className="secondary-button" onClick={onClose}>{label('Cancel')}</button>
        <button type="submit" className="primary-button"><Save size={24}/>{label('Save profile')}</button></footer>
    </form>
  </section></ModalBackdrop>;
}
