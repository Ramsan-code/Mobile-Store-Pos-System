import { randomBytes } from 'node:crypto';
import { AtlasError } from '../atlas/connection.mjs';
import { publicProfile, requirePermission } from './identity.mjs';

const profilesName = 'auth_profiles';

export async function ensureAuthIndexes(db) {
  const profiles = db.collection(profilesName);
  await profiles.createIndex({ shopId: 1, email: 1 }, { unique: true });
  await profiles.createIndex({ shopId: 1, employeeId: 1 }, {
    unique: true, partialFilterExpression: { employeeId: { $type: 'string' } },
  });
  await db.collection('auth_audit').createIndex({ shopId: 1, at: -1 });
}

export function recordActivity(db, actor, action, target, session, details) {
  return db.collection('auth_audit').insertOne({ shopId: 'shop', actor, action, target, at: new Date(), ...(details && { details }) }, { session });
}

export async function lookupOwnerIdentity(auth, email) {
  const user = await auth.getUserByEmail(email);
  if (user.email?.toLowerCase() !== email.toLowerCase() || user.disabled ||
      !user.providerData.some((provider) => provider.providerId === 'password')) {
    throw new AtlasError(422, 'owner_identity');
  }
  return user;
}

export async function initializeOwner({ db, client, auth }, email, fullName) {
  const user = await lookupOwnerIdentity(auth, email);
  if (!user.emailVerified) throw new AtlasError(422, 'owner_identity');
  await ensureAuthIndexes(db);
  const now = new Date();
  await client.withSession((session) => session.withTransaction(async () => {
    await db.collection('auth_setup').insertOne({ _id: 'shop', initializedAt: now }, { session });
    await db.collection(profilesName).insertOne({
      _id: user.uid, shopId: 'shop', fullName, email: user.email.toLowerCase(), role: 'admin',
      status: 'active', createdAt: now, updatedAt: now,
    }, { session });
    await recordActivity(db, user.uid, 'owner_initialized', user.uid, session);
  }));
}

const trim = (value, max = 150) => typeof value === 'string' ? value.trim().slice(0, max) : '';

function employeeDetails(input) {
  const fullName = trim(input?.fullName);
  const phoneNumber = trim(input?.phoneNumber, 40);
  const employeeId = trim(input?.employeeId);
  const role = input?.role;
  if (!fullName || !['manager', 'cashier'].includes(role)) throw new AtlasError(422, 'invalid');
  return { fullName, phoneNumber, employeeId, role };
}

