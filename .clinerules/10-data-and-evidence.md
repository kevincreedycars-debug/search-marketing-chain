# Cline rule 10 — data, evidence and IDs

## Data files

- Chain data: `data/chains/<chain-id>.json` (google-seo, bing-seo, google-aeo, chatgpt-aeo, claude-aeo).
- Optimisation chain: `data/master-optimisation.json`.
- Evidence records: `data/evidence.json`.
- Repository-validated research: `data/research/research-register.json`.
- Presentation code must never hardcode chain content, node names or progress numbers.

## ID conventions (permanent, never re-used)

- Category: `<chain-prefix>-<slug>` e.g. `gseo-crawl`.
- Node: `<category-id>-<slug>` e.g. `gseo-crawl-robots-txt`.
- Child node: `<parent-node-id>-<slug>` e.g. `gseo-crawl-robots-txt-disallow`.
- Optimisation action: `moc-<category-slug>-<action-slug>`.
- Evidence: `ev-<short-slug>`.
- Research entry: `RES-0001`, `RES-0002`, … allocated monotonically by the app.

Chain prefixes: `gseo`, `bseo`, `gaeo`, `caeo` (ChatGPT AEO), `claeo` (Claude AEO), `moc`.

## Research intake (M6)

- A submission is a **private pointer**: `sub-YYYYMMDD-xxxx` (permanent, never re-used), `submittedAt`,
  `sourceType` (`url`, `x-thread`, `substack`, `pdf`, `docx`, `txt`, `markdown`, `image`, `text`, `note`,
  `experiment`), one of the six statuses (`submitted`, `processing`, `awaiting-analysis`, `analysed`, `integrated`,
  `blocked`) and a `provenance` block naming the URL, the file (name, mime, bytes, sha256) or the pasted text. The
  rules live once in `assets/js/intake-rules.js` and are re-used by `scripts/intake.mjs` and
  `scripts/validate-kb.mjs`.
- **Nothing private is committed here.** The record lives in `localStorage smc.intake.v1`, file bytes in
  IndexedDB `smc-intake/files`; both travel only to the loopback bridge (`scripts/intake-server.mjs` in the
  Knowledge Base) or to an exported bundle the owner drops into `intake/incoming/`. Never add an intake record, a
  file or a bundle to `data/`, and never fetch a submitted URL.
- **A submission is never evidence**: no node `status`, no `data/evidence.json` record, no
  `research-register.json` entry, and a submission is never `promoted`. An outcome classification
  (`supports-claim`, `challenges-claim`, `proposes-mechanism`, `proposes-experiment`, `no-action`) is a lead; the
  finding keeps its provenance and its `nodeIds`.
- **`data/research/seo-experiments.json`** (`smc.seo-experiments.v1`, `exp-<slug>`) is owner-committed: required
  fields `name`, `testSite`, `hypothesis`, `methodology`, `control`, `treatment`, `baseline[]`, `status`
  (`proposed`, `approved`, `active`, `paused`, `completed`, `abandoned`); optional `startDate`, `endDate`,
  `results`, `conclusions`, `nodeIds`; a `completed` experiment needs `conclusions`. It may not carry `promoted`,
  `evidenceId` or `evidenceIds`, and the dashboard never creates or launches a test.

## Evidence discipline

- `status` on a node is either `"confirmed"` (green) or `"suspected"` (orange). Orange is the default.
- A node may only be `"confirmed"` when `evidence` cites at least one record with `primaryChecked: true`
  that supports the exact claim as worded, and the claim is scoped to what the source states.
- Every node needs: `claim`, `explanation`, `evidence`, `limitations`, `questions`, `recommendations`, `related`, `lastReviewed`.
- Never invent URLs, quotes, dates, patents or test results. If unsure, record an outstanding question instead.
- New nodes default to `"suspected"` with `lastReviewed` set to the date they were added.

## Research repositories (v0.5)

- Source registry: `data/research/sources.json` — `repositories[]` (id, name, `dest`, `recordPrefix`, `kinds`,
  `recordsFile`, `storage`, `submission`, tagline, description) and `sources[]` (publisher, collection method and
  frequency, robots policy, access, connection status, last attempted/successful check, discovered records, errors,
  limitations, notes).
