# Architecture

The sidebar opens [the local route](/warranty) after Repairs. Details use /warranty/:claimId. The authenticated route loads the counter catalog and calls dedicated warranty endpoints. It does not download full sale history.

Checkout and lease handover copy the structured warranty, purchase identifiers and category onto the sale line. A shared state machine runs in the localhost demo and the authenticated API. It tracks custody separately from claim status. Rejected claims retain custody until actual return. Replacements are linked to the original sale line and can be found by their replacement identifier or claim reference.

Optional condition photographs reuse the existing browser image decoder and validator. The app normalizes one bounded WebP photograph inline in the protected claim. List and summary responses omit the photograph. This implementation keeps warranty photographs inside the claim and protected backup. It uses no Cloudinary endpoint or credentials.