export async function accountsAction(action, input, { profile, identity, auth, db, client }, env) {
  const profiles = db.collection(profilesName);
  if (action === 'session') {
    const lastLoginAt = new Date(identity.auth_time * 1000);
    await profiles.updateOne({ _id: profile._id }, { $max: { lastLoginAt } });
    return publicProfile({ ...profile, lastLoginAt });
  }

  requirePermission(profile, 'accounts');
  if (action === 'list') {
    const rows = await profiles.find({ shopId: 'shop' }).sort({ fullName: 1 }).toArray();
    const events = await db.collection('auth_audit').find({ shopId: 'shop' })
      .sort({ at: -1 }).limit(50).project({ _id: 0, actor: 1, action: 1, target: 1, at: 1, details: 1 }).toArray();
    return { profiles: rows.map(publicProfile), events };
  }

  const transaction = (run) => client.withSession((session) => session.withTransaction(() => run(session)));
  if (action === 'create') {
    const { employeeId, ...details } = employeeDetails(input);
    const email = trim(input.email, 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AtlasError(422, 'invalid');
    const user = await auth.createUser({
      email, displayName: details.fullName, password: randomBytes(32).toString('base64url'), disabled: true,
    });
    const now = new Date();
    try {
      await transaction(async (session) => {
        if (employeeId && !await db.collection('employees').findOne({ _id: employeeId }, { session })) throw new AtlasError(422, 'invalid');
        await profiles.insertOne({ _id: user.uid, shopId: 'shop', email, ...details,
          ...(employeeId ? { employeeId } : {}), status: 'disabled', createdAt: now, updatedAt: now }, { session });
        await recordActivity(db, profile._id, 'account_created', user.uid, session);
      });
    } catch (error) {
      // Leave uncertain writes disabled so recovery can never grant unintended access.
      if (error instanceof AtlasError || error.code === 11000) await auth.deleteUser(user.uid).catch(() => {});
      throw error;
    }
    return { ok: true };
  }

  const uid = trim(input?.uid, 128);
  const target = await profiles.findOne({ _id: uid, shopId: 'shop' });
  if (!target || target.role === 'admin') throw new AtlasError(403, 'forbidden');
  const selector = { _id: uid, shopId: 'shop', role: { $in: ['manager', 'cashier'] } };

  if (action === 'edit') {
    const { employeeId, ...details } = employeeDetails(input);
    await transaction(async (session) => {
      const previous = await profiles.findOne(selector, { session });
      if (!previous) throw new AtlasError(403, 'forbidden');
      if (employeeId && !await db.collection('employees').findOne({ _id: employeeId }, { session })) throw new AtlasError(422, 'invalid');
      await profiles.updateOne(selector, {
        $set: { ...details, updatedAt: new Date(), ...(employeeId ? { employeeId } : {}) },
        ...(employeeId ? {} : { $unset: { employeeId: '' } }),
      }, { session });
      await recordActivity(db, profile._id, 'account_edited', uid, session);
      if (previous.role !== details.role) await recordActivity(db, profile._id, 'role_changed', uid, session);
    });
  } else if (action === 'disable' || action === 'activate') {
    // Serialize provider changes using an exclusive, recoverable profile state.
    const operation = randomBytes(16).toString('hex');
    await transaction(async (session) => {
      const change = await profiles.updateOne({ ...selector, lifecycleOperation: { $exists: false },
        ...(action === 'activate' ? { status: 'disabled' } : {}),
      }, { $set: { status: 'disabled', lifecycleOperation: operation, updatedAt: new Date() } }, { session });
      if (!change.matchedCount) throw new AtlasError(409, 'account_busy');
      if (action === 'disable') await recordActivity(db, profile._id, 'account_disabled', uid, session);
    });
    try {
      await auth.updateUser(uid, { disabled: action === 'disable' });
      await auth.revokeRefreshTokens(uid);
      await transaction(async (session) => {
        const result = await profiles.updateOne({ ...selector, lifecycleOperation: operation }, {
          $set: { status: action === 'activate' ? 'active' : 'disabled', updatedAt: new Date() },
          $unset: { lifecycleOperation: '' },
        }, { session });
        if (!result.matchedCount) throw new AtlasError(409, 'account_busy');
        if (action === 'activate') await recordActivity(db, profile._id, 'account_activated', uid, session);
      });
    } finally {
      await profiles.updateOne({ ...selector, lifecycleOperation: operation }, { $unset: { lifecycleOperation: '' } });
    }
  } else if (action === 'reset') {
    if (target.status !== 'active') throw new AtlasError(409, 'account_disabled');
    if (!env.VITE_FIREBASE_API_KEY || env.VITE_FIREBASE_PROJECT_ID !== env.FIREBASE_PROJECT_ID) throw new AtlasError(503, 'configuration');
    const endpoint = new URL('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode');
    endpoint.searchParams.set('key', env.VITE_FIREBASE_API_KEY);
    await recordActivity(db, profile._id, 'password_reset_requested', uid);
    const response = await fetch(endpoint, {
      method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestType: 'PASSWORD_RESET', email: target.email }), signal: AbortSignal.timeout(8000),
    });
    await response.body?.cancel();
    if (!response.ok) throw new AtlasError(503, 'identity_unavailable');
  } else throw new AtlasError(400, 'action');

  return { ok: true };
}
