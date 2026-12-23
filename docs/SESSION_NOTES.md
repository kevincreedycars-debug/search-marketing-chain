# SESSION NOTES

Temporary handoff memory — replaced each session. Authoritative state lives in `docs/CURRENT_STATE.md` and
`docs/ACTIVE_MILESTONE.md`.

## 2026-12-23 — Milestone 3: visual redesign v0.2 (north-star diagram)

### Done

- Rebuilt the chain diagram toward `docs/design-reference/dashboard-north-star.webp`: extruded graphite stage bars,
branching modules, stage bands on the left, flowing SVG connectors, emerald (confirmed) / amber (suspected) status,
and a restyled contextual evidence panel (breadcrumb, node title, status pill, Claim / Explanation / Evidence /
Limitations / Open questions / Recommendations sections, source cards with PRIMARY CHECKED + review date).
- New optional `stages` metadata in all six chain files groups the existing categories into five conceptual bands
(id `gseo-stage-discovery` … `gseo-stage-output`, `bseo-…`, `gaeo-…`, `caeo-…`, `claeo-…`, `moc-…`). Presentation
metadata only; research hierarchy untouched. `scripts/validate-data.mjs` validates it (slug IDs, unique IDs, every
referenced category exists in the same chain, no category grouped twice) — see `docs/DECISIONS.md` D-008.
- `assets/js/chain-view.js`: stage bands + stage-to-stage connectors tagged `kind: 'step'`; connector class builder
accepts a `kind`; deselect toggle (click the selected node again, or Escape while focus is in the view) clears
`has-selection`, `aria-pressed`, related-node highlighting and the evidence panel; API gained `clear()` and
`refresh()` (synchronous connector redraw). See D-009.
- `assets/js/app.js`: `onSelect(null)` renders the empty evidence panel and rewrites the hash back to `#/<chain>`.
- `assets/css/app.css`: `.category` 3-column grid retuned to `minmax(160px,1.05fr) minmax(200px,1fr) auto` with a
48px column gap; the 1340px breakpoint moved to 1420px (`minmax(140px,1.05fr) minmax(180px,1fr) auto`, 40px gap,
primary max 236px); wide-canvas clamps at ≥1890px (category max 1080px) and ≥2200px (category max 1320px, primary
420px, branches 560px); status badges retokenised (7px square, `var(--confirmed)` / `var(--suspected)`, evidence
marker `#4A5764`); ≤760px: primary `max-width: none` and waterfall (`is-step`) connectors hidden.
- `assets/js/evidence-panel.js`: evidence panel restyled to the reference layout (unchanged data contract).

### Verification

- `npm run validate`: PASS — 158 nodes across 6 chains, 35 confirmed, 25 evidence records (19 primary-checked),
0 errors, 1 expected warning (empty repository register).
- Interactive smoke harness `screenshots/tmp/smoke.html` (headless Edge, all six chains, iframe-hosted app):
`TOTAL FAILURES: 0`. Checks per chain — node count and confirmed count equal the JSON, every node is a real
`<button>`, no clipped node labels, search narrows and clears, suspected filter shows exactly the suspected count
with no wrong tone, zoom in/reset returns 110%/100%, collapse/expand toggles `aria-expanded` while keeping children
in the DOM, deep-linked selection sets `aria-pressed=true` + `has-selection` and highlights connectors, the evidence
panel title equals the node name with ≥4 sections, re-click deselects (panel clears, hash returns), re-click
re-selects.
- Width probes (`screenshots/tmp/probe.html#w=&h=&chain=`): 1080×900, 620×900 and 414×896 on `google-seo`,
`bing-seo` and `master-optimisation` — `widest-overflow=none`, `faded-count=0`, document width ≤ viewport at every
width, `.category-index` never overlapping `.branches`.
- Top-level deep-link DOM dumps (not iframe) confirm connector highlighting: `google-aeo` 35 connectors / 4 active,
`claude-aeo` 35 / 4, `master-optimisation` 28 / 4, with `has-selection` on `main.view`.
- Screenshots in `screenshots/tmp/` (gitignored): `final-1920x1080.png`, `final-1920x1080-selected.png`,
`final-2560x1440.png`, `final-1366x768.png`, `final-1920x1080-bing.png`, `final-1920x1080-master.png`,
`final-mobile-414x896.png`.

### Live verification

- Pushed `a334944` (redesign) and `3419100` (sidebar version chip). The live Pages site returns HTTP 200, serves the
  committed `chain-view.js` (identical, 753 lines) and `data/chains/google-seo.json` (byte-identical, `stages`
  present), and a headless live DOM dump of `#/google-seo/gseo-discovery-sitemaps` shows 5 stage groups, 16
  categories, 37 nodes, 52 connectors (2 active), `has-selection` + `aria-pressed="true"` and the "XML sitemaps"
  evidence panel with 8 sections. Live screenshot: `screenshots/tmp/live-1920x1080.png`.
- The sidebar version chip in `index.html` read "Milestone 1 · PoC v0.1"; it now reads "Milestone 3 · Diagram v0.2".

### Environment notes

- Headless Edge throttles `requestAnimationFrame` inside an iframe after the first chain, so connector redraws after
selection may never run there; verify connector highlight with a top-level deep link (`--dump-dom` on
`#/chain/node`) instead. The smoke harness notes this explicitly rather than failing.
- Headless Edge returns before writing `--screenshot` output — poll for the file (up to ~20s) instead of checking
immediately. Write screenshots to absolute paths.
- Chromium clamps the headless browser window to ~500px wide, so 414px captures crop a wider layout: render the app
in an exact-size iframe (`screenshots/tmp/mobile-probe.html#w=414&h=896&chain=google-seo`).
- PowerShell console mangles em dashes in captured output (`ÔÇö`); write with `Out-File -Encoding utf8`. Output
text captured from `<pre id="out">` needs `&amp;`/`&lt;`/`&gt;` decoding. Edge strips `?query` from the probe URL,
so harness parameters go in the hash.

### Residual differences vs the north-star reference

- Reference has a full app bar with brand mark, wordmark and a chain dropdown; ours keeps the brand in the sidebar
and the chain name + status legend in the topbar.
- Reference stage bars are more dramatically extruded (visible top and side faces, stronger bloom); ours are flatter
bevels.
- Reference connector strokes are thicker with more glow; ours are thinner and brighter only on the active path.
- Reference module rows show a leading status icon only; ours add a trailing chevron/caret for expandable branches.
- Reference labels the panel sections Claim / Evidence / Unknowns / Optimisation actions; ours keeps the
repository’s vocabulary (Claim / Explanation / Evidence / Limitations / Open questions / Recommendations).

### Outstanding

- Milestone 2 (paused, not cancelled): Bing primary-source set, separate ChatGPT AEO / Claude AEO chains, seeding
`data/research/research-register.json`, and the 7 still-suspected Google SEO nodes.
- Human visual review of the delivered pages at desktop and mobile widths.
