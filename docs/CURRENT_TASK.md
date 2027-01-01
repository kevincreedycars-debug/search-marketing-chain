# CURRENT TASK

## Task — TASK-0008: the operating model, the hub and the published collection workflow (2027-01-01)

Documentation only: no application code, no data file, no dashboard change. Assigned to the implementation agent
through the owner's private communication hub (D-032).

### Definition of done

- `AGENTS.md`: the role table names **Dan** as owner and strategic decision-maker and **Claude** as the research lead
  (the responsibilities earlier documents list for Astra), keeps the implementation-agent row, and one line says that
  older mentions of Astra are historical. A **Communication hub** section and the session sequence record the
  start-of-session inbox and task check (acknowledge before working) and the end-of-session record of the commit SHA,
  task status, agent status and handover.
- `.clinerules/00-session-workflow.md`: the same rule in the file every session reads.
- `docs/DECISIONS.md` **D-032**: the new roles, which source of truth is which, why the hub stays out of the public
  site and that prompts are still pasted by hand.
- The session documents and `docs/CHANGELOG.md` updated, and the statements that the collection workflow is not on
  GitHub corrected: it was published on 2026-12-31 in commit `c84391a` and runs daily at 05:17 UTC.
- `npm run validate` PASS; `git diff` checked for any spreadsheet ID, link, key path or hub text; staged by name (never
  `git add -A`), committed, pushed, and confirmed with `git status -sb`.

### Not in this task

- No dashboard coordination feature, no automatic dispatch, no Milestone 2, and no Milestone 12: the uncommitted
  performance prototype in the working tree was left exactly as found.

## Previous task — Milestone 11 (delivered 2026-12-28)

Milestone 11 — Controlled Optimisation Implementation, Approval and Verification (2026-12-28). The owner accepted
Milestone 10 and asked to extend the operational audit engine into a controlled optimisation system: propose, approve,
implement, verify and reverse website changes, with real modifications to a controlled local website. Review the M10
audit rules for false positives first; no Astra research; no Milestone 2; no paid service; no owner website touched; no
Milestone 12 started.

### What was built

- **The audit review** (D-031): `judgement` (defect, observation, recommendation) and `scope` on every check, the new
  finding status `observed`, intent-declared restrictions (`website.intent.restrictions`), the truncated-crawl rules
  (a pass becomes insufficient data, no orphan report, no task resolution), and `judgementRequired` on observed tasks.
  `ENGINE_VERSION smc-audit/1.1`.
- **The crawler additions** (`scripts/crawl.mjs`, `smc-crawler/1.1`): `includeUrls`, `bodyHash`, `fetchedAt`, `etag`,
  `lastModified`.
- **`assets/js/change-rules.js`**: the change vocabulary, `planProposals`, `approvalGate`, `verificationResult`,
  approval and rejection records, `proposalSummary`.
- **`scripts/exec-adapters.mjs` + `data/execution-adapters.json`**: the adapter contract and the one implemented
  adapter (`adp-static-files`); WordPress, WooCommerce, Shopify and Magento as planned boundaries.
- **`scripts/change-engine.mjs`, `scripts/change.mjs`, `scripts/change-server.mjs`**: the lifecycle, the CLI and the
  loopback control bridge (127.0.0.1:8790).
- **`scripts/audit-store.mjs`**: proposals, versions, approvals, executions, snapshots, observations, verifications,
  rollbacks, events (`smc.audit-store.v2`).
- **The dashboard** (`assets/js/website-audits.js`, `assets/css/app.css`): the changes panel, the approval queue, the
  proposal cards, the implementation history and the local-only controls.
- **`scripts/test-change-rules.mjs` (73), `scripts/test-change-lifecycle.mjs` (47), `scripts/test-change-bridge.mjs`
  (12)**; the M10 suites updated to the new counts; `data/website-audit-demo.json` regenerated with `changes`.
- **The architecture map**: eleventh layer (Controlled implementation); `int-change-adapter` implemented.

### Definition of done

