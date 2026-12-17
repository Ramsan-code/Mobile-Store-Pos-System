# Client requirements and local coverage

| Requirement | Local delivery |
|---|---|
| Supplier contact, history and payable | Supplier profile, linked purchase/payment history and individual statements |
| Bulk phones and accessories | Shared catalogue, mixed draft, per-device cost, dual IMEIs and quantity stock |
| Used phones | Restricted evidence, unit inspection, independent prices and historical warranty snapshot |
| Supplier returns | Original purchase validation, Owner approval, dispatch, replacement, refund, credit, repair and rejection |
| Payments and statements | Cash and bank references, initial and subsequent payments, vouchers and paginated balances |
| Employee access | Explicit page/action grants, server checks and Owner-only financial and evidence actions |
| Customer exchange or trade-in | Excluded by client decision |

Optional supplier invoices and proof use reference metadata in local QA. The shop must approve private handling and retention before live use.

## Acceptance evidence

| Final requirement items | Local result |
|---|---|
| 1–8, ten serialized phones, mixed new/used stock, bulk accessories, costs, dual IMEIs and duplicate rejection | PASS across automated and headed checks |
| 9–17, seller checks, private reference, held stock, price, protected minimum, warranty and discount enforcement | PASS in synthetic QA. Private document storage requires separate approval |
| 18–27, eligible returns, partial quantities, duplicate and sold-stock rejection, replacement, refund, credit, repair and rejection | PASS in automated checks, with the partial credit flow also exercised in Chromium |
| 28–38, payments, balances, vouchers, pagination, reconciliation and employee rejection | PASS across automated and headed checks |
| 39, English and Tamil screens | PASS in the headed app |
| 40, A4, 58 mm and 80 mm | PASS for Chromium PDF output. Physical hardware remains unverified |
| 41–44, adjacent module regression | PASS in the complete automated suite. A used-device POS checkout also ran in Chromium |
| 45, excluded customer exchange or trade-in | Confirmed by code scope review |
