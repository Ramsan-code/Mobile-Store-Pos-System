# Sales and payment pagination

Sales and payments sort by the converted historical timestamp descending with a unique descending `_id` tie-breaker. MongoDB retains at most one page plus a lookahead for the sort limit. The list excludes invoice items before sorting, and responses use a second encoded-byte limit. The cursor points to the last record actually returned, so a byte split leaves the next record available on the following page.

Date inputs are inclusive calendar dates in **Asia/Colombo**. The upper bound is exclusive at the following local midnight. Conversion respects stored timestamp offsets and historic Colombo offsets. Same-timestamp ties, month/year/leap-day boundaries and backdated values are covered by local tests. Rows with unparseable legacy timestamps remain reachable in an unfiltered list at the epoch fallback. Date filters act on that converted fallback value.

Each page checks the workspace revision against its cursor. A sale or other committed workspace edit can invalidate an active sequence. In that case the UI requests a restart before returning another page, avoiding mixed snapshots, skipped rows and duplicate rows. The list retains only the current page and prior cursor values. Filter changes discard old results and abort the obsolete request. Retry keeps the same query and restarts when its revision is stale.

The Payment history tab shows linked receipt and repayment entries. It does not assert a page total as a full business total. The exact invoice's original unpaid amount and the current customer balance are separate values. Repayments without a sale ID are not assigned to a sale.

[Regression evidence](08_REGRESSION_RESULTS.md) · [Capacity measurements](07_CAPACITY_BENCHMARKS.md)
