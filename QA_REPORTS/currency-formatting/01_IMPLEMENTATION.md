# Implementation and modified files

- `src/utils/presentation.ts` centralizes LKR formatting, grouping, two decimals, negative signs and the missing-value dash.
- `src/components/MoneyInput.tsx`, `src/accessibility.css` and `src/modules.css` add the input prefix, retain native input values and constraints, keep print columns readable and preserve financial tones.
- `src/App.tsx` and the affected pages in `src/pages` apply the shared formatter and prefixed inputs to repairs, POS, purchases, inventory, products, customers, finance, employees, mobile reloads and leases. Displays already using the shared utility pick up the format directly.
- `src/utils/presentation.test.ts`, `src/App.acceptance.test.tsx` and `qa/counter-acceptance.mjs` verify labels, formatted values and numeric input handling.
- Updated the progress, testing, changes and task documents. Historical amounts, schemas, stock costing and report calculations were outside the code changes.
