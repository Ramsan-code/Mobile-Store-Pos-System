# Local regression results

| Check | Environment | Outcome |
|---|---|---|
| `npm test -- --run` | Node 24.19.0, Vitest | PASS, 203 tests across 17 files |
| Employee access policy and endpoints | Real handlers, simulated identity and transactional workspace | PASS, 11 cases |
| Permission editor | React and jsdom | PASS, two cases |
| `tsc -b` | Local checkout | PASS |
| Firebase-mode `npm run build` | Synthetic Firebase build identifiers, no provider calls | PASS, with Vite's bundle-size warning |
| `git diff --check` | Local checkout | PASS |
| Headed Playwright | Requested loopback server and Chromium | BLOCKED, automatic review could not run due to exhausted workspace credits |
| Hosted and live provider checks | Production and isolated providers | NOT TESTED |

The delegated Finance regression uncovered a directory initialization error when the employee could see no ledger parties. Initialized all directory collections before applying the employee filter and reran the full suite.
