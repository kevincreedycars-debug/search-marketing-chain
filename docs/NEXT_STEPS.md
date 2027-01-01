# NEXT STEPS

## Milestone 11 — controlled optimisation implementation, approval and verification (complete, 2026-12-28)

Delivered: the M10 audit review (observed conditions, declared intent, incomplete-crawl rules — D-031), the change
rules (`assets/js/change-rules.js`), the lifecycle engine (`scripts/change-engine.mjs`), the execution adapter contract
and the one implemented adapter (`scripts/exec-adapters.mjs`, `data/execution-adapters.json`), the change CLI
(`scripts/change.mjs`), the loopback control bridge (`scripts/change-server.mjs`, 127.0.0.1:8790), the extended
private store (`smc.audit-store.v2`), the dashboard changes panel, the eleventh architecture layer and the five-proposal
synthetic change lifecycle in the demonstration record. Suites: `test:changes` 73, `test:lifecycle` 47,
`test:bridge` 12. See `docs/ACTIVE_MILESTONE.md` and `docs/DECISIONS.md` D-030 / D-031.

Next, on owner direction:

- **Point it at the first real website.** Register it privately with an execution target and the intent you declare
  (`npm run audit -- add … --adapter adp-static-files --root <working copy> --intent intent.json`, or record intent
  later with `npm run change -- intent --website <id> --file intent.json`), then `npm run audit -- run`,
  `npm run change -- propose`, `npm run change -- approve`, `npm run change -- execute`. The adapter only ever writes a
  local working copy on this machine; a live website needs a real adapter first.
- **A second execution adapter** (WordPress, WooCommerce, Shopify or Magento) is a registry entry in
  `data/execution-adapters.json` plus a file implementing the nine-method contract; it would still be gated by risk,
  permission, backup and verification, and it would need an owner-held credential and a recorded read test.
- **High-risk kinds** (canonical, robots, noindex, redirect) stay `manualOnly` until a dedicated capability exists and
  has been validated on a controlled site.
- **Milestone 12 (measurement)** is not started: a verified change resolves a technical issue and never claims a
  ranking, traffic or revenue outcome.

## Milestone 10 — the operational website audit engine (complete, 2026-12-28)

Delivered: the local read-only crawler (`scripts/crawl.mjs`, the `int-crawl` implementation), the check registry
(`assets/js/audit-rules.js`: 30 checks across 12 modules, **19 implemented, 11 blocked**), the private SQLite store
(`scripts/audit-store.mjs` in gitignored `audit/`), the CLI (`scripts/audit.mjs`: `add`, `crawl`, `audit`, `run`,
`import-sf`, `tasks`, `report`, `demo`, `serve`), the task engine (stable ids, dedupe, history, resolution, the
documented priority formula), the Screaming Frog import (`scripts/sf-import.mjs`), the loopback read-only bridge
(`scripts/audit-server.mjs`, 127.0.0.1:8789), the `#/website-audits` view (`assets/js/website-audits.js`) and the
committed synthetic demonstration record (`data/website-audit-demo.json`: 22 URLs, 42 links, 30 findings — 16 failed
— and 16 open tasks). The controlled test site lives in `scripts/fixtures/test-site/` with a README of seeded faults.
Sidebar: 25 destinations; chip "Milestone 10 · Website audit engine". See `docs/ACTIVE_MILESTONE.md` and
`docs/DECISIONS.md` D-029.

Next, on owner direction:

- **Audit the first real website** (`npm run audit -- add …`, then `run`, then `report`; `npm run audit:serve` and
  `http://localhost:4173` to read it on `#/website-audits`). A crawl needs no credential; the owner's approval of the
  target is the only gate. Nothing about the target is committed or published.
- **Unblock checks one capability at a time**: a renderer (render parity, mobile parity), Search Console (index
  coverage), GA4 (Core Web Vitals and outcomes), a schema validator, an extraction step, the private backend.
- **Screaming Frog exports** can be audited today with `import-sf`; only the Internal: All and All Inlinks layouts are
  tested.
- **Milestone 11 is not started**: the next direction is the owner's.

## Milestone 2 — Evidence adjudication (paused, not the next action)

1. **Adjudicate Google SEO chain against primary sources.** Work category by category, in order: URL discovery, crawl
   accessibility, rendering, indexing, canonicalisation, query interpretation, candidate retrieval, intent, relevance,
   link analysis, authority, content quality, freshness, page experience, spam adjustments, result presentation.
   Progress: categories 1–4 adjudicated 2026-12-21 (11 nodes, all confirmed; next: canonicalisation).
2. **Record evidence properly.** Every promotion to green needs an `evidence.json` record with `primaryChecked: true`
   and a scope note that limits the claim to what the source actually states.
