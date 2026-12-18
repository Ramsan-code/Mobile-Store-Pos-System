# Root causes at baseline 617ffc6

| Complaint | Local finding | Baseline source |
|---|---|---|
| New Supplier and New Purchase hidden | The frontend coupled visibility to a list response's `writable` flag. Standard Vite and hosted handlers omit the isolated test opt-in. | `src/pages/Purchasing.tsx:122–135`, `vite.config.ts:12`, `server/atlas/handler.mjs:56–60` |
| Record Payment missing or inaccessible | Same visibility gate. The form required pasting an internal purchase ID and had no balance lookup. | `src/pages/Purchasing.tsx:132–134,178–182` |
| New Return hard to find | Same gate; action appeared below results. The form used raw purchase, line and unit IDs without a draft stage. | `src/pages/Purchasing.tsx:231–238,419–426`, `server/atlas/purchases.mjs:491–503` |
| Generate Statement missing | Supplier selection implicitly fetched results. No named Generate action; only a print action appeared after a successful query. | `src/pages/Purchasing.tsx:47–55,149–155` |
| Owner grants | The protected admin role supplies all registered grants independently of overrides. | `shared/employee-access.mjs:155–171` |
| Hosted or stale build | Latest verified provider evidence in the repo predates the purchasing commit. Current hosted bundle is unverified. Source does not register a service worker. | `docs/DEPLOYMENT.md:40,77`, `git log` |

At 320 CSS pixels and 130% display size, the dashboard had overflow in both English and Tamil. In headed Chromium the absolute-positioned visually hidden sales-chart labels extended beyond the chart scroller into page coordinates. The chart item now supplies the positioning context in `src/brand.css:166`. The original reproduction is in [before screenshot](14_SCREENSHOTS/dashboard-overflow-before.png).
