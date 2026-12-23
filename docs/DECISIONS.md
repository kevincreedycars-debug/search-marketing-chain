# DECISIONS

## D-001 — Static site, no framework, no build step (2026-12-21)

**Decision:** Plain HTML, CSS and native ES modules served from the repository root by GitHub Pages.
**Why:** Zero build/deploy risk inside a 60-minute delivery window; no dependency drift; anyone (Astra included) can
read the deployed code; GitHub stays the source of truth.
**Consequence:** any future framework must justify itself against this baseline.

## D-002 — CSS 3D + SVG connectors instead of Three.js (2026-12-21)

**Decision:** Render the chain with CSS perspective, Z-translated layers, stepped extrusion shadows and animated SVG
connector paths. Three.js is deferred.
**Why:** Three.js would add a CDN or vendored runtime dependency, WebGL context handling, accessibility and pointer-hit
complexity, and text legibility risk in WebGL canvas, for no visual gain at the current node count. CSS 3D keeps HTML
text selectable, accessible and indexable, and avoids network failure modes on the live site.
**Revisit when:** the chain needs true 3D spatial navigation (orbit/pan with depth sorting) or thousands of visible
nodes at once.

## D-003 — Chain data separated from presentation, IDs stable (2026-12-21)

**Decision:** All research content lives in `data/*.json`. Node IDs follow `<chain-prefix>-<category>-<node>` and are
permanent.
**Why:** research and optimisation mappings must survive content edits and refactors; the same data will feed future
auditing and monitoring features.

## D-004 — Research Inbox is browser-local, repository research is commit-backed (2026-12-21)

**Decision:** Inbox/Ingested state uses `localStorage["smc.research.v1"]` with JSON export/import. Validated research
lives in `data/research/research-register.json` and only changes through commits.
**Why:** no backend or accounts are in scope for Milestone 1, and the distinction between "captured locally" and
"validated in the repository" must stay explicit. Marking an item ingested in the browser is a workflow state, not proof
of integration into repository data.

## D-005 — Evidence classification: green only for fetched primary sources (2026-12-21)

**Decision:** In Milestone 1 only claims confirmed in official documentation actually fetched and read by the agent are
marked confirmed. Everything else — including plausible industry consensus and Bing/OpenAI/Anthropic behaviour — stays
suspected.
**Why:** the brief forbids promoting nodes on the strength of an article's assertion and forbids fabricating evidence.

## D-006 — Emerald workspace frame via workspace colour customisations (2026-12-21)

**Decision:** `.vscode/settings.json` sets `window.titleBarStyle: "custom"` plus emerald title bar, window border,
activity bar, status bar and command centre colours (`#047857` active, `#064E3B` inactive).
**Why:** matches the convention already used by `D:\Erebor` and `D:\EA-Dashboard`. Windows does not allow per-workspace
native OS window frame recolouring, so the custom title bar, window border and chrome are the closest supported
equivalent. Editor backgrounds, syntax colours, terminal and input areas are deliberately untouched.

## D-007 — Hash routing (2026-12-21)

**Decision:** Navigate with `#/chain-id` and `#/research-inbox` style hashes.
**Why:** static hosting without rewrite rules; deep links to a chain or node are shareable and survive refresh.

## D-008 — Optional `stages` metadata groups categories for the diagram (2026-12-23)

**Decision:** Chain JSON files may carry an optional top-level `stages` array
(`{ id, name, categories: [categoryId…] }`). It is presentation metadata only: it groups the existing categories into
the five conceptual bands drawn by the chain diagram and never alters the research hierarchy. `scripts/validate-data.mjs`
validates it (slug stage IDs, unique IDs, every referenced category exists in the same chain, no category grouped
twice).
**Why:** the north-star redesign draws stage bands and stage-to-stage connectors, but the underlying research data must
stay a flat category→node map. Optional and additive, so chains without `stages` still render (fallback: one band per
category group) and older exports remain valid — no migration needed.
**Consequence:** stage names are conceptual research labels, not claims about algorithm execution order.

## D-009 — Re-clicking the selected node clears the selection (2026-12-23)

**Decision:** Clicking the selected node again — or pressing Escape while focus is inside the chain view — clears
`has-selection`, sets `aria-pressed="false"`, removes related-node highlighting and returns the evidence panel to its
empty state (`#/chain-id`). `renderChainView` exposes `clear()` and `refresh()` on its API for callers that need the
same behaviour or a synchronous connector redraw.
**Why:** previously there was no way to clear a selection once made, so a reader could not return to the neutral
overview on a small screen. Toggle-off is the expected interaction for `aria-pressed` buttons.

## D-010 — Node surfaces are illuminated glass panels, not extruded blocks (2026-12-23)

**Decision:** the v0.3 extruded-slab treatment (lit top face via a clipped parallelogram `::before`, solid box-shadow
extrusion stacks, bevelled insets) is withdrawn. Node and connector surfaces return to the v0.2 aesthetic of commit
`0bab68c`: asymmetric rounded radii (`6px 13px 13px 6px` primary, `4px 9px 9px 4px` nodes), the v0.2 status gradients
(`--surface-hi → --surface-lo` at 58% `→ --surface-deep`, emerald `#0A5033 / #063D28 / #04281A`, amber
`#6E4206 / #563204 / #341E03`, neutral `#1E262E / #141A20 / #0D1216`), an illuminated `rgba(var(--face-glow), …)` border
with a 3px `--face-edge` accent, restrained neon glow and soft drop shadows. The v0.3-only material tokens
(`--surface-top`, `--surface-top-2`, `--surface-mid`, `--surface-side`, `--rim-rgb`) are removed because nothing
consumes them; `--face-edge` and `--face-glow` remain the colour tokens. `--depth-1/2/3` stay as tokens (now 6/4/3px)
because `chain-view.js` reads them for connector anchors.
**Why:** the owner reviewed v0.3/v0.3.1 in a browser and rejected the 3D box aesthetic — the v0.2 treatment read as a
more subtle, illuminated neon surface. The v0.3 improvements that are not extrusion (connector halos, travelling
light, head dots, larger arrowheads, node hierarchy, selection behaviour) were explicitly kept.
**Consequence:** any future depth must come from rim light, glow and soft shadow; reintroducing top/side faces is a
mandate change, not a local style tweak. `docs/CHANGELOG.md` and `AGENTS.md` record the reversal.
