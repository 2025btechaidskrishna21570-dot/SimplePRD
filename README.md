<div align="center">

# SignalPRD

**Turn messy customer reviews into prioritised, privacy-aware product requirements in seconds.**

[**Live Demo**](https://signal-prd.vercel.app/)

</div>

---

## Overview

SignalPRD helps Product Managers turn unstructured customer feedback into organised, actionable product insights. Import reviews, identify recurring issues, prioritise problems by severity, and draft evidence-linked Product Requirement Documents (PRDs).

## Features

- **Review ingestion:** Import customer feedback from CSV files or paste CSV text.
- **PII redaction:** Detect and mask common personal details such as email addresses and phone numbers before analysis.
- **Automatic classification:** Categorise feedback by product issue type, sentiment, and severity.
- **Priority dashboard:** Review key metrics, trends, critical issues, and top problem categories.
- **Problem explorer:** Search, filter, and manually update review classifications.
- **PRD Studio:** Draft and edit structured PRDs with linked customer evidence, acceptance criteria, owners, and status.
- **Multiple exports:** Download PRDs as PDF, Word (`.doc`), Markdown, HTML, TXT, or JSON.

## Tech Stack

- React
- Vite
- Tailwind CSS
- Recharts
- Lucide React

## Run Locally

### Requirements

- Node.js 18 or later
- npm

### Installation

```bash
git clone https://github.com/kundan2678-stack/SignalPRD.git
cd SignalPRD
npm install
npm install lucide-react recharts
npm install -D tailwindcss @tailwindcss/vite
npm run dev
```

Open the local URL shown in your terminal (usually `http://localhost:5173`).

### Production Build

```bash
npm run build
```

Vite creates the production-ready files in the `dist/` directory.

## CSV Input Format

SignalPRD accepts UTF-8 CSV files using comma, semicolon, or tab delimiters. The review text column is required; the other columns are optional.

```csv
product_or_module,rating,source,review_text
Checkout,1,Support Ticket,"UPI checkout failed with a payment error."
Mobile UI,2,App Store,"The navigation menu overlaps the save button."
Dashboard,5,Customer Survey,"The dashboard is easy to use."
```

## How It Works

1. Import customer reviews.
2. Detect and redact common personal information.
3. Classify feedback by category, sentiment, and severity.
4. Explore and prioritise the identified problems.
5. Generate or edit a PRD linked to source feedback.
6. Export the PRD in your preferred format.

## Important Notes

- The current browser-based implementation uses client-side rules and heuristics for redaction, classification, sentiment, severity scoring, and PRD drafting. It does not call a live AI model.
- Data is held in browser memory and resets when the page is refreshed. Export important work before leaving or refreshing the app.
- The current version does not provide multi-user accounts or persistent server-side storage.
- Client-side PII detection is not a substitute for a security-reviewed data-protection system. Avoid uploading sensitive real customer information.

## Deployment

The app is deployed on Vercel:

**Live application:** https://signal-prd.vercel.app/

To deploy your own copy, connect the repository to Vercel and use:

- **Build command:** `npm run build`
- **Output directory:** `dist`

## Contributing

Issues, suggestions, and pull requests are welcome.

## License

Add a `LICENSE` file to the repository if you intend to distribute this project under a specific open-source license.