- `npm run validate` PASS; all suites green (see `docs/ACTIVE_MILESTONE.md` → Milestone 11).
- `cdp-m11.mjs` (28 checks: the committed demonstration record, the changes panel, the eleven-layer map, 390px) and
  `cdp-m11-control.mjs` (13 checks: the local store and both bridges, approve → execute → verify → task resolved from
  the page).
- Committed, pushed and live-verified against the Pages URL.

### Not done, by design

- No production CMS write connector; no high-risk kind is executable; no measured ranking, traffic or revenue claim;
  Milestone 2 stays paused; Milestone 12 is not started.

## Previous task — Milestone 10: the Operational Website Audit Engine and Task Generation (delivered 2026-12-28)

Milestone 10 — the Operational Website Audit Engine and Task Generation (2026-12-28). The owner accepted Milestone 9
and asked for genuine operational functionality: a real local crawler, a private audit repository, the first
operational checks over the 12 module definitions, the existing orchestration framework executed for real, a task
engine, dashboard integration and a demonstration that a seeded issue is crawled, detected, stored and turned into a
task. No further framework-only milestone; no live website modified; no paid service; no Astra research and no
Milestone 2.

### What was built

- **`assets/js/audit-rules.js` (new)** — 30 checks across all 12 modules (19 implemented, 11 blocked with their
  reason), `evaluateChecks`, `findingSummary`, `checkCoverage`, `priorityOf`, `buildTasks` / `orderTasks` /
  `taskSummary`, labels and badges.
- **`scripts/crawl.mjs` (new)** — the local read-only crawler: robots.txt, sitemaps, HTML observation reader,
  `crawlSite` with boundaries, redirect chains, timing and `renderStatus`.
- **`scripts/fixture-site.mjs` + `scripts/fixtures/test-site/` (new)** — the controlled test website (18 pages) with
  a README of every seeded fault, served on loopback.
- **`scripts/audit-store.mjs` (new)** — the private SQLite store in gitignored `audit/`, `STORE_INTERFACE`,
  `snapshotFor`, `auditDoc`.
- **`scripts/audit.mjs` (new)** — the CLI: `add`, `websites`, `crawl`, `audit`, `run`, `import-sf`, `tasks`,
  `report`, `demo [--write-demo]`, `serve`.
- **`scripts/sf-import.mjs` (new)** — the Screaming Frog CSV import (Internal: All + optional All Inlinks).
- **`scripts/audit-server.mjs` (new)** — the loopback read-only bridge on 127.0.0.1:8789.
- **`data/website-audit-demo.json` (new)** — the synthetic demonstration record (22 URLs, 42 links, 30 findings,
  16 open tasks), generated by `npm run audit:demo -- --write-demo`.
- **`assets/js/website-audits.js` (new)** — `#/website-audits` and `#/website-audits/<website-id>`.
- **`scripts/validate-audit-demo.mjs` (new)** — the validator rules for the demonstration record.
- **`scripts/test-audit-rules.mjs`, `scripts/test-crawl-engine.mjs` (new)** — `npm run test:audit` (43 checks) and
  `npm run test:crawl` (71 checks).
- **Data**: `int-crawl` implemented (`scripts/crawl.mjs`), `conn-generic-crawl` read-verified, a fourth synthetic
  website `web-smc-test-site` with the demonstration audit in its history.
- **Views**: the Websites detail audit panel, the module-card audit-check coverage, the tenth architecture layer
  (six modules, 53 modules over ten layers), the nav link (25 destinations), the version chip
  "Milestone 10 · Website audit engine".

### Definition of done

- `npm run validate` PASS (0 errors, 1 known warning); `npm run test:audit` 43 checks; `npm run test:crawl` 71 checks;
  `npm run test:modules` 32 checks; `npm run test:websites` 58 checks; `screenshots/tmp/cdp-m10.mjs` → **ALL CHECKS
  PASSED (50 checks)** at 1440 and 390.
- The complete path is proved: register (`npm run audit -- add`) → crawl (real HTTP against the fixture) → stored
  snapshot → 19 checks evaluated → 16 genuine findings → 16 persistent tasks, and the same path on the dashboard
  through the loopback bridge.