- Collected records: `data/research/<repository-id>.json` — `counts`, `kindLimitations`, `sourceIds`, `updated`,
  `collectedAt`, `records[]`. Record IDs use the repository `recordPrefix` (`alu`, `gdoc`, `gleak`, `gpat`, `gcourt`,
  `ind`, `rpap`, `task`) and are permanent. `industry-research` is browser-local (`dest: research-industry`, owner
  submissions through the Research Inbox), so it has no `recordsFile` and no `recordPrefix`.
- `connectionStatus` is measured by `scripts/collect-sources.mjs` from a real fetch (`connected`, `blocked`,
  `manual`, `not-configured`, `error`, `disconnected`). Never mark a source connected because its URL is listed;
  `error` / `disconnected` need `consecutiveFailures >= 1` and the reason in `errors`.
- Records are **read-only pointers**. Presenting a record must not change a node `status`, add an evidence record or
  touch `research-register.json`. `reviewStatus` stays `unreviewed` and `nodeIds` stays empty until adjudication.
- Destinations, counters and lists are derived from the registry at render time; never hardcode a repository name,
  record count or connection status in a view or in `app.js`.

## Collection runs (M5.1)

- Run log: `data/research/collection-status.json` (`smc.collection-status.v1`) — `runs[]` newest first, capped at 30,
  each with a permanent `runId` (`run-YYYYMMDDTHHMMSSZ`), `trigger`, `partial`/`only`, timings, `attempted`,
  `succeeded`, `failed`, `checkOnly`, `skippedNotDue`, `added`, `revised`, per-repository `repositories[]` and
  `failures[]`; plus top-level `lastSuccessAt`, `totals` and `updated`/`collectedAt`. The collector writes it; nothing
  else edits it. `scripts/validate-data.mjs` enforces the schema, run-id uniqueness, ordering and count consistency.
- `totals` is a **snapshot of the newest run**, never the current repository totals: `totals.scope` is
  `"newest-run"`, `totals.runId` names the run, and the record count is `totals.recordsAtRun` (renamed from
  `totals.records` in D-019; the old key still validates with a migration warning). A snapshot below the current
  total is normal drift after a hand-committed paper or task import and is not warned about; a snapshot above it
  is warned about because records were removed. The current totals are computed from the records files by the
  validator and shown beside the snapshot in the dashboard.
- Per-source health lives in `data/research/sources.json`: `lastRunOutcome` (`connected` | `blocked` | `disconnected`
  | `error` | `check-only`), `lastRunRecords`, `consecutiveFailures`, `lastAttemptedCheck`, `lastSuccessfulCheck`.
  Written only from a real fetch — never inferred from a listed URL.
- Due-gating: a source is fetched only when `collectionFrequency` has elapsed; `--force` and `--only=` bypass it.
  A source that is not due is `skippedNotDue`, not a failure.
- A run is a log, not evidence. It must never change a node `status`, add an evidence record, edit
  `research-register.json` or overwrite a record's `reviewStatus`, `nodeIds` or `firstSeen`.
- Presentation reads the run log optionally (`data.js` → `state.collectionStatus`). Never hardcode a run id, run
  count, timestamp or per-source outcome in a view.

## Source expansion: industry news and patent discovery (M5.2)

- `industry-news` (`dest: research-news`, `recordPrefix: ind`, kind `industry-post`,
  `data/research/industry-news.json`) holds publisher RSS items from one feed per source. A feed source carries its own
  `idPrefix` (`ind-sej`, `ind-srt`, `ind-ahrefs`, `ind-semrush`, `ind-wordstream`, `ind-bing`, `ind-moz`) so ids from
  different feeds cannot collide. A record is the publisher's own headline, summary, author, categories and date — never
  the article text, and the publisher's own footer or a redirect URL is stored as printed and noted in `limitations`.
  `industry-post` is commentary: it can never confirm a node.
