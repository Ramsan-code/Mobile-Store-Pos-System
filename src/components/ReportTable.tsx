import { usePreferences } from '../locales/Preferences';
import type { ReactNode } from 'react';

export default function ReportTable({ title, columns, rows, empty }: {
  title: string;
  columns: string[];
  rows: { id: string; cells: ReactNode[] }[];
  empty: string;
}) {
  const { t } = usePreferences();
  return <details className="panel report-detail">
    <summary>{title} <span>{rows.length}</span></summary>
    {rows.length > 0
      ? <div className="table-wrap" tabIndex={0} role="region" aria-label={title}>
        <table><thead><tr>{columns.map((column) => <th key={column} scope="col">{t(column)}</th>)}</tr></thead>
          <tbody>{rows.map(({ id, cells }) => <tr key={id}>{cells.map((cell, index) => <td key={columns[index]}>{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>
      : <p className="table-empty">{empty}</p>}
  </details>;
}
