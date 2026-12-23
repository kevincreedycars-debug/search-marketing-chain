# CURRENT TASK

## Task

Milestone 3.2 — Visual refinement v0.3.2: the owner rejected the v0.3 solid 3D box aesthetic, so the node surfaces
return to the v0.2 treatment of commit `0bab68c` — soft rounded shapes, the v0.2 emerald and bright orange body
gradients, subtle illuminated borders, restrained neon glows and soft shadows for depth, so the nodes read as
illuminated glass panels rather than metallic blocks. Removed: the clipped-parallelogram top faces, the heavy bevels
and the solid side faces. Applied consistently to primary, secondary and tertiary nodes. Every v0.3 connectivity and
interaction improvement (branching diagram, illuminated connectors, halos, travelling light, head dots, arrowheads,
selection behaviour), the sidebar, evidence panel, navigation and all research data are preserved.

Evidence adjudication (Milestone 2) is **paused**, not cancelled: no claim, status, note, evidence record or node ID
was edited. The only layout file changed is `assets/css/app.css`; the mandate and memory docs were updated alongside it.

## Definition of done

- No solid top faces, clipped parallelogram pseudo-elements, heavy metallic bevels or box-like side faces remain.
- Nodes use the v0.2 rounded shapes and the v0.2 emerald / bright orange gradients, with illuminated borders, restrained
  neon glow and soft shadows for depth; primary, secondary and tertiary nodes share the treatment; colours stay derived
  from `[data-status]` tokens.
- Connectors, animation, evidence classifications, navigation, the sidebar, the evidence panel and all research data are
  unchanged.
- Research totals unchanged: 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked).
- No horizontal overflow or clipped node labels at 414 / 620 / 1080 / 1366 / 1920.
- Interactive smoke run across all six chains passes; `npm run validate` PASS; the design mandate (`AGENTS.md`,
  `.clinerules/20-visual-and-ux.md`, `docs/DECISIONS.md`) records the preference for subtle neon illumination;
  project memory and changelog updated; pushed and live-verified on GitHub Pages; before/after screenshots inspected.

## Status

Complete on 2026-12-23 (see `docs/ACTIVE_MILESTONE.md` → "Milestone 3.2 — Illuminated glass panels"). The v0.3
extrusion is withdrawn (`docs/DECISIONS.md` D-010); v0.3's non-extrusion improvements (connector halos, travelling
light, head dots, arrowheads, node hierarchy, selection behaviour) are kept. `--depth-1/2/3` are now 6/4/3px, the small
connector-anchor lift `chain-view.js` reads.

Next: human visual approval of the v0.3.2 dashboard in a real browser at desktop and mobile widths — Milestone 2 stays
paused until that approval. Then, on direction: Bing primary-source set, separate ChatGPT AEO / Claude AEO chains,
research register seeded with real ingested research.
See `docs/ACTIVE_MILESTONE.md` and `docs/CHANGELOG.md`.

