# Confirmed defects

## QA-01 · Monthly payroll amount is clipped on a narrow screen

| Field | Result |
|---|---|
| Severity and priority | P2 medium. The financial summary conceals the amount on a supported viewport. |
| Affected page, feature and role | Employees, monthly payroll summary, demo Owner. |
| Browser and viewport | Playwright Chromium 149.0.7827.55, 320 × 844 CSS px, default demo display size at 115%. |
| Preconditions | Clean localhost demo with the practical QA fixture and the Owner profile. The fixture has one active employee with LKR 20,000 monthly salary. |
| Reproduction | Enter the workspace, open Employees and read the monthly payroll card on the 320 px viewport. |
| Expected | The full amount LKR 20,000 is visually readable. |
| Actual | The card shows `LKR …`. The amount element has 123 px of visible width and 204 px of scroll width. Its computed text overflow is ellipsis. |
| Console and HTTP | The layout suite recorded zero console warnings, console errors or failed HTTP responses. |
| Source | [Monthly payroll component](../src/pages/Employees.tsx#L18) · [Metric and mobile grid CSS](../src/modules.css#L1) |
| Verified cause | The card uses a narrow mobile grid column and the shared metric CSS forces one line with hidden overflow and ellipsis. |
| Proposed correction | Allow the financial value to wrap or give it a wider card at narrow widths, then verify Tamil, English and the three display sizes. |
| Status | Open. Reproduced by Playwright R05. Awaiting approval for an application change. |

[Failure screenshot](screenshots/chromium-R05-failure.png) · [Playwright trace](traces/chromium-R05.zip) · [Assertion and measurement](test-results/chromium-layout.json)

## QA-02 · Tamil invoice preview table overflows its card at 130%

| Field | Result |
|---|---|
| Severity and priority | P3 low. The settings preview looks broken at the supported enlarged display size. This test covers the settings preview. |
| Affected page, feature and role | Settings, invoice preview, demo Owner. |
| Browser and viewport | Playwright Chromium 149.0.7827.55, 1440 × 900 CSS px. |
| Preconditions | Credential-free QA demo with Owner access and the default invoice preview. |
| Reproduction | Open Settings. Choose Extra large display and Tamil, then scroll to the invoice preview. |
| Expected | The headings and amounts stay inside the preview card. |
| Actual | The table’s right edge is at x=1072 and the card’s at x=945. The final columns extend 127 CSS px beyond the card. |
| Console and HTTP | No browser console warnings, errors or failed HTTP responses in R06. |
| Source | [Invoice preview styles](../src/admin.css#L42) · [Shared receipt and preview](../src/pages/Pos.tsx#L167) |
| Cause | The table’s minimum content width with enlarged Tamil headings exceeds the independently capped preview card. |
| Proposed correction | Let the preview table reflow inside its card, then verify both languages and all display sizes. Recheck printed output after the presentation change. |
| Status | Open. Reproduced by Playwright R06. Awaiting approval for an application change. |

[Failure screenshot](screenshots/chromium-R06-failure.png) · [Playwright trace](traces/chromium-R06.zip) · [Assertion](test-results/chromium-layout.json)
