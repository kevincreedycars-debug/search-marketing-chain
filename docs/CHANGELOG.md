# CHANGELOG

## 2027-01-01 — Operating model written down; collection workflow statements corrected

Documentation only: no application code, data file, chain, node `status`, evidence record, `research-register.json`
entry or dashboard view changed. No new dependency.

### Added

- **`docs/DECISIONS.md` D-032 — the operating model.** Dan owns the project and makes the strategic decisions; Claude is
  the research lead (architecture, planning, research direction, evidence adjudication, quality assurance and
  coordination) and takes over the responsibilities earlier documents list for Astra, whose remaining mentions are
  historical; the implementation agent implements, tests, documents, commits and deploys; GitHub stays the source of
  truth for code, chain data, validated research and project memory. A private communication hub — outside this
  repository, on the owner's computer — is the source of truth for assignments, status and messages, and no link, ID,
  path, credential or hub text is committed, rendered or served here. Prompts are still pasted by the owner: there is no
  automatic dispatch, and no dashboard coordination view was added.
- **A "Communication hub" section in `AGENTS.md` and `.clinerules/00-session-workflow.md`**, with the session sequence
  extended: at the start, read the hub's project state, inbox and tasks and acknowledge unread messages before working;
  at the end, record the commit SHA, the task status, the agent status row and a handover row beside `npm run validate`
  and the memory-document updates.

### Changed

- **The role table in `AGENTS.md`** now names Dan as owner and Claude as research lead instead of Astra, with a note
  that older Astra mentions are historical. The implementation-agent and GitHub rows are unchanged.
- **The blocker statements about the collection workflow are corrected.** `.github/workflows/collect-sources.yml` was
  published on 2026-12-31 in `c84391a`, runs in GitHub Actions daily at 05:17 UTC, committed its first run's 51 records
  as `7f7464f`, and fired on its own for the first time on 2027-01-01 (`run-20270101T134541Z`, +5 records, committed as
  `e3d6049`; 8 runs in the log); the `workflow` scope blocker is closed. Corrected in `AGENTS.md`, `README.md`,
  `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`, `docs/ACTIVE_MILESTONE.md`, `docs/NEXT_STEPS.md` and
  `docs/SESSION_NOTES.md`; older milestone sections elsewhere keep the wording of their date as history.
- **Memory documents** refreshed: `CURRENT_STATE.md` gains a TASK-0008 section and the new date, `CURRENT_TASK.md`
  carries TASK-0008 with Milestone 11 moved to "Previous task", `ACTIVE_MILESTONE.md` gains a dated position note and
  the corrected blocker, and `SESSION_NOTES.md` records the session, its validation and its open items.

### Known, not fixed here

- The working tree on the owner's machine carries an uncommitted performance prototype (modified `package.json` and
  `scripts/validate-data.mjs`, untracked `assets/js/performance-rules.js`, `data/performance-demo.json`,
  `data/performance-registry.json` and their scripts and fixtures). It is not on `main` and was not touched.

## 2026-12-28 — Milestone 11: the controlled optimisation implementation, approval and verification engine

### Added

- **`assets/js/change-rules.js` — the change rules once.** Twelve proposal statuses (`draft`, `awaiting-review`,
  `approved`, `rejected`, `scheduled`, `executing`, `implemented`, `verification-pending`, `verified`,
  `verification-failed`, `rolled-back`, `blocked`), four risk levels (only low and medium are executable), eight change
  kinds with their risk, permission, expected outcome and rollback, the 33-field proposal contract, `planProposals`
  (a proposal only where the modification is reliable, a manual implementation task otherwise), `approvalGate` (twelve
  blocker codes: approval status, version, risk, adapter, kind, permission, backup, verification, rollback, dependency,
  staleness, duplicate execution), `verificationResult` (verified / failed / incomplete, with new failures), the
  approval and rejection records, and `proposalSummary`.
- **`scripts/change-engine.mjs` — the lifecycle orchestration**: `planForWebsite`, `submitProposal`,
  `approveProposal`, `rejectProposal`, `scheduleProposal`, `executeProposal` (gate, prerequisites, dry run, snapshot,
  apply, read back, verify), `runVerification` / `verifyProposal` (re-crawl and re-audit), `rollbackProposal` (restore
  the snapshot and verify the rollback), `changesFor`, `gateFor` and `syntheticChangeDemo` for the demonstration.
- **`scripts/exec-adapters.mjs` + `data/execution-adapters.json` — the execution framework.** One adapter contract
  (read state, validate, dry run, capture pre-state, apply, read result, verify, roll back) and one implemented
  adapter: `adp-static-files`, which edits HTML files in a controlled working copy on this machine (the committed
  fixture site is refused as a root) for `page-title`, `meta-description`, `h1-heading` and `internal-link`. WordPress,
  WooCommerce, Shopify and Magento are `planned` boundaries with `capabilityMissing` and no code.
- **`scripts/change.mjs` — the change CLI**: `intent`, `propose`, `list`, `show`, `approve`, `reject`, `schedule`,
  `execute`, `verify`, `rollback`, `history`, `serve`.
- **`scripts/change-server.mjs` — the loopback control bridge** (127.0.0.1:8790): GET `/ping` and `/changes`, POST
  `/action` with `confirm: true`; an origin that is not this machine is refused outright; every action goes through the
  same gate as the CLI.
- **`scripts/audit-store.mjs` extended** (schema `smc.audit-store.v2`): proposals, proposal_versions, approvals,
  executions, snapshots, observations, verifications, rollbacks and change_events; `proposalView`, `snapshotFor`
- **The dashboard** (`assets/js/website-audits.js`): a "Proposed changes and implementation" panel per website — the
  approval queue, one card per proposal (status, risk, kind, exact modification, reason, expected outcome, before and
  after, task/module/chain references, permissions, verification requirement, rollback and snapshot, execution
  attempts, verification records, rollback records, history), blocked changes and outstanding requirements, the
  implementation history, and Approve / Reject / Execute / Roll back controls that appear only when the control bridge
  answers a page served from this machine. Findings now carry a judgement badge and a "Footing" line; tasks marked
  `judgementRequired` show "Needs judgement".
- **The architecture map** gained an eleventh layer — Controlled implementation (change proposal engine, approval and
  risk gate, execution adapter, verification and rollback, persistent change history): 58 modules across 11 layers.
- **`data/website-audit-demo.json`** now carries a synthetic change lifecycle (`changes`): five proposals from the
  fixture site — one heading change approved, applied, re-crawled and verified, one description proposal rejected, one
  broken-link change that failed verification and was rolled back, two awaiting review. Validated as synthetic.
- **New suites**: `npm run test:changes` (73 checks), `npm run test:lifecycle` (47 checks, real edits on a working copy
  of the fixture site), `npm run test:bridge` (12 checks).

### Changed

- **The M10 audit rules were reviewed and re-footed** (D-031): every check declares a `judgement` (defect,
  observation, recommendation) and a `scope`; a failed observation or recommendation is reported as `observed`, never
  as `failed`. Missing structured data, missing sitemap `lastmod`, missing or duplicated titles, descriptions and
  headings, orphan pages are observations; anchor wording and crawl depth are recommendations. A restriction the
  website declares intentional (`website.intent.restrictions`) is counted as intended. On a truncated crawl a pass
  becomes `insufficient-data`, `orphan-pages` reports insufficient data, and `buildTasks` will not resolve a task. An
  observed condition still creates a task, marked `judgementRequired`.
- **The crawler** (`scripts/crawl.mjs`, `smc-crawler/1.1`): `includeUrls` so a verification crawl always reads the
  affected URLs; per-page `bodyHash`, `fetchedAt`, `etag` and `lastModified`.
- **`ENGINE_VERSION` `smc-audit/1.1`**; ten checks hold `version: 2`; the demo record was regenerated (30 findings: 8
  failed, 8 observed, 3 passed, 11 blocked; 16 tasks).
- **`data/optimisation-modules.json`**: `int-change-adapter` implemented (`implementedBy scripts/exec-adapters.mjs`) —
  11 integration interfaces, 3 implemented, still `0 executable`. `conn-*` connector states are unchanged: no CMS read
  or write has been tested.
- `index.html` version chip: "Milestone 11 · Controlled change engine". Sidebar: 25 destinations (unchanged).

### Unchanged on purpose

- No chain, node status, evidence record, research register entry, task, paper or experiment was touched; Milestone 2
  stays paused and Astra research was not resumed.
- No credential is stored anywhere; the committed records stay synthetic and loopback-only; GitHub Pages stays
  read-only and never calls the control bridge.


  carrying the change history, `proposalVersions`, `getRun`.

## 2026-12-28 — Milestone 10: the operational Website Audit Engine and task generation

### Added

- **`assets/js/audit-rules.js` — the audit rules once**: the check registry (30 checks across all 12 optimisation
  modules, each with its module, research nodes, operational severity, limitation, proposed action and footing),
  `evaluateChecks` (a blocked check never passes or fails; a check that throws returns insufficient data),
  `findingSummary`, `checkCoverage` (`19 implemented · 11 blocked · 12 modules covered`), `priorityOf` (the
  documented priority formula), `buildTasks` / `orderTasks` / `taskSummary` (stable ids, dedupe, history,
  resolution, reopen), and the labels and badges.
- **`scripts/crawl.mjs` — the local read-only crawler** (the `int-crawl` implementation): robots.txt parser and
  matcher, sitemap (index one level), HTML observation reader (title, description, meta robots, X-Robots-Tag,
  canonical, hreflang, headings, images and alt text, anchors, JSON-LD), `crawlSite` with a declared user agent, a
  delay, `maxPages`, `maxDepth`, `pathPrefix`, redirect chains, response timing and `renderStatus: "not-rendered"`.
- **`scripts/fixture-site.mjs` + `scripts/fixtures/test-site/`** — the controlled local test website: 18 pages with
  deliberately seeded faults, three redirects (one a two-hop chain, one ending in a 404), a `robots.txt` disallow, an
  `X-Robots-Tag` header, a sitemap with a noindex URL, a missing URL and an entry without `lastmod`, an orphan page,
  a four-click chain, duplicate titles and descriptions, an unparseable JSON-LD block, an external link and a
  README mapping every seeded fault to the check that finds it.
- **`scripts/audit-store.mjs` — the private local audit repository**: `node:sqlite` in gitignored `audit/`
  (websites, crawls, crawl_pages, crawl_links, crawl_errors, audit_runs, findings, tasks, task_runs), the
  `STORE_INTERFACE` contract a Supabase backend would satisfy, `snapshotFor` and `auditDoc` (the
  `smc.website-audits.v1` shape the dashboard reads).
- **`scripts/audit.mjs` — the audit and task engine CLI**: `add`, `websites`, `crawl`, `audit`, `run`, `import-sf`,
  `tasks`, `report`, `demo [--write-demo]`, `serve`.
- **`scripts/sf-import.mjs` — the Screaming Frog import**: CSV reader, header alias map, Internal: All (+ optional
  All Inlinks) mapping into the same observation shape, and a notes list of everything it cannot read.
- **`scripts/audit-server.mjs` — the loopback read-only bridge** (127.0.0.1:8789): `/ping`, `/audits`,
  `/website?id=`, GET only, 405 on a write, 403 for a non-localhost origin without the token.
- **`data/website-audit-demo.json`** (`smc.website-audit-demo.v1`) — the one committed audit record: the output of
  the real engine against the fixture site (22 URLs, 42 links, 30 findings — 16 failed, 3 passed, 11 blocked — and
  16 open optimisation tasks), labelled a synthetic demonstration.
- **`assets/js/website-audits.js` — `#/website-audits` and `#/website-audits/<website-id>`** (new destination,
  sidebar **25 destinations**, version chip "Milestone 10 · Website audit engine"): the header and source badges, the
  "where the audit data lives" panel with the local commands, the audit overview, the crawl history, the data
  coverage, the module execution table, the prioritised task queue, the findings by module, the blocked checks and
  missing data, the pages the crawl collected, and the local-bridge probe that switches the page to the private
  store when it is running.
