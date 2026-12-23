# Printer and barcode settings · 2026-12-23

**Local verification passed. Physical hardware and hosted acceptance are pending.** Production promotion and handover remain NO-GO.

## Operator guide

Open **Settings → Printer & Barcode Settings**. On a shop till, the Owner sets the receipt stock, print margin, font and orientation, then the sticker dimensions, margins, gap, rotation, copies and fields. Use **Preview document** to check an unsaved layout. **Save Settings** persists the preferences on this browser. **Reset to Defaults** reloads the draft. Save again to apply it.

Choose a test, review the preview and choose **Print**. Select the installed printer or PDF destination, matching paper and actual size. Disable headers and footers. A browser dialog cannot establish connection or confirm a physical print. The test uses 180 mm as the sample roll length. Choose an appropriate supported roll or form on the device. Reports and supplier statements use A4.

Choose **Start scan**. Scan the printed Code 128 sticker or type DEMO-0001 and press Enter. Expect nine characters with an exact match. Try a different value, then **Clear and retry**. The POS blocks this reserved code before product lookup. No test product enters the catalogue.

## Implementation and safety

- PrinterPanel and PrinterSamples render isolated synthetic examples using the saved shop identity, existing logo resolver, local translations, Colombo time, the LKR formatter and the existing barcode encoder. The sample documents exercise print layouts independently of supplier, repair, warranty and leasing records. They do not execute the corresponding business workflows.
- Preferences use the browser key `gunam-printer-v1`. Saved receipt defaults also apply to sales invoices. Actual thermal paper is selected in the driver. Narrow sales tables retain compact type. Label defaults populate the existing product label dialog. Document-specific controls in other modules remain separate.
- The authenticated API checks `printer:test` and `printer:configure` against the current session. No sample content is sent. Only Owner can configure. The employee action `printer.test` can be granted independently of locked business settings and financial permissions. Posting gates remain in place. The standalone local Administrator uses no provider.
- Reserved code checks cover SKU, barcode and POS scanning. No bundled records, invoice counters, purchases, stock, balances or financial reports were changed. No deployment or live provider verification occurred.

## Local evidence

[Settings](settings.png) · [Tamil at 390 px](tamil.png) · [Scanner match](scanner.png)

| Print action | Synthetic output |
|---|---|
| Receipt | [58 mm](receipt58.pdf), [80 mm](receipt80.pdf), [A4](receipt-a4.pdf), [Tamil 58 mm](tamil58.pdf) |
| Barcode label | [50 × 30 mm](barcode.pdf), [three 40 × 20 mm stickers](barcode40.pdf), [two custom 56 × 32 mm stickers](custom.pdf), [Tamil](tamil-label.pdf) |
| Price label | [Price sticker](price.pdf) |
| Supplier payment voucher | [Voucher](voucher.pdf) |
| Supplier statement | [A4 statement](statement.pdf) |
| Repair receipt | [Repair](repair.pdf) |
| Warranty receipt | [Warranty](warranty.pdf) |
| Lease receipt | [Lease](lease.pdf) |
| A4 report | [English](report.pdf), [Tamil](tamil-report.pdf) |

- [Tests](tests.log) passed 282 cases in 24 files on Node 24.19.0. Checks include unchanged database snapshots, no demo barcode cart addition, permission assignment, denial, revocation, configuration restrictions and preference persistence. [TypeScript and production build](build.log) passed with a large chunk warning. Output went to a temporary directory.
- [Headed Playwright](headed.cjs) used a disposable profile and the localhost practical fixture. [Chromium 149 run](headed.log) covered all nine actions, the two scanner outcomes, retry focus, saved settings after reload and Tamil at 130% scale. The test intercepted window.print and captured CSS pages using Chromium PDF output. It did not operate a native printer dialog or physical device.
- [Print measurements](print.log) show expected copy counts and page sizes. Rasterized each sticker page with pdftoppm at 203 dpi and used the [independent ZXing decoder](../barcode-label-printing/decode.cjs). All nine pages decoded to DEMO-0001. The large report total was Rs. 123,521,089.95.
- The first narrow invoice regression check split a price and pushed the footer to another page. Compact table type and receipt spacing restored a [one-page reprint](reprint.pdf) of the existing synthetic invoice at 58 × 180 mm. The inline preview scales to the available card width independently of print size.

## Remaining checks

Use the [hardware checklist](../../docs/HARDWARE_QA.md) with the actual shop printer and scanner. Confirm stock compatibility, margins, alignment, feed and cutting, Tamil readability, copy separation, A4 output and scanner suffix. Record make, model, driver, DPI, OS and results. Confirm that the intended dataset has no legacy DEMO-0001 assignment before rollout. Live permission and connected browser verification require a separately approved workspace.
