import MoneyInput from '../components/MoneyInput';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Receipt, X } from 'lucide-react';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import { financeMethods, type FinancePerson, type LedgerRow } from '../../shared/finance-ledger.mjs';
import type { ExpenseRecord } from '../types/database';

export type FinanceEntryType = 'income' | 'expense';
export type EntryDraft = {
  id: string; description: string; category: string; reference: string; notes: string;
  date: string; amount: number; paymentMethod: ExpenseRecord['paymentMethod']; person?: FinancePerson;
};

export function personOption(person: FinancePerson, typeLabel: string) {
  // The identifier suffix distinguishes people with identical names and contact fields.
  return `${person.name} · ${typeLabel} · ${[person.phone, person.id].filter(Boolean).join(' · ')}`;
}

export default function FinanceEntry({ type, date, parties, personKey, editing, onClose, onSave }: {
  type: FinanceEntryType; date: string; parties: FinancePerson[]; personKey: string; editing?: LedgerRow;
  onClose: () => void; onSave: (entry: EntryDraft, type: FinanceEntryType) => Promise<void>;
}) {
  const { t, label } = usePreferences();
  const [entryDate,setEntryDate] = useState(editing?.date ?? date);
  const [category,setCategory] = useState(editing?.category ?? (type === 'income' ? 'Other income' : 'Utilities'));
  const [description,setDescription] = useState(editing?.description ?? '');
  const [amount,setAmount] = useState(editing ? String(editing.amount) : '');
  const [paymentMethod,setPaymentMethod] = useState<ExpenseRecord['paymentMethod']>('Cash');
  const [reference,setReference] = useState(editing?.reference === editing?.id ? '' : editing?.reference ?? '');
  const [notes,setNotes] = useState(editing?.notes ?? '');
  const [person,setPerson] = useState(parties.some((party) => party.key === personKey && party.active) ? personKey : '');
  const [error,setError] = useState('');
  const [pending,setPending] = useState(false);
  const lock = useRef(false);
  const id = useRef(editing?.id ?? crypto.randomUUID());
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (lock.current) return;
    const value = Number(amount);
    if (!editing && (!Number.isSafeInteger(value) || value <= 0 || value > 1_000_000_000_000)) {
      setError(t('Enter a positive whole LKR amount.')); return;
    }
    if (!description.trim() || !category.trim()) { setError(t('Enter a category and a short description.')); return; }
    lock.current = true;
    setPending(true);
    setError('');
    try {
      await onSave({ id: id.current, description: description.trim(), category: category.trim(), reference: reference.trim(),
        notes: notes.trim(), date: entryDate, amount: value, paymentMethod, person: parties.find(({key})=>key===person),
      }, type);
    } catch (failure) {
      setError(t(failure instanceof Error ? failure.message : 'Could not save changes in this browser.'));
    } finally { lock.current = false; setPending(false); }
  };
  const close = () => { if (!lock.current) onClose(); };
  return <ModalBackdrop onClose={close}>
    <section className="repair-modal module-modal" role="dialog" aria-modal="true" aria-labelledby="entry-title">
      <header className="modal-header">
        <div><h2 id="entry-title">{t(editing ? 'Edit transaction details' : type === 'income' ? 'Record income' : 'Record expense')}</h2>
          {editing && <p>{t('You can correct the category, description, reference and notes.')}</p>}</div>
        <button className="icon-button" type="button" onClick={close} aria-label={t('Close')}><X size={19}/></button>
      </header>
      <form className="module-form" onSubmit={submit}>
        {!editing && <>
          <label>{t('Date')}<input required type="date" min="1900-01-01" max="2199-12-31" value={entryDate} onChange={(event)=>setEntryDate(event.target.value)}/></label>
          <label>{t('Person or organization')}<select aria-label={t('Person or organization')} value={person} onChange={(event)=>setPerson(event.target.value)}>
            <option value="">{t('General business')}</option>
            {parties.filter((party)=>party.active).map((party)=><option key={party.key} value={party.key}>{personOption(party,t(party.type))}</option>)}
          </select></label>
        </>}
        <label>{t('Category')}<input required maxLength={80} value={category} onChange={(event)=>setCategory(event.target.value)}/></label>
        <label>{t('Transaction reference')}<input maxLength={100} value={reference} onChange={(event)=>setReference(event.target.value)}/></label>
        <label className="form-wide">{t('Description')}<input required maxLength={240} value={description} onChange={(event)=>setDescription(event.target.value)}/></label>
        {!editing && <>
          <label>{t('Amount (LKR)')}<MoneyInput required min="1" step="1" value={amount} onChange={(event)=>setAmount(event.target.value)}/></label>
          <label>{t('Payment method')}<select aria-label={t('Payment method')} value={paymentMethod} onChange={(event)=>setPaymentMethod(event.target.value as ExpenseRecord['paymentMethod'])}>
            {financeMethods.map((method)=><option key={method} value={method}>{t(method)}</option>)}
          </select></label>
        </>}
        <label className="form-wide">{t('Notes')}<textarea rows={2} maxLength={1000} value={notes} onChange={(event)=>setNotes(event.target.value)}/></label>
        {error && <div className="form-error form-wide" role="alert">{error}</div>}
        <footer className="modal-footer form-wide">
          <button type="button" className="secondary-button" onClick={close} disabled={pending}>{t('Cancel')}</button>
          <button className="primary-button" type="submit" disabled={pending}><Receipt size={15}/> {label('Save')}</button>
        </footer>
      </form>
    </section>
  </ModalBackdrop>;
}
