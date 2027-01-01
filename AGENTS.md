# AGENTS.md — Search Marketing Engine

> **Brand since M7 (2026-12-27):** the platform is the **Search Marketing Engine**. The repository, the GitHub
> Pages URL and every `smc*` storage key keep their names; the *Search Marketing Chain* is the optimisation chain
> inside the Engine. See `docs/DECISIONS.md` D-025.


## Role split

| Actor | Responsibility |
| --- | --- |
| **Dan (owner)** | Owns the project and makes the strategic decisions: direction, scope, priorities, risk and anything that goes public. |
| **Claude (research lead)** | Architecture, planning, research direction, evidence adjudication, quality assurance and coordination — the responsibilities earlier documents list for Astra. |
| **Implementation agent (Cline / DeepSeek)** | Implementation, testing, documentation, commits, deployment. |
| **GitHub** | Permanent source of truth for code, chain data, validated research and project memory. |

Mentions of Astra elsewhere in this repository are historical and are kept as written; the research-lead role above is
Claude's (`docs/DECISIONS.md` D-032).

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
4. **Check the hub** (below): read Project State, your inbox and your tasks, check dependencies and what others have in
   progress, and acknowledge every unread message before starting work. Set the task `In progress` when you start it.
5. Implement the assigned work.
6. Validate the implementation (`npm run validate` and, when possible, a local preview).
7. Update project memory (`CURRENT_STATE`, `CURRENT_TASK`, `ACTIVE_MILESTONE`, `SESSION_NOTES`, `CHANGELOG`).
8. Commit and push completed milestones.
9. **Record the result in the hub**: the commit SHA, the task status, your own agent status row and a `Handover` row
   (current position, completed work, blockers, next actions).

Preserve existing uncommitted user changes. Never rewrite history that has been pushed.

## Communication hub

- The owner keeps a **private communication hub** — a shared spreadsheet with tabs for project state, the task queue,
  agent status, decisions, messages, the change log and handover — together with a small client program that lives
  **outside this repository** on the owner's computer. The hub is private and its client is kept outside the repository:
  no link, spreadsheet ID, file path or hub text is ever written into a file here, a commit message, a document, the
  public site or the dashboard. The repository and the dashboard are public.
- GitHub stays the source of truth for code, chain data, validated research and project memory; the hub is where
  assignments, status and messages are coordinated. If the two disagree, check the repository and say so in the reply.
- Write row data only, and only to your own task, status and message rows: never delete a row, never change an ID, and
  never put a credential, a client name or client data in the hub. Report only what you ran and saw; record a failure
  rather than smoothing it over.
- Prompts are still pasted by the owner: there is no automatic dispatch yet.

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

## Current mobile mandate (v0.4, 2026-12-23)

- The approved desktop design (v0.3.2) is frozen: every mobile rule lives inside the `max-width: 1080px` /
  `760px` / `620px` / `360px` media queries plus the two mobile-only markup hooks (labelled bar buttons, sheet bar).
  A desktop capture must stay pixel-identical to commit `a2c688d`.
- Below 1080px the sticky top bar is the permanent navigation bar: labelled **Menu** button, current section name,
  labelled **Evidence** button. Menu opens the existing sidebar as a slide-out drawer with its own close button;
  the drawer closes itself after navigation (or on scrim tap / Escape) and the current destination keeps
  `aria-current="page"`.
