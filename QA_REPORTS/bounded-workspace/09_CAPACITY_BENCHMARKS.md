# Stage A local capacity benchmarks

Every measurement used serialized HTTP bodies against the real Atlas handler and an in-memory transaction adapter. FIFO fixture transactions, local network and mock provider costs differ from Atlas and Vercel. Each history scenario uses generated cash, card and credit receipts, linked payments and stock movements, audit, repairs, payroll and expenses. Added sales exclude the two initial synthetic invoices. See the raw JSON for section-by-section page bytes and individual samples.

## Same-fixture comparison at 32,400 added sales

| Operation | Legacy response | Stage A response | Stage A request |
|---|---:|---:|---:|
| Session workspace | 26,403,164 B | 658 B bootstrap + 1,800 B across 5 pages | 0 B bootstrap |
| Checkout | 26,404,683 B | 696 B | 164 B |
| Checkout lookup | 26,404,683 B | 626 B | 46 B |

Checkout p50 was **74.8 ms** and p95 **87.5 ms** across 20 serial v1 local samples on the owner's size. The single legacy timing is in raw evidence for context. It is not a hosted SLA.

## Volume and stress run

| Added sales | Legacy read bytes | v1 bootstrap bytes | Largest v1 page bytes | v1 checkout response bytes | v1 checkout duration (ms) |
|---:|---:|---:|---:|---:|---:|
| 100 | 84,995 | 656 | 679 | 696 | 36.3 |
| 500 | 406,595 | 656 | 679 | 696 | 8.7 |
| 1,000 | 809,151 | 657 | 679 | 696 | 16.1 |
| 2,500 | 2,024,929 | 657 | 679 | 696 | 15.2 |
| 4,500 | 3,646,314 | 657 | 679 | 696 | 21.1 |
| 5,000 | 4,051,920 | 657 | 679 | 696 | 14.8 |
| 10,000 | 8,105,980 | 658 | 679 | 696 | 61 |
| 25,000 | 20,358,516 | 658 | 679 | 696 | 70.9 |
| 32,400 | 26,403,164 | 658 | 679 | 696 | 74.8 p50 / 87.5 p95 |
| 50,000 | 40,780,206 | 658 | 679 | 696 | 122.5 |
| 54,000 | 44,047,390 | 658 | 679 | 696 | 138.7 |

The separate 1,500-product stress case produced 28 pages. The largest page was **51,523 B**. A 250-line checkout used a **12,378 B** command and a **197,286 B** receipt. Browsing the full active catalog can still require multiple individually bounded responses. Unit tests also exercised byte-driven splits with longer Tamil names and a cart whose receipt could not fit. That cart failed before a write.

The headed Chromium owner-scale case opened the counter in **729 ms** including harness entry, used **5.2 MiB** of JS heap at initial readiness, and measured **111 ms** across product search and test readbacks. It checked out without fetching legacy history. Each is one local observation.

Historical pagination, ordinary mutation sizes, server reports, export transport and restore at target scale await later stages. The prior Phase 09A evidence records the existing legacy limits. [HTTP data](verification/test-results/stage-a-capacity.json) · [Benchmark exit](verification/logs/capacity-exit.txt) · [Headed evidence](verification/test-results/stage-a-browser.json) · [Previous capacity analysis](../capacity-remediation/04_SYNTHETIC_CAPACITY_TEST.md)
