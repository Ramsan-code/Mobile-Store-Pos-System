import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { MongoServerSelectionError } from 'mongodb';
import { atlasHandler } from '../atlas/handler.mjs';
import { cloudinaryHandler } from '../cloudinary.mjs';
import { canVisit } from '../../shared/permissions.mjs';
import { accountsAction, initializeOwner } from './accounts.mjs';
import { authorizedUpdate, visibleWorkspace } from './access.mjs';
import { collections, validateUpdate } from '../atlas/schema.mjs';

const seed = JSON.parse(readFileSync(new URL('../../src/data/db.json', import.meta.url), 'utf8'));
const env = { POS_AUTH_MODE: 'firebase', POS_ALLOWED_ORIGIN: 'https://pos.example.test' };
const cashier = { _id: 'staff', shopId: 'shop', role: 'cashier', status: 'active' };

function identityFor(profile = cashier) {
  const users = { findOne: vi.fn(async () => profile) };
  const db = { collection: vi.fn(() => users) };
  const verifyIdToken = vi.fn(async () => ({
    uid: profile?._id ?? 'unknown', role: 'admin', auth_time: 1700000000, email_verified: true,
  }));
  return { getAdmin: () => ({ verifyIdToken }), connect: vi.fn(async () => ({ db })), verifyIdToken, users };
}

async function call(handler, headers, body = Buffer.alloc(0)) {
  const req = Object.assign(Readable.from([body]), {
    method: 'POST', headers: { origin: env.POS_ALLOWED_ORIGIN, authorization: 'Bearer synthetic.test.token', ...headers },
    socket: { remoteAddress: '198.51.100.20' },
  });
  const res = { writeHead(status) { this.status = status; }, end(raw) { this.json = JSON.parse(raw); } };
  await handler(req, res);
  return res;
}