- Committed and pushed as **`d8851ec`** (57 files, +9,516) and **`99036b9`** (the audits view re-renders after the
  bridge probe); live-verified against the deployed Pages URL (`screenshots/tmp/live-m10.mjs` → **ALL CHECKS PASSED,
  35 checks**).

### Not done, by design

- No real website crawled; no JavaScript renderer; no Core Web Vitals, Search Console, GA4 or schema validator (those
  checks are declared and blocked).
- No credential, no Supabase project, no n8n instance, no paid service; 0 connected sources, 0 executable modules.
- No chain, node status, evidence record, register entry, task, paper or experiment touched; Milestone 2 paused;
  Milestone 11 not started.

## Previous task — Milestone 9: the Website Registry and Connectivity Framework (delivered 2026-12-28)

Milestone 9 — Website Registry and Connectivity Framework (2026-12-28)

Milestone 9 — the Website Registry and Connectivity Framework (2026-12-28). The owner accepted Milestone 8 and asked
for the operational infrastructure first: a permanent website registry across multiple portfolios, a private
persistence contract, the connectivity contracts for ten platforms and sources, the Websites dashboard, and the bridge
from a registered website to the 12 optimisation modules. Astra research and Milestone 2 were explicitly not to be
resumed; no live website was to be modified; no account or paid service was to be created.

### What was built

- **`data/website-registry.json` (new)** — `smc.website-registry.v1`: `persistence` (tier `synthetic-committed`,
  backend `none`, `privateBackend {available: false, provider: supabase, status: not-configured}`, five rules),
  `interface[]` (**16** fields), `portfolios[]` (2) and `websites[]` (**3 synthetic** records on reserved `.example`
  domains: Northwind Gear / Harbor Supply / Field Notes).
- **`data/website-connectors.json` (new)** — `smc.website-connectors.v1`: 16-field `connectorInterface[]` and **10
  connectors** (WordPress, WooCommerce, Shopify, Magento, generic crawl, GSC, GA4, Google Ads, Supabase, n8n), each
  with auth, requirements, permissions, data, notCovered, validation, errorHandling, `testStatus: "untested"`.
- **`assets/js/website-rules.js` (new)** — the rules once: `normaliseDomain`, `isSyntheticDomain`, `nextWebsiteId`,
  `findDuplicateWebsite`, `CREDENTIAL_KEY`, `validateWebsiteInput`, `applyConnectionChange`, `connectorsForWebsite`,
  `dataAvailability`, `connectionCounts`, `moduleEngines`, `moduleEligibility` (reuses `planModules` /
  `integrationIndex`), `outstandingRequirements`, `auditReadiness`, `registrySummary`, label/badge maps.
- **`assets/js/website-store.js` (new)** — browser-local registry (`smc.websites.v1`): add, connection update
  (non-operational states only), remove, export, import. Never writes the committed file.
- **`assets/js/websites.js` (new)** — `#/websites` and `#/websites/<website-id>`: digest, persistence contract,
  portfolios, registry + `aria-pressed` filters, Add Website form, data availability matrix, module eligibility matrix,
  connector contracts, detail view (readiness and history, outstanding requirements, connections, eligibility).
- **`data/optimisation-modules.json`** — `int-portfolio` implemented (`implementedBy: assets/js/websites.js`),
  `int-crawl` added as a placeholder and to the 10 crawling modules. `10 integration interfaces · 1 implemented`,
  `0 executable`.
- **`assets/js/architecture.js`** — portfolio layer rebuilt (4 built modules, 47 modules over nine layers).
- **`assets/js/app.js`, `assets/js/data.js`, `index.html`, `assets/css/app.css`, `package.json`** — the `websites`
  route, the optional loads, nav link (**24 destinations**), version chip "Milestone 9 · Website registry", `.site-*`
  rules, `npm run test:websites`.
- **`scripts/validate-data.mjs`** — M9 validators (persistence consistency, interface, portfolios, reserved domains,
  refused credential keys, connection evidence, synthetic never connected, connector interface resolution,
  `read-verified` evidence) and the report line.