- **`scripts/validate-audit-demo.mjs`** — the validator rules for the demonstration record (synthetic website only,
  loopback URLs only, check and module ids, blocked checks that never pass, the priority recomputed from the
  formula, a task per failed finding, no credential-looking key), wired into `npm run validate`.
- **Tests**: `npm run test:audit` (`scripts/test-audit-rules.mjs`, 43 checks) and `npm run test:crawl`
  (`scripts/test-crawl-engine.mjs`, 71 checks: parsers, a real crawl of the fixture, boundaries, robots
  restrictions, redirects, missing data, the store round trip, repeated audits, task dedupe and resolution, the
  Screaming Frog import, the bridge and private isolation).

### Changed

- **`data/optimisation-modules.json`** — `int-crawl` is **implemented** (`implementedBy: scripts/crawl.mjs`), so the
  plan reads `10 integration interface(s) · 2 implemented · 0 executable`.
- **`data/website-connectors.json`** — `conn-generic-crawl` is `read-verified` with `testedAt` and a `testRef`
  naming what was read (`https://example.com/` and the fixture site); every other connector stays `untested`.
- **`data/website-registry.json`** — a fourth synthetic website, `web-smc-test-site` (the fixture site on
  `smc-test-site.example`), with the demonstration audit recorded in its history.
- **`assets/js/websites.js`** — a website's detail view now shows its recorded audit (or says there is none and
  prints the local command) and links to `#/website-audits/<website-id>`.
- **`assets/js/optimisation-modules.js`** — a derived audit-check chip on every module card, the implemented and
  blocked check ids in the definition, and a digest chip: `19 of 30 audit checks implemented`.
- **`assets/js/architecture.js`** — a tenth layer, **Website audits**, with six modules (`Site crawler`,
  `Audit checks`, `Private audit store`, `Optimisation task engine`, `Screaming Frog import` local; `Website Audits
  view` live): **53 modules across ten layers**.
