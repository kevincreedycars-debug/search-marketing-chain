# CURRENT TASK

## Task

Research programme R1 — regenerate the sixteen research packets on the improved Knowledge Base index, validate
their provenance and coverage, refresh the research progress register, verify the two monitoring views against the
live deployment, and prepare the updated Content Quality packet for Astra (2026-12-27). No new infrastructure
milestone was started; M5.1 → M5.5 are all delivered and closed.

### What was done (Knowledge Base `D:\SMC Knowledge Base`, commit `0d6cd0a`, local only)

- **All 16 packets regenerated** on the PDF-aware index (`builtAt` `2026-12-27T15:31:09Z`, 1,245 chunks, 279 from
  the nine vault PDFs) and the refreshed coverage matrix (`npm run matrix` → 703 `node_links`; raw captures
  27 → 57, 40 of them PDF text line ranges; contradictions 21 → 11; gaps 96 → 90). `npm run gaps` re-run
  (64 targets, patent cooldown recorded).
- **Coverage bug fixed in `make-packet.mjs`**: the evidence links were keyed `smcEvidence` but read as
  `links['smc-evidence']`, so every packet had been omitting the node's existing SMC evidence records. Now 51
  evidence extracts across the packets (3 in Content Quality).
- **PDF text in the packets**: 27 PDF extracts across 13 packets (0 before); packet `provenance.vaultPdfText`
  (`documents` 9, `chunks` 279, `indexChunks` 1245) and a `coverage` block added; the Markdown prints a coverage
  line and the PDF provenance line; `coverage-matrix.mjs`'s stale "PDFs not text-extracted" gap is corrected.
- **Provenance and coverage validated**: `validate-kb.mjs` grew 45 → **52 checks (53 with `--drift`)**: built from
  the current index, node matches the chain, all 37 nodes covered exactly once, every one of the 370 extracts
  traceable to an index row and naming its query, extracts inside the coverage matrix, PDF text quoted, Markdown
  agrees with the JSON. All PASS.
- **`make-packet.mjs --astra`** writes the handoff `out/google-seo-astra-<category>.md`;
  **`out/google-seo-astra-gseo-quality.md`** (918 words) is the Content Quality handoff for Astra.
- **Progress register refreshed**: `progress.mjs derive --apply` rewrote `data/research/gseo-research-progress.json`
  (packet words 2,453–3,732; still 16 categories at `packet-ready`, 6 task links, 0 papers).

### Definition of done (R1)

- KB `npm run validate -- --drift` → **53 checks passed**; SMC `npm run validate` PASS (158 nodes, 719 records,
  11 tasks, 16 categories packet-ready, 0 errors, 1 known warning).
- The two monitoring views verified against the live Pages URL (see `docs/SESSION_NOTES.md`).
- `docs/CURRENT_STATE.md`, `docs/ACTIVE_MILESTONE.md`, `docs/SESSION_NOTES.md`, `docs/CHANGELOG.md` updated;
  committed and pushed.

### Not changed

No node status, evidence record, register entry or record `reviewStatus` moved; no new milestone, feature, view or
data schema. Milestone 2 (evidence adjudication) stays paused.

---

## Previous task — Milestone 5.5

Milestone 5.5 — evidence integration and source-health monitoring (complete 2026-12-27). Delivered in the same
session as the final KB1 infrastructure work: the run-log totals distinction, the activation of the six research
tasks, the validated import path for Astra's artefacts, PDF text extraction, and the Google SEO research progress
view.

### What was built

- **`#/research-health`** (`assets/js/research-monitor.js` + `assets/js/research-health.js`): the source-health
  digest, the due-gate backlog, the run log against the current repository totals, the re-review schedule derived
  from `lastReviewed` (180-day window, 30-day notice) and the tasks carrying a review date. The monitoring rules
  live once in `research-health.js` and `scripts/collect-sources.mjs` imports the same `FREQUENCY_HOURS` / `isDue`.
- **`#/research-progress`** (`assets/js/research-progress.js`): the sixteen Google SEO categories at the stage
  their artefacts support (packet ready → frontier analysis → critical review → adjudication → integrated), with a
  stage filter, an artefact checklist per category, task and paper links and live node counts.
- **`data/research/gseo-research-progress.json`** (`smc.research-progress.v1`): derived by `progress.mjs` in the
  KB, validated strictly here (fixed keys, 400-character string cap, no paths, stage == the stage its artefacts
  support, node counts equal to the chain, committed task/paper ids, `integrated` backed by a paper or an applied
  change) and re-derived by `validate-kb.mjs`.
