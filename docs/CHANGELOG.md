# Changelog

## Visual guide download · 2026-12-24

Added a Download PDF link to the bilingual visual guide.

## Visual workflow guide · 2026-12-23

Added [bilingual visual training materials](../QA_REPORTS/complete-pos-visual-guide/00_SCREENSHOT_INDEX.md), an interactive guide, complete and role PDFs, and functional evidence from isolated demo and simulated-provider runs. No application changes.

## Barcode label verification · 2026-12-23

Re-audited the existing barcode and price label feature against the requested acceptance scope. No application behavior or data model changed. The full automated suite passed 295 tests and the Node 24.13.0 production build passed; Vite's existing large-chunk warning remains. Headed browser rerun and physical-device acceptance remain open.

## Small barcode stickers · 2026-12-23

Added seven compact presets alongside 40 × 20 mm and larger stock. Added custom decimal sizes, two gaps, four margins, offsets, font and barcode settings, shop sticker defaults and one-copy test printing. The preview blocks oversized codes and unsafe module widths.

## Printer settings · 2026-12-23

Added Printer & Barcode Settings with receipt and sticker defaults, live preview, nine isolated test prints and the DEMO-0001 scanner check. Added employee test permission and protected the reserved code from checkout.

## Barcode and price labels · 2026-12-23

Added price and barcode stickers with selectable selling prices, per-device identification, purchase quantities, millimeter presets and custom layouts. Added a separate employee print grant.

## Sample bill printing · 2026-12-23

Admins can choose **Print Sample Bill** in Invoice settings to print the current preview in English or Tamil.

## Purchasing release candidate · 2026-12-23

Replaced the commit and single-UID approval scheme with a versioned policy and active role/grant checks. Added separate acceptance configuration, encrypted purchasing backup, isolated restore and visible empty-list print controls. No activation. [Current release and recovery runbook](../QA_REPORTS/purchase-management/16_RELEASE_RUNBOOK.md)

## Purchasing production review · 2026-12-23

Added a server-side production purchasing policy bound to an approved revision, target and Owner. Added transactional Owner revalidation, a bilingual read-only message and regression coverage. Production remains disabled. [Purchasing release review](../QA_REPORTS/purchase-management/15_PRODUCTION_ENABLEMENT.md)

## Warranty Claims

Added product warranty policies, saved invoice coverage, provisional historical verification, dispatch history, part and replacement approvals, follow-on claim coverage, collection and bilingual receipts.

## Phone Leasing

Added workspace navigation, lease creation, searchable statements, installment schedules, repayment allocation, full Owner reversals, thermal documents, and links from Customers and Invoices. Lease cash and realized service and interest now reconcile in Finance and Reports.

## Finance ledger enhancement

Added dated transaction filters, ID-linked individual statements, signed cash movement, period profit, bounded authenticated pages and CSV statements. Owner metadata edits are audited. Existing finance amounts and balances remain intact.

## Client business enhancements

Added optional catalog price presets, auditable Owner loss approval, per-network reload settlement, deferred commission receipts, repair intake accessories and collection deadlines, repair receipts, and inventory-backed repair part recording. Added a standalone installment schedule preview.

## CRUD audit and safe removal

Added confirmed safe deletion, visible archive and restore controls, and record-level audit targets. Customers can be archived after settlement while their history stays available. Inventory removal validates the matching stock movement. Demo repair history is retained, including tickets with recorded payments.

## Product image viewer

Added an uncropped photo dialog with zoom and category details. POS has a separate preview control that preserves cart and filter state. Product thumbnails request a smaller Cloudinary delivery size, with the larger version requested when the viewer opens. [QA evidence](../QA_REPORTS/product-image-viewer/README.md)

## Parent categories and subcategories

Added two-level categories with stable IDs and colors, filtered catalog and inventory views, dependent product assignment, and safe archive and move actions. POS category filters retain the cart. The existing scanner entry also resolves an available unit by exact IMEI or serial, using the same cart and checkout path.

