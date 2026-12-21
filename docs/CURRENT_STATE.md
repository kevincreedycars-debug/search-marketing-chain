# CURRENT STATE — Search Marketing Chain

Last updated: 2026-12-21

## Repository

- Local path: `D:\Search Marketing Chain` — **not a git repository yet** (no `.git`, no remote, no commits).
- Planned repo: `kevincreedycars-debug/search-marketing-chain` (public) — **does not exist on GitHub yet**.
- Planned live URL: https://kevincreedycars-debug.github.io/search-marketing-chain/ — **HTTP 404 on 2026-12-21**.
- Stack: static HTML + CSS + native ES modules, no build step, no runtime dependencies.

## What exists

- Development harness: `AGENTS.md`, `.clinerules/`, `docs/*`, `.vscode/settings.json` (emerald frame).
- Data: five engine chains in `data/chains/` plus `data/master-optimisation.json`, `data/evidence.json` and
  `data/research/research-register.json`.
  - 6 chains, 80 categories, 158 nodes — 18 confirmed, 140 suspected.
  - 16 evidence records, 5 primary-checked.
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
- Not verified: real browser rendering (desktop and mobile) and any live deployment.

## Known state of the research content

- All chains are **provisional conceptual research maps**, not verified algorithm execution order.
- Confirmed (green) nodes are limited to mechanisms documented in official Google and Anthropic documentation that
  was fetched and read on 2026-12-21. Everything else is suspected (orange).
- Bing, ChatGPT and Google AEO chains are almost entirely suspected: primary documentation is either
  client-rendered (Bing Webmaster guidelines) or does not disclose ranking logic.
- `data/research/research-register.json` holds no ingested repository-backed research yet.

## Deployment

Not deployed. GitHub Pages is intended to serve the repository root once the repository is created, pushed and
Pages is enabled; verify the live URL before recording it as live.
