# Root cause and category relationship audit

The pre-change application was tested in headed Chromium with a synthetic **New Phones → Samsung** hierarchy. The Samsung handset existed and was visible under New Phones. Its stored category ID was the parent ID. Selecting Samsung required the exact child ID, so the handset disappeared and the generic search-empty message appeared. The same run opened Add Product from Samsung and found that the form selected the first active root category, QA Accessories.

The schema stores one assignment in `Product.category`. A child category stores its parent’s ID in `Category.parentId`. Product names, brand strings and model names do not determine category membership. The bundled demo also illustrates parent-only assignments, with the Galaxy A55 assigned directly to Mobile Phones. Category names can change without changing those IDs.

A retail workspace could also have no products assigned to a child or have a search term that removes the matching rows. Separately, the previous Owner route loaded a full workspace, and the employee route eagerly joined every page of catalogue data in the browser. These paths created performance risk and provided little context for a zero-result view.

The specific live product assignments remain unverified. No production connection, data repair or category backfill was used. [Before screenshot](screenshots/before-parent-only-samsung-1-pass.png) · [Before browser log](test-results/catalog-before-browser.json)