- Patent discovery lives in the `src-google-patents-document-pages` source: `watch[]` (publication numbers read one
  document page at a time) plus `discovery: { relation: "forwardReferences", assigneeFilter: "Google", maxWatch }`. The
  collector may only grow the watch list from the "Cited By" rows printed on those pages, only for rows whose printed
  assignee matches the filter, and only up to `maxWatch`; one generation per run. A discovered record keeps
  `details.discoveredFrom` (`publicationNumber`, `relation`, `citedByAssignee`) and never loses it.
- Discovery is still a pointer, not a finding: a patent is not proof of deployment and never changes a node `status`.
- `totals.sources` is the registry size at the newest run, so it may be smaller than the registry after a new source is
  registered (validator warning, `docs/DECISIONS.md` D-014); it is an error only when larger.

## SMC Research Papers (M5.3)

- `data/research/smc-paper-templates.json` (`smc.paper-templates.v1`) is data, not code: `principles[]` (four
  statements) and `templates[]` (`tpl-<slug>`, `name`, `purpose`, `sections[]`). Section ids use `SECTION_ID`
  (`snake_case`, e.g. `open_questions`); template and record ids use `SLUG`. Every template needs at least two
  sections and at least one required section, and a required section must declare `minWords` (8–40 in the current set).
- `data/research/smc-research-papers.json` (`recordPrefix: spap`, kind `paper`, `submission: owner`, source
  `src-owner-smc-papers`) is the owner-written repository. It declares `templatesFile`; **that field is the
  discriminator**, never `kind === "paper"` — the 24 arXiv `paper` records in `research-papers` are untouched by the
  paper rules. The file holds 0 records until the owner commits one.
- A paper record is a **versioned report**: `details.templateId`, `details.templateName` and `details.revisions[]`
  running 1…n, each revision carrying `version`, `importedAt`, `template`, `templateSchema`, `packetSchema` and
  `sections[]` (`id`, `label`, `answer`). `url` may be `null` here and nowhere else in the collection.
- `reviewStatus` can never be `promoted`: a paper reports evidence that is already recorded. It never adds an evidence
  record, never changes a node `status`, and never edits `evidence.json` or `research-register.json`. Every required
  section of every revision must meet its `minWords` before it can be committed.
- The workbench never writes the repository. The draft lives in `localStorage` (`smc.papers.draft.v1`), the pending
  import list is memory only, and the import merge rule accepts a new id or a revision at `latest + 1` — an earlier
  revision is never rewritten. Triage suggestions are a lead: they never write `nodeIds` or `reviewStatus`.

## Compatibility

Any schema change must be backward compatible or include a migration in `assets/js/research-store.js`
and a note in `docs/DECISIONS.md`. Run `npm run validate` after any data edit.

## Research tasks (M5.4)

- `data/research/research-tasks.json` (`recordPrefix: task`, kind `task`, source `src-owner-research-tasks`, `manual`)
  is the queue of open questions. A task is **never evidence**: it may not be `reviewStatus: "promoted"` and its
  `provenance` is always `owner-authored` (the collector never writes this file).
- `details.state` is required and one of `open` | `in-progress` | `answered` | `blocked`; it is the only progress a
  task carries. Optional: `details.paperId` (must name a committed record — checked after every records file is read),
  `details.dueReview` (`YYYY-MM-DD`), `details.blockedBy` (registered `src-…` ids) and `details.nextStep`.
- Task ids are permanent: `nextTaskId` in `assets/js/task-rules.js` never re-uses one, and the import check refuses an
  id already recorded. A task's draft lives in `localStorage` (`smc.tasks.draft.v1`); the view never writes the file.
- `app.js` routes a repository to the task queue when its registry entry declares the `task` kind — never by a
  repository id. The task → paper → claim → evidence trail is derived at render time and is a reading aid, not a link
  record: it never writes `nodeIds` or `reviewStatus`.

## Local Knowledge Base (KB1)

- An external local vault (for example `D:\google-algo-wiki`) is read-only. Nothing from it is committed, uploaded or
  copied into `data/`; the Knowledge Base lives in a separate local workspace (`D:\SMC Knowledge Base`) with no git
  remote, and its index, matrices and packets are gitignored there (`docs/DECISIONS.md` D-018).
