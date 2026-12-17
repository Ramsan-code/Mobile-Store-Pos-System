# Selling prices and checkout discounts

## Owner configuration

Open **Products**, edit a product and enter its **Minimum selling price** in LKR. Use the **Without a minimum price** filter to find products still awaiting a decision. A blank value preserves the historic checkout policy. The minimum must be at or below every configured selling price. Reducing or clearing an existing minimum requires a reason. The product record and its audit event commit together. The product minimum and below-cost approval both apply, including during Owner checkout.

Open **Users → Permission management** and select an employee. Under **Point of Sale**, grant **Use discounted prices and checkout discounts**, choose total bill and product discount scopes and enable the applicable percentage or fixed amount types. Under **Checkout discount settings**, enable **Allow manual discount entry** and enter that employee’s maximum percentage. The maximum is stored in basis points, where 375 means 3.75%. An unset policy allows regular checkout and requires Owner configuration before an employee applies discounts. Owner-managed pricing settings are independent of the role templates.

## Calculation rules

1. Start with the authoritative cash, credit or preset discount selling price for each product. The payment method stays independent. The employee limit uses the greater of the cash and selected price as its reference.
2. Apply any authorized manual selling price adjustment, then any percentage or fixed product discount. A fixed product discount applies to the whole line, including its quantity.
3. Calculate a percentage bill discount from the remaining eligible purchase subtotal. Exclude lines using the preset discount selling price from additional discounts.
4. Round percentages to the nearest cent with halves rounded up. Allocate the bill discount proportionally by cumulative eligible line value. The line allocations sum to the bill discount exactly.
5. Check each line after allocation against the minimum times the quantity. Check the combined employee discount against the authorized limit per line and across the cart. Price increases on one line do not offset reductions on another.
6. Apply below-cost controls using the actual product or IMEI cost. The Owner can explicitly approve a below-cost sale that meets the product minimum. The Owner can change a product minimum through its audited form.

For LKR 55,000 plus two LKR 3,000 products, the eligible subtotal is LKR 61,000. At 5%, the discount is LKR 3,050 and the payable amount is LKR 57,950. On a phone priced at LKR 55,000 with an LKR 52,000 minimum, a 10% discount would produce LKR 49,500 and is refused.

The server’s quote response identifies affected products. It returns a maximum safe bill percentage only when the employee may view both minimum prices and costs and use percentage bill discounts. Price changes require cart review. Checkout repeats validation inside the transaction.

## Receipts, reports and leases

Receipts show the subtotal, total discount, bill percentage where applicable, amount paid and balance. Recorded discounts reduce sales revenue once. Gross profit uses net revenue less historical COGS. The printed receipt excludes pricing policy, inventory costs and gross profit.

Phone Leasing validates the base phone selling price independently of service charges and interest. Lease posting still uses the existing local-only gate. Staff cannot use the lease form to apply a price reduction below the configured cash price. Existing lease schedules, allocations and reversals use their agreed terms.

## Used-device selling prices

The checkout resolves the price, cost and minimum from the selected used purchasing unit. Its cash, credit and preset discount terms are independent of the catalogue model. Existing employee discount limits still apply. The original invoice records the charged price, exact device acquisition cost and agreed warranty. Pre-sale pricing changes require the Owner and a reason. See [used-device QA](../QA_REPORTS/purchase-management/05_DEVICE_PRICING_AND_WARRANTY.md).