- **Run-log totals**: `totals.scope: "newest-run"`, `totals.runId`, `totals.note`, `totals.records` →
  `totals.recordsAtRun`; the old key still validates with a migration warning; only a snapshot above the current
  total warns (`docs/DECISIONS.md` D-019).
- **Six research tasks activated** with the KB's `tasks.mjs import --apply` — the queue is 11 tasks, all open.
- **KB import path** (`imports.mjs`): papers merged into `smc-research-papers.json` with validation and rollback;
  adjudication proposals kept in the KB; evidence proposals staged with the record JSON printed. Neither
  adjudication nor evidence is ever applied while Milestone 2 is paused (`docs/DECISIONS.md` D-021).
- **PDF text**: the nine vault PDFs are text-layer files; MuPDF (PyMuPDF) extracts them into the gitignored
  `kb/pdf-text/`, keyed by each PDF's sha256; the index grew 966 → 1,245 chunks. Originals untouched
  (`docs/DECISIONS.md` D-022).

### Definition of done (M5.5)

- `npm run validate` PASS — 719 records now, 713 at `run-20261227T123129Z`, 11 tasks (11 open), 16 categories
  packet-ready, 0 errors, 1 known warning (empty repository register).
- `screenshots/tmp/test-m55.mjs` 36 checks pass; `screenshots/tmp/cdp-m55.mjs` → ALL CHECKS PASSED (40 checks).
- KB: `npm run validate -- --drift` → 45 checks passed.
- `docs/DECISIONS.md` D-019…D-022, `AGENTS.md` M5.5 mandate, `.clinerules/10` and `20`, project memory and
  `CHANGELOG.md` updated; committed and pushed; live Pages check recorded.

### Not changed

No node status, evidence record, register entry or record `reviewStatus` moved. Milestone 2 stays paused. Patent
collection (source in `error` after the throttle) and the `workflow` scope stay open, independent items.

---

## Previous task — KB1

KB1 — the local SMC Knowledge Base built over the read-only vault `D:\google-algo-wiki` (delivered 2026-12-27,
Astra-approved). The workspace is **`D:\SMC Knowledge Base`**: a separate local repository with **no remote**,
built from `docs/AUDIT-GOOGLE-ALGO-WIKI.md` §8 and kept outside this public repository. Nothing from the vault is
copied here.

### What was built

