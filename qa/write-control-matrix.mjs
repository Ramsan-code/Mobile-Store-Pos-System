import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const report = process.env.POS_QA_REPORT || 'QA_REPORTS/headed';
const input = process.argv[2] || path.join(report, 'test-results', 'interaction-controls.json');
const target = path.join(report, 'CONTROL_MATRIX.md');
const audit = JSON.parse(await readFile(input, 'utf8'));
const counts = Object.fromEntries(['PASS', 'FAIL', 'BLOCKED', 'NOT TESTED'].map((status) =>
  [status, audit.rows.filter((row) => row.result === status).length]));
const clean = (value) => String(value ?? '').replace(/\x1b\[[0-9;]*m/g, '')
  .replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ').replace(/ +/g, ' ').trim();
const tableRow = (...columns) => '| ' + columns.map(clean).join(' | ') + ' |';
const out = [
  '# Single-worker browser control execution',
  '',
  `Chromium ${audit.browser}, ${audit.headed ? 'headed' : 'headless'}, ${audit.workers} serial worker. ${audit.rows.length} individual control records. ${counts.PASS} PASS, ${counts.FAIL} FAIL, ${counts.BLOCKED} BLOCKED, ${counts['NOT TESTED']} NOT TESTED.`,
  '',
  'A control PASS records the asserted navigation, selected value, displayed dialog or control response described in that row. Full workflow expectations are tracked in the scripted suite. BLOCKED identifies a disabled state or dependency. NOT TESTED also covers clicks without an independently verified outcome. The evidence JSON preserves network and console details for each action.',
  '',
  `[Per-control browser records](${path.relative(report, input).split(path.sep).join('/')})`,
  '',
  tableRow('ID', 'Page', 'State', 'Control', 'Status', 'Observed outcome', 'Requests / responses', 'Console / request failures', 'Screenshot'),
  '|---|---|---|---|---|---|---|---|---|',
];
for (const row of audit.rows) {
  out.push(tableRow(row.id, row.route, row.state, row.control.label || `(${row.control.tag} #${row.control.index})`, row.result,
    row.detail, row.events ? row.events.requests.length + ' / ' + row.events.responses.length : '—',
    row.events ? row.events.console.length + ' / ' + row.events.failedRequests.length : '—',
    row.evidence || (row.result === 'FAIL' && row.screenshot !== false ? `[Capture](screenshots/${row.id}.png)` : '')));
}
await writeFile(target, out.join('\n') + '\n');
console.log(JSON.stringify({ rows: audit.rows.length, pages: audit.pages.length, ...counts }));