## Global form visibility follow-up

Aligned focused borders with the existing focus token and gave invalid fields precedence for their error border. Kept long Settings dropdown values visible at narrow widths. Verified the shared styling on Employee login accounts and Business profile. [Evidence](../QA_REPORTS/global-form-visibility/README.md)

## Form input visibility

Restored visible text field and textarea boundaries with a shared accessible form border color. Aligned Settings inputs with dropdowns and styled existing focus, hover, disabled, read-only and invalid states. Improved wrapping in narrow Settings layouts. [Evidence](../QA_REPORTS/form-input-visibility/README.md)

## Dashboard and category colors

Applied semantic financial card colors and localized profit, loss and break-even indicators. Added stable category colors and accessible selection indicators across Products, POS and category management. Recovered the original bundled counter logo required by the existing build. [Evidence](../QA_REPORTS/dashboard-category-colors/README.md)

## Phase 09B Stage B

Added history v1 with bounded sales/payment pages, exact historical reprint, scoped customer and IMEI/serial search, and localized page and failure states. Existing financial records and legacy contracts remain compatible. [Evidence](../QA_REPORTS/bounded-workspace/stage-b/10_OWNER_CHECKPOINT.md)

## Phase 09B Stage A

Added a versioned Firebase counter contract with bounded collection pages, a small checkout receipt and actor-scoped recovery. Legacy client actions, storage, reports and backup format remain compatible. [Evidence](../QA_REPORTS/bounded-workspace/00_PROGRESS.md)

## Phase 09A local validation and capacity

Added authoritative whole-LKR validation for newly recorded reloads, with the existing face value, charge, cost and margin rules. Added direct API and browser regressions and measured long-history payload limits. [Phase 09A evidence](../QA_REPORTS/capacity-remediation/08_FINAL_READINESS.md)

## Phase 09 commercial review · 2026-12-16

Added the Phase 09 commercial comparison, offline security findings, daily recovery procedure and evidence-backed release checklist. Documented the owner’s Phase 08 deferral. Application and provider settings were unchanged. [Phase 09 evidence](../QA_REPORTS/commercial-review/10_FINAL_COMMERCIAL_READINESS.md)

## Phase 08 operator setup

