# Full-size product image viewer

The local implementation is ready for owner visual review. All browser evidence uses a disposable loopback workspace, synthetic photos and intercepted Cloudinary delivery. The photo viewer makes no provider upload, delete or configuration requests.

## Implementation

Products, Inventory, POS and the product editor use one viewer with the product name, localized category path, a contained image at 100%, and zoom up to 300%. Close, Escape and the backdrop return focus to the trigger. At larger zoom levels the image frame can scroll independently. Out-of-stock product photos can still open.

The POS preview button is separate from adding a product. It preserves the cart, selected category and search. Following dismissal, printable scanner input from the restored preview button transfers to the existing scanner field. Checkout, pricing, stock, IMEI selection and upload behavior use their existing paths.

Local IndexedDB bytes take precedence. Canonical Cloudinary product URLs request a 160 px longest-edge cap for the lazy thumbnail and a 1600 px cap on open. Both use proportional `c_limit` with automatic quality and format. Existing transformed or signed references retain their paths. The preview can fall back to the verified original URL. Upload processing, asset IDs, credentials and backups retain their existing storage and limits. [Cloudinary optimization](https://cloudinary.com/documentation/image_optimization)

## Screenshots

| View | Before | After |
| --- | --- | --- |
| Products, desktop | [PNG](before-products-desktop.png) | [PNG](after-products-desktop.png) |
| POS, desktop | [PNG](before-pos-desktop.png) | [PNG](after-pos-desktop.png) |
| POS, mobile | [PNG](before-pos-mobile.png) | [PNG](after-pos-mobile.png) |

[Portrait viewer](after-viewer-portrait-desktop.png) · [Landscape viewer](after-viewer-landscape-desktop.png) · [Square viewer](after-viewer-square-desktop.png) · [Mobile viewer](after-viewer-mobile.png) · [Tamil at 130% and 320 px](after-viewer-tamil-320.png)

## Verification

- Headed Chromium exercised portrait, landscape and square images, zoom limits and reset, Tab cycling, all three close methods, and focus restoration in the standalone viewer and nested product editor.
- The request log shows thumbnail rendition URLs before open and a separate preview rendition request after open. A simulated slow response showed the loading state. A simulated 404 showed the unavailable state. Products with no image kept their existing fallback behavior.
- Verified POS and Inventory preview, out-of-stock preview, product card IMEI selection, unchanged cart and filters during preview, and immediate barcode input after closing. Tested ten viewport and language combinations from 320 to 1440 px in English and Tamil at 130%.
- Used the real product file input to check the local preparation indicator, reject invalid bytes, preview a valid replacement before saving, and verify the same photo from IndexedDB after reload. Existing hosted upload handlers were covered by mocked-provider automated tests. Live provider rendition behavior, progress and upload remain unverified for this feature.
- Six existing headed regressions passed for cash/barcode checkout, serialized card checkout, category and product creation, portable backup, IndexedDB image persistence, and all four existing file controls. All 157 Vitest tests passed across 11 files. Forced TypeScript, the production build and `git diff --check` passed. Vite emitted its existing bundle-size advisory.

[Baseline requests](before.json) · [Focused browser evidence](after.json) · [Workflow regression evidence](regression/test-results/chromium-workflows.json) · [File-control regression evidence](regression/test-results/chromium-extended.json)

## Modified files

- `src/components/ProductImage.tsx` and `src/product-images.css` implement the thumbnail and viewer.
- `src/components/MediaImage.tsx` and `src/components/ModalBackdrop.tsx` extend the shared image and dialog behavior.
- `src/App.tsx`, `src/pages/Inventory.tsx`, `src/pages/Pos.tsx` and `src/pages/CatalogAdmin.tsx` add the entry points.
- `src/repositories/cloudMedia.ts` and `src/repositories/cloudMedia.test.ts` implement and verify URL sizing.
- `src/locales/en.json` and `src/locales/ta.json` provide interface copy.
- `docs/PROGRESS.md`, `docs/TASKS.md`, `docs/CHANGELOG.md`, `docs/TESTING.md`, `docs/MEDIA_STORAGE.md`, `docs/STYLES.md` and `docs/FEATURE_REVIEW.md` record the feature and evidence.
- `QA_REPORTS/product-image-viewer/` contains the browser artifacts and report.