- **`.gitignore`** — `audit/` (the private store is never committed).
- `assets/js/data.js` (the demonstration record loads optionally), `assets/js/app.js` (the route, the sidebar count),
  `index.html` (the nav link, the version chip), `assets/css/app.css` (the `.audit-*` rules on the existing graphite
  surfaces), `package.json` (`audit`, `audit:serve`, `audit:demo`, `test:audit`, `test:crawl`),
  `scripts/test-website-rules.mjs` (the connector test-status check now allows the crawl connector's recorded read).

### Verified

- `npm run validate` PASS (0 errors, 1 known warning; `website audit demo: 1 synthetic demonstration website, 30
  finding(s) (16 failed), 16 task(s) (16 open)`); `npm run test:audit` → ALL CHECKS PASSED (43 checks);
  `npm run test:crawl` → ALL CHECKS PASSED (71 checks); `npm run test:modules` → ALL CHECKS PASSED (32 checks);
  `npm run test:websites` → ALL CHECKS PASSED (58 checks); `screenshots/tmp/cdp-m10.mjs` → **ALL CHECKS PASSED
  (50 checks)** at desktop 1440 and phone 390, five screenshots reviewed.
- The private path was proved in a real browser as well: with `scripts/audit-server.mjs` running on 127.0.0.1:8789
  over a store filled by the CLI, `#/website-audits` switches to the local audit store and shows the private website
  (`screenshots/tmp/cdp-m10-bridge.mjs`, screenshot `m10-audits-local-bridge.png`).
- The crawl connector's read test: `https://example.com/` answered 200 (no robots.txt, no sitemap, title read) and
  the fixture site crawled over loopback.
- Committed as **`d8851ec`** (57 files, +9,516) with the follow-up **`99036b9`** (the Website Audits re-render after
  the bridge probe), pushed to `main`, and **live-verified** against the deployed GitHub Pages URL
  (`screenshots/tmp/live-m10.mjs` → **ALL CHECKS PASSED (35 checks)**: the 13 M10 files byte-identical to the commit,
  "Milestone 10 · Website audit engine" served, 25 nav links, 10 layers / 53 modules / the audit layer at 6 modules
  and operational, the audit digest and task queue, 30 findings, 11 blocked checks, the module table, the pages table,
  the website detail audit panel, the module coverage reading, the websites digest, only one connector read-verified,
  0px overflow at 390px and no console errors; screenshots `live-m10-audits.png`, `live-m10-audit-website.png`,
  `live-m10-audits-mobile.png`).

### Not done, by design

- No real website was crawled: the only targets were the bundled fixture site and `example.com`.
- No JavaScript rendering, no Core Web Vitals, no Search Console or GA4 data, no structured-data schema validation:
  those checks are declared and blocked.
- No credentials, no Supabase project, no n8n instance, no paid service; no connector became connected, no module
  became executable.
- No chain, node status, evidence record, `research-register.json` entry, task, paper or experiment was touched.
  Milestone 2 stays paused and Milestone 11 was not started.

## 2026-12-28 — Milestone 9: the Website Registry and Connectivity Framework

### Added

- **`data/website-registry.json` — the website registry** (`smc.website-registry.v1`): a `persistence` contract (tier
  `synthetic-committed`, backend `none`, `privateBackend {available: false, provider: supabase, status:
  not-configured}`, five rules), the **16-field** `interface[]` (`id`, `name`, `domain`, `record`, `portfolioId`,
  `stack`, `type`, `objectives`, `markets`, `languages`, `engines`, `connections`, `history`, `notes`, `addedAt`,
  `lastReviewed`), **2 portfolios** (`pf-ecommerce`, `pf-content`) and **3 synthetic websites** on reserved
  `.example` domains (Northwind Gear, Harbor Supply with a blocked and a failed source recorded as fixtures, Field
  Notes).
- **`data/website-connectors.json` — the connector contracts** (`smc.website-connectors.v1`): a 16-field
  `connectorInterface[]` and **10 connectors** — `conn-wordpress`, `conn-woocommerce`, `conn-shopify`, `conn-magento`,
  `conn-generic-crawl`, `conn-gsc`, `conn-ga4`, `conn-google-ads`, `conn-supabase`, `conn-n8n` — each with auth method,
  requirements, read-only permissions, where the credential is kept (never a value), available data, what it must not
  read, the validation check, the error handling and `testStatus` (**all `untested`**).
- **`assets/js/website-rules.js` — the registry rules, in one place**: id and domain patterns, `normaliseDomain`,
  `isSyntheticDomain` (RFC 2606 reserved names), `websiteSlug`, `nextWebsiteId`, `findDuplicateWebsite`,
  `portfolioIndex`, `connectorIndex`, `connectionOf`, `connectionStatusOf`, `connectorsForWebsite`,
  `applicableConnectorIds`, `validateWebsiteInput`, `applyConnectionChange`, `dataAvailability`, `connectionCounts`,
  `moduleEngines`, `moduleEligibility`, `outstandingRequirements`, `auditReadiness`, `registrySummary`, `CREDENTIAL_KEY`
  and the label/badge maps. The validator, the unit checks, the browser store and the view all import it.
- **`assets/js/website-store.js` — the browser-local registry** (`localStorage smc.websites.v1`): `addWebsite` (same
  rules as the validator), `updateConnection` (non-operational states only — `connected` is refused), `removeWebsite`,
  `exportLocal` / `importLocal`, `allWebsites`, `counts`.
- **`assets/js/websites.js` — `#/websites` and `#/websites/<website-id>`** (new destination, sidebar **24
  destinations**, version chip "Milestone 9 · Website registry"): the derived digest, "Where the registry lives", the
  portfolios, the website registry with `aria-pressed` portfolio filters, the **Add Website** workflow, the **data
  availability matrix**, the **module eligibility matrix**, the collapsible **connector contracts**, and a detail view
  with audit readiness and history, the outstanding data requirements, connections with their contract and the owner's
  controls, and module eligibility module by module. Nothing on the view writes a chain, an evidence record or the
  register.
- **`scripts/test-website-rules.mjs`** — 57 unit checks (`npm run test:websites`): registration, duplicate prevention,
  portfolio assignment, unsupported platforms, missing credentials, connection failures, the `connected` refusal, data
  availability, module eligibility (fixtures), audit readiness and the honesty checks over the committed files.

### Changed

- **`data/optimisation-modules.json`** — `int-portfolio` is now **implemented** (`implementedBy:
  "assets/js/websites.js"`): the first real integration interface. `int-crawl` (Website crawl) is added as a
  placeholder and to the 10 modules that read the site. The registry reads `10 integration interfaces · 1 implemented`
  and the plan still reads `12 planned | 1 awaiting data | 11 waiting on a dependency | 0 executable`.
- **`assets/js/architecture.js`** — the website portfolio layer is rebuilt as four built modules (`Website registry`
  live, `Website connections` local, `Private website storage` local, `Module eligibility` live); **47 modules** across
  nine layers; the feedback layer still draws no flow.
- **`assets/js/app.js`, `assets/js/data.js`, `index.html`, `assets/css/app.css`, `package.json`** — the `websites`
  route (overview and detail), the optional registry and connector loads, the nav link and version chip, the `.site-*`
  styles on the graphite surfaces, and `npm run test:websites`.
- **`scripts/validate-data.mjs`** — the M9 validators: persistence contract consistency, the website interface, the
  portfolios, **reserved domains only**, a **credential-looking key refused anywhere** in either file, connection
  states and their evidence, a synthetic record may never be `connected`, connector `interface` resolution against the
  M8 registry, `read-verified` needing `testedAt` + `testRef`, plus the report line.

### Verified

- `npm run validate` PASS (0 errors, 1 known warning); `npm run test:websites` 57 checks; `npm run test:modules` 32
  checks; `screenshots/tmp/cdp-m9.mjs` 73 checks (desktop 1440 and phone 390); committed and pushed as `04e0069` and
  **live-verified** with `screenshots/tmp/live-m9.mjs` → ALL CHECKS PASSED (43 checks) against the deployed GitHub
  Pages URL.

### Notes

- No connector is connected or tested: `0 tested`, `0 connected sources`, `0 of 36` module-site pairs eligible.
- No Supabase or n8n infrastructure exists; the private backend stays unavailable and the registry stays
  synthetic-committed plus browser-local. No account or paid service was created.
- Milestone 6 intake persistence was verified and not expanded; Milestone 2 stays paused; no chain, node status,
  evidence record, register entry, task, paper or experiment was touched. See `docs/DECISIONS.md` D-028.

## 2026-12-28 — Milestone 8: the optimisation-module framework and the Optimisation Modules dashboard

### Added

- **`data/optimisation-modules.json` — the optimisation-module registry** (`smc.optimisation-modules.v1`,
  `updated` 2026-12-28): `interface[]` declares the **15 published fields** every module carries (`id`, `name`,
  `stage`, `categoryId`, `priority`, `dependsOn`, `dataRequirements`, `nodeIds`, `auditLogic`, `recommendations`,
  `implementation`, `verification`, `performance`, `maturity`, `lastReviewed`) with each field's label, kind,
  required flag and note; `integrations[]` declares **9 integration interfaces**; `modules[]` declares **12
  optimisation modules** (`mod-<slug>`, `mod-technical-accessibility` → `mod-governance`), every one
  `maturity: "planned"`.
- **`assets/js/module-rules.js` — the module rules, in one place**: `MODULE_SCHEMA`, `MODULE_ID` / `INTEGRATION_ID`,
  `MODULE_MATURITY` / `OPERATIONAL_MATURITY`, `INTEGRATION_STATES` / `_GROUPS`, `IMPLEMENTATION_MODES`,
  `PLAN_STATES`, `MODULE_IDENTITY_FIELDS`, `FORBIDDEN_FIELDS`, `priorityOrder`, `integrationIndex`,
  `dependencyProblems` (unknown, self and cycle detection), `planModules` (dependency first, declared priority second),
  `evidenceReading`, the label/badge maps and `moduleIntegrationStates`. The validator, the unit checks and the view
  all import it.
- **`assets/js/optimisation-modules.js` — `#/optimisation-modules`** (new destination, sidebar **23 destinations**,
  version chip "Milestone 8 · Optimisation modules"): a derived digest header ("12 modules in the plan | 12 planned |
  1 awaiting data | 11 waiting on a dependency | 0 executable | 9 integration interfaces · 0 implemented"), the
  orchestration plan with one card per module in plan order (state badge, maturity badge, priority, step, stage name,
  human category name, review date, derived evidence reading, blocker chips spelled out in words), the 9 integration
  interfaces with "Needed by n modules" / purpose / recorded limitation / using modules, and the 15-field module
  interface. **Expand all** / **Collapse all**; node references deep-link into the chain; the view writes nothing.
- **`scripts/test-module-rules.mjs`** — `npm run test:modules`, 32 checks over the rules and the committed registry
  (plan order, state precedence, cycle refusal, placeholder-versus-implemented, refusal of an executable module while
  every interface is a placeholder, forbidden fields).
- **The validator's M8 section** (`scripts/validate-data.mjs`): top-level and per-module key allow-lists, the
  15-field interface parity check, integration ids and shape, `implementedBy` must be a file that exists here and a
  placeholder may not name one, unknown / self / circular dependencies, `dataRequirements` against the registered
  interfaces, `stage` / `categoryId` cross-checks against `master-optimisation`, an **error** for an operational
  maturity on a module that needs a placeholder, an **error** for `executable > 0` while every interface is a
  placeholder, and refusal of `promoted`, `status`, `evidenceId`, `evidenceIds` and `reviewStatus`.

### Changed

- `assets/js/app.js`: `MODULES_DEST = 'optimisation-modules'`, the import, the render branch and the teardown; the
  architecture map remains the default route.
- `assets/js/data.js`: the registry is loaded optionally, so the view renders nothing rather than failing if the file
  is absent.
- `index.html`: the nav link (**23 destinations**) and the version chip "Milestone 8 · Optimisation modules".
- `assets/css/app.css`: the `.opt-*` rules built on the existing graphite surfaces — no new palette, and every state
  or maturity badge pairs its colour with a word.
- `package.json`: `test:modules` script.

### Verification

- `npm run validate` PASS (6 chains, 158 nodes / 35 confirmed, 25 evidence records, 26 sources, 719 collector
  records, 11 open tasks, 0 experiment records, 12 modules / 9 integrations, 0 errors, 1 known warning).
- `npm run test:modules` → **ALL CHECKS PASSED (32 checks)**.
- `screenshots/tmp/cdp-m8.mjs` → **ALL CHECKS PASSED (42 checks)** in headless Edge (desktop and 390×844 phone):
  title, chip, 23 nav links with the destination active, 12 cards in plan order, card state parity with the rules,
  the digest chips, no confirmed badge on a planned module, blockers as words, 9 placeholder integrations, 15
  interface fields, expand/collapse and Expand all / Collapse all, a node deep link, teardown on the next route, the
  architecture map still rendering afterwards, reduced motion, nothing written to `localStorage`, 0px overflow at
  390px with ≥40px toggles, no console errors. Screenshots `m8-modules-{top,expanded,mobile}.png`.
- Committed and pushed as **`cd846a2`**. Live verification (2026-12-28): `screenshots/tmp/live-m8.mjs` → **ALL CHECKS
  PASSED (32 checks)** against the deployed Pages URL — the served `index.html` carries "Milestone 8 · Optimisation
  modules", all seven M8 files are byte-identical to the commit, the landing route is still `#/architecture` (9
  layers), 23 nav links with `#/optimisation-modules` active, 12 cards in plan order with `data-state` parity, the
  digest (`12 modules in the plan | 12 planned | 1 awaiting data | 11 waiting on a dependency | 0 executable |
  9 integration interfaces · 0 implemented`), no confirmed badge on a planned module, 9 placeholder integrations, 15
  interface fields, a node deep link that tears the view down, 0px overflow at 390px and no console errors.
- No chain file, node status, evidence record, `research-register.json` entry, task, paper or experiment changed.
  Milestone 2 (evidence adjudication) stays paused.

## 2026-12-27 — Milestone 7: the Search Marketing Engine and the architecture map

### Added

- **`assets/js/architecture.js` — the platform map**, now the landing route (`#/architecture`, sidebar
  **22 destinations**, version chip "Milestone 7 · Platform map"). Nine layers in the order a signal travels
  through the platform — inputs, intake, knowledge-base, evidence, chain, modules, portfolio, experiments,
  feedback — holding 45 modules, each card stating what it is for, the records it holds, the sources behind it and
  its **maturity**: `32 Live | 7 Local only | 1 Paused | 5 Planned`.
- **Honesty rules in code, not copy.** Maturity is derived from what actually backs each module (a committed
  records file, a browser-local store, a paused adjudication step, a design-only module). A planned or paused
  module carries **no count chip**, and a layer with nothing running draws **no moving light** — a reader cannot
  mistake an unimplemented part of the platform for a running one.
- **Illuminated connectors between the running modules** (`drawLinks`, `scheduleLinks`): a rail per layer in the
  gutter plus travelling-light paths, measured after layout (`ResizeObserver`), rebuilt on expand and collapse,
  using the existing connector tokens rather than new colours. `prefers-reduced-motion` stops the travelling light
  and leaves the static path.
- **Module controls**: each card opens on click (40px heads and 40px tools on a phone), **Expand all** /
  **Collapse all**, rows
  that deep-link into the chain node they name (for example
  `#/master-optimisation/moc-technical-accessibility-robots-audit`), and a digest header read from loaded data
  (registered sources and connection states, evidence records and primary-checked count, research nodes and
  confirmed count, progress-ledger date).
- **The rebrand to Search Marketing Engine**: `<title>` and description, the sidebar brand and its sub-line
  ("Evidence-classified search intelligence"), the document title suffix and the user-facing copy in
  the intake and experiment views. Storage keys (`smc.intake.v1`, `smc-intake/files`, `smc.*`), record ids,
  routes and URLs are **unchanged** — a browser that already holds a queue keeps it.

### Changed

- `assets/js/app.js`: `ARCH_DEST = 'architecture'` with `DEFAULT_DEST = ARCH_DEST`; the map renders before the
  intake/chain branches, `destroyArchitectureView()` runs on every route change and the active cleanup tears down
  its observers and timers. An unknown route still falls back to the map, while a chain whose data file did not
  load keeps its own "could not be found" message.
- `assets/css/app.css`: the M7 block (map header, legend, digest chips, layer rails, module cards, flow paths,
  phone tier). No new palette and no hardcoded status colour — the connectors read the existing material tokens.
- `index.html`: the Platform nav group with `#/architecture`, the rebranded brand, sub-line and title.
- `assets/js/intake-rules.js`, `assets/js/research-intake.js`, `assets/js/seo-experiments.js`: user-facing strings
  no longer use the old acronym ("Supports an existing claim", "Node references", "Associated claim or
  hypothesis"). The outcome keys (`supports-claim`, …) are schema and stay as they are.

### Fixed

- **The map rendered empty and threw on load.** `buildStages` and the overview builder handed `Date.now()` — a
  number — to `sourceHealth`, `healthDigest` and `reReviewSchedule`, which call `now.getTime()`:
  `TypeError: now.getTime is not a function`. Both call sites now pass `new Date()`. The monitoring rules in
  `assets/js/research-health.js` were left alone, so the collector and both monitoring views keep one contract.
- A paused module printed a chip ("proposals stay in the Knowledge Base"); planned and paused modules now carry
  none, matching the honesty rule above.

### Verification

- `npm run validate` PASS — 6 chains, 158 nodes / 35 confirmed, 25 evidence records, 26 sources, 719 collector
  records, 11 open tasks, 0 experiment records, 0 errors, 1 known warning.
- `screenshots/tmp/cdp-m7.mjs` → **ALL CHECKS PASSED (42 checks)** in a headless Edge over a local static server:
  title, brand, 22 destinations and the Architecture landing; the nine layers in order and 45 modules; the legend
  and the data-driven digest; 0 chips on planned/paused modules, 0 flows on idle layers, 9 rails, 71 flow paths;
  the connector svg measured to `46xh`; collapse → open → close, Expand all, Collapse all; the node deep link
  opening its node and evidence panel and tearing the map down; reduced motion (`none` → `flow`); the Google SEO
  chain unchanged (37 nodes / 16 categories); `#/research-intake` and `#/seo-experiments`; 11 task cards; 390px
  phone (0px overflow, 40px toggles, 9 layers); no console errors. **"Search Marketing Engine" is the only brand
  the view writes** — the registered research-paper repository still names itself with the old acronym in
  `data/research/sources.json`, which is data and was not edited.
- Live verification (commit `dfc9193`): `screenshots/tmp/live-m7.mjs` → **ALL CHECKS PASSED (25 checks)** against
  `https://kevincreedycars-debug.github.io/search-marketing-chain/` — the eleven M7 files served byte-identical to
  the commit, the landing page titled "Architecture — Search Marketing Engine", the brand "Search Marketing
  Engine", 22 destinations, the "Milestone 7 · Platform map" chip, Architecture active, 9 layers / 45 modules, the
  legend `32 Live | 7 Local only | 1 Paused | 5 Planned` and the digest read from the live data (26 registered
  sources · 15 connected, 25 evidence records · 19 primary checked, 158 research nodes · 35 confirmed), 71 flows
  and 9 rails, no chip on a planned or paused module, no moving light on the idle layer, a module opening on click,
  the row deep link `#/master-optimisation/moc-technical-accessibility-robots-audit` landing on that node
  ("Audit robots.txt and noindex directives") with the map torn down, the Google SEO chain unchanged, the intake
  and register empty states, 390px (0px overflow, 40px toggles, 9 layers) and no console errors. Screenshots
  `live-m7-architecture.png`, `live-m7-architecture-mobile.png`.
- Deferred (owner decision, not done here): the old acronym still appears in `data/research/sources.json`
  (repository name and description), the `index.html` nav label and the `README.md` destination row for that
  repository ("SMC Research Papers"), prose in `assets/js/research-papers.js`, and copy in
  `scripts/collect-sources.mjs` / `scripts/validate-data.mjs`.
- Documentation after the live run: the M7 mandates in `AGENTS.md` and `.clinerules/10` + `.clinerules/20`, the
  brand notes in `docs/STARTUP.md`, `docs/ARCHITECTURE.md` and `README.md` (commits `9f49990`, `e5c8143`), a missing
  Milestone 7 section in `docs/NEXT_STEPS.md`, and a historical-name note under the Milestone 1 heading in
  `docs/MASTER_BUILD_BRIEF.md`. Docs only — nothing shipped changed, and the live harness was re-run green.

## 2026-12-27 — Milestone 6: research intake and experiment management

### Added

- **`+ Add Research` in the top bar of every screen** (`index.html` `#addResearchBtn`, `assets/js/research-intake.js`):
  one accessible dialog with five tabs — Links, Paste text, Upload, Note, Experiment. Multiple URLs, X posts and
  threads and Substack articles typed from the host, PDF/DOCX/TXT/Markdown/image uploads, pasted text, personal
  notes and proposed SEO experiments; each submission gets a permanent `sub-YYYYMMDD-xxxx` id, the submission date,
  its source type and the status `Submitted`. On phones the dialog docks as a bottom sheet and the button reads
  "+ Add".
- **`assets/js/intake-rules.js`** — the pure rules, also imported by the Knowledge Base: eleven source types, six
  statuses (`submitted`, `processing`, `awaiting-analysis`, `analysed`, `integrated`, `blocked`), five outcome
  classifications (supports / challenges a claim, proposes a mechanism or node, proposes an experiment, no further
  action), `canonicalUrl`, `fingerprint`, `sourceTypeFor`, `nextSubmissionId`, `dedupeKey`, `validateSubmission`,
  `validateExperiment`, bundle build/parse and the merge rule.
- **`assets/js/intake-store.js`** — submissions in `localStorage smc.intake.v1`, uploaded bytes in IndexedDB
  `smc-intake/files` with a sha256, the loopback intake bridge client, the status round trip, bundle export/import.
- **`#/research-intake`** — the intake queue: status counters, `aria-pressed` filters, one card per submission with
  its type, date, delivery and processing chips, the finding classification, the node reference field and the
  finding textarea. `Blocked` is the only status the browser sets.
- **`#/seo-experiments`** — the SEO Experiment Register (`assets/js/seo-experiments.js`) over the new
  `data/research/seo-experiments.json` (`smc.seo-experiments.v1`, `exp-<slug>` ids, 0 records): read-only committed
  experiments with name, test site, hypothesis, methodology, control and treatment, baseline, dates, results,
  conclusions and status, plus the intake's experiment proposals as proposals. Nothing is created or launched.
- **Knowledge Base** (`D:\SMC Knowledge Base`, local only): `scripts/intake-server.mjs` (loopback bridge on
  `127.0.0.1:8788`, writes bundles into the gitignored `intake/incoming/`), `scripts/intake.mjs` (`status`,
  `show <id>`, `ingest [--apply]` — validates with the SMC rules, stores bytes, extracts PDF text with MuPDF and
  DOCX text with `node:zlib`, dedupes, indexes `intake_submissions` / `intake_chunks` / `intake_fts`, prunes rows
  the ledger dropped), three additive tables in `scripts/lib/schema.sql`, `intake/` allowed by
  `scripts/lib/config.mjs` and gitignored, `npm run intake` / `npm run intake-server`, nine intake checks in
  `scripts/validate-kb.mjs` (62 checks with the tables present).

### Changed

- `assets/js/app.js`: `INTAKE_DESTS` routes, `initIntake()` at boot, counts for the two new destinations, cleanup on
  navigation. `assets/js/data.js`: optional load of the experiment register. `assets/css/app.css`: the M6 block
  (dialog, tabs, queue and register cards) with no new palette. `index.html`: two nav links (sidebar **21**
  destinations), the top-bar button and the chip "Milestone 6 · Research intake".
- `scripts/validate-data.mjs` validates the experiment register (required fields, dates, baseline array, a completed
  experiment needs conclusions, node ids resolve, `promoted` / `evidenceId` refused) and prints its count.
- Docs: `docs/DECISIONS.md` D-023 (the loopback bridge, the submission rules, the Google Drive investigation) and
  D-024 (the register is owner-committed; nothing is launched); the M6 mandate in `AGENTS.md`, `.clinerules/10` and
  `.clinerules/20`; project memory (`CURRENT_STATE`, `CURRENT_TASK`, `ACTIVE_MILESTONE`, `SESSION_NOTES`,
  `NEXT_STEPS`).

### Verification

- `npm run validate` PASS (158 nodes, 719 records, 11 tasks, 0 experiments, 0 errors, 1 known warning);
  `screenshots/tmp/test-intake-rules.mjs` 46 checks; `screenshots/tmp/cdp-m6.mjs` → **ALL CHECKS PASSED (56
  checks)** over the real journey (URL, X post, Substack article, pasted text, note, PDF, DOCX, screenshot,
  experiment proposal → bridge → ingest → status round trip); KB `validate-kb.mjs` → 62 checks.
- Live verification (`screenshots/tmp/live-m6.mjs`, commit `904fd71`) → **ALL CHECKS PASSED (22 checks)** against
  the GitHub Pages URL: the nine M6 files match the commit byte for byte, "+ Add Research" opens the dialog, the
  bridge reads as not running on Pages, a note submitted live stays in that browser and nothing reached the
  Knowledge Base, both new views render (queue with its card, register empty), `#/google-seo` unchanged at 37
  nodes, 0px overflow at 390px, no console errors.
- `assets/js/intake-store.js` (commit `904fd71`) bounds every bridge call with an AbortController **and** a race:
  the live run showed a loopback request from an https page that never settles, which had left the dialog reading
  "Checking the local intake bridge…" indefinitely.


## 2026-12-27 — Research programme R1: packets regenerated on the PDF-aware index, provenance validated, Content Quality handoff

### Changed

- `data/research/gseo-research-progress.json` — the derived progress ledger refreshed by the Knowledge Base after
  the sixteen packets were regenerated (packet word counts 2,453–3,732 per category; still 16 categories at
  `packet-ready`, 6 task links, 0 papers). The only data change in this repository; `npm run validate` PASS.
- Knowledge Base (`D:\SMC Knowledge Base`, commit `0d6cd0a`, local only): all sixteen packets regenerated on the
  rebuilt index (1,245 chunks, 279 from the nine vault PDFs) and the refreshed coverage matrix (703 `node_links`;
  raw captures 27 → 57, 40 of them PDF text line ranges; contradictions 21 → 11; gaps 96 → 90) — 370 extracts, of
  which 27 are PDF text and 51 are the nodes' existing SMC evidence records that the packets had silently omitted
  (`links['smc-evidence']` → `links.smcEvidence`); packet schema gained `coverage` and `provenance.vaultPdfText`;
  `coverage-matrix.mjs` no longer claims the PDFs are unreadable.
- Knowledge Base validation: `scripts/validate-kb.mjs` 45 → **52 checks (53 with `--drift`)** — packet
  provenance (built from the current index, node matches the chain, every extract traceable to an index row and
  named by a query in `queriesUsed`, extracts inside the coverage matrix) and coverage (all 37 Google SEO nodes
  covered exactly once, PDF text quoted, Markdown agrees with the JSON).
- Knowledge Base tooling: `make-packet.mjs --astra` writes `out/google-seo-astra-<category>.md` from the same packet
  object; the Content Quality handoff `out/google-seo-astra-gseo-quality.md` (918 words) is the one prepared for
  Astra. `README.md` and `docs/KB-ARCHITECTURE.md` (§4, §9, §10, §11) document the schema, the checks and the
  handoff.
- Documentation: `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`, `docs/ACTIVE_MILESTONE.md`,
  `docs/SESSION_NOTES.md` record the research programme start (R1) and the live verification of the two
  monitoring views.

### Added

- Nothing in this repository. No new view, no new data file, no new schema: no infrastructure milestone was
  started.

### Verified

Live check of commit `43071c1` against the deployed Pages URL (`screenshots/tmp/live-m55-views.mjs`, Chrome
DevTools Protocol): 39 checks, ALL CHECKS PASSED — the refreshed ledger is served (`gseo-quality` packet words
3196), `#/research-health` and `#/research-progress` render from the live files, 0px overflow at 390×844, no
console errors.

### Not changed

No node status, evidence record, register entry or record `reviewStatus` moved. Evidence adjudication
(Milestone 2) stays paused.

## 2026-12-27 — M5.5: research monitoring, derived progress, activated queue, readable PDFs

### Added

- `assets/js/research-health.js` — the monitoring rules in one place (`FREQUENCY_HOURS`, `isDue`, `sourceHealth`,
  `healthDigest`, `runSnapshotTotals`, `currentTotals`, `reReviewSchedule`, 180-day review window, 30-day notice).
- `assets/js/research-monitor.js` → `#/research-health`: source-health digest, sources that need attention, the
  due-gate backlog, the run log against the current repository totals, the re-review schedule per chain and the
  tasks carrying a review date.
- `assets/js/research-progress.js` → `#/research-progress`: the sixteen Google SEO categories at the research stage
  their artefacts support, with stage filter, artefact checklist, task/paper links and live node counts.
- `data/research/gseo-research-progress.json` (`smc.research-progress.v1`) — the derived progress ledger, written
  only by the KB's `progress.mjs derive --apply`, validated strictly by `scripts/validate-data.mjs`.
- `index.html`: `#/research-progress` and `#/research-health` nav links (sidebar 19 destinations), version chip
  "Milestone 5.5 · Research monitoring".
- Knowledge Base (`D:\SMC Knowledge Base`, no remote, gitignored derived material): `scripts/progress.mjs`,
  `scripts/imports.mjs` (papers merged with validation and rollback; adjudication and evidence proposals staged
  only), `scripts/extract-pdf-text.mjs` + `scripts/lib/pdf_text.py` (`npm run pdfs`), `research/` and `proposals/`
  writable and gitignored.

### Changed

- `scripts/collect-sources.mjs` imports `FREQUENCY_HOURS` / `isDue` from `assets/js/research-health.js` (one
  due-gate) and writes `totals.scope`, `totals.runId`, `totals.note` and `totals.recordsAtRun`.
- `data/research/collection-status.json`: the totals block declares its scope (`newest-run`) and the record count is
  `recordsAtRun`; the old `records` key still validates with a migration warning (D-019). The validator warns only
  when a snapshot is above the current total and prints current vs snapshot in its summary.
- `scripts/validate-data.mjs`: strict progress-ledger validation plus the run-log totals rules; summary prints the
  progress line, `N collector record(s) now … (K at the newest collection run, …)`.
- `assets/js/research-repository.js`: exports its shared date/badge helpers and uses the run snapshot helper for
  the collection-runs chip; `assets/js/data.js` loads the progress ledger optionally; `assets/js/app.js` routes the
  two monitoring destinations; `assets/css/app.css` gains the `.progress-artefacts` block.
- `data/research/research-tasks.json`: the six KB candidate tasks were imported (`tasks.mjs import --apply`) —
  11 tasks, all open.
- Knowledge Base: `scripts/lib/vaultpages.mjs` indexes PDF text when the recorded sha256 matches; the index grew
  966 → 1,245 chunks and `npm run index` rebuilt 62.5 MB; `scripts/validate-kb.mjs` is now 45 checks.
- Documentation: `docs/DECISIONS.md` D-019 (run-log snapshot), D-020 (derived progress ledger), D-021 (import
  mechanism), D-022 (PDF text with MuPDF); `AGENTS.md` M5.5 mandate and KB boundary; `.clinerules/10` and `20`;
  `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`, `docs/ACTIVE_MILESTONE.md`, `docs/SESSION_NOTES.md`,
  `docs/NEXT_STEPS.md`.

### Not changed

No node status, evidence record, register entry or record `reviewStatus` moved. Evidence adjudication
(Milestone 2) stays paused.

## 2026-12-27 — Local Knowledge Base over the read-only vault (KB1)

### Added (outside this repository — `D:\SMC Knowledge Base`, no remote, derived material gitignored)

- Local SQLite index (`smc.local-kb.schema.v1`, Node's built-in `node:sqlite` + FTS5) over six archived hexdoc
  versions (8,317 modules / 44,009 attributes), category counts, version diffs, tarballs, wiki pages, raw
  captures, authority tags, wikilinks, field citations, and the SMC chains, evidence, repositories and tasks.
- `kb/manifest.json` hashing all 11,039 vault files, so drift in the vault is detectable without writing to it.
- Command-line search: exact field names, descriptions, modules, categories, versions, page text with line
  ranges, tags, field citations, SMC records and node links.
- Google SEO coverage matrix: 16 categories / 37 nodes linked to leaked identifiers, vault pages, raw captures,
  patents, court records, contradictions, SMC evidence and gaps — persisted in `node_links` and exported.
- 16 research packets (`smc.evidence-packet.v1`), one per category, each with objective, claims, extracts with
  provenance, exact queries, contradictions, gaps and three self-contained prompts (analysis, critical review,
  adjudication). First packet: Content Quality.
- Evidence-gap plan: 64 prioritised retrieval targets from the patent and court repositories, with existing
  related records and the patent cooldown recorded; no network request made.
- Task automation: candidate tasks from the gaps, copyable Astra prompts, packet links, and a validated import
  into `data/research/research-tasks.json` (own task rules + `validate-data.mjs`, rollback on failure). Apply was
  proven and reverted; nothing was committed by the tool.
- Knowledge Base validator: 40 checks covering the database, FTS coverage, manifest, matrix, gaps, packets, task
  candidates, the privacy boundary and vault drift.

### Changed (this repository)

- `docs/AUDIT-GOOGLE-ALGO-WIKI.md` — the one verbatim leaked field description is now a paraphrase (privacy
  review), and the raw-capture counts are corrected to the measured 9 PDF / 2 TXT / 6 MD.
- `docs/DECISIONS.md` D-018, `docs/ACTIVE_MILESTONE.md`, `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`,
  `docs/NEXT_STEPS.md`, `docs/SESSION_NOTES.md`, `AGENTS.md`, `.clinerules/10-data-and-evidence.md`.

Nothing in `data/` changed: no node status, evidence record, registry entry or task record moved. Evidence
adjudication (Milestone 2) remains paused.

## 2026-12-27 — Research task engine (M5.4) and the local Google leaks vault audit

### Added

- `assets/js/task-rules.js` — pure task rules: the four states, `taskSlug`, `nextTaskId` (never re-uses an id),
  `dueState` (overdue / due soon / unscheduled), `taskTrail` (task → paper → claim → evidence) and
  `validateTaskRecord`, kept in step with the validator.
- `assets/js/research-tasks.js` — the task queue and workbench at `#/research-tasks`: state filters
  (`aria-pressed`), task cards with a labelled state badge, review-date chip, next step and a
  "Trail: task → paper → claim → evidence" disclosure, a draft form (state, title, summary, url, claim nodes,
  paper id, review date, next step, blocking sources) with browser-local draft `smc.tasks.draft.v1`, emitted
  record JSON with copy/download, and a "Commit a task" import check that refuses an id already recorded.
- `docs/AUDIT-GOOGLE-ALGO-WIKI.md` — the read-only audit of `D:\google-algo-wiki` (structure, formats, counts,
  provenance, capabilities, gaps) plus the recommended architecture for evidence packets, for Astra's decision.
  Nothing was copied out of the vault.

### Changed

- `assets/js/app.js` — a repository whose registry entry declares the `task` kind opens the task queue
  (data-driven discriminator; no repository id in code).
- `scripts/validate-data.mjs` — task rules: `details.state` must be one of the four states, a task may not be
  `promoted` or `auto-collected`, `details.paperId` must name a committed record (resolved after every records
  file is read), `details.blockedBy` must be registered sources, `details.dueReview` must be `YYYY-MM-DD`; the
  run summary now prints the task queue by state.
- `assets/css/app.css` — `.task-*` rules on the existing graphite surfaces and tokens.
- `docs/DECISIONS.md` D-017, `docs/NEXT_STEPS.md`, `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`,
  `docs/ACTIVE_MILESTONE.md`, `docs/SESSION_NOTES.md`, `AGENTS.md`, `.clinerules/10-data-and-evidence.md`.

### Verified

- `npm run validate` PASS — 158 nodes, 25 evidence records, 26 sources across 10 repositories, 713 records,
  5 research tasks (5 open), 6 runs, 1 known warning.
- `screenshots/tmp/test-task-rules.mjs` — 21 checks pass (pure rules plus a rendered task view against the
  committed data with a DOM stub).
- `screenshots/tmp/test-tasks.mjs` — 11 validator cases behave as expected (complete task behind a committed
  paper passes; uncommitted paper, missing/unknown state, promoted, auto-collected, unregistered blocking
  source, malformed review date and unknown node all fail).

## 2026-12-27 — Patent batch throttled: an `error` source keeps its records (D-016)

### Changed

- `scripts/collect-sources.mjs` — `POLITE_DELAY_MS` 900 → 2500 ms, now a default with an `SMC_POLITE_DELAY_MS`
  override for a single run.
- `scripts/validate-data.mjs` — an auto-collected record may come from a `connected` source **or** from an `error`
  source that carries a `lastSuccessfulCheck`; `disconnected`, `blocked`, `manual` and `not-configured` sources still
  cannot own one. Without this a measured failure invalidated the whole repository the source had already built.
- `data/research/sources.json` — `src-google-patents-document-pages`: `connectionStatus: "error"`,
  `consecutiveFailures: 1`, `lastRunOutcome: "error"`, `lastRunRecords: 0`, four `HTTP 429` samples in `errors`, a new
  `limitations` entry recording the measured throttle. Watch list (94), `discovery.maxWatch` (150) and the 94 patent
  records are unchanged.
- `data/research/collection-status.json` — `run-20261227T123129Z` (`--only=src-google-patents-document-pages`), 0 of 94
  pages answered, 0 records added; 6 runs logged. Registry: 26 sources (15 connected, 4 blocked, 1 error,
  1 not-configured, 5 manual), 713 records.

### Decisions

- `docs/DECISIONS.md` **D-016** — a throttled source keeps the records it collected while it answered; politeness is a
  knob (default 2500 ms) after measuring 900 ms → 52 of 94 pages and 2500 ms → 0 of 94.

## 2026-12-27 — Milestone 5.3: the SMC Research Papers workbench, triage and the tenth repository

### Added

- `data/research/smc-paper-templates.json` (`schema: smc.paper-templates.v1`) — three section templates
  (`tpl-evidence-review`, `tpl-node-status-audit`, `tpl-chain-brief`), each a list of questions with a
  `snake_case` id, a label, a prompt, and for the required ones a minimum word count (minimum two sections per
  template, at least one required with `minWords`).
- `data/research/smc-research-papers.json` — the tenth registered repository (`smc-research-papers`,
  `dest: research-smc-papers`, `recordPrefix: spap`, kind `paper`, `templatesFile`), holding **0 records** by design:
  the file and the templates are the contract, the papers come from the owner's own work.
- `assets/js/research-papers.js` — the paper workbench rendered for a repository that ships `templatesFile`:
  the claim card (node status, claim wording, evidence count), the workbench (template, node, title, summary, one
  textarea and a live word-count chip per section: `46 / 40 words` → `is-ok` / `is-short`), "Research packet"
  export (`smc.research-packet.v1`), "Committed papers", "Templates", "Evidence triage" (newest-run digest + up to
  five suggested records per claim) and "Commit a paper" (paste a record JSON, get it validated and merged).
- `assets/js/paper-templates.js` — the pure paper rules (`templateFor`, `sectionsState`, `sectionState`,
  `validatePaperRecord`, `appendRevision`, `nextVersion`, `latestRevision`, `paperSlug`, `PACKET_SCHEMA`), shared by
  the view and mirrored by the validator so the panel and `npm run validate` cannot disagree.
- `assets/js/research-triage.js` — derived triage helpers (`chainIndex`, `nodeProposalsFor`, `recordDigest`,
  `buildResearchPacket`, `wordCount`): IDF-weighted wording overlap over node name and claim, at most five proposals,
  at least two distinct terms or a hit on the node's name. Nothing is stored and no record is written to.
- `#/research-smc-papers` nav link in `index.html` (17 sidebar destinations); `assets/js/data.js` loads a
  repository's `templatesFile` into `state.templates`; `assets/js/app.js` routes a templated repository to the
  workbench.
- `assets/css/app.css` — the SMC Research Papers panel styling (claim card, section fields, word-count chips,
  monospace output blocks, revision disclosure), 41 lines, all inside the existing graphite language.
- `data/research/algorithm-leaks.json` — one owner-authored record (`gleak-ipullrank-content-warehouse-docs`, the
  iPullRank report on the 2024 Content Warehouse leak) with its registry source `src-ipullrank-algo-leak`
  (`connectionStatus: "manual"`), registered beside the SparkToro source; the two Search Engine Land leak sources stay
  blocked.

### Changed

- `scripts/validate-data.mjs` — validates the templates file (`SECTION_ID`, required sections need `minWords`,
  `tpl-` slugs), the `templatesFile` agreement between registry and records file, and every SMC paper record: id
  prefix, `url` may be `null` (only for a repository that ships templates), `reviewStatus` may never be `promoted`,
  `details.templateId` must exist, `details.revisions[]` must run 1…n with `importedAt` and every required section of
  every version answered to its minimum. arXiv `kind: "paper"` records are untouched: the discriminator is
  `repo.templatesFile`, not the kind.
- `data/research/google-patents.json` 45 → 94 records (49 discovered), `data/research/sources.json` — the patents
  `discovery.maxWatch` raised 45 → 150 so further generations can be followed, **94 watch entries** used; two further
  patents-only runs logged (`run-20261227T115828Z` +49, `run-20261227T120038Z` +0 — 52 of the 94 watched pages answered
  and `errors` keeps four `HTTP 429` samples). Registry: **26 sources across 10 repositories** (16 connected, 4 blocked,
  1 not-configured, 5 manual); collector records **713**.
- `data/research/research-tasks.json` — the patents task now describes the forward-citation discovery path and the
  raised cap instead of saying collection is limited to nine watched numbers.
- `data/research/sources.json` — `smc-research-papers` repository entry gains
  `templatesFile: data/research/smc-paper-templates.json`.

### Decisions

- `docs/DECISIONS.md` **D-015** — the tenth repository, the template and revision schema, the repository-scoped
  discriminator, the workbench's never-writes-the-repository rule and triage-as-a-lead.

### Verified

- Commit `e43f502` (27 files) on `main`, live-checked on the GitHub Pages URL: `#/research-smc-papers` present,
  `assets/js/research-papers.js` / `paper-templates.js` / `research-triage.js` 200,
  `smc-research-papers.json` 0 records with `templatesFile` set, `smc-paper-templates.json` 4 principles and templates of
  7 / 6 / 6 sections, `google-patents.json` 94 records, `collection-status.json` 5 runs (newest
  `run-20261227T120038Z`), `sources.json` 10 repositories / 26 sources.

## 2026-12-26 — Milestone 5.2: Industry News feeds, DOJ pages, patent citation discovery

### Added

- `data/research/industry-news.json` — the eighth commit-backed repository (`dest: research-news`, `recordPrefix: ind`,
  kind `industry-post`): 95 records from seven publisher RSS feeds (Search Engine Journal 20, Search Engine Roundtable 15,
  Semrush 20, Ahrefs 10, WordStream 10, Bing Webmaster blog 10, Moz 10), each record the publisher's own headline,
  summary, author, categories, printed URL and date. 95/95 ids unique; published range 2021-09-01 → 2026-12-25.
- Seven feed sources in `data/research/sources.json` (`src-sej-feed`, `src-seroundtable-feed`, `src-ahrefs-blog-feed`,
  `src-semrush-blog-feed`, `src-wordstream-blog-feed`, `src-bing-webmaster-blog`, `src-moz-blog-feed`), each with its own
  `idPrefix` (`ind-sej`, `ind-srt`, `ind-ahrefs`, `ind-semrush`, `ind-wordstream`, `ind-bing`, `ind-moz`), plus two more
  DOJ sources (`src-doj-google-case-2023`, `src-doj-google-remedies-exhibits-2020`). Registry: 24 sources across
  9 repositories (16 connected, 4 blocked, 1 not-configured, 3 manual).
- `industryFeed` parser in `scripts/collect-sources.mjs` (RSS/Atom, `idPrefix`, digest entries skipped) and
  `KIND_LIMITS.industry-post` — commentary, cannot confirm a node.
- Patent forward-citation discovery: `patentForwardReferences` / `patentDocuments` read only the "Cited By" rows printed
  on the watched Google Patents document pages, keep rows whose printed assignee matches `discovery.assigneeFilter`,
  grow `watch[]` up to `discovery.maxWatch` (45) one generation per run, and write
  `details.discoveredFrom { publicationNumber, relation, citedByAssignee }`. Google Patents 9 → 45 records (36 discovered).
- `#/research-news` nav link in `index.html` (16 sidebar destinations) and, in `assets/js/research-repository.js`, the
  `industry-post` kind label, `disconnected` / `error` source badges and a "Cited by &lt;publication number&gt;" chip on a
  discovered patent.
- `docs/DECISIONS.md` **D-014** — the Industry News repository, the feed-metadata policy, bounded and attributed patent
  discovery, measured-failure write-back and the `totals.sources` warning.

### Changed

- `scripts/collect-sources.mjs` — `connectionStatus` may now be `error` (a source that used to answer stopped) or
  `disconnected` (never produced records), written only from a real fetch.
- `scripts/validate-data.mjs` — accepts `error` / `disconnected` (only with `consecutiveFailures >= 1` and a reason in
  `errors`), validates `watch[]`, `discovery` and `idPrefix`, and downgrades `totals.sources` drift to a warning (an
  error only when the total is larger than the registry).
- `data/research/google-court-cases.json` 321 → 407 records (court-filing 113 / trial-exhibit 294) across four DOJ
  sources; `data/research/google-patents.json` 9 → 45; `data/research/collection-status.json` gained two runs
  (`run-20261226T214341Z` — 9 attempted, 9 connected, +181; `run-20261226T214455Z` — `--only` patents, +36).
  Total collector records 446 → 663.
- `index.html` version chip now reads "Milestone 5 · Research automation" (was "Milestone 4 · Research engine").
- `README.md` — the repository table lists Industry News, records and feeds, patent discovery and the measured-failure
  statuses.

### Notes

- `discovery.maxWatch` stays at 45: the watch list is saturated (45/45), so discovery adds nothing further until the cap
  is raised deliberately. The saturation is recorded in that source's `limitations` (6 entries).
- No chain file, `data/master-optimisation.json`, `data/evidence.json` or `data/research/research-register.json` was
  touched: every record is still `reviewStatus: "unreviewed"` with `nodeIds: []`. Evidence adjudication stays paused.
- Verified locally (`npm run validate` PASS, 0 errors, 1 pre-existing warning; `screenshots/tmp/cdp-m52.mjs` → ALL CHECKS
  PASSED) and then live: commit `83c6940` pushed to `main`, and the live Pages site serves `industry-news.json`
  (95 records), `google-patents.json` 45, `google-court-cases.json` 407, newest run `run-20261226T214455Z` and the
  `#/research-news` nav link. The workflow file remains untracked (no `workflow` scope), so the run log holds local runs
  only.

## 2026-12-26 — Milestone 5.1: scheduled collection and the run log

### Added

- `.github/workflows/collect-sources.yml` — daily collection at 05:17 UTC plus `workflow_dispatch` (`only`, `force`,
  `dry_run`). It validates, collects (`SMC_TRIGGER` / `SMC_RUN_URL` in the environment), validates again, commits the
  changed research files to `main`, then requests a GitHub Pages build and polls the live
  `data/research/collection-status.json` until the new `runId` is served.
- `data/research/collection-status.json` — the collection run log (`smc.collection-status.v1`): `runs[]` newest first,
  capped at 30, each with `runId`, `trigger`, `partial`/`only`, timings, `attempted`, `succeeded`, `failed`,
  `checkOnly`, `skippedNotDue`, `added`, `revised`, per-repository `repositories[]` and `failures[]`; top level carries
  `lastSuccessAt`, `totals` and the newest run's `runId`/timings.
- Per-source health in `data/research/sources.json`: `lastRunOutcome`, `lastRunRecords`, `consecutiveFailures`
  (`lastAttemptedCheck` and `lastSuccessfulCheck` continue to be written from the real fetch).
- "Collection runs" panel in the repository view (`assets/js/research-repository.js`): the newest runs that concerned
  that repository (date, trigger badge, workflow-run link, connected/check-only/not-due/failed chips, records in the
  repository, added/revised, failures for its sources), a "Last collected" header chip and, on each source card,
  "last run connected" / "robots check only" with the record count and consecutive failures. Repositories with no
  automated source say so instead of showing an empty log.

### Changed

- `scripts/collect-sources.mjs` — `main()` rewritten around due-gating (`isDue`, `FREQUENCY_HOURS`; `--force` and
  `--only=` bypass it), per-source run records, run aggregation, a `GITHUB_STEP_SUMMARY` table and the run log.
  `writeRepository` now returns `revised` plus `addedBySource` / `revisedBySource`; `recordChanges` compares only the
  `details` keys the new record reports, and merges `{...previous.details, ...record.details}` so an absent key is
  preserved rather than counted as a revision. New exports: `isDue`, `mergeRecords`, `recordChanges`, `countRecords`,
  `FREQUENCY_HOURS`.
- `scripts/validate-data.mjs` — validates the new per-source health fields (`RUN_OUTCOME`) and the whole run log:
  schema, `runId` format and uniqueness, ordering, count arithmetic, repository/failure consistency, `totals` against
  the newest run and `totals.sources` against the registry (warns on `totals.records` drift); the report prints a
  collection-status line.
- `assets/js/data.js` — loads `data/research/collection-status.json` into `state.collectionStatus`; a missing file only
  warns, so the repository views still render.
- Docs: `AGENTS.md` (automation mandate), `.clinerules/10-data-and-evidence.md` (collection-run rules),
  `docs/DECISIONS.md` D-013, `docs/ARCHITECTURE.md` (run-log schema), `README.md` ("Automated collection").

### Notes

- Nothing in a collector run changes a node `status`, adds an evidence record or edits a record's `reviewStatus`,
  `nodeIds` or `firstSeen`; the run log is collection telemetry, not evidence. Evidence adjudication stays paused.

## 2026-12-26 — Milestone 4: research repositories (v0.5)

### Added

- `data/research/sources.json` — the central source registry: 8 repositories (7 of them showing collected records) and
  14 sources, each with repository, publisher, collection method and frequency, robots policy, discovered-record
  count, measured connection status, limitations and recorded errors.
- `data/research/{algorithm-updates,google-documentation,algorithm-leaks,google-patents,google-court-cases,research-papers,research-tasks}.json`
  — 446 collected records (13 / 74 / 0 / 9 / 321 / 24 / 5), all `reviewStatus: "unreviewed"`, each with `id`,
  `repository`, `kind`, `sourceId`, `title`, `summary`, `url`, `publishedAt`, `provenance`, `nodeIds` and a `details`
  object; repository-level `counts`, `kindLimitations`, `sourceIds`, `updated` and `collectedAt`.
- `scripts/collect-sources.mjs` — the collector that writes those files and records the real fetch result per source.
- `assets/js/research-repository.js` — read-only repository view: header (records, unreviewed, connected sources, kinds),
  the collected-records panel (description, kind limitations, kind filter buttons, search, `PAGE_SIZE = 60`
  pagination) and the registered-sources panel (status badge, metadata chips, note, limitations, recorded errors).
- Seven first-class navigation destinations under Research: Algorithm Updates, Google Documentation, Algorithm Leaks,
  Google Patents, Google Court Cases, Research Papers, Research Tasks (sidebar now lists 15 destinations).

### Changed

- `assets/js/data.js` — `state.registry` and `state.repositories` are loaded by `loadRepositories()` after the chains;
  a missing registry or records file only warns, so the chain views always still render.
- `assets/js/app.js` — repository destinations are routed from the registry (`repositoryForDest`), `updateCounts()`
  writes each repository's record total into its nav counter, and `destroyRepositoryView()` is called on every route
  change so the view's listeners cannot leak.
- `scripts/validate-data.mjs` — validates the registry, each repository entry, each records file and every record
  (stable IDs, unique IDs, known `kind`/`reviewStatus`, resolvable `sourceId`, counts consistency); `kinds` on a chain
  is now optional.
- `assets/css/app.css` — new "Research repositories" block (source cards, record cards with a three-line summary clamp,
  kind filters, empty state) and `.nav-dot[data-engine="repo"]`; on phones the kind filters and the pager button are
  44px.
- `index.html` — the seven nav links and the sidebar version chip ("Milestone 4 · Research engine").

### Fixed during verification

- A record chip carrying a full source title (`white-space: nowrap`) pushed the meta row 105px past the 390px viewport;
  record chips now wrap inside the card.
- The collected-records panel now comes before the registered-sources panel (the records are the reason the page
  exists), and the repository description moved with it.
- Kind limitations render as their own bulleted list instead of being appended to the description paragraph, and the
  `claimsCount` chip reads "20 claims" rather than a bare number.

### Verification

- `npm run validate`: PASS — 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked), 14 registered sources across 8 repositories (7 connected, 4 blocked, 1 not-configured,
  2 manual), 446 collector records (446 unreviewed), 0 errors, 1 known warning (no repository-backed research
  ingested yet). No chain, node, claim, status or evidence record changed.
- DevTools-protocol harness at 1366×900 (`screenshots/tmp/cdp-repo.mjs`): all seven destinations render with the right
  crumb, `aria-current`, nav count and registered-source badges, zero horizontal overflow, no console errors; court
  cases 60 → 120 records after "Show more", the Trial exhibit filter narrows to 224, search "Status Report" narrows to
  18, clearing restores 60; `#/google-seo` still renders 37 nodes / 16 categories with the evidence panel reset and no
  repository panel (the harness pins those exact counts and the idle evidence text). `TOTAL FAILURES: 0`.
- Mobile harness at 390×844 (2×) (`screenshots/tmp/cdp-repo-mobile.mjs`): no horizontal overflow on court cases,
  algorithm leaks and Google documentation; kind filters and the pager 44px, search field 43px, 13.5px record
  titles; the drawer lists all 15 destinations (7 repositories with their counts) at 44px, and closes again.
  `TOTAL FAILURES: 0`.
- Live verification (commit `5f0fa09`): `https://kevincreedycars-debug.github.io/search-marketing-chain/` serves
  `index.html`, `assets/css/app.css`, `assets/js/{app,data,research-repository}.js`, `data/research/sources.json` and
  all seven records files with SHA-256 hashes identical to the committed blobs, and the desktop harness re-run against
  the live URL reports `TOTAL FAILURES: 0`. Full hash list in `docs/CURRENT_STATE.md`.

## 2026-12-23 — Milestone 3.3: mobile optimisation (v0.4)

### Changed

- `index.html` — `viewport-fit=cover`; the topbar Menu and Evidence buttons carry visible labels; the sidebar gains a
  drawer close button; the evidence panel is split into a fixed `.sheet-bar` (grab handle, "Evidence panel", Close
  button) and an independently scrolling `#evidenceBody`.
- `assets/js/app.js` — `setDrawer` / `setSheet` are ignored above 1080px (mobile state cannot leak into desktop) and
  close both overlays when the viewport grows past the breakpoint; focus moves into the drawer on open, to the sheet
  close button when a node opens the sheet, and back to the bar buttons on close; tapping a research node or opening
  a node deep link raises the bottom sheet; evidence renders into `#evidenceBody`.
- `assets/css/app.css` — mobile layer only (≤1080px, ≤760px, ≤620px, ≤360px): sticky navigation bar with labelled
  buttons (44px), drawer with `visibility` hiding and 44px nav links, bottom sheet above the scrim with a fixed header,
  full-width single-column chain with tighter view/stage padding, 13px node labels, 44px node and toggle targets,
  16px form fields, three-row toolbar (search | filters + zoom | Expand/Collapse) with the live count note shown only
  while filtering, short "Expand"/"Collapse" labels, safe-area padding for notched devices.
- `assets/js/chain-view.js` — `has-selection` is cleared when a chain view renders (a selection in one chain no longer
  dims the next chain); the expand/collapse buttons render long and short label spans (desktop keeps "Expand all" /
  "Collapse all" as a single text run so the toolbar is pixel-identical); the live count note toggles `is-active`.

### Fixed

- The evidence bottom sheet was covered by the scrim (`z-index` 25 vs 28) and could not be tapped or scrolled; it is now
  stacked above it.
- `prefers-reduced-motion` zeroed transition durations but not delays, leaving the closed sheet `visibility: visible`
  for 220ms; delays are zeroed too.
- A selection made in one chain dimmed every node of the next chain to 42% (`has-selection` was never cleared).

### Verification

- `npm run validate`: PASS — 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked), 0 errors, 1 expected warning. No data file, claim, status or evidence record changed.
- Desktop regression: captures at 1920×1080 (`#/google-seo`, `#/bing-seo`, deep link to `gseo-discovery-sitemaps`) and
  1366×900 (`#/google-seo`) are **pixel-identical** (0 differing pixels) to the same captures of commit `a2c688d`.
- Mobile suite across 320×568, 375×812, 390×844, 414×896, 768×1024, 1024×768, 1366×900 and 1920×1080:
  `TOTAL FAILURES: 0` (layout, drawer, eight destinations, node tap → sheet, close, scrim, Escape, deep link,
  cross-engine link, search, filter, zoom, collapse/expand, breakpoint change).
- Real-time touch suite (DevTools protocol, true mobile viewport at 2× and raw `Input.dispatchTouchEvent` taps and
  drags) at 320, 375, 390, 414 and 768: `TOTAL FAILURES: 0`, no console errors — including the sheet dragging 205px
  while the page behind stayed put.
- Six-chain smoke harness: `TOTAL FAILURES: 0`.
- Live verification (commit `5695fed`): Pages serves the four changed assets byte-identical to the committed blobs,
  HTTP 200; the real-touch suite against the live URL at 320/390/414 reports `TOTAL FAILURES: 0`.
- Screenshots (gitignored `screenshots/tmp/`): `m04-{320,375,390,414}-01-chain.png`, `-02-drawer.png`,
  `-04-sheet.png`, `-05-sheet-scrolled.png`, `-06-inbox.png`, `m04-768-01-chain.png`.
- Note: evidence adjudication (Milestone 2) remains paused; no research content was edited.

## 2026-12-23 — Milestone 3.2: node aesthetic restored to illuminated glass panels (v0.3.2)

### Changed

- `assets/css/app.css` — the v0.3 extruded-slab treatment is withdrawn and the v0.2 node aesthetic (commit `0bab68c`)
  is restored, keeping every v0.3 connectivity and interaction improvement.
  - Tokens: `--surface-top`, `--surface-top-2`, `--surface-mid`, `--surface-side` and `--rim-rgb` removed (nothing
    consumes them). `[data-status]` blocks carry the v0.2 gradient values again — confirmed `--surface-hi #0A5033`,
    `--surface-lo #063D28`, `--surface-deep #04281A`, `--face-edge #39E991`, `--face-glow 0, 255, 136`,
    `--on-surface #E6FFF3`; suspected unchanged from 3.1a (`#6E4206 / #563204 / #341E03`, `#FFB347`, `255, 153, 0`);
    neutral `#1E262E / #141A20 / #0D1216`. `--depth-1/2/3` are now 6px / 4px / 3px (the small connector-anchor lift;
    `chain-view.js` reads them, so no JS change was needed).
  - `.primary`: soft rounded shape `6px 13px 13px 6px`, `rgba(var(--face-glow), 0.72)` illuminated border with a 3px
    left accent, the v0.2 body gradient (`--surface-hi 0% → --surface-lo 58% → --surface-deep 100%`) under the v0.2
    12% white sheen, and a soft shadow + restrained neon glow + lit-rim insets instead of the solid extrusion. The
    clipped parallelogram `::before` top face and the 2px → 12px box-shadow side faces are deleted; the `::after`
    under-glow is kept at the v0.2 size.
  - `.node` and `.node-l3`: soft rounded shape `4px 9px 9px 4px`, `rgba(var(--face-glow), 0.34)` illuminated border
    with the 3px `--face-edge` accent, the v0.2 horizontal status wash over graphite (`#151C23 → #0E141A`) plus a
    light top sheen, soft shadow + restrained glow insets; the `::before` top face and the 1px → 8px side faces are
    deleted. Hover and `aria-pressed` keep the v0.2 glow and selected wash, at the v0.3 lift.
  - Connectors, halos, travelling light, head dots, arrowheads, the stage rail, sidebar, topbar, evidence panel,
    controls and every node size/hierarchy value are untouched.
- Permanent design mandate updated: `AGENTS.md` ("Current design mandate (v0.3.2)"), `.clinerules/20-visual-and-ux.md`
  (Materials + non-negotiables) and `docs/DECISIONS.md` D-010 record that subtle neon illumination replaces heavy
  three-dimensional extrusion.

### Verification

- `npm run validate`: PASS — 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked), 0 errors, 1 expected warning (empty repository register). `git diff --stat` = only
  `assets/css/app.css` plus project memory and the mandate files — no data, script or markup change.
