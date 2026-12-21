# Verification and remaining checks

| Check | Result |
|---|---|
| `npx vitest run` on Node 24.19.0 | 251 passed across 21 files. Includes required values, invalid/missing data, negatives and large amounts |
| `npx tsc -b`, production Vite build and `git diff --check` | PASS. Existing Vite bundle-size advisory |
| Headed Playwright, one worker per scenario run | Three currency/document cases, three pricing cases, and eight purchasing cases passed |
| POS fixed discount input | Native value remained 100.50. LKR 2,500.50 produced Rs. 2,400.00 after the discount. The percentage field had no rupee prefix |
| Responsive and Tamil | Locally checked Tamil catalogue at 390, 768 and 1440 CSS pixels, with increased display size |
| Historical invoices | English and Tamil, 58 mm, 80 mm and A4. PDF extraction confirmed five complete copies of Rs. 1,000,000.50 per invoice, including both line amounts |
| Repair, lease and reports | 58 mm repair receipt, A4 lease schedule with Rs. 8,882.53 and Rs. 8,882.55, and A4 finance report with a red loss on screen and Rs. -5,000.00 in the PDF |
| Supplier documents | A4, 58 mm and 80 mm payment vouchers and English/Tamil A4 statements. The Tamil statement retained Rs. 93,500.00 outstanding |
| Physical devices and hosted acceptance | Pending separately authorized testing |

Browser execution uses only synthetic local records. Early runs exposed a selector mismatch and line wrapping under 58 mm print. The final browser and PDF text checks verified the corrections. No live data, provider or deployment operation took place.

[Currency browser results](test-results/currency-after-browser.json) · [Repair and lease results](test-results/currency-documents-browser.json) · [Pricing results](test-results/pricing-browser.json) · [Supplier results](test-results/purchase-browser.json)

[English 58 mm invoice](receipts/invoice-en-58-after.pdf) · [Tamil 58 mm invoice](receipts/invoice-ta-58-after.pdf) · [A4 lease schedule](receipts/lease-schedule-A4.pdf) · [Tamil supplier statement](receipts/supplier-statement-tamil-A4.pdf)
