# Architecture

Vite builds the browser SPA, and Vercel traces the standalone `api/*.mjs` handlers separately. Firebase Admin loads a CommonJS JWKS client that requires ESM JOSE. Vercel Functions use Node 24 and the documented module loader opt-in. See [Deployment](DEPLOYMENT.md#firebase-admin-function-startup).

The traced Atlas function uses MongoDB driver 7.10.0. The v4 workspace shape and the server authorization boundary remain the same.

The Atlas initializer is an operator-only CLI. It shares collection and index creation with the migration repository and uses the v4 settings root as the workspace marker. Firebase identity bootstrap remains a separate operation. See [Database Initialization](DATABASE_INITIALIZATION.md).

## Firebase workspace

`FirebaseGate` opens the workspace after verifying identity and loading the scoped Atlas view. `server/auth/` contains the Admin SDK identity adapter, employee operations, server audit and snapshot permissions. `shared/permissions.mjs` connects navigation and route guards to the same permission definitions used by Atlas and Cloudinary. Firebase mode keeps business data in Atlas, staged images in IndexedDB and approved synced assets in Cloudinary. The demo repository still owns browser-local business data in demo mode.

## Current structure
- src/locales/ contains bundled dictionaries, a preferences provider, and a versioned LocalStorage key separate from the business repository.
- src/pages/Settings.tsx, src/accessibility.css, and src/components/ModalBackdrop.tsx provide display controls, scalable tokens, and shared dialog behavior.
- `src/App.tsx`: shell, navigation, demo session profile and route wiring.
- `src/pages/DemoEntry.tsx` and `src/pages/Dashboard.tsx`: branded entry and data-backed workspace overview.
- `src/brand.css`, `src/components/` and `src/assets/`: shared theme, mark, chart and bundled photography.
- `src/pages/`: dashboard, POS, products/IMEI units, customers, inventory, repairs, finance, reloads, employees, invoices, reports, demo users and backup.
- `src/data/db.json`: schema-versioned fictional seed.
- `src/repositories/databaseRepository.ts`: LocalStorage load/save, validation, migrations and import/export preparation.
- `src/types/database.ts`: shared entity types.
- `src/utils/finance.ts`: demo financial calculations.
- `src/modules.css`, `src/pos.css`, `src/repairs.css`: responsive module layouts and print styling.

Demo modules update a shared database snapshot and persist through the repository. Browser persistence is local to the origin; JSON export/import is the portable backup path. A same-browser backup is a local convenience and is not cloud storage. The Atlas adapter uses server-validated snapshots and a transactional checkout in connected modes.

## Persistence and migration
The bundled seed initializes an empty browser store. Runtime changes persist in LocalStorage under `mobile-store-pos-db-v1`; they do not rewrite `db.json`. The repository validates schema versions and collections, migrates v1 to v2 while retaining existing data and v2 through the legacy operational model to v4, adding business customization defaults and preserving existing collections, and validates imports before replacing current browser data. Invalid saved data falls back to the seed.

## Integrations and security boundary
Reload, cash/card payment recording, role selection and backup are local demonstrations. No carrier, payment processor, SMS service or cloud backup is contacted. Demo profiles gate frontend routes and navigation. The Firebase workspace verifies identity and enforces access independently on the backend. LocalStorage is not encrypted.

The app shares shop settings through its database state. Invoice rendering uses a captured sales snapshot and a shared renderer. The media repository stores immutable blobs in IndexedDB, while the database and backup reference their identifiers. See [Media Storage](MEDIA_STORAGE.md).

## Hybrid media

The existing media repository owns IndexedDB blobs. The Cloudinary client syncs saved references using the loopback Vite middleware and server-signed upload requests. Vercel uses a fail-closed API entry until server-side identity and authorization are integrated.

## Atlas workspace

The Atlas mode is opt-in and isolated from LocalStorage business records. Snapshot mutations are revision-checked and transactional, while checkout uses a separate intent endpoint. See [Backend](BACKEND.md) and [API](API.md).

The diagnostics CLI performs read-only service checks by default. Separate test modes coordinate isolated Atlas and Cloudinary operations and verify cleanup.
