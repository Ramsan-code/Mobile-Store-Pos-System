# Full regression report

| Command or suite | Outcome | Evidence |
|---|---|---|
| npm test -- --run | Exit 0. **93 tests passed across nine files.** The expanded financial case verifies the ledger, zero floor and refresh. | [Vitest JSON](test-results/vitest.json) · [Console](logs/vitest.log) |
| TypeScript forced build | Exit 0. | [Command status](logs/static-status.txt) |
| npm run build | Exit 0 for the default build and credential-free demo build. The known bundle-size warning remains. | [Default build](logs/build.log) · [Demo build](logs/demo-build.log) |
| All scripted Playwright suites | **66 PASS** across workflows, extended workflows, controls, layout, payroll, recovery, media, receipt rendering and built-demo performance. Four localhost API checks also passed. | [Effective results](test-results/effective-playwright.json) · [Local API](test-results/localhost-api.json) |
| npm run lint and cached Biome | npm run lint exited 1 because the package has no lint script. The Biome checks exited 1 on both the baseline and current worktree and found the same 138 errors and 83 warnings. No new diagnostics. | [Exit codes](logs/lint-status.txt) · [npm output](logs/npm-lint.log) · [Diagnostic comparison](test-results/lint-comparison.json) |

The first broad browser attempt hit a Vite process lock. A separate checkout ran the workflow batches, and a later localhost shutdown interrupted part of the control suite. The retained initial run contains the interrupted results. Cases C04 through C15 all passed on a fresh server, and the remaining preview cases also completed with exit 0. [Vite lock](logs/dev-regression.log) · [Original control attempt](test-results/chromium-controls.json) · [Control retry](retry/test-results/chromium-controls.json)

The ordered browser run passed all selected Playwright cases. Its wrapper exited 1 because the restricted PATH lacked the text-search command used for supplemental receipt checks. The subsequent receipt extraction check verified all four files and the three expected amounts. [Receipt renders](logs/receipt-metrics.log) · [Receipt totals](test-results/receipt-text.json)

No new defect was confirmed in the executed scope. [Release readiness](05_FINAL_RELEASE_READINESS.md)