- Evidence is a bottom sheet: tapping a research node (or following a deep link) opens it, the sheet bar stays fixed
  (grab handle, "Evidence panel" label, prominent **Close** button) and `#evidenceBody` scrolls on its own with
  `overscroll-behavior: contain`. The sheet must sit above the scrim (`z-index 32` vs the scrim's `28`) so it stays
  hit-testable. On desktop the sheet bar is `display: none` and the panel is the permanent column it always was.
- Touch targets are at least 44px on phones (nodes, branch toggles, nav links, close button, search field) and 36–40px
  minimum on the tablet tier; node labels stay at 13px (12px at level 3). The mobile toolbar keeps to three rows
  (search, filters + zoom, expand/collapse) and only shows the live count note while a search or filter is active.
- Mobile-only state must be inert on desktop: `setDrawer` / `setSheet` ignore open requests above 1080px, and a
  `resize` back to desktop clears both overlays (`docs/DECISIONS.md` D-011).

## Current research repository mandate (v0.5, 2026-12-26)

- The seven commit-backed repositories (Algorithm Updates, Google Documentation, Algorithm Leaks, Google Patents,
  Google Court Cases, Research Papers, Research Tasks) are **first-class nav destinations** under Research, rendered
  from `data/research/sources.json` (registry) plus `data/research/<repository-id>.json` (records). The sidebar now
  lists 15 destinations, so older "eight destinations" notes are historical.
- `industry-research` is browser-local (owner submissions through Research Inbox) and stays registered without a
  records file; the Research Inbox / Research Ingested views remain its home.
- **Records are read-only pointers.** A repository view shows collected records and the measured health of the sources
  that feed them. It never changes a node `status`, adds an evidence record or writes to
  `data/research/research-register.json`; `reviewStatus` stays `unreviewed` and `nodeIds` stays empty until Milestone 2
  adjudication links a record to research nodes.
- `connectionStatus` (`connected` | `blocked` | `manual` | `not-configured`) is written by
  `scripts/collect-sources.mjs` (`npm run collect`) from a real fetch. Never mark a source connected because its URL is
  listed, and never invent a record, URL, date or quote to fill a repository.
- Adding or changing a repository is a **data edit**: `app.js` resolves destinations from the registry
  (`repositoryForDest`), counters come from the record counts, and `scripts/validate-data.mjs` enforces the registry,
  records and count consistency. The seven `index.html` nav links are the only presentation coupling.
- Evidence adjudication (Milestone 2) is still **paused**. Do not re-adjudicate claims, change node status or add
  evidence records as a side effect of repository work.
- *(v0.5 counts above are historical: the M5.2 mandate below brings it to eight commit-backed repositories, eight
  `index.html` nav links and 16 sidebar destinations; the M5.3 mandate below brings it to nine commit-backed
  repositories, nine `index.html` nav links and 17 sidebar destinations.)*

## Current research automation mandate (M5.1, 2026-12-26)

- Collection runs on a schedule: `.github/workflows/collect-sources.yml` (daily `17 5 * * *` UTC plus
  `workflow_dispatch` with `only`, `force`, `dry_run`) runs `npm run validate`, the collector, `npm run validate`
  again, commits the changed research files to `main`, then requests a Pages build and polls the live
  `data/research/collection-status.json` until the new `runId` is served. Commits made with `GITHUB_TOKEN` do not
  trigger a build, which is why the deploy job requests one explicitly.
- Every run is appended to `data/research/collection-status.json` (`smc.collection-status.v1`, newest first, capped at
  30 runs) with its trigger, timings, attempted / connected / failed / check-only counts, per-repository added,
  revised and total records, and the failure messages. Per-source health (`lastRunOutcome`, `lastRunRecords`,
  `consecutiveFailures`, `lastAttemptedCheck`, `lastSuccessfulCheck`) stays in `data/research/sources.json` and is
  only written after a real fetch.
- A source is fetched only when its registered `collectionFrequency` is due (`FREQUENCY_HOURS`); `--force` and
  `--only=` bypass the gate. A source that is not due is counted in `skippedNotDue`, never as a failure.
- A run is a **log, not adjudication**. It never changes a node `status`, adds an evidence record, edits
  `research-register.json` or overwrites a record's `reviewStatus`, `nodeIds` or `firstSeen`. `docs/DECISIONS.md`
  D-013 records the schema and the reasoning.
- The dashboard loads the run log optionally (`data.js`): the repository views show the runs that concerned their own
  sources plus each source's last outcome, and render without the log if it is missing.

## Current source expansion mandate (M5.2, 2026-12-26)

- **`industry-news` is the eighth commit-backed repository** (`dest: research-news`, nav label "Industry News",
  `recordPrefix: ind`, kind `industry-post`, `data/research/industry-news.json`), fed by seven publisher RSS feeds
  registered one per source. The sidebar now lists **16 destinations** *(historical — M5.3 below brings it to 17)*
  and the registry held 24 sources across 9 repositories *(same: 26 across 10)*. Each feed source carries its own
  `idPrefix` (`ind-sej`, `ind-srt`, …): ids from two feeds can never
  collide, and a record is the publisher's own headline, summary, author, categories, date and printed URL — never the
  article text. Publisher footers ("… appeared first on …") and redirect links are stored as printed and explained in
  that source's `limitations`; a stale feed is registered with its staleness recorded, not quietly dropped.
- **`industry-post` is commentary.** It reports what a publisher or its sources observed; it can never confirm a node,
  and no repository work may change a node `status`, an evidence record or `research-register.json`.
- **Patent discovery follows forward citations inside the permitted page.** `src-google-patents-document-pages` carries
  `watch[]` and `discovery: { relation: "forwardReferences", assigneeFilter: "Google", maxWatch }`. The collector may
  only grow the watch list from the "Cited By" rows printed on watched document pages, only for rows whose printed
  assignee matches the filter, only up to `maxWatch`, and only one generation per run (numbers found in a run are
  followed from the next run on). A discovered record keeps `details.discoveredFrom` and the repository view shows it
  as a "Cited by …" chip. The site-search endpoint stays disallowed and unused.
- **Measured failure is written back.** `connectionStatus` may also be `error` (a previously working source stopped
  answering) or `disconnected` (a source that never produced records); both need `consecutiveFailures >= 1` and the
  reason in `errors`, and both render as labelled badges. Never infer a status from a listed URL.
- **`totals.sources` drift is a warning.** It is the registry size at the newest run, so registering a source makes it
  smaller than the registry until the next collect; the validator only errors when it is larger
  (`docs/DECISIONS.md` D-014).
- **The workflow is published** (2026-12-31, commit `c84391a`): `.github/workflows/collect-sources.yml` is on `main`
  and runs in GitHub Actions, daily at 05:17 UTC, committing the changed research files itself and requesting the Pages
  rebuild. The earlier blocker — the `gh` token carried no `workflow` scope — is closed. Its first run was the manual
  dispatch `run-20261231T140605Z`, which committed 51 new records as `7f7464f`. Collection is no longer local-only: the
  run log now grows from the scheduled runs too, and `npm run collect` remains the way to collect on demand here.

## Current SMC Research Papers mandate (M5.3, 2026-12-27)

- **`smc-research-papers` is the tenth repository** (`dest: research-smc-papers`, nav label "SMC Research Papers",
  `recordPrefix: spap`, kind `paper`, `submission: owner`, `data/research/smc-research-papers.json`, source
  `src-owner-smc-papers`). The sidebar now lists **17 destinations**; the registry holds 26 sources across 10
  repositories. It currently holds **0 records** by design — the owner writes the first paper.
- **Templates are data.** `data/research/smc-paper-templates.json` (`smc.paper-templates.v1`) carries four principles
  and the three templates `tpl-evidence-review`, `tpl-node-status-audit`, `tpl-chain-brief`. Section ids use
  `SECTION_ID` (`snake_case`); record and template ids use `SLUG`. Required sections must declare `minWords`
  (8–40 across the templates).
- **`repo.templatesFile` is the discriminator**, never `kind === "paper"`: the 24 arXiv `paper` records in
  `research-papers` keep their original rules. `app.js` routes any repository that declares `templatesFile` to the
  workbench view.
- **The workbench never writes the repository.** Draft → research packet (`smc.research-packet.v1`) → answered packet
  imported back → record JSON the owner commits by hand. The draft lives in `localStorage` (`smc.papers.draft.v1`); the
  pending list is memory only. Import merge rule: a new id is accepted; an existing id only when the incoming revision
  continues at `latest + 1`, and earlier revisions are kept verbatim.
- **A paper is a versioned report, never an evidence record.** `details.revisions[]` runs 1…n, `url` may be `null` only
  here, `reviewStatus` can never be `promoted`, and the paper changes no node `status`, adds nothing to
  `data/evidence.json` and leaves `research-register.json` alone. Triage suggestions are a lead, not a link: they never
  write `nodeIds` or `reviewStatus`.
- **Evidence adjudication (Milestone 2) is still paused.**

## Current research task mandate (M5.4, 2026-12-27)

- **`research-tasks` is the queue behind a paper.** A task records a question the research has not answered; it is
  never evidence. `app.js` opens the task queue for any repository whose registry entry declares the `task` kind
  (data-driven, no repository id in code).
- **`details.state` is the only progress a task carries**: `open`, `in-progress`, `answered`, `blocked`. `answered`
  means the question was answered elsewhere — a committed paper or a committed record — and a task may never be
  `promoted` or `auto-collected`. Optional fields: `details.paperId` (a committed record id, resolved across every
  records file), `details.dueReview` (`YYYY-MM-DD`), `details.blockedBy` (registered `src-…` ids) and
  `details.nextStep`.
- **The workbench never writes the repository**: draft in `localStorage` (`smc.tasks.draft.v1`), record JSON emitted
  for copy/download, an import check that refuses an id already recorded (task ids are permanent), and the owner
  commits the record by hand.
- **The trail is derived, not asserted**: task → paper → claim → evidence is resolved from loaded data; a paper that is
  not committed says so, and an evidence chip reads `primary checked` only where the evidence record already carries
  `primaryChecked`. Nothing on the task view changes a node `status`, adds an evidence record or edits
  `research-register.json`. `docs/DECISIONS.md` D-017.

## Local Knowledge Base (KB1, 2026-12-27; Astra-approved)

- The owner's `D:\google-algo-wiki` vault (leaked Google Content Warehouse schema, court-case notes and practitioner
  analysis) is an **external, read-only source root**. It must never be vendored into this public repository, and
  nothing is uploaded from it.
