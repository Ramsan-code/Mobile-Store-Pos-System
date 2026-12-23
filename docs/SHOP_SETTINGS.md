# Shop settings

The administrator can change the store name, primary and secondary phones, additional phone numbers, email and address. Use one line per additional number. Optional contact details can be left blank. The stored name appears in the tab title, sidebar, demo entry, dashboard, report header and new invoices. The dashboard displays contact details.

Branding controls accept a shop logo and a gallery of background photographs. A background can be selected, positioned, blurred, dimmed or disabled. Preview changes before saving. Uploaded backgrounds appear in the entry photo panel and dashboard welcome area. Dark primary and secondary colors preserve white-text contrast. The accent uses a calculated black or white foreground. High Contrast uses its existing palette.

Invoice settings use the business profile and either the main logo or a separate upload. Choose which contact fields to print, then enter a footer and thank-you message. The preview shares markup with the print receipt. New sales capture invoice details and the media identifier. Receipts from before this feature use the legacy demo header, with original contact details retained where captured at migration.

Under **Invoice preview**, choose **Print Sample Bill** to open the browser print dialog. The demo receipt uses the current draft, including unsaved edits, and sample invoice INV-000. Printing leaves saved settings, sales and stock unchanged.

Use **Save changes** to apply the editor draft. **Cancel** returns to saved values. The editor checks for unsaved changes on route navigation and browser exit. Restore buttons load defaults into the draft. Save to apply them. Preferences save immediately to the current browser and have their own reset button.

## Cloud image copies

The existing logo and photo controls save local images and queue them for the authorized development session. Cloud status appears in Settings. See [Offline Sync](OFFLINE_SYNC.md).

## Atlas settings

Atlas mode saves settings in MongoDB and refreshes the existing views when a save is confirmed. A new device can use shop language and display defaults. Existing device preferences take precedence.

## Printer and barcode defaults

In **Settings → Printer & Barcode Settings**, select the receipt size, margins, font and orientation and the sticker size, gap, copies and fields. Review an unsaved layout with **Preview document**. **Save Settings** applies these preferences to this browser. **Reset to Defaults** loads a draft to save. The sales receipt uses the selected width and keeps thermal table rows compact. The product label dialog starts with the saved defaults. Use the printer driver to match the roll and select the printer.

The nine [test prints](../QA_REPORTS/printer-settings/README.md) use saved shop branding and synthetic data. The scanner check expects DEMO-0001. Print a barcode sample even if ordinary stickers hide codes. Browser preferences are separate from the shop backup.

### Custom sticker stock

Use **Custom Size** in **Barcode stickers** or the product label dialog. Enter decimal measurements in millimeters, choose **Price + Barcode** for a compact layout, then check gaps, margins, signed offsets and printer resolution. **Save shop sticker default** is an Owner action and does not save an unsaved business profile. Local **Save Settings** overrides the shared layout on this browser. Older single margins apply to all four sides.

The displayed driver size includes both gaps. Set them to zero when the driver handles the gaps. Check **Print one test sticker** before committing a batch. A long code may not fit a small sticker even in compact mode. See the [examples and safe fit checks](../QA_REPORTS/small-stickers/README.md).
