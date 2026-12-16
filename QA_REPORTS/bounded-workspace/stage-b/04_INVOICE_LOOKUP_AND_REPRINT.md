# Exact invoice lookup and reprint

The server looks up normalized exact invoice numbers and stored sale IDs, including a fallback for legacy records without the normalized key. A reprint fetches the original sale snapshot and referenced branding plus serials taken from the linked stock units. It keeps the original prices, discount, tender and amount at issuance. Existing receipt styling is shared with checkout. Owner and Manager can open linked payments separately or see the linked customer's current outstanding balance. Cashier can reprint and sees neither line costs nor private customer details.

The synthetic credit invoice contains two lines, an IMEI and serial number, a long Tamil product name, LKR 27,000 subtotal, LKR 1,000 discount, LKR 26,000 total, LKR 25,000 received and LKR 1,000 due at issuance. The separate LKR 600 repayment remains customer ledger history. Browser reprint assertions compare against the preserved sale and unit records. The harness produces English and Tamil credit PDFs at nominal 58 and 80 mm and separate cash, card and 40-line PDFs. The print action was intercepted so the test does not use physical devices.

[PDF content and dimensions](logs/receipt-checks.txt) · [English 58 mm](receipts/history-en-58.pdf) · [Tamil 80 mm](receipts/history-ta-80.pdf) · [40-line invoice](receipts/history-QA-LARGE-RECEIPT.pdf)
