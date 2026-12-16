# Operating cost estimate · 2026-12-16

USD amounts use public list pricing, with plan eligibility and current invoices unverified. LKR amounts use **LKR 325 per USD** as a rounded budgeting assumption on the report date. Obtain the card issuer's effective rate and any applicable charges before approving spend. Annual figures use 12 monthly bills without assuming a committed discount. [CBSL exchange rate indicators](https://www.cbsl.gov.lk/en/rates-and-indicators/exchange-rates/daily-indicative-usd-spot-exchange-rates)

| Cost component | A · Minimum | B · Recommended | C · Scalable baseline |
|---|---:|---:|---:|
| Vercel Pro, one included deploying seat | $20 | $20 | $20 |
| Atlas | $0 M0 | $8–$30 Flex | $146 M20 illustrative |
| Firebase Email/Password within included usage | $0 | $0 | $0 |
| Cloudinary | $0 Free | $0 Free | $99 Plus monthly billing |
| GitHub Free | $0 | $0 | $0 |
| **USD monthly** | **$20** | **$28–$50** | **$265** |
| **LKR monthly** | **6,500** | **9,100–16,250** | **86,125** |
| **USD yearly** | **$240** | **$336–$600** | **$3,180** |
| **LKR yearly** | **78,000** | **109,200–195,000** | **1,033,500** |

M20 estimate uses $0.20/hour × 730 hours. The chosen Asia region, provider and backup configuration can change that figure. The B range is vendor-published for 30 days and will vary with database activity. Firebase and Cloudinary amounts assume that usage and account terms fit the chosen tier. [Vercel published pricing](https://vercel.com/pricing) · [Atlas pricing](https://www.mongodb.com/pricing) · [Flex cost](https://www.mongodb.com/docs/atlas/billing/atlas-flex-costs/) · [Firebase pricing](https://firebase.google.com/pricing) · [Cloudinary pricing](https://cloudinary.com/pricing) · [GitHub pricing](https://github.com/pricing)

Budget separately for domain registration or renewal, encrypted independent backup storage, operator time, equipment, internet failover, taxes, payment conversion fees, usage overages, higher support and any additional seats. GitHub Team currently lists $4/user/month if private repository rules become necessary. [GitHub Team pricing](https://github.com/pricing) Get Atlas region-specific estimates for dedicated storage, retained snapshots and data transfer before selecting C. An eligible M0 daily snapshot subscription currently lists up to $3/month in private preview. For future egress budgeting, Vercel documents **$100/month per project** with Static IPs enabled plus metered Private Data Transfer. This option remains deferred and is excluded from A, B and C. [Atlas add-on billing](https://www.mongodb.com/docs/atlas/billing/additional-services/) · [Cluster configuration costs](https://www.mongodb.com/docs/atlas/billing/cluster-configuration-costs/) · [Static IP charges](https://vercel.com/docs/networking/static-ips)

Sample volume for measurement after authorization. One thousand 250 kB stored images use roughly 0.25 GB before versions. Ten thousand equivalent image deliveries use roughly 2.5 GB before caching and transformations. Browser asset transfer and Cloudinary delivery have separate budgets. Measure catalog size, session request counts, workspace bytes and billing metrics during acceptance before treating these examples as shop estimates.
