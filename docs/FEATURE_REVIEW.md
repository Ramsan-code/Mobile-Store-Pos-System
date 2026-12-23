# Single-shop POS feature review

## Visual workflow guide · 2026-12-23

Use the [illustrated workflows](../QA_REPORTS/complete-pos-visual-guide/00_SCREENSHOT_INDEX.md) for local practice. Opening inventory uses quantity adjustments and individual IMEI registration. Finance and Reports support daily review. Opening cash, counted drawer reconciliation and a day-close lock were not found. The [coverage report](../QA_REPORTS/complete-pos-visual-guide/FUNCTIONAL_COVERAGE_REPORT.md) identifies separate document and hosted acceptance gaps. Training evidence does not change release readiness.

Reviewed 2026-12-15 using isolated seed data, browser component tests with jsdom, repository fixtures, and simulated providers. **Working** means the described existing scope passed representative local checks. **Partially working** means a local or simulated path passed and the connected path remains open. **Needs manual testing** means the decisive check requires the shop browser or hardware. **Not working** is a reproducible failure still open. **Not implemented** identifies scope the app does not provide. Production acceptance remains three PASS and 15 BLOCKED.

| Existing workflow | Status | Evidence and boundary |
|---|---|---|
| 1. Mobile sales and billing | Working | Demo cash, card and credit checkout persisted simulated sales, stock, invoice and payment records. Atlas calculation and permissions have automated fixtures. The installed counter and connected transaction remain acceptance checks. |
| Printer settings and test prints | Needs manual testing | [Nine synthetic previews and scanner test](../QA_REPORTS/printer-settings/README.md) passed locally. Verify actual devices. |
| Custom sticker sizes | Needs manual testing | [Small sticker QA](../QA_REPORTS/small-stickers/README.md) verified physical CSS, saved sizes and software decoding. Printer calibration and scan acceptance remain open. |
| Price and barcode labels | Needs manual testing | [Local label QA](../QA_REPORTS/barcode-label-printing/README.md) covers software decoding, current prices, device selection and PDF sizing. Verify the shop hardware. |
| 2. Barcode scanning | Working | A known barcode plus Enter added the intended SKU in the POS UI. Check the actual USB/Bluetooth scanner and fast successive scans at the counter. |
| 3. Stock management | Working | Demo sale reduced stock. The inventory form rejected a negative balance and persisted a valid adjustment and reason. |
| 4. IMEI management | Working | Selected unit moved to Sold, with its IMEI on the saved invoice. Other units were preserved. Existing driver-boundary fixtures cover duplicate validation. |
| 5. Customer management | Working | The form saved a synthetic customer and credit limit. Confirm edit and history lookup in the shop browser. |
| 6. Customer credit and payments | Working | Credit required a customer and recorded only the received payment. A repayment reduced outstanding credit and left completed sales intact. Settlement is POS recordkeeping. |
| 7. Daily income and expenses | Working | Both forms saved entries. Tests verify a Colombo income date and preservation of sales and payments when recording expenses. |
| 8. Profit calculation | Working | Automated checks cover historical selling and cost cents and separate repayments and salary advances. Report fixtures compare an expected estimated profit for the selected period. Tax and formal accounting are outside this feature. |
| 9. Invoice printing | Needs manual testing | Saved invoice reprint invoked browser print in jsdom. The corrected English and Tamil PDFs rendered at 58 mm and 80 mm. Verify logo, totals, feed and cutter on installed hardware. |
| 10. Daily and monthly reports | Working | Toggled both periods and checked totals around a Colombo date change. Verify CSV opens correctly and dates remain readable on the shop machine. |
| 11. Repair management | Working | Local checks cover intake accessories, collection due date, overdue and collected states, browser receipts, and stock-backed part consumption. Simulated server tests cover existing invoice linkage and reject stale or insufficient stock. Physical printing and hosted acceptance remain open. |
| 12. Employee salary management | Working | Recorded a salary through the UI. Finance fixtures cover the advance distinction. Confirm advance and repayment with the client. |
| 13. Employee accounts and permissions | Partially working | Demo cashier routes were checked, and automated server fixtures cover Owner, Manager and Cashier authorization, account lifecycle and isolation. Live Owner sign-in is developer-confirmed. Run the isolated employee and refresh browser checks before sign-off. |
| 14. Mobile reload records | Working | Recorded disposable reloads with manual and configured provider costs. Deferred income is recorded separately when received. Rates and settlement modes start unset. Carrier APIs remain outside the implemented scope. |
| 15. Shop details and branding | Working | Demo name, phone, email and address persisted. Mock-media tests staged the branding inputs. Actual visual branding and access from another browser remain open. |
| 16. Products and categories | Working | Created and moved bilingual subcategories, assigned products to parents and children, and verified catalog and stock filtering, archive rules and compatible JSON restore on localhost. Past sales matched the synthetic fixture. Product image viewing, staged replacement and IndexedDB persistence passed in the local browser. Cloudinary delivery was simulated. |
| 17. Tamil and English language settings | Working | Switched languages, checked document language and persisted 130% text scaling and independent icon scaling. Readability and clipping on actual devices need manual review. |
| 18. Image uploads | Partially working | The four UI controls staged and saved media references with simulated IndexedDB. Invoice-logo replacement kept the exact historical receipt reference. Cloudinary delivery and Atlas receipt and record persistence remain unverified. |
| 19. Offline functionality | Partially working | Demo checkout succeeded with the browser reported offline. Atlas blocked an offline save before requesting a token or network call. Verified-user billing stays online-only. There is no service-worker cold start or offline transaction queue. |
| 20. Backup and restore | Partially working | Demo JSON backup and restore passed through the UI. Media recovery, safe rollback and credential exclusion passed with fixtures. Clean-browser Cloudinary recovery and Atlas restore are pending. |

