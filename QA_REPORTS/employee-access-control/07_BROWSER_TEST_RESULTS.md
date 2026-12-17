# Browser test results

**BLOCKED** Headed Chromium launch for the synthetic local POS was rejected by automatic approval review. The reviewer reported the workspace was out of credits and could not complete automatic review. The command did not run.

The [prepared Playwright harness](../../qa/employee-access-browser.mjs) checks Owner assignment, Repairer intake, Cashier catalogue and checkout, direct navigation, active-session revocation, logout and Tamil mobile layout. It records API responses and page errors and saves screenshots and failure traces when run. The two simulated DOM checks recorded separately in [regression results](09_REGRESSION_RESULTS.md) do not verify headed-browser behavior.
