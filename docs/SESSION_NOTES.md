# SESSION NOTES

Temporary handoff memory — replaced each session. Authoritative state lives in `docs/CURRENT_STATE.md` and
`docs/ACTIVE_MILESTONE.md`.

## 2026-12-21 — Milestone 1 build session

### Done

- Dashboard implemented in full: `index.html`, `assets/css/app.css`, and `assets/js/` (`app.js`, `chain-view.js`,
  `evidence-panel.js`, `research-store.js`, `research-view.js`, `data.js`).
- Data authored: five engine chains plus `data/master-optimisation.json` (6 chains, 80 categories, 158 nodes:
  18 confirmed, 140 suspected), `data/evidence.json` (16 records, 5 primary-checked),
  `data/research/research-register.json` (header only, `records: []` by design).
- Added `package.json` (`npm run validate`, `npm run serve`), `scripts/validate-data.mjs` and `README.md`.
- Data fixes found by the new validator: four Google SEO nodes were nested under parents whose ID prefix they did
  not share and were promoted to category-level nodes; one double-encoded em dash fixed in `data/evidence.json`.
- Doc drift corrected: `.clinerules/10-data-and-evidence.md` pointed at `assets/js/store.js` (now
  `assets/js/research-store.js`); `docs/ARCHITECTURE.md` attributed search/zoom to `app.js` (they live in
  `chain-view.js`).

### Verification

- `npm run validate`: PASS — 158 nodes across 6 chains, 0 errors, 1 expected warning (empty repository register).
- jsdom smoke tests (temporary harness outside the repository, `%TEMP%\smc-dom`), 0 console/jsdom errors:
  - Chain render: 37 Google SEO nodes, 16 categories, connectors drawn, branch toggle, expand/collapse all.
  - Selection opens the evidence panel and writes `#/<chain>/<nodeId>`; keyboard Enter selects.
  - Confirmed filter narrows 37 → 13; search + filter combination reaches the empty state; reset restores.
  - Cross-chain links from Master Optimisation navigate into the engine chain and reveal ancestors.
  - Research Inbox: add two URLs + skip one invalid, duplicate rejection, status → ingested moves the record,
    notes save, export, ingested view + register note, restore to inbox, delete, "Send to research inbox" from the
    evidence panel stores `nodeIds` and capture notes.
  - Guards: unknown node falls back to the chain with an empty panel; unknown destination redirects to
    `#/google-seo`; drawer, sheet and Escape behave.

### Environment notes

- The app must be served over HTTP; `file://` cannot load ES modules or `fetch('data/…')`.
- jsdom is only used by the temporary harness. Two jsdom-only pitfalls: `addEventListener(..., { signal })` rejects
  a Node `AbortController` (use `window.AbortController`) and `URL.createObjectURL` expects a jsdom `Blob`.

### Deployment

- `git init -b main`, `.gitattributes` (`* text=auto eol=lf`), first commit `708d8b6` (37 files).
- `gh repo create kevincreedycars-debug/search-marketing-chain --public --source=. --remote=origin --push`.
- Pages enabled with `gh api -X POST repos/.../pages -f 'source[branch]=main' -f 'source[path]=/'`; build reached
  `built` after about 40 seconds.
- Verified live: HTTP 200 for page, CSS, JS (served as `application/javascript`) and all data JSON with bytes
  identical to the commit; headless Edge DOM dumps confirmed the chain, master optimisation, inbox and deep-link
  routes render with populated evidence panels and `data-goto-node` cross-engine buttons.

### Outstanding

- Human visual review at desktop and mobile widths (headless DOM checks do not test layout).
- Two stale assertions remain in the older temporary harness `%TEMP%\smc-dom\test-dom.mjs` (filter-reset note
  wording; category count 6 vs actual 12); `test-dom2.mjs` and `test-research.mjs` are current and pass.