- **`scripts/test-website-rules.mjs` (new)** — 57 unit checks.

### Definition of done

- `npm run validate` PASS (0 errors, 1 known warning); `npm run test:websites` → ALL CHECKS PASSED (57 checks);
  `npm run test:modules` → ALL CHECKS PASSED (32 checks); `screenshots/tmp/cdp-m9.mjs` → **ALL CHECKS PASSED (73
  checks)** at desktop 1440 and phone 390, five screenshots reviewed.
- Committed and pushed as **`04e0069`**; live-verified against the deployed GitHub Pages URL
  (`screenshots/tmp/live-m9.mjs` → ALL CHECKS PASSED, 43 checks: 12 M9 files byte-identical, 24 nav links, 47 modules,
  the digest, the matrices, the untested contracts, a browser-local add and a duplicate refusal, the detail view, 0px
  overflow at 390px, no console errors).
- `docs/CHANGELOG.md`, `docs/SESSION_NOTES.md`, `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`,
  `docs/ACTIVE_MILESTONE.md`, `docs/DECISIONS.md` (D-028), `docs/NEXT_STEPS.md`, `docs/ARCHITECTURE.md`, `AGENTS.md`
  and the two `.clinerules` files updated.

### Not done, by design

- No connector is connected or tested: `0 tested`, `0 connected sources`, `0 of 36` module-site pairs eligible. The
  dashboard cannot set `connected`; only a recorded read test can.
- The private backend stays unavailable (`available: false`): no Supabase project, key or table exists, and no n8n
  instance or workflow exists. No account was created and no paid service used.
- No audit result, ranking factor, performance figure or recommendation was invented; nothing crawls, connects or
  changes a website.
- Milestone 6 intake persistence was verified, not expanded; Milestone 2 (evidence adjudication) stays paused;
  Milestone 10 was not started.

## Previous task — Milestone 8: the optimisation-module framework (delivered 2026-12-28)

Milestone 8 — the optimisation-module framework and the Optimisation Modules dashboard (2026-12-28). The owner asked
for every optimisation module to be defined once against **one standard interface** (the research it rests on, the
data it needs, how it audits, what it recommends, how a change is implemented and verified, how the outcome is
measured) and for a dashboard destination that shows the modules, what stands between each one and running, and the
integration interfaces they depend on.

### What was built

- **`data/optimisation-modules.json` (new)** — `smc.optimisation-modules.v1`: `interface[]` (the 15 published
  fields), `integrations[]` (**9** interfaces, all **placeholder**) and `modules[]` (**12** modules, `mod-<slug>`,
  all `maturity: "planned"`). Module ids, stage ids and `categoryId`s are cross-checked against the
  `master-optimisation` chain.
- **`assets/js/module-rules.js` (new, 347 lines)** — the pure rules shared by the validator, the unit checks and the
  view: `MODULE_SCHEMA`, `MODULE_ID` / `INTEGRATION_ID`, `MODULE_MATURITY` / `OPERATIONAL_MATURITY`,
  `INTEGRATION_STATES` / `_GROUPS`, `IMPLEMENTATION_MODES`, `PLAN_STATES`, `MODULE_IDENTITY_FIELDS`,
  `FORBIDDEN_FIELDS`, `priorityOrder`, `integrationIndex`, `dependencyProblems`, `planModules`, `evidenceReading`,
  the label/badge maps and `moduleIntegrationStates`.
- **`assets/js/optimisation-modules.js` (new, 420 lines)** — `#/optimisation-modules`: the digest header, the
  orchestration plan (12 cards in dependency-then-priority order, each with its plan-state badge, maturity badge,
  priority, step, stage name, human category name, review date, derived evidence reading and blocker chips spelled
  out in words), the 9 integration interfaces ("Needed by n modules", purpose, recorded limitation, using modules) and
  the 15-field module interface. Delegated listeners on an `AbortController`, `destroyOptimisationModulesView()` on
  route change, node references as deep-link chips. It writes nothing.