- Scanlines (`screenshots/tmp/sample.html`, x = 0.32): google-seo primary `#22664A → #033120` under a `#598E77` rim
  (v0.2 capture: `#1D5C42 → #04291C`, rim `#50816D`); bing-seo primary `#80571E → #3D2301` under an `#A18156` rim
  (v0.2 capture `#774F1A → #382003`) — the emerald and bright orange gradients are back.
- Smoke harness across all six chains (headless Microsoft Edge): `TOTAL FAILURES: 0`. Width probes at 414×896,
  620×900, 1080×900, 1366×900 and 1920×1080 report `widest-overflow=none`, `faded-count=0`. Top-level `#/bing-seo`
  dump: 47 connectors / 47 halos / 47 travelling lights / 47 head dots / 15 arrowheads (unchanged from v0.3.1).
- Screenshots reviewed: `v032-before-{google,bing,master,google-sel}.png` against
  `v032-after-{google,bing,master,google-sel}.png`, 2× crops `crop-v032-{google,bing}-{primary,node}.png` beside the
  v0.2 crops (`crop-v02-primary.png`, `crop-v02-node.png`) and the v0.3.1 crop `crop-after-node.png`, plus
  `v032-after-mobile-bing.png` at 414×896.
- Note: evidence adjudication (Milestone 2) remains paused; no research claim, status, note or evidence record was
  edited.