- The Knowledge Base built on it is a **separate local workspace**, `D:\SMC Knowledge Base`, with **no git remote**:
  its SQLite index (`kb/`), coverage matrices and task bundles (`out/`) and research packets (`packets/`) are
  gitignored and machine-local. `docs/DECISIONS.md` D-018 is the decision; `docs/AUDIT-GOOGLE-ALGO-WIKI.md` is the
  audit that preceded it.
- **This repository is read-only to the Knowledge Base**, with two guarded exceptions, both validated and rolled
  back on failure: `tasks.mjs import --apply` writes `data/research/research-tasks.json` (checked with
  `assets/js/task-rules.js`), and `imports.mjs paper --apply` writes `data/research/smc-research-papers.json`
  (checked with `assets/js/paper-templates.js`). `scripts/validate-data.mjs` runs after each write. No KB script may
  write anywhere else here, and no KB output (database, packet, matrix, proposal) may be committed here.
- **Adjudication proposals and evidence proposals are staged, never applied.** `imports.mjs adjudication` keeps a
  proposal in the KB (`research/google-seo/<category>/adjudication.json`) and `imports.mjs evidence` stages a
  proposed record in `proposals/evidence/` with the record JSON printed for the owner. Neither writes
  `data/evidence.json`, a chain file or `research-register.json`: Milestone 2 is paused (`docs/DECISIONS.md`
  D-021).