describe('Hosted Firebase boundary', () => {
  it('returns a sanitized Atlas connection error during verified session initialization', async () => {
    const identity = identityFor();
    identity.connect.mockRejectedValue(new MongoServerSelectionError('private cluster details', {}));
    const result = await call(atlasHandler(env, { identity }), { 'x-atlas-action': 'account:session' });
    expect(result.status).toBe(503);
    expect(result.json).toEqual({ error: 'atlas_unavailable' });
  });

  it('rejects cross-origin and missing tokens before calling Firebase or MongoDB', async () => {
    const identity = identityFor();
    const handler = atlasHandler(env, { identity });
    expect((await call(handler, { origin: 'https://other.example.test' })).status).toBe(403);
    expect((await call(handler, { authorization: '' })).status).toBe(401);
    expect(identity.verifyIdToken).not.toHaveBeenCalled();
    expect(identity.connect).not.toHaveBeenCalled();
  });

  it.each([
    ['auth/invalid-id-token', 401], ['auth/id-token-expired', 401], ['auth/id-token-revoked', 401],
    ['auth/user-disabled', 403], ['auth/internal-error', 503],
  ])('handles %s without connecting to Atlas', async (code, status) => {
    const identity = identityFor();
    identity.verifyIdToken.mockRejectedValue({ code });
    expect((await call(atlasHandler(env, { identity }), {})).status).toBe(status);
    expect(identity.verifyIdToken).toHaveBeenCalledWith('synthetic.test.token', true);
    expect(identity.connect).not.toHaveBeenCalled();
  });

  it('uses the profile role instead of the token claim and blocks unknown and disabled accounts', async () => {
    const identity = identityFor();
    const handler = atlasHandler(env, { identity });
    expect((await call(handler, { 'x-atlas-action': 'backup', 'x-role': 'admin' })).status).toBe(403);
    expect((await call(handler, { 'x-atlas-action': 'account:create' })).status).toBe(403);
    expect((await call(handler, { 'x-atlas-action': 'read', 'x-pos-expected-role': 'manager' })).json.error).toBe('profile_changed');
    expect(identity.users.findOne).toHaveBeenCalledWith({ _id: cashier._id, shopId: 'shop' });
    expect((await call(atlasHandler(env, { identity: identityFor(null) }), {})).status).toBe(403);
    expect((await call(atlasHandler(env, { identity: identityFor(null) }), { 'x-atlas-action': 'account:session' })).json.error).toBe('account_unlinked');
    expect((await call(atlasHandler(env, { identity: identityFor({ ...cashier, status: 'disabled' }) }), {})).json.error).toBe('account_disabled');
  });

  it('returns a cloud scope only with an Owner backup snapshot and audits snapshot issuance', async () => {
    const owner = { ...cashier, role: 'admin' };
    const identity = identityFor(owner);
    const audit = vi.fn();
    const settings = { findOne: async () => ({ schemaVersion: seed.schemaVersion, revision: seed.revision, settings: seed.settings }) };
    const empty = { findOne: async () => null, find: () => ({ sort: () => ({ toArray: async () => [] }) }) };
    const db = { collection: (name) => ({
      auth_profiles: identity.users, shop_settings: settings, auth_audit: { insertOne: audit },
    }[name] ?? empty) };
    const session = { withTransaction: (fn) => fn() };
    identity.connect.mockResolvedValue({ db, client: { withSession: (fn) => fn(session) } });
    const handler = atlasHandler({ ...env, CLOUDINARY_CLOUD_NAME: 'qa-pos', CLOUDINARY_API_SECRET: 'secret-fixture' }, { identity });
    const result = await call(handler, { 'x-atlas-action': 'backup' });
    expect(result.status).toBe(200);
    expect(result.json).toMatchObject({ schemaVersion: seed.schemaVersion, backupMediaCloud: 'qa-pos' });
    expect(JSON.stringify(result.json)).not.toContain('secret-fixture');
    expect(audit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ action: 'backup_snapshot_issued', actor: owner._id }), { session });
    expect((await call(handler, { 'x-atlas-action': 'read' })).json).not.toHaveProperty('backupMediaCloud');
  });

  it.each([false, undefined])('denies Atlas and Cloudinary when email_verified is %s', async (email_verified) => {
    const identity = identityFor({ ...cashier, role: 'admin' });
    identity.verifyIdToken.mockResolvedValue({ uid: cashier._id, email_verified });
    const fetchUpload = vi.fn();
    const atlas = atlasHandler(env, { identity });
    for (const action of ['account:session', 'read', 'save', 'checkout']) {
      const result = await call(atlas, { 'x-atlas-action': action });
      expect(result.status).toBe(403);
      expect(result.json.error).toBe('email_unverified');
    }
    const cloud = await call(cloudinaryHandler(env, { identity, fetchUpload }), {
      'x-media-action': 'upload', 'x-media-purpose': 'product',
    });
    expect(cloud.status).toBe(403);
    expect(cloud.json.error).toBe('email_unverified');
    expect(identity.connect).not.toHaveBeenCalled();
    expect(fetchUpload).not.toHaveBeenCalled();
  });

  it('fails closed on an invalid server authentication mode', async () => {
    const invalid = { POS_AUTH_MODE: 'enabled' };
    expect((await call(atlasHandler(invalid, { local: true }), {})).status).toBe(503);
    expect((await call(cloudinaryHandler(invalid, { local: true }), {})).status).toBe(503);
  });

  it('rejects cashier uploads and allows only product uploads for managers', async () => {
    const fetchUpload = vi.fn();
    const upload = { 'x-media-action': 'upload', 'x-media-purpose': 'product' };
    const cloudEnv = { ...env, CLOUDINARY_CLOUD_NAME: 'pos', CLOUDINARY_API_KEY: 'fake', CLOUDINARY_API_SECRET: 'fake' };
    expect((await call(cloudinaryHandler(cloudEnv, { identity: identityFor(), fetchUpload }), upload)).status).toBe(403);
    const identity = identityFor({ ...cashier, role: 'manager' });
    const handler = cloudinaryHandler(cloudEnv, { identity, fetchUpload });
    expect((await call(handler, { ...upload, 'x-media-purpose': 'shop-logo' })).status).toBe(403);
    expect((await call(handler, { ...upload, 'x-media-action': 'delete' })).status).toBe(403);
    expect(fetchUpload).not.toHaveBeenCalled();
    const bytes = Buffer.from([255, 216, 255, 224, 0, 0, 0, 0, 0, 0, 255, 217]);
    const session = { withTransaction: (run) => run() };
    const receipts = { updateOne: vi.fn() };
    const events = { insertOne: vi.fn() };
    identity.connect.mockResolvedValue({
      client: { withSession: (run) => run(session) },
      db: { collection: (name) => ({ auth_profiles: identity.users, cloud_upload_receipts: receipts, auth_audit: events })[name] },
    });
    fetchUpload.mockImplementation(async (_url, { body }) => {
      const public_id = body.get('public_id');
      expect(body.get('asset_folder')).toBe('gunam-mobile/products');
      return Response.json({ public_id, secure_url: 'https://res.cloudinary.com/pos/image/upload/v1/' + public_id + '.jpg' });
    });
    expect((await call(handler, { ...upload, 'content-type': 'image/jpeg', 'content-length': String(bytes.length) }, bytes)).status).toBe(200);
    expect(receipts.updateOne).toHaveBeenCalledOnce();
    expect(events.insertOne).toHaveBeenCalledWith(expect.objectContaining({ actor: cashier._id, action: 'image_uploaded' }), { session });
  });
});