## 2026-12-23 — Milestone 3.1a: suspected amber restored to the v0.2 palette (v0.3.1)

### Changed

- `assets/css/app.css` — the `[data-status="suspected"]` material carries the v0.2 amber palette again, retrieved from
  commit `0bab68c` (`d15da39^`) instead of being re-derived: `--surface-hi #6E4206`, `--surface-lo #563204`,
  `--surface-deep #341E03`, `--face-edge #FFB347`, `--face-glow 255,153,0`, `--on-surface #FFF4E2`. The tokens v0.2
  never had are mapped from those values: `--surface-mid #603905` (the v0.2 hi→lo ramp evaluated at this file's 34%
  gradient stop), `--surface-side #563204` (the v0.2 lo face — the same side-to-deep relationship the confirmed slab
  uses), `--surface-top #FFB347` / `--surface-top-2 #F59E0B` (the v0.2 highlight orange and brand amber) and
  `--rim-rgb 255, 153, 0` (the v0.2 glow triplet that drew the v0.2 border `rgba(face-glow, 0.72)`).
- Rendered result on the suspected platforms: front face `#724913 → #5C3604 → #3A2202` (was `#4F3712 → #2C1E0A`)
  under a lit top face `#FDB54B` (was `#CDAC7F`), so suspected nodes read orange/amber instead of bronze/brown.
  Measured against the v0.2 capture `final-1920x1080-master.png` (`#774F1A → #382003`), the restored face is at or
  above the v0.2 brightness and matches its hue and saturation (H ≈ 34°, S ≈ 0.91).