- **The one derived artefact that does cross the boundary** is `data/research/gseo-research-progress.json`
  (`smc.research-progress.v1`): stage flags, counts and dates per Google SEO category, derived by
  `progress.mjs` from the KB's own artefacts and validated against the chain. It carries no packet text, no
  vault extract and no field name; the validator caps every string at 400 characters and refuses filesystem paths
  (`docs/DECISIONS.md` D-020).
- A leaked identifier is a **lead**, not evidence: `exact` means a leaked attribute or module name, `semantic` means
  a description or prose match only. Neither proves weighting, deployment or current behaviour, and `[HEXDOC]` is the
  vault's own name-match claim — never an SMC `primaryChecked` evidence record.
- A packet carries `status: "lead-document"`, its exact queries and the standing prohibitions. It never changes a
  node `status`, adds an evidence record, edits `research-register.json` or promotes anything.
- The nine vault PDFs are **readable**: MuPDF (PyMuPDF, a local interpreter inside the KB workspace) extracts their
  text layers into `kb/pdf-text/`, keyed by each PDF's sha256 so a changed original is never indexed with stale
  text. The PDFs are untouched; no OCR was needed (`docs/DECISIONS.md` D-022).

## Current monitoring mandate (M5.5, 2026-12-27)

- Two monitoring destinations exist: **`#/research-health`** (source-health digest, collection backlog, run
  snapshot against current totals, re-review schedule, tasks with a review date) and **`#/research-progress`**
  (the sixteen Google SEO categories at the stage their artefacts support). The sidebar lists **19 destinations**
  and the version chip reads "Milestone 5.5 · Research monitoring".
- The monitoring rules live once in `assets/js/research-health.js` — `FREQUENCY_HOURS`, `isDue`, `sourceHealth`,
  `healthDigest`, `runSnapshotTotals`, `currentTotals`, `reReviewSchedule`, the 180-day review window and the
  30-day notice. `scripts/collect-sources.mjs` imports the same `FREQUENCY_HOURS` / `isDue`, so the collector and
  the dashboard cannot disagree about when a source is due. Never re-declare the due-gate in another file.
- **Re-review scheduling is a schedule, not a review.** It derives a due date from each node's `lastReviewed`
  and never changes a status, adds an evidence record or edits `research-register.json`; re-adjudication is
  Milestone 2, which is paused.
- **The run log is a snapshot** (`totals.scope: "newest-run"`, `totals.recordsAtRun`): a record committed by hand
  after the newest run moves the repository total, not the log. `totals.records` is the pre-D-019 name and is
  read with a migration warning (`docs/DECISIONS.md` D-019).
- **Research progress is derived.** `data/research/gseo-research-progress.json` is written by
  `progress.mjs derive --apply` in the KB; the stage is the last stage whose artefact exists and the artefacts
  must form a contiguous run from the packet upwards. The validator refuses a stage the artefacts do not support,
  and `validate-kb.mjs` re-derives the ledger, so a hand-edited stage fails. Never type a stage by hand.
- The monitor and progress views are read-only renderers: no control writes to a chain, a node, an evidence
  record or the register.

## Current research intake mandate (M6, 2026-12-27)

- **`+ Add Research` is in the top bar on every screen** (`#addResearchBtn`, `assets/js/research-intake.js`). It
  opens one dialog with five tabs — Links, Paste text, Upload, Note, Experiment — and accepts single or multiple
  URLs, X posts and threads, Substack articles, PDF/DOCX/TXT/Markdown uploads, images and screenshots, pasted text,
  personal notes and proposed SEO experiments. The **source type is assigned, never typed**: the host for a link
  (`x-thread`, `substack`, `url`), the file type for an upload, the form otherwise.