- **`assets/js/app.js`, `assets/js/data.js`, `index.html`, `assets/css/app.css`, `package.json`** — `MODULES_DEST`
  and the render branch, the optional registry load, the nav link (**23** destinations) and the version chip
  "Milestone 8 · Optimisation modules", the `.opt-*` rules on the existing graphite surfaces, and
  `npm run test:modules`.
- **`scripts/validate-data.mjs`** — the M8 validators: key allow-lists, interface parity with the 15 fields,
  integration shape and `implementedBy` existence, placeholder-versus-implemented, dependency unknown/self/cycle,
  `dataRequirements` against the registered interfaces, chain cross-checks, an operational maturity on a module that
  needs a placeholder is an **error**, `executable > 0` while every interface is a placeholder is an **error**, and
  the forbidden fields (`promoted`, `status`, `evidenceId`, `evidenceIds`, `reviewStatus`).
- **`scripts/test-module-rules.mjs` (new, 147 lines)** — 32 unit checks over the rules and the committed registry.

### Definition of done

- `npm run validate` PASS (0 errors, 1 known warning); `npm run test:modules` → ALL CHECKS PASSED (32 checks);
  `screenshots/tmp/cdp-m8.mjs` → **ALL CHECKS PASSED (42 checks)**; three screenshots reviewed
  (`m8-modules-top.png`, `m8-modules-expanded.png`, `m8-modules-mobile.png`).
- Committed and pushed as **`cd846a2`**; `screenshots/tmp/live-m8.mjs` → **ALL CHECKS PASSED (32 checks)** against
  the deployed GitHub Pages URL (M8 files byte-identical, 23 nav links, 12 cards in plan order, the digest,
  9 placeholder integrations, 15 interface fields, no console errors).
- `docs/CHANGELOG.md`, `docs/SESSION_NOTES.md`, `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`,
  `docs/ACTIVE_MILESTONE.md`, `docs/DECISIONS.md` (D-027), `docs/NEXT_STEPS.md`, `AGENTS.md` and the two
  `.clinerules` files updated.

### Not done, by design

- Every integration interface stays a **placeholder**, so no module is executable (`0 executable`): an interface
  becomes `implemented` only when a real reader or writer exists in this repository.
- Modules are declared with `maturity: "planned"`; nothing on the view creates, schedules or launches an optimisation.
- No chain, node status, evidence record, register entry, task, paper or experiment was touched. Milestone 2
  (evidence adjudication) stays paused.
- `.github/workflows/collect-sources.yml` stays untracked (pre-existing; do not commit).

## Previous task — Milestone 7: the Search Marketing Engine and the architecture map (delivered 2026-12-27)

Milestone 7 — the Search Marketing Engine and the architecture map (2026-12-27). The owner asked for the platform
to be rebranded to the **Search Marketing Engine** and for an animated, cyberpunk-flavoured **architecture
overview** that is the first thing a visitor sees: what the platform is made of, in the order a signal travels
through it, with every layer stating honestly whether it is running, local only, paused or still planned.

### What was built

- **`assets/js/architecture.js` (new)** — the map. Nine stage builders (`inputsStage`, `intakeStage`,
  `knowledgeBaseStage`, `evidenceStage`, `chainStage`, `modulesStage`, `portfolioStage`, `experimentsStage`,
  `feedbackStage`) composed by `buildStages(now)` into **45 modules** across nine layers. Each module carries a
  name, a summary, chips and facts read from the loaded data at render time, and a maturity derived from what
  actually backs it: `32 Live | 7 Local only | 1 Paused | 5 Planned`. `headerMarkup` prints the intro, the legend
  and the digest chips; `drawLinks` / `scheduleLinks` draw the per-layer rail and the illuminated flow paths and
  re-measure after layout; `renderArchitectureView` / `destroyArchitectureView` mount and tear down.
- **Honesty rules are structural**: a planned or paused module gets `chips: []`, and a layer whose modules are all
  non-operational (`data-operational="0"`, the feedback layer) draws no flow path at all.
- **`assets/js/app.js`** — `ARCH_DEST = 'architecture'` is now `DEFAULT_DEST`. The map renders before the intake
  and chain branches, `destroyArchitectureView()` runs on every route change and as the active cleanup; unknown
  routes fall back to the map while a chain whose data file failed to load keeps its own message.
