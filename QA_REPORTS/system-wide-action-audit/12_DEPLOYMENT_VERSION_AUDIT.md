# Deployment and installed-app audit

| Item | Evidence |
|---|---|
| Workspace before fixes | Git main at `617ffc6`, local tracking ref `origin/main` matched |
| Purchasing introduced | `c41c5e2` in local history; `617ffc6` added bulk-flow evidence |
| Last independently observed production revision recorded in checkout | `d040072b1f7d9eb6dc4fc628b0b999be5a9e6173`, Vercel Ready. See [deployment evidence](../../docs/DEPLOYMENT.md#deployment-readback) |
| Current hosted Vercel alias, assets, installed client window and cache | UNVERIFIED. Only local source and historical evidence reviewed during this task |
| Service worker / manifest | Repository source, HTML and build configuration show no service-worker registration, web-app manifest or PWA plugin |
| Local assets | Fresh locally built hashed Vite assets served to headed Chromium; production-equivalent build and synthetic Firebase-mode build reported separately |

The older verified deployment predates the purchasing commits. Even if the current hosted build includes them, the server would still reject purchasing writes because the approved flag is local synthetic only. Installed-app state and stale assets require separate read-only verification before drawing any client-side conclusion. Clearing site data could affect local POS records.

`git ls-tree d040072` confirmed the historical revision lacks both the purchasing React page and the purchasing Atlas module. This local release built `index-B-DKGRhL.js` and `index-DbgXI67r.css` in standard mode. The fixture used a separate build with synthetic Firebase configuration.