- **Every submission gets a permanent id** (`sub-YYYYMMDD-xxxx`), a submission date, a source type and the status
  `Submitted`. The six statuses are `submitted`, `processing`, `awaiting-analysis`, `analysed`, `integrated`,
  `blocked` (`assets/js/intake-rules.js`). `analysed` and `integrated` are never set by an intake action.
- **Private by construction.** The record lives in `localStorage smc.intake.v1`, uploaded bytes in IndexedDB
  `smc-intake/files`, and both are offered to the local intake bridge (`scripts/intake-server.mjs` in
  `D:\SMC Knowledge Base`, loopback `127.0.0.1:8788`) which writes bundles into the gitignored `intake/incoming/`.
  Nothing private is ever committed to this repository or served by Pages: the public site only renders the
  queue this browser holds. Without the bridge the queue exports the same bundle for a manual drop.
- **Processing belongs to the Knowledge Base** (`npm run intake -- ingest --apply`): it validates each submission
  with `assets/js/intake-rules.js`, stores the bytes, extracts text (PDF via MuPDF, DOCX via `node:zlib`, pasted
  text as it stands, an image stored without OCR), dedupes against the ledger and `smc_records.url`, indexes the
  text and reports the status back (`intake/status.json`, `GET /status`). **No Astra call, no paid LLM API, no
  network fetch of a submitted URL**: a link is a pointer, and pasted text or a screenshot is the stated
  alternative for a page that cannot be read. Google Drive was investigated and deferred (`docs/DECISIONS.md`
  D-023).
- **A submission is a pointer, never evidence.** It never changes a node `status`, adds an evidence record or edits
  `research-register.json`. The outcome classification (`supports-claim`, `challenges-claim`,
  `proposes-mechanism`, `proposes-experiment`, `no-action`) is a lead for adjudication (Milestone 2, paused); the
  finding keeps its provenance (URL / file / pasted text) and its `nodeIds`.
- **`#/research-intake`** is the queue: status filters, one `.record.record-collected.intake-card` per submission
  with its type, date, delivery state and processing chips, plus the classification, node reference and finding
  fields. `Blocked` is the one status the owner sets in the browser; everything else comes from the Knowledge Base.
- **`#/seo-experiments`** is the **SEO Experiment Register** (D-024): `data/research/seo-experiments.json`
  (`smc.seo-experiments.v1`, `exp-<slug>`, ships empty) read-only, plus the experiment proposals from the private
  intake listed as proposals. The dashboard never creates, schedules or launches a test, and an experiment result
  is an observation on one site, never evidence for a node. `scripts/validate-data.mjs` enforces the shape and
  refuses `promoted` / `evidenceId` on an experiment.
