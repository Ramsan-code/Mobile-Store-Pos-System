# Parent category and subcategory verification

The local implementation is ready for owner review. The browser ran the credential-free demo with a synthetic workspace. The authenticated API tests used the existing production handlers and a simulated transactional MongoDB adapter with synthetic identities.

## Data model and behavior

Schema version 4 adds optional `Category.parentId`. Root records omit it. `Product.category` remains the sole product category reference and can point to a parent or a child. Existing categories and product assignments work as roots and direct assignments. Moving a subcategory updates one category record and keeps the IDs on its products.

The existing save path validates hierarchy depth, parent existence and status, normalized names within each parent, and safe archiving. Existing categories can be archived when their products are reassigned and their active children are archived. Hard deletion remains rejected. Owner and Manager retain catalog write access. Cashier retains catalog read and checkout access through the existing counter path.

Products and Inventory accept parent and child filters and search. Inventory totals reflect the matching stock records. POS retains the cart when the filter changes. Exact SKU and barcode matching keep their priority. An exact IMEI or serial selects an available unit through the existing cart and checkout path.

## Browser evidence

| Screen | Screenshot |
| --- | --- |
| Category management with an expanded branch | [Desktop](category-management.png) · [Tamil at 320 px](category-management-tamil-320.png) |
| Product form with dependent category fields | [Desktop](product-form.png) · [Long Tamil subcategory at 320 px](product-category-picker-tamil-320.png) |
| POS parent and child filters | [Desktop](pos-category-filter.png) · [Tamil at 320 px](pos-filters-tamil-320.png) |
| Native picker clipping found during QA | [Mobile comparison before the sizing fix](product-category-picker-mobile-before.png) |

## Local results

- Six focused headed Playwright workflows passed. They covered creation, editing, disclosure controls, duplicate names, assigning and clearing a subcategory, direct parent assignment, moving a populated subcategory, archive safety, Product and Inventory counts, barcode entry, exact IMEI and serial entry, and cart preservation.
- The downloaded hierarchy-aware JSON restored successfully in a disposable browser. The older flat v4 fixture also restored. The existing product import and export path is the workspace JSON backup. An invalid parent reference was rejected before replacing the saved data. Existing sales, payments, stock movements and unit relationships matched their fixtures.
- Thirty responsive checks passed across Products, Inventory and POS at 320, 375, 768, 1024 and 1440 px in English and Tamil at 130%. A separate mobile test verified the expanded tree and the long Tamil selected value. The responsive picker sizing was tested in Chromium. [Browser results](browser-results.json) · [Mobile picker results](mobile-picker.json)
- Seven existing headed browser regressions passed for cash barcode checkout, serialized card checkout, credit, stock movement, category and product creation, portable backup, and category draft selection. [Workflow evidence](regression/test-results/chromium-workflows.json) · [Controls evidence](regression/test-results/chromium-controls.json)
- All 155 Vitest tests across 11 files passed. The authenticated save tests checked Owner and Manager writes, cashier and unsigned rejection, cashier checkout of a child-category product, and rejection without persistence for invalid relationships. Import compatibility tests checked the existing v1 through v3 migration paths and hierarchy-aware v4 JSON.
- Forced TypeScript verification, a Firebase-mode production build and `git diff --check` passed. Vite emitted its existing bundle-size advisory.

## Migration and rollback

No data migration, index change or reassignment is needed. The older server rejects category records containing the optional parent field. After hierarchy data exists, keep the compatible API during a frontend rollback. A full rollback requires a fresh backup, an isolated rehearsal that removes only parent references, and separate authorization for changes to an approved live target. [Migration and rollback](../../docs/DATABASE_MIGRATION.md#optional-parent-category-reference)

## Modified files

- Shared category validation and types in `shared/catalog-categories.mjs`, `shared/catalog-categories.d.mts` and `src/types/database.ts`.
- Catalog views in `src/App.tsx`, `src/pages/CatalogAdmin.tsx`, `src/pages/Inventory.tsx`, `src/pages/Pos.tsx`, `src/components/CategoryFilters.tsx`, `src/utils/catalogCategories.ts` and `src/admin.css`.
- English and Tamil copy in `src/locales/en.json` and `src/locales/ta.json`.
- Server and browser database validation in `server/atlas/schema.mjs` and `src/repositories/databaseRepository.ts`.
- Regression coverage in `server/atlas/counter.test.mjs` and `src/repositories/databaseRepository.test.ts`.
- Documentation in `docs/ADMIN_PANEL.md`, `docs/BACKUP_RESTORE.md`, `docs/CHANGELOG.md`, `docs/DATABASE.md`, `docs/DATABASE_MIGRATION.md`, `docs/FEATURE_REVIEW.md`, `docs/PRD.md`, `docs/PROGRESS.md`, `docs/STYLES.md`, `docs/TASKS.md` and `docs/TESTING.md`. Browser artifacts are in `QA_REPORTS/category-hierarchy/`.
