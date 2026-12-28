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
- Research repository views (v0.5) use the same graphite surfaces: a records panel of bordered `.record.record-collected`
  cards with the summary clamped to three lines, kind filters as `aria-pressed` buttons, and a registered-sources panel
  of `.source-row` cards whose status badge pairs colour with text (Connected / Blocked / Manual entry / Not configured).
  Limits and recorded errors read as real lists, not footnotes.
- The SMC Research Papers workbench (M5.3) reuses those graphite surfaces rather than inventing a second language: the
  claim card is a `.paper-claim` panel, the answer form is one `.paper-field` per section with a live `.paper-words`
  chip that prints `n / min words` (so `is-ok` / `is-short` never relies on colour alone), committed papers render each
  revision as a `.paper-revision` disclosure with `.paper-answer` blocks, and triage leads and the collection digest are
  `.paper-lead` / `.paper-digest` read-only lists inside the same panel. No new palette, no per-status colour
  hardcoded in a workbench rule.
- The research task queue (M5.4) uses the same graphite surfaces: state filters are `aria-pressed` buttons, each task
  is a `.record.record-collected.task-card` whose state badge pairs colour with the state name (Open / In progress /
  Answered / Blocked), the review-date chip prints the date and how many days late it is rather than only a colour,
  and the task → paper → claim → evidence trail sits in a `.task-trail` disclosure with labelled `.task-hop` rows. The
  JSON output and import blocks reuse the `.paper-output` / `.paper-import-input` classes so the workbench language
  stays one language.