describe('Authenticated reload save', () => {
  function workspace(role = 'cashier', initial = seed) {
    const identity = identityFor({ ...cashier, role });
    identity.users.updateOne = vi.fn().mockResolvedValue({matchedCount:1});
    const root = { schemaVersion: initial.schemaVersion, settings: initial.settings, revision: initial.revision };
    const records = Object.fromEntries(Object.entries(collections).map(([key, name]) => [
      name, new Map(initial[key].map((record, order) => [record.id, { record, order }])),
    ]));
    const updateOne = vi.fn(async (filter, update) => {
      expect(filter.revision).toBe(root.revision);
      root.revision += update.$inc.revision;
      root.settings = update.$set.settings;
      return { matchedCount: 1 };
    });
    const bulkWrite = vi.fn(async (name, operations) => {
      for (const operation of operations) {
        const { filter, replacement } = operation.replaceOne;
        records[name].set(filter._id, replacement);
      }
    });
    const audit = vi.fn();
    const db = { collection: (name) => {
      if (name === 'auth_profiles') return identity.users;
      if (name === 'shop_settings') return { findOne: async () => root, updateOne };
      if (name === 'auth_audit') return { insertOne: audit };
      return {
        find: () => ({ sort: () => ({ toArray: async () =>
          [...records[name].values()].sort((a, b) => a.order - b.order) }) }),
        bulkWrite: (operations) => bulkWrite(name, operations),
      };
    } };
    const client = { withSession: (run) => run({ withTransaction: (operation) => operation() }) };
    identity.connect.mockResolvedValue({ db, client });
    const handler = atlasHandler(env, { identity });
    return {
      snapshot: visibleWorkspace(initial, role),
      save: async (value, headers = {}) => {
        if (role === 'admin') return call(handler,{
          'x-atlas-action':'save','content-type':'application/json',...headers,
        },Buffer.isBuffer(value) ? value : Buffer.from(JSON.stringify(value)));
        const raw = Buffer.isBuffer(value);
        const snapshot = raw ? JSON.parse(String(value).replace('1e309','"overflow"')) : value;
        const changes = {};
        for (const key of ['reloads','customers']) {
          const initialRows = new Map(initial[key].map((record) => [record.id,record]));
          changes[key] = snapshot[key].filter((record)=>key === 'reloads' ? !initialRows.has(record.id) :
            JSON.stringify(initialRows.get(record.id)) !== JSON.stringify(record)).map((record)=>({id:record.id,record}));
        }
        let serialized = JSON.stringify({scope:'reloads',revision:snapshot.revision,changes});
        if (raw) serialized = serialized.replace('"overflow"','1e309');
        return call(handler,{'x-atlas-action':'workspace:v1:save','content-type':'application/json',...headers},Buffer.from(serialized));
      },
      updateOne, bulkWrite, audit, identity,
    };
  }

  const reload = {
    id: 'qa-reload', provider: 'Dialog', mobileNumber: '0701234567', amount: 100, providerCost: 90,
    chargedAmount: 120, profit: 30, status: 'Completed', createdAt: '2026-12-16T00:00:00.000Z',
    reference: 'RLD-QA-001', paymentMethod: 'Cash',
  };

  it.each([
    ['zero face value', { amount: 0 }, 'money'],
    ['negative face value', { amount: -1 }, 'reloads'],
    ['negative provider cost', { providerCost: -1, profit: 121 }, 'reloads'],
    ['negative charge', { chargedAmount: -1, profit: -91 }, 'reloads'],
    ['zero charge', { chargedAmount: 0, providerCost: 0, profit: 0 }, 'money'],
    ['missing face value', { amount: undefined }, 'money'],
    ['missing provider cost', { providerCost: undefined }, 'money'],
    ['missing charge', { chargedAmount: undefined }, 'money'],
    ['null face value', { amount: null }, 'money'],
    ['null provider cost', { providerCost: null }, 'money'],
    ['null charge', { chargedAmount: null }, 'money'],
    ['numeric string', { amount: '100' }, 'money'],
    ['boolean cost', { providerCost: false }, 'money'],
    ['non-finite value serialized as null', { chargedAmount: Infinity }, 'money'],
    ['amount above the existing monetary ceiling', { amount: 1_000_000_000_001 }, 'money'],
    ['cost above the existing monetary ceiling', { providerCost: 1_000_000_000_001 }, 'money'],
    ['charge above the existing monetary ceiling', { chargedAmount: 1_000_000_000_001 }, 'money'],
    ['fractional face value', { amount: 100.01 }, 'money'],
    ['fractional cost', { providerCost: 90.25, profit: 29.75 }, 'money'],
    ['fractional charge', { chargedAmount: 120.5, profit: 30.5 }, 'money'],
    ['more than two decimal places', { providerCost: 90.001 }, 'money'],
    ['charge below face value', { chargedAmount: 99, profit: 9 }, 'money'],
    ['provider cost above charge', { providerCost: 121, profit: -1 }, 'money'],
    ['inconsistent submitted margin', { profit: 31 }, 'credit'],
  ])('rejects %s without any database mutation', async (_case, patch, error) => {
    const { snapshot, save, updateOne, bulkWrite, audit } = workspace();
    const customer = snapshot.customers[0];
    const proposedReload = { ...reload, ...patch, paymentMethod: 'Credit', customerId: customer.id };
    const balanceChange = Number.isFinite(proposedReload.chargedAmount) ? Math.max(0, proposedReload.chargedAmount) : 0;
    const result = await save({
      ...snapshot,
      reloads: [...snapshot.reloads, proposedReload],
      customers: [{ ...customer, outstanding: customer.outstanding + balanceChange }, ...snapshot.customers.slice(1)],
    });
    expect(result.status).toBe(422);
    expect(result.json).toEqual({ error });
    expect(updateOne).not.toHaveBeenCalled();
    expect(bulkWrite).not.toHaveBeenCalled();
    expect(audit).not.toHaveBeenCalled();
  });

  it('rejects a JSON number that overflows to infinity without writing', async () => {
    const { snapshot, save, updateOne, bulkWrite, audit } = workspace();
    const submitted = { ...snapshot, reloads: [...snapshot.reloads, { ...reload, amount: 'overflow' }] };
    const body = Buffer.from(JSON.stringify(submitted).replace('"overflow"', '1e309'));
    const result = await save(body);
    expect(result.status).toBe(422);
    expect(result.json).toEqual({ error: 'money' });
    expect(updateOne).not.toHaveBeenCalled();
    expect(bulkWrite).not.toHaveBeenCalled();
    expect(audit).not.toHaveBeenCalled();
  });

  it.each([
    ['cashier', { providerCost: 0, profit: 120 }],
    ['manager', { providerCost: 120, profit: 0 }],
    ['admin', {}],
  ])('saves a valid reload as %s and rejects duplicate submissions', async (role, patch) => {
    const { snapshot, save, updateOne, audit } = workspace(role);
    const submitted = { ...snapshot, reloads: [...snapshot.reloads, { ...reload, ...patch }] };
    const accepted = await save(submitted);
    expect(accepted.status).toBe(200);
    if (role === 'admin') expect(accepted.json.reloads.at(-1)).toMatchObject({ ...reload,...patch });
    else expect(accepted.json).toEqual({revision:snapshot.revision+1});
    const replay = await save(submitted);
    expect(replay.json).toEqual({ error: 'conflict' });
    expect(replay.status).toBe(409);
    const duplicate = await save({ ...snapshot, revision:accepted.json.revision, reloads: [...snapshot.reloads,{ ...reload,...patch },{ ...reload,...patch }] });
    expect(duplicate.json).toEqual({ error: role === 'admin' ? 'reloads' : role === 'cashier' ? 'forbidden' : 'invalid' });
    expect(duplicate.status).toBe(role === 'cashier' ? 403 : 422);
    expect(updateOne).toHaveBeenCalledOnce();
    expect(audit).toHaveBeenCalledOnce();
  });

  it('records the correct credit balance and preserves unrelated ledgers', async () => {
    const { snapshot, save } = workspace('admin');
    const customer = snapshot.customers[0];
    const result = await save({
      ...snapshot,
      reloads: [...snapshot.reloads, { ...reload, paymentMethod: 'Credit', customerId: customer.id }],
      customers: [{ ...customer, outstanding: customer.outstanding + 120 }, ...snapshot.customers.slice(1)],
    });
    expect(result.status).toBe(200);
    expect(result.json.customers[0].outstanding).toBe(customer.outstanding + 120);
    for (const key of ['sales', 'payments', 'products', 'stockMovements', 'expenses', 'incomes', 'salaryPayments']) {
      expect(result.json[key]).toEqual(snapshot[key]);
    }
  });

  it('keeps historical reload amounts readable and allows a new valid reload', async () => {
    const historical = { ...reload, id: 'old', amount: 100.5 };
    const { snapshot, save } = workspace('admin', { ...seed, reloads: [historical] });
    const result = await save({ ...snapshot, reloads: [historical, reload] });
    expect(result.status).toBe(200);
    expect(result.json.reloads).toEqual([historical, reload]);
  });

  it('rejects an unauthorized save without starting a workspace transaction', async () => {
    const { identity, snapshot, save, updateOne, bulkWrite, audit } = workspace();
    const result = await save({ ...snapshot, reloads: [reload] }, { authorization: '' });
    expect(result.status).toBe(401);
    expect(result.json).toEqual({ error: 'unauthorized' });
    expect(identity.connect).not.toHaveBeenCalled();
    expect(updateOne).not.toHaveBeenCalled();
    expect(bulkWrite).not.toHaveBeenCalled();
    expect(audit).not.toHaveBeenCalled();
  });
});

