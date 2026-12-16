# Implementation summary

The bilingual record confirmation identifies the target, consequence and dependencies. It provides a cancel action, locks submission while waiting, and shows persistence or conflict errors. Record actions sit next to the record name in the tables.

The existing workspace save command checks unused-product, empty-category and unused-customer deletions against the authoritative **pre-change** records. A payload cannot make an in-use record eligible in the same request by changing its dependencies. No new API route was needed.

Schema v4 adds optional Customer.active. Existing customers remain active. An archived customer stays in the directory and history but cannot be chosen for new sales, credit reloads or repair tickets. Existing records and seeds need no migration.

## Modified files

- Shared policy and UI — shared/record-removal.mjs, shared/record-removal.d.mts, src/components/RecordAction.tsx, src/admin.css.
- Views — src/App.tsx, src/pages/Accounts.tsx, src/pages/CatalogAdmin.tsx, src/pages/CustomerManager.tsx, src/pages/Employees.tsx, src/pages/Pos.tsx, src/pages/Reloads.tsx, src/pages/UsersPage.tsx.
- Model, copy and errors — src/types/database.ts, src/locales/ta.json, src/repositories/atlasRepository.ts, src/repositories/databaseRepository.ts. English uses the existing message fallback.
- Server — server/atlas/schema.mjs, server/atlas/repository.mjs, server/atlas/checkout.mjs.
- Tests and fixtures — server/atlas/removal.test.mjs, src/repositories/databaseRepository.test.ts, qa/browser-audit.mjs, qa/counter-fixture.mjs.
- Documentation — docs/ADMIN_PANEL.md, docs/BUSINESS_RULES.md, docs/CHANGELOG.md, docs/DATABASE.md, docs/PROGRESS.md, docs/TASKS.md, docs/TESTING.md.
- QA data, screenshots and reports — QA_REPORTS/crud-audit/.
