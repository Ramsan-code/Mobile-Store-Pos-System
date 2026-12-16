# UI style guide

## Theme

Use the rem and interaction tokens in src/accessibility.css. See [Accessibility](ACCESSIBILITY.md) for size, keyboard, and contrast requirements, and [Localization](LOCALIZATION.md) for copy.

Use the Gunam Mobile palette and photography guidance in [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md). CSS variables live in `src/brand.css`. Existing module styles consume the same green actions, pale canvas, white panels and semantic colors. Use bundled Inter and Noto Sans Tamil, tabular financial numerals, Lucide icons and 10–14px corner radii.

## Workspace

Use the dark green sidebar and contextual top bar, with white cards, readable table headers and compact actions. Keep payment, stock, repair, customer and staff workflows on plain surfaces. Show text next to status indicators. Provider selection uses labeled letter marks and semantic accent colors. Reload remains a local simulation.

## Dashboard and category colors

Dashboard financial cards use the semantic backgrounds in `src/brand.css` with white labels, values and supporting text. The existing net profit value selects a localized profit, loss or break-even label and matching icon. Category identifiers use the shared ten-color palette. The original category IDs have distinct fixed colors, and later IDs map deterministically to a palette entry. Category controls pair the active color with a check and a pressed state. Category labels wrap. Subcategory controls reuse their parent’s color and sit in a separately labeled, indented row. Stock statuses retain their own text and indicators.

## Form controls

Use the shared `--field-border` token for editable control boundaries. Keep input and textarea backgrounds on the existing surface and use the same sizing and spacing as nearby selects. Composite search and amount controls draw a single visible boundary around the wrapper. Use the focus token for the active boundary and keyboard outline. Invalid fields retain the error border alongside the existing validation messages. Keep long, single-line values in their native scrollable inputs.

## Product images

Use a contained thumbnail and a clearly named preview control. In POS the image control sits beside the card’s add-to-cart action in the focus order. The viewer uses the shared dialog, a neutral image surface and controls for zoom and dismissal. The initial image fits its frame and larger zoom levels scroll inside the viewer.

## Responsive and keyboard behavior

Use the sidebar collapse control on desktop and the drawer on screens 820px wide or narrower. The drawer can close through its control, the backdrop or Escape. Keep page layouts within the viewport and scroll wide tables inside their panels. Icon-only buttons require accessible names. Preserve visible focus and usable target sizes. Show chart values through accessible text.

## Printing

Checkout and invoice history share `InvoicePrint`. Styles hide app chrome and render a compact monochrome demo invoice using the browser's chosen paper width and lays it out in document flow so longer receipts can paginate. The receipt includes the photographed store mark, an explicit demo label, configured demo contact information, invoice/customer details, line items with IMEI or SKU, payment, discount, and balance.

Use the Settings patterns for editable forms, image previews, wrapping gallery actions and localized status feedback. Uploaded backgrounds belong only in branded areas. Use centralized custom brand variables and keep semantic status colors independent.

Receipt print styles keep numeric line amounts on one line and show LKR in the totals. The driver chooses page width. See the [58 mm and 80 mm hardware checklist](HARDWARE_QA.md#thermal-invoice).
