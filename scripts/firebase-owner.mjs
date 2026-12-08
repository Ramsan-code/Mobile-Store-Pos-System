import { adminAuth } from '../server/auth/identity.mjs';
import { initializeOwner } from '../server/auth/accounts.mjs';
import { connectAtlas } from '../server/atlas/connection.mjs';

const [email, fullName] = process.argv.slice(2).map((value) => value.trim());
try {
  if (process.env.POS_AUTH_MODE !== 'firebase' || !process.env.MONGODB_DB || !email || !fullName || fullName.length > 150) {
    throw new Error('configuration');
  }
  const auth = adminAuth(process.env);
  const { db, client } = await connectAtlas(process.env);
  try {
    await initializeOwner({ db, client, auth }, email.toLowerCase(), fullName);
    console.log('Owner initialized for the configured shop.');
  } finally { await client.close(); }
} catch (error) {
  const reason = error.code === 11000 ? 'Owner already initialized or identity already linked.'
    : error.code === 'owner_identity' ? 'Use an enabled, verified email/password Firebase account.'
    : 'Check Firebase Admin credentials, owner identity, and the explicit Atlas database configuration.';
  console.error('Owner initialization failed. ' + reason);
  process.exitCode = 1;
}