- Connector tone: suspected paths return to the v0.2 amber pair while keeping the v0.3 widths, halos and opacities —
  `.conn.is-susp`, `.conn.is-related`, `.conn.is-active.is-susp`, `.conn-arrow.is-susp` use `rgba(255,179,71,…)`;
  `.conn-flow.is-susp`, `.conn-dot.is-susp`, `.conn-dot.is-related`, `.conn-dot.is-head.is-susp` (stroke `#FFF4E2`)
  and `.conn-arrow.is-active.is-susp` use `#FFB347`. Halos already used the v0.2 glow triplet `255,153,0`.
- Unchanged: every v0.3 improvement (extruded slabs, lit top faces, bevelled edges, `--depth-1/2/3`, connector halos,
  travelling light, head dots, arrowheads, node dimensions and hierarchy), the emerald confirmed material, the neutral
  material, the sidebar, topbar, evidence panel, toolbar controls and all research data. `assets/js/chain-view.js`
  needed no edit — it assigns only `is-ok` / `is-susp` classes and holds no status colours.

### Verification

- `npm run validate`: PASS — 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked), 0 errors, 1 expected warning (empty repository register). `git diff --stat` = only
  `assets/css/app.css` — no data, script or presentation-structure change.
- Pixel scanlines (`screenshots/tmp/sample.html`) of the rebuilt capture vs the v0.2 capture confirm the restoration:
  top face `#FDB54B`, face `#724913 → #5C3604 → #3A2202`, extrusion `#563204` / `#432702`.
