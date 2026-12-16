# Global form visibility follow-up

The update is local and awaits owner visual approval. Headed Chromium ran against loopback builds. The Firebase-mode UI used a synthetic signed-in identity and in-memory account and workspace responses. The demo used disposable browser profiles and the approved synthetic fixture.

## Root cause and fix

On the original revision `a9ff875`, Chromium DevTools found Tailwind Preflight's `border: 0 solid` and transparent background on Business profile text inputs and textareas and on Employee login accounts for Full name, Email and Phone number. The dropdowns matched a separate `.settings-grid select` rule and rendered a 1 px border. The shared fix already present in the starting revision `892ad8f` restored the resting borders on both pages. [Original computed styles](original.json) · [Starting revision verification](baseline.json)

The follow-up fixed pale focused borders inherited from older POS, repair and reload styles. The existing focus color raised the measured border contrast against white from 2.35:1 to 4.95:1 on those controls. The shared invalid-state border retains priority. At 320 px and 130% in Tamil, the native Employee record dropdown clipped the selected Tamil text because a higher-specificity selector overrode the mobile height. The shared Settings rule now reserves room for the wrapped value. [Focus baseline](focus-probe.json) · [Final computed styles and results](after.json)

## Screenshots

| Screen | Original, before the shared visibility fix | After this follow-up |
| --- | --- | --- |
| Business profile, desktop | [PNG](original-business-desktop.png) | [PNG](after-business-desktop.png) |
| Business profile, mobile | [PNG](original-business-mobile.png) | [PNG](after-business-mobile.png) |
| Employee login accounts, desktop | [PNG](original-accounts-desktop.png) | [PNG](after-accounts-desktop.png) |
| Employee login accounts, mobile | [PNG](original-accounts-mobile.png) | [PNG](after-accounts-mobile.png) |
| Employee account dropdown, Tamil at 130% | [Starting-revision clipping](baseline-accounts-tamil-clipped.png) | [320 px after](after-accounts-tamil-320.png) |

[Read-only account email](after-accounts-readonly-email.png) · [Business profile in Tamil](after-business-profile-tamil-320.png) · [Login in Tamil](after-login-tamil-320.png)

## Verification

- The 180 layout checks covered Employee login accounts, Business profile and Firebase sign-in at 320, 375, 768, 1024 and 1440 px, English and Tamil, all three text sizes, and the app's default and high-contrast modes. The app provides these display modes. The demo also exercised emulated system forced colors.
- The focused audit inspected login email and password, global product search, native date and select controls in connected invoice history, IMEI and serial management, the category editor and Settings. Dashboard had no editable filters.
- The demo audit covered 67 controls in Business profile, display settings, Products, Inventory, Customers, Credit, POS, checkout, Repairs, Reloads, Employees, Payroll, Expenses and invoice search. It measured at least 3.61:1 boundary contrast and 5.82:1 text contrast against the field backgrounds. It verified existing required, email and phone validation, keyboard focus order and a disabled POS discount. [Demo audit and layout results](demo/after.json)
- Verified password entry and the reveal control on the Firebase-mode login screen. Created and edited a disposable Employee login account through the actual UI with simulated provider responses, selected the Manager role and employee record, and verified native email validation and the read-only email during edit. Saved all six Business profile values and verified them after refresh in both environments.
- Twelve existing headed Playwright workflow cases passed, including cash and credit checkout, stock adjustment, category and product creation, customer repayment, repairs, finance, payroll, reloads, Settings, demo accounts, and all four image controls. [Workflow results](demo/regression/test-results/chromium-workflows-preview.json) · [Demo account and file controls](demo/regression/test-results/chromium-extended-preview.json)
- All 152 Vitest tests across 11 files, forced TypeScript, the production build and `git diff --check` passed. Vite emitted its existing bundle-size advisory.

## Modified files

- `src/accessibility.css` contains the only application changes.
- `docs/CHANGELOG.md`, `docs/PROGRESS.md`, `docs/STYLES.md`, `docs/TASKS.md` and `docs/TESTING.md` record the work.
- `QA_REPORTS/global-form-visibility/` contains the before and after evidence.
