# LKR currency audit

| Surface | Original behavior | Currency boundary |
|---|---|---|
| POS, cart, checkout, settings invoice preview, sale and historical invoices | Separate POS formatter and unprefixed printed line amounts | Shared formatter for all prices, totals and discounts |
| Customers, employee and payroll records, stock valuation, mobile reloads | Per-page whole-rupee formatters | Shared formatter preserves cents |
| Dashboard, charts, catalogue details, repair, warranty, leases, supplier and finance | Shared formatter used a locale-specific code and variable decimals. One product minimum message bypassed it | Shared `Rs.` format and explicit cents-to-rupees conversions at existing presentation boundaries |
| Entry forms | Mixed label-only currency hints and a dollar-shaped reload icon | Visual Rs. prefix around native numeric fields, outside the accessible label and value |
| Reporting and exports | Currency UI and numeric machine-readable CSV | UI and print use Rs. format; data formats continue to carry numeric values |

Warranty acceptance and collection receipts currently identify custody, quantities and coverage. Their associated Owner cost displays use the shared formatter. Existing app print views and browser-generated report PDFs were used for QA. No new transaction types or export formats were introduced.
