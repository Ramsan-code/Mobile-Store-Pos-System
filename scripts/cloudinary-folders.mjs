import { cloudinaryAssetFolders, cloudinaryDiagnosticFolder as testFolder } from '../shared/cloudinary-folders.mjs';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';
import { loadEnv } from 'vite';

const destinations = Object.values(cloudinaryAssetFolders);
const targets = [...destinations, testFolder];
const paths = [...new Set(targets.flatMap((path) => {
  const parts = path.split('/');
  return parts.map((_, index) => parts.slice(0, index + 1).join('/'));
}))];
const role = (name) => 'cld::role::folder::' + name;
const knownRoles = new Set(['viewer','distributor','contributor','editor','manager'].map(role));

class AdminError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

function client(cloud, key, secret, send, onResponse) {
  return async (path, method = 'GET', data) => {
    let response;
    try {
      response = await send('https://api.cloudinary.com/v1_1/' + cloud + path, {
        method, redirect: 'error', signal: AbortSignal.timeout(12000),
        headers: {
          Authorization: 'Basic ' + Buffer.from(key + ':' + secret).toString('base64'),
          ...(data ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(data ? { body: JSON.stringify(data) } : {}),
      });
    } catch { throw new AdminError('Cloudinary request failed or timed out.'); }
    onResponse?.(response.status);
    if (!response.ok) {
      await response.body?.cancel();
      throw new AdminError('Cloudinary rejected the request.', response.status);
    }
    try { return await response.json(); }
    catch { throw new AdminError('Cloudinary returned an unexpected response.'); }
  };
}

async function listFolders(api, parent) {
  const folders = [];
  const cursors = new Set();
  let cursor;
  do {
    const query = new URLSearchParams({ max_results: '100' });
    if (cursor) query.set('next_cursor', cursor);
    const page = await api('/folders' + (parent ? '/' + encodeURIComponent(parent) : '') + '?' + query);
    if (!Array.isArray(page.folders)) throw new AdminError('Cloudinary returned an invalid folder listing.');
    folders.push(...page.folders);
    cursor = page.next_cursor;
    if (cursor && cursors.has(cursor)) throw new AdminError('Cloudinary repeated a folder listing cursor.');
    cursors.add(cursor);
  } while (cursor);
  return folders;
}

function roleRows(body) {
  if (!Array.isArray(body.shared_with)) throw new AdminError('Cloudinary role listing could not be interpreted.');
  return body.shared_with;
}

function principalRoles(rows, key) {
  return rows.filter((row) => row.type === 'apiKey' && typeof row.id === 'string' && row.id === key)
    .flatMap((row) => Array.isArray(row.roles) ? row.roles : [])
    .filter((item) => typeof item?.id === 'string');
}

function satisfiesRole(rows, target) {
  return principalRoles(rows,target.key).some(({id,inherited}) =>
    target.role === role('manager') ? id === target.role && inherited === false
      : [role('contributor'), role('editor'), role('manager')].includes(id));
}

const fingerprint = (key) => createHash('sha256').update(key).digest('hex').slice(0,16);

function required(value) { return typeof value === 'string' && value.trim() && !value.startsWith('your_'); }

// Accept only an explicit Manager grant on the disposable folder as cleanup proof.
export async function verifyDiagnosticCleanup(env, send = fetch) {
  const { CLOUDINARY_CLOUD_NAME:cloud, CLOUDINARY_API_KEY:key, CLOUDINARY_API_SECRET:secret } = env;
  if (!/^[A-Za-z0-9_-]+$/.test(cloud ?? '') || !required(key) || !required(secret)) return false;
  try {
    const api = client(cloud,key,secret,send);
    const parent = testFolder.slice(0,testFolder.lastIndexOf('/'));
    const folder = (await listFolders(api,parent)).find((item) => item.path === testFolder);
    if (!/^[A-Za-z0-9_-]+$/.test(folder?.external_id ?? '')) return false;
    const rows = roleRows(await api('/folder_operations/invite/' + encodeURIComponent(folder.external_id)));
    return rows.some((row) => row.type === 'apiKey' && row.id === key &&
      row.roles?.some((entry) => entry.id === role('manager') && entry.inherited === false));
  } catch { return false; }
}

export async function auditFolders({ cloud, application, administrator, diagnostic, apply = false, send = fetch, log = console.log }) {
  if (!/^[A-Za-z0-9_-]+$/.test(cloud ?? '') || !required(application?.key) || !required(application?.secret)) {
    throw new AdminError('Configure the application Cloudinary environment and key in the ignored POS environment file.');
  }
  if (administrator && (!required(administrator.key) || !required(administrator.secret) || administrator.key === application.key ||
      administrator.cloud !== cloud)) throw new AdminError('Use a distinct administrator key explicitly scoped to the same Cloudinary environment.');
  if (diagnostic && (!required(diagnostic.key) || !required(diagnostic.secret) || diagnostic.cloud !== cloud ||
      [application.key, administrator?.key].includes(diagnostic.key))) throw new AdminError('Use a separate diagnostic key for the same Cloudinary environment.');
  if (apply && !administrator) throw new AdminError('Applying changes requires separate administrator credentials.');
  const appApi = client(cloud, application.key, application.secret, send);
  if (administrator) await appApi('/resources/image/upload?max_results=1');
  let httpStatus;
  const api = client(cloud,administrator?.key ?? application.key,administrator?.secret ?? application.secret,send,
    (status) => { httpStatus = status; });
  log('Target application key fingerprint: ' + fingerprint(application.key));
  if (administrator) log('Readback administrator key fingerprint: ' + fingerprint(administrator.key));
  const config = await api('/config?settings=true');
  const mode = config.settings?.folder_mode ?? config.folder_mode;
  if (mode !== 'dynamic') throw new AdminError('The configured environment did not confirm dynamic folder mode.');
  const rootFolders = await listFolders(api);
  log('Mode: ' + (apply ? 'apply' : 'read-only') + ' | visible root folders: ' + rootFolders.length);
  if (!apply) for (const f of rootFolders) {
    if (typeof f.path === 'string') log('Root folder: ' + JSON.stringify(f.path));
  }
  const visible = new Map();
  const children = new Map([['',rootFolders]]);
  for (const path of paths) {
    const parent = path.includes('/') ? path.slice(0,path.lastIndexOf('/')) : '';
    if (parent && !visible.has(parent)) continue;
    if (!children.has(parent)) {
      try { children.set(parent, await listFolders(api,parent)); }
      catch (error) {
        if (![403,404].includes(error.status) || apply) throw error;
        children.set(parent,[]);
        log(parent + ': child listing unavailable (HTTP ' + error.status + ')');
      }
    }
    const folder = children.get(parent).find((item) => item.path === path);
    if (folder) visible.set(path,folder);
    else {
      const differentCase = children.get(parent).find((item) => item.path?.toLowerCase() === path.toLowerCase());
      if (differentCase) log(path + ': visible with different capitalization: ' + differentCase.path);
    }
  }
  const changes = [];
  for (const path of paths) {
    const folder = visible.get(path);
    if (!folder) {
      log(path + ': not visible to the selected key (absence unconfirmed)');
      if (apply) throw new AdminError('Every required existing folder must be visible before applying roles.');
      continue;
    }
    const externalId = folder.external_id;
    if (typeof externalId !== 'string' || !/^[A-Za-z0-9_-]+$/.test(externalId)) {
      if (apply) throw new AdminError('Cloudinary did not return a valid folder external ID.');
      log(path + ': visible, external ID unavailable');
      continue;
    }
    const endpoint = '/folder_operations/invite/' + encodeURIComponent(externalId);
    let rows;
    try { rows = roleRows(await api(endpoint)); }
    catch (error) {
      if (apply) throw error;
      log(path + ': external ID ' + externalId + ', role listing unavailable' + (error.status ? ' (HTTP ' + error.status + ')' : ''));
      continue;
    }
    const describe = (key) => principalRoles(rows,key).map(({id,inherited}) =>
      (knownRoles.has(id) ? id : 'custom role') +
      (inherited === true ? ' (inherited)' : inherited === false ? ' (direct)' : ' (inheritance unspecified)'))
      .join(', ') || 'no matching assignment visible';
    log(path + ': external ID ' + externalId + ', readback HTTP ' + httpStatus + ', visible principals ' + rows.length +
      ', application ' + describe(application.key) + (administrator ? ', administrator ' + describe(administrator.key) : '') +
      (diagnostic ? ', diagnostic ' + describe(diagnostic.key) : ''));
    const target = destinations.includes(path) ? { key:application.key, role:role('contributor') }
      : path === testFolder && diagnostic ? { key:diagnostic.key, role:role('manager') } : null;
    if (!target || satisfiesRole(rows,target)) continue;
    log('Planned: ' + target.role + ' on ' + path);
    changes.push({endpoint, target, path});
  }
  if (apply) for (const {endpoint, target, path} of changes) {
    const response = await api(endpoint,'POST',{ principal:{ id:target.key, type:'apiKey' }, operation:'add', roles:[target.role] });
    log(path + ': assignment HTTP ' + httpStatus + ', success=' + (response?.success === true));
    const rows = roleRows(await api(endpoint));
    const verified = satisfiesRole(rows,target);
    log(path + ': assignment readback HTTP ' + httpStatus + ', target role visible=' + verified);
    if (response?.success !== true || !verified) {
      throw new AdminError('Cloudinary did not confirm the assignment and readback. Review the folder before retrying.');
    }
    log('Verified: ' + target.role + ' on ' + path);
  }
  if (!diagnostic) log('No diagnostic key configured. Test-folder cleanup permission is outside this run.');
}

export function readProtected(file) {
  const stat = lstatSync(file);
  if (!stat.isFile() || (stat.mode & 0o077) !== 0 || (process.getuid && stat.uid !== process.getuid())) {
    throw new AdminError('The administrator file must be a regular file owned by you with mode 600.');
  }
  return parseEnv(readFileSync(file,'utf8'));
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const flags = ['--admin-env=', '--diagnostic-env='];
  if (args.some((arg) => arg !== '--apply' && !flags.some((flag) => arg.startsWith(flag))) ||
      flags.some((flag) => args.filter((arg) => arg.startsWith(flag)).length > 1)) {
    throw new AdminError('Usage: node scripts/cloudinary-folders.mjs [--admin-env=/secure/path.env] [--diagnostic-env=/secure/path.env] [--apply]');
  }
  const [adminFile, diagnosticFile] = flags.map((flag) => args.find((arg) => arg.startsWith(flag))?.slice(flag.length));
  const env = loadEnv('development',process.cwd(),'CLOUDINARY_');
  const source = resolve('.env');
  const base = existsSync(source) ? parseEnv(readFileSync(source,'utf8')) : {};
  const fields = ['CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET'];
  const mismatches = fields.filter((field) => env[field] !== base[field]);
  const shell = fields.filter((field) => Object.hasOwn(process.env,field));
  console.log('Project .env application key fingerprint: ' + (base.CLOUDINARY_API_KEY ? fingerprint(base.CLOUDINARY_API_KEY) : 'unavailable'));
  console.log('Application values differing from .env: ' + (mismatches.join(', ') || 'none'));
  console.log('Application values set in shell: ' + (shell.join(', ') || 'none'));
  if (apply && mismatches.length) throw new AdminError('The effective Cloudinary configuration differs from .env. Resolve overrides before applying.');

  const extra = adminFile ? readProtected(adminFile) : process.env.CLOUDINARY_ADMIN_API_KEY ? process.env : undefined;
  const test = diagnosticFile ? readProtected(diagnosticFile) : process.env.CLOUDINARY_DIAGNOSTIC_API_KEY ? process.env : undefined;
  await auditFolders({
    cloud:env.CLOUDINARY_CLOUD_NAME,
    application:{key:env.CLOUDINARY_API_KEY, secret:env.CLOUDINARY_API_SECRET},
    administrator:extra && {cloud:extra.CLOUDINARY_ADMIN_CLOUD_NAME,key:extra.CLOUDINARY_ADMIN_API_KEY,secret:extra.CLOUDINARY_ADMIN_API_SECRET},
    diagnostic:test && {
      cloud:test.CLOUDINARY_DIAGNOSTIC_CLOUD_NAME,key:test.CLOUDINARY_DIAGNOSTIC_API_KEY,secret:test.CLOUDINARY_DIAGNOSTIC_API_SECRET,
    },
    apply,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    const message = error instanceof AdminError ? error.message + (error.status ? ' HTTP ' + error.status : '')
      : 'Could not read configuration or complete the folder audit.';
    console.error(message);
    process.exitCode = 1;
  });
}
