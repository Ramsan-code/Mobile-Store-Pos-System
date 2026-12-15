# Responsive test report

Chromium checked all 14 workspace routes at **320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 and 2560 CSS px**, for 140 route and width combinations. The root document had no measured horizontal overflow beyond the 2 px tolerance. Tables with local scroll regions can still have off-screen columns.

Replayed navigation and a barcode scan at 390 × 844, 768 × 1024, and 844 × 390. The responsive drawer opens and returns focus when dismissed with Escape where it is present. The 320 px Employees payroll metric fails its separate content-width assertion. The 1440 px Settings invoice preview also fails to contain its table at 130% Tamil display size. The candidate element sweep recorded one unnamed control outside the width in 320 px Settings, which needs manual identification before it can be reported as a defect.

Chrome ran desktop navigation and a real cash sale and reprint smoke case. Playwright Firefox launch was blocked in this environment by its Snap/browser integration. Playwright WebKit and Edge were unavailable. Physical devices, mobile virtual keyboards and Safari were not tested.

[Viewport and interaction results](test-results/chromium-layout.json) · [390 px checkout](screenshots/chromium-R02-pos.png) · [Payroll defect](04_BUG_REPORT.md)