- **Index** — `kb/smc-kb.sqlite` (`smc.local-kb.schema.v1`, 61 MB, Node's built-in `node:sqlite` + FTS5) over the
  six archived hexdoc versions (8,317 module rows / 44,009 attribute rows), category counts, five version diffs,
  six tarballs with SHA-256, the wiki pages and raw captures (17, of which 9 PDF are inventoried but not
  text-extracted), authority tags parsed from the vault's own `SCHEMA.md`, 3,241 wikilink references, 247 field
  citations, and the SMC side (6 chains / 158 nodes, 25 evidence records, 713 records, 26 sources, 5 tasks).
  `kb/manifest.json` hashes all 11,039 vault files; `--drift` re-checks them.
- **Search** — `scripts/search.mjs`: exact field names, descriptions, modules, categories, versions, page text
  with line ranges, tags, field citations, SMC records and node links.
- **Coverage matrix** — 16 categories / 37 Google SEO nodes × (leaked identifiers, vault pages, raw captures,
  patents, court records, contradictions, SMC evidence, gaps), persisted in `node_links` and exported to
  `out/google-seo-coverage-matrix.{json,md}`. `exact` and `semantic` matches are labelled, never conflated with
  evidence.
- **Packets** — one `smc.evidence-packet.v1` packet per category (16), each with the objective, the claims and
  evidence, the extracts with provenance, the exact queries, contradictions, gaps and three self-contained
  prompts. First packet: Content Quality.
- **Evidence gaps** — 64 prioritised retrieval targets from the patent and court repositories, with existing
  related records named and the patent source's cooldown recorded; no request was made.
- **Task automation** — candidate tasks from the gaps (priority ordered), copyable Astra prompts, packet links in
  `details.nextStep`, and `tasks.mjs import` validated by this repository's own `task-rules.js` plus
  `scripts/validate-data.mjs` with rollback. The apply round trip was proven and then reverted: the committed
  queue is still 5 tasks.

### Definition of done (KB1)

- `npm run validate -- --drift` in `D:\SMC Knowledge Base`: **40 checks passed** (database, version counts, FTS
  coverage, manifest, matrix, gaps, 16 packets, task candidates, privacy boundary, vault drift).
- `npm run validate` here: PASS, 0 errors, 1 known warning; 158 nodes, 25 evidence records, 26 sources / 10
  repositories, 713 records, 5 tasks, 6 runs.
- Privacy review of `docs/AUDIT-GOOGLE-ALGO-WIKI.md`: the one verbatim leaked field description is now a
  paraphrase, the PDF/raw-capture counts are corrected to the measured 9 PDF / 2 TXT / 6 MD, and the knowledge
  base validator fails if the phrasing returns or any KB output appears in this repository.

### Not changed

No node status, evidence record, registry entry or task record moved. Evidence adjudication (Milestone 2) is still
paused.

---

## Previous task — Milestone 5.4

Milestone 5.4 — the research task engine (done 2026-12-27), plus the read-only audit of the owner's local Google
algorithm leak vault `D:\google-algo-wiki` (findings and recommended architecture in `docs/AUDIT-GOOGLE-ALGO-WIKI.md`,
awaiting Astra's decision; nothing was copied out of the vault).

### M5.4 — research task engine

- **Repository:** `research-tasks` (`dest: research-tasks`, `recordPrefix: task`, kind `task`,
  `data/research/research-tasks.json`, 5 owner-authored records, all `details.state: "open"`). Routing is
  data-driven: `app.js` opens the task queue for any repository whose registry entry declares the `task` kind.
- **States:** `details.state` is `open` | `in-progress` | `answered` | `blocked`; `answered` means the question was
  answered elsewhere, and the task itself proves nothing. `details.dueReview` is an optional `YYYY-MM-DD` review
  date (overdue / due within seven days / unscheduled), `details.paperId` an optional link to a committed paper,
  `details.blockedBy` an optional list of registered source ids, `details.nextStep` the next check to run.
- **View** (`#/research-tasks`): header counters per state, state filters (`aria-pressed` buttons), task cards with a
  labelled state badge, review-date chip, next step and a `Trail: task → paper → claim → evidence` disclosure that
  resolves every hop from loaded data (a paper that is not committed says "Not committed yet"; evidence chips read
  `primary checked` only where the evidence record already carries `primaryChecked`).
- **Workbench:** draft form for the fields above with the draft in `localStorage` (`smc.tasks.draft.v1`), emitted
  record JSON with copy/download, and a "Commit a task" import check that refuses an id already recorded (task ids are
  permanent and never re-used). **The view never writes the repository**; the owner pastes the JSON and commits it.
- **Validator:** `details.state` must be one of the four, a task may not be `promoted` or `auto-collected`,
  `details.paperId` must name a committed record (resolved after every records file is read, so registry order
  cannot change the answer), `details.blockedBy` entries must be registered `src-…` sources, `details.dueReview` must
  be `YYYY-MM-DD`; the run summary now prints the queue by state.

### Audit of `D:\google-algo-wiki` (read-only)

- 11,039 files / 71.7 MB, Obsidian vault, not a git repository; hexdoc `factors-index.json` 2,593 modules /
  14,031 attributes / 129 categories (2,033 summaries, 9,520 descriptions), six archived versions, 21 wiki pages
  (79,075 words), 17 raw captures, `raw/testimonies/`, `raw/assets/`, `wiki/concepts/` and `wiki/entities/` empty.
- Verdict: it can be the foundation of a local SMC Knowledge Base without being rebuilt — consumed **in place,
  read-only**, with a gitignored local index and evidence packets, never vendored into this public repository.

Next (at the time): **M5.5 (evidence integration and monitoring)** per `docs/NEXT_STEPS.md` — **since delivered**,
see the current task above. Owner items still open: the `workflow` scope for `.github/workflows/collect-sources.yml`,
the SparkToro leak record, the first SMC paper, and the patent throttle pause.

## Definition of done (M5.4)

- `assets/js/task-rules.js` and `assets/js/research-tasks.js` added; `app.js`, `app.css`, `scripts/validate-data.mjs`
  extended; no repository id hardcoded (routing on the declared `task` kind).
- `npm run validate` PASS (0 errors, 1 known warning) and the summary reports the task queue by state.
- `screenshots/tmp/test-task-rules.mjs` (21 checks) and `screenshots/tmp/test-tasks.mjs` (11 validator cases) pass.
- `docs/DECISIONS.md` D-017, mandates, project memory and `CHANGELOG.md` updated; committed and pushed.

## Status

Complete on 2026-12-27: `npm run validate` PASS — 158 nodes, 25 evidence records, 26 sources across 10 repositories,
713 collector records, **5 research tasks (5 open, 0 in progress, 0 answered, 0 blocked)**, 6 runs logged, 1 known
warning (`research-register.json: no repository-backed research ingested yet`). The task view renders all five
committed tasks with their labels and trails; nothing in the milestone writes a node status, an evidence record or
`research-register.json`. Evidence adjudication (Milestone 2) remains **paused**.

---

## Earlier task — Milestone 5.3

Milestone 5.3 — the SMC Research Papers workbench: templates, a research packet, validated record import and the tenth
repository (done 2026-12-27).

- **Repository:** `smc-research-papers` (`dest: research-smc-papers`, nav label "SMC Research Papers",
  `recordPrefix: spap`, kind `paper`, `data/research/smc-research-papers.json` — 0 records by design,
  `templatesFile: data/research/smc-paper-templates.json`, source `src-owner-smc-papers` manual). Sidebar: 17
  destinations; registry: 26 sources across 10 repositories.
- **Templates:** four principles and three templates (`tpl-evidence-review` 7 sections, `tpl-node-status-audit` 6,
  `tpl-chain-brief` 6) with `snake_case` section ids, prompts and `minWords` on the required sections (8–40 words).
- **Workbench** (`#/research-smc-papers`): claim card, answer form with live word-count chips, research packet
  (`smc.research-packet.v1`), committed papers, templates, evidence triage (newest-run digest + up to five suggested
  records per claim) and "Commit a paper" (paste a record JSON → validated → listed as waiting to be committed). The
  draft is browser-local (`smc.papers.draft.v1`); the pending list is memory-only; **the workbench never writes the
  repository** — the owner pastes the emitted JSON and commits it.
- **Record shape:** `spap-<slug>`, `kind: "paper"`, `provenance: "owner-authored"`, `reviewStatus` never `"promoted"`,
  `nodeIds` of real nodes, `details.templateId`, `details.revisions[]` 1…n with `importedAt` and `sections[]`; every
  required answer of every version checked against the template minimum; `url: null` allowed for this repository only.
- **Validator scope:** the paper rules key on `repo.templatesFile`, never on `kind === 'paper'`, so the 24 arXiv paper
  records in `research-papers` are untouched.

A paper reports recorded evidence: it never adds an evidence record, never changes a node `status`, `evidence.json`,
`reviewStatus`, `nodeIds` or `firstSeen`, and can never be `promoted`. Evidence adjudication (Milestone 2) is still
**paused**.

## Definition of done

- Templates file and empty records file registered in `data/research/sources.json`; `#/research-smc-papers` in
  `index.html`; `app.js`, `data.js`, `app.css` and `scripts/validate-data.mjs` extended.
- `npm run validate` PASS (0 errors, 1 pre-existing warning: 158 nodes, 26 sources, 713 records, 5 runs).
- `screenshots/tmp/test-papers.mjs`, `test-triage.mjs`, `test-paper-validate.mjs` pass.
- Browser harness `screenshots/tmp/cdp-m53.mjs` → ALL CHECKS PASSED (draft, packet, record JSON, import, refused
  duplicate, v2 continuation, reload persistence, `#/research-papers` and `#/chain/google-seo` unchanged, 390px clean,
  no console errors).
- Decision `D-015`, mandates (`AGENTS.md`, `.clinerules/10-data-and-evidence.md`), project memory and `CHANGELOG.md`
  updated; committed and pushed (`e43f502`), then live-verified on the Pages URL.

## Status

Complete on 2026-12-27: code, registry, templates, docs and the browser harness all pass, `npm run validate` is clean
(0 errors, 1 pre-existing warning), and the milestone is committed and pushed as **`e43f502`**. Live verification
against the Pages URL (`screenshots/tmp/live-m53.mjs`, run 2026-12-27) passed and is recorded in
`docs/CURRENT_STATE.md`: `#/research-smc-papers` present, the three new modules 200, `smc-research-papers.json` 0
records with `templatesFile` set, `smc-paper-templates.json` 4 principles / templates 7-6-6, `google-patents.json` 94,
`collection-status.json` 5 runs (newest `run-20261227T120038Z`), `sources.json` 10 repositories / 26 sources.

Carried in the same commit: `data/research/algorithm-leaks.json` gained the owner-authored
`gleak-ipullrank-content-warehouse-docs` record with `src-ipullrank-algo-leak` (manual), and patent discovery continued
(`discovery.maxWatch` 45 → 150; patents 45 → 94, watch 94/150; the latest run added 0, with 52 of the 94 watched pages
answering and four `HTTP 429` samples kept in `errors`).

Two owner items remain open and are **not** part of this milestone's code: the `workflow` scope needed to push
`.github/workflows/collect-sources.yml` (see `docs/SESSION_NOTES.md` → "Blocked: the workflow file is not on GitHub
yet"), and the SparkToro leak record (`src-sparktoro-document-leak` stays a manual-entry source with 0 records). The
first SMC paper itself is also owner work: the records file stays empty until the owner commits one.

Next: resume patent discovery in paced batches, then Milestone 5.4 (research task engine) and M5.5 (evidence
integration) per `docs/NEXT_STEPS.md`.
