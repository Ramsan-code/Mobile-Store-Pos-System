import { hasAccess } from '../../shared/employee-access.mjs';

// Change the policy version when the approved financial or authorization scope changes.
export const purchasingPolicy = 'purchasing-v1';
export const acceptanceProject = 'gunam-pos-acceptance-20261215';
export const acceptanceDatabase = 'gunam_pos_acceptance_test';

export function recoveryKeysReady(env) {
  const keys = [env.POS_PURCHASE_PRIVATE_KEY, env.POS_RECOVERY_KEY];
  return keys.every(key => typeof key === 'string' && /^[a-f0-9]{64}$/i.test(key) &&
    !/^(..)\1+$/i.test(key)) && keys[0].toLowerCase() !== keys[1].toLowerCase();
}

export function purchaseWritable(env, profile, { local, testPurchasePosting, identity }) {
  if (identity || testPurchasePosting) return !!identity && local === true &&
    testPurchasePosting === true && !env.VERCEL_ENV;
  if (env.POS_AUTH_MODE !== 'firebase' || env.VITE_POS_AUTH_MODE !== 'firebase' ||
      env.FIREBASE_AUTH_EMULATOR_HOST || !env.FIREBASE_PROJECT_ID ||
      env.FIREBASE_PROJECT_ID !== env.VITE_FIREBASE_PROJECT_ID ||
      profile.shopId !== 'shop' || profile.status !== 'active' || !profile._id ||
      !recoveryKeysReady(env) || !env.MONGODB_DB) return false;
  if (profile.role !== 'admin' && !['purchases.draft','purchases.inspect','supplier-returns.request']
    .some(grant => hasAccess(profile, grant))) return false;

  try {
    const cluster = new URL(env.MONGODB_URI);
    const origin = new URL(env.POS_ALLOWED_ORIGIN);
    if (cluster.protocol !== 'mongodb+srv:' || !cluster.hostname.endsWith('.mongodb.net') ||
        origin.origin !== env.POS_ALLOWED_ORIGIN || env.POS_PURCHASE_TARGET !==
        [origin.origin, env.FIREBASE_PROJECT_ID, cluster.hostname, env.MONGODB_DB].join('|')) return false;
    if (local) return !env.VERCEL_ENV && origin.origin === 'http://127.0.0.1:5173' &&
      env.POS_PURCHASE_RELEASE === 'acceptance-v1' && env.FIREBASE_PROJECT_ID === acceptanceProject &&
      env.MONGODB_DB === acceptanceDatabase;
    return env.VERCEL_ENV === 'production' && origin.protocol === 'https:' &&
      env.FIREBASE_PROJECT_ID !== acceptanceProject && !/_(test|dev|staging)$/i.test(env.MONGODB_DB) &&
      env.POS_PURCHASE_RELEASE === purchasingPolicy &&
      !env.POS_PURCHASE_APPROVED_SHA && !env.POS_PURCHASE_OWNER_UID;
  } catch {
    return false;
  }
}
