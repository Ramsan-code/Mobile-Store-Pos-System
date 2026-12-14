# Authentication and authorization

Vercel loads Firebase Admin at function startup. When the Node loader can load JOSE, the same token signature, revocation, verified email and Atlas profile checks govern access. See [Deployment](DEPLOYMENT.md#firebase-admin-function-startup).

An origin-matched fixed invalid-bearer request exercises Admin initialization and token rejection without an Owner session. The expected response is 401. A successful check leaves hosted Atlas and the authenticated dashboard as separate verification steps.

The hosted build defaults to Firebase sign-in. The browser Firebase SDK persists the identity across reloads. Unverified users see a dedicated verification screen and can request a Firebase email, resend after 60 seconds, and reload their identity and token after opening the email link. The app then asks the API for the linked profile and role-filtered Atlas records before mounting the workspace. The API verifies the ID token with Firebase Admin revocation checking and requires the signed `email_verified` claim before resolving the active shop profile in MongoDB. Requests with missing, invalid, expired or revoked tokens receive 401. Unverified, disabled or unlinked identities and denied operations receive 403. Provider and database errors are reported without raw provider details.

The app rechecks an active workspace on page visibility and periodically while visible. Checks run one at a time and time out after 18 seconds, including Firebase token retrieval, profile lookup and the initial workspace read. A failed check closes the workspace and shows a localized error and Retry. Network reconnection can recheck access. The offline event closes the workspace and cancels the pending check. API requests independently enforce the current role and disabled state. Logout clears the Firebase browser session. A user on a shared terminal should sign out before handing it over. The browser holds verified workspace records in memory and uses a UID-scoped session key for pending checkout confirmation. Image staging still uses IndexedDB.

The development server defaults to demo mode. A standalone hosted demo build explicitly uses `VITE_POS_AUTH_MODE=demo`. Its profile picker, stored business users and preferences confer no Firebase permissions. The separate loopback developer tokens remain available when server auth mode is omitted or explicitly set to `demo`. Hosted requests default to disabled and unknown nonempty modes fail closed. Demo and legacy workspace records are persisted separately.

See [Firebase setup](FIREBASE.md), [RBAC](RBAC.md), [API](API.md), and [Offline behavior](OFFLINE_SYNC.md).

The session gate distinguishes sign-in, email verification, a missing Owner/profile link, permission denial, Atlas connection failure and a workspace missing its settings root. An initialized Firebase workspace can operate with an empty legacy `users` collection. See [Database Initialization](DATABASE_INITIALIZATION.md).

## Manual POS image upload verification on 2026-12-09

Earlier hosted verification confirmed browser selection and IndexedDB persistence on all four controls. Both hosted cloud endpoints returned 403. Authenticated provider verification against the new code remains pending.
