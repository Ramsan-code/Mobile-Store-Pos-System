# Approved defect implementation plan · 2026-12-16

The audit identified two P2 and two P3 defects. There are no verified P0 or P1 issues in the current reports.

| Order | Defect | Implementation | Playwright verification |
|---|---|---|---|
| 1 | QA-03 · P2 advance balance | Apply employee advances and repayments in ledger order, keeping recorded payments and the existing zero floor. | Repeat D05 with the same-day LKR 2,500 advance and LKR 750 repayment. Verify the LKR 1,750 balance, month totals, and backdated records. |
| 2 | QA-01 · P2 payroll clipping | Reflow the existing employee summary cards at narrow widths and keep financial text visible. | Repeat R05 at 320 px. Verify the full amount across locales and display scales and collect narrow and desktop evidence. |
| 3 | QA-02 · P3 invoice preview overflow | Let the existing preview table reflow inside its card. Scope the layout to the settings preview. | Repeat R06 in Tamil at 130%. Check the preview at narrow and desktop widths and rerender 58 mm and 80 mm receipt layouts. |
| 4 | QA-04 · P3 token input clipping | Constrain the development authorization label and field to their form width. | Repeat D11 at 320 px. Verify field entry, focus and the existing unconfigured localhost response. |

Preserve historical screenshots and traces. Store post-fix evidence separately, update each defect after verification, and run the full Vitest suite, TypeScript build, Vite build, and available lint checks. Hosted acceptance and physical hardware checks retain their existing approval requirements.
