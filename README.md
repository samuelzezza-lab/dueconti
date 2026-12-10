# Margine — Procurement & Spend Intelligence

Margine is a prototype for analysing company purchasing data and surfacing anomalies that deserve review: possible duplicate invoices and unit prices outside the available purchase history.

## Current prototype

- Import CSV files with invoice line data.
- Import Italian electronic invoices in XML FatturaPA format.
- Group documents and suppliers.
- Flag possible duplicates and unit-price deviations.
- Export a CSV report of the detected alerts.
- Process imported files in the browser only. The prototype does not upload or persist customer files.

All figures shown before importing a file are clearly marked as demonstration data. An alert is not proof of an error or a guaranteed saving; it requires human verification.

## CSV columns

Accepted header aliases include:
- \`data\` / \`invoice_date\`
- \`fornitore\` / \`supplier\`
- \`numero_fattura\` / \`invoice_number\`
- \`descrizione\` / \`description\`
- \`quantita\` / \`quantity\`
- \`prezzo_unitario\` / \`unit_price\`
- \`totale_riga\` / \`line_total\`
- \`totale_fattura\` / \`invoice_total\`
- \`sede\` / \`site\`

One row should represent one invoice line. Rows from the same document should share supplier, invoice number and date.

## Run locally

Requires Node.js 22.

\`\`\`bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm run cf:build
npm run preview
\`\`\`

## Hosting

The existing Cloudflare Worker name remains \`fudget\`. The current deployment target is Cloudflare Workers using OpenNext. The production domain and DNS are unchanged.

## Before commercial production

A production release needs authentication, tenant isolation, role-based access, encrypted persistence, audit logs, backups, retention/deletion controls, security testing and a documented data-processing model. These are not claimed as available in this prototype.