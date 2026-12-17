# Products catalogue local acceptance

**Local verification passed. Production is unverified.** The reported symptom was reproduced with a synthetic parent-only Samsung record. Add Product also ignored the selected category in the original build. The changes preserve exact ID matching and make parent-only and unassigned records visible for manual review. No live categories, products or inventory records changed.

| Area | Executed evidence |
|---|---|
| Original symptom | Headed Chromium using the pre-change Firebase-mode build. Parent-level Samsung was visible under New Phones and absent under Samsung. Add Product defaulted to an unrelated root. |
| Filtering and counts | Headed Owner scenario passed category, exact child, barcode, search and clear controls. API cases verified combined filters, counts, page sizes 10/25/50 and historical records. |
| Assignment | Headed Owner saved a product from Samsung, then moved it to Vivo. API tests also renamed a category and verified that its products stayed linked by ID. |
| Views and images | List and Grid passed. A tablet-width detail dialog showed the selected product’s minimum price and IMEIs to the Owner. The simulated Cloudinary thumbnail used a 160 px transform. Detail and zoom used the 1600 px preview, and the viewer reached 150%. |
| Authorization | Staff requests without product permission were refused. A Cashier with Products access received no purchase cost, minimum price or unauthorized IMEI values. A scoped attempt to alter the minimum was refused. An Owner edit was audited. |
| Responsive and POS | English desktop and tablet workflows passed. Tamil detail layout was checked for horizontal overflow at 390, 768 and 1440 CSS pixels. The Cashier scanned an existing product into the POS cart. |
| Pricing browser regression | All three headed scenarios passed again through the revised Products path, including the Owner minimum save, Cashier discount and active-session limit refresh. [Regression log](pricing-regression/test-results/pricing-browser.json) |
| Existing data and integrity | Catalogue mutation tests retained historical sales and stock records. Orphaned records stay accessible and new invalid assignments are rejected. |
| Automated and build | 221 tests passed across 19 files. Node 24 TypeScript and the Firebase-mode production build passed. Vite reported the existing bundle-size warning. |

## Evidence and limitations

- [Original symptom screenshot](screenshots/before-parent-only-samsung-1-pass.png) · [New empty state](screenshots/after-empty-samsung.png) · [Product assigned to Samsung](screenshots/after-samsung-assignment.png).
- [Owner product details](screenshots/owner-product-detail.png) · [Image zoom](screenshots/product-image-zoom.png) · [Tamil Cashier details](screenshots/cashier-tamil-mobile-detail.png).
- [Headed browser execution matrix](test-results/catalog-browser-browser.json) · [API tests](../../server/atlas/catalogue.test.mjs) · [Exact modified files](02_MODIFIED_FILES.md).
- The [first after-build browser attempt](test-results/catalog-first-run.json) used an invalid synthetic image reference and an incorrect model search value. Both fixtures were corrected and the three workflows reran successfully.
- Cloudinary delivery was simulated, and production Atlas assignments were outside this local run. The existing hosted acceptance status remains unchanged.
