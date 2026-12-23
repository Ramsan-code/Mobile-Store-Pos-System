// The approved commit is the switch. A new revision requires a new approval.
export function purchaseWritable(env, profile, { local, testPurchasePosting, identity }) {
  if (local) return testPurchasePosting === true && !env.VERCEL_ENV && !!identity;
  if (identity || testPurchasePosting || env.VERCEL_ENV !== 'production' ||
      env.POS_AUTH_MODE !== 'firebase' || env.VITE_POS_AUTH_MODE !== 'firebase' ||
      env.FIREBASE_AUTH_EMULATOR_HOST || !env.FIREBASE_PROJECT_ID ||
      env.FIREBASE_PROJECT_ID !== env.VITE_FIREBASE_PROJECT_ID ||
      !/^[a-f0-9]{40}$/.test(env.POS_PURCHASE_APPROVED_SHA ?? '') ||
      env.POS_PURCHASE_APPROVED_SHA !== env.VERCEL_GIT_COMMIT_SHA ||
      profile.shopId !== 'shop' || profile.status !== 'active' || profile.role !== 'admin' ||
      !profile._id || profile._id !== env.POS_PURCHASE_OWNER_UID) return false;

  const key = env.POS_PURCHASE_PRIVATE_KEY ?? '';
  if (!/^[a-f0-9]{64}$/i.test(key) || /^(..)\1+$/i.test(key)) return false;
  try {
    const cluster = new URL(env.MONGODB_URI);
    const origin = new URL(env.POS_ALLOWED_ORIGIN);
    if (cluster.protocol !== 'mongodb+srv:' || !cluster.hostname.endsWith('.mongodb.net') ||
        origin.protocol !== 'https:' || origin.origin !== env.POS_ALLOWED_ORIGIN || !env.MONGODB_DB) return false;
    return env.POS_PURCHASE_TARGET ===
      [origin.origin, env.FIREBASE_PROJECT_ID, cluster.hostname, env.MONGODB_DB].join('|');
  } catch {
    return false;
  }
}
