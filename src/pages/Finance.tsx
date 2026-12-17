import { useAccess, useEmployeeAccount } from '../components/EmployeeAccess';
import { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, Banknote, CircleDollarSign, Download, Plus, Receipt, TrendingUp, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import { audited } from '../repositories/shopSettings';
import { atlasMessage, type AtlasConnection } from '../repositories/atlasRepository';
import type { Database, FinancePartyRef } from '../types/database';
import { dayInColombo, money } from '../utils/presentation';
import {
  advanceBalances, financeMethods, financePage, financeParties, isLedgerDate, ledgerRange, pageSizes,
  type FinancePage, type FinancePerson, type FinanceQuery, type LedgerRow,
} from '../../shared/finance-ledger.mjs';
import FinanceEntry, { personOption, type EntryDraft, type FinanceEntryType } from './FinanceEntry';
import './finance.css';

const presets = ['Today','Yesterday','This week','This month','Custom date range'];
const freshQuery = (day: string): FinanceQuery => ({
  from: day, to: day, type: '', search: '', party: '', category: '', method: '', page: 1, pageSize: 10,
});
const columns = ['Date','Transaction reference','Person or organization','Description','Category','Type','Payment method','Amount (LKR)','Actions'];

const sign = (amount: number) => amount > 0 ? 'positive' : amount < 0 ? 'negative' : 'neutral';
const dateKey = () => dayInColombo(new Date());
const csvField = (value: string | number) => typeof value === 'number' ? value.toFixed(2) :
  '"' + (/^[\s]*[=+\-@]|^[\t\r\n]/.test(value) ? "'" : '') + value.replaceAll('"','""') + '"';

const rowKind = (row: LedgerRow) => row.isCredit ? 'Credit issued'
  : !row.funds ? 'Recorded cost' : row.type === 'income' ? 'Income' : 'Expense';

function Metric({ title, value, tone, icon }: { title: string; value: number; tone: string; icon: React.ReactNode }) {
  return <section className="finance-metric" data-tone={tone}>
    <span className={`finance-metric-icon ${tone}`}>{icon}</span><small>{title}</small>
    <strong className={`finance-money ${tone}`}>{money(value)}</strong>
  </section>;
}

function ProfitRow({ title, value, total }: { title: string; value: number; total?: boolean }) {
  return <div className={`profit-row ${total ? 'profit-total' : ''}`}>
    <span>{title}</span><strong className={`finance-money ${sign(value)}`}>{money(value)}</strong>
  </div>;
}

type RemotePage = FinancePage & { selectedParty?: FinancePerson | null };
export default function Finance({ db, onSave, connection, directory, connected, canCreate, canEdit }: {
  db: Database; onSave: (db: Database) => Promise<void>; connection?: AtlasConnection;
  directory?: FinancePerson[]; connected: boolean; canCreate: boolean; canEdit: boolean;
}) {
  const grant = useAccess();
  const account = useEmployeeAccount();
  const { t, label } = usePreferences();
  const [query, setQuery] = useState(() => freshQuery(dateKey()));
  const [preset, setPreset] = useState('Today');
  const [remote, setRemote] = useState<{ query: FinanceQuery; data: RemotePage }>();
  const [error, setError] = useState('');
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [entry, setEntry] = useState<{ type: FinanceEntryType; editing?: LedgerRow }>();
  const [detail, setDetail] = useState<LedgerRow>();
  const parties = useMemo(() => directory ?? financeParties(db), [db, directory]);
  const validDates = isLedgerDate(query.from) && isLedgerDate(query.to) && query.from <= query.to;
  const local = useMemo(() => !connection && validDates ? financePage(db, query, parties) : undefined,
    [connection, db, query, parties, validDates]);
  const current: RemotePage | undefined = local ?? (remote?.query === query ? remote.data : undefined);
  const selected = current?.selectedParty ?? parties.find((party) => party.key === query.party);
  const person = selected?.type === 'employee' && !connection
    ? { ...selected, advanceBalance: advanceBalances(db.salaryPayments).get(selected.id) ?? 0 }
    : selected;
  const loading = !!connection && validDates && !error && !current;

  useEffect(() => {
    if (!connection || !validDates) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void connection.financePage(query, controller.signal).then((data) => {
        if (!controller.signal.aborted) setRemote({ query, data });
      }).catch((failure) => {
        if (!controller.signal.aborted) setError(atlasMessage(failure));
      });
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [connection, query, validDates]);

  const filter = (patch: Partial<FinanceQuery>) => {
    setError(''); setExportError('');
    setQuery((previous) => ({ ...previous, ...patch, page: 1, revision: undefined }));
  };
  const changePage = (page: number) => {
    setError('');
    setQuery((previous) => ({ ...previous, page, revision: current?.revision }));
  };
  const selectPerson = (party: string) => filter({ party, category: '' });
  const clear = () => {
    setPreset('Today'); setError(''); setExportError(''); setQuery(freshQuery(dateKey()));
  };
  const save = async (draft: EntryDraft, type: FinanceEntryType) => {
    const target = type === 'income' ? 'incomes' : 'expenses';
    const editing = !!entry?.editing;
    const { description, category, reference, notes, date, amount, paymentMethod, id } = draft;
    const fields = { description, category, reference, notes };
    const party = draft.person && { type: draft.person.type, id: draft.person.id };
    try {
      if (connection) {
        await connection.financeWrite(editing ? 'edit' : 'create', {
          id, type, revision: current?.revision ?? db.revision,
          entry: editing ? fields : { ...fields, date, amount, paymentMethod, ...(party && { party }) },
        });
      } else {
        const record = { id, date, amount, paymentMethod, ...fields,
          ...(party && { party: { ...party, name: draft.person!.name } satisfies FinancePartyRef }) };
        const records = editing ? db[target].map((item) => item.id === id ? { ...item, ...fields } : item) : [record, ...db[target]];
        await onSave(audited({ ...db, [target]: records }, editing ? 'finance_metadata_edited' : 'finance_entry_created', type+'/'+id));
      }
      setEntry(undefined);
      setDetail(undefined);
      filter({});
    } catch (failure) {
      if (connection) throw new Error(atlasMessage(failure));
      throw new Error('Could not save changes in this browser.');
    }
  };

  const exportStatement = async () => {
    if (!current || !person || exporting) return;
    const snapshot = current;
    const filters = { ...query, page: 1, pageSize: 50 as const, revision: snapshot.revision };
    setExporting(true); setExportError('');
    try {
      const rows: LedgerRow[] = [];
      for (let page = 1; page <= Math.max(1, Math.ceil(snapshot.count / filters.pageSize)); page++) {
        const input = { ...filters, page };
        const result = connection ? await connection.financeExportPage(input) : financePage(db, input, parties);
        if (result.revision !== snapshot.revision || result.count !== snapshot.count || result.page !== page) throw new Error('conflict');
        rows.push(...result.records);
      }
      const fields = [
        [t('Business name'), db.settings.shopName], [t('Person or organization'), person.name], [t('Record ID'), person.id],
        [t('From date'), filters.from, t('To date'), filters.to], [t('Generated on'), dateKey()],
        [t('Currency'), 'LKR'], [t('Money received'), snapshot.matched.received],
        [t('Money paid'), snapshot.matched.paid], [t('Net cash movement'), snapshot.matched.net],
        ...(person.outstanding === undefined ? [] : [[t('Current customer receivable'), person.outstanding]]),
        ...(person.advanceBalance === undefined ? [] : [[t('Current employee advance balance'), person.advanceBalance]]),
        [], [t('Date'), t('Transaction reference'), t('Description'), t('Category'), t('Type'), t('Payment method'), t('Amount (LKR)'), t('Notes')],
        ...rows.map((row) => [row.date, row.reference, row.manual ? row.description : t(row.description),
          t(row.category), t(rowKind(row)), t(row.paymentMethod ?? 'Not recorded'), row.type === 'income' ? row.amount : -row.amount, row.notes ?? '']),
      ];
      const href = URL.createObjectURL(new Blob(['\uFEFF'+fields.map((line)=>line.map(csvField).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = href; link.download = `finance-statement-${filters.from}-${filters.to}.csv`;
      link.click(); setTimeout(() => URL.revokeObjectURL(href), 0);
    } catch { setExportError('The statement could not be exported. Refresh the transactions and try again.'); }
    finally { setExporting(false); }
  };

  const profit = current?.profit;
  const pageCount = current ? Math.max(1, Math.ceil(current.count/query.pageSize)) : 1;
  const personPicker = (picked: string) => parties.find(({key}) => key === picked);
  return <div className="page-content module-page finance-page">
    <div className="page-heading">
      <div><h1>{label('Finance')}</h1><p>{t(account && account.role !== 'admin' ? 'Manual finance entries' : 'Review money received, recorded costs and individual statements.')}</p></div>
      {(canCreate||connection&&grant('page.supplier-statements')) && <div className="finance-actions">
        {connection&&grant('page.supplier-statements')&&<Link className="secondary-button" to="/supplier-statements">{t('Supplier statements')}</Link>}
        {canCreate&&grant('finance.income') && <button className="secondary-button" onClick={()=>setEntry({ type: 'income' })}><Plus size={16}/>{t('Add income')}</button>}
        {canCreate&&grant('finance.expense') && <button className="primary-button" onClick={()=>setEntry({ type: 'expense' })}><Plus size={16}/>{label('Add expense')}</button>}
      </div>}
    </div>
    <section className="panel finance-filters" aria-label={t('Finance filters')}>
      <label>{t('Date period')}<select aria-label={t('Date period')} value={preset} onChange={(event) => {
        const period = event.target.value;
        setPreset(period);
        if (period !== 'Custom date range') filter(ledgerRange(period,dateKey()));
      }}>{presets.map((period)=><option key={period} value={period}>{t(period)}</option>)}</select></label>
      <label>{t('From date')}<input type="date" value={query.from} onChange={(event)=>{setPreset('Custom date range');filter({from:event.target.value});}}/></label>
      <label>{t('To date')}<input type="date" value={query.to} onChange={(event)=>{setPreset('Custom date range');filter({to:event.target.value});}}/></label>
      <label>{t('Person or organization')}<select aria-label={t('Person or organization')} value={query.party} onChange={(event)=>selectPerson(event.target.value)}>
        <option value="">{t('Everyone')}</option>
        {parties.map((party)=><option key={party.key} value={party.key}>{personOption(party,t(party.type))}</option>)}
      </select></label>
      <label>{t('Search by reference or description')}<input type="search" maxLength={200} value={query.search} onChange={(event)=>filter({ search: event.target.value })}/></label>
      <label>{t('Category')}<select aria-label={t('Category')} value={query.category} onChange={(event)=>filter({ category:event.target.value })}>
        <option value="">{t('All categories')}</option>
        {[...new Set([...(current?.categories ?? remote?.data.categories ?? []), ...(query.category ? [query.category] : [])])].sort()
          .map((category)=><option key={category} value={category}>{t(category)}</option>)}
      </select></label>
      <label>{t('Payment method')}<select aria-label={t('Payment method')} value={query.method} onChange={(event)=>filter({ method:event.target.value })}>
        <option value="">{t('All payment methods')}</option>
        {financeMethods.map((method)=><option key={method} value={method}>{t(method)}</option>)}
        <option value="Credit">{t("Credit")}</option>
        <option value="Lease">{t("Lease")}</option>
        <option value="unrecorded">{t('Not recorded')}</option>
      </select></label>
      <button className="secondary-button" onClick={clear}>{t('Clear filters')}</button>
    </section>
    {!validDates && <p className="form-error" role="alert">{t('Choose a valid start and end date.')}</p>}
    {error && <p className="form-error" role="alert">{t(error)} <button className="secondary-button" onClick={()=>filter({})}>{t('Refresh transactions')}</button></p>}
    {loading && <p role="status">{t('Loading transactions…')}</p>}
    {current && profit && !person && <>
      <p className="finance-period">{t('Shop totals for {from} to {to}',{ from:query.from, to:query.to })} · {t('Based on dates only')}</p>
      <div className="finance-stat-grid">
        <Metric icon={<Banknote size={18}/>} title={t('Money received')} value={current.received} tone={sign(current.received)}/>
        <Metric icon={<ArrowDownRight size={18}/>} title={t('Recorded outflow and costs')} value={current.outflow} tone="outflow"/>
        <Metric icon={<TrendingUp size={18}/>} title={t('Estimated net profit')} value={profit.netProfit} tone={sign(profit.netProfit)}/>
        <Metric icon={<CircleDollarSign size={18}/>} title={t('Gross product profit')} value={profit.productGrossProfit} tone={sign(profit.productGrossProfit)}/>
      </div>
      <details className="panel finance-breakdown">
        <summary>{t('Profit calculation')}</summary>
        <p>{t('Profit uses sales and recorded costs. Money received uses recorded payments.')}</p>
        <div className="profit-rows">
          <ProfitRow title={t('Product sales')} value={profit.salesRevenue}/>
          <ProfitRow title={t('Cost of goods sold')} value={-profit.costOfGoodsSold}/>
          <ProfitRow title={t('Repair payments received')} value={profit.repairRevenue}/>
          <ProfitRow title={t('Repair actual costs')} value={-profit.repairCost}/>
          <ProfitRow title={t('Mobile reload profit')} value={profit.reloadProfit}/>
          <ProfitRow title={t('Lease service charge collected')} value={profit.leaseServiceIncome}/>
          <ProfitRow title={t('Lease interest collected')} value={profit.leaseInterestIncome}/>
          <ProfitRow title={t('Other income')} value={profit.otherIncome}/>
          <ProfitRow title={t('Operating expenses')} value={-profit.operatingExpenses}/>
          <ProfitRow title={t('Salary paid')} value={-profit.salaryExpenses}/>
          <ProfitRow title={t('Estimated net profit')} value={profit.netProfit} total/>
        </div>
      </details>
    </>}
    {person && <section className="panel finance-statement">
      <header><div><h2>{t('Individual finance statement')}</h2><p>{person.name} · {t(person.type)} · {person.phone || person.id}</p></div>
        {grant('finance.export') && <button type="button" disabled={!current || exporting} className="secondary-button" onClick={exportStatement}>
          <Download size={16}/>{t(exporting ? 'Exporting statement…' : 'Export statement CSV')}
        </button>}</header>
      {exportError && <p className="form-error" role="alert">{t(exportError)}</p>}
      {current && <>
        <p>{t('Statement totals for {from} to {to}', { from: query.from, to: query.to })} · {t('Across all matching transactions')}</p>
        <div className="finance-stat-grid">
          <Metric icon={<Banknote size={18}/>} title={t('Money received')} value={current.matched.received} tone="positive"/>
          <Metric icon={<ArrowDownRight size={18}/>} title={t('Money paid')} value={current.matched.paid} tone="outflow"/>
          <Metric icon={<CircleDollarSign size={18}/>} title={t('Net cash movement')} value={current.matched.net} tone={sign(current.matched.net)}/>
          {person.outstanding !== undefined && <Metric icon={<Receipt size={18}/>} title={t('Current customer receivable')} value={person.outstanding} tone="neutral"/>}
          {person.advanceBalance !== undefined && <Metric icon={<Receipt size={18}/>} title={t('Current employee advance balance')} value={person.advanceBalance} tone="neutral"/>}
        </div>
      </>}
    </section>}
    <section className="panel finance-transactions" aria-label={t('Finance transactions')}>
      <div className="finance-table-heading">
        <div className="period-switch" role="group" aria-label={t('Transaction type')}>
          {([['','All transactions'],['income','Income'],['expense','Expenses']] as const).map(([type,name])=>
            <button key={type} type="button" aria-pressed={query.type === type} className={query.type === type ? 'selected' : ''}
              onClick={()=>filter({ type })}>{t(name)}</button>)}
        </div>
        <span className="simulated-badge">{t(connection ? 'Atlas records' : connected ? 'Development Atlas records' : 'Demo records')}</span>
      </div>
      {current && <><p className="finance-scroll-hint">{t('Scroll the table to see more columns.')}</p><div className="table-wrap finance-table-wrap" tabIndex={0} role="region" aria-label={t('Scrollable table')}>
        <table className="finance-table"><caption className="sr-only">{t('Finance transactions')}</caption>
          <thead><tr>{columns.map((column)=><th scope="col" key={column}>{t(column)}</th>)}</tr></thead>
          <tbody>{current.records.map((row)=><tr key={row.key}>
            <td>{row.date}</td><td>{row.reference}</td>
            <td>{row.partyKey && personPicker(row.partyKey) ? <button type="button" className="ticket-link" onClick={()=>selectPerson(row.partyKey!)}
              aria-label={t('Open statement for {person}',{person: personOption(personPicker(row.partyKey)!, t(personPicker(row.partyKey)!.type))})}>
              {row.partyName ?? personPicker(row.partyKey)!.name}</button> : row.partyName ?? '—'}</td>
            <td>{row.manual ? row.description : t(row.description)}</td><td>{t(row.category)}</td>
            <td>{t(rowKind(row))}</td>
            <td>{t(row.paymentMethod ?? 'Not recorded')}</td>
            <td className={`finance-money ${row.isCredit ? 'neutral' : row.type === 'income' ? 'positive' : 'outflow'}`}>{money(row.type === 'income' ? row.amount : -row.amount)}</td>
            <td className="finance-row-actions">
              <button type="button" className="secondary-button" onClick={()=>setDetail(row)}>{t('View')}</button>
              {row.editable && canEdit && <button type="button" className="secondary-button" onClick={()=>setEntry({ type: row.type, editing: row })}>{t('Edit')}</button>}
            </td>
          </tr>)}</tbody>
        </table>
        {!current.count && <p className="table-empty">{t('No matching transactions.')}</p>}
      </div>
      <div className="finance-pagination">
        <label>{t('Rows per page')}<select aria-label={t('Rows per page')} value={query.pageSize} onChange={(event)=>filter({ pageSize:Number(event.target.value) as FinanceQuery['pageSize'] })}>
          {pageSizes.map((size)=><option key={size} value={size}>{size}</option>)}
        </select></label>
        <p role="status">{t('Page {page} of {pages} · {count} matching',{page:current.page,pages:pageCount,count:current.count})}</p>
        <button type="button" className="secondary-button" disabled={current.page <= 1} onClick={()=>changePage(current.page-1)}>{t('Previous')}</button>
        <button type="button" className="secondary-button" disabled={current.page >= pageCount} onClick={()=>changePage(current.page+1)}>{t('Next')}</button>
      </div></>}
    </section>
    {detail && <ModalBackdrop onClose={()=>setDetail(undefined)}>
      <section className="repair-modal module-modal" role="dialog" aria-modal="true" aria-labelledby="finance-detail-title">
        <header className="modal-header"><h2 id="finance-detail-title">{t('Transaction details')}</h2>
          <button type="button" className="icon-button" onClick={()=>setDetail(undefined)} aria-label={t('Close')}><X size={20}/></button></header>
        <dl className="finance-detail">
          {[
            ['Date',detail.date], ['Transaction reference',detail.reference], ['Person or organization',detail.partyName ?? '—'],
            ['Type', t(rowKind(detail))],
            ['Description',detail.manual ? detail.description : t(detail.description)], ['Category',t(detail.category)],
            ['Amount (LKR)',money(detail.type === 'income' ? detail.amount : -detail.amount)],
            ['Payment method',t(detail.paymentMethod ?? 'Not recorded')], ['Notes',detail.notes ?? '—'],
          ].map(([name,value])=><div key={name}><dt>{t(name)}</dt><dd>{value}</dd></div>)}
        </dl>
        <footer className="modal-footer"><button type="button" className="secondary-button" onClick={()=>setDetail(undefined)}>{t('Close')}</button></footer>
      </section>
    </ModalBackdrop>}
    {entry && <FinanceEntry type={entry.type} editing={entry.editing} date={query.to < dateKey() ? query.to : dateKey()}
      parties={parties} personKey={query.party} onClose={()=>setEntry(undefined)} onSave={save}/>}
  </div>;
}
