# Product Requirements — Mobile Store POS

## Goal
Build a simple, responsive management and point-of-sale demo for a Sri Lankan mobile store. Use shared fictional data, LKR and `Asia/Colombo`. The connected mode uses Firebase Authentication and server-managed roles. Financial reports are estimates. Telecom and external payment processing remain simulated or outside the app.

## Product organization

Owners and Managers can maintain two levels of bilingual categories. Products can belong directly to a parent or to one subcategory. Products and Inventory support both filters. POS shows sellable products under the parent or chosen child, with barcode, IMEI and serial entry independent of category selection.

## Users
- **Administrator**, **Manager** and **Cashier** are available as demo roles. Connected roles are enforced by the server. Live Owner sign-in is developer-confirmed; connected acceptance remains open.

## Product owner requirements and delivery
- **Client usability feedback:** use readable type, clear labels, larger targets and familiar Tamil. Provide Tamil, English and bilingual modes plus display, contrast and motion preferences. English and Large (115%) are the initial defaults.
- **Mobile sales and billing:** implemented demo checkout with product search/barcode entry, cart, discount, IMEI selection, cash/card/credit settlement and printable invoices.
- **Stock management:** per-device phone IMEI, serial, color, condition, cost and status; accessory quantity adjustments and movement history. Product and category editing is available. Supplier and receiving workflows remain incomplete.
- **Customer management:** customer records, purchase history, credit balances and repayment recording.
- **Daily income and expenses:** finance page records income and operating expenses by date.
- **Profit calculation:** estimated sales margin + repair margin + reload margin + other income less operating expenses and paid salary. Reports label figures as estimates; tax/accounting treatment is not implemented.
- **Invoice printing:** browser print layout and invoice history/reprint page.
- **Daily and monthly reports:** sales, expenses, repair receipts and reload results with CSV export, using Colombo calendar dates.
- **Repair management:** log/edit/search jobs, status lifecycle, dates, estimated/actual costs, customer charge and received amount.
- **Offline/online backup:** JSON export/import works locally; a same-browser demo backup is available. Connected Owner export can recover missing synced media from the authorized Cloudinary environment. A live restore drill remains pending in the isolated Atlas target. Scheduled cloud backup and offline connected checkout are not implemented.
- **Admin/user:** manage demo roles, employee links, shop details, branding, invoice settings and media through the interface.
- **Employee salary:** employee profiles, salary/advance/payment records and balance tracking.
- **Dialog, Mobitel, Hutch, Airtel reload:** simulated reload recording with customer number, face value, provider cost, charged amount, profit and settlement mode. No carrier API or airtime transfer is called.
- **Dashboard and UI:** data-backed sales/repair/reload highlights, responsive navigation, Lucide icons and simple labeled controls.

## Constraints
- React, Vite, TypeScript, Tailwind CSS, React Router and Lucide React.
- Seed JSON is read-only in the browser; runtime data persists through a repository boundary in LocalStorage and can be exported as JSON.
- Do not connect a real backend, payment processor, SMS service or telecom API without explicit approval.
- Preserve saved browser data during schema migration; demo names and numbers are fictional.

See [Admin Panel](ADMIN_PANEL.md) for the client self-management workflows.

## Atlas phase

An opt-in development workspace uses MongoDB for settings, media metadata, inventory, customer records, billing, repairs, reloads, finance and staff modules. Hosted access and production migration require authentication and migration approval.

See the [20-workflow acceptance review](FEATURE_REVIEW.md) for current evidence and manual checks.
