# CURRENT STATE — Search Marketing Chain

Last updated: 2026-12-21

## Repository

- Local path: `D:\Search Marketing Chain` — git repository, branch `main`, first commit `708d8b6`.
- Repo: `kevincreedycars-debug/search-marketing-chain` (public), remote `origin`.
- Live URL: https://kevincreedycars-debug.github.io/search-marketing-chain/ — GitHub Pages from `main` root,
  build `built`, HTTP 200 on 2026-12-21.
- Stack: static HTML + CSS + native ES modules, no build step, no runtime dependencies.

## What exists

- Development harness: `AGENTS.md`, `.clinerules/`, `docs/*`, `.vscode/settings.json` (emerald frame).
- Data: five engine chains in `data/chains/` plus `data/master-optimisation.json`, `data/evidence.json` and
  `data/research/research-register.json`.
  - 6 chains, 80 categories, 158 nodes — 23 confirmed, 135 suspected.
  - 19 evidence records, 10 primary-checked.
  - Repository register: header only, `records: []` by design.
- Dashboard: `index.html`, `assets/css/app.css`, six ES modules in `assets/js/` (`app.js`, `chain-view.js`,
  `evidence-panel.js`, `research-store.js`, `research-view.js`, `data.js`).
- Research Inbox and Research Ingested backed by `localStorage` with JSON export/import.
- `package.json` (`npm run validate`, `npm run serve`), `scripts/validate-data.mjs`, `README.md`.

## Verification (2026-12-21)

- `npm run validate`: PASS — 158 nodes across 6 chains, 0 errors, 1 expected warning (empty repository register).
- jsdom smoke tests (temporary harness outside the repository): chain rendering, connectors, selection, evidence
  panel, confirmed filter, search and empty state, zoom, expand/collapse, route guards, Master Optimisation
  cross-chain links and the full Research Inbox / Research Ingested flow all pass with 0 console errors.
- Live deployment (headless Microsoft Edge against the Pages URL, 2026-12-21): HTTP 200 for `/`, `index.html`,
  CSS, JS and every data JSON with correct MIME types and bytes identical to the commit; `#/google-seo` renders
  37 nodes (13 confirmed, 24 suspected) in 16 categories; `#/master-optimisation` renders 17 actions;
  `#/research-inbox` renders the capture form; deep link `#/master-optimisation/moc-technical-accessibility-robots-audit`
  renders 4 cross-engine link buttons; deep link `#/google-seo/gseo-crawl-robots-txt` renders the evidence panel
  with source, primary-checked date, limitations, open questions and recommended actions.
- Milestone 2 step 1 live verification (2026-12-21, commit `71f6326`): Pages build `built` for that commit; served
  `data/chains/google-seo.json` and `data/evidence.json` SHA-256 identical to the commit; headless Microsoft Edge
  on the deployed `#/google-seo` renders 37 nodes (18 confirmed, 19 suspected) and the deep link
  `#/google-seo/gseo-discovery-sitemaps-lastmod` shows both new primary-checked sources in the evidence panel.
- Not verified: human visual review of layout at desktop and mobile widths (headless DOM checks do not test
  rendering or the 1080px breakpoint).

## Known state of the research content

- All chains are **provisional conceptual research maps**, not verified algorithm execution order.
- Confirmed (green) nodes are limited to mechanisms documented in official Google and Anthropic documentation that
  was fetched and read on 2026-12-21. Everything else is suspected (orange).
- Google SEO categories 1–4 (URL discovery, crawl accessibility, rendering, indexing) were adjudicated on
  2026-12-21 against Google Search Central documentation; all 11 nodes in those categories are confirmed, with
  claims scoped to the quoted source wording. Extrapolations the sources do not state (lastmod recrawl frequency,
  JavaScript indexed later than static content, link discovery "primarily", quality signals in index selection)
  were removed from the claims and recorded as open questions.
- Google SEO categories 5–16 remain to be adjudicated.
- Bing, ChatGPT and Google AEO chains are almost entirely suspected: primary documentation is either
  client-rendered (Bing Webmaster guidelines) or does not disclose ranking logic.
- `data/research/research-register.json` holds no ingested repository-backed research yet.

## Deployment

Live. GitHub Pages serves `main` from the repository root (legacy build, status `built` on 2026-12-21) at
https://kevincreedycars-debug.github.io/search-marketing-chain/. Any push to `main` redeploys automatically;
re-verify the URL after each push.
