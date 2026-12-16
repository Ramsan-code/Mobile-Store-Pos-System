# Business Rules

## Warranty coverage and replacements

Warranty claims require an original Gunam POS purchase and effective terms. Calculate expiry in Colombo and include the expiry date. Missing historical terms require separate approved evidence. Continue Original is the proposed replacement default. Restart and custom coverage require authorization and cannot shorten the recorded expiry. Original sales, returns, expenses, reimbursements and lease terms remain independent of warranty posting.

## Phone leasing local approval

A handset sale records price and COGS once at handover. The down payment goes to the handset principal first and may cover service only after the handset portion is paid. Monthly flat interest uses the financed amount after the down payment and agreed term. Each installment carries a proportional share of remaining handset principal, service charge and interest. Payments fill oldest unpaid installments and pay principal, service, then interest within each. Only collected service and interest affect POS profit. The ordinary customer credit field excludes lease receivables. Full repayment reversals use a new dated event and the exact original allocation. Keep production posting disabled until client and accounting approval.

## Finance transaction statements

Shop summary and profit use the selected Colombo dates. Individual statement cash totals use the complete matching ledger. Customer credit issued appears separately from recorded receipts. Employee advances and repayments appear as money movements, and salary alone enters the salary line of profit. Repair costs and reload provider costs are recorded costs. They contribute to the shop outflow-and-costs card and carry no inferred payment method. A bank transfer on a manual entry identifies its payment method. Internal business account transfers require their own approved accounting event.

## Phase 09A local validation and capacity

A new mobile reload uses a positive whole-LKR face value, a whole-LKR charge at or above the face value and a whole-LKR provider cost from zero through the charge. The margin equals the charge less provider cost. These existing form rules now apply when Atlas validates newly added reloads. Historical amounts remain intact. [Phase 09A evidence](../QA_REPORTS/capacity-remediation/01_FINANCIAL_VALIDATION_FIX.md)

- All money is LKR. Report periods and daily boundaries use `Asia/Colombo`.
- Sales revenue, cash received, receivables and profit are distinct. Credit repayments settle receivables and are not new sales.
- Sale gross margin is sale value less recorded cost of goods sold. Existing historical sales without line costs may not contribute to cost-based margin.
- Estimated net profit = product gross margin + paid repair margin + completed reload profit + other income − operating expenses − paid salary. Salary advances are cash outflows but are not salary expense until salary is paid. This demo estimate is not audited accounting.
- Employee advance balances apply advances and repayments by business date and entry order within a date. A repayment reduces the current balance to a minimum of zero. Salary payments are tracked separately.
- A repair's estimate, actual cost, charge and amount received are separate. Repair receipt is capped at the customer charge. Outstanding repair charges are not income received.
- A reload is simulated. Profit is customer charged amount less provider cost; credit reloads do not count as received cash and increase the selected customer's outstanding balance subject to credit limit.
- Credit sale requires a customer, and due balance cannot exceed remaining credit limit. Checkout payment records contain only amounts actually received.
- Cash/card POS checkout requires full payment. Credit checkout may have an initial partial payment.
- Phone units are unique physical devices; IMEIs are 14–16 digits and unique. Only In stock units count as available. Sale marks a unit Sold and records movement. Accessory changes record signed movement quantities.
- Product sales decrement stock only after checkout. Credit repayment is not a sale. Returns/refunds are not yet implemented.
- Dashboard sales sum recorded sale totals, including credit sales. Repair earnings are amounts received on repair tickets; estimates and unpaid charges are excluded.
- Daily/monthly reporting groups dates in Colombo time. Sample records are fictional and figures remain demo estimates.
- Do not contact telecom providers or payment services; reload and payment activity is locally simulated.

- Product edits change future sales and leave existing sale amounts, prices, costs and stock quantities intact. Archive products to remove them from checkout and retain their identity for reports.
- Move all assigned products and archive active children before archiving a category. Empty categories with no dependencies can be deleted. Products with stock, device records or history are retained and may be archived. An eligible device removal records a minus-one stock movement. Customers with history are retained and may be archived after their balance is settled.
- Keep at least one active administrator. Disabling an account does not remove its linked employee or salary records.
- New sales capture the invoice header, visible contact fields, text and logo reference at checkout.

## Atlas checkout

Checkout computes all totals on the server in LKR cents and records the current price and cost snapshots. The shop revision serializes changes, and retries reuse a server-tracked checkout key. Stock, invoice, payment and credit changes commit together. Generic updates cannot rewrite completed sales, finance entries or payment history. Returns and refunds remain unimplemented.

Legacy sale items without a recorded cost leave that cost unknown in profit estimates. Reports no longer substitute later catalogue prices for that cost.
