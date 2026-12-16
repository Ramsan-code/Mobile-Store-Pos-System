# Synthetic capacity test

The corrected run finished 12 local API scenarios and 11 browser scenarios, with 54,000 measured over HTTP only. Counts are added sales plus two existing synthetic fixture sales. Each fixture includes a growing mixed tender and payment history, credit repayments, stock movements, audit rows, expenses, repairs and payroll, with a representative fixed catalog, staff, customers and IMEIs. No user business data or live providers were involved. The HTTP test runs the real Atlas handler, authorization logic, repository, transaction callbacks and JSON serialization against simulated Firebase claims and an in-memory Mongo adapter. Timings exclude actual Atlas, Firebase and Vercel latency.

## Local API payload and checkout timing

| Added sales | Workspace JSON MB | Read MB | Save request MB / HTTP | Checkout request / response MB | Checkout ms | Atlas backup response MB |
|---:|---:|---:|---:|---:|---:|---:|
| 100 | 0.14 | 0.13 | 0.13 / 200 | 164 B / 0.13 | 31 | 0.15 |
| 500 | 0.61 | 0.55 | 0.55 / 200 | 164 B / 0.55 | 18 | 0.61 |
| 1,000 | 1.20 | 1.08 | 1.08 / 200 | 164 B / 1.08 | 29 | 1.20 |
| 2,500 | 2.95 | 2.66 | 2.66 / 200 | 164 B / 2.66 | 55 | 2.95 |
| 4,500 | 5.28 | 4.76 | 4.76 / 413 | 164 B / 4.76 | 148 | 5.28 |
| 5,000 | 5.87 | 5.29 | 5.29 / 413 | 164 B / 5.29 | 97 | 5.87 |
| 10,000 | 11.71 | 10.55 | 10.55 / 413 | 164 B / 10.55 | 282 | 11.71 |
| 10,800 | 12.64 | 11.39 | 11.39 / 413 | 164 B / 11.39 | 254 | 12.65 |
| 25,000 | 29.24 | 26.34 | 26.34 / 413 | 164 B / 26.34 | 531 | 29.24 |
| 32,400 | 37.88 | 34.12 | 34.12 / 413 | 164 B / 34.13 | 734 | 37.88 |
| 50,000 | 58.45 | 52.65 | 52.65 / 413 | 164 B / 52.65 | 1390 | 58.45 |
| 54,000 | 63.12 | 56.86 | 56.86 / 413 | 164 B / 56.86 | 1171 | 63.12 |

Read and checkout returned HTTP 200 locally under a plain Node HTTP server. The production Vercel default response ceiling would block such oversized non-streamed bodies. Lookup used 46 request bytes and returned the same full checkout response in all sizes. The rejected saves returned HTTP 413 with the existing size error. At 32,400 added sales the serialized workspace was 37.88 MB including audit, with sales at 22.83 MB, payments at 5.82 MB, stock movements at 5.28 MB and audit at 3.76 MB. Finance support data was small by comparison. Owner read omits audit, while Owner backup includes it.

## Built-demo Chromium observations

| Added sales | App load / entry ms | Search ms | Demo checkout ms | History ms | Monthly report ms | Portable MB / export ms / restore ms | JS heap MiB entry / later | Longest task ms |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 257 / 90 | 117 | 97 | 149 | 160 | 0.20 / 99 / 70 | 4.7 / 5.3 | 59 |
| 500 | 261 / 90 | 117 | 114 | 371 | 226 | 0.85 / 120 / 93 | 5.5 / 11.1 | 145 |
| 1,000 | 249 / 96 | 119 | 198 | 611 | 192 | 1.66 / 137 / 168 | 5.4 / 11.0 | 314 |
| 2,500 | 327 / 103 | 122 | 230 | 1351 | 244 | 4.09 / 189 / 276 | 8.3 / 35.4 | 724 |
| 4,500 | 433 / 126 | 120 | 409 | 2250 | 210 | 7.32 / 243 / 395 | 10.1 / 32.7 | 1228 |
| 5,000 | 334 / 82 | 105 | 168 | 2556 | 203 | 8.14 / 256 / 189 | 11.6 / 46.5 | 1375 |
| 10,000 | 493 / 132 | 103 | 207 | 4898 | 269 | 16.23 / 404 / 285 | 16.6 / 110.8 | 2698 |
| 10,800 | 554 / 130 | 106 | 232 | Guarded | 259 | 17.52 / 486 / 352 | 19.7 / 66.5 | 345 |
| 25,000 | 1075 / 153 | 120 | 382 | Guarded | 360 | 40.52 / 1031 / 666 | 39.5 / 172.3 | 816 |
| 32,400 | 1303 / 153 | 103 | 645 | Guarded | 410 | 52.50 / 1195 / 882 | 49.9 / 383.7 | 950 |
| 50,000 | 1881 / 197 | 145 | 914 | Guarded | 544 | 81.00 / 1838 / 1214 | 73.9 / 592.3 | 1530 |

Timings are single sequential lab observations. Checkout measures the demo button to success UI and restores verify record count after import. App load includes test data delivery and initial parsing. Later JS heap is the invoice-route reading when rendered, otherwise the reading before the history guard. It is not total renderer memory or peak usage. Long tasks came from Chromium's PerformanceObserver. Native localStorage accepted 4,500 added sales and rejected the 5,000 scenario. The harness used a test-only memory adapter above quota to measure rendering and import without claiming durable local persistence. The invoice route rendered 10,003 rows in 4,898 ms with a 2,698 ms longest task. Full history rendering was intentionally guarded above 10,000 added sales or 350 MiB before rendering. The 50,000 case already used 592.3 MiB JS heap after the import, before the history screen. No broader browser load was run at 54,000.

An early harness attempt seeded the browser after app initialization. Its browser timings are invalid. The corrected process recorded the full suite and exited 0. The console file contains a short overlap with the terminated earlier attempt. The structured JSON below is the completed corrected run. [Measurements](test-results/capacity.json) · [Execution notes](logs/execution.txt) · [Reproducible harness](../../qa/capacity-audit.mjs)
