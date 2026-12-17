# Checkout validation

Tests executed caps, old and new selling-price modes, an exact floor, discounts below the floor, serial stock, current product and workspace revisions, and an unchanged workspace after rejected sales. The quote endpoint runs without writing sales. The sales transaction recalculates against the current catalogue. A lease with enough total financing revenue but an insufficient phone selling price fails before stock deduction.