3. **Build the Bing SEO primary-source set.** Bing Webmaster Guidelines are client-rendered; capture their text via
   a retrieval method that renders JavaScript, or use official Bing Webmaster blog posts, before promoting nodes.
4. **Write separate AEO chains.** Do not copy Google AEO into ChatGPT AEO or Claude AEO; each engine's
   retrieval/answer pipeline must be evidenced independently (OpenAI and Anthropic documentation, help centres,
   published behaviour).
5. **Research register.** Start `data/research/research-register.json` with the first ingested items carried over from
   the Inbox, so repository-backed research begins to exist.

## Milestone 3 — Workflow depth

- Optimisation action → research node coverage matrix and gap detection (which actions lack cross-engine evidence).
- Per-engine audit checklists derived from confirmed nodes.
- Import/export merge review UI (diff between local `localStorage` research and the repository register).

## Milestone 4 — Research repositories (complete, v0.5, 2026-12-26)

Delivered: the seven commit-backed repositories as first-class destinations, 14 registered sources with measured
connection status and 446 collected records (read-only). See `docs/ACTIVE_MILESTONE.md` and `docs/DECISIONS.md`
D-012. Optional follow-ups, only on direction:

- Refresh the repositories by re-running `npm run collect` (`node scripts/collect-sources.mjs`); the four blocked
  sources stay blocked until a permitted retrieval route exists.
- A record → research-node link (adjudication), which needs Milestone 2 and is the only path from a record to green.

## Milestone 7 — the Search Marketing Engine and the architecture map (complete, 2026-12-27)

Delivered: the platform rebrand to the **Search Marketing Engine** (presentation only — repository, Pages URL, routes,
record-id prefixes and every `smc*` storage key unchanged, D-025) and `#/architecture`, the new landing route: nine
layers in the order a signal travels, 45 modules, a maturity derived from what actually backs each module
(`32 Live | 7 Local only | 1 Paused | 5 Planned`), one rail per layer and travelling-light flows between the running
modules only. Planned and paused modules carry no chip and an idle layer draws no flow, so the map cannot flatter the
platform (D-026). Sidebar: 22 destinations; chip "Milestone 7 · Platform map". See `docs/ACTIVE_MILESTONE.md`.

Optional follow-ups, only on direction:

- A human visual pass over the map at desktop and phone widths (verified headlessly: 42 local checks, 25 live checks).
- The old name still lives in the paper repository's own data — its name and description in `data/research/sources.json`,
  the `index.html` nav label and the `README.md` destination row — because that repository id, its `spap` prefix and
  its 24 records are one package. Renaming it is an owner decision, not a find-and-replace (D-025).
- Maturity is declared per module in `assets/js/architecture.js` from what actually backs it (only the repository rows
  derive it: `browserLocal ? 'local' : 'live'`), so it is edited when the thing it describes changes — never to flatter
  the map. The five `planned` modules (the portfolio and feedback layers) stay planned until they are built; the two
  `paused` modules are the registry-missing fallback and the adjudication pass (Milestone 2).

## Milestone 8 — the optimisation-module framework (complete, 2026-12-28)

Delivered: one standard 15-field module interface and a registry of 12 optimisation modules
(`data/optimisation-modules.json`, `smc.optimisation-modules.v1`) with 9 integration interfaces, every one a
**placeholder**; the pure rules in `assets/js/module-rules.js` (shared by the validator, `npm run test:modules` and the
view); the destination `#/optimisation-modules` — digest, orchestration plan in dependency-then-priority order,
integration interfaces and the module interface — reading `12 modules in the plan | 12 planned | 1 awaiting data |
11 waiting on a dependency | 0 executable | 9 integration interfaces · 0 implemented`. A module is a definition, not a
finding: maturity is what backs it in this build, the evidence reading is derived from the nodes it names, and
`promoted` / `status` / `evidenceId` / `reviewStatus` are refused on the registry. Sidebar: 23 destinations; chip
"Milestone 8 · Optimisation modules". See `docs/ACTIVE_MILESTONE.md` and `docs/DECISIONS.md` D-027.

Optional follow-ups, only on direction:

- The first **real** integration interface: an interface becomes `implemented` (with `implementedBy` naming a file that
  exists in this repository) only when something actually reads or writes through it. Until then no module can be
  executable, and the validator fails if one is claimed to be.
- A human visual pass over `#/optimisation-modules` at desktop and phone widths (verified headlessly: 42 local
  checks).
- Module wording review: `auditLogic` / `recommendations` / `verification` / `performance` on the 12 modules are
  declared definitions for review, tightened against the nodes they name as a data edit with no new nodes.

## Milestone 9 — the Website Registry and Connectivity Framework (complete, 2026-12-28)