describe('Workspace permissions', () => {
  it('blocks direct cashier management routes and hides sensitive fields', () => {
    expect(canVisit('cashier', '/POS/')).toBe(true);
    for (const path of ['/', '/products', '/customers', '/finance/', '/employees', '/reports', '/backup', '/users']) {
      expect(canVisit('cashier', path)).toBe(false);
    }
    expect(canVisit('manager', '/reports')).toBe(true);
    expect(canVisit('manager', '/users')).toBe(false);
    const view = visibleWorkspace({ ...seed, sales: [{ items: [{ unitCost: 500, unitPrice: 800 }] }] }, 'cashier');
    for (const key of ['employees', 'salaryPayments', 'expenses', 'payments', 'users', 'auditLogs']) expect(view[key]).toEqual([]);
    expect(view.products[0].costPrice).toBe(0);
    expect(view.sales[0].items[0]).toEqual({ unitPrice: 800 });
  });

  it('preserves hidden records and existing repair costs when a cashier registers a job', async () => {
    const view = visibleWorkspace(seed, 'cashier');
    view.repairs = [{ ...view.repairs[0], id: 'new-repair', ticketNumber: 'NEW', status: 'Received' }, ...view.repairs];
    const { next } = await authorizedUpdate(seed, view, cashier);
    expect(next.repairs[1]).toEqual(seed.repairs[0]);
    expect(next.employees).toEqual(seed.employees);
    expect(() => validateUpdate(seed, next)).not.toThrow();
    view.repairs[1].charge += 50;
    await expect(authorizedUpdate(seed, view, cashier)).rejects.toMatchObject({ status: 403 });
  });

  it('blocks changing restricted sections, cashiers inflating credit, and forged cloud references', async () => {
    const view = visibleWorkspace(seed, 'cashier');
    await expect(authorizedUpdate(seed, { ...view, expenses: seed.expenses }, cashier)).rejects.toMatchObject({ status: 403 });
    await expect(authorizedUpdate(seed, { ...view, settings: { ...view.settings, shopName: 'Other' } }, cashier)).rejects.toMatchObject({ status: 403 });
    const customers = view.customers.map((row, index) => index === 0 ? { ...row, outstanding: row.outstanding + 10 } : row);
    const rolling = await authorizedUpdate(seed, { ...view, customers }, cashier);
    expect(() => validateUpdate(seed, rolling.next)).toThrow('credit');
    const manager = { ...cashier, role: 'manager' };
    const managerView = visibleWorkspace(seed, 'manager');
    const rejectReceipt = vi.fn(async () => { throw new Error('missing receipt'); });
    const media = [...managerView.media, { id: 'new-image', purpose: 'product', storageProvider: 'hybrid' }];
    await expect(authorizedUpdate(seed, { ...managerView, media }, manager, rejectReceipt)).rejects.toThrow('missing receipt');
    expect(rejectReceipt).toHaveBeenCalledOnce();
  });
});

