# AGENTS.md — Search Marketing Chain

## Role split

| Actor | Responsibility |
| --- | --- |
| **Astra** | Architecture, planning, research direction, evidence adjudication, quality assurance. |
| **Implementation agent (Cline / DeepSeek)** | Implementation, testing, documentation, commits, deployment. |
| **GitHub** | Permanent source of truth for code, chain data, validated research and project memory. |

## First files to read every session

1. `docs/STARTUP.md`
2. `docs/CURRENT_STATE.md`
3. `docs/CURRENT_TASK.md`
4. `docs/ACTIVE_MILESTONE.md`
5. `docs/SESSION_NOTES.md`

Load other documents only when relevant (`docs/ARCHITECTURE.md` for structure, `docs/DECISIONS.md` for rationale,
`docs/MASTER_BUILD_BRIEF.md` for scope, `docs/NEXT_STEPS.md` for planning, `docs/CHANGELOG.md` for history).

## Session sequence

1. Review current project state.
2. Check repository health (`git status --short --untracked-files=all`, `git branch --show-current`).
3. Identify the active milestone in `docs/ACTIVE_MILESTONE.md`.
4. Implement the assigned work.
5. Validate the implementation (`npm run validate` and, when possible, a local preview).
6. Update project memory (`CURRENT_STATE`, `CURRENT_TASK`, `ACTIVE_MILESTONE`, `SESSION_NOTES`, `CHANGELOG`).
7. Commit and push completed milestones.

Preserve existing uncommitted user changes. Never rewrite history that has been pushed.

## Current design mandate (v0.3.2, 2026-12-23)

- The dashboard must read as the north-star reference `docs/design-reference/dashboard-north-star.webp`: a vertical
  branching systems diagram of graphite node panels, emerald for confirmed and amber for suspected, stage bands down
  the left, branching module rows, flowing SVG connectors and a restyled contextual evidence panel. It must read as
  search intelligence software, not a generic statistics dashboard.
- **v0.3.2 mandate (2026-12-23) — subtle neon illumination over heavy 3D extrusion.** The owner rejected the v0.3
  solid 3D box treatment; the v0.2 node aesthetic (commit `0bab68c`) is the approved reference. Nodes are
  **illuminated glass panels**: v0.2 soft rounded shapes, the v0.2 emerald and bright orange body gradients, subtle
  illuminated borders, restrained neon glow and soft shadows for depth, with a slight dimensional lift. No solid top
  faces, no clipped parallelogram pseudo-elements, no heavy metallic bevels and no obvious box-like side faces. Apply
  the same treatment to primary, secondary and tertiary nodes.
- Node and connector colour comes only from the per-status material tokens in `assets/css/app.css`
  (`--surface-hi/lo/deep` for the body gradient, `--face-edge` for the accent, `--face-glow` for the border tint,
  inner light and glow); never hardcode a status colour in a component rule. `--depth-1/2/3` (6/4/3px) are the small
  panel lift values read by `chain-view.js` for connector anchors, so change them through the tokens, not in one
  place, and never reintroduce top or side faces through them.
- Preserved from v0.3: the branching diagram geometry, the illuminated connectors (halo, travelling light, head dots,
  arrowheads), the node hierarchy and every interaction.
- `stages` in the chain JSON files is presentation metadata only (see `docs/DECISIONS.md` D-008). Never derive research
  hierarchy, evidence or IDs from it.
- Evidence adjudication (Milestone 2) is **paused**, not cancelled. Do not re-adjudicate claims, change node status or
  add evidence records as a side effect of presentation work; that needs an explicit instruction.
- Keep the reference comparison and any residual differences recorded in `docs/SESSION_NOTES.md`.

## Core architecture rules

1. **Data is separate from presentation.** Chains live in `data/chains/*.json`, evidence in `data/evidence.json`,
   validated research in `data/research/`. Rendering code lives in `assets/js/` and must not hardcode research content.
2. **Stable IDs.** Every node, category, evidence record and research entry has a permanent unique ID.
   IDs are never re-used or renumbered. Renaming a node keeps its ID.
3. **No hardcoded progress.** Progress counters and percentages are computed from data at render time.
4. **One chain per engine.** Google SEO, Bing SEO, Google AEO, ChatGPT AEO, Claude AEO and Master Optimisation
   are independent datasets with independent IDs and independent relationships.
5. **No build step.** Static site, ES modules, no bundler, no framework. It must run directly on GitHub Pages.
6. **No backend, no paid API, no secrets.** Research Inbox/Ingested state is browser `localStorage`;
   JSON export/import is the interchange format.
7. **Scale headroom.** Rendering must stay usable with thousands of nodes (flat DOM, no per-node event listeners
   where delegation is possible).

## Evidence rules (critical)

- **GREEN = CONFIRMED.** Only when the exact research claim is supported by verified, sufficiently strong evidence.
- **ORANGE = SUSPECTED.** Default state. Unconfirmed, partially supported, untested, industry-observed or unreviewed.
- A patent alone does not prove deployment. Correlation does not prove causation. A leak is scoped to its context.
- Separate "the mechanism is documented to exist" (confirmable) from "the weighting/threshold is known" (usually unknown).
- Never promote a node to green because an article asserts it. Never fabricate evidence, URLs, dates or quotes.
- Chains are conceptual research maps, **not** verified representations of proprietary algorithm execution order.

## Safety rules

1. Never commit credentials, tokens or API keys.
2. Do not create unrelated accounts, spend money or connect trading systems to this repository.
3. Keep changes small and targeted; prefer extending existing code over replacing it.
4. Do not modify `.vscode/settings.json` colours of any other workspace; the emerald frame applies only here.
5. Do not delete research history: ingested research retains notes, findings, dates and node links.

## Repository

```text
kevincreedycars-debug/search-marketing-chain      (public, GitHub Pages)
https://kevincreedycars-debug.github.io/search-marketing-chain/
```
