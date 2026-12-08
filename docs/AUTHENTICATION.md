# Authentication and authorization

The hosted build defaults to Firebase sign-in. The browser Firebase SDK persists the identity across reloads. The app asks the API for the linked profile and role-filtered Atlas records before mounting the workspace. The API verifies the ID token with Firebase Admin revocation checking and resolves the active shop profile in MongoDB. Requests with missing, invalid, expired or revoked tokens receive 401. Disabled or unlinked identities and denied operations receive 403. Provider and database errors are reported without raw provider details.

The app rechecks access on page visibility, periodically while visible, and after reconnecting. The offline event closes the authenticated workspace. API requests independently enforce the current role and disabled state. Logout clears the Firebase browser session. A user on a shared terminal should sign out before handing it over. The browser holds verified workspace records in memory and uses a UID-scoped session key for pending checkout confirmation. Image staging still uses IndexedDB.

The development server defaults to demo mode. A standalone hosted demo build explicitly uses `VITE_POS_AUTH_MODE=demo`. Its profile picker, stored business users and preferences confer no Firebase permissions. The separate loopback developer tokens remain available when Firebase API mode is inactive and hosted requests default to disabled. Demo and legacy workspace records are persisted separately.

See [Firebase setup](FIREBASE.md), [RBAC](RBAC.md), [API](API.md), and [Offline behavior](OFFLINE_SYNC.md).

## Manual POS image upload verification on 2026-12-09

Earlier hosted verification confirmed browser selection and IndexedDB persistence on all four controls. Both hosted cloud endpoints returned 403. Authenticated provider verification against the new code remains pending.