- Sidebar: **21 destinations**; version chip "Milestone 6 · Research intake". `intake/` stays gitignored in the
  Knowledge Base and `validate-kb.mjs` proves the ledger, files, texts and index agree (62 checks with the intake
  tables present). *(Historical: M7 below brings the sidebar to 22 destinations and the chip to "Milestone 7 ·
  Platform map".)*

## Current platform map mandate (M7, 2026-12-27)

- **The platform is the Search Marketing Engine** (D-025). The rebrand is presentation only: `<title>` and meta
  description, the sidebar brand and sub-line, the document-title suffix in `app.js`, `README.md`, and the
  user-facing intake / experiment wording. **Storage keys (`smc.*`), the IndexedDB store, record ids, prefixes,
  routes, the repository name and the Pages URL are unchanged** — renaming any of them would orphan the owner's
  queue or break a validator rule. The old acronym that still lives in `data/research/sources.json` (the paper
  repository's name and description) is data and an owner decision, not a find-and-replace: that repository id,
  its `spap` prefix and its 24 records are one package.
- **`#/architecture` is the default route** (`ARCH_DEST`, `DEFAULT_DEST` in `app.js`), rendered by
  `assets/js/architecture.js`: nine layers — `inputs`, `intake`, `knowledge-base`, `evidence`, `chain`, `modules`,
  `portfolio`, `experiments`, `feedback` — holding 45 modules. Each module states its purpose, what it holds and
  its **maturity**, derived from what actually backs it: `live`, `local`, `paused` or `planned`
  (`32 Live | 7 Local only | 1 Paused | 5 Planned`). Never type a maturity or a count: they come from the loaded
  chains, evidence, registry, run log and progress ledger.
- **The honesty rules are code.** A planned or paused module is built with `chips: []`, so no count can appear on
  it; a layer whose modules are all non-operational (`data-operational="0"` — the feedback layer) draws no
  `.arch-flow`, so no moving light runs through an unimplemented part. Do not add a flow, a count or a "live"
  badge to something that is not built.
- Connectors (`drawLinks` / `scheduleLinks`) are measured from the rendered layout — a rail per layer plus the
  travelling-light paths — rebuilt on expand/collapse and on resize; colours come from the existing per-status
  material and connector tokens (no new palette, no hardcoded status colour). `prefers-reduced-motion` stops the
  travelling light and keeps the static path. `destroyArchitectureView()` runs on every route change.
- A module row that names a chain node deep-links to it; the map is a view of data and writes nothing — no chain
  edit, no evidence record, no `research-register.json` write, no node `status` change (D-026).
- **Monitoring rules take a `Date`, not a number**: `sourceHealth`, `healthDigest` and `reReviewSchedule` in
  `assets/js/research-health.js` call `now.getTime()`. Pass `new Date()`; never widen the shared contract that
  `scripts/collect-sources.mjs` also imports.
- Sidebar: **22 destinations**; version chip "Milestone 7 · Platform map". *(Historical: M8 below brings the sidebar
  to 23 destinations and the chip to "Milestone 8 · Optimisation modules".)*

## Current optimisation-module mandate (M8, 2026-12-28)

- **One standard module interface, declared as data.** `data/optimisation-modules.json`
  (`smc.optimisation-modules.v1`) holds `interface[]` — the **15 published fields** every module carries (`id`,
  `name`, `stage`, `categoryId`, `priority`, `dependsOn`, `dataRequirements`, `nodeIds`, `auditLogic`,
  `recommendations`, `implementation`, `verification`, `performance`, `maturity`, `lastReviewed`) with each field's
  label, kind, required flag and note — plus `integrations[]` and `modules[]`. Module ids are `mod-<slug>` and
  permanent; integration interfaces are `int-<slug>`. A module may carry no key the declared interface omits.
  Adding a module is a data edit; it is never a code change.
- **The rules live once in `assets/js/module-rules.js`.** `scripts/validate-data.mjs`,
  `scripts/test-module-rules.mjs` (`npm run test:modules`) and `assets/js/optimisation-modules.js` all import it, so
  the validator, the unit checks and the view cannot disagree about what blocks a module. Never re-declare a state
  order, a maturity label or a dependency rule in another file.
- **Implemented means measured.** An integration interface is `implemented` only when something in this repository
  already reads or writes through it and `implementedBy` names that file; a `placeholder` may not name one. Today all
  **9 integration interfaces are placeholders**, so **no module is executable** (`0 executable`). Do not mark an
  interface implemented, an integration state ready, or a module maturity operational without a real reader/writer.
- **Maturity is not evidence confidence.** `maturity` (`live` | `local` | `paused` | `planned`) is what backs a module
  in this build; the evidence reading on a card is derived at render time from the nodes the module names. A module
  carries no evidence id, and `promoted`, `status`, `evidenceId`, `evidenceIds` and `reviewStatus` are refused on the
  registry and on every module. A module is a definition, not a finding: it never changes a node `status`, adds an
  evidence record or edits `research-register.json`.
- **The plan is a reading, not a runner.** `planModules` orders by dependency first and declared `priority` second;
  state precedence is `broken` → `waiting-on-dependency` → `awaiting-data` → `ready`; `executable` needs a `ready`
  state *and* an operational maturity. A cycle is a validator error and is reported in the plan, never dropped.
  Nothing on `#/optimisation-modules` creates, schedules or launches anything.
- **`#/optimisation-modules`** renders the digest, the orchestration plan, the integration interfaces and the module
  interface, and prints the human category name (from `master-optimisation`) rather than the raw `moc-*` id.
  Blockers are words, not colours. Sidebar: **23 destinations**; version chip "Milestone 8 · Optimisation modules".
- Evidence adjudication (Milestone 2) is **still paused**.

## Current website registry mandate (M9, 2026-12-28)

- **The registry is a portfolio of scopes, never a result.** `data/website-registry.json`
  (`smc.website-registry.v1`) holds a `persistence` contract, a **16-field** website interface, the portfolios
  (`pf-ecommerce`, `pf-content`) and the websites (`web-<slug>`, permanent). A website records its domain, portfolio,
  CMS and e-commerce platform, type, objectives, target markets, languages and engines in scope — plus its connections,
  its audit and change history references and what it still owes the modules.
- **Private by construction, not by promise.** The committed registry holds **synthetic records only**: the validator
  and `assets/js/website-rules.js` require an RFC 2606 reserved domain (`.example`, `.test`, `.invalid`) and
  `record: "synthetic"`. The owner's real websites are added through `#/websites` → Add Website and stay in
  `localStorage smc.websites.v1` (`assets/js/website-store.js`); they are never committed and never served.
  **A credential is never stored anywhere**: a connection records `credentialState` (`none` | `owner-held`), the
  validator refuses any credential-looking key in either M9 file, and the Add Website input refuses one too.
- **Only a recorded read test can mark a connection `connected`** (`validatedAt`, `testRef`, `lastSuccessAt`); a
  synthetic record may never carry it and the browser store refuses the state outright. Owner-settable states are
  `not-configured`, `missing-credentials`, `blocked`, `error` and `disconnected`; a failed state needs its message.
- **The connector contracts are data.** `data/website-connectors.json` (`smc.website-connectors.v1`) declares ten
  connectors — WordPress, WooCommerce, Shopify, Magento (`int-cms`), a generic crawl (`int-crawl`), Search Console
  (`int-gsc`), GA4 (`int-ga4`), Google Ads (`int-google-ads`), Supabase (`int-supabase`) and n8n (`int-n8n`) — with the
  auth method, requirements, read-only permissions (customer and order endpoints excluded), what each may and must not
  read, the validation check, the error handling and `testStatus`. **All ten are `untested` today**; a `read-verified`
  connector must carry `testedAt` + `testRef` and no other connector may. Do not mark a connector tested, a connection
  connected or a site audited without a real recorded read.
- **The rules live once in `assets/js/website-rules.js`** (`normaliseDomain`, `isSyntheticDomain`, `nextWebsiteId`,
  `findDuplicateWebsite`, `validateWebsiteInput`, `applyConnectionChange`, `connectorsForWebsite`, `dataAvailability`,
  `connectionCounts`, `moduleEngines`, `moduleEligibility`, `outstandingRequirements`, `auditReadiness`,
  `registrySummary`, the label/badge maps). `scripts/validate-data.mjs`, `scripts/test-website-rules.mjs`
  (`npm run test:websites`) and `assets/js/websites.js` all import it; eligibility reuses `planModules` and
  `integrationIndex` from `module-rules.js`. Never re-declare a state order, a label map or a duplicate rule elsewhere.
- **`int-portfolio` is now implemented** (`implementedBy: "assets/js/websites.js"`) and `int-crawl` is a new
  placeholder that the ten site-reading modules require: the M8 registry reads `10 integration interfaces · 1
  implemented`, the plan still `12 planned | 1 awaiting data | 11 waiting on a dependency | 0 executable`. **No module
  becomes executable because a website was registered**: eligibility means "its data is in place for a future audit".
- **`#/websites`** and **`#/websites/<website-id>`** (`assets/js/websites.js`) are derived views: digest, "Where the
  registry lives", portfolios, registry with `aria-pressed` filters, Add Website, the data availability matrix, the
  module eligibility matrix and the collapsible connector contracts; a detail view with readiness and history,
  outstanding data requirements, connections and module eligibility. They write nothing to a chain, an evidence record
  or the register, and no audit result, ranking factor, performance figure or recommendation is ever invented.
- **There is no Supabase or n8n infrastructure**: the private backend stays `available: false` and the registry stays
  synthetic-committed plus browser-local. Creating an account or a paid service is not allowed. The architecture map's
  portfolio layer is four built modules — **47 modules across nine layers** (`34 Live | 9 Local only | 1 Paused |
  3 Planned`; supersedes the M7 `45 modules` figure). Sidebar: **24 destinations**; version chip "Milestone 9 ·
  Website registry".
- **Milestone 6 was verified, not expanded**: the private intake still lives only in the browser and the Knowledge
  Base ledger is machine-local. Milestone 2 stays paused; Milestone 10 is not started.

## Current website audit mandate (M10, 2026-12-28)

- **The audit engine is real and local.** `scripts/crawl.mjs` is the `int-crawl` implementation: one host, a declared
  user agent, robots.txt obeyed (longest match, allow on a tie), sitemaps read, a delay, `maxPages`, `maxDepth`, a
  path prefix, manual redirect chains, response timing and `renderStatus: "not-rendered"`. It reads the server HTML
  only: a JavaScript-only link, canonical or directive is invisible to it, and nothing claims otherwise.
- **The rules live once in `assets/js/audit-rules.js`.** 30 checks across all 12 modules: **19 implemented, 11 blocked**
  with the capability they lack. The validator, `npm run test:audit`, the runner and the view all import it, so they
  cannot disagree. A blocked check never returns a pass or a fail; a check that throws returns `insufficient-data`,
  never a pass. `checkCoverage` reports coverage (`19 of 30 implemented · 12 of 12 modules covered`) and never raises a
  module maturity or a plan state.
- **Operational severity is not evidence confidence and not a ranking weight.** No check states a weight, a threshold,
  a predicted traffic figure or an index state; indexation is never inferred from a robots directive, and the check
  that would read index status is blocked on Search Console.
- **The store is private by construction.** `scripts/audit-store.mjs` is one `node:sqlite` database in gitignored
  `audit/`; the dashboard reads it only through the read-only loopback bridge `scripts/audit-server.mjs`
  (127.0.0.1:8789, GET only, 405 on a write, 403 for a non-localhost origin without the token). A real audit never
  enters `data/`, and the only audit file committed is `data/website-audit-demo.json`, produced by the engine against
  the bundled fixture site and labelled a synthetic demonstration.
- **`scripts/validate-audit-demo.mjs`** holds that file to the engine's own rules: a synthetic website, loopback URLs
  only, known check and module ids, blocked checks that never pass, the task priority recomputed from the formula, one
  task per failed finding, and no credential-looking key (the word `passed` is allowed by name because the shared
  credential pattern matches `pass`).
- **Tasks are the engine's output, not its action.** `task-<website-id>-<check-id>`, a documented priority
  (`severityWeight × 1000 + scopeBucket × 100 + (120 − modulePriority)`, banded P1–P4 with the arithmetic printed), a
  recurring finding updates its own task, a passing re-crawl resolves it, and nothing in the engine changes a website.
- **The controlled test site** is `scripts/fixtures/test-site/` (18 pages), served on loopback by
  `scripts/fixture-site.mjs`; its README maps every seeded fault to the check that finds it. No real website may be
  crawled without the owner naming it.
- **Connector states earned, not claimed**: `conn-generic-crawl` is `read-verified` (a real read of
  `https://example.com/` and the fixture site); every other connector is `untested`, no website connection is
  `connected` and no module is executable (`2 implemented · 8 placeholder · 0 executable`).
- Sidebar: **25 destinations**; version chip "Milestone 10 · Website audit engine"; the architecture map has ten
  layers and 53 modules (`+ Website audits`: crawler, checks, store, task engine, Screaming Frog import local; the
  Website Audits view live). Milestone 2 stays paused; Milestone 11 is not started.

## Current change-engine mandate (M11, 2026-12-28)

- **The audit rules were reviewed before any write path was added** (D-031). Every check declares a `judgement`
  (`defect`, `observation`, `recommendation`) and a `scope`; a failed observation or recommendation is reported as the
  finding status `observed` ("Observed — needs judgement"), never as `failed`. Missing structured data, a missing
  sitemap `lastmod`, missing or duplicated titles/descriptions/headings and an orphan page are observations; anchor
  wording and crawl depth are recommendations; mechanical contradictions stay defects. `website.intent.restrictions[]`
  makes a deliberate noindex or robots disallow intended. On a truncated crawl a crawl-scoped pass becomes
  `insufficient-data`, `orphan-pages` reports insufficient data and `buildTasks` never resolves a task. An observed
  condition still creates a task, marked `judgementRequired`. `ENGINE_VERSION smc-audit/1.1`.
- **Proposals are derived, never invented.** `assets/js/change-rules.js` holds the vocabulary once — 12 statuses, 4
  risk levels (low and medium executable), 8 kinds, the 33-field proposal contract, `planProposals`, `approvalGate`,
  `verificationResult`, `proposalSummary`. A proposed value comes only from a redirect chain the crawl followed or the
  owner's declared intent; otherwise the engine emits a **manual implementation task**. No wording is generated.
- **High-risk kinds stay manual.** `canonical`, `robots`, `noindex` and `redirect` are `manualOnly`. Nothing may mark
  one executable, or an interface implemented, without a real reader/writer and a validated capability.
- **Every write goes through the gate** (approval status, exact version, risk, adapter, kind, permission, backup,
  verification, rollback, dependency, staleness by state hash, duplicate execution). The CLI, the loopback control
  bridge and the dashboard all call the same function; never add a second path.
- **One adapter is implemented**: `adp-static-files` (`scripts/exec-adapters.mjs`) edits one exact element in a
  controlled local working copy and refuses the committed fixture site as a root. WordPress, WooCommerce, Shopify and
  Magento are `planned` boundaries in `data/execution-adapters.json` with `capabilityMissing` and no code. Nothing is
  claimed about a CMS write path. `conn-*` connector states are unchanged: no CMS read or write has been tested.
- **Verification is a re-crawl and a re-audit** (`scripts/change-engine.mjs`): `verified` only when the specific issue
  is resolved, no other URL changed and no new check failed; `failed` when it did not; `incomplete` (truncated crawl or
  insufficient data) stays `verification-pending` and is never a success. A rollback restores the captured snapshot and
  is verified by the finding coming back. A verified change is a technical statement, never a ranking, traffic or
  revenue claim (Milestone 12).
- **The mask stays on.** The committed `data/website-audit-demo.json` carries a synthetic five-proposal change
  lifecycle; no real proposal, snapshot or path enters `data/`. The M10 audit bridge stays read-only. Approving and
  executing live on `scripts/change-server.mjs` (127.0.0.1:8790: GET reads, POST `/action` with `confirm: true`), and
  GitHub Pages never calls it. `int-change-adapter` is implemented; `0 executable` modules; the architecture map has an
  eleventh layer (Controlled implementation) — 58 modules across 11 layers. Sidebar: 25 destinations; version chip
  "Milestone 11 · Controlled change engine". Milestone 2 stays paused; Milestone 12 is not started.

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
