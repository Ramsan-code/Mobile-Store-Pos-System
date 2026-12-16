# Recommended production architecture

Retain GitHub, Vercel Pro, React/Vite, Node 24, Atlas Flex, Firebase Email/Password, Cloudinary and IndexedDB. Begin with the existing Vercel hostname once commercial eligibility is verified. A shop-owned custom domain can follow when approved. Keep the design single-shop.

```mermaid
flowchart LR
  Scanner["Barcode scanner (USB HID)"] --> Counter["Counter computer / POS browser"]
  Counter --> Printer["Thermal printer via browser and driver"]
  Counter -->|HTTPS| Vercel["Vercel · SPA and Node APIs"]
  Counter -->|Email/password and token refresh| Firebase["Firebase Authentication"]
  Vercel -->|Token and account verification| Firebase
  Vercel -->|TLS · business records and roles| Atlas["MongoDB Atlas"]
  Vercel -->|Signed uploads| Media["Cloudinary"]
  Counter -->|HTTPS image delivery| Media
  Counter -->|Limited image staging| IDB["Browser IndexedDB"]
  GitHub["Shop-controlled GitHub repository"] -->|Approved revision| Vercel
  Atlas --> Snapshots["Atlas snapshots"]
  Counter -->|Owner export · encrypt after validation| Backup["Shop-controlled backup storage"]
  Vercel --> Monitoring["Restricted runtime logs and alerts"]
  Atlas --> Monitoring
  Media --> Monitoring
```

| Responsibility | Account and data boundary |
|---|---|
| Shop owner | Controls commercial billing and account recovery, designates two recovery contacts where supported, approves access and releases, and owns end-of-day backup checks. Uses individual Owner credentials. |
| Technical operator | Maintains GitHub revision, Vercel project and credentials, provider permissions, configuration and rollback record. Reads sanitized provider usage/alert data. Uses delegated access and MFA where supported. |
| Staff | Use individual Firebase identities and the least-needed POS role. Verify each shift's payment and receipt totals. Keep counter locked when unattended. |
| Provider stores | Firebase holds identity and account data. Atlas stores customer contacts, credit, financial records, IMEIs, payroll, audit and references. Cloudinary holds approved product and branding assets with public delivery. Browser image staging and session metadata remain restricted to the counter profile. Portable exports hold private shop data and require encrypted custody. |

For runtime monitoring, start with provider dashboards and owner alerts for repeated 5xx, auth failures, transaction conflicts beyond baseline, quotas, backups and unusual billing. Keep log access private and avoid raw request bodies, tokens, salaries and customer details in operational logs. Any external uptime monitor needs approval and a health signal that exposes no customer data. Configure an approved code rollback to a known SHA and preserve a separate data recovery path.

Custom hostname workflow after approval. Verify registrar and DNS access, add the hostname in Vercel and apply the specific project-provided DNS records. Confirm automatic HTTPS, certificate, redirects, renewal and old-origin policy. Align Firebase authorized hostname and exact API origin before cutover. Record revision and verify role access from the target browser. [Vercel custom domains](https://vercel.com/docs/domains/set-up-custom-domain) · [Firebase authorized domains](https://firebase.google.com/docs/auth/faq-and-troubleshooting) · [Device checklist](../../docs/HARDWARE_QA.md)
