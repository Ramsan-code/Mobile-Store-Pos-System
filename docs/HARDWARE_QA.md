# Shop hardware checklist

Use the [disposable QA backup](fixtures/practical-qa.json) in the localhost demo and a separate browser profile. Keep production and any real payment application closed while scanning and printing synthetic receipts. Record the device model, OS/browser, driver version, selected paper width and one receipt or scan result per check.

## Keyboard barcode scanner

- [ ] Select the scanner's USB HID Keyboard or equivalent Bluetooth keyboard profile. Choose the shop keyboard layout, enable the Enter suffix, and keep the EAN-13 check digit enabled. Open a text editor first and confirm the scanner sends exactly the digits followed by one Enter. Settings depend on the hardware model. [Example scanner reference](https://www.zebra.com/content/dam/support-dam/en/documentation/unrestricted/guide/product/li4278-prg-en.pdf)
- [ ] Focus **Scan barcode or search products** in Point of Sale. Scan or type `2026121500012` and press Enter. Confirm one **QA USB-C cable** appears and the input clears. Scan the same label again, then verify quantity increments once. For the fixture, make labels with these exact EAN-13 numbers using the shop's usual label tool.
- [ ] Scan `2026121500029` and confirm the phone opens the IMEI picker. Pick an available QA unit and confirm it appears in the cart. Scan `2026121500036` to check zero-stock handling, then try an unknown number and verify the cart is unchanged.
- [ ] Check normal scan speed with English and Tamil selected, including two successive scans and restoring focus to the scan field after checkout. The app's desktop and mobile shortcuts should reach the same controls.

Current evidence is application-level keyboard input. The disposable fixture test typed every digit, sent Enter twice, verified the input cleared after the first submission, and confirmed an unknown scan made no cart change. A physical scanner test is still open.

## Thermal invoice

The app uses the browser print dialog. Paper width and cutting are controlled by the installed driver and printer. Check the supported widths and printable area in the actual model manual. A roll's stated width is wider than its printable area. [Example printer reference](https://files.support.epson.com/pdf/pos/bulk/tm-t88iv_restick_eng_trg_revb_01.pdf#page=21) · [Browser paper sizing](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40page/size)

- [ ] Set the driver and guides to the roll actually fitted, **58 mm** or **80 mm** where supported. In the browser print dialog choose the matching paper size, portrait, 100% or actual-size scaling first, and turn off browser headers and footers.
- [ ] Open **Invoices**, find `INV-20261215-002`, choose **Reprint**, then **Print invoice**. Check the receipt before selecting the physical device. Expected line amounts are LKR 1,500 and LKR 25,000, and the totals are subtotal LKR 26,500, discount LKR 500, total LKR 26,000, received LKR 25,000 and balance LKR 1,000.
- [ ] Print the same receipt in English and Tamil. Check long item names, every IMEI digit, numeric columns, address, receipt number, logo and footer. At 58 mm some text can wrap. The full amounts and identifier must remain readable. Check a longer synthetic receipt for continued rows across a page break and review margins, feed and cutter behavior on the device.
- [ ] Print a fresh cash sale, then reprint it from invoice history and compare the receipt. Keep `QA ONLY` in the fixture print.

**Current print evidence:** Chromium produced and visually reviewed English and Tamil PDFs at both widths, using the production stylesheet and bundled font bytes, with a synthetic 160 mm page height. Each corrected sample fit on one page, kept line amounts together and contained no clipped totals. The Tamil 58 mm fixture wraps the 15-digit IMEI on visual lines. Driver margins, cutter/feed, and physical print contrast remain to be tested.

## Display and billing

- [ ] Try English, Tamil and bilingual on the actual counter screen at 100%, 115% and 130%. Change icon size separately and check text still fits beside each action. Check the mobile cart shortcut, keyboard focus, and narrow-screen navigation.
- [ ] Compare a known barcode, wrong barcode, out-of-stock item, cash, card and credit across the same workflow. Note number of steps and observed time under the shop's normal setup. Confirm errors are visible before attempting another sale.

The PDFs confirmed embedded Inter and Noto Sans Tamil and readable labels in the sample. The interactive browser host was unavailable, so actual screen sizing, layout, timing and hardware behavior still need this checklist.

## Supplier purchasing checks

Scan each IMEI into its own device row and verify the second IMEI selects the same physical phone in POS. Confirm duplicate scans are rejected. Print supplier vouchers on the shop's 58 mm and 80 mm printer configurations. Review paper width, long references, amounts, signatures and cutting. Review the supplier statement on A4. Chromium keyboard entry and PDF output are covered in the [purchase QA results](../QA_REPORTS/purchase-management/11_BROWSER_TEST_RESULTS.md).

## Price stickers

- [ ] Record printer model, driver, OS, resolution and actual sticker width, height and gap. Start with one [synthetic label](../QA_REPORTS/barcode-label-printing/README.md). Use matching stock, 100% scale, zero browser margins and no headers or footers. Avoid adding the gap twice.
- [ ] Check edge clearance, quiet zones, legible price and Tamil text. Verify feed alignment across multiple copies. Confirm the scanner preserves leading zeros and sends Enter for manufacturer, GM and GD codes.
- [ ] Check one dual-SIM phone selects one device and the correct price. Reprice a disposable demo item and verify the old sticker retrieves the current price. Explain the difference and replace the sticker. Record the physical results separately from PDF decoding.

## Printer setup tests

- [ ] Use **Settings → Printer & Barcode Settings**. Confirm compatible 58 mm, 80 mm and A4 media, readable totals and Tamil text. Review the sample voucher, statement, repair, warranty and lease receipts and report. Check the actual feed and cutter.
- [ ] Print one sticker and a multi-copy run. Select **Start scan** and scan DEMO-0001. Verify nine characters, exact match, mismatch and retry focus. Confirm the reserved test value never enters the cart. Record the physical scanner and printer results separately from the [PDF evidence](../QA_REPORTS/printer-settings/README.md).

## Small sticker calibration

- [ ] Record label face dimensions, pitch, driver gap handling and head DPI. Set the custom size and verify the displayed driver size. Use actual size without browser headers or footers.
- [ ] Print one compatible sample, measure the four edges and check scan readback. Verify a production-length synthetic identifier as well as a short value. Confirm alignment after repeated feed and rotation. See [small sticker evidence](../QA_REPORTS/small-stickers/README.md).
