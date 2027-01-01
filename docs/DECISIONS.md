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

## D-011 — Mobile optimisation is a responsive layer over the frozen desktop design (2026-12-23)

**Decision:** the desktop design (v0.3.2) is frozen and the mobile work (v0.4) is confined to the `max-width: 1080px`,
`760px`, `620px` and `360px` media queries plus mobile-only markup hooks (the labelled Menu / Evidence buttons in the
topbar, the drawer close button and the evidence sheet bar). Changes:

- The existing sticky top bar becomes the permanent mobile navigation bar: hamburger + **Menu**, the current section
  name (`.crumb`, ellipsised), and the **Evidence** button. It stays sticky, is 59px tall and keeps its 44px buttons.
- The sidebar stays a slide-out drawer; a dedicated close button was added beside the brand. The drawer and the sheet
  are hidden with `visibility: hidden` as well as being translated off-screen, so their controls leave the tab order.
- Tapping a research node, or following a deep link to a node, opens the evidence sheet on small screens
  (`setSheet(true)` in `app.js`). `setDrawer` / `setSheet` ignore open requests above 1080px and a `resize` past the
  breakpoint closes both overlays, so the mobile state cannot leak into the desktop layout.
- The evidence panel keeps its bottom-sheet form but gains a fixed header (`#evidence` is a flex column: `.sheet-bar`
  plus `#evidenceBody`), and `renderEvidence` now writes into `#evidenceBody`. `#evidenceBody` is the scroll container
  (`overscroll-behavior: contain`), so the sheet scrolls independently of the page behind it.
- **Bug fixes found during mobile testing:** (a) `.evidence` had a lower `z-index` (25) than the scrim (28), so the
  bottom sheet was covered by the scrim and could not be tapped or scrolled at all — it is now `z-index: 32` in the
  overlay tier; (b) `renderChainView` never removed `has-selection` from its container, so a selection made in one
  chain dimmed every node of the next chain to 42% — the class is now cleared on every render; (c) under
  `prefers-reduced-motion` the global rule zeroed transition durations but not delays, leaving the closed sheet
  `visibility: visible` for 220ms — `transition-delay: 0s` is now part of the reduced-motion rule.
- Chain display: single column below 760px, tighter view / stage padding (full width to the nodes: 239px of 320px at
  the smallest phone), node labels 13px (12px at level 3), 44px node and toggle targets, 16px form fields to stop
  iOS zoom-on-focus, "Expand"/"Collapse" short labels and a count note that only appears while a filter is active.
- **Why:** the owner approved the desktop design and asked for the mobile experience to be improved without changing
  it. **Consequence:** desktop captures at 1920×1080 and 1366×900 remain pixel-identical to commit `a2c688d`; new
  mobile tweaks belong in the same media queries, and any new overlay must be stacked above the scrim.

## D-012 — Research repositories are a registry plus read-only collected records (2026-12-26)

**Decision:** the seven research repositories (Algorithm Updates, Google Documentation, Algorithm Leaks, Google Patents,
Google Court Cases, Research Papers, Research Tasks) are surfaced as first-class destinations from a single registry
file, and their records are presented read-only.

- `data/research/sources.json` is the registry: `repositories[]` (id, name, `dest`, `recordPrefix`, `kinds`,
  `recordsFile`, `storage`, `submission`, tagline, description) and `sources[]` (publisher, `collectionMethod`,
  `collectionFrequency`, `robotsPolicy`, `access`, `connectionStatus`, `lastAttemptedCheck`, `lastSuccessfulCheck`,
  `discoveredRecords`, `errors`, `limitations`).
- Each repository's records live in its own file (`data/research/<repository-id>.json`) holding `counts`,
  `kindLimitations`, `sourceIds`, `updated`, `collectedAt` and `records[]`. A record is a pointer: `id`, `repository`,
  `kind`, `sourceId`, `title`, `summary`, `url`, `publishedAt`, `provenance`, `reviewStatus`, `nodeIds` and a
  `details` object whose readable fields the view surfaces as chips (`DETAIL_CHIPS` per kind, `DETAIL_SUFFIX` for
  units).
- **Connection status is measured, not asserted.** `scripts/collect-sources.mjs` writes `connectionStatus` from a real
  fetch attempt; listing a URL never marks a source connected. Blocked sources (robots-disallowed or client-rendered
  pages) stay registered and visible with their limitation recorded.
- **Routes come from the data.** `app.js` resolves a repository destination via `repositoryForDest(dest)` reading
  `state.registry.repositories`, and `updateCounts()` writes the record totals into `[data-count]`. Adding a
  repository is a data edit, not a code edit; the seven `index.html` nav links are the only presentation coupling.
- **Read-only by design.** A collected record has `reviewStatus: "unreviewed"`, empty `nodeIds` and no path to change a
  chain node's `status` or add an evidence record. Adjudication (Milestone 2) remains the only route from a record to
  a confirmed claim, and it is still paused.
- **Why:** the owner wants the collected repositories visible as real destinations with their source health, without
  weakening the evidence rule that green requires a primary source checked by the researcher. **Consequence:** loading
  the registry or a records file must never break the dashboard (`loadRepositories()` warns and continues), and
  `scripts/validate-data.mjs` now enforces registry, records and count consistency.
## D-013 — Collection runs are logged in one status file, never treated as evidence (2026-12-26)

Milestone 5.1 makes the collector run on a schedule (`.github/workflows/collect-sources.yml`, daily 05:17 UTC plus
`workflow_dispatch`) and records what each run did.

- `data/research/collection-status.json` (`schema: "smc.collection-status.v1"`) holds `runs[]`, newest first and capped
  at 30, each with `runId` (`run-YYYYMMDDTHHMMSSZ`), `trigger` (`schedule` | `workflow_dispatch` | `local`), `partial`
  / `only`, `startedAt`, `finishedAt`, `attempted`, `succeeded`, `failed`, `skippedNotDue`, `checkOnly`, `added`,
  `revised`, per-repository `repositories[]` (`repository`, `added`, `revised`, `total`) and `failures[]`
  (`sourceId`, `outcome`, `message`), plus `workflowRunUrl`. Top level carries `lastSuccessAt`, `totals` and
  `updated` / `collectedAt`.
- Per-source health stays in the registry (`lastRunOutcome`, `lastRunRecords`, `consecutiveFailures`,
  `lastAttemptedCheck`, `lastSuccessfulCheck`) and is written only after a real fetch.
- **Due-gating.** A source is fetched when `FREQUENCY_HOURS[collectionFrequency]` has elapsed since
  `lastSuccessfulCheck`. `--force` (workflow input `force`) and `--only=` bypass it; a skipped source is counted in
  `skippedNotDue` and never marked failed. This keeps the daily cron polite to sources registered weekly or monthly.
- **A run is a log, not a judgement.** Nothing in the status file changes a record's `reviewStatus`, a node's `status`
  or the evidence register; the dashboard shows the run history beside the sources and says so in the panel note.
- **Deploy after a bot commit.** Commits pushed with `GITHUB_TOKEN` do not trigger a GitHub Pages build, so the
  workflow's `deploy` job requests one (`POST /repos/{repo}/pages/builds`) and then polls the committed
  `collection-status.json` on the live URL until its newest `runId` matches the run, so a "collected" claim is never
  made without checking the live site.