- A packet built from a vault is a lead document (`status: "lead-document"`). A field name existing in a leaked
  package does not confirm a claim, a weighting or a mechanism, and no packet may change a node `status` or add an
  evidence record. `exact` (leaked identifier) and `semantic` (description or prose) matches are labelled and never
  conflated.
- The only KB writes into this repository are two validated imports, each with a backup and a rollback on failure:
  `data/research/research-tasks.json` via `tasks.mjs import --apply` (own task rules) and
  `data/research/smc-research-papers.json` via `imports.mjs paper --apply` (own paper rules); task candidates are
  `owner-authored`, `unreviewed`, `details.state: "open"` and never `promoted`.
- Adjudication proposals (`imports.mjs adjudication`) stay in the KB workspace and evidence proposals
  (`imports.mjs evidence`) are staged in `proposals/evidence/`: neither ever writes `data/evidence.json`, a chain
  file or `research-register.json` (`docs/DECISIONS.md` D-021). Milestone 2 stays paused.
- The one derived artefact that crosses into this repository is `data/research/gseo-research-progress.json`
  (`smc.research-progress.v1`), written by `progress.mjs derive --apply`: stage flags, counts and dates per Google
  SEO category only. The validator allows only fixed keys, caps every string at 400 characters and refuses
  filesystem paths, so no packet text, vault path or field name can ride along (`docs/DECISIONS.md` D-020).
- The vault PDFs are indexed from locally extracted text (`kb/pdf-text/`, MuPDF/PyMuPDF), keyed by each PDF's
  sha256; the PDFs themselves are never modified or copied (`docs/DECISIONS.md` D-022).
- The public audit document `docs/AUDIT-GOOGLE-ALGO-WIKI.md` carries no verbatim leaked extract; the KB validator
  fails if the paraphrased phrasing returns or any KB output appears in this repository.

## Research monitoring and progress (M5.5)

- `data/research/gseo-research-progress.json` (`smc.research-progress.v1`): `chain`, `updated`, `stages[]` (the
  five stages in order: `packet-ready`, `frontier-analysis`, `critical-review`, `adjudication`, `integrated`, each
  with its `artefact`) and `categories[]` in chain order, each with `categoryId`, `categoryName`, `stage`,
  `nodes`, `confirmed`, `artefacts` (`packet` `{ready, at, words}`, `analysis`/`review` `{completed, at}`,
  `adjudication` `{completed, at, proposals}`, `integrated` `{completed, at, applied}`), `tasks[]`, `papers[]`
  and `updated`. A stage must equal the stage its artefacts support; `integrated` needs a committed paper or a
  recorded applied change. Only `progress.mjs derive --apply` writes it.
- The monitoring rules live once in `assets/js/research-health.js` (`FREQUENCY_HOURS`, `isDue`, `sourceHealth`,
  `healthDigest`, `runSnapshotTotals`, `currentTotals`, `reReviewSchedule`, `REVIEW_WINDOW_DAYS` 180,
  `REVIEW_SOON_DAYS` 30). `scripts/collect-sources.mjs` imports `FREQUENCY_HOURS` and `isDue` from it — never
  re-declare the due-gate anywhere else.
- Both monitoring views derive everything at render time from loaded data (registry, run log, repositories,
  chains, tasks, ledger). No hardcoded counts, run ids, dates or source outcomes; nothing on either view writes to
  a chain, a node, an evidence record or the register.
- The re-review schedule is a schedule, not a review: it derives a due date from `lastReviewed` and files an
  overdue node under "past due" without touching its `status`.

## Platform map (M7)

- `assets/js/architecture.js` renders `#/architecture`, the default route (D-026). It is a **derived view**: nine
  layers and 45 modules whose counts, connection states and maturity come from the loaded chains, evidence,
  registry, run log and progress ledger at render time. It writes nothing — no chain, node `status`, evidence
  record, register, task, paper or experiment.