- **`index.html`** — the rebrand (title, description, brand, sub-line) plus a **Platform** nav group with
  `#/architecture` first (sidebar **22** destinations) and the chip "Milestone 7 · Platform map".
- **`assets/css/app.css`** — the M7 block: map header, legend, digest, rails, module cards, flow paths, phone
  tier. No new palette; colours come from the existing per-status material and connector tokens.
- **Copy** — `intake-rules.js`, `research-intake.js` and `seo-experiments.js` no longer print the old acronym in
  user-facing strings; the outcome keys and every storage key are unchanged.
- **Two defects fixed during browser verification**: `Date.now()` (a number) was passed to `sourceHealth`,
  `healthDigest` and `reReviewSchedule`, which call `now.getTime()` — the view threw and rendered empty; both call
  sites now pass `new Date()`. A paused module printed a chip; it now prints none.

### Definition of done

- `npm run validate` PASS (0 errors, 1 known warning); `screenshots/tmp/cdp-m7.mjs` → **ALL CHECKS PASSED (42
  checks)**; `screenshots/tmp/live-m7.mjs` → **ALL CHECKS PASSED (25 checks)** against the deployed Pages URL;
  committed as `dfc9193`, pushed to `main` and live-verified.
- `docs/CHANGELOG.md`, `docs/SESSION_NOTES.md`, `docs/CURRENT_STATE.md`, `docs/ACTIVE_MILESTONE.md` and
  `docs/DECISIONS.md` (D-025, D-026) updated.

### Not done, by design

- The old acronym in `data/research/sources.json` (repository name and description), the `index.html` nav label for
  that repository, `assets/js/research-papers.js` prose and the collector/validator copy are **data and owner
  decisions**, not part of the UI rebrand: renaming the repository would change the `spap` record prefix the M5.3
  paper rules depend on.
- No research, evidence, node status, register or chain data was touched. Milestone 2 stays paused.
- `.github/workflows/collect-sources.yml` stays untracked (the `gh` token has no `workflow` scope).

## Earlier task — Milestone 6: research intake and experiment management (delivered 2026-12-27)

Milestone 6 — research intake and experiment management (2026-12-27). The owner asked for a quick "+ Add Research"
journey for every kind of research they collect (links, X posts and threads, Substack articles, PDF/DOCX/TXT/Markdown
uploads, images and screenshots, pasted text, personal notes, SEO experiments and test sites), a permanent id, a
submission date, an assigned source type and a six-state processing status for each submission, the infrastructure
for a future analysis to classify a finding (supports / challenges a claim, proposes a mechanism or node, proposes
an experiment, no action) without ever promoting it to confirmed, and a dedicated SEO Experiment Register — with the
private material kept off the public Pages site and made reachable by the Knowledge Base and future research
sessions. No Astra call and no paid LLM API.

### What was built (this repository)

- **`+ Add Research` on every screen** (`index.html` top bar `#addResearchBtn`, `assets/js/research-intake.js`): one
  dialog with five tabs (Links, Paste text, Upload, Note, Experiment). Multiple URLs per submission, an optional
  title after a pipe, X/Twitter and Substack recognised from the host, PDF/DOCX/TXT/Markdown/image uploads,
  pasted text with an optional source link, notes and experiments. `Esc` closes; on phones the dialog docks as a
  bottom sheet and the button reads "+ Add".
- **`assets/js/intake-rules.js`** — the pure rules, reused by the Knowledge Base: source types, the six statuses,
  the outcome classifications, `canonicalUrl`, `fingerprint`, `sourceTypeFor`, `nextSubmissionId`
  (`sub-YYYYMMDD-xxxx`, permanent), `dedupeKey`, `validateSubmission`, `validateExperiment`, bundle build/parse and
  the merge rule (a known id is skipped).
