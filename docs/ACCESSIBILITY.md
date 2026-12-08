# Accessibility and usability

## Client-reported needs

The client reported that text and icons were too small, some text was difficult to read, and some English terms were difficult to understand. The priority is an easy-to-learn counter workflow for users who prefer Tamil or need larger controls. The existing Gunam Mobile identity remains the visual reference.

## Audit and changes

The pre-change styles included 8–12 px labels and table text, compact quantity and icon controls, placeholder-led search, small payment labels, and dialogs with no initial focus or Escape handling. The workspace had no global display or language control. The audit covered demo entry, navigation, dashboard, sales and printing, products, stock, customers and credit, finance, repairs, reloads, staff, reports, backup, and users.

## Design requirements

- Use 28 px page headings, 20 px section headings, 17 px navigation, 16 px body/table text, 18 px inputs, and 14 px supporting text at Normal. Start dashboard values at 30 px and the billing total at 36 px. Give Tamil labels room to wrap.
- Use 24 px navigation and primary-action icons and 28 px quick-action icons as defaults. Keep readable labels on important actions and accessible names on close and quantity controls.
- Aim for a 44 × 44 px touch target and 48 px primary actions at Normal. Scale with the selected display size and browser text settings.
- Target WCAG 2.2 AA where applicable. Use visible focus, named controls, error alerts, and text alongside status colors. Aim for 4.5:1 for regular text, 3:1 for large text, and 3:1 for essential control boundaries and indicators.
- Shared dialogs focus the dialog, cycle Tab, close with Escape, and restore focus when the original trigger remains available. Wide data tables scroll within their panels.

English and Large (115%) are the initial defaults. Users can choose Tamil or bilingual, 100%, 115%, or 130%, high contrast, and reduced motion. Display scaling uses rem tokens and respects browser text resizing. Reduced motion also honors operating system preferences. Printed bills retain paper-appropriate sizes.

## Client acceptance session

Use a separate demo browser profile. Let the client complete each task without coaching. Mark each result as independent, required help, or blocked. Record the screen, unclear word or control, and suggestion beside the task.

1. Search for a product by name or barcode.
2. Add it, check the total, and complete a sale.
3. Print or preview its bill.
4. Record a small operating expense.
5. Find a customer's outstanding credit.
6. Register a repair and find the new ticket.
7. Record a simulated mobile reload.
8. Open today's report and identify its estimated net profit.
9. Change the language and return to billing.
10. Increase display size and find the checkout button.

Record preferred defaults and any terminology changes. Client acceptance, physical printer testing, and a full WCAG audit are pending. See [Testing](TESTING.md) for engineering verification.

Icon size can be adjusted separately from font size. Use labeled or named upload controls, live feedback and a keyboard-accessible preview. Branding colors preserve body and action text contrast through dark primary and sidebar values and automatic accent foregrounds.