- Maturity is one of `live` | `local` | `paused` | `planned` and must be derived from what backs the module. A
  planned or paused module carries `chips: []`; a layer whose modules are all non-operational has
  `data-operational="0"` and draws no `.arch-flow`. Never add a count, a flow or a "live" state to something that
  is not built, and never edit a maturity to flatter the map.
- The monitoring rules (`assets/js/research-health.js`) are shared with `scripts/collect-sources.mjs` and take a
  `Date`: call them with `new Date()`, never `Date.now()`.
- The platform names itself the **Search Marketing Engine**; the old acronym is not used as a brand in copy.
  Storage keys (`smc.*`), the IndexedDB store, record-id prefixes, routes and the repository/Pages URL are
  **unchanged** by the rebrand (D-025). The remaining old acronym in `data/research/sources.json` is data and an
  owner decision — do not edit it.

## Optimisation modules (M8)

- `data/optimisation-modules.json` (`smc.optimisation-modules.v1`) is the registry: `interface[]` (the 15 published
  module fields: `id`, `name`, `stage`, `categoryId`, `priority`, `dependsOn`, `dataRequirements`, `nodeIds`,
  `auditLogic`, `recommendations`, `implementation`, `verification`, `performance`, `maturity`, `lastReviewed`),
  `integrations[]` (`int-<slug>`) and `modules[]` (`mod-<slug>`, ids permanent). A module may carry no key the
  declared interface omits; `stage` and `categoryId` must exist in `master-optimisation`.
- The rules live once in `assets/js/module-rules.js` (`planModules`, `dependencyProblems`, `integrationIndex`,
  `moduleIntegrationStates`, `evidenceReading`, `priorityOrder`, `PLAN_STATES`, `MODULE_MATURITY`,
  `OPERATIONAL_MATURITY`, `FORBIDDEN_FIELDS`). `scripts/validate-data.mjs`, `scripts/test-module-rules.mjs`
  (`npm run test:modules`) and `assets/js/optimisation-modules.js` all import it — never re-declare a state order, a
  maturity label or a dependency rule anywhere else.
- **Implemented means measured.** An interface is `implemented` only when something in this repository reads or
  writes through it and `implementedBy` names that file (checked); a `placeholder` may not name one. All 9 are
  placeholders, so **no module is executable** (`0 executable`); an operational maturity on a module that needs a
  placeholder, or `executable > 0` while every interface is a placeholder, is a validator **error**.
- **Maturity is not evidence confidence.** `maturity` is what backs the module in this build; the evidence reading
  (`evidenceReading`) is derived from the nodes the module names. A module carries no evidence id and `promoted`,
  `status`, `evidenceId`, `evidenceIds` and `reviewStatus` are refused on the registry and on every module. A module
  is a definition, not a finding: it never changes a node `status`, adds an evidence record or edits
  `research-register.json`.
- The plan is a reading, not a runner: dependency before declared `priority`, state precedence `broken` →
  `waiting-on-dependency` → `awaiting-data` → `ready`, cycles refused and reported. Nothing on
  `#/optimisation-modules` creates, schedules or launches anything.

## Website audits and the task engine (M10)

- **The audit engine reads public output and never writes a website.** `scripts/crawl.mjs` obeys robots.txt, waits
  between requests, stays inside one host and stops at `maxPages` / `maxDepth`. It reads the server HTML only: every
  page record carries `renderStatus: "not-rendered"` and no check claims a rendered DOM, a Core Web Vital or an index
  state.
- **The checks live once in `assets/js/audit-rules.js`.** 30 checks across all 12 modules: **19 implemented, 11 blocked**
  with the capability they lack. A blocked check never returns a pass or a fail; a check that throws returns
  `insufficient-data`. Findings carry `passed`, `failed`, `not-applicable`, `insufficient-data`, `blocked` or
  `not-implemented`; operational severity (`critical`, `high`, `medium`, `low`) is not evidence confidence and not a
  ranking weight, and no check states a weight, a threshold, a predicted gain or an index state.
