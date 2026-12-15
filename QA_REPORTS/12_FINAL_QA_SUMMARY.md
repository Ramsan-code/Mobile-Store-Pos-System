# Final QA summary · 2026-12-16

The [post-fix quality assessment](post-fix/QUALITY_ASSESSMENT.md) records all four local defect verifications and the current release checks. This file retains the earlier audit baseline.

**Verdict: client handover remains on hold.** Local business workflows passed, with a clipped payroll summary and an overflowing enlarged Tamil invoice preview. Connected identity, Cloudinary persistence, Atlas recovery and shop hardware remain open. The existing 18-workflow production matrix remains three PASS and 15 BLOCKED.

| Inventory or result | Count |
|---|---:|
| Declared screens | 15, plus the fallback checked separately |
| Existing shop feature areas reviewed | 20 |
| HTTP endpoint routes | 2 |
| Visible interactive control observations | 520 instances across 510 page, kind and label groups |
| Captured control groups with a successful action mapping | 283, including shared navigation |
| Distinct successful labelled route and control targets in logs | 118 |
| Audit case rows | 59, including two out of scope |
| Definitive results | 36 |
| Passed | 34 |
| Failed | 2 |
| Blocked | 9 |
| Not tested | 12 |
| Pass rate | 94.4% of definitive audit cases |
| Execution coverage | 63.2% of applicable audit cases |
| Existing automated suite | 92 PASS across nine files |
| Responsive measurements | 140 route and width combinations in R01 |

Control totals cover captured states. Repeated components and dynamic rows can contribute multiple instances. A group with an evidence mapping can have untested instances. The execution matrix links raw browser logs, screenshots and cases. [Execution matrix](03_TEST_EXECUTION_MATRIX.md)

## Findings

- One P2 issue and one P3 issue. The monthly payroll field hides the LKR 20,000 value at 320 px. At 130% Tamil display size the settings invoice preview table extends 127 px past the card. Zero P0 or P1 defects were confirmed in the executed scope. [Defect and evidence](04_BUG_REPORT.md)
- Chromium completed 19 core cases and five additional account, catalog, CSV, backup and media cases. Chrome passed two smoke cases. Both total and line-item persistence were checked for the synthetic workflows that use them. Firefox, WebKit, Edge and physical devices remain outside completed coverage.
- The localhost API contract passed four checks. The npm production dependency advisory scan returned zero reported advisories. Hosted security posture and provider storage remain unverified. [Security audit](07_SECURITY_AUDIT.md)
- TypeScript/Vite build passed with the existing 663.11 kB main-script warning. Timings reflect three local development navigations. [Performance](08_PERFORMANCE_REPORT.md)
- Keyboard tests passed for barcode entry, focus return and Escape. The WCAG review sampled visible controls and language persistence. Full conformance and screen reader testing remain open. [Accessibility](09_ACCESSIBILITY_REPORT.md)

## Provisional quality score

Rubric on a 0–5 scale. 5 requires complete verified evidence for the category. 4 is broad execution with remaining gaps. 3 is partial execution with a major gap or confirmed defect. 2 is a limited subset or a disconnected substitute for key behavior. 1 is source-only evidence. 0 means the category was unavailable for assessment. The points below express confidence in verified readiness within the requested scope.

| Category | Weight | Rating / 5 | Points | Basis |
|---|---:|---:|---:|---|
| Functional correctness | 25 | 4 | 20 | Core local workflows executed. Some control variants and connected workflows remain open. |
| UI and UX | 15 | 3 | 9 | Desktop and mobile screens inspected. Payroll clipping confirmed. |
| Responsive design | 10 | 3 | 6 | Wide viewport sweep and representative interactions. Real devices and narrow content issue open. |
| Security | 15 | 2 | 6 | Loopback and simulated guards plus advisory scan. Hosted and provider assurance open. |
| Performance | 10 | 2 | 4 | Bundle and loopback timing evidence. Production lab and device measurements open. |
| Accessibility | 10 | 2 | 4 | Selected keyboard, semantics and language checks. AA breadth and assistive technology open. |
| Code quality | 5 | 3 | 3 | TypeScript, build and test baseline pass. Lint and deeper static and runtime review remain open. |
| API and database reliability | 10 | 2 | 4 | Local contract, browser storage and simulated provider evidence. Live durability and recovery open. |
| Total | 100 |  | **56 / 100** | **Provisional. Not production-ready under the requested rubric.** |

Approve the payroll and invoice preview corrections, then complete the remaining billing and accessibility checks, test the scanner and thermal printer, and approve isolated connected acceptance after cleanup and access are verified. [Fix roadmap](13_FIX_ROADMAP.md) · [Acceptance run card](../docs/ACCEPTANCE_ENVIRONMENT.md#operator-run-card-for-localhost)
