# System architecture · ERP baseline

React, React Router, Tailwind and TypeScript run in a Vite SPA. Node 24 serves two Vercel functions. Local Vite middleware uses the same handlers. See [architecture](ARCHITECTURE.md) and [offline behavior](OFFLINE_SYNC.md).

| Boundary | Responsibility |
|---|---|
| src/App.tsx and src/pages | Route and render projected records, collect commands and present errors. Demo saves and connected commands diverge here. |
| src/repositories | databaseRepository initializes fictional v4 data and browser persistence. mediaRepository handles IndexedDB. atlasRepository sends commands. firebaseAuth establishes identity. |
| shared | Grant registry, pricing and discount allocation, lease schedules, warranty rules, label and stock utilities. |
| server/auth | Resolve active Firebase profiles, authorize actions, project fields and merge scoped changes. Demo role selection has no server authority. |
| server/atlas | Validate snapshots and transitions, calculate checkout, persist records and audit in transactions. Dedicated services handle bounded history, finance, warranty, purchasing and leases. |
| server/cloudinary.mjs | Authorize and validate media separately from saving the corresponding record reference. |

## Design constraints

The browser and server both assemble sales. Shared pricing reduces drift, but stock and payment projection still need paired tests. Owner workspace saves compare whole snapshots. This costs memory and repeated scans even where the counter and history use bounded pages. The [Phase 09A measurement](ROADMAP.md) was 34.12 MB for the planning case. Stage C needs owner approval.

A future multi-branch design must derive membership from trusted profiles, bind document sequences, queries, retries and aggregates to the same scope, and isolate media and backups. Do not infer a branch from an editable field. Prove two-branch isolation and rollback on synthetic data before migrating a shop.