Documented the Firebase-first connected QA setup and read-only service account scope. [Firebase operator steps](../QA_REPORTS/connected-acceptance/01_ENVIRONMENT_READINESS.md#firebase-operator-setup--awaiting-confirmation)

## Phase 08 connected QA · 2026-12-16

Added Phase 08 readiness, per-provider acceptance and cleanup records. The historical hosted matrix remains 3 PASS and 15 BLOCKED.

[Phase 08 progress and evidence](../QA_REPORTS/connected-acceptance/00_PROGRESS.md)

## Approved defect verification follow-up

- Expanded regression coverage for full and excess payroll repayments, all requested payroll widths, and long keyboard-submitted development tokens.

## Independent release verification · 2026-12-16

- Recorded the independent local release verification and production NO-GO recommendation for a3915eb. [Release readiness report](../QA_REPORTS/release-verification/RELEASE_READINESS.md).

## Approved defect fixes · 2026-12-16

- Corrected employee advance repayment balances and responsive payroll totals. Kept the Tamil invoice preview within its card and constrained the development token control on narrow screens.

## 2026-12-16 · Checkpoint QA continuation

- Added 16 headed Playwright checkpoint cases and preserved the earlier audit runs. Recorded two new defects in payroll balance and the narrow development connection form.

## Headed browser follow-up · 2026-12-16

- Added a headed, serial individual-control audit and executed it across the credential-free demo. Recorded browser console, relevant network responses and failure traces.

## 2026-12-16 · Browser QA audit

- Added isolated Playwright and loopback API runners and browser QA reports. Captured regression cases for narrow monthly payroll and the enlarged Tamil invoice preview. This audit made no application or dependency changes.

## 2026-12-15 — Practical receipt and hardware QA

- Added a standalone synthetic QA backup with disposable products, customers, invoices and settlement records.
- Corrected broken line amounts and compacted the localized quantity heading in narrow receipt printing. Verified English and Tamil PDFs at 58 mm and 80 mm. Physical device testing remains open.
- Documented the barcode/scanner checks, connected setup gates, deferred feature decisions and isolated code-splitting measurement.

## 2026-12-15 — Final single-shop feature review

- Added the 20-workflow evidence register and expanded isolated regressions for payment, stock, customers, Colombo reports, repairs, payroll, media and offline behavior.
- Removed a false deployment-wide upload notice and surfaced rejected local repair status saves. Cloud billing, credentials and deployment settings were untouched.

## 2026-12-15 — Single-shop acceptance plan

- Retained the existing Vercel stack and prioritized localhost feature testing, scoped connected image checks, recovery and client acceptance.
- Added nine local POS workflow tests and a handover checklist. No application behavior or cloud configuration changed.

## 2026-12-15 — Cost-optimized acceptance preparation

- Prepared local `qa-acceptance` with the verified backup fix, documented read-only Vercel metadata and no-cost provisioning gates, and recorded current hosting cost alternatives. Cloud resources and live acceptance writes remain pending.

## 2026-12-15 — Portable backup media recovery

- Owner backup now recovers missing synced image bytes from the configured Cloudinary environment and fails the download when any required image is unavailable or invalid.
- Browser restore validates embedded bytes before committing new media and rolls back new blobs on a save failure. Backup audit events identify issuance of the data snapshot.
- Added regression fixtures and documented isolated acceptance resources and current published provider prices.

## 2026-12-15 — Final acceptance follow-up

- Identified the Google Auth source of the two historical Atlas runtime warnings and rechecked production authorization on `d01e4f0`.
- Recorded all 18 production workflow statuses and the fresh-browser backup limitation. Proposed a dedicated acceptance deployment with isolated provider resources and cleanup approvals.

## 2026-12-15 — Production cloud verification

- Recorded developer-confirmed Owner sign-in, verified the active Vercel revision, and documented production API guards, runtime evidence and read-only provider results.
- Added production acceptance prerequisites and a staged Atlas network allowlist recommendation. Application code and cloud configuration were untouched.

## 2026-12-14 — Production Firebase binding repair

- Repaired the sensitive production Firebase Admin private-key binding using the existing verified key and redeployed the same revision.
- Verified that the production function again returns 401 for an invalid bearer and enforces the configured origin.

## 2026-12-14 — Patched MongoDB driver

- Upgraded the Atlas driver from 6.20.0 to 7.10.0. The runtime audit reports zero vulnerabilities.
- Verified the patched driver with local Atlas reads and the Node 24 Vercel function package.

## 2026-12-14 — Vercel Firebase Admin startup

- Pinned Node 24 LTS for local installs and Vercel. Enabled Vercel's documented ESM loader option for the current Firebase Admin dependency chain.
- Verified that the packaged Atlas function starts and rejects unauthenticated requests.

## 2026-12-14 — Empty Atlas workspace setup

- Added `npm run db:init` with a read-only preview and explicitly approved apply.
- Initialized the Gunam Mobile development workspace with empty business collections and existing Firebase roles. Authenticated settings saves no longer require a legacy demo administrator.

## 2026-12-14 — Atlas Owner session recovery

- Bounded POS session checks to 18 seconds and kept failed sessions on the sign-in screen with localized errors and Retry.
- Returned a sanitized Atlas connectivity error from the API and verified the first Owner link in the approved development database.

## 2026-12-14 — Firebase email verification

- Added an English and Tamil verification screen with Firebase email sending, a 60-second resend cooldown and explicit verification refresh.
- Enforced verified Firebase tokens on authenticated Atlas and Cloudinary operations. Added an Owner identity preflight and an account-linking status for verified users.

## 2026-12-10 — Owner onboarding verification

- Documented the Firebase email verification procedure and the checks required to finish development owner onboarding.

## 2026-12-10 — Firebase Admin key

- Added the private key to the local Firebase Admin configuration.

## 2026-12-10 — Firebase web configuration

- Configured the local Firebase web app for the Gunam Mobile project.

## 2026-12-07 — Default language
- Default to English for new profiles and invalid language settings. Preserve saved Tamil and bilingual preferences.

## 2026-12-07 — Deployment check
- Verified that local and GitHub `main` match at `e439db2` and that the clean production build includes Tamil and English localization, display settings, bundled fonts and Lucide icons.
- Documented the Vercel sign-in blocker, Node version compatibility and steps to verify the production domain, revision and Git integration. See [Deployment](DEPLOYMENT.md).

## 2026-12-07 — Client usability feedback
- Added Tamil, English and bilingual labels, bundled fonts, and a versioned display preference store.
- Increased type and touch sizes across modules, improved checkout controls and added shared keyboard dialog behavior.
- Kept the Gunam Mobile palette and photographs and localized browser receipts.

## 2026-12-07 — Gunam Mobile design
- Added branded demo entry, a responsive and collapsible sidebar, and a data-backed dashboard with sales, estimated profit, stock, repair, credit and simulated reload summaries.
- Applied green, gold and neutral theme tokens across existing modules, added report charts and stock/credit summaries, and branded the compact browser invoice.
- Bundled cropped local storefront, interior and counter-logo assets and documented their sources.

## 2026-12-06 — Vercel deployment preparation
- Added `vercel.json` for the Vite build output and client-side route fallback, plus README deployment instructions.
- Production build passed. Vercel publication is pending account sign-in, project linking and deployment audience review.

## 2026-12-06 — Store operations modules
- Added Dialog, Mobitel, Hutch and Airtel simulated reload recording with customer number, amount, cost, charge, profit and cash/card/credit settlement.
- Added finance income/expense entry and estimated profit breakdown; daily/monthly reports with CSV export.
- Added customer management and balance repayment, invoice history/reprint, employee salary/advance tracking, demo user management, inventory adjustments and JSON backup/restore.
- Added schema v3 records and migration while preserving existing browser data.
- Updated requirements, business rules, data and security documentation.
- `npm.cmd run build` passes; browser interaction checks were unavailable.

## 2026-12-05 — POS checkout and invoice
- Replaced Point of Sale placeholder with product search/scanner cart, discounts, IMEI phone selection, accessory quantities and checkout.
- Added cash/card/credit checkout, credit-limit checks, stock movements, payment records and printable invoices.

## 2026-12-05 — Phone inventory and repairs
- Added individual phone IMEI inventory and legacy-data migration.
- Added repair lifecycle, costs, charges and received amounts; dashboard sales and repair summaries.

## 2026-12-05 — Foundation
- Created React/Vite/TypeScript application, responsive navigation, fictional seed data and LocalStorage repository boundary.

## 2026-12-08 — Client self-management

- Added admin settings for shop profile, branding and invoice appearance, with live previews.
- Added catalogue editing, category management, employee-linked demo roles and independent icon sizes.
- Added schema v4 migration, local media storage, image-inclusive backup and invoice branding snapshots.

## 2026-12-08 — Protected Cloudinary sync

Added optional cloud image copies, progress and retry through a loopback development endpoint. Preserved local previews, historical invoice references and image-inclusive JSON backups. Hosted writes and permanent remote deletion remain disabled.

## 2026-12-08 — MongoDB Atlas development

Added pooled Atlas access, a protected workspace, Decimal128 persistence, checkout transactions and a controlled migration preview and import. Hosted credentials and production data remain outside development tests.

## 2026-12-08 — Cloud integration diagnostics

Added developer read-only diagnostics and isolated provider test commands. Cloudinary login checks provider credentials, and failed record links can reuse the existing uploaded asset.

## 2026-12-08 — Final cloud verification

Restored Cloudinary placeholders, added configuration-specific diagnostic messaging, and surfaced signed-upload permission denial in the cloud sync panel. Verified the active Vercel deployment and live Atlas and Cloudinary authentication.

## 2026-12-08 — Rotated credentials retest

The integration CLI now identifies Cloudinary’s missing asset Create permission without exposing the raw response. Live authentication, isolated Atlas CRUD and cleanup, and local regressions were reverified.

## Cloudinary folder authorization follow-up

Documented verified dynamic folder mode, folder visibility, and the scoped role assignment needed to resolve the provider Create denial.

## Cloudinary folder authorization script

Added read-only auditing, explicit administrator apply mode, verified folder-specific grants, and separate disposable-image credentials.

## Existing Cloudinary folder correction

Centralized the actual Cloudinary folder paths, preserved legacy delivery references, and removed folder creation from the authorization workflow.

## Cloudinary upload verification baseline

Recorded the read-only permission preview and local and hosted verification. The live upload probe remains blocked pending independently authorized cleanup.

## Protected Cloudinary preview

Recorded credential validation, the read-only application-key preview, and the build and test baseline. No permission changes were applied.

## Cloudinary configuration simplification

Cloud diagnostics can use the existing key when its test-folder cleanup role is verified. One-time administration can use local shell credentials without additional files.

## Cloudinary post-apply check

Recorded the live read-only role responses and the successful build and tests. The live image lifecycle remains pending verified cleanup authority.

## Cloudinary assignment diagnostics

Added key fingerprint comparison, override safeguards, inherited-role reporting, and separate verification of assignment response and readback.

## Post-grant verification on 2026-12-08

- Confirmed all four direct Cloudinary Contributor grants and documented the isolated cleanup and Atlas reachability blockers. Recorded 26 passing automated tests, a successful production build and API rejection checks.

## Manual POS image upload verification on 2026-12-09

- Fixed development media synchronization after navigating out of Settings. Added Tamil and English upload and persistence feedback, and expanded signing regression coverage to all four media purposes.

## 2026-12-09 — Firebase authentication and permissions

Added the branded bilingual sign-in screen, Firebase Admin token verification, Atlas user profiles, owner initialization and employee account management. Added scoped workspace responses, protected and audited backup export, role-authorized signed Cloudinary uploads, and server-attributed audit records. Production and demo modes use separate access paths.

## Employee page and action permissions

- Added Owner-managed individual access and configurable Manager, Cashier and Repairer templates.
- Added transactional permission history, active-session refresh and scoped employee workspace APIs.
- Preserved existing Owner-only policy, legacy account defaults and hosted warranty and lease posting gates.

## Minimum selling prices and decimal discounts

- Added audited Owner product minimums, versioned employee discount limits and manual percentage or fixed discounts for products and the total bill.
- Added server-side allocation, final line price validation and protected pricing snapshots. Phone Leasing checks the base price before financing charges.
- Updated English and Tamil receipts and preserved historical records, below-cost approvals and hosted lease posting restrictions.

## Product catalogue improvements

- Products now uses bounded listing, category counts, combined search and filters, List/Grid and product details with image zoom.
- Add Product preselects the active category or subcategory. Legacy product assignments keep their existing IDs.
- Scoped catalogue writes keep existing minimum-price, inventory and record-removal controls.

## Supplier purchasing

Added local bulk inward and individual used-phone intake, supplier return lifecycle, reconciled payable ledger, historical vouchers and supplier statements. Purchases reuse current catalogue, warranty, checkout and employee permissions. Supplier posting requires the synthetic local fixture.

## Purchasing action visibility

Purchasing now shows authorized primary actions in empty and restricted workspaces. Added supplier archive, scoped payment and return selection, return drafts, an explicit statement action and used-phone registration from Inventory. Fixed the dashboard chart's 320 px page overflow.

## LKR currency presentation

Monetary displays use Rs. with grouped thousands and two decimal places. Monetary inputs show the same prefix next to the native numeric field. Receipts use the shared format for unit prices and line totals.
