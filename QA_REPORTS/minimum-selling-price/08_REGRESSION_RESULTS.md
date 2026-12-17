# Regression results

| Check | Result |
|---|---|
| Full Vitest suite on Node 24.19.0 | PASS. 216 tests across 18 files |
| Dedicated minimum-price and discount suite | PASS. 13 cases against the real API handlers with simulated Firebase identity and a transactional local adapter |
| TypeScript and Firebase-mode production build | PASS. Vite reported its chunk-size warning |
| Database records | Synthetic fixture only. Protected minimum price changes, version conflicts, stock and sale preservation, lease base price and repeat submission verified |
| Hosted verification | NOT TESTED. No production or connected cloud mutations |

The regression suite includes the existing catalogue, checkout, lease, warranty, reports, financial and employee policy tests.