- **Why:** the owner wants research collected on a schedule with a visible record of what happened, while the evidence
  rule (green only for a primary source checked by the researcher) stays untouched. **Consequence:** the validator
  enforces the status schema, run-id uniqueness and ordering, count consistency and that `totals.sources` matches the
  registry; the dashboard loads the file optionally, so a missing status file cannot break a repository view.

## D-014 — Industry news is a read-only feed repository; patent discovery follows cited-by rows (2026-12-26)

Milestone 5.2 widens what the collector reads without widening what it may claim.

- **`industry-news` is a repository like any other.** `repository.id: "industry-news"`, `dest: "research-news"`,
  `recordPrefix: "ind"`, `kinds: ["industry-post"]`, `recordsFile: "data/research/industry-news.json"`,
  `submission: "collector"`. Seven publisher RSS feeds are registered against it (Search Engine Journal, Search Engine
  Roundtable, Ahrefs, Semrush, WordStream, Moz, Bing Webmaster blog); each source carries its own `idPrefix`
  (`ind-sej`, `ind-srt`, …) so two feeds can never mint the same record id. The collector parses RSS 2.0 and RSS
  1.0/RDF with one `industryFeed` parser and one `industry-post` entry in `KIND_LIMITS`.
- **A feed record is the publisher's own metadata.** Headline, summary, author, categories and date, plus the URL the
  feed printed. Nothing is rewritten: the publisher's "… appeared first on …" footer stays in the summary, and a
  redirect URL (Moz serves its `<link>` values through `feedpress.me`) is stored as printed and said so in that
  source's `limitations`. A stale feed is registered with its staleness recorded rather than dropped.
- **Forward-citation discovery is bounded and attributed.** `src-google-patents-document-pages` carries
  `watch: ["…"]`, `discovery: { relation: "forwardReferences", assigneeFilter: "Google", maxWatch: 45 }`. The collector
  reads the "Cited By" rows printed on the watched document pages (`patentForwardReferences`), keeps only rows whose
  printed assignee matches `assigneeFilter`, fetches each number once and appends it to the watch list
  (`patentDocuments`), up to `maxWatch`. A discovered record keeps `details.discoveredFrom` (the citing publication
  number, `relation`, the assignee the row printed) and the repository view shows it as a "Cited by …" chip, so
  provenance is visible and not implied.
  **One generation per run:** only the citation rows of the documents watched at the start of the run are followed.
  **The cap is real:** with `maxWatch: 45` reached, discovery adds nothing until the cap is raised or the list is
  edited; the validator refuses a `maxWatch` below the current watch length.
- **Measured failure is now written back.** `connectionStatus` gains `error` (a source that used to answer stopped
  answering) and `disconnected` (a source that never produced records), both with `consecutiveFailures >= 1`, a
  recorded reason in `errors` and no claim of a current successful check. The repository view renders both as labelled
  badges; nothing turns a failure into a silent omission.
- **`totals.sources` drift is a warning, not an error.** `totals.sources` is the registry size *at the newest run*, so
  registering a source legitimately makes it smaller than the registry until the next collect. A total **larger** than
  the registry stays an error (the log would describe sources that no longer exist).
- **Why:** the owner asked for broader source coverage — industry reporting, the remaining DOJ pages and patent
  discovery — while keeping connection status measured and records read-only. **Consequence:** the records files grew
  from 446 to 663 records across 9 repositories, `industry-post` is a commentary kind that can never confirm a node,
  and no node `status`, evidence record or `research-register.json` entry changed.

## D-015 — SMC Research Papers: templated, versioned papers the owner commits by hand (2026-12-27)

Milestone 5.3 adds the first repository whose records this project writes itself, and a workbench to draft them.

- **The tenth repository.** `smc-research-papers` — `dest: "research-smc-papers"`, `recordPrefix: "spap"`,
  `kinds: ["paper"]`, `recordsFile: "data/research/smc-research-papers.json"`,
  `templatesFile: "data/research/smc-paper-templates.json"`, `storage: "repository"`, `submission: "owner"`, with one
  source `src-owner-smc-papers` (`connectionStatus: "manual"`, `collectionMethod: "owner-submitted"`). Sidebar count
  goes to 17 destinations. `industry-research` stays browser-local; nothing else about the registry changes.
- **A template is the question list.** `data/research/smc-paper-templates.json` (`schema: "smc.paper-templates.v1"`)
  holds `principles[]` and `templates[]` (`id: "tpl-…"`, `name`, `purpose`, `sections[]`). A section has a
  `snake_case` `id` (`SECTION_ID`, not the plain slug used for record ids), a `label`, a `prompt`, an optional
  `required` flag and an optional `minWords`. At least two sections per template, at least one of them required with a
  `minWords` count, and a required section may not omit `minWords` — otherwise "required" could be satisfied with one
  word. Three templates ship: `tpl-evidence-review`, `tpl-node-status-audit`, `tpl-chain-brief`.
- **A paper record is a report, not an evidence record.** `kind: "paper"`, `id: "spap-<slug>"`, `provenance:
  "owner-authored"`, `reviewStatus` never `"promoted"` (the validator says why), `nodeIds` naming real chain nodes,
  `details.templateId` naming a template in the templates file, and `details.revisions[]` numbered 1…n, each with
  `importedAt` and `sections[]` answers. Every required section of every version must be answered with at least its
  `minWords`, and every revision is re-checked, so an older reading keeps the rules it was written to. Because the
  paper is written inside this repository, `url` may be `null` here — the only records in the dataset allowed that.
- **The discriminator is the repository, not the kind.** arXiv records in `research-papers` are also `kind: "paper"`,
  and they have no template and no revisions. Every paper rule in `scripts/validate-data.mjs` is therefore scoped to
  `repo.templatesFile && record.kind === 'paper'`, and the registry refuses `templatesFile` on a repository that does
  not hold `paper` records. The records file must carry the same `templatesFile` as the registry so the two cannot
  drift.
- **The workbench never writes the repository.** `app.js` routes a repository that ships `templatesFile` to
  `renderPapersView()` instead of the plain records list. The view (`assets/js/research-papers.js`) keeps a draft in
  `localStorage` (`smc.papers.draft.v1`), exports a research packet (`smc.research-packet.v1`) to write against, and
  turns the finished draft into record JSON the owner pastes into `data/research/smc-research-papers.json` by hand.
  Import validates the JSON and shows what is waiting to be committed; a new id is accepted, an existing id only when
  its incoming revisions continue from the recorded latest + 1, and anything else is refused. Imported-but-uncommitted
  papers live in memory only and are gone on reload, like a draft — so the browser state can never look committed.
  `assets/js/paper-templates.js` holds the pure rules the view and the validator share; `assets/js/research-triage.js`
  holds the derived helpers (`chainIndex`, `nodeProposalsFor`, `recordDigest`, `buildResearchPacket`).
- **Triage is a lead, not a finding.** The "Evidence triage" panel shows the newest run's record digest and, for the
  chosen claim, at most five collected records whose wording overlaps the node's own name and claim (IDF-weighted, at
  least two distinct terms or a hit on the node's name). Nothing is stored, no `suggestedNode` is written back into a
  record, and `reviewStatus` / `nodeIds` stay as they were.
- **Why:** the owner asked for SMC's own research papers to be drafted, versioned and kept in the repository without a
  backend. **Consequence:** a paper can never confirm a claim; the collector never writes the file; and Milestone 2
  (evidence adjudication) stays paused, because no part of this milestone changes a node `status`, adds an evidence
  record or touches `research-register.json`.

