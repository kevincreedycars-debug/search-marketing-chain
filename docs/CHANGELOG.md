# CHANGELOG

## 2026-12-22 — Milestone 2 (step 2): Google SEO canonicalisation → presentation adjudicated

### Changed

- `data/evidence.json` (25 records, 19 primary-checked, `updated: 2026-12-22`): six new primary-checked records —
  `ev-google-hreflang-doc` (Localized versions of your pages), `ev-google-title-link-doc` (Influencing your title
  links in search results), `ev-google-snippets-doc` (Control your snippets in search results),
  `ev-google-mobile-first-doc` (Mobile site and mobile-first indexing best practices), `ev-google-links-doc` (Link
  best practices for Google), `ev-google-manual-actions-doc` (Manual actions report, Search Console Help).
- `ev-google-helpful-content-doc` and `ev-google-page-experience-doc` upgraded to `primaryChecked: true`; scope notes
  for `ev-google-canonical-doc`, `ev-google-ranking-systems`, `ev-google-how-search-works` and
  `ev-google-crawling-overview` rewritten from exact source wording, with 2026-12-22 review dates.
- Source URLs corrected to their current locations: ranking systems guide →
  `/search/docs/ranking/ranking-systems-guide`; crawler overview → `/crawling/docs/crawlers-fetchers/overview-google-crawlers`
  (former Search Central URLs redirect, HTTP 200). `ev-google-canonical-doc` retitled "How to specify a canonical URL
  with rel=\"canonical\" and other methods".
- `data/chains/google-seo.json`: 26 nodes reviewed on 2026-12-22. Twelve promoted suspected → confirmed with claims
  scoped to source wording — `gseo-intent-locale`, `gseo-links-anchor-text`, `gseo-links-internal`,
  `gseo-authority-site`, `gseo-authority-expertise`, `gseo-quality-originality`, `gseo-freshness-deserves`,
  `gseo-experience-cwv`, `gseo-experience-mobile`, `gseo-spam-manual`, `gseo-presentation-title`,
  `gseo-presentation-snippets`. Confirmed nodes re-verified with rescoped explanations: `gseo-canonical-rel`,
  `gseo-canonical-hreflang`, `gseo-canonical-https`, `gseo-retrieval-systems`, `gseo-retrieval-spambrain`,
  `gseo-quality-helpful-core`, `gseo-spam-policies`, `gseo-experience-mobile`.
- Renamed (IDs unchanged): `gseo-intent-locale` → "Location, language and device context",
  `gseo-links-internal` → "Internal linking and crawlable links", `gseo-authority-site` → "Site-wide signals and
  classifiers".
- Claims that the fetched documentation does not support stay suspected with 2026-12-22 review notes:
  `gseo-query-understanding`, `gseo-query-language`, `gseo-retrieval-candidate-set`, `gseo-intent-classification`,
  `gseo-relevance-text-match`, `gseo-relevance-entities`, `gseo-freshness-recrawl`.
- Research findings: the Helpful content system became part of core ranking systems in March 2024 (Panda 2015,
  Penguin 2016 retired); "site-wide signals and classifiers" is Google's own wording; no single "page experience
  signal" exists and Core Web Vitals are used by ranking systems; the snippets guide does not state that structured
  data influences snippet text, so that clause was dropped from the claim and kept as an open question.
- `data/chains/google-seo.json` `updated` field set to 2026-12-22 (the UI renders it as "Evidence reviewed …") to
  match the 2026-12-22 node review dates and the `evidence.json` `updated` date.
- Totals: Google SEO 37 nodes (30 confirmed, 7 suspected); all six chains 158 nodes (35 confirmed, 123 suspected).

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
