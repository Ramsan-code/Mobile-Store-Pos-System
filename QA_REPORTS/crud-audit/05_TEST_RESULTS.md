# Local verification results

| Evidence | Result |
| --- | --- |
| [Baseline screenshots](before-browser.json) | Captured Products, Categories, Customers and Employees before the changes using a disposable demo. |
| [Focused headed browser](after-browser.json) | Seven workflows passed. Verified both successful and canceled removal, blocked references, archive/restore, IMEI stock movement, stale edits in a second tab and unchanged historical ledgers. Ten confirmation layouts passed at 320, 375, 768, 1024 and 1440 px in English and Tamil at 130%. |
| [Firebase-mode Accounts browser](accounts.json) | Simulated provider responses. Verified cancellation without a write, correct feedback for an injected 503, successful disable on retry, activation and no Owner disable control. The response error in the log is the injected 503. |
| Existing headed browser regressions | 42 distinct cases passed across [workflows](regression/test-results/chromium-workflows.json), [role and workflow checkpoint](regression/test-results/chromium-resume.json), [controls](regression/test-results/chromium-controls.json), [extended](regression/test-results/chromium-extended.json) and [layout](regression/test-results/chromium-layout.json). |
| [Final repair and backup recheck](final-recheck/test-results/chromium-workflows.json) | Repeated the existing repair and portable backup cases after the final paid-repair and import checks. |
| Automated | 162 Vitest tests across 12 files. Simulated transactional MongoDB tests exercised explicit record-level audit, cashier denial, missing authorization, history and dependency protections, duplicate/stale saves, archived-customer checkout rejection and atomic rollback on an injected movement-store failure. |
| Build | Forced TypeScript and the Firebase-mode production build passed on Node 24.19.0. Vite retained its existing bundle-size advisory. Git diff whitespace check passed. |

During implementation, an early suite run found the removal-movement validation before its declaration. Moving it after movement collection fixed that failure. A later test expected 422 for deleting sales, but the existing permission gate correctly rejected the unsupported write with 403. The test was updated to verify 403. The final paid-repair browser recheck initially selected the original fixture, which had no paid repair. The recheck then used a disposable synthetic ticket with an existing payment and passed. Final results are above.

No financial reversal flow ran because there is no approved reversal implementation. Tests verify that posted records cannot be silently deleted or rewritten. No hosted browser, live Firebase, live Atlas or live Cloudinary verification ran.