- Smoke harness across all six chains (headless Microsoft Edge): `TOTAL FAILURES: 0`. Top-level deep-link dump of
  `#/bing-seo`: 47 connectors / 47 halos / 47 travelling lights / 47 head dots / 15 arrowheads.
- Screenshots reviewed: `amberfix-before-*.png` / `amberfix-after-*.png` for bing-seo, master-optimisation and
  google-seo at 1920×1080, selected-state captures for `google-seo` and `bing-seo`, 414×896 bing-seo, and 2× crops of
  a primary platform and a suspected node against the v0.2 crops (`crop-v02-primary.png`, `crop-v02-node.png`).
  Google SEO (emerald) is visually unchanged; only its 7 suspected nodes and their connectors moved.
- Note: evidence adjudication (Milestone 2) remains paused; no research claim, status, note or evidence record was
  edited for visual purposes.

## 2026-12-23 — Milestone 3.1: visual refinement v0.3 (3D nodes, illuminated connectors)

### Changed

- `assets/css/app.css` — materials rebuilt from pixel samples of `docs/design-reference/dashboard-north-star.webp`.
  Each `[data-status]` (confirmed / suspected / neutral) now declares the full material: lit top face
  (`--surface-top-2` → `--surface-top`, e.g. emerald `#4B7D63` → `#B4DCCB`), front-face gradient
  (`--surface-hi` → `--surface-mid` → `--surface-lo` → `--surface-deep`, e.g. `#10422A` → `#031A0E`), extruded side
  face (`--surface-side`), rim-light RGB (`--rim-rgb`) and glow RGB (`--face-glow`). The surfaces are darker and more
  saturated than v0.2, with the depth carried by rim light and face contrast rather than brightness.
- `.primary` category platforms: 66px tall, 16px label, a real lit top face (`::before`, skewed parallelogram using
  `--depth-1`), extruded right/bottom faces from a solid `box-shadow` stack (2px → 12px), bevelled edges
  (2px top highlight, 3px bottom shade, side bevels), a restrained outer glow and the existing under-glow (`::after`).
- `.node` evidence blocks: smaller version of the same slab — lit top face (`::before`, 6px; 4px for level-3 nodes),
  extruded right/bottom faces (1px → 8px; 5px for level 3), status-tinted body derived from `--face-glow`, rim-light
  border and brighter hover/selected treatments. Row gap raised to 12px and node type to 13px (12px at level 3).
- Illuminated connections: new `.conn-halo` glow layer behind every connector; core stroke 2.1px (2.8px for
  stage-to-stage `is-step`, 3.2–4px active); travelling `.conn-flow` light (`7 33` dash, 4.4s; 2.1s when active);
  status-toned endpoint dots with a filled `is-head` target dot; larger stage arrowheads.
- Layout: `.branches` max-width 420px → 372px (480px at ≥2200px), `.category` bottom padding 34px → 40px, so the
  primary platform reads as the dominant element; the 1420px breakpoint keeps a 58px/14.5px primary.
- `assets/js/chain-view.js`: connectors now emit a halo path, a head-marked target dot, and a larger arrowhead; the
  stage connector now lands directly on the next platform's top face (`topY - 2`). Connector geometry still reads
  `--depth-1/2/3` from the CSS, so the extrusion and the connector anchors stay in step.
- Sidebar, topbar, evidence panel, toolbar controls, expand chevrons and all keyboard/aria behaviour are unchanged.
  No global application bar was added.

### Verification

- `npm run validate`: PASS — 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked), 0 errors, 1 expected warning (empty repository register). `git diff --stat` touches only
  `assets/css/app.css` and `assets/js/chain-view.js` — no data file changed.
- Interactive smoke harness across all six chains (headless Microsoft Edge): `TOTAL FAILURES: 0`; google-seo reports
  52 connectors / 52 flow / 52 halos and 2 `is-active` connectors on a deep-linked selection.
- Width probes at 414×896, 620×900, 1080×900, 1366×900 and 1920×1080: `widest-overflow=none`, `faded-count=0`,
  document never wider than the viewport.
