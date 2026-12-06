# Architecture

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

All modules update a shared database snapshot and persist through the repository. Browser persistence is local to the origin; JSON export/import is the portable backup path. A same-browser backup is a local convenience and is not cloud storage. A backend adapter could be added later without changing the product-facing business rules.

## Persistence and migration
The bundled seed initializes an empty browser store. Runtime changes persist in LocalStorage under `mobile-store-pos-db-v1`; they do not rewrite `db.json`. The repository validates schema versions and collections, migrates v1 to v2 while retaining existing data and v2 to v3 with defaults for new records, and validates imports before replacing current browser data. Invalid saved data falls back to the seed.

## Integrations and security boundary
Reload, cash/card payment recording, role selection and backup are local demonstrations. No carrier, payment processor, SMS service or cloud backup is contacted. User profiles do not authenticate users or enforce access. LocalStorage is not encrypted.
