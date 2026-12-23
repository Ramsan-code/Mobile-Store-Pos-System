# Small barcode stickers · 2026-12-23

**Local checks passed.** Physical printer, scanner and hosted acceptance remain outstanding.

## Set up the roll

1. Measure one sticker face in millimeters. In **Settings → Printer & Barcode Settings → Barcode stickers** choose **Custom Size** or a preset. Enter the width and height without the gaps.
2. Choose **Price + Barcode** for a compact layout. Adjust visible fields separately. Open **Gaps, margins and offsets** for four margins, two gaps and signed position corrections. Offsets move the content within the margins before rotation. One page represents one sticker. The two gaps add blank space on the right and at the end of the feed. Leave them at zero if the driver supplies the gaps.
3. Open **Barcode and font settings**. Use the actual head resolution. Barcode height zero fills available space. A positive height is fixed. Choose a module width that fits both the resolution and the identifier. The app never substitutes a shorter value or scales the bars down to fit.
4. **Save Settings** applies a browser override. **Save shop sticker default** saves only the sticker fields via the Owner settings path, switches this browser to the shared sticker default and leaves other tills' overrides in place. **Reset to Defaults** loads the factory draft. Save to apply it.
5. Use **Test Barcode Label Print**. For a multi-copy job choose **Print one test sticker** first. Select the installed printer, match the displayed driver size, choose actual size, turn off headers and footers and check physical alignment. Verify DEMO-0001 in **Barcode Scanner Test**.
6. Open Products, Inventory or an authorized purchase or phone detail to print the actual code. Product and device identifiers can require more space than the demo code. Check the exact item before running a batch.

## Fit checks

The existing JsBarcode encoder preserves valid EAN and UPC values and uses Code 128 for internal identifiers. The layout reserves 12 modules on each side of the encoded pattern. It checks the requested module width against the DPI (at least two nominal dots) and app floors of 0.165 mm for Code 128 and 0.24 mm for retail codes. The bar height must be at least 5 mm. These are software limits, not certification of print quality or retail standards compliance.

At 0.25 mm per module, DEMO-0001 requires 147 × 0.25 = 36.75 mm before margins. At 0.17 mm it needs 24.99 mm. A 15 mm sticker cannot fit this test identifier. The [warning](blocked.png) prevents printing in that case. Test with compatible stock or a legitimate shorter code for the actual item. Keep existing manufacturer codes unchanged.

## Evidence

[Setup controls](controls.png) · [Product preview](compact.png) · [Tamil preview](tamil.png) · [Headed run](headed.log) · [PDF measurements and decoding](print.log)

| Case | Output |
|---|---|
| 15 × 10 mm compact | [One label](smallest.pdf) and [90° rotation](rotated.pdf). Synthetic code 12, Rs. 850.00, 0.17 mm modules, 300 DPI. |
| 30.5 × 15.25 mm custom | [One test sticker](one.pdf), [three tests](three.pdf) and [three product labels](product.pdf). A 0.5 mm horizontal and 0.75 mm vertical gap give a 31 × 16 mm driver page. Left and top margins of 1.5 and 1.25 mm plus offsets of +0.25 and −0.25 mm placed the content box at 1.75 and 1 mm. Bars were 6.25 mm high. |
| Tamil, 390 px at 130% | [Three stickers](tamil.pdf) with a localized product name, human-readable DEMO-0001 and price. |
| Bulk | [12 pages](bulk.pdf) with a short code, two different GD device identifiers and EAN-13. Three copies per item. The narrow selection was blocked before widening it. |

The [Playwright script](headed.cjs) uses a disposable practical fixture on a localhost demo at port 5267, started from the project root with Playwright Core available. It intercepted window.print and exported the physical CSS pages in headed Chromium 149. All seven PDFs produced the expected counts. The [ZXing check](../barcode-label-printing/decode.cjs) decoded all 24 pages rasterized with pdftoppm at 300 dpi, with the rotated sample turned upright. Chromium rounds PDF page dimensions slightly. Verify actual millimeters with a ruler on the device.

[286 automated tests](tests.log) passed across 24 files on Node 24.19.0. [TypeScript and production build](build.log) passed with the Vite chunk-size warning. Coverage includes preset fit, old device preferences, POS scans, saved shop defaults, simulated authorization and purchase and used-device selections. Database snapshots confirmed that printing left records unchanged. The explicit shop save changes configuration, audit history and revision only.

## Hardware sign-off

Record printer and scanner models, driver, DPI and sticker pitch. Verify 1:1 scale, blank borders, contrast, first and last label positions, readable Tamil, feed and scanning with the actual codes. The physical device and live provider checks remain unverified. No production changes or deployment were performed.
