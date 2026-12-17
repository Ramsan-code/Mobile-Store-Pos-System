# Browser execution

Built POS against loopback with headed Chromium and one worker. See the [execution JSON](test-results/purchase-browser.json) for individual statuses, API responses and console messages. [Screenshots](13_SCREENSHOTS/README.md), traces and print samples are synthetic. The checkpoints preserve the corrected form selector, follow-up purchase read and exact cart selector failures. An existing React Router hydration fallback warning is recorded separately from functional results.

| Executed case | Result | Verified behavior |
|---|---|---|
| Receive mixed stock and pay a supplier | PASS | Supplier creation, two serialized phones and three accessories, ownership and inspection, LKR 20,750 purchase, LKR 5,000 payment, LKR 15,750 outstanding, voucher reprint and A4 statement |
| Approve a return and view Tamil statement | PASS | Partial accessory return, approval, dispatch, LKR 250 credit, LKR 15,500 outstanding, 390 px Tamil layout and Cashier denial |
| Sell a received used device by secondary IMEI | PASS | Secondary IMEI selected the exact unit, recorded LKR 18,000 sale and LKR 10,000 acquisition cost, marked the unit sold once and preserved prior sales |

A physical scanner, physical printers and connected provider tests are pending.