- **`assets/js/intake-store.js`** — the browser side: submissions in `localStorage smc.intake.v1`, file bytes in
  IndexedDB `smc-intake/files` with a sha256, the loopback bridge client (`/ping`, `/intake`, `/status`,
  `x-smc-intake-token`), the status round trip and the bundle export/import.
- **`#/research-intake`** (`assets/js/research-intake.js`) — the queue: header counters per status, status filters
  (`aria-pressed`), one card per submission with type/date/delivery/processing chips, the finding classification
  select, the node reference field and the finding textarea, plus Deliver / Add pasted content instead / Mark
  blocked / Delete. `Blocked` is the only status the browser sets; the rest come from the Knowledge Base.
- **`#/seo-experiments`** (`assets/js/seo-experiments.js` + `data/research/seo-experiments.json`,
  `smc.seo-experiments.v1`, 0 records) — the register: read-only committed experiments with every field the owner
  asked for, a status filter, node references as deep links, and the experiment proposals from the private intake
  listed separately as proposals. Nothing is created, scheduled or launched.
- **`scripts/validate-data.mjs`** validates the register (required fields, `exp-<slug>` ids, dates, baseline array,
  a completed experiment needs conclusions, node ids resolve, `promoted` / `evidenceId` refused) and the report
  prints the experiment count. `data.js` loads the register optionally; `app.js` routes the two destinations,
  initialises the intake on boot and counts both in the sidebar; `app.css` gains the M6 block (no new palette).
- Sidebar **21 destinations**, version chip "Milestone 6 · Research intake".

### What was built (Knowledge Base `D:\SMC Knowledge Base`, local only)

- **`scripts/intake-server.mjs`** (`npm run intake-server`) — the loopback intake bridge on `127.0.0.1:8788`: it
  writes bundle files into `intake/incoming/` only, allows localhost pages without a token and any other origin only
  with the token (`intake/bridge.json`), serves `/ping` and `/status`, and never ingests.
- **`scripts/intake.mjs`** (`npm run intake -- status | show <id> | ingest [--apply]`) — validates each submission
  with this repository's `assets/js/intake-rules.js`, stores the bytes under `intake/files/<id>/`, extracts text
  (PDF via MuPDF, DOCX from `word/document.xml` with `node:zlib`, TXT/Markdown/pasted text as it stands, images
  stored without OCR, links as pointers), dedupes against the ledger and `smc_records.url`, writes
  `kb/intake-text/<id>.txt`, indexes `intake_submissions` / `intake_chunks` / `intake_fts`, prunes rows the ledger no
  longer holds and writes `intake/submissions.json` + `intake/status.json`.
- **`scripts/lib/schema.sql`** gains the three additive intake tables; `scripts/lib/config.mjs` allows `intake/`;
  `.gitignore` ignores it; **`scripts/validate-kb.mjs`** gained nine intake checks (62 with the tables present).

### Definition of done

- `npm run validate` PASS (0 errors, 1 known warning); `screenshots/tmp/test-intake-rules.mjs` 46 checks;
  `screenshots/tmp/cdp-m6.mjs` → **ALL CHECKS PASSED (56 checks)** — the submission journey with a URL, an X post,
  a Substack article, pasted text, a note, a PDF, a DOCX, a screenshot and an experiment proposal; the queue; the
  bridge; the bundle; the ingest; the status round trip.
- KB `validate-kb.mjs` → **62 checks passed** with the intake tables and ledger present; the journey data was then
  removed so the owner's intake starts empty.
- Docs: `docs/DECISIONS.md` D-023 and D-024, the mandate in `AGENTS.md`, `.clinerules/10` and `.clinerules/20`,
  the KB's `README.md` and `docs/KB-ARCHITECTURE.md` §12, project memory and `CHANGELOG.md`; committed, pushed and
  live-verified.

### Not done, by design

A submitted URL is not fetched (a link stays a pointer; pasted text or a screenshot is the stated alternative); a
screenshot is not OCR'd; no Google Drive inbox was built (investigated and deferred in D-023: a public static site
cannot hold an OAuth client secret and the alternatives need a token server); no frontier-model analysis was run;
Milestone 2 (evidence adjudication) stays paused.

---

## Previous task — R1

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