Dashboard, navigation, inventory summaries, reports, settings, accounts and Backup render in the demo. Loading and alert behavior was reviewed in the sign-in, checkout, upload and backup paths. No open local failure was established in the executed scope. Two observed UI defects were corrected. Hosted file inputs stop claiming all cloud uploading is disabled, and rejected local repair status changes now give visible feedback.

**Not implemented.** Returns/refunds, split-tender settlement, full supplier purchasing and receiving, repair-part reversals and a detailed repair payment ledger, real payment or telecom integrations, installment loan posting and repayment, and offline cloud checkout. These remain outside the immediate handover scope unless the owner identifies a requirement.

## Practical QA reconciliation

The original [PRD](PRD.md) and [business rules](BUSINESS_RULES.md) were reviewed against the 20 rows above. Existing counter transactions, manual stock movements, recordkeeping, localized controls, reports and backup remain the working demo scope. Returns, refunds and supplier receipt workflow are expressly pending owner decisions. [Proposed minimum scope](ROADMAP.md#owner-decisions-before-extending-stock-or-billing)

- **Barcode and fixture:** Imported the standalone QA backup through the actual local Backup UI, sent the accessory code one digit at a time plus Enter, and verified that a second Enter did not duplicate the item. Unknown barcode input preserved the cart.
- **Receipts:** The first PDF pass found numeric amounts splitting across lines. The corrected print layout keeps line amounts whole, retains LKR on totals, and uses a short Tamil quantity heading. English and Tamil PDFs passed the synthetic 58 mm and 80 mm render. Actual printer/driver and physical scanner are still manual.
- **UI and recovery:** Kept the theme, screen layout and billing logic. Inspected the bundled print fonts and retained the earlier isolated screen preference and backup evidence. Real-device 100/115/130% readability, cloud recovery and Atlas restore are unverified. [Hardware checklist](HARDWARE_QA.md)

## UI review and manual pass

| Area | Checked locally | Shop check |
|---|---|---|
| Tamil and English | Verified Locale and DOM language settings, text at 130%, and separate icon scale. Existing Inter and Noto Sans Tamil and theme remain in place. | Read the sale, customer, report and failure prompts in both languages and bilingual mode at 100%, 115% and 130%. Check icon labels and clipping. |
| Navigation and responsive layout | Owner module routes render. A demo cashier cannot navigate into Demo Accounts. Reviewed mobile drawer, table scroll and POS breakpoints in CSS. | Check phone-width counter and desktop transitions around the sidebar and cart breakpoints. Verify keyboard focus, drawer dismissal and touch targets. |
| Billing speed | Existing add-by-barcode and checkout worked from synthetic fixtures. No shop timing was measured. | Scan consecutive products and time checkout under normal network conditions. Test a slow response and confirm clear retry behavior without duplicate billing. |
| Errors and loading | Exercised missing credit customer, invalid stock removal and repair amount, stale repair save, offline Atlas rejection and image save states. Reviewed session checking, backup preparation and progress/status announcements. | Verify visible loading, errors and recovery on the actual browser, including offline/reconnect and clean-browser backup. |

The browser automation host and physical printer were unavailable. jsdom provides event, state and record assertions. It cannot verify font shapes, touch layout, a scanner driver, or thermal output. [Client acceptance checklist](TESTING.md#client-acceptance-checklist) · [Minimum connected test setup](ACCEPTANCE_ENVIRONMENT.md)

## Supplier purchasing

Bulk inward, used-device ownership and inspections, supplier returns, supplier payment vouchers and statements are implemented for synthetic local testing. Connected persistence and physical devices require separately approved verification. See the [client requirement register](../QA_REPORTS/purchase-management/01_FINAL_CLIENT_REQUIREMENTS.md).

2026-12-23 · Local purchasing checks passed. The proposed production gate requires a specific Owner, target and revision. Posting remains disabled pending recovery, accounting, privacy and connected acceptance. [Purchasing release review](../QA_REPORTS/purchase-management/15_PRODUCTION_ENABLEMENT.md)

2026-12-23 · The release candidate supports policy-approved Owners and delegated purchasing roles. Empty-state controls and encrypted recovery passed local verification. Connected and hardware acceptance remain pending. [Current release and recovery runbook](../QA_REPORTS/purchase-management/16_RELEASE_RUNBOOK.md)
