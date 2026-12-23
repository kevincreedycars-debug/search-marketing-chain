# CURRENT TASK

## Task

Milestone 3.3 — Mobile optimisation (v0.4): keep the approved desktop design (v0.3.2) exactly as it is and improve
the mobile experience only.

- **Mobile navigation:** a permanently visible, sticky mobile navigation bar with a clearly visible hamburger + "Menu"
  label, the current engine or research section name, and an evidence-panel button. Menu opens the existing sidebar as
  a slide-out drawer; all eight destinations stay accessible; the current destination is highlighted and the drawer
  closes automatically after navigation.
- **Mobile chain display:** use the available screen width, keep the emerald/amber illuminated nodes, branching and
  animations, readable node labels, no unintended horizontal scrolling and accessible touch targets.
- **Evidence panel:** keep the bottom-sheet approach; tapping a research node opens its evidence panel with a prominent
  close button and independent scrolling.
- **Mobile controls:** optimise the placement and spacing of search, evidence filters, zoom and expand/collapse without
  wasting vertical space or overcrowding.

Evidence adjudication (Milestone 2) is **paused**, not cancelled: no claim, status, note, evidence record or node ID
was edited.

## Definition of done

- Sticky mobile bar (Menu label, section name, Evidence button); drawer with all eight destinations, current-destination
  highlight, auto-close after navigation, close button, scrim and Escape.
- Node tap (and node deep link) opens the evidence bottom sheet; fixed sheet header with a prominent Close button and an
  independently scrolling body; focus handled on open and close.
- Three-row mobile toolbar (search | filters + zoom | Expand/Collapse) with no wasted rows; 44px touch targets; node
  labels at 13px.
- No horizontal overflow or clipped labels at 320 / 375 / 390 / 414 / 768 / 1024 / 1366 / 1920.
- Desktop captures pixel-identical to v0.3.2 (commit `a2c688d`); six-chain smoke harness passes; `npm run validate`
  PASS; project memory, mandate and changelog updated; pushed and live-verified on GitHub Pages.

## Status

Complete on 2026-12-23 (see `docs/ACTIVE_MILESTONE.md` → "Milestone 3.3 — Mobile optimisation"). Code changed:
`index.html`, `assets/css/app.css`, `assets/js/app.js`, `assets/js/chain-view.js`; research data untouched
(6 chains, 80 categories, 158 nodes, 35 confirmed / 123 suspected, 25 evidence records). Three defects were fixed
along the way: the sheet was stacked below the scrim, `has-selection` leaked into the next chain, and the
reduced-motion rule left a transition delay.

Next: the owner's review of the mobile layout; Milestone 2 stays paused (Bing primary-source set, separate ChatGPT AEO
/ Claude AEO chains, research register, 7 suspected `google-seo` nodes).
See `docs/ACTIVE_MILESTONE.md` and `docs/CHANGELOG.md`.
