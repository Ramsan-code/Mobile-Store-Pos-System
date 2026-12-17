# Products catalogue

**All products** shows the records available to the signed-in user. Parent filters include direct assignments and products in child categories. A child filter matches its exact ID. Products assigned directly to a parent remain visible under **All in this category**. The Owner can use **Unassigned products** to find legacy records whose stored category is missing and assign a valid category manually in the editor.

Counts are product-record counts across the authorized catalogue. The stock column shows quantity on hand. Search matches a name, brand, model, SKU or barcode. Users with Inventory access can also search by an exact IMEI. Search and category filters work together. **Clear filters** clears both, along with the optional minimum-price and unassigned filters.

**Add product** preselects the current active category or subcategory. The form writes its stable ID. Changing the parent clears the incompatible child. List and Grid show the same page. The product details dialog shows descriptions, warranty terms and authorized pricing. It loads the larger image only when opened. The existing image viewer supports zoom. Device identifiers are available under Inventory permissions.

Authenticated Products uses `catalog:v1:list`, `counts` and `units` through the existing Atlas API. Pages contain 10, 25 or 50 products and only those products’ image references. The shell brings category and shop branding metadata. Listing and device responses are capped at 1 MiB. Product and category changes use the existing revisioned transaction with scoped record deltas, protected minimum-price audit and stock safeguards. Legacy orphaned assignments can be preserved while editing other records. New writes cannot introduce an orphaned assignment.
