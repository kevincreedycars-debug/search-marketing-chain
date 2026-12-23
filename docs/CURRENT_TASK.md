# CURRENT TASK

## Task

Milestone 3 — Visual redesign v0.2: rebuild the dashboard to match the north-star reference
(`docs/design-reference/dashboard-north-star.webp`) — a 3D vertical branching systems diagram of extruded graphite
node bars with emerald (confirmed) and amber (suspected) status, stage bands drawn from the new `stages` metadata,
flowing SVG connectors, and a restyled contextual evidence panel.

Evidence adjudication (Milestone 2) is **paused**, not cancelled: the redesign takes priority for this delivery.
No research data was re-adjudicated in this session — the only data edits are the additive `stages` arrays and the
validator support for them.

## Definition of done

- Dashboard reads as the north-star reference at 1366/1440/1920/2560 and collapses cleanly at ≤760px.
- No horizontal overflow or clipped node labels at 414 / 620 / 1080 / 1366 / 1920 / 2560.
- Interactive smoke run across all six chains: node and confirmed counts match the JSON, search, filter, zoom,
  collapse/expand, selection, connector highlight, evidence panel, deselect and re-select all pass.
- `npm run validate` PASS; project memory and changelog updated; pushed and live-verified on GitHub Pages.

## Status

Complete on 2026-12-23 (see `docs/ACTIVE_MILESTONE.md` → "Milestone 3 — Visual redesign v0.2").

Next: Bing primary-source set; separate ChatGPT AEO / Claude AEO chains; research register seeded with real ingested
research (Milestone 2 items still open). Human visual review against the north-star reference.
See `docs/ACTIVE_MILESTONE.md` and `docs/CHANGELOG.md`.