- **Data files**: `data/website-audit-demo.json` (`smc.website-audit-demo.v1`, `demo: true`, `source:
  "synthetic-demo"`) is the ONE committed audit record, produced by `npm run audit:demo -- --write-demo` against the
  bundled fixture site. It belongs to a synthetic website only, may carry loopback URLs only, and is validated by
  `scripts/validate-audit-demo.mjs` (check ids, module ids, blocked checks that never pass, the task priority
  recomputed from the formula, one task per failed finding, no credential-looking key — `passed` is allowed by name
  because `CREDENTIAL_KEY` matches `pass`).
- **Private by construction**: the store is `audit/smc-audit.sqlite` in the gitignored `audit/` directory
  (`scripts/audit-store.mjs`). A real audit never enters `data/`. The dashboard reads the store only through the
  read-only loopback bridge (`scripts/audit-server.mjs`, 127.0.0.1:8789; GET only; 405 on a write; 403 for a
  non-localhost origin without its token), and only when the page is served on localhost over http.
- **Task ids are permanent**: `task-<website-id>-<check-id>`; a recurring finding updates its own task (`timesSeen`,
  `runIds`, history), a check that passes on a re-crawl resolves it, insufficient data and blocked checks change
  nothing. A task carries no `promoted`, `evidenceId`, `evidenceIds` or `reviewStatus`. Priority is the formula
  `severityWeight × 1000 + scopeBucket × 100 + (120 − modulePriority)`, banded P1–P4, and the validator recomputes it.
- **A finding is an observation, not a claim about an engine**: a node's `status`, `data/evidence.json` and
  `research-register.json` are untouched by any audit, crawl, finding or task. Milestone 2 stays paused.
- **Connector status is earned by a read**: `conn-generic-crawl` is `read-verified` with `testedAt` and a `testRef`
  naming what was read; no other connector is tested and no website connection is `connected`.

## Website registry and connectivity (M9)

- `data/website-registry.json` (`smc.website-registry.v1`) is the portfolio the optimisation modules are scoped to:
  `persistence` (tier, backend, `privateBackend`, committed file, browser key, rules), `interface[]` (**16** fields),
  `portfolios[]` (`pf-<slug>`) and `websites[]` (`web-<slug>`, permanent). A website carries name, domain, record,
  portfolio, stack (`cms`, `commerce`), type, objectives, markets, languages, engines, connections, history, notes,
  `addedAt`, `lastReviewed`; it may carry no key the declared interface omits.
- **Committed records are synthetic, always.** The domain must be an RFC 2606 reserved name (`.example`, `.test`,
  `.invalid`, `.localhost`, `example.com|net|org`) and `record` must be `synthetic`; the owner's real websites live in
  `localStorage smc.websites.v1` (`assets/js/website-store.js`) through the Add Website form and are never committed or
  served. A domain is registered once — duplicate prevention compares `normaliseDomain()` (scheme, `www`, port and path
  stripped).
- **No credential is ever stored.** A connection records `credentialState` (`none` | `owner-held`); the validator
  refuses any credential-looking key (`CREDENTIAL_KEY`) anywhere in either M9 file and the Add Website input refuses
  one. Credentials stay in the owner's own store.
- **`connected` needs a recorded read test**: `validatedAt`, `testRef` and `lastSuccessAt`. A synthetic record may never
  carry it, and `applyConnectionChange` refuses the state outright, so the dashboard cannot claim a source works. Owner
  states are `not-configured`, `missing-credentials`, `blocked`, `error`, `disconnected`; a failed state needs its
  message, `missing-credentials` needs its `requirement`. `lastSuccessAt` / `validatedAt` / `testRef` may not appear on
  a connection that is not connected.
- `data/website-connectors.json` (`smc.website-connectors.v1`) declares **10 connectors** (`conn-<slug>`), each mapped
  to a registered M8 integration interface (`conn-wordpress|woocommerce|shopify|magento` → `int-cms`,
  `conn-generic-crawl` → `int-crawl`, `conn-gsc` → `int-gsc`, `conn-ga4` → `int-ga4`, `conn-google-ads` →
  `int-google-ads`, `conn-supabase` → `int-supabase`, `conn-n8n` → `int-n8n`) with auth, requirements, read-only
  permissions, `credentialStorage`, data, `notCovered`, `validation`, `errorHandling`, `testStatus`, `testNotes`,
  `limitations`. Every connector is `untested`; a `read-verified` connector must carry `testedAt` and `testRef` and no
  other connector may.
