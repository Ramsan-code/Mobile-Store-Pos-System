# Implementation

The product editor writes optional minimum prices via the normal save transaction. The server validates all configured prices, advances pricing versions and persists minimum changes in the Owner audit. Historical sale lines keep their original values. New sales add authoritative pricing snapshots. Existing products with no configured floor retain ordinary pricing and below-cost rules.