- The monitoring views (M5.5) add no new palette: `#/research-health` renders its digest, backlog, run snapshot,
  re-review schedule and dated-task panels as `.panel` sections of `.source-row` cards with `.chip` meta rows and
  the shared source badges (Error / Connected / Blocked / Manual entry); `#/research-progress` renders each
  category as a `.record.record-collected` card carrying a labelled stage badge and one `.progress-artefacts` line
  per artefact whose state is spelled out (`done` / `open` in `.artefact-state.is-done` / `.is-open`), with the
  stage filter as `aria-pressed` buttons. Counts in chips always carry their noun ("16 categories", "6 research
  tasks") and a difference between the run snapshot and the current totals is explained in words, never left as two
  numbers side by side.

- `+ Add Research` (M6) is a `.btn.btn-primary.add-research-btn` in the top bar on every screen, labelled
  "+ Add Research" on desktop and "+ Add" on phones through the existing `.btn-long` / `.btn-short` spans. Its
  dialog (`#intakeDialog`, `role="dialog"`, `aria-modal="true"`) uses the graphite surfaces with a row of
  `aria-selected` mode tabs (Links, Paste text, Upload, Note, Experiment), a scrolling body and a footer that
  carries the bridge status line (`.intake-bridge.is-on` when connected). On phones it docks as a bottom sheet
  (`top: auto; bottom: 0; border-radius: 16px 16px 0 0`) the way the evidence panel does. No new palette and no
  per-status colour: statuses use the shared `.badge-*` classes.
- `#/research-intake` renders the queue with `aria-pressed` status filters and one `.record.record-collected`
  `.intake-card` per submission (type, date, delivery and processing chips, classification select, node reference
  field, finding field) plus the `.intake-caveat` line that says a classification is a lead. `#/seo-experiments`
  renders each experiment as a `.record.record-collected` `.exp-card` with labelled `.exp-field` rows
  (hypothesis, methodology, control, treatment, baseline list, results, conclusions, dates) and node references as
  deep-link chips.

- The architecture map (M7) is the landing route `#/architecture` and keeps the same graphite language: a header
  with `.arch-title` / `.arch-lede`, a `.arch-legend` naming every maturity with its label (`Live`, `Local only`,
  `Paused`, `Planned`), `.arch-digest` chips for the data-derived counts, then one `.arch-stage` per layer in the
  order a signal travels, each with its index, label, note and a `.arch-stage-meta` count line. Modules are
  `.arch-module` cards (`data-maturity`, `data-operational` on the layer) whose head is a real button
  (`[data-arch-toggle]`, `aria-expanded`) with a caret, summary and chips; **a planned or paused module prints no
  chip at all**. Connector geometry is a `.arch-links` svg measured after layout (`.arch-rail` per layer,
  `.arch-flow` between running modules only — a layer with `data-operational="0"` draws none), coloured from the
  existing material/connector tokens and stopped under `prefers-reduced-motion`. No new palette and no status
  colour hardcoded in a map rule; "Expand all" / "Collapse all" are real buttons in `.arch-tools`.
- Copy: the platform calls itself the **Search Marketing Engine**. Never print the old acronym as a brand, but never
  rename a storage key, id prefix or route to match the new name.
- The Optimisation Modules view (M8, `#/optimisation-modules`) keeps the same graphite language and adds no palette:
  a `.opt-*` block whose header carries the derived digest chips and real **Expand all** / **Collapse all** buttons;
  the plan is one `.record.record-collected.opt-card` per module in plan order (`data-state`, `data-maturity`) whose
  head is a real button with a state badge, maturity badge, priority, step, stage name and the human category name
  (`categoryName()`, never the raw `moc-*` id), and whose body carries the blocker chips as words ("Waits for <module>
  · waiting on a dependency", "Needs <integration> · placeholder"), the derived evidence reading, the recorded
  limitation and node references as deep-link chips. Integration interfaces and the module interface are
  `.source-row` cards (`.opt-integration`, `.opt-interface`). A planned module never prints a confirmed badge; every
  state and maturity badge reuses the existing `.badge-*` classes so nothing is conveyed by colour alone.

- The Website Audits view (M10, `#/website-audits` and `#/website-audits/<website-id>`) keeps the same graphite
  language and adds no palette: a `.audit-*` block whose header carries the source badge (`Synthetic demonstration
  record` / `Local audit store on this machine`) and the derived digest chips, "Where the audit data lives" as a
  `.panel` with the `.audit-bridge` status line (`is-on` when the local store is connected) and the documented local
  commands, then one website block with its audit overview, crawl history, data coverage, module execution table (a
  `.site-matrix`), the prioritised task queue (`.audit-task` disclosures in priority order, band + status badges, the
  score and the arithmetic in words), the findings by module (`.audit-finding` disclosures: status and severity
  badges, observed data as a `.audit-observed` list, affected URLs, the proposed action, the limitation and the
  footing), the blocked checks and missing data, and the pages the crawl collected. Blocked, insufficient and
  not-applicable states are spelled out in words beside a `.badge-*`; a page is described as "Indexable as served",
  never as indexed. The `.audit-node` chips deep-link to the research nodes a finding rests on.

## Accessibility and responsiveness

- All interactive elements are real buttons/links with visible focus outlines and keyboard support.
- Evidence status is never conveyed by colour alone: always pair with text ("Confirmed" / "Suspected").
- Below 1080px the layout collapses to a single column with a sticky navigation bar (labelled **Menu**, current
  section name, labelled **Evidence**), a slide-out navigation drawer with its own close button, and an evidence
  bottom sheet with a fixed header (grab handle, "Evidence panel", prominent **Close**) over an independently
  scrolling body. Tapping a research node or opening a node deep link raises the sheet; the drawer and sheet close on
  navigation, scrim tap or Escape, and both are ignored above the breakpoint.
- The mobile sheet must stay above the scrim (`z-index 32` vs `28`); `.has-selection` is cleared whenever a chain
  view is rendered so a previous selection cannot dim the next chain.
- Phones (≤760px): 44px touch targets on nodes, branch toggles, drawer links and the sheet close button; node labels
  13px; the toolbar is three rows (search, filters + zoom, expand/collapse) and the live count note only appears
  while a search or filter is active.
- No console errors and no external network dependency at runtime: no CDN scripts, fonts or images.
- The Websites view (M9, `#/websites` and `#/websites/<website-id>`) keeps the same graphite language and adds no
  palette: a `.site-*` block whose header carries the derived digest chips, "Where the registry lives" as a `.panel` of
  chips and rules, each portfolio and each website as a `.record.record-collected` card (`.site-portfolio`,
  `.site-card`) with a labelled record badge (`Synthetic record` / `This browser only`) and an audit-readiness badge
  (`Not ready to audit` / `Ready for a first audit` / `Audited`), portfolio filters as `aria-pressed` buttons, the Add
  Website form as a two-column grid that collapses to one on a phone with a 44px submit, the data availability and
  module eligibility **matrices** as `.site-matrix` tables inside an overflow-x wrapper with every state spelled out
  in words, and each connector contract as a `.source-row.site-connector` whose head is a real toggle button
  (`aria-expanded`, bodies collapsed by default). A website detail view (`#/websites/<id>`) renders its head fields,
  audit readiness and history, the outstanding data requirements, one `.site-connection` row per applicable connector
  (state badge, requirement or recorded error, the validation check, and connection controls for a browser record
  only) and one `.site-module` row per optimisation module. Connection and readiness state is never conveyed by colour
  alone, and no rule hardcodes a status colour: the shared `.badge-confirmed` / `.badge-suspected` / `.badge-evidence`
  classes carry every state.

- The controlled-change panel (M11) sits inside the Website Audits view and adds no palette: a `.audit-changes`
  section whose digest chips count proposals by status, an **Approval queue** list, **Blocked changes and outstanding
  requirements** spelled out as blocker code + sentence, one `.change-card` disclosure per proposal (status, risk and
  kind badges in the summary; the exact modification, why, expected outcome, risk reason, a `.change-compare`
  before/after table, task/module/chain references, permissions and dependencies, verification requirement, rollback
  and the captured snapshot by file and hash, execution attempts, verification records, rollback records and the
  history) and an **Implementation history** table of the event trace. A finding carries a judgement badge
  (`Confirmed defect` / `Observed condition` / `Recommendation`) beside its status badge and a **Footing** line in
  words; an observed task shows **Needs judgement**. Approve / Reject / Execute / Roll back buttons
  (`[data-change-action]`, `.change-act`, 44px on phones) appear only when the control bridge answers a page served
  from this machine: the public Pages view shows the synthetic demonstration record and no control at all.