- Top-level deep-link DOM dumps: `google-aeo` 35 connectors / 35 halos / 70 dots / 35 head dots / 11 arrows,
  `claude-aeo` 35 / 35 / 70 / 35 / 11, `master-optimisation` 28 / 28 / 56 / 28 / 11, each with one active path.
- Screenshots captured before (live) and after at 1920×1080 and 2560×1440, plus selected, amber-category, master
  optimisation, bing-seo and 414×896 captures; pixel scanlines of the reference and of the rendered bars were compared
  numerically.
- Note: evidence adjudication (Milestone 2) remains paused; no research claim, status, note or evidence record was
  edited for visual purposes.

## 2026-12-23 — Milestone 3: visual redesign v0.2 (north-star diagram)

### Changed

- Chain diagram rebuilt toward `docs/design-reference/dashboard-north-star.webp`: extruded graphite stage bars with
  emerald (confirmed) and amber (suspected) faces, branching module rows with status icons, stage bands down the left,
  stage index counters, flowing SVG connectors that brighten along the selected path, and a restyled contextual
  evidence panel (breadcrumb, node title + status pill, Claim / Explanation / Evidence / Limitations / Open questions
  / Recommendations sections, source cards with PRIMARY CHECKED and review date).
- `assets/css/app.css`: `.category` grid retuned to `minmax(160px,1.05fr) minmax(200px,1fr) auto` with a 48px column
  gap; the single-column breakpoint moved from 1340px to 1420px (`minmax(140px,1.05fr) minmax(180px,1fr) auto`, 40px
  gap, primary column max 236px); wide-canvas clamps at ≥1890px (category max 1080px) and ≥2200px (category max
  1320px, primary 420px, branches 560px); status badges retokenised (7px square marker, `var(--confirmed)` /
  `var(--suspected)`, evidence marker `#4A5764`); at ≤760px the primary column is full width and the stage-to-stage
  waterfall connectors are hidden.
- `assets/js/chain-view.js`: stage bands and stage-to-stage connectors tagged `kind: 'step'`; connectors touching the
  selected node are marked `is-active`, related paths `is-related` and the rest `is-dim`; re-clicking the selected
  node (or pressing Escape inside the view) clears the selection, related highlighting and the evidence panel; the
  view API gained `clear()` and `refresh()` (synchronous connector redraw).
- `assets/js/app.js`: a cleared selection renders the empty evidence panel and rewrites the hash back to `#/<chain>`.
- `assets/js/evidence-panel.js`: panel restyled to the reference layout on the unchanged data contract.

### Added

- Optional `stages` metadata in all six chain files (`data/chains/*.json`, `data/master-optimisation.json`) grouping
  the existing categories into five conceptual bands. Presentation metadata only — no category, node, claim,
  evidence record or ID changed. `scripts/validate-data.mjs` validates it (slug stage IDs, unique IDs, referenced
  categories must exist in the same chain and cannot be grouped twice). Schema note: `docs/DECISIONS.md` D-008;
  deselect behaviour: D-009.
- `docs/design-reference/dashboard-north-star.webp` — the design reference for this milestone.

### Verification

- `npm run validate`: PASS — 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked), 0 errors, 1 expected warning (empty repository register).
- Interactive smoke harness across all six chains (headless Microsoft Edge): `TOTAL FAILURES: 0` — node and
  confirmed counts match the data, nodes are real buttons, no clipped labels, search narrows/clears, suspected filter
  matches the suspected count, zoom 110%/100%, collapse/expand keeps children in the DOM, selection sets
  `aria-pressed` + `has-selection`, connectors highlight, the evidence panel title matches the node, deselect and
  re-select both work.
- Width probes at 414×896, 620×900 and 1080×900 (google-seo, bing-seo, master-optimisation):
  `widest-overflow=none`, `faded-count=0`, document never wider than the viewport.
- Note: evidence adjudication (Milestone 2) is paused for this delivery; no research claim, status or evidence record
  was edited.

## 2026-12-22 — Milestone 2 (step 2): Google SEO canonicalisation → presentation adjudicated

### Changed

- `data/evidence.json` (25 records, 19 primary-checked, `updated: 2026-12-22`): six new primary-checked records —
  `ev-google-hreflang-doc` (Localized versions of your pages), `ev-google-title-link-doc` (Influencing your title
  links in search results), `ev-google-snippets-doc` (Control your snippets in search results),
  `ev-google-mobile-first-doc` (Mobile site and mobile-first indexing best practices), `ev-google-links-doc` (Link
  best practices for Google), `ev-google-manual-actions-doc` (Manual actions report, Search Console Help).
- `ev-google-helpful-content-doc` and `ev-google-page-experience-doc` upgraded to `primaryChecked: true`; scope notes
  for `ev-google-canonical-doc`, `ev-google-ranking-systems`, `ev-google-how-search-works` and
  `ev-google-crawling-overview` rewritten from exact source wording, with 2026-12-22 review dates.
- Source URLs corrected to their current locations: ranking systems guide →
  `/search/docs/ranking/ranking-systems-guide`; crawler overview → `/crawling/docs/crawlers-fetchers/overview-google-crawlers`
  (former Search Central URLs redirect, HTTP 200). `ev-google-canonical-doc` retitled "How to specify a canonical URL
  with rel=\"canonical\" and other methods".
- `data/chains/google-seo.json`: 26 nodes reviewed on 2026-12-22. Twelve promoted suspected → confirmed with claims
  scoped to source wording — `gseo-intent-locale`, `gseo-links-anchor-text`, `gseo-links-internal`,
  `gseo-authority-site`, `gseo-authority-expertise`, `gseo-quality-originality`, `gseo-freshness-deserves`,
  `gseo-experience-cwv`, `gseo-experience-mobile`, `gseo-spam-manual`, `gseo-presentation-title`,
  `gseo-presentation-snippets`. Confirmed nodes re-verified with rescoped explanations: `gseo-canonical-rel`,
  `gseo-canonical-hreflang`, `gseo-canonical-https`, `gseo-retrieval-systems`, `gseo-retrieval-spambrain`,
  `gseo-quality-helpful-core`, `gseo-spam-policies`, `gseo-experience-mobile`.
- Renamed (IDs unchanged): `gseo-intent-locale` → "Location, language and device context",
  `gseo-links-internal` → "Internal linking and crawlable links", `gseo-authority-site` → "Site-wide signals and
  classifiers".
- Claims that the fetched documentation does not support stay suspected with 2026-12-22 review notes:
  `gseo-query-understanding`, `gseo-query-language`, `gseo-retrieval-candidate-set`, `gseo-intent-classification`,
  `gseo-relevance-text-match`, `gseo-relevance-entities`, `gseo-freshness-recrawl`.
- Research findings: the Helpful content system became part of core ranking systems in March 2024 (Panda 2015,
  Penguin 2016 retired); "site-wide signals and classifiers" is Google's own wording; no single "page experience
  signal" exists and Core Web Vitals are used by ranking systems; the snippets guide does not state that structured
  data influences snippet text, so that clause was dropped from the claim and kept as an open question.
- `data/chains/google-seo.json` `updated` field set to 2026-12-22 (the UI renders it as "Evidence reviewed …") to
  match the 2026-12-22 node review dates and the `evidence.json` `updated` date.
- Totals: Google SEO 37 nodes (30 confirmed, 7 suspected); all six chains 158 nodes (35 confirmed, 123 suspected).

## 2026-12-21 — Milestone 2 (step 1): Google SEO discovery, crawl, render and index adjudicated

### Changed

- `data/evidence.json`: `ev-google-sitemaps-doc` (What is a sitemap) and `ev-google-how-search-works` (In-depth
  guide to how Google Search works) fetched, read and marked `primaryChecked: true` with scope notes.
- `data/evidence.json`: added `ev-google-crawl-budget` (Optimize your crawl budget),
  `ev-google-sitemaps-build` (Build and submit a sitemap) and `ev-google-noindex-doc` (Block search indexing with
  noindex), all `primaryChecked: true`. Totals: 19 evidence records, 10 primary-checked.
- `data/chains/google-seo.json`: five nodes promoted from suspected to confirmed after exact-quote review —
  `gseo-discovery-sitemaps-lastmod`, `gseo-discovery-links`, `gseo-crawl-budget`, `gseo-render-queue`,
  `gseo-index-selection`; `gseo-index-noindex` now also cites `ev-google-noindex-doc`; `gseo-discovery-sitemaps`
  re-verified unchanged (the canonicalisation guide still states sitemaps are a weaker signal).
- `gseo-discovery-sitemaps-lastmod` renamed "lastmod accuracy signal" (ID unchanged).
- Claims rescoped to what the sources state: lastmod accuracy condition (not recrawl frequency); discovery via
  links and submitted sitemaps (no "primarily"); separate crawling and rendering queues with a wait of seconds or
  longer (no direct static-versus-JavaScript latency claim); index suitability assessment (no quality-signal claim).
  Removed extrapolations are recorded as open questions.
- Data totals: 23 confirmed / 135 suspected nodes; Google SEO categories 1–4 are fully confirmed.

## 2026-12-21 — Milestone 1: Live Proof of Concept v0.1

### Added

- Development harness adapted from `trading-agent-dashboard`: `AGENTS.md`, `.clinerules/`,
  `docs/STARTUP.md`, `docs/MASTER_BUILD_BRIEF.md`, `docs/ARCHITECTURE.md`, `docs/CURRENT_STATE.md`,
  `docs/CURRENT_TASK.md`, `docs/ACTIVE_MILESTONE.md`, `docs/SESSION_NOTES.md`, `docs/NEXT_STEPS.md`,
  `docs/DECISIONS.md`, `docs/CHANGELOG.md`, `README.md`.
- Workspace emerald green frame in `.vscode/settings.json` (`#047857` / `#064E3B`).
- Data layer: five engine chains, master optimisation chain, evidence register, research register placeholder
  (6 chains, 80 categories, 158 nodes — 18 confirmed, 140 suspected; 16 evidence records, 5 primary-checked).
- Dashboard: persistent sidebar (8 destinations), 3D chain stage with extruded platforms, animated connectors,
  node selection, contextual evidence panel, confirmed/suspected filter, search, zoom, expand/collapse,
  related-node highlighting, dynamic progress counters.
- Master Optimisation Chain with cross-engine node links and navigation into engine nodes.
- Research Inbox (capture, dedupe, edit, status, engine tags, notes, findings, node links) and Research Ingested
  (archive, retained history, restore) on `localStorage`, with versioned JSON export/import.
- `package.json`, `scripts/validate-data.mjs` and `npm run validate` for offline data integrity checks;
  `npm run serve` for a local preview.

### Fixed

- Data: `gseo-crawl-noindex-behaviour`, `gseo-render-rendered-html`, `gseo-canonical-hreflang` and
  `gseo-retrieval-spambrain` were nested as children of parents whose ID prefix they did not share; promoted to
  category-level nodes so every child ID follows `<parent-node-id>-<slug>`.
- Data: double-encoded em dash in the title of `ev-anthropic-web-search-doc` in `data/evidence.json`.
- Docs: `.clinerules/10-data-and-evidence.md` referenced `assets/js/store.js`; corrected to
  `assets/js/research-store.js`. `docs/ARCHITECTURE.md` now attributes search, filters and zoom to
  `assets/js/chain-view.js`.

### Deployed

- Git repository initialised on `main`, `.gitattributes` pins LF, first commit `708d8b6`.
- Public repository created: https://github.com/kevincreedycars-debug/search-marketing-chain
- GitHub Pages enabled from `main` root; build reached `built` and
  https://kevincreedycars-debug.github.io/search-marketing-chain/ returned HTTP 200 on 2026-12-21.
- Live verification with headless Microsoft Edge: Google SEO chain renders 37 nodes (13 confirmed, 24 suspected) in
  16 categories, Master Optimisation renders 17 actions, Research Inbox renders its capture form, and deep links
  populate the evidence panel and its cross-engine link buttons.
