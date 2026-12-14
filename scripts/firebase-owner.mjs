import { adminAuth } from '../server/auth/identity.mjs';
import { initializeOwner, lookupOwnerIdentity } from '../server/auth/accounts.mjs';
import { connectAtlas } from '../server/atlas/connection.mjs';

const args = process.argv.slice(2).map((value) => value.trim());
const checkOnly = args[0] === '--check';
const [inputEmail, fullName] = checkOnly ? args.slice(1) : args;
const email = inputEmail?.toLowerCase();
try {
  const env = process.env;
  if (!email || (!checkOnly && (env.POS_AUTH_MODE !== 'firebase' || !env.MONGODB_DB || !fullName || fullName.length > 150))) {
    throw new Error('configuration');
  }
  if (!env.VITE_FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID !== env.FIREBASE_PROJECT_ID) {
    throw new Error('project_mismatch');
  }
  const auth = adminAuth(env);
  const user = await lookupOwnerIdentity(auth, email);
  if (checkOnly) {
    console.log(user.emailVerified ? 'Firebase identity is enabled, email verified, and has the password provider.'
      : 'Firebase identity is enabled and has the password provider. Email verification is pending.');
  } else {
    if (!user.emailVerified) throw Object.assign(new Error('owner_identity'), { code: 'owner_identity' });
    const { db, client } = await connectAtlas(env);
    try {
      await initializeOwner({ db, client, auth }, email, fullName);
      console.log('Owner initialized for the configured shop.');
    } finally { await client.close(); }
  }
} catch (error) {
  const reason = error.code === 11000 ? 'Owner already initialized or identity already linked.'
    : error.code === 'owner_identity' ? 'Use an enabled, verified email/password Firebase account.'
    : error.message === 'project_mismatch' ? 'The web and Admin Firebase project IDs must match.'
    : error.code === 'app/invalid-credential' ? 'Firebase rejected the service account credential. Check the email and key pairing.'
    : error.code === 'auth/user-not-found' ? 'The identity was not found in the configured Firebase project.'
    : error.code === 'auth/insufficient-permission' ? 'The service account lacks Firebase Authentication access.'
    : 'Check Firebase Admin credentials, owner identity, and the explicit Atlas database configuration.';
  console.error((checkOnly ? 'Owner identity check failed. ' : 'Owner initialization failed. ') + reason);
  process.exitCode = 1;
}
