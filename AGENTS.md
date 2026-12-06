# Mobile Store POS — Development Instructions

## Source of truth
Read [Accessibility](docs/ACCESSIBILITY.md) and [Localization](docs/LOCALIZATION.md) for UI changes. Add Tamil and English copy for new controls and validate display scaling.
For design and image provenance, read [Brand Guidelines](docs/BRAND_GUIDELINES.md) and [Asset Inventory](docs/ASSETS.md) alongside [UI Style Guide](docs/STYLES.md).
Read this file and relevant `docs/` files before changing the app. Keep requirements, business rules, seed data and implementation aligned. The project is a demo and must not connect to a real backend, payment processor, SMS service or telecom API without explicit approval.

## Stack and product rules
- React, Vite, TypeScript, Tailwind CSS, React Router and Lucide React.
- JSON seed data with a repository boundary and LocalStorage persistence. The browser cannot rewrite bundled JSON; export runtime data as JSON for backups.
- Use LKR and the `Asia/Colombo` timezone. Clearly identify simulated functions.
- Keep shared data consistent across modules; preserve existing user data when modifying seed/schema logic.
- Keep interfaces responsive, accessible and consistent with `docs/STYLES.md`.

## Workflow
Read requirements → inspect code → implement the authorized scope → run relevant checks → fix issues → update affected documentation → report results. Do not claim features or tests that have not been implemented or run. Current implementation status is in `docs/ROADMAP.md` and `docs/PROGRESS.md`; prioritize requirements explicitly supplied by the product owner.

## Documentation upkeep
After each task update `docs/PROGRESS.md`, `docs/TASKS.md`, and `docs/CHANGELOG.md`. Review and update other docs only when relevant; record that review in Progress. Update `docs/TESTING.md` with actual results. Update `src/data/db.json` and `docs/DATABASE.md` together when schema or demo seed changes.

## Current demo access
Role switching is a UI demonstration only, not authentication or authorization. Do not store passwords in the seed database. See `docs/SECURITY.md`.
