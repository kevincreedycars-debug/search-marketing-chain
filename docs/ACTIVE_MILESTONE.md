# ACTIVE MILESTONE

## Current Feature

Search Marketing Chain dashboard — public live proof of concept.

## Current Milestone

Milestone 3 — Visual redesign v0.2 (north-star diagram)

## Status

Complete (2026-12-23) — implemented, validated, screenshotted and smoke-tested. Milestone 2 (evidence adjudication)
is paused, not cancelled: step 1 (Google SEO categories 1–4) and step 2 (Google SEO categories 5–16) are complete,
committed, deployed and live-verified (2026-12-21 / 2026-12-22); Bing, the AEO chains and the research register
remain.

## Completed Work

### Milestone 3 — Visual redesign v0.2 (complete, 2026-12-23)

- Target: `docs/design-reference/dashboard-north-star.webp` — a 3D vertical branching systems diagram of extruded
  graphite node bars with emerald (confirmed) and amber (suspected) status, stage bands down the left, branching
  module rows, flowing SVG connectors and a restyled contextual evidence panel.
- Data: optional `stages` metadata added to all six chain files (five conceptual bands per chain); categories, nodes,
  claims, evidence and IDs untouched. `scripts/validate-data.mjs` validates `stages` (slug IDs, unique IDs, categories
  must exist in the same chain and cannot be grouped twice). Schema note: `docs/DECISIONS.md` D-008.
- Presentation: `assets/css/app.css` retuned for the new grid at every width (`.category` 3 columns
  `minmax(160px,1.05fr) minmax(200px,1fr) auto`, 48px gap; breakpoint 1420px; wide-canvas clamps at ≥1890px and
  ≥2200px; ≤760px single column with waterfall connectors hidden); status badges retokenised.
- Behaviour: `assets/js/chain-view.js` gains stage bands and `kind: 'step'` stage connectors, a deselect toggle
  (re-click the selected node or press Escape), `clear()`/`refresh()` on the view API; `assets/js/app.js` resets the
  evidence panel and hash on deselect (`docs/DECISIONS.md` D-009).
- Verification: `npm run validate` PASS (158 nodes, 35 confirmed, 25 evidence records, 0 errors, 1 expected warning);
  interactive smoke harness across all six chains `TOTAL FAILURES: 0`; width probes at 414/620/1080 show
  `widest-overflow=none` and `faded-count=0`; connector highlighting confirmed by top-level deep-link DOM dumps;
  screenshots captured at 1366/1920/2560 and 414px.
- Residual differences against the reference are recorded in `docs/SESSION_NOTES.md` (app bar, depth of the bar
  extrusion, connector stroke weight, trailing chevrons, panel section vocabulary).

### Milestone 2 — Evidence adjudication (paused)

- Step 2 (2026-12-22): Google SEO categories 5–16 (canonicalisation, query interpretation, candidate retrieval,
  search intent, content relevance, links, authority, content quality, freshness, page experience, spam,
  presentation) adjudicated against Google Search Central documentation fetched and read that day — 26 nodes
  reviewed, 12 promoted to confirmed, 7 left suspected.
- Promoted suspected → confirmed with claims scoped to source wording: `gseo-intent-locale`, `gseo-links-anchor-text`,
  `gseo-links-internal`, `gseo-authority-site`, `gseo-authority-expertise`, `gseo-quality-originality`,
  `gseo-freshness-deserves`, `gseo-experience-cwv`, `gseo-experience-mobile`, `gseo-spam-manual`,
  `gseo-presentation-title`, `gseo-presentation-snippets`. Renamed (IDs unchanged): `gseo-intent-locale`
  ("Location, language and device context"), `gseo-links-internal` ("Internal linking and crawlable links"),
  `gseo-authority-site` ("Site-wide signals and classifiers").
- Re-verified confirmed nodes with rescoped explanations: `gseo-canonical-rel`, `gseo-canonical-hreflang`,
  `gseo-canonical-https`, `gseo-retrieval-systems` (Panda 2015, Penguin 2016, Helpful content March 2024),
  `gseo-retrieval-spambrain`, `gseo-quality-helpful-core`, `gseo-spam-policies`.
- Stayed suspected with recorded reasons: `gseo-query-understanding`, `gseo-query-language`,
  `gseo-retrieval-candidate-set`, `gseo-intent-classification`, `gseo-relevance-text-match`,
  `gseo-relevance-entities`, `gseo-freshness-recrawl`.
- Evidence register: added `ev-google-hreflang-doc`, `ev-google-title-link-doc`, `ev-google-snippets-doc`,
  `ev-google-mobile-first-doc`, `ev-google-links-doc`, `ev-google-manual-actions-doc` (all `primaryChecked: true`);
  upgraded `ev-google-helpful-content-doc` and `ev-google-page-experience-doc`; rewrote scope notes for
  `ev-google-canonical-doc`, `ev-google-ranking-systems`, `ev-google-how-search-works`, `ev-google-crawling-overview`;
  corrected two moved source URLs. Totals: 25 evidence records, 19 primary-checked; 35 confirmed / 123 suspected.
- Unsupported clause removed: the snippets guide does not state that structured data influences snippet text, so the
  claim was rescoped and the structured-data question kept open.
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

- Milestone 3: none blocking. Optional polish recorded from the north-star comparison — deeper bar extrusion,
  thicker connector strokes, topbar brand/chain switcher.
- Milestone 2 (paused): build the Bing primary-source set and write separate ChatGPT AEO / Claude AEO chains.
- Milestone 2 (paused): start `data/research/research-register.json` with real ingested research items.
- Milestone 2 (paused): re-review the 7 suspected Google SEO nodes if Google publishes supporting documentation (query
  understanding, language/locale retrieval, candidate set construction, intent classification, textual relevance,
  entity coverage, recrawl scheduling).
- Human visual review at desktop and mobile widths.

## Current Files Being Modified

None — visual redesign v0.2 committed and pushed on 2026-12-23 (`assets/css/app.css`, `assets/js/app.js`,
`assets/js/chain-view.js`, `assets/js/evidence-panel.js`, the six chain JSON files with `stages`,
`scripts/validate-data.mjs`, `docs/design-reference/dashboard-north-star.webp` and the project memory docs).

## Blockers

None.

## Next Immediate Action

Resume Milestone 2: build the Bing SEO primary-source set (Bing Webmaster Guidelines and related documentation) and
adjudicate `data/chains/bing-seo.json` the same way.

## Last Updated

2026-12-23
