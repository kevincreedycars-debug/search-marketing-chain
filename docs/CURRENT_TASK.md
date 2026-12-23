# CURRENT TASK

## Task

Milestone 3.1 — Visual refinement v0.3: close the remaining gap between the dashboard and the north-star reference
(`docs/design-reference/dashboard-north-star.webp`) — pronounced 3D category platforms and evidence nodes (lit top
face, extruded side faces, bevels, richer emerald/amber surfaces, restrained edge illumination), illuminated
connectors (halo, thicker strokes, travelling light, filled endpoints, larger stage arrowheads, paths visibly lit
without a selection), and a clearer primary/secondary/tertiary hierarchy — while leaving the sidebar, topbar, evidence
panel, controls, chevrons and all research content untouched.

Evidence adjudication (Milestone 2) is **paused**, not cancelled: no claim, status, note, evidence record or node ID
was edited. The only files changed are `assets/css/app.css` and `assets/js/chain-view.js`, plus project memory.

## Definition of done

- Primary platforms read as extruded 3D slabs with a visible top and side face; secondary and tertiary nodes carry a
  smaller version of the same treatment; colours stay derived from `[data-status]`.
- Connectors are visibly illuminated with or without a selection, and the selected path is clearly emphasised.
- Research totals unchanged: 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked).
- No horizontal overflow or clipped node labels at 414 / 620 / 1080 / 1366 / 1920.
- Interactive smoke run across all six chains passes; `npm run validate` PASS; project memory and changelog updated;
  pushed and live-verified on GitHub Pages; before/after screenshots at 1920×1080 and 2560×1440.

## Status

Complete on 2026-12-23 (see `docs/ACTIVE_MILESTONE.md` → "Milestone 3.1 — Visual refinement v0.3"), with one
follow-up correction the same day: **Milestone 3.1a (v0.3.1)** restored the suspected amber material and suspected
connector colours to the v0.2 palette from commit `0bab68c`, because visual review found the v0.3 amber reading brown /
bronze. Only `[data-status="suspected"]` tokens and `.is-susp` / `.is-related` connector colours changed; every v0.3
improvement (extrusion, bevelled edges, lit top faces, illuminated connectors, travelling light, head dots, arrowheads,
node dimensions, hierarchy) and the emerald confirmed material were kept.

Next: human visual approval of the dashboard in a real browser at desktop and mobile widths — Milestone 2 stays paused
until that approval. Then, on direction: Bing primary-source set, separate ChatGPT AEO / Claude AEO chains, research
register seeded with real ingested research.
See `docs/ACTIVE_MILESTONE.md` and `docs/CHANGELOG.md`.

