# QA progress

Audit baseline `41718af`. The working tree was clean. Started a credential-free exported checkout on loopback. Build, existing tests, browser navigation and control inventory are the first batch. Live provider and physical hardware gates remain in force.

- Discovery completed for 15 declared screens, the fallback, 20 existing feature areas and both API endpoints.
- Node 24 build and 92 existing tests passed. Playwright is available from the existing tool cache. The browser workflow and responsive runs are in progress. No application source changes are authorized during this audit.

## Browser and API checkpoint

- Chromium completed all 19 business, navigation and accessibility smoke cases. Chrome completed navigation and cash sale smoke. Captured and viewed desktop and 320 px route screenshots.
- Four clean loopback API checks passed. The public production dependency advisory query returned zero advisories.
- The 320 px Employees payroll amount is visibly clipped. The responsive rerun adds a dedicated measurement and failure trace. The final matrix will count remaining controls and workflows separately from completed cases.

## Audit checkpoint · 2026-12-16

- Chromium core and extended workflows, responsive sweep, Chrome smoke and loopback API checks completed. Recorded 34 PASS and two FAIL across 36 executed audit cases. The existing Vitest and build results are recorded independently.
- Confirmed QA-01 at 320 px and QA-02 in the Tamil invoice preview at 130%. Failure screenshots, traces and measurements are attached. No app source or dependency changes were made during the audit.
- An early localhost process used the workspace as its working directory and the API returned configured token guards. Discarded those contract results and reran from a credential-free export. Final browser and API evidence came from the isolated run. No provider-backed operation was accepted.
- Next unresolved work is listed by status in [the execution matrix](03_TEST_EXECUTION_MATRIX.md). QA-01 and QA-02 await fix approval. Browser/device and connected coverage remain open as recorded. Previous harness-debug runs are outside the definitive evidence set.

## Headed control-by-control execution · 2026-12-16

- Launched Chromium 149.0.7827.55 in a desktop window with one serial worker. Re-executed all 24 core and extended workflow cases, then the responsive suite. Both reported layout defects reproduced.
- Started separate individual-control execution with per-action UI, network and console records. After initial routes on the credential-free development server, resumed on the clean demo build to shorten resets. An interrupted Products batch is queued for rerun. The matrix retains the exact fixture and execution context for each action.
- Current raw evidence and report are linked from the [headed control matrix](headed/CONTROL_MATRIX.md).

- Completed the headed execution, including definitive retests for the interrupted Products batch and early mobile visibility timing. The current evidence includes 722 individual checks and 49 scripted workflow and loopback API cases. [Execution summary](headed/EXECUTION_SUMMARY.md)

## Resumed from C15 · 2026-12-16

- Read the original reports, grouped and headed control matrices, and browser checkpoint. The final prior browser case was C15 PASS. All 15 local pages and the fallback had been visited. Both localhost API endpoints and all three demo roles had baseline evidence.
- Started new Playwright cases for role-route coverage, repeated checkout, stale-tab checkout, IMEI lifecycle, advances, customer history, catalog reactivation, and a fresh-profile image backup restore. New evidence is written under `QA_REPORTS/resume`. The original browser runs and screenshots are preserved.

- First resumed batch verified repeated Enter records one sale, the stale second tab preserves the committed sale, serialized IMEI lifecycle, customer history after edit, catalog reactivation, and byte-for-byte image restore into a fresh profile. The same-day payroll test showed two saved records with an incorrect displayed balance. A focused follow-up records the persisted entries and displayed value. The role-route case is also being rechecked after waiting for the shell to mount.

- Completed the resumed checkpoint with 14 PASS and two FAIL across 16 new headed cases. D16 was the last new case. The final action was a focused D11 failure capture. QA-03 and QA-04 are documented with screenshots and traces. Provider, physical-device and broader compatibility blockers are recorded with their prerequisites. [Resumed execution matrix](resume/EXECUTION_SUMMARY.md)

## Approved defect fixes · 2026-12-16

- Ordered the four verified P2/P3 defects in the [implementation plan](13_FIX_ROADMAP.md).
- QA-03 passed the original same-day advance repayment, backdated ledger, and November/December salary checks. QA-01 passed the original 320 px reproduction and 27 locale, scale, and viewport combinations.
- QA-04 passed the original narrow form reproduction and the focused-field and localhost cloud guard regression. QA-02 passed the desktop original reproduction. Retaking narrow preview evidence with the table's keyboard scroll region and whole-price formatting after a visual inspection.
- The post-fix evidence is separate from the historical audit. Provider and hardware acceptance scopes still need their existing approvals.

- All four original reproductions now pass. R08 passed 18 preview combinations after adding the bounded keyboard-scroll region and keeping line amounts whole. Completed 39 broader browser regressions and 10 targeted cases. The final full Vitest count is 93. [Final verification](post-fix/QUALITY_ASSESSMENT.md)

## Independent release verification · 2026-12-16

- Retested a3915eb from a clean export. All four original failure cases passed. Recorded 93 Vitest tests, 66 scripted Playwright cases, and two independent browser trials. Production recommendation is NO-GO while approved provider and hardware gates are open. [Release decision and evidence](release-verification/RELEASE_READINESS.md)

## Approved implementation follow-up · 2026-12-16

- The approved application fixes already existed on the current branch. Expanded the payroll and browser automation for the attachment's full and excess repayments, browser refresh, complete viewport matrix, and keyboard submission of a long synthetic token. All four original reproductions passed again.
- The ordered retest captured 63 payroll layout combinations, 18 preview combinations, and four browser-rendered receipts. Historical evidence remains available. [Implementation summary](post-fix/approved-implementation/01_IMPLEMENTATION_SUMMARY.md) · [Before and after](post-fix/approved-implementation/04_BEFORE_AFTER_COMPARISON.md)