## D-016 — A throttled source keeps the records it collected (2026-12-27)

Google Patents answered 52 of 94 watched document pages on one run and then none at all, which exposed a gap between two
rules already in place: `connectionStatus` may be `"error"` when a source that used to answer stops (M5.2), and an
auto-collected record may only come from a `connected` source. Together they made every measured failure invalidate the
whole repository the source had already built.

- **The rule.** `scripts/validate-data.mjs` accepts an auto-collected record from a `connected` source **or** from an
  `error` source that carries a `lastSuccessfulCheck` — the records were gathered while the source still answered.
  `disconnected` (never produced a record), `blocked`, `manual` and `not-configured` still cannot own one, and an
  `error` source without a past successful check is still refused.
- **What is not relaxed.** `connectionStatus` itself, `consecutiveFailures >= 1`, the recorded reason in `errors` and
  the "no current successful check" rule are unchanged, so a throttled source is still reported as failing; nothing is
  deleted from `google-patents.json` to make the file pass.
- **Politeness is a knob, not a code edit.** `POLITE_DELAY_MS` in `scripts/collect-sources.mjs` defaults to 2500 ms
  (raised from 900 ms) and can be overridden for one run with `SMC_POLITE_DELAY_MS`. Measured on 2026-12-27: 900 ms
  answered 52 of 94 pages, 2500 ms answered 0 of 94, so the pages throttle the client rather than the request rate and a
  pause of hours is needed between batches. The source's `limitations` records that measurement.
- **Why:** a measured failure must be written back without destroying the evidence the source already produced.
  **Consequence:** `google-patents.json` keeps 94 records while its source reads `error`; the next patents batch waits
  for the throttle to clear.

## D-017 — Research tasks are a queue, and a task is never evidence (2026-12-27)

Milestone 5.4 makes `research-tasks` actionable: a task now carries a state, an optional paper link, an optional
review date, the claim nodes it concerns and the sources that block it, drafted in the browser and committed by hand.

- **The four states.** `details.state` is `open`, `in-progress`, `answered` or `blocked`, and it is the only progress
  a task carries. `answered` means the question was answered elsewhere — a committed paper, a committed record — not
  that the task is proof of anything. A task with no state, or with a state outside that list, is an error.
- **A task is never evidence.** `scripts/validate-data.mjs` refuses a `task` record whose `reviewStatus` is
  `promoted`, and refuses one whose `provenance` is `auto-collected`: tasks are written by the owner, never fetched.
  Nothing in the task view writes a node `status`, adds an `evidence.json` record or touches
  `data/research/research-register.json`.
- **Links are resolved, not assumed.** `details.paperId` must name a record that exists in some records file; because
  the paper may live in another file, the validator checks it after every records file has been read, so repository
  order cannot change the answer. `details.blockedBy` entries must be registered `src-…` ids. `details.dueReview` is
  a `YYYY-MM-DD` date; a task with no date is unscheduled, not late.
- **The trail is derived.** The task view renders task → paper → claim → evidence from the loaded data, printing
  `primary checked` only where an evidence record already carries `primaryChecked`. A hop that cannot be resolved
  says so ("Not committed yet").
- **Routing is declared, not hardcoded.** `app.js` opens the task queue for any repository whose registry entry
  declares the `task` kind — the same data-driven discriminator that `repo.templatesFile` provides for papers — so no
  repository id appears in presentation code.
- **Why:** the paper workbench needed a queue behind it, and a queue is only honest if completing a task cannot by
  itself promote anything. **Consequence:** `research-tasks` renders the queue and the task workbench instead of the
  plain records list; its five owner-authored tasks stay as they were, all `open`, and any new task arrives as a
  record the owner commits. Evidence adjudication (Milestone 2) is untouched and still paused.

## D-018 — The local Knowledge Base lives outside this repository and never writes to the vault (2026-12-27)

**Decision:** the Knowledge Base over `D:\google-algo-wiki` is a separate local workspace
(`D:\SMC Knowledge Base`) with **no git remote**, its own scripts, and its derived material — SQLite index
(`kb/`), coverage matrix, evidence gaps, task candidates and research packets (`out/`, `packets/`) — gitignored.
The vault is opened read-only; nothing from it is copied into this repository or uploaded anywhere. This
repository is read-only to the Knowledge Base except for one guarded path: `data/research/research-tasks.json`,
written only by `tasks.mjs import --apply`, always validated by `assets/js/task-rules.js` and
`scripts/validate-data.mjs`, and rolled back if validation fails.

**Why:** the vault holds leaked internal documentation and third-party articles, and this repository is
world-readable; a public packet would publish them. Keeping the index and packets local means the expensive work
(index over six versions, 37-node coverage matrix, per-category packets) can happen at full fidelity without any
publication risk, and the existing SMC gates stay the only route from a lead to a claim.

**Rules that follow:**

- A leaked identifier is a **lead**, not evidence. `exact` means the token is a leaked attribute or module name;
  `semantic` means it matched only a description, summary or prose passage. Neither proves weighting, deployment
  or current behaviour, and neither promotes a node.
- `[HEXDOC]` is the vault's own name-match claim, never an SMC `primaryChecked` evidence record.
- A packet carries `status: "lead-document"`, its exact queries and the standing prohibitions, and never changes a
  node status, adds an evidence record or edits `data/research/research-register.json`.
- Evidence gaps name retrieval targets and respect the patent collection cooldown; the gap tool has no network
  code at all.
- `docs/AUDIT-GOOGLE-ALGO-WIKI.md` carries no verbatim leaked extract; the Knowledge Base validator fails if the
  paraphrased phrasing returns or if any KB output appears in this repository.
- **Consequence:** the KB is machine-local. A fresh clone of this repository has the public chain and the gates
  but not the index or the packets; rebuilding them needs the owner's vault at `D:\google-algo-wiki` and
  `npm run rebuild` inside `D:\SMC Knowledge Base`. Evidence adjudication (Milestone 2) is still paused.


## D-019 — The collection run log records a snapshot, not the current total (2026-12-27)

