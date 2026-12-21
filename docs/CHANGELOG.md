# CHANGELOG

## 2026-12-21 — Milestone 2 (step 1): Google SEO discovery, crawl, render and index adjudicated

### Changed

- `data/evidence.json`: `ev-google-sitemaps-doc` (What is a sitemap) and `ev-google-how-search-works` (In-depth
  guide to how Google Search works) fetched, read and marked `primaryChecked: true` with scope notes.
- `data/evidence.json`: added `ev-google-crawl-budget` (Optimize your crawl budget),
  `ev-google-sitemaps-build` (Build and submit a sitemap) and `ev-google-noindex-doc` (Block search indexing with
  noindex), all `primaryChecked: true`. Totals: 19 evidence records, 10 primary-checked.
- `data/chains/google-seo.json`: five nodes promoted from suspected to confirmed after exact-quote review —
  `gseo-discovery-sitemaps-lastmod`, `gseo-discovery-links`, `gseo-crawl-budget`, `gseo-render-queue`,
  `gseo-index-selection`; `gseo-index-noindex` now also cites `ev-google-noindex-doc`; `gseo-discovery-sitemaps`
  re-verified unchanged (the canonicalisation guide still states sitemaps are a weaker signal).
- `gseo-discovery-sitemaps-lastmod` renamed "lastmod accuracy signal" (ID unchanged).
- Claims rescoped to what the sources state: lastmod accuracy condition (not recrawl frequency); discovery via
  links and submitted sitemaps (no "primarily"); separate crawling and rendering queues with a wait of seconds or
  longer (no direct static-versus-JavaScript latency claim); index suitability assessment (no quality-signal claim).
  Removed extrapolations are recorded as open questions.
- Data totals: 23 confirmed / 135 suspected nodes; Google SEO categories 1–4 are fully confirmed.

## 2026-12-21 — Milestone 1: Live Proof of Concept v0.1

### Added

- Development harness adapted from `trading-agent-dashboard`: `AGENTS.md`, `.clinerules/`,
  `docs/STARTUP.md`, `docs/MASTER_BUILD_BRIEF.md`, `docs/ARCHITECTURE.md`, `docs/CURRENT_STATE.md`,
  `docs/CURRENT_TASK.md`, `docs/ACTIVE_MILESTONE.md`, `docs/SESSION_NOTES.md`, `docs/NEXT_STEPS.md`,
  `docs/DECISIONS.md`, `docs/CHANGELOG.md`, `README.md`.
- Workspace emerald green frame in `.vscode/settings.json` (`#047857` / `#064E3B`).
- Data layer: five engine chains, master optimisation chain, evidence register, research register placeholder
  (6 chains, 80 categories, 158 nodes — 18 confirmed, 140 suspected; 16 evidence records, 5 primary-checked).
- Dashboard: persistent sidebar (8 destinations), 3D chain stage with extruded platforms, animated connectors,
  node selection, contextual evidence panel, confirmed/suspected filter, search, zoom, expand/collapse,
  related-node highlighting, dynamic progress counters.
- Master Optimisation Chain with cross-engine node links and navigation into engine nodes.
- Research Inbox (capture, dedupe, edit, status, engine tags, notes, findings, node links) and Research Ingested
  (archive, retained history, restore) on `localStorage`, with versioned JSON export/import.
- `package.json`, `scripts/validate-data.mjs` and `npm run validate` for offline data integrity checks;
  `npm run serve` for a local preview.

### Fixed

- Data: `gseo-crawl-noindex-behaviour`, `gseo-render-rendered-html`, `gseo-canonical-hreflang` and
  `gseo-retrieval-spambrain` were nested as children of parents whose ID prefix they did not share; promoted to
  category-level nodes so every child ID follows `<parent-node-id>-<slug>`.
- Data: double-encoded em dash in the title of `ev-anthropic-web-search-doc` in `data/evidence.json`.
- Docs: `.clinerules/10-data-and-evidence.md` referenced `assets/js/store.js`; corrected to
  `assets/js/research-store.js`. `docs/ARCHITECTURE.md` now attributes search, filters and zoom to
  `assets/js/chain-view.js`.

### Deployed

- Git repository initialised on `main`, `.gitattributes` pins LF, first commit `708d8b6`.
- Public repository created: https://github.com/kevincreedycars-debug/search-marketing-chain
- GitHub Pages enabled from `main` root; build reached `built` and
  https://kevincreedycars-debug.github.io/search-marketing-chain/ returned HTTP 200 on 2026-12-21.
- Live verification with headless Microsoft Edge: Google SEO chain renders 37 nodes (13 confirmed, 24 suspected) in
  16 categories, Master Optimisation renders 17 actions, Research Inbox renders its capture form, and deep links
  populate the evidence panel and its cross-engine link buttons.
