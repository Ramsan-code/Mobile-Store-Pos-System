# Barcode and price labels · 2026-12-23

**Local verification passed. Physical printer and scanner acceptance remains open. Production and handover remain NO-GO.**

## Follow-up audit · 2026-12-23

The requested feature was already implemented in the workspace, so this follow-up made no application or schema changes. The full suite passed 295 tests across 24 files on Node 24.13.0 and `npm run build` passed TypeScript and Vite compilation with the existing large-chunk warning. The existing headed script was attempted against the available loopback app but could not start because `playwright-core` is not installed. No new browser, PDF or scanner-decoder result is claimed here; the headed outputs below are the earlier recorded evidence. Physical printer and scanner behavior, and hosted employee acceptance after separate authorization, remain blockers.

## Operator workflow

Use the local Administrator profile. In **Products**, choose **Print price label** on a row, a card or the product details. **Print labels** loads the current page of active products. Narrow the list with the existing category, subcategory and search filters. Clear the selection to pick specific rows. Select a device by its IMEI and check the number of copies. **Inventory** also has a per-product action. In an authorized purchasing workspace, open a confirmed purchase for the received quantities or select a sellable phone individually. The standalone demo has no connected purchase ledger.

Select cash (default), credit or discount, then review each sticker using the preview list. A missing price blocks printing. Prices come from the current catalogue or the purchased used unit. Select the fields and media size. The **IMEI** option is off by default. A device code identifies one physical unit across both SIMs. Names too long for the available line end with an ellipsis. Use a wider stock or include SKU for similar names. Unsupported dimensions or codes block barcode printing.

Choose **Print**, then the installed printer or PDF destination. Match the paper size, disable headers and footers, and use actual size. Gap adds blank feed after the sticker. Leave it at zero if the driver already handles the gap. There is no silent printing or printer service. Check the driver before using any preset.

A sticker identifies the item, never the sale price. Scan into POS and verify the intended selling price type. If an old sticker differs, pause checkout, explain the current amount to the customer and ask an authorized employee to reprint and replace it. Follow existing pricing approvals for any adjustment. Reopen the dialog after edits. Authenticated printing rereads the authorized data and stops for review if it changed.

## Evidence

| Requirement | Local result |
|---|---|
| 1–2, 11–13 | JsBarcode native EAN-8, EAN-13 and UPC-A format tests, leading zeros and Code 128 fallback. Manufacturer values remain strings. Blank codes use GM and a stable ID-derived suffix. GD identifies a device. Catalogue validation checks case-insensitive collisions. App tests scanned a generated code after repricing and a device code followed by its second IMEI. |
| 3–5, 9–10 | Single and bulk, selection, quantities, cash, credit and discount values, Rs. 55,000.00 and missing-price guards. [Desktop preview](preview.png), [bulk PDF](bulk.pdf) and [two copies](copies.pdf). |
| 6–8 | Simulated confirmed purchase UI printed three accessories and one individually priced used device. The individual device flow stopped on a price change and printed after review. Only read operations were invoked. |
| 14–17 | Headed Chromium 149.0.7827.55 on loopback with a disposable synthetic fixture. English desktop and [Tamil at 390 px and 130%](tamil.png). Long names, large currency values, optional IMEI, product details and inventory actions. All five presets plus rotation and custom feed. |
| 18–20 | Simulated Atlas denied unauthorized and revoked access, withheld units without Inventory access and excluded protected financial fields. App database equality checked after printing. Existing cash, card, credit, stock and invoice tests passed. |

[274 tests across 23 files](tests.log) passed on Node 24.19.0. The [TypeScript and production build](build.log) passed with the Vite chunk-size warning. The final build was written outside the repository to preserve the tracked distribution.

[Measured sizes and decoder results](print.log) cover ten pages. The browser print entry point was intercepted and the mounted print content exported using Chromium PDF generation with CSS page size. Each page was rasterized at 203 dpi using pdftoppm and decoded independently with ZXing. The rotated sample was turned upright before decoding. All ten matched the expected identifiers. This is software evidence only.

| Media | Sample |
|---|---|
| 40 × 20 mm | [Two discount labels](copies.pdf) |
| 50 × 25 mm | [Medium](medium.pdf) |
| 50 × 30 mm | [Four different labels](bulk.pdf) |
| 60 × 40 mm | [Wide](wide.pdf) |
| 70 × 40 mm | [Tamil name and large amount](tamil.pdf) |
| Custom 55 × 40 mm, 90° and 2 mm gap | [40 × 57 mm feed](rotated.pdf) |

[Headed test](headed.cjs) expects Playwright Core and Chromium, the project root as working directory and a demo Vite server at 127.0.0.1 port 5267. It blocks non-loopback browser requests. [Decoder](decode.cjs) takes upright PNG paths and uses temporary QA packages @zxing/library and pngjs. Only JsBarcode was added to the app.

## Files and boundaries

- Shared identity and allowlisted price projection in shared/retail-labels.mjs and its declaration. Permission registry in shared/employee-access.mjs. Server read and uniqueness checks in server/atlas/catalogue.mjs and schema.mjs. Client read in src/repositories/atlasRepository.ts.
- src/App.tsx provides the label source. src/components/LabelPrinter.tsx, src/utils/labels.ts, src/labels.css and both locale dictionaries implement selection, layout and print. Products, CatalogAdmin, Inventory, PhoneUnits, Purchasing, Pos and utils/catalogCategories integrate the workflow.
- Tests in src/App.acceptance.test.tsx, src/utils/labels.test.ts and server/atlas/catalogue.test.mjs. Dependency manifest and lock updated. Documentation includes RBAC, hardware QA, feature review, testing, progress, tasks and changelog.
- Up to 50 product IDs per authenticated lookup, 500 available devices per lookup and 500 copies per job. Split larger selections. Internal codes are derived, with no database, seed or price changes. Existing hosted catalogue search uses stored barcode fields. Search by SKU or name there for a derived barcode.
- Physical media alignment, DPI, driver support, repeated feed and real scan acceptance are pending. No live provider access, deployment, purchase posting or permission changes were performed.
