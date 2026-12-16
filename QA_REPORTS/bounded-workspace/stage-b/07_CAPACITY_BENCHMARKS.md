# Stage B local capacity benchmarks

Each scenario uses the built API handlers over loopback HTTP and an in-memory provider adapter. The compared legacy `read` and Stage B requests used the same fixture with linked cash, card and credit sales, repayments, stock movements, customers, audit, repairs and payroll. The row counts represent added synthetic sales, ahead of the four fixed fixture invoices. Response values are serialized verified bytes. These are local measurements without actual Atlas or Vercel latency.

| Added sales | Legacy read B | History session B | Sales page 1 B | Sales page 2 B | Exact invoice B | Payments page B | Customer search B | IMEI B |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 87,116 | 651 | 7,064 | 7,092 | 1,153 | 4,729 | 231 | 214 |
| 500 | 408,716 | 651 | 7,064 | 7,092 | 1,153 | 4,729 | 231 | 214 |
| 1,000 | 811,272 | 651 | 7,064 | 7,092 | 1,153 | 4,729 | 231 | 214 |
| 2,500 | 2,027,050 | 651 | 7,064 | 7,092 | 1,153 | 4,729 | 231 | 214 |
| 4,500 | 3,648,435 | 651 | 7,064 | 7,092 | 1,154 | 4,729 | 232 | 214 |
| 5,000 | 4,054,041 | 651 | 7,064 | 7,092 | 1,154 | 4,729 | 232 | 214 |
| 10,000 | 8,108,101 | 651 | 7,064 | 7,092 | 1,154 | 4,729 | 232 | 214 |
| 25,000 | 20,360,637 | 651 | 7,064 | 7,092 | 1,154 | 4,729 | 232 | 214 |
| 32,400 | 26,405,285 | 651 | 7,064 | 7,092 | 1,154 | 4,729 | 232 | 214 |
| 50,000 | 40,782,327 | 651 | 7,064 | 7,092 | 1,156 | 4,729 | 234 | 214 |
| 54,000 | 44,049,511 | 651 | 7,064 | 7,092 | 1,156 | 4,729 | 234 | 214 |

## 32,400-sale request sizes and local timing

Twenty serial samples per Stage B action at the owner planning case.

| Action | Request B | Response B | Local p50 ms | Local p95 ms |
|---|---:|---:|---:|---:|
| session | 2 | 651 | 2.2 | 2.4 |
| first | 12 | 7,064 | 227 | 234.2 |
| next | 131 | 7,092 | 254.3 | 288.9 |
| invoice | 30 | 1,154 | 19.8 | 21.2 |
| payments | 12 | 4,729 | 195.5 | 223.7 |
| customers | 51 | 232 | 2.2 | 2.6 |
| imei | 27 | 214 | 2.6 | 2.9 |

The largest response in the normal history matrix was **7,092 B**. The separate byte-stress API regression verified per-page limits with unusually long Tamil values and no skipped records at a byte-driven boundary. An oversized exact detail fails explicitly. At 32,400 added sales the Stage A counter still returned **696 B** for checkout and **626 B** for recovery. The 250-line counter stress checkout used a **12,378 B** request and **197,286 B** response.

The separate local MongoDB 7.0.29 replica verified query behavior and indexes on 3,000 added sales. The chronological date query scanned in that explain because current records store timestamps as strings. The tests establish bounded transport and local behavior, with actual release query plans and thresholds still pending. [HTTP samples](test-results/stage-b-capacity.json) · [Stage A capacity rerun](test-results/stage-a-capacity.json) · [Native local explain](test-results/local-mongo.json)