describe('Owner bootstrap and staff management', () => {
  it('requires verified email/password and guards the owner from employee actions', async () => {
    const auth = { getUserByEmail: vi.fn(async () => ({ emailVerified: false })), updateUser: vi.fn() };
    await expect(initializeOwner({ auth }, 'owner@example.test', 'Owner')).rejects.toMatchObject({ code: 'owner_identity' });
    const owner = { ...cashier, role: 'admin' };
    const db = { collection: () => ({ findOne: async () => owner }) };
    for (const action of ['disable', 'edit', 'activate', 'reset', 'remove']) {
      await expect(accountsAction(action, { uid: owner._id }, { profile: owner, auth, db })).rejects.toMatchObject({ status: 403 });
    }
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it('creates a disabled Firebase identity and stores the profile without a password', async () => {
    const owner = { ...cashier, _id: 'owner', role: 'admin' };
    const auth = { createUser: vi.fn(async () => ({ uid: 'employee' })) };
    const insertOne = vi.fn();
    const db = { collection: () => ({ insertOne }) };
    const session = { withTransaction: (run) => run() };
    const client = { withSession: (run) => run(session) };
    await accountsAction('create', { role: 'cashier', fullName: 'Employee', email: 'STAFF@example.test' }, { profile: owner, auth, db, client });
    expect(auth.createUser).toHaveBeenCalledWith(expect.objectContaining({ email: 'staff@example.test', disabled: true, password: expect.any(String) }));
    expect(insertOne.mock.calls[0][0]).toMatchObject({ _id: 'employee', role: 'cashier', status: 'disabled' });
    expect(insertOne.mock.calls[0][0]).not.toHaveProperty('password');
    expect(insertOne.mock.calls[1][0]).toMatchObject({ action: 'account_created', actor: 'owner' });
  });
});

it('records a successful verified owner bootstrap in one transaction', async () => {
  const user = { uid: 'owner', email: 'OWNER@example.test', emailVerified: true, providerData: [{ providerId: 'password' }] };
  const documents = new Map();
  const db = { collection: (name) => ({
    createIndex: vi.fn(),
    insertOne: vi.fn(async (row) => {
      if (documents.has(name)) throw Object.assign(new Error('duplicate'), { code: 11000 });
      documents.set(name, row);
    }),
  }) };
  const auth = { getUserByEmail: async () => user };
  const client = { withSession: (run) => run({ withTransaction: (operation) => operation() }) };
  await initializeOwner({ auth, db, client }, user.email, 'Owner');
  expect(documents.get('auth_setup')).toMatchObject({ _id: 'shop' });
  expect(documents.get('auth_profiles')).toMatchObject({ _id: 'owner', email: 'owner@example.test', role: 'admin', status: 'active' });
  await expect(initializeOwner({ auth, db, client }, user.email, 'Owner')).rejects.toMatchObject({ code: 11000 });
});

it('fences disabled staff before provider operations and grants access only after activation completes', async () => {
  const target = { ...cashier };
  const owner = { ...cashier, _id: 'owner', role: 'admin' };
  const events = [];
  const profiles = {
    findOne: async () => target,
    updateOne: async (_query, update) => {
      Object.assign(target, update.$set);
      if (update.$unset) delete target.lifecycleOperation;
      return { matchedCount: 1 };
    },
  };
  const db = { collection: (name) => name === 'auth_profiles' ? profiles : { insertOne: (event) => events.push(event) } };
  const auth = {
    updateUser: vi.fn(async () => { expect(target.status).toBe('disabled'); }),
    revokeRefreshTokens: vi.fn(async () => { expect(target.status).toBe('disabled'); }),
  };
  const client = { withSession: (run) => run({ withTransaction: (operation) => operation() }) };
  const context = { profile: owner, auth, db, client };
  await accountsAction('disable', { uid: target._id }, context);
  expect(target.status).toBe('disabled');
  expect(auth.updateUser).toHaveBeenLastCalledWith(target._id, { disabled: true });
  await accountsAction('activate', { uid: target._id }, context);
  expect(target.status).toBe('active');
  expect(auth.updateUser).toHaveBeenLastCalledWith(target._id, { disabled: false });
  expect(events.map((event) => event.action)).toEqual(['account_disabled', 'account_activated']);
});
