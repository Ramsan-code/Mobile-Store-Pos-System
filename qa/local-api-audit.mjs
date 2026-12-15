import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const origin = 'http://127.0.0.1:4188';
const cases = [
  ['API01', '/api/atlas', 'GET', origin, 405, 'method'],
  ['API02', '/api/atlas', 'POST', undefined, 403, 'origin'],
  ['API03', '/api/atlas', 'POST', origin, 503, 'configuration'],
  ['API04', '/api/cloudinary', 'POST', origin, 503, 'unconfigured'],
];
const results = [];
for (const [id, endpoint, method, requestOrigin, expectedStatus, expectedError] of cases) {
  const started = performance.now();
  const response = await fetch(origin + endpoint, { method, headers: requestOrigin ? { origin: requestOrigin } : {} });
  const { error } = await response.json();
  results.push({ id, endpoint, method, expectedStatus, expectedError, receivedStatus: response.status, receivedError: error,
    timeMs: Math.round(performance.now() - started),
    status: response.status === expectedStatus && error === expectedError ? 'PASS' : 'FAIL' });
}
const report = process.env.POS_QA_REPORT || 'QA_REPORTS';
await mkdir(path.join(report, 'test-results'), { recursive: true });
await writeFile(path.join(report, 'test-results', 'localhost-api.json'), JSON.stringify(results, null, 2) + '\n');
if (results.some(({ status }) => status === 'FAIL')) process.exitCode = 1;