Delivered: the permanent website registry (`data/website-registry.json`, `smc.website-registry.v1`) with its
persistence contract, 16-field website interface, 2 portfolios and 3 **synthetic** websites on reserved domains; the
connector contracts (`data/website-connectors.json`) for WordPress, WooCommerce, Shopify, Magento, a generic crawl,
Search Console, GA4, Google Ads, Supabase and n8n, every one `untested`; the rules once in
`assets/js/website-rules.js`; the browser-local store `smc.websites.v1` (`assets/js/website-store.js`); the
`#/websites` and `#/websites/<website-id>` views (`assets/js/websites.js`); the bridge to the 12 optimisation modules,
with `int-portfolio` **implemented** and `int-crawl` added; the architecture map's portfolio layer rebuilt (47 modules,
nine layers). Reading today: `3 websites (3 synthetic) | 10 connectors · 0 tested | 0 connected sources | 0 of 36
module-site pairs eligible | 10 integration interfaces · 1 implemented`. Sidebar: 24 destinations; chip "Milestone 9 ·
Website registry". See `docs/ACTIVE_MILESTONE.md` and `docs/DECISIONS.md` D-028.

Optional follow-ups, only on direction:

- **The first real connection.** One connector on one website needs an owner-held read-only credential and the
  validation check its contract states (`wordpress`, `woocommerce`, `shopify`, `magento` → `int-cms`; a crawl needs no
  credential at all). Only a recorded read test (`validatedAt` + `testRef`) may set `connected`, and a synthetic record
  may never carry it.
- **The private backend, if the owner authorises it.** A Supabase project with tables for audit results, change
  history and measurement snapshots, row-level security and a restricted key; any write needs a server or edge
  function, because a browser cannot hold a service-role key. Until then the registry is synthetic-committed plus
  browser-local.
- A **crawl renderer** if the render comparison a module asks for is ever wanted: `conn-generic-crawl` sees the server
  HTML only.
- A human visual pass over `#/websites` at desktop and phone widths (verified headlessly: 73 checks).
- **Milestone 10 is not started**: the next direction is the owner's.

## Milestone 6 — Research intake and experiment management (complete, 2026-12-27)

Delivered: `+ Add Research` on every screen (Links, Paste text, Upload, Note, Experiment) with an assigned source
type, a permanent `sub-YYYYMMDD-xxxx` id, the submission date and a six-state processing status; the private intake
queue `#/research-intake`; the loopback intake bridge and the `npm run intake` ingest in the local Knowledge Base
(PDF text via MuPDF, DOCX text via `node:zlib`, dedupe, index, status feed); the outcome-classification
infrastructure that never promotes; and the SEO Experiment Register `#/seo-experiments` over the owner-committed
`data/research/seo-experiments.json`. See `docs/ACTIVE_MILESTONE.md` and `docs/DECISIONS.md` D-023 / D-024.

Optional follow-ups, only on direction:

- Run `npm run intake-server` in `D:\SMC Knowledge Base` while adding research, then `npm run intake -- ingest
  --apply`; `npm run intake -- show <id>` is how Astra reads a submission.
- The first committed experiment record in `data/research/seo-experiments.json` (the register ships empty).
- A classification workflow that files a submission's outcome against a task or a paper — this is Milestone 2
  (paused), and nothing in the intake may be promoted without it.
- A Google Drive inbox, only if the owner authorises an OAuth client and a token server (D-023 explains why it is
  not built); URL fetching and screenshot OCR are likewise deliberate non-goals for now.

## Milestone 5 — Automation (in progress, 2026-12-27)

Delivered: M5.1 scheduled collection and the run log (`18f7153`), M5.2 source expansion — the Industry News
repository (7 publisher feeds, 95 records), two more DOJ sources, patent forward-citation discovery (9 → 45 patents) and
measured `error` / `disconnected` write-back — **M5.3, the SMC Research Papers workbench** (2026-12-27): the tenth
repository `smc-research-papers` with its three templates, the template → research packet → committed record JSON flow,
read-only evidence triage over the whole collection and the `spap-…` paper schema — and **M5.4, the research task
engine** (2026-12-27): the `research-tasks` queue with its four states, optional paper link, review date, blocking
sources and next step, the task → paper → claim → evidence trail, the draft workbench and the import check
(`docs/DECISIONS.md` D-017). Registry: 26 sources across 10 repositories; 713 records across 9 records files (one of
them, `smc-research-papers`, empty by design until the owner commits the first paper); 5 research tasks (5 open);
6 runs logged; patents at 94 of a 150 watch cap. See `docs/ACTIVE_MILESTONE.md` and `docs/DECISIONS.md`
D-013 / D-014 / D-015 / D-016 / D-017.

