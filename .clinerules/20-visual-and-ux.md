# Cline rule 20 — visual language and UX

The dashboard must read as search intelligence software, not a generic statistics dashboard.

## Palette

- Surfaces: carbon black `#07090B`, graphite `#101418`, raised `#161B21`, edge `#242B33`.
- Confirmed: emerald `#10B981` / deep `#047857`.
- Suspected: amber `#F59E0B` / orange `#FB923C`.
- Text: `#E8EEF3` primary, `#93A1AF` secondary, `#5F6C79` muted.

## Materials

- Node and connector colour is derived only from the per-status material tokens in `assets/css/app.css`
  (`--surface-hi/lo/deep` for the body gradient, `--face-edge` for the accent bar, border and glyph, `--face-glow` for
  the border tint, inner light and glow). Never hardcode a status colour in a component rule.
- Nodes are **illuminated glass panels**, not solid extruded blocks (v0.3.2, 2026-12-23; the owner rejected the v0.3
  box treatment and approved the v0.2 aesthetic in commit `0bab68c`): v0.2 rounded shapes, the v0.2 emerald and bright
  orange body gradients, subtle illuminated borders, restrained neon glow and soft shadows for depth, with only a
  slight dimensional lift. No solid top faces, no clipped parallelogram pseudo-elements, no heavy metallic bevels and
  no obvious box-like side faces. The same treatment applies to primary, secondary and tertiary nodes.
- `--depth-1/2/3` are the small panel lift values (primary 6px, level-2 4px, level-3 3px); `chain-view.js` reads them
  for connector anchors, so geometry changes happen through the tokens.
- The reference `docs/design-reference/dashboard-north-star.webp` is dark with pale rim lighting: depth comes from rim
  light, glow and face contrast, not from brighter fills or harder edges.

## Non-negotiables

- Keep the interactive vertical chain the dominant element of the centre column.
- Keep the persistent left navigation and the right contextual evidence panel.
- Express nodes as illuminated, layered architectural panels; do not rebuild the page as a grid of stat cards.
- Animate connections subtly (flowing illumination), never as decoration.
- Avoid matrix text, hacker terminals, heavy neon, stock art, template dashboards.

## Accessibility and responsiveness

- All interactive elements are real buttons/links with visible focus outlines and keyboard support.
- Evidence status is never conveyed by colour alone: always pair with text ("Confirmed" / "Suspected").
- Below 1080px the layout collapses to a single column with a toggleable navigation drawer and evidence sheet.
- No console errors and no external network dependency at runtime: no CDN scripts, fonts or images.
