# Invoice Generator

Fill in a form, review the invoice, download it as an A4 PDF. It runs entirely in the browser:
no account, no server, and drafts are saved on your own device.

**Live:** https://invoice-generator-app-rose.vercel.app

**Stack:** React, Vite, Tailwind CSS, Headless UI, html-to-image, jsPDF, Vitest and React Testing
Library.

## Features

- Live totals with discount and tax, in 50 currencies
- PDFs that look the same from a phone or a laptop, with page breaks that never cut a row in half
- Drafts survive a refresh
- "Next invoice" keeps your details and increases the invoice number

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

## How it works

| File | What it does |
|---|---|
| `src/invoice.js` | Totals, currency formatting, invoice numbers and saved drafts |
| `src/App.jsx` | The form |
| `src/InvoicePreview.jsx` | The review dialog and the invoice itself |
| `src/pdf.js` | Turns the invoice into a PDF. Loaded only when you click Download |

- **Totals are worked out in whole paise or cents**, which avoids errors like
  `0.1 + 0.2 = 0.30000000000000004` and respects currencies with no decimals, like the yen.
- **Discount comes off before tax is added.**
- **Changing the currency never changes the prices.** They are whatever you typed.
