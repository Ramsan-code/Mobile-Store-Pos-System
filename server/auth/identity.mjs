import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { AtlasError, connectAtlas } from '../atlas/connection.mjs';
import { accessVersion, effectiveGrants, hasAccess } from '../../shared/employee-access.mjs';
import { permits, roles } from '../../shared/permissions.mjs';

export function adminAuth(env) {
  const { FIREBASE_PROJECT_ID: projectId, FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_PRIVATE_KEY: key } = env;
  if (!projectId || !clientEmail || !key || process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new AtlasError(503, 'configuration');
  const name = 'pos-' + projectId;
  const app = getApps().find((entry) => entry.name === name) ?? initializeApp({
    projectId, credential: cert({ projectId, clientEmail, privateKey: key.replace(/\\n/g, '\n') }),
  }, name);
  return getAuth(app);
}

const rejectedTokens = new Set([
  'auth/argument-error', 'auth/invalid-argument', 'auth/invalid-id-token', 'auth/id-token-expired',
  'auth/id-token-revoked', 'auth/user-not-found',
]);

export function requirePermission(profile, permission) {
  if (!permits(profile.role, permission)) throw new AtlasError(403, 'forbidden');
}

export function requireAccess(profile, permission) {
  if (!hasAccess(profile, permission)) throw new AtlasError(403, 'forbidden');
}

export function requestProfile(env, { getAdmin = () => adminAuth(env), connect = () => connectAtlas(env) } = {}) {
  return async (req) => {
    const token = /^Bearer ([\w.-]{1,8192})$/.exec(req.headers.authorization ?? '')?.[1];
    if (!token) throw new AtlasError(401, 'unauthorized');
    const auth = getAdmin();
    let identity;
    try { identity = await auth.verifyIdToken(token, true); }
    catch (error) {
      if (error.code === 'auth/user-disabled') throw new AtlasError(403, 'account_disabled');
      if (rejectedTokens.has(error.code)) throw new AtlasError(401, 'unauthorized');
      throw new AtlasError(503, 'identity_unavailable');
    }
    if (identity.email_verified !== true) throw new AtlasError(403, 'email_unverified');
    const { db, client } = await connect();
    const profile = await db.collection('auth_profiles').findOne({ _id: identity.uid, shopId: 'shop' });
    if (!profile && req.headers['x-atlas-action'] === 'account:session') {
      throw new AtlasError(403, 'account_unlinked');
    }
    if (!profile || !Object.hasOwn(roles, profile.role)) throw new AtlasError(403, 'forbidden');
    if (profile.status !== 'active') throw new AtlasError(403, 'account_disabled');
    return { identity, profile, auth, db, client };
  };
}

export function verifyOrigin(req, env, local) {
  const host = req.headers.host ?? '';
  const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket?.remoteAddress);
  const localOrigin = local && loopback && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) ? 'http://' + host : null;
  let hostedOrigin;
  try {
    const url = new URL(env.POS_ALLOWED_ORIGIN);
    if (url.protocol === 'https:' && url.origin === env.POS_ALLOWED_ORIGIN) hostedOrigin = url.origin;
  } catch { /* Hosted requests need an explicit HTTPS origin. */ }
  if (!req.headers.origin || req.headers.origin !== (local ? localOrigin : hostedOrigin)) throw new AtlasError(403, 'origin');
}

export function publicProfile(profile) {
  const { _id: firebaseUid, fullName, email, phoneNumber, employeeId, role, status, createdAt, updatedAt, lastLoginAt } = profile;
  return { firebaseUid, fullName, email, phoneNumber, employeeId, role, status, createdAt, updatedAt, lastLoginAt, permissions: effectiveGrants(profile),
    permissionVersion: accessVersion(profile), permissionMode: role === 'admin' ? 'protected' : Object.hasOwn(profile, 'access') ? 'explicit' : 'legacy',
    permissionsUpdatedAt: profile.access?.updatedAt, discountPolicy: profile.discountPolicy };
}
