# Decisions

## 2026-12-07 — Language and display
- The client reported small text and icons and difficult English wording. Larger rem-based controls and Tamil localization respond to that feedback. English is the default language and Large (115%) is the default display size.
- UI preferences are independent of the business repository. Printed bills use the primary language. CSV headers remain stable.

## 2026-12-07 — Gunam Mobile presentation
- Use the photographed shop mark with the Gunam Mobile wordmark in the UI. Use photos only for entry and dashboard welcome so the working surfaces remain easy to scan.
- Use a session-only profile selection. The entry screen does not authenticate and direct module links still work. Seed and restored shop settings remain demo data.
- Render the same branded receipt for new and saved sales. Mark configured demo contact details explicitly.

## 2026-12-06 — Operational demo scope
- Telecom reloads are locally recorded demonstrations for Dialog, Mobitel, Hutch and Airtel. Do not claim airtime delivery or contact carrier systems.
- The “online” backup requirement is represented only as an exportable JSON file plus same-browser local backup; real cloud sync requires an authorized backend.
- Finance profit is a transparent demo estimate; salary advances are not expenses until salary paid, repair amounts count when received, and credit reloads do not count as cash.
- Schema v3 adds operations collections through additive migration to preserve LocalStorage data.

## 2026-12-05 — Foundation and inventory
- One phone per stock-unit record; accessories remain quantity-based.
- LocalStorage behind a repository boundary; bundled JSON is seed-only.
- Demo role switching is visual only and stores no passwords.
- LKR and `Asia/Colombo` are project defaults.