**Delivered — M5.5: evidence integration and source-health monitoring (2026-12-27).** `#/research-health` (source
digest, due-gate backlog, run snapshot against the current totals, re-review schedule from `lastReviewed`, tasks
with a review date) and `#/research-progress` (the 16 Google SEO categories at the stage their artefacts support),
the derived ledger `data/research/gseo-research-progress.json` (D-020), the run-log totals distinction (D-019), the
KB import path for papers / adjudication proposals / evidence proposals (D-021) and MuPDF text extraction for the
nine vault PDFs (D-022). The six candidate research tasks were activated (queue 5 → 11, all open). The re-review
schedule is a schedule only: re-adjudication stays with Milestone 2, which is paused.

**Delivered — local Knowledge Base from `D:\google-algo-wiki` (KB1, 2026-12-27; Astra-approved).** The workspace is
`D:\SMC Knowledge Base` (no remote; `kb/`, `out/`, `packets/`, `research/`, `proposals/` gitignored): SQLite + FTS5
index over the six archived hexdoc versions, the vault's written pages and the PDF text, a search CLI, the Google
SEO coverage matrix (16 categories / 37 nodes), one `smc.evidence-packet.v1` packet per category, an evidence-gap
retrieval plan, task automation with a validated import, a progress ledger and the import path for Astra's papers,
adjudication proposals and evidence proposals. Nothing is vendored into this repository and a packet is a lead
document — never evidence, never a promotion (`docs/DECISIONS.md` D-018). The sixteen packets were regenerated on
the rebuilt index on 2026-12-27 (R1: 27 PDF extracts, the nodes' existing evidence records restored, provenance and
coverage validated, ledger refreshed) and the Content Quality handoff `out/google-seo-astra-gseo-quality.md` is
ready. Next inside the KB, on direction: Astra works the Content Quality packet, then the other fifteen; refresh
the vocabulary in `config\seo-terms.json` where the matrix shows `no-leak-match`; refresh the gaps after the patent
cooldown clears.

Next, only on direction — **the research programme itself**: Astra works a packet's three prompts in order, the
answers are imported (`imports.mjs`, then `progress -- derive --apply`) and the stage on `#/research-progress`
advances from the artefacts. A human visual pass over the two monitoring views and the first SMC paper are the only
M5.5 follow-ups; patent collection stays independent.

**Landed on 2026-12-31:** `.github/workflows/collect-sources.yml` was published in `c84391a` once the `workflow` scope
was granted. The schedule now exists: it runs daily at 05:17 UTC and on `workflow_dispatch`, commits its own results to
`main` and requests the Pages rebuild. Its first run, the manual dispatch `run-20261231T140605Z`, added 51 records and
committed them as `7f7464f`; the schedule fired on its own on 2027-01-01 (`run-20270101T134541Z`, +5 records, committed
as `e3d6049`). Local `npm run collect` runs still work and write to the same run log. Statements further
down this file that the workflow file is untracked describe the position before that date and are superseded.

Open owner items carried from M5.3:

- **The first paper.** `data/research/smc-research-papers.json` holds 0 records; the workbench drafts a paper and emits
  the record JSON, and the owner commits it (the view never writes the file).
- **Patent pacing.** Watch is 94/150 and the source is throttled: 900 ms answered 52 of 94 pages (four `HTTP 429`
  samples), and the next batch at 2500 ms answered none of the 94, so `src-google-patents-document-pages` now reads
  `connectionStatus: "error"` while its 94 records stay in the repository (`docs/DECISIONS.md` D-016). Wait hours, not
  minutes, before the next `node scripts/collect-sources.mjs --only=src-google-patents-document-pages` attempt, and raise
  `SMC_POLITE_DELAY_MS` for that run if it still throttles.
- **The SparkToro leak record** stays owner-supplied (`src-sparktoro-document-leak` is `manual`, 0 records); never
  overwrite it — the committed leak record is iPullRank's.

Next candidates (M5.4 → M5.5), only on direction:

- **M5.4 — research task engine:** make `research-tasks` the actionable queue behind a paper — tasks with `status`
  (`open` / `in-progress` / `answered` / `blocked`), `nodeIds`, a `paperId` link to an SMC paper and a due-review date,
  drafted in a browser view (draft in `localStorage`, emitted record JSON committed by hand, the same never-writes rule as
  M5.3), plus the task → paper → evidence trail shown in the repository view.
- **M5.5 — evidence integration and monitoring:** a source-health digest from the run log (consecutive failures,
  `lastSuccessfulCheck` age, due-gating backlog) and re-review scheduling from `lastReviewed` (still blocked on
  Milestone 2 being unpaused).

Still requires Milestone 2 (paused): article retrieval and extraction into draft research records for Astra review,
the evidence adjudication workflow with Astra sign-off, and a record → research-node link (the only path from a record
to green). A paper reports recorded evidence; it never adds evidence, changes a node `status` or is `promoted`.
