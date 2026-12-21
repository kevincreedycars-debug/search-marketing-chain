# ACTIVE MILESTONE

## Current Feature

Search Marketing Chain dashboard — public live proof of concept.

## Current Milestone

Milestone 2 — Evidence adjudication

## Status

In Progress — step 1 (Google SEO categories 1–4) complete, committed, deployed and live-verified (2026-12-21);
categories 5–16, Bing, the AEO chains and the research register remain

## Completed Work

### Milestone 2 — Evidence adjudication (in progress)

- Step 1 (2026-12-21): Google SEO categories 1–4 (URL discovery, crawl accessibility, rendering, indexing)
  adjudicated against Google Search Central documentation fetched and read that day — 11 nodes, all confirmed.
- Promoted suspected → confirmed with claims scoped to source wording: `gseo-discovery-sitemaps-lastmod` (renamed
  "lastmod accuracy signal", ID unchanged), `gseo-discovery-links`, `gseo-crawl-budget`, `gseo-render-queue`,
  `gseo-index-selection`; `gseo-index-noindex` additionally cites `ev-google-noindex-doc`; `gseo-discovery-sitemaps`
  re-verified unchanged against the current canonicalisation guide.
- Evidence register: added `ev-google-crawl-budget`, `ev-google-sitemaps-build`, `ev-google-noindex-doc`; upgraded
  `ev-google-sitemaps-doc` and `ev-google-how-search-works` to `primaryChecked: true`. Totals: 19 evidence records,
  10 primary-checked; 23 confirmed / 135 suspected nodes.
- Extrapolations unsupported by the sources (lastmod recrawl frequency, JavaScript indexed later than static
  content, link discovery "primarily", quality signals in index selection) removed from claims and kept as open
  questions.

### Milestone 1 — Live Proof of Concept v0.1 (complete)

- Emerald green workspace frame configured in `.vscode/settings.json`.
- Harness: `AGENTS.md`, `.clinerules/`, `docs/` memory set, `README.md`.
- Six interactive chains with provisional research categories and nodes, evidence records, relations
  (6 chains, 80 categories, 158 nodes — 18 confirmed, 140 suspected; 16 evidence records, 5 primary-checked).
- Dashboard: sidebar navigation (8 destinations), vertical 3D waterfall stage, animated connectors, node selection,
  evidence panel, confirmed/suspected filter, search, zoom, expand/collapse, related-node highlighting.
- Master Optimisation Chain: cross-engine linked actions with navigation into engine nodes.
- Research Inbox: URL capture (single/multi), dedupe, titles, notes, engine tags, statuses, edit, delete, search.
- Research Ingested: archive with retained history and restore-to-inbox, plus the committed register view.
- JSON export/import with validation and duplicate protection.
- `package.json`, `scripts/validate-data.mjs` (`npm run validate`), `docs/SESSION_NOTES.md`.
- Data corrected against the validator: four Google SEO nodes promoted to category level so child IDs follow
  `<parent-id>-<slug>`; one double-encoded em dash fixed in `data/evidence.json`.
- Git repository on `main` (first commit `708d8b6`), public GitHub repository
  `kevincreedycars-debug/search-marketing-chain`, GitHub Pages from the repository root, live URL
  https://kevincreedycars-debug.github.io/search-marketing-chain/ verified HTTP 200 with headless Microsoft Edge
  rendering of chain, master optimisation, inbox and deep-link routes.

## Remaining Work

- Milestone 2: adjudicate Google SEO categories 5–16 (next: canonicalisation) against primary sources.
- Milestone 2: build the Bing primary-source set and write separate ChatGPT AEO / Claude AEO chains.
- Milestone 2: start `data/research/research-register.json` with real ingested research items.
- Human visual review at desktop and mobile widths (headless DOM checks do not test layout or the 1080px breakpoint).

## Current Files Being Modified

None — Milestone 2 step 1 committed and pushed (`data/chains/google-seo.json`, `data/evidence.json`, docs).

## Blockers

None.

## Next Immediate Action

Continue Milestone 2: adjudicate Google SEO category 5 (canonicalisation) against primary Google Search Central
documentation and promote only claims that survive review.

## Last Updated

2026-12-21