- **The rules live once in `assets/js/website-rules.js`** and are imported by the validator,
  `scripts/test-website-rules.mjs` (`npm run test:websites`), the browser store and the view. `moduleEligibility`
  reuses `planModules` / `integrationIndex` from `module-rules.js`; never re-declare a state, a label or a duplicate
  rule elsewhere.
- **Eligibility is data-in-place, not execution**: a module is relevant when its research-node engines meet the
  website's engines, and eligible when every interface it needs is covered for that site (implemented in the M8
  registry or served by a connected connector) and every dependency is eligible too. `int-portfolio` is the one
  implemented interface (`implementedBy: assets/js/websites.js`); registering a website connects nothing and makes no
  module executable. Never invent an audit result, a ranking factor, a performance figure or a recommendation.
- M6 intake persistence was verified, not expanded: submissions stay in the browser and the Knowledge Base ledger stays
  machine-local.

## Controlled change engine (M11)

- **A proposal is derived, never invented.** `assets/js/change-rules.js` holds the change vocabulary once: 12 proposal
  statuses, 4 risk levels (only `low` and `medium` are executable), 8 kinds, the 33-field proposal contract,
  `planProposals`, `approvalGate`, `verificationResult`, `proposalSummary`. A proposal's new value comes only from a
  redirect chain the crawl followed or from the owner's declared intent (`website.intent.titles/descriptions/headings/
  linkTargets`). Never generate wording; where no reliable modification exists the engine emits a **manual
  implementation task**.
- **High-risk kinds stay manual.** `canonical`, `robots`, `noindex` and `redirect` are `manualOnly` until a dedicated
  capability exists and has been validated. Nothing may mark one executable to make a demo look complete.
- **One gate, every write.** `approvalGate` must pass: approved status, approval recorded against the exact `version`,
  executable risk, an implemented adapter that declares the kind, the permission and a capture/rollback capability, a
  verification requirement, a rollback method, no open blocking dependency, `stateAtCreation` hashes that match the
  newest crawl, and no earlier execution of that version. Never bypass it in a script, a bridge or a view.
- **One adapter is implemented**: `adp-static-files` (`scripts/exec-adapters.mjs`) writing a controlled local working
  copy only; the committed fixture site is refused as a root. WordPress, WooCommerce, Shopify and Magento are `planned`
  boundaries with `capabilityMissing` and no code. `data/execution-adapters.json` is validated: an implemented adapter
  names `implementedBy`, a planned one names what it lacks and no credential key exists anywhere.
- **Verified is a technical statement.** `verificationResult` is `verified` only when the specific issue is resolved on
  a complete re-crawl, no other URL changed and no new check failed; `incomplete` (truncated crawl, insufficient data)
  is recorded as `verification-pending` and is never a success. A rollback restores the captured snapshot and is
  verified by the finding coming back. Never claim a ranking, traffic or revenue outcome — that is Milestone 12.
- **The store is the trace** (`smc.audit-store.v2`, gitignored `audit/`): proposals, versions, approvals, executions,
  snapshots, observations, verifications, rollbacks and events. A snapshot is exposed by file and hash only, never by
  content. Nothing in the store is committed; nothing enters `data/`; no credential is stored.
- **The audit bridge stays read-only (GET only).** Approving and executing live on `scripts/change-server.mjs`
  (127.0.0.1:8790): GET reads, POST `/action` with `confirm: true`, and a non-local origin is refused outright. GitHub
  Pages never calls it and shows the synthetic demonstration only (`data/website-audit-demo.json` `changes`).
- **Audit footings (D-031).** Every check declares a `judgement` (`defect`, `observation`, `recommendation`) and a
  `scope`; a failed observation or recommendation is reported as `observed`, never `failed`. A restriction declared in
  `website.intent.restrictions` is intended, not a defect. On a truncated crawl a pass becomes `insufficient-data` and
  no task resolves. An observed condition still creates a task (`judgementRequired: true`).

