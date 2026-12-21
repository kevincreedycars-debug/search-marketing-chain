# CHANGELOG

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

### Outstanding

- Git repository initialisation, GitHub publication and GitHub Pages verification have not happened yet; the
  documented live URL returned HTTP 404 on 2026-12-21. See `docs/ACTIVE_MILESTONE.md`.
