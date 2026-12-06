# UI Style Guide

## Tokens
- Primary `#2563EB`; background `#F8FAFC`; surface `#FFFFFF`; text `#0F172A`.
- Success `#15803D`; danger `#B91C1C`; warning `#B45309`; border `#E2E8F0`.
- Typography: Manrope for prominent headings, DM Sans for interface copy; system fallback remains available.

## Interface
Use a white left navigation rail, compact top bar, pale slate page background, white rounded panels, restrained borders and blue primary actions. Keep tables scannable and show explicit empty and low-stock states. Use Lucide icons consistently for navigation, status and common actions; pair unfamiliar actions with short text labels and accessible names. Keep touch targets usable and allow horizontal table scrolling on narrow screens.

Telecom reload selection uses simple text/letter marks rather than third-party carrier logo assets. Keep provider selection clearly labeled and mark the transaction flow as simulated.

## Responsive/accessibility
Desktop navigation becomes a dismissible drawer on small screens. Use semantic navigation, headings, labels and buttons; icon-only controls require accessible labels. Retain keyboard focus visibility and adequate contrast when expanding the component set.

## Printing
The checkout invoice uses browser printing. Print styles hide the app chrome and include shop details, invoice/customer information, line items, IMEI/SKU, totals, discount, amount received, balance and payment type.