**Context:** `data/research/collection-status.json` carried `totals.records`, the number of records the
repositories held when the newest run finished. Every record committed by hand afterwards — an owner-authored
paper, a task import — moved the repository total without touching the log, so the validator's
`totals.records` check warned after every one of those commits ("totals.records is 713, the repository files
hold 719 records"). The warning was noise: neither number was wrong, they answered different questions.

**Decision:** the log states which question it answers.

- `totals.scope` is `"newest-run"`, `totals.runId` names the run the counts describe, and `totals.note` says in
  the file itself that the block is a historical snapshot. `totals.records` is renamed
  `totals.recordsAtRun`.
- The validator still reads the pre-D-019 `records` key and warns that it was renamed, so an older log
  validates and is migrated rather than rejected.
- A snapshot **below** the current total is normal and is not warned about; the run summary prints both numbers
  side by side (`719 collector record(s) now … (713 at the newest collection run, run-…)`). A snapshot **above**
  the current total is warned about, because that means records were removed after the run and the log can no
  longer describe what went.
- `totals.sources` keeps its meaning (the registry size at the newest run) with the warning reworded to name
  both numbers.
- The dashboard shows the two totals separately: the repository view's "Collection runs" chip reads "… records at
  this run (snapshot, not the current total)", and the research health view prints "Records now N across M
  records files" beside "At the newest run <runId>: K records (snapshot)" plus a sentence explaining a
  difference.

**Why:** the log is written only by the collector; a hand commit must not be able to make it look wrong, and a
removal must not be able to hide inside normal drift.


## D-020 — Research progress is derived from artefacts, never typed (2026-12-27)

**Context:** the owner asked for a Google SEO research progress view showing each of the sixteen categories at
one of five stages: packet ready, frontier analysis, critical review, adjudication, integrated. The artefacts
that would justify a stage live in the private Knowledge Base (packets, Astra's answers, adjudication
proposals), which must not be published.

**Decision:** the public repository carries a derived **ledger**, `data/research/gseo-research-progress.json`
(`smc.research-progress.v1`), and the dashboard renders it as `#/research-progress`.

- The ledger holds, per Google SEO category: the stage, five artefact flags with dates (and counts), the live
  node/confirmed counts, the committed task ids and the committed paper ids recorded against that category.
- `scripts/progress.mjs` in `D:\SMC Knowledge Base` derives it from the artefacts on disk
  (`packets/google-seo/<category>.packet.*`,
  `research/google-seo/<category>/{analysis.md,review.md,adjudication.json,integrated.json}`) and from the public
  repository's own chains, tasks and papers. `--apply` writes it with a backup and rolls back if
  `scripts/validate-data.mjs` fails.
- The stage is the **last stage whose artefact exists**, and only while the artefacts form a contiguous run from
  the packet upwards. An artefact without the ones before it is a reported problem and the derivation refuses to
  write; the validator refuses the same thing in the file.
- `scripts/validate-data.mjs` enforces the ledger strictly: allow-listed keys at every level, bounded strings
  (≤ 400 characters, no filesystem paths — so no vault path or packet text can ride along), stage == derived
  stage, node counts equal to the chain, task ids committed, paper ids committed, `integrated` backed by a
  committed paper or a recorded applied change.
- The view cross-checks live chain counts and marks a card when the ledger is behind the chain. It never changes
  a node status, adds an evidence record or edits `research-register.json`; a packet stays a lead document.
- `scripts/validate-kb.mjs` re-derives the ledger and fails if the committed file differs, so a hand-edited stage
  cannot pass.

**Why:** progress that is typed by hand rots and lies. A ledger derived from artefacts, validated against the
chain and re-derived by the private validator keeps the stage honest while publishing none of the material that
justifies it.


## D-021 — One import mechanism for papers, adjudication proposals and evidence proposals (2026-12-27)

**Context:** Astra will return three kinds of artefact: completed SMC papers, adjudication proposals and
evidence proposals. Each needs validation against the rules that already exist, and each has a different
relationship with this repository.

**Decision:** `scripts/imports.mjs` in `D:\SMC Knowledge Base` is the single import path, with three commands
and three levels of authority.

- **`paper`** — a paper record, or `{ paperId, answers }` for the next version of one. It is checked with this
  repository's own rules (`assets/js/paper-templates.js`, `validatePaperRecord` plus the template minimums);
  `--apply` merges it into `data/research/smc-research-papers.json` (new id appended, continuation appended as
  `latest + 1` with earlier revisions untouched), runs `scripts/validate-data.mjs` and rolls back on failure.
  This is a second guarded write path from the KB into this repository, under the same rules as D-018.
- **`adjudication`** — a proposal (`smc.adjudication-proposal.v1`) stating, per node, the verdict, the wording
  the evidence supports, the citations and the rationale. It is validated (node exists, verdict/status agree,
  every citation is a recorded evidence record or a valid evidence proposal, a confirmation needs a
  primary-checked record) and kept in the KB as `research/google-seo/<category>/adjudication.json`. It is
  **never applied**: changing a node status or adding an evidence record is Milestone 2, which is paused, and
  needs the owner's explicit instruction.
- **`evidence`** — a proposed evidence record (`smc.evidence-proposal.v1`) carrying the primary-checked passage
  it was checked against. It is validated (id, type, https URL, date, scope, a quote when `primaryChecked`) and
  staged in `proposals/evidence/<id>.json` with the exact nine-field record JSON printed for the owner to
  commit. `data/evidence.json` is never written by the tool.

**Why:** the rules for a paper, an evidence record and a status change already exist in this repository; the
import tool calls them instead of re-implementing them, and it stops short of anything the owner has paused.

## D-022 — Vault PDFs are read with MuPDF, in place and unmodified (2026-12-27)

**Context:** the audit (and every packet) recorded the nine vault PDFs as unreadable because "subset-embedded
fonts carry glyph ids". That was wrong: the earlier probe used a naive zlib + `Tj` text scraper. MuPDF reads all
nine text layers cleanly (letters/chars 0.76–0.83, 1.3k–13.8k words, 5–36 pages each). They are text-layer
PDFs, not scans, so no OCR is involved.

**Decision:** `scripts/extract-pdf-text.mjs` in `D:\SMC Knowledge Base` extracts the text with PyMuPDF (a Python
interpreter kept inside the KB workspace at `tmp/pdftools`, gitignored; `SMC_PDF_PYTHON` overrides it) into
`kb/pdf-text/*.txt` plus `kb/pdf-text/index.json`, which records each PDF's sha256, page/word counts and the
tool version. `scripts/lib/vaultpages.mjs` indexes that text as `raw-source` chunks only when the recorded
sha256 still matches the PDF in the vault; a changed PDF falls back to `metadata-only` with a note to re-run
`npm run pdfs`. A PDF that yields no usable text layer is refused rather than indexed as noise, and the tool is
the place to add OCR (tesseract) if such a file ever appears.

**Why:** the originals stay untouched and verifiable, the "unreadable PDFs" limitation disappears from the
index, and the nine PDFs become searchable (966 → 1,245 chunks). `scripts/validate-kb.mjs` checks that all nine
are indexed with chunks and that the extraction hashes match the manifest.


## D-023 — Private research intake runs through a loopback bridge into the local Knowledge Base (2026-12-27)

**Context:** the owner asked for a "+ Add Research" intake that accepts links, X posts and threads, Substack
articles, PDF/DOCX/TXT/Markdown uploads, screenshots, pasted text, notes and proposed SEO experiments, gives each
one a permanent id, a date, a source type and a processing status, and keeps the private material off the public
GitHub Pages site — while staying reachable by the Knowledge Base and future research sessions. The browser-local
Research Inbox cannot do that on its own: Astra cannot see `localStorage`.

**Decision:** the dashboard keeps the record in the browser (`localStorage smc.intake.v1` for the submission,
IndexedDB `smc-intake/files` for the uploaded bytes) and offers it to `scripts/intake-server.mjs` in
`D:\SMC Knowledge Base` — a loopback HTTP server on `127.0.0.1:8788` that writes bundle files into the gitignored
`intake/incoming/`. `npm run intake -- ingest --apply` then validates each submission with
`assets/js/intake-rules.js`, stores the file bytes, extracts text (PDF via MuPDF, DOCX via `node:zlib`,
TXT/Markdown/pasted text as it stands, an image stored without OCR), dedupes against the ledger and against
`smc_records.url`, indexes it and reports a status back through `intake/status.json`. Without the bridge the queue
exports the same bundle as a download the owner drops into `intake/incoming/`.

Rules that follow: a submission never changes a node status, adds an evidence record or writes
`research-register.json`; the six statuses are `submitted`, `processing`, `awaiting-analysis`, `analysed`,
`integrated`, `blocked`; an outcome classification (supports / challenges a claim, proposes a mechanism or node,
proposes an experiment, no further action) is a lead, never a promotion; a submitted URL is a pointer and is not
fetched, so pasted text or a screenshot is the stated alternative for an inaccessible page; nothing is published —
`intake/` and `kb/intake-text/` are gitignored and `validate-kb.mjs` proves the ledger, files, texts and index
agree (62 checks with the intake tables present).

**Why not Google Drive:** the simplest authenticated route to a private Drive folder needs an OAuth client, and a
static public site cannot hold a client secret; an API key or service account would need a token server this
project does not have (and would add an external account). It stays an owner-authorised option with no code until
the owner decides to authorise it; the loopback bridge already meets the requirement that nothing has to be found
by hand.

## D-024 — The SEO Experiment Register is owner-committed data; the dashboard never creates or launches a test (2026-12-27)

**Context:** the owner asked for a dedicated section for proposed and active SEO tests carrying name, test site,
hypothesis, methodology, control and treatment, baseline, dates, results, conclusions and status — with the
explicit rule that experiments are never created or launched automatically.

**Decision:** `data/research/seo-experiments.json` (`smc.seo-experiments.v1`, `exp-<slug>` ids) is a committed
file the owner writes; `#/seo-experiments` renders it read-only, filters by status, links each node reference to
its chain and lists experiment *proposals* from the private intake beside it as proposals only. An experiment
proposed with "+ Add Research" stays in the intake until the owner commits a record. `scripts/validate-data.mjs`
enforces the shape (required fields, dates, a completed experiment needs conclusions, node ids must resolve) and
refuses `promoted`, `evidenceId` and `evidenceIds`: an experiment result is an observation on one site, never
evidence for a node.

## D-025 — The platform is the Search Marketing Engine; the old acronym stays out of the UI but the identifiers stay put (2026-12-27)

**Context:** the owner rebranded the platform to the **Search Marketing Engine**. The repository name
(`search-marketing-chain`), the GitHub Pages URL, every storage key (`smc.intake.v1`, `smc-intake/files`,
`smc.papers.draft.v1`, `smc.tasks.draft.v1`, …), every record-id prefix (`gseo`, `spap`, `sub`, `exp`, `ev`,
`RES-`, `run-`) and every route already existed and are referenced by committed data, the Knowledge Base and the
owner's browser. Renaming any of them would break a stored queue, a committed record or a validator rule.

**Decision:** the rebrand is a **presentation change**.

- The name shown to a reader is "Search Marketing Engine": `<title>`, meta description, the sidebar brand and
  sub-line, the document-title suffix in `app.js` and the user-facing strings in the intake and experiment views.
  The sidebar keeps `.btn-long` / `.btn-short` and every existing control unchanged.
- The *Search Marketing Chain* is now the name of the optimisation chain **inside** the Engine; the repository,
  the Pages URL and the `smc` prefix keep their names, and this is stated in `docs/STARTUP.md`.
- **Storage keys, record ids, prefixes, routes and URLs are untouched.** The old acronym never appears as a brand
  in the interface, and it is stripped from user-facing copy ("Supports an existing claim", "Node references",
  "Associated claim or hypothesis") while the schema keys (`supports-claim`, …) keep their spelling.
- The old acronym that remains in `data/research/sources.json` (the repository named "SMC Research Papers" and its
  description), the `index.html` nav label and `README.md` destination row for that repository, prose in
  `assets/js/research-papers.js` and copy in `scripts/collect-sources.mjs` / `scripts/validate-data.mjs` is **data
  and an owner decision, not part of this change**: the repository id, its `spap` record prefix and its 24
  collected records are one package, and M5.3 rules key on `repo.templatesFile` and that prefix.

**Why:** a rename that reaches into stored keys, committed ids or the Knowledge Base's import rules would silently
orphan the owner's queue and invalidate validated records, for no reader-visible gain. Rebranding the surface while
freezing the identifiers keeps every existing browser, record and validator working, and leaves the repository-name
decision where it belongs — with the owner.

## D-026 — The architecture overview is a derived view that admits what is not built (2026-12-27)

**Context:** the owner asked for an animated architecture overview as the landing screen: what the platform is
made of, in the order a signal travels through it. A map like this can easily flatter a project — a diagram that
draws every box the same way implies every box runs.

**Decision:** `assets/js/architecture.js` renders `#/architecture`, the **default route**, as nine layers
(`inputs`, `intake`, `knowledge-base`, `evidence`, `chain`, `modules`, `portfolio`, `experiments`, `feedback`)
holding 45 modules, and it derives every fact it prints.

- **Maturity is derived from what backs a module**, never typed as a wish: `live` (a committed records file or a
  shipped view), `local` (browser-local or a local-only tool such as the Knowledge Base), `paused` (an explicitly
  paused step — evidence adjudication, Milestone 2), `planned` (design only).
- **Honesty is structural, not copy.** A planned or paused module is given `chips: []` at build time, so no count
  can appear on it; a layer whose modules are all non-operational (`data-operational="0"`) draws no `.arch-flow`,
  so no moving light runs through an unimplemented part. The feedback layer is that idle layer today.
- Counts, connection states and the digest line are read from the loaded data (chains, evidence, registry, run
  log, progress ledger) at render time; nothing on the map is hardcoded and the view writes no data.
- Connectors are drawn by `drawLinks` / `scheduleLinks` from the rendered layout (a rail per layer in the gutter
  plus travelling-light paths), rebuilt on expand/collapse and re-measured on resize; colours come from the
  existing per-status material and connector tokens. `prefers-reduced-motion` stops the travelling light and
  leaves the static path.
- A module row that names a chain node deep-links to that node, and `destroyArchitectureView()` runs on every
  route change so the map's observers and timers cannot leak into the next view.
- **The monitoring rules were not loosened to make the map work.** `sourceHealth`, `healthDigest` and
  `reReviewSchedule` in `assets/js/research-health.js` take a `Date`; the first build passed `Date.now()` (a
  number), which threw `now.getTime is not a function` and left the screen empty. The call sites were fixed to
  pass `new Date()` rather than widening the shared contract that the collector also imports.

**Why:** an architecture diagram is a claim about the platform. Deriving maturity, suppressing counts on anything
not built and refusing to draw flow through an idle layer makes the honest reading the only one the code can
produce — and keeps the map a view of data, never a second source of truth.

## D-027 — Optimisation modules are declared data against one interface, never runners (2026-12-28)

**Context:** the owner asked for the optimisation-module framework: every optimisation module defined once against
one standard interface (the research it rests on, the data it needs, how it audits, what it recommends, how a change
is implemented and verified, how the outcome is measured) plus a dashboard destination that reads the registry and
shows what stands between each module and running.

**Decision:** the registry is data and the rules live once.

- **`data/optimisation-modules.json`** (`smc.optimisation-modules.v1`, `updated` 2026-12-28) holds `interface[]` —
  the 15-field contract, each field with `key`, `label`, `kind`, `required` and `note` — `integrations[]` (9
  integration interfaces) and `modules[]` (12 modules, ids `mod-<slug>`, permanent). Module ids, stage ids and
  `categoryId`s are checked against the `master-optimisation` chain, and a module may carry no key the declared
  interface omits.
- **The rules live once in `assets/js/module-rules.js`** (`MODULE_SCHEMA`, `MODULE_ID`, `INTEGRATION_ID`,
  `MODULE_MATURITY`, `OPERATIONAL_MATURITY`, `INTEGRATION_STATES` / `_GROUPS`, `IMPLEMENTATION_MODES`,
  `PLAN_STATES`, `MODULE_IDENTITY_FIELDS`, `FORBIDDEN_FIELDS`, `priorityOrder`, `integrationIndex`,
  `dependencyProblems`, `planModules`, `evidenceReading`, the label/badge maps and `moduleIntegrationStates`).
  `scripts/validate-data.mjs`, `scripts/test-module-rules.mjs` and `assets/js/optimisation-modules.js` all import
  it, so the validator, the unit checks and the view cannot disagree about what a module is or what blocks it.
- **Implemented means measured, not promised.** An integration is `implemented` only when something in this
  repository already reads or writes through it and `implementedBy` names a file the validator confirms exists; a
  `placeholder` may not name one. Both directions are validator errors. All 9 integration interfaces are
  placeholders today, so **no module is executable** (`0 executable`), and the validator fails if the plan ever
  counts an executable module while every interface is a placeholder.
- **Maturity is not evidence confidence.** `maturity` (`live` | `local` | `paused` | `planned`) is what backs the
  module in this build. The evidence reading on a card (`evidenceReading`) is derived at render time from the
  research nodes the module names: `confirmed` only when every node it names is confirmed, `suspected` otherwise
  (including when it names none). A module carries no evidence id, and `promoted`, `status`, `evidenceId`,
  `evidenceIds` and `reviewStatus` are refused on the registry and on every module.
- **A module cannot claim to be built while it waits for data.** An operational maturity (`live`, `local`) on a
  module that needs a placeholder interface is a validator **error**, not a warning. `executable` needs a `ready`
  state *and* an operational maturity, so a planned definition with every interface in place is ready to build on,
  never described as running.
- **The plan is a reading, not a runner.** The state order is decided in this sequence: `broken` (unknown
  dependency, self dependency, cycle, unregistered interface), `waiting-on-dependency`, `awaiting-data`, `ready`.
  `planModules` orders modules by dependency first and declared `priority` second; a module in a cycle (or behind
  one) is reported in the plan with its reason rather than dropped.
- **`#/optimisation-modules`** (`assets/js/optimisation-modules.js`) renders four sections from the registry: the
  digest header ("12 modules in the plan | 12 planned | 1 awaiting data | 11 waiting on a dependency | 0 executable |
  9 integration interfaces · 0 implemented"), the orchestration plan with one card per module in plan order, the
  integration interfaces and the module interface. A card prints the human category name read from
  `master-optimisation` (`Category <Name>`) rather than the raw `moc-*` id, names each blocker as words ("Waits for
  … · waiting on a dependency", "Needs Google Search Console · placeholder"), and never states a planned module as
  running. Nothing on the view writes: no chain edit, no evidence record, no register write, no node `status`.

**Why:** one declared interface makes a new module a data edit and nothing else, while a measurable definition of
"implemented" keeps the registry honest — it cannot become a second evidence ledger, and it cannot describe a module
as built while the interfaces it needs are placeholders. Milestone 2 (evidence adjudication) stays paused: no claim,
node status, evidence record or register entry was touched.

## D-028 — The website registry is a portfolio of scopes: synthetic in the repository, private in the browser (2026-12-28)

**Context:** the owner asked for the operational layer under the optimisation modules: a permanent website registry
across multiple portfolios (e-commerce and backlink/content sites), a private persistence contract, the connectivity
contracts for WordPress, WooCommerce, Shopify, Magento, a generic crawl, Search Console, GA4, Google Ads, Supabase and
n8n, a Websites dashboard, and the bridge from a registered website to the 12 optimisation modules — with the explicit
rule that no private website inventory, credential, customer information or sensitive performance data may be exposed
through public GitHub Pages. **No Supabase or n8n infrastructure existed to reuse**: the only place either name
appeared was as the M8 placeholder interfaces `int-supabase` and `int-n8n`, and the local Knowledge Base has neither.

**Decision:** the registry is a scope record, not a result, and the private material never enters the repository.

- **`data/website-registry.json`** (`smc.website-registry.v1`) holds a `persistence` contract (tier, backend,
  `privateBackend` availability, committed file, browser key and five rules), the **16-field** `interface[]`, the
  portfolios and the websites. Committed records must be **synthetic**: every committed domain must be an RFC 2606
  reserved name (`.example`, `.test`, `.invalid`, `.localhost`, `example.com|net|org`) and `record` must be `synthetic`,
  so a real inventory cannot be published here by accident. The owner's real websites live in
  `localStorage smc.websites.v1`, added through the Add Website form, and are never committed or served.
- **A credential is never stored anywhere.** A connection records `credentialState` (`none` | `owner-held`), never a
  value, and `scripts/validate-data.mjs` walks both M9 files and refuses any credential-looking key
  (`password`, `secret`, `token`, `apiKey`, `private_key`, `credentialValue`, `access_key`, `bearer`, `session_id`).
  The same refusal applies to the Add Website input and to the connection controls in the browser store.
- **Only a recorded read test can mark a connection `connected`.** `connected` needs `validatedAt`, `testRef` (what
  was read) and `lastSuccessAt`; a synthetic record may never carry it; the browser store refuses the state outright
  (`applyConnectionChange`), so the dashboard cannot claim a source works. Allowed owner states are `not-configured`,
  `missing-credentials`, `blocked`, `error` and `disconnected`; a failed state needs the message that explains it.
- **`data/website-connectors.json`** (`smc.website-connectors.v1`) holds the 16-field `connectorInterface[]` and **10
  connectors** (`conn-*`, permanent) mapped to the M8 integration interfaces: WordPress, WooCommerce, Shopify and
  Magento → `int-cms`; a generic crawl → the **new** `int-crawl`; Search Console → `int-gsc`; GA4 → `int-ga4`; Google
  Ads → `int-google-ads`; Supabase → `int-supabase`; n8n → `int-n8n`. Each declares the auth method, its requirements,
  the permissions it asks for (read-only; customer and order endpoints excluded), what it may read, what it must not
  read, the validation check, the error handling and `testStatus`. Every connector is **`untested`**: a `read-verified`
  connector must carry `testedAt` and `testRef`, and no other connector may carry them, so the label cannot be typed in
  as a claim.
- **`data/optimisation-modules.json` extended, not rewritten.** `int-portfolio` — "the list of sites a module is scoped
  to" — becomes **implemented** (`implementedBy: "assets/js/websites.js"`): the first real integration interface, which
  M8's follow-up list asked for. `int-crawl` is added as a placeholder and to the 10 modules that read the site, so the
  registry now reads `10 integration interfaces · 1 implemented`, the plan still `12 planned | 1 awaiting data | 11
  waiting on a dependency | 0 executable`. Nothing becomes executable.
- **The rules live once in `assets/js/website-rules.js`**: id patterns, `normaliseDomain`, `isSyntheticDomain`,
  `nextWebsiteId`, `findDuplicateWebsite`, `validateWebsiteInput`, `applyConnectionChange`, `connectorsForWebsite`,
  `dataAvailability`, `connectionCounts`, `moduleEngines`, `moduleEligibility`, `outstandingRequirements`,
  `auditReadiness`, `registrySummary` and the label/badge maps. `scripts/validate-data.mjs`,
  `scripts/test-website-rules.mjs` and `assets/js/websites.js` all import it; eligibility reuses `planModules` and
  `integrationIndex` from `module-rules.js` rather than restating the plan.
- **Eligibility is "the data is in place for this site", never "it runs".** A module is relevant to a website when the
  engines its research nodes name (derived from the chain prefixes) meet the website's engines; it is eligible when
  every interface it needs is covered for that site — implemented in the module registry or served by a connected
  connector — and every dependency is eligible too. Eligibility never sets `executable`: a planned module stays
  planned, and registering a website connects nothing.
- **`#/websites` and `#/websites/<website-id>`** (`assets/js/websites.js`) derive everything at render time: digest,
  persistence contract, portfolios, registry with `aria-pressed` portfolio filters, Add Website form, data availability
  matrix, module eligibility matrix, connector contracts, and a detail view with audit readiness and history, the
  outstanding data requirements, connections with their contract and the owner's controls (browser records only), and
  module eligibility module by module. The view writes nothing to a chain, an evidence record or the register; the
  architecture map's portfolio layer is rebuilt around it (four modules, 47 modules across nine layers).
- **Milestone 6 was verified, not expanded.** The private intake still lives only in the browser and the Knowledge
  Base ledger stays machine-local; no server-side intake store was added.

**Why:** the website is the thing every optimisation module is scoped to, so the registry has to exist before any
connector can be real — but a public repository is the wrong place for the owner's inventory. Making "synthetic only"
and "no credential value" structural (a reserved-domain rule and a refused-key scan) means privacy does not depend on
anyone remembering it, and making `connected` / `read-verified` reachable only through a recorded read test means the
dashboard cannot flatter itself. Milestone 2 (evidence adjudication) stays paused: no claim, node status, evidence
record or register entry was touched.


## D-029 — Milestone 10: a real local audit engine, a private store and a task engine (2026-12-28)

**Decision:** Milestone 10 is the first operational milestone, and its honesty rules are structural:

- **The crawler is real and local.** `scripts/crawl.mjs` (the `int-crawl` implementation) fetches the server HTML of
  one host with a declared user agent, obeys robots.txt (`parseRobotsTxt` / `robotsAllows`, longest-match, allow on
  a tie), honours a delay, a page limit, a depth limit and an optional path prefix, follows redirects manually to
  record the whole chain, and reads the sitemaps its robots.txt names (or `/sitemap.xml`). It parses HTML with
  pattern matching rather than a DOM, so a JavaScript-only link, canonical or `noindex` is invisible to it: every
  page record carries `renderStatus: "not-rendered"` and each finding says what it cannot tell you.
- **The rules live once in `assets/js/audit-rules.js`.** 30 checks across all 12 modules are declared with their
  module, the research nodes they rest on, an operational severity, a limitation and a proposed action. **19 are
  implemented** from crawl data and **11 are blocked**, each with the capability it lacks (a renderer, field data,
  Search Console, a schema validator, an extraction test, a human review, the private backend). The validator, the
  unit checks, the runner and the view all import the same file. A blocked check never returns a pass or a fail, and
  a check whose evaluation throws returns `insufficient-data`, never a pass.
- **Operational severity is not evidence confidence and not a ranking weight.** Severity says what a defect does to
  access and structure. No check states a weight, a threshold, a predicted traffic figure or an index state:
  indexation is never inferred from a robots directive, and the check that would read index status is blocked on
  Search Console.
- **The store is private by construction.** `scripts/audit-store.mjs` is one SQLite database (`node:sqlite`) in the
  gitignored `audit/` directory: websites, crawl snapshots, runs, findings and tasks. It is the interface a private
  Supabase backend would implement later (D-028), so the crawl, the checks and the task engine do not change when a
  backend arrives. The dashboard reads it only through a loopback, read-only bridge (`scripts/audit-server.mjs`,
  127.0.0.1:8789): GET only, no write path, a token for any origin that is not localhost.
- **Only the demonstration is public.** `data/website-audit-demo.json` is produced by the real engine against the
  bundled fixture site (`scripts/fixtures/test-site`, served on 127.0.0.1 by `scripts/fixture-site.mjs`) and is
  labelled synthetic in its own text. The validator holds it to the engine's own rules: a synthetic website only, a
  loopback target only, check and module ids that exist, a priority the documented formula reproduces, and no
  credential-looking key anywhere (the word `passed` is allowed by name because the shared credential pattern
  matches `pass`).
- **Tasks are deterministic and persistent.** A task id is `task-<website-id>-<check-id>`, so a recurring finding
  updates its own task (`timesSeen`, `runIds`, history) rather than creating a second one; a check that passes on a
  re-crawl resolves it; insufficient data and a blocked capability leave it untouched. Priority is
  `severityWeight × 1000 + scopeBucket × 100 + (120 − modulePriority)`, banded P1–P4, with the arithmetic printed on
  the task. The engine never performs a change.
- **Partial capability is reported as partial.** A module is not promoted because a check runs: `maturity` and the
  plan state stay with the M8 registry (`0 executable`), and the audits view, the module cards and the architecture
  map report "5 of 6 checks implemented" beside the unchanged maturity.
- **One read test earned one connector state.** `conn-generic-crawl` is `read-verified` (with `testedAt` and a
  `testRef` naming what was read: `https://example.com/` and the fixture site). No other connector is tested, no
  website connection is `connected`, and no module became executable.

**Why:** the owner asked for genuine operational functionality rather than another framework. The way to deliver it
without weakening the evidence discipline is to make the audit a *reading of what a site served* — findings, not
claims — and to keep every capability the build does not have declared, blocked and visible. A crawler that obeys
robots.txt, a store that cannot be committed, a bridge that cannot write and a validator that recomputes the task
priority are what make the output trustworthy.

**Consequence:** the next real audit needs only an owner action: run `npm run audit -- add` and `run` against a site
the owner is allowed to crawl. A renderer, Search Console, GA4 or a private backend would each unblock more checks
through the same registry, with no change to the engine.

## D-030 — Milestone 11: a controlled change engine with approval, verification and rollback (2026-12-28)

**Decision:** extend the M10 audit engine into the write side — proposals, approval, execution, verification and
rollback — under four constraints: nothing changes a website without an explicit approval of the exact proposal
version; one adapter is implemented and it writes only a controlled local working copy; every change is verified by a
fresh crawl and a fresh audit; and every step is recorded in the same private SQLite store.

- **Proposals are derived, never invented.** `assets/js/change-rules.js` builds a proposal only where the exact
  modification can be derived from the crawl observation plus the *intent the owner declared* (a title, a description,
  an h1, a link target) or from a redirect chain the crawl followed. No wording is generated. Where that fails the
  engine emits a **manual implementation task** instead. A proposal carries the eighteen fields the brief names plus a
  `resolves` block that says what "the issue is resolved" means for it.
- **Risk is a property of the change kind, not of the finding.** `page-title`, `meta-description`, `h1-heading` and
  `internal-link` are low risk; `canonical`, `robots`, `noindex` and `redirect` are high risk and `manualOnly` — they
  never become an executable proposal until a dedicated capability exists and has been validated.
- **One gate for every write** (`approvalGate`): approved status, approval recorded against the exact `version`,
  executable risk, an implemented adapter that declares the kind, the permission and a capture/rollback capability, a
  verification requirement, a rollback method, no open blocking dependency, `stateAtCreation` hashes that still match
  the newest crawl (staleness), and no earlier successful execution of the same version (duplicate prevention). The
  CLI, the control bridge and the dashboard all call it.
- **One adapter, declared as data.** `data/execution-adapters.json` lists five adapters; `adp-static-files` is
  implemented (`scripts/exec-adapters.mjs`) and edits HTML files in a directory that must be a working copy — the
  committed fixture site is refused as a root. WordPress, WooCommerce, Shopify and Magento are `planned` boundaries
  with `capabilityMissing` and no code. `int-change-adapter` is a new implemented integration interface; no
  optimisation module becomes executable (`0 executable`).
- **Verification is a re-crawl and a re-audit.** After the write the site is crawled again and every check runs again:
  the outcome is `verified` only when the specific issue is resolved for the URL the proposal names, no other URL
  changed and no new check failed; `failed` when it did not; `incomplete` when the crawl was truncated or the check
  could not run (recorded as `verification-pending`, never as a success). A rollback restores the captured file and is
  verified by the finding coming back on its own re-crawl.
- **The control bridge is not the audit bridge.** The M10 audit bridge stays read-only. Approving and executing live on
  a second loopback server (`scripts/change-server.mjs`, 127.0.0.1:8790): GET reads, POST `/action` with
  `confirm: true`, an origin that is not this machine refused outright. GitHub Pages never calls it.

**Why:** the owner asked for the operational lifecycle — propose, approve, implement, verify, reverse — with real
modifications to a controlled local website. The honest way to do that is to make the write the narrowest part of the
system: one adapter, four low-risk kinds, exact element rewrites with uniqueness checks, a snapshot before every write
and a verification that can fail. Everything else (CMS platforms, high-risk kinds, ranking measurement) stays
explicitly out of scope rather than pretended.

**Consequence:** a second adapter (WordPress, Shopify) is a registry entry plus a file implementing the nine-method
contract, and it would still be gated by risk, permission and verification. High-risk kinds need their own capability
and their own validation before they can leave `manualOnly`. Measured outcome (ranking, traffic, revenue) is
Milestone 12 and is never asserted by a verified change.

## D-031 — The M10 audit review: observed conditions, declared intent and incomplete crawls (2026-12-28)

**Decision:** before adding writes, re-read the audit rules for false positives and unsupported assumptions, and
change the vocabulary rather than the tone.

- **A third footing.** Every check declares a `judgement` (`defect`, `observation`, `recommendation`) and a `scope`
  (`crawl`, `source`). `evaluateChecks` maps a `failed` result from an observation or a recommendation to the new
  finding status `observed` ("Observed — needs judgement"): only a declared defect can be reported as failed. Missing
  structured data, a missing sitemap `lastmod`, a missing or duplicated title, description or heading and an orphan
  page are observations; anchor wording and crawl depth are recommendations; the mechanical contradictions (4xx links,
  robots/noindex vs sitemap contradictions, canonical conflicts, unparseable JSON-LD, a link to a redirect) stay
  defects.
- **Intent is data.** `website.intent.restrictions[]` (`path`, `kind: noindex|robots`, `reason`) declares a restriction
  intentional; the robots and noindex checks compare the site with that intent and count declared URLs as intended
  instead of reporting them. `intent.titles/descriptions/headings/linkTargets` are the only source of a proposed new
  value.
- **An incomplete crawl cannot pass or resolve.** On a truncated crawl a crawl-scoped `passed` becomes
  `insufficient-data`; `orphan-pages` refuses to report on a truncated crawl; every finding carries `complete` and
  `buildTasks` resolves a task only on a `passed` finding that is complete. The crawler gained `includeUrls` (a
  verification crawl always reads the affected URLs), a per-page `bodyHash`, `fetchedAt`, `etag` and `lastModified` so
  a proposal can tell whether the page it was written for is still the page that was observed.
- **An observed condition still creates a task** (with `judgementRequired: true`), so nothing is lost and the work
  still appears in the queue; it just cannot turn into a change without an owner-declared intended state and an
  explicit approval.

**Why:** the M10 rules were honest about what a crawl sees, but they treated several judgement calls as failures and
had no way to say "this restriction is deliberate" or "this crawl was partial". Adding writes on top of that would
have let the engine propose changes to a judgement call or against an intentional noindex.

**Consequence:** `ENGINE_VERSION` is `smc-audit/1.1`; ten checks changed behaviour and bumped their `version`;
`data/website-audit-demo.json` was regenerated (30 findings: 8 failed, 8 observed, 3 passed, 11 blocked; 16 tasks) and
now also carries the synthetic change lifecycle. The M10 unit and crawl suites were updated to the new counts.

## D-032 — Operating model: Dan owns, Claude leads research, GitHub holds the work, a private hub coordinates (2027-01-01)

**Decision:** write the way the project is run into the repository, and keep the coordination tool outside it.

- **Roles.** Dan owns the project and makes the strategic decisions. **Claude is the research lead** — architecture,
  planning, research direction, evidence adjudication, quality assurance and coordination — and takes over the
  responsibilities earlier documents list for Astra. The implementation agent implements, tests, documents, commits and
  deploys. GitHub remains the permanent source of truth for code, chain data, validated research and project memory.
  Older mentions of Astra are historical and are left as written rather than rewritten.
- **Two sources of truth, each with its own job.** GitHub is the source of truth for the *work*: code, chain data,
  validated research, decisions and project memory. The private communication hub — a shared spreadsheet holding project
  state, the task queue, agent status, decisions, messages, the change log and handover — is the source of truth for
  *assignments, status and messages*. Where the two disagree, the repository is checked and the difference reported.
- **The hub stays out of the repository and off the public site.** The hub is private: its client program lives outside
  this repository on the owner's computer, and no link, spreadsheet ID, file path, credential or hub text is committed
  here, rendered by the dashboard or served by GitHub Pages. The repository and the dashboard are public, so a
  coordination view on the dashboard would publish private coordination; no such feature has been agreed and none is
  added. Hub writes are row data only — the agent's own task, status and message rows — never a deleted row, a changed
  ID, a credential, a client name or client data.
- **Session bookkeeping is part of the workflow.** Every session starts by reading Project State, the inbox and the
  tasks in the hub and acknowledging unread messages before working; every session ends by recording the commit SHA, the
  task status, the agent status row and a handover row, beside the repository's own `npm run validate` and memory
  document updates.
- **Prompts are still pasted by hand.** There is no automatic dispatch, no queue runner and no service: the owner pastes
  the assignment, as before. The hub adds a durable record of what was asked and answered, not a scheduler.

**Why:** the work is now shared between the owner, Claude and the implementation agent between sessions, so roles,
hand-off and the boundary between the public repository and private coordination had to be written down where every
agent reads them — in `AGENTS.md` and `.clinerules/00-session-workflow.md` — instead of living in a chat.

**Consequence:** the role table and the session sequence name the owner, Claude and the hub. No application code, data
file, chain, node `status`, evidence record or `research-register.json` entry is affected, and no private text or
credential enters the repository. The hub is a communication channel, never evidence.

