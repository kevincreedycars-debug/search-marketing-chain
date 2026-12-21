# Cline rule 20 — visual language and UX

The dashboard must read as search intelligence software, not a generic statistics dashboard.

## Palette

- Surfaces: carbon black `#07090B`, graphite `#101418`, raised `#161B21`, edge `#242B33`.
- Confirmed: emerald `#10B981` / deep `#047857`.
- Suspected: amber `#F59E0B` / orange `#FB923C`.
- Text: `#E8EEF3` primary, `#93A1AF` secondary, `#5F6C79` muted.

## Non-negotiables

- Keep the interactive vertical chain the dominant element of the centre column.
- Keep the persistent left navigation and the right contextual evidence panel.
- Express nodes as extruded, layered architectural platforms; do not rebuild the page as a grid of stat cards.
- Animate connections subtly (flowing illumination), never as decoration.
- Avoid matrix text, hacker terminals, heavy neon, stock art, template dashboards.

## Accessibility and responsiveness

- All interactive elements are real buttons/links with visible focus outlines and keyboard support.
- Evidence status is never conveyed by colour alone: always pair with text ("Confirmed" / "Suspected").
- Below 1080px the layout collapses to a single column with a toggleable navigation drawer and evidence sheet.
- No console errors and no external network dependency at runtime: no CDN scripts, fonts or images.
