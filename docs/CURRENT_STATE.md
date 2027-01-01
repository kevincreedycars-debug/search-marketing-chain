# CURRENT STATE — Search Marketing Engine

Last updated: 2027-01-01

## Repository

- Local path: `D:\Search Marketing Chain` — git repository, branch `main`, first commit `708d8b6`.
- Repo: `kevincreedycars-debug/search-marketing-chain` (public), remote `origin`.
- Live URL: https://kevincreedycars-debug.github.io/search-marketing-chain/ — GitHub Pages from `main` root,
  build `built`, HTTP 200 on 2026-12-21.
- Stack: static HTML + CSS + native ES modules, no build step, no runtime dependencies.
- **Brand since M7: the Search Marketing Engine** (the repository, the Pages URL and the storage-key prefix `smc`
  keep their names; the *Search Marketing Chain* is the optimisation chain inside the Engine).

## TASK-0008 — the operating model, the hub and the published collection workflow (2027-01-01)

- **Roles** (D-032): Dan owns the project and makes the strategic decisions; **Claude is the research lead** —
  architecture, planning, research direction, evidence adjudication, quality assurance and coordination — and takes
  over the responsibilities earlier documents list for Astra (those mentions are historical and are left as written);
  the implementation agent (Cline / DeepSeek) implements, tests, documents, commits and deploys; GitHub stays the source
  of truth for code, chain data, validated research and project memory.
- **The communication hub.** The owner keeps a private hub — a shared spreadsheet (project state, task queue, agent
  status, decisions, messages, change log, handover) plus a client program kept outside this repository on the owner's
  computer. It is the source of truth for assignments, status and messages; GitHub remains the source of truth for the
  work. Nothing about it — no link, ID, path, credential or hub text — is committed, rendered or served here, and no
  dashboard coordination feature exists. Every session now checks the hub's inbox and tasks at the start and records
  the commit SHA, task status, agent status and a handover there at the end (`AGENTS.md`,
  `.clinerules/00-session-workflow.md`). Prompts are still pasted by the owner: there is no automatic dispatch.
- **The collection workflow is published** (2026-12-31, commit `c84391a`): `.github/workflows/collect-sources.yml` is on
  `main` and runs in GitHub Actions daily at 05:17 UTC, committing the changed research files itself and requesting the
  Pages rebuild. The earlier blocker — the `gh` token carried no `workflow` scope — is closed. Its first run, the manual
  dispatch `run-20261231T140605Z`, committed 51 new records as `7f7464f`, and the first **scheduled** run fired on its
  own on 2027-01-01 (`run-20270101T134541Z`, 9 sources connected, 1 failed, 7 not due), adding 5 records as `e3d6049`,
  the newest commit on `main`; the run log holds 8 runs. Earlier statements in this file that the workflow file is
  untracked or needs the `workflow` scope are superseded.
- **The working tree on the owner's machine is not clean**: an uncommitted performance prototype (modified
  `package.json` and `scripts/validate-data.mjs`, plus untracked `assets/js/performance-rules.js`,
  `data/performance-demo.json`, `data/performance-registry.json`, `scripts/build-performance-demo.mjs`,
  `scripts/performance-import.mjs`, `scripts/test-performance-rules.mjs`, `scripts/fixtures/performance/` and
  `perf-readings.txt`). None of it is on `main` and none of it was committed with this documentation change.
- **Nothing else changed**: no chain, node `status`, evidence record, `research-register.json` entry, task, paper,
  experiment, dashboard view or data file. Milestone 2 stays paused.

## Milestone 11 — Controlled Optimisation Implementation, Approval and Verification (2026-12-28)

- **The audit rules were reviewed before any write capability was added** (D-031). Every check declares a `judgement`
  (`defect`, `observation`, `recommendation`) and a `scope`; a failed observation or recommendation is reported as
  `observed` ("Observed — needs judgement"), never as `failed`; `website.intent.restrictions[]` declares a noindex or
  robots disallow intentional and the check counts it as intended; a truncated crawl turns a crawl-scoped pass into
  `insufficient-data`, `orphan-pages` reports insufficient data and `buildTasks` will not resolve a task. An observed
  condition still creates a task (`judgementRequired: true`). `ENGINE_VERSION smc-audit/1.1`; ten checks hold
  `version: 2`. The demo crawl now reads: 30 findings — **8 failed, 8 observed, 3 passed, 11 blocked**, 16 tasks.
- **The crawler** (`scripts/crawl.mjs`, `smc-crawler/1.1`) adds `includeUrls`, and per-page `bodyHash`, `fetchedAt`,
  `etag` and `lastModified` so a proposal can prove the page it was written for has not changed.
- **Change proposals** (`assets/js/change-rules.js`): 12 statuses, 4 risk levels (low and medium executable; canonical,
  robots, noindex and redirect are high risk and `manualOnly`), 8 kinds, the 33-field proposal contract,
  `planProposals`, `approvalGate`, `verificationResult`, `proposalSummary`. A proposal is derived from a redirect chain
  or the owner's declared intent; everything else is a **manual implementation task**. No wording is generated.
- **Execution** (`scripts/exec-adapters.mjs`, `data/execution-adapters.json`): one adapter contract and one implemented
  adapter, `adp-static-files`, which edits one exact element in a controlled working copy on this machine and refuses
  the committed fixture site as a root. WordPress, WooCommerce, Shopify and Magento are `planned` boundaries with
  `capabilityMissing` and no code. `int-change-adapter` is implemented; **0 executable modules**.
- **Lifecycle** (`scripts/change-engine.mjs`, `scripts/change.mjs`): `intent`, `propose`, `approve`, `reject`,
  `schedule`, `execute`, `verify`, `rollback`, `history`. Every write passes the gate: approved at the exact version,
  executable risk, an adapter that holds the permission and a capture/rollback capability, a verification requirement,
  a rollback method, no open blocking dependency, state hashes that still match the newest crawl, and no earlier
  execution of that version.
- **Verification is a re-crawl and a re-audit**: `verified` only when the specific issue is resolved, no other URL
  changed and no new check failed; `failed` when it did not; `incomplete` (recorded as `verification-pending`) when the
  crawl was truncated or the check could not run. A rollback restores the captured file and is verified by the finding
  coming back.
- **Storage** (`scripts/audit-store.mjs`, `smc.audit-store.v2`): the same gitignored SQLite store now also holds
  proposals, versions, approvals, executions, snapshots, observations, verifications, rollbacks and the event trace;
  a snapshot is exposed by file and hash only.
- **Dashboard**: `#/website-audits` (and a website's audit page) gained "Proposed changes and implementation" — the
  approval queue, proposal cards with before/after, risk, permissions, verification and rollback, execution and
  verification records, blocked changes and outstanding requirements, the implementation history, and Approve / Reject
  / Execute / Roll back controls that only appear when the control bridge (`scripts/change-server.mjs`,
  127.0.0.1:8790) answers a page served from this machine. Findings show a judgement badge and a footing line.
- **The public dashboard stays synthetic**: `data/website-audit-demo.json` carries a five-proposal synthetic change
  lifecycle (1 verified, 1 rejected, 1 rolled back, 2 awaiting review) and no controls; GitHub Pages never calls the
  control bridge.
- **The architecture map** has an eleventh layer, Controlled implementation (5 modules) — 58 modules across 11 layers.
  Sidebar 25 destinations; version chip "Milestone 11 · Controlled change engine".
- **Suites**: `npm run test:changes` 73, `npm run test:lifecycle` 47 (real edits on a working copy of the fixture site),
  `npm run test:bridge` 12, `test:audit` 43, `test:crawl` 71, `test:modules` 32, `test:websites` 58; browser harnesses
  `screenshots/tmp/cdp-m11.mjs` 28 and `cdp-m11-control.mjs` 13.
- **Unchanged on purpose**: no chain, node status, evidence record, register entry, task, paper or experiment was
  touched; Milestone 2 stays paused; no credential is stored; no CMS write connector exists.
- **Live verification** (`screenshots/tmp/live-m11.mjs`, 23 checks, against the Pages URL at `1d0792e`): the 11 M11 files
  byte-identical, the Milestone 11 chip, the eleven-layer map (58 modules), the synthetic demonstration record and its
  five-proposal change lifecycle, no controls on the public page, the control bridge reported as not reachable from
  Pages, 0px overflow at 390px, no console errors; screenshots `live-m11-audits.png`, `live-m11-audits-mobile.png`, log
  `live-m11-run.txt`.

## Milestone 10 — Operational Website Audit Engine and Task Generation (2026-12-28)

- **A real local crawler.** `scripts/crawl.mjs` (`smc-crawler/1.0`) is the `int-crawl` implementation: it fetches one
  host's server HTML with a declared user agent, obeys robots.txt (longest match, allow on a tie), waits between
  requests, honours `maxPages` / `maxDepth` / `pathPrefix`, follows redirects manually to record the whole chain,
  reads the sitemaps its robots.txt names (index one level) and records status, content type, response time, depth,
  discovery source, X-Robots-Tag, canonical, hreflang, headings, image alt text, anchors, JSON-LD, word count and
  `renderStatus: "not-rendered"`. It never fetches an asset, never leaves the host for a link, never submits a form
  and holds no credential.
- **The rules once.** `assets/js/audit-rules.js` declares **30 checks** across all 12 modules: **19 implemented**
  (robots disallow, noindex on submitted pages, crawl errors, redirect chains, broken internal links, canonical
  missing/repeated, canonical not absolute, canonical target, sitemap consistency, sitemap lastmod, redirecting
  internal links, anchor quality, orphan pages, crawl depth, invalid JSON-LD, missing structured data, missing or
  duplicate title, missing or duplicate meta description, heading structure) and **11 blocked** with their reason
  (render parity, structured-data validation, content relevance, authority signals, Core Web Vitals, mobile parity,
  date consistency, answer extraction, citation corroboration, index coverage, change record). `evaluateChecks` never
  lets a blocked check pass or fail and turns a throwing check into insufficient data. `checkCoverage` reads
  `19 implemented · 11 blocked · 12 modules covered · 3 partly covered`.
- **The private store.** `scripts/audit-store.mjs` — one `node:sqlite` database at `audit/smc-audit.sqlite`
  (gitignored): websites, crawls, crawl_pages, crawl_links, crawl_errors, audit_runs, findings, tasks, task_runs. It
  is the interface a Supabase backend would implement (`STORE_INTERFACE`). `scripts/audit-server.mjs` is the
  loopback read-only bridge on `127.0.0.1:8789` (`/ping`, `/audits`, `/website?id=`; GET only; 405 on a write; 403
  for a non-localhost origin without its token).
- **The engine as one command.** `scripts/audit.mjs`: `add`, `websites`, `crawl`, `audit`, `run`, `import-sf`,
  `tasks`, `report`, `demo [--write-demo]`, `serve` (`npm run audit`, `audit:serve`, `audit:demo`).
- **The task engine.** One persistent task per failed check with id `task-<website-id>-<check-id>`, the module and
  research nodes, affected URLs, issue, action, dependencies, verification, and a priority that is a formula:
  `severityWeight × 1000 + scopeBucket × 100 + (120 − modulePriority)`, banded P1–P4 and printed on the task. A
  recurring finding updates the same task (`timesSeen`, `runIds`, history); a check that passes on a re-crawl resolves
  it; insufficient data or a blocked capability leaves it untouched. Nothing performs a change.
- **The controlled test site.** `scripts/fixtures/test-site/` (18 pages) served on loopback by
  `scripts/fixture-site.mjs` (three redirects, an X-Robots-Tag header, a robots.txt disallow, a sitemap with a noindex
  URL, a 404 and a missing lastmod, an orphan page, a four-click chain, duplicate metadata, an unparseable JSON-LD
  block and an external link), with a README mapping every seeded fault to the check that finds it.
- **The demonstration record.** `data/website-audit-demo.json` (`smc.website-audit-demo.v1`, `demo: true`): the real
  engine's output against the fixture — 22 URLs, 42 links, **30 findings (16 failed, 3 passed, 11 blocked)** and
  **16 open optimisation tasks** (1 P1 · 4 P2 · 5 P3 · 6 P4). `scripts/validate-audit-demo.mjs` holds it to a
  synthetic website, loopback URLs only, known check and module ids, blocked checks that never pass, the priority
  recomputed from the formula, one task per failed finding and no credential-looking key.
- **The dashboard.** `assets/js/website-audits.js` renders `#/website-audits` and `#/website-audits/<website-id>`:
  source badge, where the data lives and the local commands, audit overview, crawl history, data coverage, module
  execution status, the prioritised task queue, findings by module (each with observed data, affected URLs, action,
  limitation, footing and node deep links), blocked checks and missing data, and the pages the crawl collected. It
  probes the loopback bridge only when served from localhost over http; on GitHub Pages it shows the committed
  demonstration record and says why.
- **Bridge proved in a browser.** With `scripts/audit-server.mjs` running over a store filled by the CLI, the page
  switches to `Local audit store on this machine` and shows the private website (`screenshots/tmp/cdp-m10-bridge.mjs`).
- **States after M10**: `4 websites (4 synthetic) · 10 connectors (1 tested, 1 read verified: conn-generic-crawl) ·
  0 connected sources · 10 integration interfaces · 2 implemented (int-portfolio, int-crawl) · 12 modules · 0
  executable · 53 modules across 10 architecture layers · sidebar 25 destinations · chip "Milestone 10 · Website audit
  engine"`.
- **Verification**: `npm run validate` PASS (0 errors, 1 known warning); `test:audit` 43 checks; `test:crawl` 71
  checks; `test:modules` 32 checks; `test:websites` 58 checks; `screenshots/tmp/cdp-m10.mjs` → 50 checks PASS at 1440
  and 390.
- **Live-verified** at `99036b9` (the milestone commit is `d8851ec`; the follow-up re-renders the audits view after
  the bridge probe): `screenshots/tmp/live-m10.mjs` → **ALL CHECKS PASSED (35 checks)** against
  https://kevincreedycars-debug.github.io/search-marketing-chain/ — the 13 M10 files byte-identical to the commit,
  "Milestone 10 · Website audit engine" served, 25 nav links, the ten-layer map with the audit layer (six modules,
  operational), the audit digest and source badge, the bridge line saying the bridge is not reachable from Pages, the
  task queue in priority order, 30 findings, 11 blocked checks, the module table, the pages table, the website detail
  audit panel, the module coverage reading, the websites digest (4 synthetic · 1 tested connector · 2 implemented
  interfaces), only one connector read-verified, 0px overflow at 390px and no console errors; screenshots
  `live-m10-audits.png`, `live-m10-audit-website.png`, `live-m10-audits-mobile.png`.
- **Not done, by design**: no real website crawled; no renderer, no Core Web Vitals, no Search Console or GA4, no
  schema validator (those checks are blocked); no credential, no Supabase project, no paid service; no chain, node
  status, evidence record, register entry, task, paper or experiment touched; Milestone 2 paused; Milestone 11 not
  started.

## Milestone 9 — Website Registry and Connectivity Framework (2026-12-28)

- **The website registry is data** — `data/website-registry.json` (`smc.website-registry.v1`, `updated` 2026-12-28):
  `persistence` (tier `synthetic-committed`, backend `none`, `privateBackend {available: false, provider: supabase,
  status: not-configured}`, five rules), `interface[]` (the **16** website fields), `portfolios[]` (**2**:
  `pf-ecommerce`, `pf-content`) and `websites[]` (**3 synthetic** records on reserved `.example` domains). Each website
  carries id (`web-<slug>`), name, domain, record, portfolio, stack (`cms`, `commerce`), type, objectives, markets,
  languages, engines, connections, history, notes, `addedAt`, `lastReviewed`.
- **The connector contracts are data** — `data/website-connectors.json` (`smc.website-connectors.v1`): a 16-field
  `connectorInterface[]` and **10 connectors**: `conn-wordpress`, `conn-woocommerce`, `conn-shopify`, `conn-magento`
  (→ `int-cms`), `conn-generic-crawl` (→ the new `int-crawl`), `conn-gsc`, `conn-ga4`, `conn-google-ads`,
  `conn-supabase`, `conn-n8n`. Each carries the auth method, its requirements, the read-only permissions, where the
  credential is kept (never a value), the data it can read, what it must not read, the validation check, the error
  handling and `testStatus` — **every one `untested`**.
- **The rules live once** in `assets/js/website-rules.js` (the id/domain patterns, `normaliseDomain`,
  `isSyntheticDomain` over RFC 2606 reserved names, `nextWebsiteId`, `findDuplicateWebsite`, `CREDENTIAL_KEY`,
  `validateWebsiteInput`, `applyConnectionChange`, `connectorsForWebsite`, `dataAvailability`, `connectionCounts`,
  `moduleEngines`, `moduleEligibility`, `outstandingRequirements`, `auditReadiness`, `registrySummary`, label/badge
  maps). The browser store is `assets/js/website-store.js` (`localStorage smc.websites.v1`); the view is
  `assets/js/websites.js` (`#/websites`, `#/websites/<website-id>`).
- **Private by construction**: committed records must be synthetic (reserved domain enforced by rules and validator),
  a credential-looking key is refused anywhere in either file, `connected` needs `validatedAt` + `testRef` +
  `lastSuccessAt`, a synthetic record may never be connected, and the browser store refuses `connected` outright.
- **The bridge**: `int-portfolio` in `data/optimisation-modules.json` is now **implemented**
  (`implementedBy: "assets/js/websites.js"`) and `int-crawl` is a new placeholder added to the 10 modules that read a
  site — so the M8 reading is now `12 modules in the plan | 12 planned | 1 awaiting data | 11 waiting on a dependency |
  0 executable | 10 integration interfaces · 1 implemented`.
- **The reading today**: 2 portfolios · 3 websites (3 synthetic) · storage: synthetic committed registry · 10
  connectors · 0 tested · 0 connected sources · **0 of 36 module-site pairs eligible** (48 once a browser-local website
  is added) · 10 integration interfaces · 1 implemented. Every website reads **Not ready to audit**; no audit, ranking
  factor, performance figure or recommendation is invented anywhere.
- **`#/websites`** renders the digest, "Where the registry lives", the portfolios, the registry with `aria-pressed`
  portfolio filters, the **Add Website** form (browser-local only, same rules as the validator), the **data
  availability matrix**, the **module eligibility matrix** and the collapsible **connector contracts**; a detail route
  renders the website head, audit readiness and history, the outstanding data requirements, the connections (with the
  contract each must satisfy and the owner's controls for a browser record) and module eligibility module by module.
- **Architecture map**: the portfolio layer is four built modules (`Website registry` live, `Website connections`
  local, `Private website storage` local, `Module eligibility` live) — **47 modules across nine layers**.
- Sidebar **24 destinations**; version chip "Milestone 9 · Website registry"; `npm run test:websites` (57 checks);
  `npm run validate` PASS (website registry line: `2 portfolio(s), 3 website(s) (3 synthetic), 10 connector(s) (0
  tested, 0 read verified), 0 connected source(s)`); `screenshots/tmp/cdp-m9.mjs` 73 checks.
- **No Supabase or n8n infrastructure exists** beyond the M8 placeholder interfaces: the private backend stays
  `available: false` and the registry stays synthetic-committed plus browser-local.
- **Milestone 6 intake persistence, verified and not expanded**: submissions live in the browser only
  (`smc.intake.v1` + IndexedDB `smc-intake/files`); the Knowledge Base ledger is machine-local and gitignored
  (`D:\SMC Knowledge Base\intake\submissions.json`, `submissions: []`).
- **Live-verified** at commit `04e0069`: `screenshots/tmp/live-m9.mjs` → ALL CHECKS PASSED (43 checks) against
  https://kevincreedycars-debug.github.io/search-marketing-chain/ — the 12 M9 files byte-identical to the commit,
  "Milestone 9 · Website registry" served, 24 nav links, 47 modules over 9 layers, the Websites digest, three synthetic
  cards, the matrices, the untested contracts, a browser-local add, a duplicate refusal, the detail view, 0px overflow
  at 390px and no console errors; screenshots `live-m9-websites.png`, `live-m9-websites-detail.png`,
  `live-m9-websites-mobile.png`.

## Milestone 8 — the optimisation-module framework and the Optimisation Modules dashboard (2026-12-28)

- **One standard module interface, declared as data.** `data/optimisation-modules.json`
  (`smc.optimisation-modules.v1`, `updated` 2026-12-28) holds the 15-field contract in `interface[]` (`id`, `name`,
  `stage`, `categoryId`, `priority`, `dependsOn`, `dataRequirements`, `nodeIds`, `auditLogic`, `recommendations`,
  `implementation`, `verification`, `performance`, `maturity`, `lastReviewed` — each with `key`, `label`, `kind`,
  `required`, `note`), **9 integration interfaces** in `integrations[]` (`int-<slug>`, every one a
  **placeholder**: website portfolio, CMS, Google Search Console, GA4, …) and **12 modules** in `modules[]`
  (`mod-<slug>`, `mod-technical-accessibility` → `mod-governance`), all `maturity: "planned"`.
- **The rules live once** in `assets/js/module-rules.js` (347 lines): `MODULE_SCHEMA`, `MODULE_ID` /
  `INTEGRATION_ID`, `MODULE_MATURITY`, `OPERATIONAL_MATURITY`, `INTEGRATION_STATES` / `_GROUPS`,
  `IMPLEMENTATION_MODES`, `PLAN_STATES`, `MODULE_IDENTITY_FIELDS`, `FORBIDDEN_FIELDS`, `priorityOrder`,
  `integrationIndex`, `dependencyProblems`, `planModules`, `evidenceReading`, the label/badge maps and
  `moduleIntegrationStates`. `scripts/validate-data.mjs`, `scripts/test-module-rules.mjs` and
  `assets/js/optimisation-modules.js` all import it, so the validator, the unit checks and the view agree.
- **`#/optimisation-modules`** (new destination, sidebar **23 destinations**, version chip
  "Milestone 8 · Optimisation modules") renders four sections from the registry: the digest header (derived counts and
  Expand all / Collapse all), the **orchestration plan** (12 cards in dependency-then-priority order, each with its
  plan-state badge, maturity badge, priority, step, stage name, human category name, review date, the derived evidence
  reading and blocker chips spelled out in words), the **integration interfaces** (state badge, group, mode,
  "Needed by n modules", purpose, the recorded limitation, the using modules) and the **module interface** (15 rows).
  Node references are deep-link chips; the view writes nothing.
- **The reading today**: `12 modules in the plan | 12 planned | 1 awaiting data | 11 waiting on a dependency |
  0 executable | 9 integration interfaces · 0 implemented`. `mod-technical-accessibility` is the one awaiting data
  (its dependencies are not blocking it, its interfaces are placeholders); the other eleven wait on dependencies.
- **Honesty rules in the validator**: `implementedBy` must name a file that exists in this repository and a
  placeholder may not name one; an operational maturity (`live`, `local`) on a module that needs a placeholder is an
  **error**; a plan that counts an executable module while every interface is a placeholder is an **error**;
  `stage` / `categoryId` are cross-checked against `master-optimisation`; unknown, self and circular dependencies are
  errors; `promoted`, `status`, `evidenceId`, `evidenceIds` and `reviewStatus` are refused on the registry and on
  every module.
- **A module is a definition, not a finding**: maturity is what backs a module in this build, and the evidence reading
  on a card is derived at render time from the research nodes the module names (`evidenceReading`: confirmed only
  when every node named is confirmed). Supporting evidence records are read from those nodes too — a module stores
  no evidence id.
- **Verification**: `npm run validate` PASS (6 chains, 158 nodes / 35 confirmed, 25 evidence records, 26 sources,
  719 collector records, 11 open tasks, 0 experiment records, 12 modules / 9 integrations, 0 errors, 1 known warning);
  `npm run test:modules` → **ALL CHECKS PASSED (32 checks)**; `screenshots/tmp/cdp-m8.mjs` → **ALL CHECKS PASSED
  (42 checks)** headlessly (title, chip, 23 nav links, 12 cards in plan order, card `data-state` parity with the
  rules, the digest chips, no confirmed badge on a planned module, blockers as words, 9 placeholder integrations,
  15 interface fields, expand/collapse, Expand all / Collapse all, a node deep link, teardown on the next route, the
  architecture map still rendering afterwards, reduced motion, nothing written to `localStorage`, 390px with 0px
  overflow and ≥40px toggles, no console errors). Screenshots `m8-modules-{top,expanded,mobile}.png`. Committed and
  pushed as **`cd846a2`**; live-verified against the deployed Pages URL (`screenshots/tmp/live-m8.mjs` → **ALL CHECKS
  PASSED (32 checks)**: the seven M8 files byte-identical, the 12 cards in plan order, the digest, the 9 placeholder
  integrations and `0 executable`, 15 interface fields, the node deep link, 0px overflow at 390px, no console errors).
- **Not touched**: no chain file, no node status, no evidence record, no `research-register.json` entry, no task,
  paper or experiment. Milestone 2 (evidence adjudication) stays paused. Decisions: `docs/DECISIONS.md` D-027.

## Milestone 7 — the Search Marketing Engine and the architecture map (2026-12-27)

- **The platform is the Search Marketing Engine.** `<title>` "Search Marketing Engine — SEO & AEO research
  platform", a rewritten description, the sidebar brand and its sub-line "Evidence-classified search
  intelligence", the document-title suffix in `app.js` (`setHead`) and the user-facing wording in the intake and
  experiment views. Storage keys (`smc.intake.v1`, `smc-intake/files`, `smc.*`), record ids, routes and URLs are
  unchanged, so a browser that already holds a queue keeps it.
- **`assets/js/architecture.js` (new) — the platform map, now the landing route** (`#/architecture`, sidebar **22
  destinations**, version chip "Milestone 7 · Platform map"). Nine layers in the order a signal travels through
  the system — `inputs`, `intake`, `knowledge-base`, `evidence`, `chain`, `modules`, `portfolio`, `experiments`,
  `feedback` — with **45 modules**. Each card states what the module is for, what it holds (records, sources,
  nodes), and its **maturity**: `32 Live | 7 Local only | 1 Paused | 5 Planned`. The header legend and the digest
  chips (26 registered sources · 15 connected, 25 evidence records · 19 primary checked, 158 research nodes · 35
  confirmed, progress ledger date) are read from the loaded data at render time.
- **Maturity is derived, and the honesty rules are code, not copy**: a planned or paused module carries no count
  chip, and a layer whose `data-operational` is `0` draws no `.arch-flow` — nothing on the map can suggest an
  unimplemented part of the platform is running. `feedback` is the one idle layer.
- **Connectors** (`drawLinks` / `scheduleLinks`): one rail per layer in the gutter (9 rails) plus travelling-light
  paths between the running modules (71 paths), measured after layout and rebuilt on expand/collapse;
  `prefers-reduced-motion` stops the travelling light (`animation: none`) and keeps the static path. The
  connector svg is measured to `46`px of gutter width — the anchors come from the same `--depth-*` tokens as the
  chain view.
- **Interaction**: modules start collapsed, a click opens one, **Expand all** / **Collapse all**, and a row that
  names a chain node deep-links to it (`#/master-optimisation/moc-technical-accessibility-robots-audit` opens the
  node in Master Optimisation plus the evidence panel and tears the map down — `destroyArchitectureView()` also
  runs on every other route change).
- **Fixed while verifying**: the map rendered empty and threw `TypeError: now.getTime is not a function` because
  `buildStages` / the overview builder passed `Date.now()` (a number) to `sourceHealth`, `healthDigest` and
  `reReviewSchedule`, which take a `Date`. Both call sites now pass `new Date()`; `assets/js/research-health.js`
  is unchanged, so the collector and both monitoring views still share one due-gate. A paused module also printed
  a chip; it now prints none.
- **Verification**: `npm run validate` PASS (6 chains, 158 nodes / 35 confirmed, 25 evidence records, 26 sources,
  719 collector records, 11 open tasks, 0 experiment records, 0 errors, 1 known warning);
  `screenshots/tmp/cdp-m7.mjs` → **ALL CHECKS PASSED (42 checks)** including the landing route, the nine layers in
  order, 45 modules, the legend and digest, 0 chips on planned/paused, 0 flows on idle layers, 9 rails, 71 flows,
  `46xh` connector, collapse/open/close, Expand all / Collapse all, the node deep link, reduced motion on and off,
  the Google SEO chain unchanged (37 nodes / 16 categories), `#/research-intake`, `#/seo-experiments`, 11 task
  cards, 390px phone (0px overflow, 40px module heads, 9 layers) and no console errors. **Live verification
  (commit `dfc9193`): `screenshots/tmp/live-m7.mjs` → ALL CHECKS PASSED (25 checks)** against the deployed Pages
  URL — the eleven M7 files byte-identical to the commit, the map landing live, 9 layers / 45 modules, the legend
  and digest, 71 flows / 9 rails, no chip on a planned or paused module, the deep link opening
  `moc-technical-accessibility-robots-audit` and tearing the map down, the chain, the intake and register empty
  states, 390px (0px overflow, 40px toggles) and no console errors.
- **Owner decisions left open** (deliberately not changed): the old acronym still appears in
  `data/research/sources.json` (the repository named "SMC Research Papers" and its description), the `index.html`
  nav label for that destination, prose in `assets/js/research-papers.js`, and copy in
  `scripts/collect-sources.mjs` / `scripts/validate-data.mjs`. Renaming the repository would touch the `spap`
  record prefix that the M5.3 paper rules depend on. The `.github/workflows/collect-sources.yml` file is still
  untracked (the `gh` token lacks the `workflow` scope).

## Milestone 6 — Research intake and experiment management (2026-12-27)

- **`+ Add Research` on every screen**: `#addResearchBtn` in the top bar (`index.html`), bound once at boot by
  `assets/js/research-intake.js`. One dialog with five tabs — Links, Paste text, Upload, Note, Experiment —
  accepting single or multiple URLs, X posts and threads, Substack articles, PDF/DOCX/TXT/Markdown uploads, images
  and screenshots, pasted text, personal notes and proposed SEO experiments. The source type is assigned from the
  input (host, extension, mime, form), never typed; each submission gets a permanent `sub-YYYYMMDD-xxxx` id, the
  submission date, its type and the status `Submitted`. On phones the dialog docks as a bottom sheet and the button
  reads "+ Add".
- **Two new destinations** (sidebar **21**, version chip "Milestone 6 · Research intake"): **`#/research-intake`**
  (the queue: status counters, `aria-pressed` status filters, one card per submission with its type, date, delivery
  and processing chips, the finding classification, the node reference field and the finding textarea, plus Deliver
  / Add pasted content instead / Mark blocked / Delete) and **`#/seo-experiments`** (the SEO Experiment Register from
  the owner-committed `data/research/seo-experiments.json`, read-only, with the intake's experiment proposals listed
  separately as proposals).
- **Rules live once** in `assets/js/intake-rules.js`: the eleven source types, the six statuses, the five outcome
  classifications, `canonicalUrl`, `fingerprint`, `sourceTypeFor`, `nextSubmissionId`, `dedupeKey`,
  `validateSubmission`, `validateExperiment`, bundle build/parse and the merge rule. The Knowledge Base imports the
  same file, so a submission the browser accepts is the submission the ingest validates.
- **Private by construction**: the record is in `localStorage smc.intake.v1`, the uploaded bytes in IndexedDB
  `smc-intake/files` with a sha256; both are offered to the loopback intake bridge in the Knowledge Base
  (`scripts/intake-server.mjs`, `127.0.0.1:8788`) and never to the public site. Without the bridge the queue exports
  the same bundle (with the file bytes) for a manual drop into `intake/incoming/` (`docs/DECISIONS.md` D-023).
- **Knowledge Base side** (`D:\SMC Knowledge Base`, local only): `scripts/intake-server.mjs` (`npm run
  intake-server`), `scripts/intake.mjs` (`npm run intake -- status | show <id> | ingest [--apply]`), the three
  additive intake tables in `scripts/lib/schema.sql`, `intake/` allowed by `scripts/lib/config.mjs` and gitignored,
  and nine intake checks in `scripts/validate-kb.mjs` — **62 checks passed** with the tables present.
- **Verification**: `npm run validate` PASS (158 nodes, 719 records, 11 tasks, 0 experiments committed, 0 errors,
  1 known warning); `screenshots/tmp/test-intake-rules.mjs` → **46 checks passed**; `screenshots/tmp/cdp-m6.mjs` →
  **ALL CHECKS PASSED (56 checks)** driving the real journey: a URL, an X post, a Substack article, pasted text, a
  note, a PDF (149 words extracted by PyMuPDF), a DOCX (69 words from `word/document.xml`), a screenshot (stored,
  not OCR'd) and an experiment proposal → the bridge → `npm run intake -- ingest --apply` → the status round trip
  back into the queue, plus `#/google-seo` (37 nodes / 16 categories), `#/research-tasks` (11 cards), 0px overflow
  at 390px on both new views, no console errors. The journey's nine test submissions were removed from the KB intake
  afterwards, so the owner's queue starts empty.
- **Not built, by design**: a URL is never fetched (a link is a pointer; pasted text or a screenshot is the stated
  alternative), screenshots are not OCR'd, and no Google Drive inbox exists yet (D-023 records the investigation:
  an OAuth client secret cannot live on a public static site and the other routes need a token server). No
  frontier-model analysis was run; Milestone 2 stays paused.
- **Live-verified (2026-12-27, commits `b3a46af` and `904fd71`)**: `screenshots/tmp/live-m6.mjs` drove the deployed
  Pages URL over the Chrome DevTools Protocol — **22 checks, ALL CHECKS PASSED**. The live `index.html` and all nine
  M6 files are byte-identical to the commit; the sidebar lists 21 destinations and the chip reads "Milestone 6 ·
  Research intake"; "+ Add Research" is in the live top bar; the dialog opens with its five tabs and reports the
  local bridge as **not running** (correct on Pages — a loopback request from an https page is blocked); a note
  submitted on the live site is stored in that browser only, the toast says so, and nothing reached the Knowledge
  Base (`intake/incoming` stayed empty); the live queue renders the card with its type, date and `Submitted` badge,
  the nav counter reads 1, and the classification and node reference fields are present; the live register renders
  with no committed experiment and states the never-writes rule; `#/google-seo` still renders 37 nodes in 16
  categories; 0px horizontal overflow at 390px on the queue and the dialog docks to the bottom on a phone; no
  console errors. Captures `screenshots/tmp/live-m6-{intake,experiments,intake-mobile}.png`, report
  `live-m6-run.txt`. The commit `904fd71` bounded every bridge call with a race after the live run showed a loopback
  request that never settles leaving the dialog on "Checking the local intake bridge…".

## Local Knowledge Base (KB1, 2026-12-27)

- Location: **`D:\SMC Knowledge Base`** — a separate local workspace with its own git repository and **no remote**;
  `kb/`, `out/` and `packets/` are gitignored, so no index, matrix, packet or vault extract is committed anywhere.
  This repository is its only guarded write target (`data/research/research-tasks.json`, on an explicit
  `tasks.mjs import --apply` with validation and rollback). Decision: `docs/DECISIONS.md` D-018.
- Source root: `D:\google-algo-wiki`, read-only. `kb/manifest.json` hashes all 11,039 vault files (69.5 MB) and
  `npm run validate -- --drift` re-checks them; the vault was unchanged at delivery.
- Index: `kb/smc-kb.sqlite` (62.5 MB, `smc.local-kb.schema.v1`, Node 22 `node:sqlite` + FTS5) — six archived hexdoc
  versions (8,317 module rows / 44,009 attribute rows), category counts, five version diffs, six tarballs with
  SHA-256, 21 wiki pages, 6 root documents, 17 raw captures (9 PDF read from MuPDF-extracted text in `kb/pdf-text/`,
  sha256-keyed), **1,245 chunks (279 from the PDFs)**, 12 authority tags parsed from the vault's `SCHEMA.md`, 3,241
  wikilink references, 247 field citations, plus the SMC side (6 chains / 158 nodes, 25 evidence records, 719
  records, 26 sources, 11 tasks). Index `builtAt` as of the last rebuild: `2026-12-27T15:31:09Z`.
- Commands: `npm run index` (~50 s rebuild), `matrix`, `gaps`, `packets -- --all`,
  `packets -- --category=gseo-quality [--astra]`, `tasks -- candidates|prompt|import`, `progress -- show|derive`,
  `imports -- status|paper|adjudication|evidence`, `pdfs`, `search -- <field|desc|page|record|node|…>`,
  `validate -- --drift`.
- Coverage matrix (rebuilt 2026-12-27 after the PDF text landed): 16 categories / 37 Google SEO nodes → **703
  `node_links`** (246 leak-module, 173 leak-attribute, 90 gap, 57 raw-source — 40 of them PDF text line ranges — 51
  smc-evidence, 44 wiki-page, 17 patent, 14 court, 11 contradiction). PDF text closed six `no-vault-coverage` gaps.
- Packets (regenerated on the PDF-aware index, 2026-12-27): 16 (`smc.evidence-packet.v1`), **23–51 KB JSON /
  2.5–3.7k words** Markdown each, 370 extracts in total of which 27 are PDF text and 51 are existing SMC evidence
  records; each carries a `coverage` block and `provenance.vaultPdfText`, and the Markdown prints a coverage line.
  Content Quality is the lead packet (`packets/google-seo/gseo-quality.packet.{json,md}`) with the handoff
  `out/google-seo-astra-gseo-quality.md` (918 words, written by `make-packet.mjs --astra`).
- Evidence gaps: 64 prioritised retrieval targets (30 patent searches, 32 DOJ court targets, 2 local-vault
  vocabularies); the patent source's cooldown (`src-google-patents-document-pages`, `error`) is recorded and no
  request was made.
- Task automation: 6 candidate tasks generated (priority ordered, packet-linked, copyable Astra prompts in
  `out/google-seo-astra-prompts.md`); the six were imported into this repository (`tasks.mjs import --apply`) and
  the queue is **11 tasks, all open**.
- Validation: `npm run validate -- --drift` inside the KB — **53 checks passed** (52 without `--drift`), including
  the eight packet provenance/coverage checks: built from the current index, node matches the chain, all 37 nodes
  covered exactly once, every extract traceable to an index row, every query listed in `queriesUsed`, extracts
  inside the coverage matrix, PDF text quoted, Markdown agrees with the JSON.

## Research programme (R1, 2026-12-27)

- **Infrastructure is finished; the research programme has begun.** No new milestone was started. The Knowledge
  Base (`D:\SMC Knowledge Base`, commit `0d6cd0a`, local only) regenerated all sixteen packets on the PDF-aware
  index, added the eight provenance/coverage checks and the `--astra` handoff, and refreshed the ledger. The only
  data change in this repository is `data/research/gseo-research-progress.json`.
- **Packets regenerated** on the rebuilt index (`builtAt` `2026-12-27T15:31:09Z`, 1,245 chunks of which 279 from
  the nine vault PDFs): 16 packets, 370 extracts — 195 leak identifiers, 26 leak descriptions, 30 vault pages, 37
  raw captures (**27 of them PDF text**, up from 0), 13 patents, 8 court records, 10 contradictions, 51 existing
  SMC evidence records (up from 0), 90 gaps. `make-packet.mjs` also fixed a coverage bug that had omitted every
  node's existing SMC evidence records (`links['smc-evidence']` → `links.smcEvidence`), and `coverage-matrix.mjs`
  no longer claims the PDFs are unreadable.
- **Provenance and coverage validated** in `validate-kb.mjs` (52 checks, 53 with `--drift`; was 45): each packet
  was built from the current index, each node matches the chain (name, status, claim, category, `lastReviewed`),
  the sixteen packets cover all 37 Google SEO nodes exactly once, every extract resolves to an attribute, module,
  document line, record or evidence row and names the query listed in `queriesUsed`, no packet prints more of a
  kind than `node_links` holds, packets quote PDF text, and each Markdown agrees with its JSON.
- **Progress register refreshed**: `progress.mjs derive --apply` rewrote
  `data/research/gseo-research-progress.json` (packet words 2,453–3,732 per category; still 16 categories at
  `packet-ready`, 6 task links, 0 papers); backup kept in the KB's `out/backups/`, SMC validator PASS.
- **Content Quality handoff for Astra**: `D:\SMC Knowledge Base\out\google-seo-astra-gseo-quality.md` (918
  words) beside the packet `packets/google-seo/gseo-quality.packet.{json,md}`: packet and index identity, the
  coverage table per node (2 nodes, 10 leak identifiers, 1 leak description, 4 vault pages, 4 raw captures — 3
  from PDF text — 3 SMC evidence records, 4 gaps, no patent or court record), the two open research tasks, the
  artefact paths that move the ledger (`research/google-seo/gseo-quality/{analysis.md,review.md,
  adjudication.json}`), Prompt 1 ready to paste and the standing prohibitions.
- **Live-verified (2026-12-27, commit `43071c1`)**: `screenshots/tmp/live-m55-views.mjs` drove `#/research-health`
  and `#/research-progress` against the Pages URL over the Chrome DevTools Protocol — **39 checks, ALL CHECKS
  PASSED**. The deployed ledger is the refreshed one (`gseo-quality` packet words 3196) and matches the commit;
  the health digest read "15 of 26 sources connected | 16 automated · 10 manual or not configured | 1 need
  attention | 3 due now"; the run panel read "Records now 719 across 9 records files | At the newest run
  run-20261227T123129Z: 713 records (snapshot)" with the 6-record difference explained; the progress header read
  "16 categories | 37 nodes · 30 confirmed | 16 at packet ready | 0 beyond packet ready | Ledger derived
  2026-12-27" over 16 `packet-ready` cards; 0px horizontal overflow at 390×844 on both views; no console errors.
  Captures `screenshots/tmp/live-r1-{health,progress,health-mobile,progress-mobile}.png`. A human visual pass is
  still outstanding.

## Research monitoring (M5.5, 2026-12-27)

- **Two new destinations**: `#/research-health` and `#/research-progress` — sidebar **19 destinations**, version
  chip "Milestone 5.5 · Research monitoring".
- `assets/js/research-health.js`: the monitoring rules once (`FREQUENCY_HOURS`, `isDue`, `sourceHealth`,
  `healthDigest`, `runSnapshotTotals`, `currentTotals`, `reReviewSchedule`, 180-day review window, 30-day notice).
  `scripts/collect-sources.mjs` imports `FREQUENCY_HOURS` / `isDue` from it — one due-gate for collector and
  dashboard.
- `assets/js/research-monitor.js` (`#/research-health`): source digest (26 sources: 15 connected, 1 error, 4
  blocked, 1 not-configured, 5 manual), "sources that need attention" (the throttled Google Patents document
  source, with its `HTTP 429` samples), the due-gate backlog (due now / waiting / manual), the run log against the
  current totals (719 records now across 9 files vs 713 at `run-20261227T123129Z`, with the 6-record difference
  explained), the re-review schedule (158 dated nodes across 6 chains, 0 past due, earliest due 2027-06-19) and the
  tasks carrying a review date.
- `assets/js/research-progress.js` (`#/research-progress`) renders `data/research/gseo-research-progress.json`
  (`smc.research-progress.v1`): 16 categories × 5 stages, stage filter, per-category artefact checklist
  (packet / analysis / review / adjudication / integrated), task and paper links, live node counts. All 16
  categories are at **Packet ready** (16 packets prepared; 6 task links from the activated research queue).
- The ledger is **derived**, never typed: `scripts/progress.mjs derive --apply` in `D:\SMC Knowledge Base` reads
  the packets and `research/google-seo/<category>/` artefacts, writes with a backup, and rolls back if
  `scripts/validate-data.mjs` fails. The validator allows only fixed keys, caps strings at 400 characters and
  refuses filesystem paths; `validate-kb.mjs` re-derives the ledger and fails on a hand-edited stage.
- `data/research/collection-status.json` now declares its scope (`totals.scope: "newest-run"`,
  `totals.runId`, `totals.note`, `totals.records` → `totals.recordsAtRun`), and the validator warns only when a
  snapshot is **above** the current total. The previous `totals.records` warning after every hand commit is gone
  (`docs/DECISIONS.md` D-019).
- **Research tasks activated**: the six candidate tasks from the KB were imported with `tasks.mjs import --apply`
  — **11 tasks, all `open`** (719 records total, still 1 known warning: empty repository register).
- **KB additions** (local workspace, no remote): `scripts/progress.mjs`, `scripts/imports.mjs` (paper →
  validated merge into `smc-research-papers.json`; adjudication + evidence proposals validated and staged only),
  `scripts/extract-pdf-text.mjs` + `scripts/lib/pdf_text.py` and `npm run pdfs`. The nine vault PDFs are text-layer
  files after all: MuPDF (PyMuPDF) read all of them (1.3k–13.8k words each), the text lives in the gitignored
  `kb/pdf-text/` keyed by each PDF's sha256, and the index grew 966 → 1,245 chunks. `npm run validate -- --drift`
  inside the KB: **45 checks passed**.

## What exists

- Development harness: `AGENTS.md`, `.clinerules/`, `docs/*`, `.vscode/settings.json` (emerald frame).
- Data: five engine chains in `data/chains/` plus `data/master-optimisation.json`, `data/evidence.json` and
  `data/research/research-register.json`.
  - 6 chains, 80 categories, 158 nodes — 35 confirmed, 123 suspected.
  - 25 evidence records, 19 primary-checked.
  - Repository register: header only, `records: []` by design.
  - Research repositories (v0.5 + M5.2 + M5.3): `data/research/sources.json` registers **10 repositories and 26
    sources** — 15 connected, 4 blocked, 1 error, 1 not-configured, 5 manual — and **nine records files hold 719 collected
    records** (`algorithm-updates` 13, `google-documentation` 74, `algorithm-leaks` 1, `google-patents` 94,
    `google-court-cases` 407 — court-filing 113 / trial-exhibit 294, `industry-news` 95, `research-papers` 24,
    `research-tasks` 11, `smc-research-papers` 0), all `reviewStatus: "unreviewed"` with `nodeIds: []`.
    `industry-research` is browser-local (Research Inbox) and has no records file. Connection status is measured by
    `scripts/collect-sources.mjs`, never assumed; it may be `error` or `disconnected` when a real fetch says so.
  - SMC Research Papers (Milestone 5.3, 2026-12-27): `smc-research-papers` (`dest: research-smc-papers`,
    `recordPrefix: spap`, kind `paper`, `submission: owner`) is the tenth repository; it ships
    `templatesFile: data/research/smc-paper-templates.json` (`smc.paper-templates.v1` — four principles and the
    templates `tpl-evidence-review`, `tpl-node-status-audit`, `tpl-chain-brief`, each a list of `snake_case` questions
    with `minWords` on the required ones) and `data/research/smc-research-papers.json`, which holds **0 records** by
    design. Source `src-owner-smc-papers` is `manual`. A paper is a versioned report (`details.revisions[]` 1…n),
    never an evidence record; it can never be `promoted`.
  - Research task engine (Milestone 5.4, 2026-12-27): `research-tasks` (`dest: research-tasks`, `recordPrefix: task`,
    kind `task`, 5 owner-authored records, all `details.state: "open"`) is now a queue rather than a records list.
    `assets/js/task-rules.js` holds the pure rules (the four states, `taskSlug`, `nextTaskId`, `dueState`,
    `taskTrail`, `validateTaskRecord`) and `assets/js/research-tasks.js` renders the queue, the workbench and the
    import check at `#/research-tasks`; `app.js` routes any repository whose registry entry declares the `task` kind
    there. A task carries `details.state` (`open` | `in-progress` | `answered` | `blocked`), optional `paperId`,
    `dueReview`, `blockedBy` and `nextStep`, and the view resolves task → paper → claim → evidence from loaded data.
    A task is never evidence: the validator refuses `promoted` and `auto-collected` tasks, and the view never writes
    the repository (`docs/DECISIONS.md` D-017).
  - Local Google leaks vault (audit only, 2026-12-27): `D:\google-algo-wiki` was audited read-only at the owner's
    request — 11,039 files, 71.7 MB, Obsidian vault, not a git repository; hexdoc `factors-index.json` 2,593 modules /
    14,031 attributes / 129 categories (2,033 summaries, 9,520 attribute descriptions — `PROJECT.md`'s "descriptions
    are empty" note is out of date), six archived versions, 21 wiki pages (79,075 words), 17 raw captures;
    `raw/testimonies/`, `raw/assets/`, `wiki/concepts/` and `wiki/entities/` are empty and 3,048 of 3,200 wikilinks
    are unresolved. Findings and the recommended architecture (a gitignored local index plus per-category evidence
    packets, the vault consumed in place and never vendored into this public repository) are in
    `docs/AUDIT-GOOGLE-ALGO-WIKI.md`, awaiting Astra's decision. Nothing was copied out of the vault.
  - Industry News and patent discovery (Milestone 5.2, 2026-12-26): `industry-news` (`dest: research-news`,
    `recordPrefix: ind`, kind `industry-post`) collects seven publisher RSS feeds — Search Engine Journal 20, Search
    Engine Roundtable 15, Semrush 20, Ahrefs 10, WordStream 10, Bing Webmaster blog 10, Moz 10 — each source with its own
    `idPrefix`; a record is the publisher's headline, summary, author, categories and printed URL, never the article
    text. `src-google-patents-document-pages` grew from 9 patents to 45 by following the "Cited By" rows printed on the
    watched pages (assignee-filtered, one generation per run), and to **94** on 2026-12-27 after `discovery.maxWatch`
    was raised 45 → 150 (94 watch entries used); every discovered record carries `details.discoveredFrom`. Two more DOJ
    sources were added (`src-doj-google-case-2023` 16, `src-doj-google-remedies-exhibits-2020` 70). The 2026-12-27 run
    that followed added 0: 52 of the 94 watched pages answered at the fixed 900 ms delay and `errors` keeps four
    `HTTP 429` samples. A third batch at a 2500 ms delay (`run-20261227T123129Z`) answered none of the 94 pages, so
    `src-google-patents-document-pages` now reports `connectionStatus: "error"` (its 94 records stay in the
    repository) and needs a pause of hours before the next attempt (recorded in that source's `limitations`).
  - Leak records: `algorithm-leaks` holds one owner-authored record, `gleak-ipullrank-content-warehouse-docs` (the
    iPullRank report on the 2024 Content Warehouse leak), with the registry source `src-ipullrank-algo-leak`
    (`manual`). `src-sparktoro-document-leak` is untouched (article 404, manual, 0 records).
  - Collection automation (Milestone 5.1): `.github/workflows/collect-sources.yml` (written, **not yet on GitHub** —
    the `gh` token lacks the `workflow` scope, see Verification) collects daily at 05:17 UTC and on
    `workflow_dispatch` (`only`, `force`, `dry_run`), commits the changed research files and requests a Pages rebuild.
    `data/research/collection-status.json` (`smc.collection-status.v1`) logs the runs — newest first, capped at 30 —
    and each source in the registry carries `lastRunOutcome`, `lastRunRecords` and `consecutiveFailures`. The
    collector fetches a source only when its `collectionFrequency` is due (`--force` / `--only=` bypass) and never
    changes a node status, an evidence record or a record's `reviewStatus`.
- Dashboard: `index.html`, `assets/css/app.css`, nineteen ES modules in `assets/js/` (`app.js`, `chain-view.js`,
  `evidence-panel.js`, `research-store.js`, `research-view.js`, `research-repository.js`, `research-papers.js`,
  `paper-templates.js`, `research-tasks.js`, `task-rules.js`, `research-triage.js`, `research-health.js`,
  `research-monitor.js`, `research-progress.js`, `intake-rules.js`, `intake-store.js`, `research-intake.js`,
  `seo-experiments.js`, `data.js`).
  - v0.2 north-star redesign (2026-12-23): extruded graphite stage bars, branching module rows, stage bands drawn
    from the optional `stages` metadata in each chain file, flowing SVG connectors, emerald/amber status badges and a
    restyled contextual evidence panel. Re-clicking the selected node (or Escape) clears the selection and the panel.
  - v0.3 refinement (2026-12-23): each status now carries a full 3D material (lit top face, front-face gradient,
    extruded side face, rim light, glow) taken from pixel samples of the reference; primary platforms are 66px
    extruded slabs with a skewed top face and 12px side/bottom faces, evidence nodes a smaller version of the same
    slab (8px, 5px at level 3); connectors gained a halo layer, 2.1–4px strokes, filled head dots and larger stage
    arrowheads. Depth tokens `--depth-1/2/3` (12/8/5px) drive both the CSS faces and the SVG connector anchors.
  - v0.3.2 refinement (2026-12-23): the v0.3 solid-extrusion treatment was withdrawn after owner review; node surfaces
    are back to the v0.2 illuminated-panel aesthetic (`6px 13px 13px 6px` / `4px 9px 9px 4px` radii, body gradient
    `--surface-hi 0% → --surface-lo 58% → --surface-deep 100%`, emerald `#0A5033 → #04281A`, amber
    `#6E4206 → #341E03`), with illuminated `rgba(var(--face-glow), …)` borders, a 3px `--face-edge` accent, restrained
    neon glow, soft drop shadows and the `::after` under-glow. No top faces, clipped parallelograms, bevels or side
    faces; `--depth-1/2/3` are 6/4/3px connector-anchor lift. All v0.3 connectivity work (connector halos, travelling
    light, head dots, arrowheads) is kept. See `docs/DECISIONS.md` D-010 and the `AGENTS.md` design mandate.
  - Design reference: `docs/design-reference/dashboard-north-star.webp` (layout and composition reference; node
    surfaces follow the v0.2 aesthetic, D-010).
  - v0.4 mobile optimisation (2026-12-23): responsive layer only — the desktop design is unchanged. Below 1080px the
    sticky top bar is the navigation bar (hamburger + "Menu", current section name, "Evidence"); Menu opens the
    sidebar as a slide-out drawer with its own close button and 44px links, and the drawer closes after navigation.
    Evidence is a bottom sheet with a fixed header (grab handle, "Evidence panel", prominent Close) over an
    independently scrolling `#evidenceBody`; tapping a research node or a node deep link opens it. Three-row phone
    toolbar, 13px node labels, 44px node/toggle targets, 16px form fields, `viewport-fit=cover`. Fixed: sheet stacked
    below the scrim, `has-selection` leaking into the next chain, reduced-motion transition delay
    (`docs/DECISIONS.md` D-011).
  - v0.5 research repositories (2026-12-26): the seven commit-backed repositories are first-class destinations under
    Research (8 such destinations and 16 sidebar destinations since M5.2, which added Industry News).
    `assets/js/research-repository.js` renders a repository header (records,
    unreviewed, connected sources, kinds), a collected-records panel (description, kind limitations, kind filters,
    search over id/title/summary/URL, newest first, 60 per page with "Show more"; the kind filter bar only appears
    when a repository has more than one kind) and a registered-sources panel (status badge plus publisher, method,
    frequency, robots, found-count and last-check chips, note, limitations, recorded errors). Destinations and nav
    counters come from the registry via `repositoryForDest()`; records are read-only pointers (`docs/DECISIONS.md`
    D-012).
  - M5.2 front-end (2026-12-26): the `industry-post` kind label, `disconnected` / `error` source badges and a
    "Cited by &lt;publication number&gt;" chip for a discovered patent; `index.html` gained the `#/research-news` nav
    link and the version chip now reads "Milestone 5 · Research automation".
  - M5.3 SMC Research Papers workbench (2026-12-27): `#/research-smc-papers` (17 sidebar destinations); `app.js`
    routes any repository that ships `templatesFile` to `renderPapersView()`. `assets/js/research-papers.js` renders the
    claim card, the answer form (one textarea per template section with a live `n / min words` chip), the research
    packet (`smc.research-packet.v1`), committed papers, templates, evidence triage and "Commit a paper". The draft is
    kept in `localStorage` (`smc.papers.draft.v1`); the pending list is memory-only and the view **never writes the
    repository** — it emits record JSON for the owner to commit. `assets/js/paper-templates.js` holds the pure rules
    (also mirrored in `scripts/validate-data.mjs`) and `assets/js/research-triage.js` the IDF-weighted suggestions
    (`docs/DECISIONS.md` D-015).
- Research Inbox and Research Ingested backed by `localStorage` with JSON export/import.
- v0.5.1 collection automation (2026-12-26): `scripts/collect-sources.mjs` gained due-gating and per-source health,
  run aggregation, a `GITHUB_STEP_SUMMARY` table and the run log; `.github/workflows/collect-sources.yml` runs it on a
  schedule; `assets/js/research-repository.js` shows a "Collection runs" panel, a "Last collected" header chip and
  per-source outcome chips (`docs/DECISIONS.md` D-013).
- `package.json` (`npm run validate`, `npm run collect`, `npm run serve`), `scripts/validate-data.mjs`,
  `scripts/collect-sources.mjs`, `.github/workflows/collect-sources.yml`, `README.md`.

## Verification (2026-12-21)

- `npm run validate`: PASS — 158 nodes across 6 chains, 0 errors, 1 expected warning (empty repository register).
- jsdom smoke tests (temporary harness outside the repository): chain rendering, connectors, selection, evidence
  panel, confirmed filter, search and empty state, zoom, expand/collapse, route guards, Master Optimisation
  cross-chain links and the full Research Inbox / Research Ingested flow all pass with 0 console errors.
- Live deployment (headless Microsoft Edge against the Pages URL, 2026-12-21): HTTP 200 for `/`, `index.html`,
  CSS, JS and every data JSON with correct MIME types and bytes identical to the commit; `#/google-seo` renders
  37 nodes (13 confirmed, 24 suspected) in 16 categories; `#/master-optimisation` renders 17 actions;
  `#/research-inbox` renders the capture form; deep link `#/master-optimisation/moc-technical-accessibility-robots-audit`
  renders 4 cross-engine link buttons; deep link `#/google-seo/gseo-crawl-robots-txt` renders the evidence panel
  with source, primary-checked date, limitations, open questions and recommended actions.
- Milestone 2 step 1 live verification (2026-12-21, commit `71f6326`): Pages build `built` for that commit; served
  `data/chains/google-seo.json` and `data/evidence.json` SHA-256 identical to the commit; headless Microsoft Edge
  on the deployed `#/google-seo` renders 37 nodes (18 confirmed, 19 suspected) and the deep link
  `#/google-seo/gseo-discovery-sitemaps-lastmod` shows both new primary-checked sources in the evidence panel.
- Not verified: human visual review of layout at desktop and mobile widths (headless DOM checks do not test
  rendering or the 1080px breakpoint).
- Milestone 2 step 2 data validation (2026-12-22): `npm run validate` PASS — 158 nodes across 6 chains, 35
  confirmed, 25 evidence records (19 primary-checked), 0 errors, 1 expected warning (empty repository register). All
  25 evidence records are referenced by at least one chain and every evidence reference resolves; confirmed nodes in
  `data/chains/google-seo.json` each cite at least one `primaryChecked` record.
- Milestone 2 step 2 live verification (2026-12-22, commits `0e3b3ea` and `7c45b41`): served
  `data/evidence.json` and `data/chains/google-seo.json` are SHA-256 identical to the committed files; live
  evidence `updated: 2026-12-22` with 25 records including `ev-google-manual-actions-doc`; live
  `google-seo.json` `updated: 2026-12-22` with 37 nodes (30 confirmed, 7 suspected); `index.html` HTTP 200.

- Milestone 3 visual redesign v0.2 validation (2026-12-23): `npm run validate` PASS — 158 nodes across 6 chains,
  35 confirmed, 25 evidence records (19 primary-checked), 0 errors, 1 expected warning (empty repository register);
  the validator now also checks the optional `stages` metadata. Interactive smoke run across all six chains
  (headless Microsoft Edge, iframe-hosted app): 0 failures — node counts and confirmed counts match the JSON, every
  node is a `<button>`, no clipped labels, search narrows and clears, suspected filter matches the suspected count,
  zoom 110%/100%, collapse/expand keeps children in the DOM, selection sets `aria-pressed` + `has-selection`, the
  evidence panel title equals the node name with 8–9 sections, re-click deselects and re-selects. Width probes at
  414×896, 620×900 and 1080×900 (google-seo, bing-seo, master-optimisation) report `widest-overflow=none` and
  `faded-count=0` with the document never wider than the viewport. Top-level deep-link DOM dumps confirm connector
  highlighting (`google-aeo` 35 connectors / 4 active, `claude-aeo` 35 / 4, `master-optimisation` 28 / 4).
  Screenshots reviewed at 1366×768, 1920×1080 (default and selected), 2560×1440 and 414×896.
- Not verified: human visual review in a real browser at desktop and mobile widths; connector redraw timing inside a
  throttled iframe (headless only).
- Milestone 3 live verification (2026-12-23): pushed `a334944` (redesign) and `3419100` (sidebar version chip
  "Milestone 3 · Diagram v0.2"). `https://kevincreedycars-debug.github.io/search-marketing-chain/` returns HTTP 200;
  live `assets/js/chain-view.js` matches the committed file line-for-line (753 lines) and contains `clearSelection`;
  live `data/chains/google-seo.json` matches the committed file byte-for-byte with `stages` present; a headless live
  DOM dump of `#/google-seo/gseo-discovery-sitemaps` shows 5 stage groups, 16 categories, 37 nodes, 52 connectors
  (2 active), `has-selection` with `aria-pressed="true"`, and an evidence panel titled "XML sitemaps" with 8 sections
  and the primary-checked source card.
- Milestone 3.1 visual refinement v0.3 validation (2026-12-23): `npm run validate` PASS — 6 chains, 80 categories,
  158 nodes (35 confirmed, 123 suspected), 25 evidence records (19 primary-checked), 0 errors, 1 expected warning
  (empty repository register); `git diff --stat` touches only `assets/css/app.css` and `assets/js/chain-view.js`.
  Materials were calibrated against pixel scanlines of `docs/design-reference/dashboard-north-star.webp`
  (emerald front face `#0E3823` → `#062715`, lit top face `#47685F` → `#AAD3C1`; amber front face `#4D3B1C` →
  `#2B2014`, lit top face `#6D5C3B` → `#867252`). Interactive smoke harness across all six chains (headless
  Microsoft Edge): `TOTAL FAILURES: 0`, google-seo 52 connectors / 52 flow / 52 halos with 2 `is-active` on a
  deep-linked selection. Width probes at 414×896, 620×900, 1080×900, 1366×900 and 1920×1080 all report
  `widest-overflow=none`, `faded-count=0`, document never wider than the viewport. Top-level deep-link DOM dumps:
  `google-aeo` 35 connectors / 35 halos / 70 dots / 35 head dots / 11 arrows / 1 active, `claude-aeo` 35/35/70/35/11/1,
  `master-optimisation` 28/28/56/28/11/1. Screenshots captured and reviewed — before (live) `before-v03-1920x1080.png`,
  `before-v03-2560x1440.png`; after `after-v03-1920x1080.png`, `after-v03-2560x1440.png`,
  `after-v03-1920-active.png`, `after-v03-1920-master.png`, `after-v03-1920-bing.png`, `after-v03-mobile-414x896.png`.
- Not verified: human visual approval of the v0.3 dashboard in a real browser at desktop and mobile widths (all
  evidence is headless Edge plus screenshot review); connector redraw timing inside a throttled iframe (headless only).
- Milestone 3.1 live verification (2026-12-23, commit `d15da39`): pushed to `main`;
  `https://kevincreedycars-debug.github.io/search-marketing-chain/` returns HTTP 200 and serves `assets/css/app.css`
  and `assets/js/chain-view.js` byte-identical to the committed blobs (38,758 and 31,808 bytes, carrying
  `--surface-top-2`, `--rim-rgb`, `conn-halo` and `is-head`). A live headless DOM dump of
  `#/google-seo/gseo-discovery-sitemaps` shows 5 stage groups, 16 categories, 37 nodes, 52 connectors, 52 connector
  halos, 52 head dots, 2 active paths and `has-selection`. Live screenshots at 1920×1080 and 2560×1440 are
  bit-identical to the local v0.3 captures (`screenshots/tmp/live-v03-1920x1080.png`,
  `screenshots/tmp/live-v03-2560x1440.png`).
- Milestone 3.1a — suspected amber restored (v0.3.1, 2026-12-23): visual review of v0.3 found the suspected material
  had drifted brown/bronze (front face `#4F3712` → `#2C1E0A`, top face `#CDAC7F`, rim `211,177,131`). The
  `[data-status="suspected"]` material in `assets/css/app.css` now carries the v0.2 amber values retrieved from commit
  `0bab68c` (`--surface-hi #6E4206`, `--surface-lo #563204`, `--surface-deep #341E03`, `--face-edge #FFB347`,
  `--face-glow 255,153,0`, `--on-surface #FFF4E2`), with the v0.3-only tokens mapped from them (`--surface-mid #603905`,
  `--surface-side #563204`, `--surface-top #FFB347`, `--surface-top-2 #F59E0B`, `--rim-rgb 255, 153, 0`) and the
  suspected connector tone reset to `#FFB347` / `rgba(255,179,71,…)` at the v0.3 widths and opacities. Rendered
  result: suspected platforms `#724913 → #5C3604 → #3A2202` under a `#FDB54B` top face. Only the suspected material
  and suspected connector colours changed — `git diff --stat` = `assets/css/app.css` alone; emerald confirmed, neutral,
  `chain-view.js`, every data file, the sidebar/topbar/evidence panel and controls are untouched. **Not verified:**
  human visual approval in a real browser.
- Milestone 3.1a live verification (2026-12-23, commit `17087dd`): pushed to `main`;
  `https://kevincreedycars-debug.github.io/search-marketing-chain/assets/css/app.css` returns HTTP 200 and is
  byte-identical to the committed blob (39,538 bytes, sha256 `e9319a2c…`), carrying `#FFB347`, `#603905` and the
  restored `--rim-rgb: 255, 153, 0` (the old `211, 177, 131` rim is gone). A live screenshot of `#/bing-seo` at
  1920×1080 is bit-identical to the local post-change capture (`screenshots/tmp/live-v031-bing-1920x1080.png`), and a
  live DOM dump shows 47 connectors, 47 halos, 47 travelling lights, 47 head dots and 15 arrowheads.
- Milestone 3.2 visual refinement v0.3.2 validation (2026-12-23): `npm run validate` PASS — 6 chains, 80 categories,
  158 nodes (35 confirmed, 123 suspected), 25 evidence records (19 primary-checked), 0 errors, 1 expected warning
  (empty repository register); `git diff --stat` = `assets/css/app.css` plus the mandate/memory docs only (no data, no
  JS, no markup). The v0.3 extrusion is gone: `.primary::before` / `.node::before` top faces, the box-shadow side-face
  stacks and the bevel insets are deleted, and the top/side-only tokens (`--surface-top`, `--surface-top-2`,
  `--surface-mid`, `--surface-side`, `--rim-rgb`) are removed. Rendered scanlines (x = 0.32 of the frame) against the
  v0.2 capture: google-seo primary `#22664A → #033120` under a `#598E77` rim (v0.2 `#1D5C42 → #04291C`, rim
  `#50816D`); bing-seo primary `#80571E → #3D2301` under an `#A18156` rim (v0.2 `#774F1A → #382003`). Interactive smoke
  harness across all six chains (headless Microsoft Edge): `TOTAL FAILURES: 0`. Width probes at 414×896, 620×900,
  1080×900, 1366×900 and 1920×1080 all report `widest-overflow=none`, `faded-count=0`, document never wider than the
  viewport. Top-level `#/bing-seo` dump: 47 connectors, 47 halos, 47 travelling lights, 47 head dots, 15 arrowheads —
  identical to v0.3.1. Screenshots reviewed: `v032-before-*.png` against `v032-after-{google,bing,master,google-sel}.png`
  at 1920×1080, 2× crops `crop-v032-{google,bing}-{primary,node}.png` beside the v0.2 crops, and
  `v032-after-mobile-bing.png` at 414×896.
- Not verified: human visual approval of the v0.3.2 panels in a real browser at desktop and mobile widths.
- Milestone 3.2 live verification (2026-12-23, commit `a2c688d`): pushed to `main` (the push needed
  `gh auth switch --user kevincreedycars-debug` — the active gh account had reverted to `clickslicegit` and the push was
  refused with 403). `https://kevincreedycars-debug.github.io/search-marketing-chain/assets/css/app.css` is
  byte-identical to the committed blob (`git hash-object` = `03469de8f6ef6a71efb07592be81594d040a1910`, 36,492 bytes,
  sha256 `623d9bb6…`), carrying `#0A5033`, `#39E991`, `#E6FFF3`, `6px 13px 13px 6px`, `4px 9px 9px 4px` and
  `--depth-1: 6px`, with `--rim-rgb`, `--surface-top`, `--surface-side`, `clip-path: polygon` and `.primary::before`
  all absent. Live screenshots of `#/bing-seo` and `#/google-seo` at 1920×1080 are bit-identical to the local v0.3.2
  captures (`screenshots/tmp/live-v032-bing-1920x1080.png` sha256 `1ffaa161891b57e8…`,
  `screenshots/tmp/live-v032-google-1920x1080.png` sha256 `66278b9f…`), and a live `#/bing-seo` DOM dump shows
  47 connectors, 47 halos, 47 travelling lights, 47 head dots, 15 arrowheads and 32 level-2 nodes; `index.html` HTTP 200.
- Milestone 3.3 mobile optimisation v0.4 validation (2026-12-23): `npm run validate` PASS — 6 chains, 80 categories,
  158 nodes (35 confirmed, 123 suspected), 25 evidence records (19 primary-checked), 0 errors, 1 expected warning;
  `git diff --stat` = `index.html`, `assets/css/app.css`, `assets/js/app.js`, `assets/js/chain-view.js` plus the
  mandate/memory docs — no data, no `evidence-panel.js`, no research modules. **Desktop regression:** captures of
  `#/google-seo` at 1920×1080 and 1366×900, `#/bing-seo` at 1920×1080 and the node deep link
  `#/google-seo/gseo-discovery-sitemaps` at 1920×1080 are pixel-identical (0 differing pixels) to the same captures of
  commit `a2c688d`, served side by side from a `git archive` copy. **Mobile suite** (`screenshots/tmp/mobile-suite.html`,
  headless Edge, iframe harness at exact viewports): 320×568, 375×812, 390×844, 414×896 (mobile), 768×1024, 1024×768
  (tablet), 1366×900, 1920×1080 (desktop) → `TOTAL FAILURES: 0`; checks cover overflow, sticky bar, labelled buttons,
  drawer open/close, all eight destinations (hash, `aria-current`, drawer auto-close, crumb), node tap → sheet, close
  button, scrim, Escape, deep link, cross-engine link inside the sheet, search, evidence filter, zoom, collapse/expand,
  toolbar row count and the breakpoint change. **Real-time touch suite** (DevTools protocol, true mobile viewport,
  dpr 2, raw `Input.dispatchTouchEvent` taps and drags — `screenshots/tmp/cdp-mobile.mjs`): 320, 375, 390, 414 and 768
  → `TOTAL FAILURES: 0`, no console errors; the sheet body dragged 205px while page scroll stayed put; the touch
  sequence uncovered and verified the three fixes (sheet above the scrim: `elementFromPoint` inside `#evidenceBody`
  returns the sheet, not the scrim; no stale `has-selection` after navigation; node labels render `#E8EEF3` at full
  colour on every phone capture). Six-chain smoke harness: `TOTAL FAILURES: 0`.
- Milestone 3.3 live verification (2026-12-23, commit `5695fed`): pushed to `main`;
  `https://kevincreedycars-debug.github.io/search-marketing-chain/` returns HTTP 200 and serves `assets/css/app.css`
  (`2c73eced…`, 42,326 bytes), `assets/js/app.js` (`3698dfc5…`, 9,526 bytes), `assets/js/chain-view.js` (`905267ce…`,
  32,229 bytes) and `index.html` (`91455bb0…`, 7,824 bytes) byte-identical to the committed blobs. The real-time
  DevTools-protocol touch suite run against the live URL at 320×568, 390×844 and 414×896 reports `TOTAL FAILURES: 0`
  (Menu → drawer, drawer navigation, node tap → sheet, independent sheet scroll, Close, scrim, research destination,
  no stale selection, no console errors); live captures `screenshots/tmp/live-m04-{320,390,414}-*.png`.
- Not verified: human visual review of the mobile layout on a real handset; iOS Safari safe-area behaviour (the
  `env(safe-area-inset-*)` paddings evaluate to 0 under headless Edge).
- Milestone 4 research repositories v0.5 validation (2026-12-26): `npm run validate` PASS — 6 chains, 80 categories,
  158 nodes (35 confirmed, 123 suspected), 25 evidence records (19 primary-checked), 14 registered sources across
  8 repositories (7 connected, 4 blocked, 1 not-configured, 2 manual), 446 collector records (446 unreviewed),
  0 errors, 1 expected warning (no repository-backed research ingested). `git diff --stat` = `index.html`,
  `assets/css/app.css`, `assets/js/app.js`, `assets/js/data.js`, `scripts/validate-data.mjs` plus the new
  `assets/js/research-repository.js`, `scripts/collect-sources.mjs` and `data/research/*` — no chain file,
  `data/evidence.json` or `research-register.json` touched. **Desktop harness** (DevTools protocol, 1366×900,
  `screenshots/tmp/cdp-repo.mjs`): `TOTAL FAILURES: 0` — all seven destinations render with matching crumb,
  `aria-current`, nav count, registered-source badges and zero horizontal overflow, no console errors; court cases
  60 → 120 on "Show more", Trial exhibit filter → 224 records with `aria-pressed` moved, search "Status Report" → 18,
  clearing → 60; `#/google-seo` still renders 37 nodes / 16 categories with no repository panel and the evidence panel
  reset (the harness pins those exact counts and the idle evidence text). **Mobile harness** (DevTools protocol,
  390×844, dpr 2, `screenshots/tmp/cdp-repo-mobile.mjs`):
  `TOTAL FAILURES: 0` — no horizontal overflow on court cases, algorithm leaks and Google documentation, kind filters
  44px, pager 44px, search field 43px, record titles 13.5px, drawer lists the 15 destinations with all 7
  repository counts and closes again.
- Milestone 4 live verification (2026-12-26, commit `5f0fa09`): pushed to `main`;
  `https://kevincreedycars-debug.github.io/search-marketing-chain/` serves `index.html` (`52e762af`, 9,965 bytes),
  `assets/css/app.css` (`4b3566b4`, 44,342 bytes), `assets/js/app.js` (`1db9683f`, 10,899 bytes),
  `assets/js/data.js` (`155012e1`, 4,659 bytes), `assets/js/research-repository.js` (`fce74999`, 14,582 bytes),
  `data/research/sources.json` (`914d5d66`, 28,273 bytes) and all seven records files
  (`algorithm-updates` `b675e58b`, `google-documentation` `81b6b7d2`, `algorithm-leaks` `aab563f0`, `google-patents`
  `271d64c3`, `google-court-cases` `ad7602f1`, `research-papers` `d53fa85a`, `research-tasks` `5e34509a`) with SHA-256
  hashes identical to the committed blobs. The desktop DevTools-protocol harness re-run against the live URL
  (`SMC_BASE=https://kevincreedycars-debug.github.io/search-marketing-chain/`) reports `TOTAL FAILURES: 0`: all seven
  repository destinations render with the same crumbs, nav counts (13/74/0/9/321/24/5), source badges and zero
  overflow, the court-case pager/filter/search checks pass, and `#/google-seo` is still 37 nodes / 16 categories with
  the evidence panel reset; live captures `screenshots/tmp/live-m04b-*.png`. The mobile harness ran against the local
  preview only (390×844).
- Not verified: human visual review of the repository views at desktop and phone widths; the repository views at
  320/375/414 (the mobile harness ran at 390×844 only).
- Milestone 5.1 collection automation validation (2026-12-26): `npm run validate` PASS — 158 nodes across 6 chains,
  14 registered sources (7 connected, 4 blocked, 1 not-configured, 2 manual), 446 collector records, 1 collection run
  logged, 0 errors, 1 expected warning. Local run `node scripts/collect-sources.mjs --force`: 8 sources attempted
  (7 already automated + the check-only Google Patents query), 7 connected, 1 check-only, 0 failed, 0 added, 0 revised,
  `run-20261226T190750Z`. Merge/refresh scratch test (`screenshots/tmp/m51-merge-test.mjs`) passed: add, no-op refresh,
  revision detection, `reviewStatus`/`nodeIds`/`firstSeen` preserved, history capped, `details` merged, `isDue` gate.
  Desktop harness (`screenshots/tmp/cdp-m51.mjs`, 1366×900): `TOTAL FAILURES: 0` — all seven repositories show the
  "Collection runs" panel (a run row for the five that have automated sources, the no-automated-source note for
  Algorithm Leaks and Research Tasks), the "Last collected" chip and the per-source outcome chips, zero overflow, no
  console errors, `#/google-seo` still 37 nodes / 16 categories. Mobile harness (`screenshots/tmp/cdp-m51-mobile.mjs`,
  390×844, dpr 2): `TOTAL FAILURES: 0`, no wide rows.
- Milestone 5.1 live verification (2026-12-26, commit `18f7153`): pushed to `main`;
  `https://kevincreedycars-debug.github.io/search-marketing-chain/` serves
  `data/research/collection-status.json` (the committed local run `run-20261226T190750Z`, trigger `local`) and the
  desktop DevTools-protocol harness re-run against the live URL reports `TOTAL FAILURES: 0` — all seven repository
  destinations render the "Collection runs" panel (5 run rows, 2 manual-only notes), the header chip
  "Last collected 2026-12-26 19:08 UTC", the run chips and the per-source outcome chips, zero overflow, no console
  errors, `#/google-seo` still 37 nodes / 16 categories. This verifies the run log renders live; it is **not** proof
  of the workflow, since the live file still serves the local run.
- **Not verified (blocked):** the workflow has never been dispatched — no bot commit, no Pages rebuild through
  `POST /pages/builds` and no live workflow `runId`. `.github/workflows/collect-sources.yml` is written but GitHub
  refuses the push (`OAuth App ... without 'workflow' scope`); the `gh` token carries only `gist`, `read:org`, `repo`
  and the device-code refresh was never confirmed. The commit was unwound (`git reset --soft 18f7153`) so ordinary
  docs pushes keep working, and the file sits untracked in the working tree. Fix: `gh auth refresh -h github.com -s
  workflow` and approve the **Authorize github** button (or paste the file through the GitHub web UI, or use a classic
  PAT with `workflow` scope), then `git add .github/workflows/collect-sources.yml && git commit && git push origin main`.
  Until then the daily schedule does not exist on GitHub.
- Milestone 5.2 source expansion validation (2026-12-26): `npm run validate` PASS — 158 nodes across 6 chains,
  24 registered sources (16 connected, 4 blocked, 1 not-configured, 3 manual), 663 collector records across 8 records
  files, 3 collection runs logged, 0 errors, 1 pre-existing warning (empty repository register). Two local collections:
  `run-20261226T214341Z` — 9 attempted, 9 connected, 0 failed, +181 records (court +86 → 407, Industry News +95);
  `run-20261226T214455Z` (`--only=src-google-patents-document-pages`) — patents 9 → 45 (+36, all carrying
  `details.discoveredFrom`). Industry News ids 95/95 unique; published range 2021-09-01 → 2026-12-25; 10 Moz `feedpress`
  URLs and 30 "… appeared first on …" footers stored as printed. Browser harness `screenshots/tmp/cdp-m52.mjs` →
  ALL CHECKS PASSED: Industry News renders 60 cards per page with header "7 of 7 registered sources connected", every
  record `industry-post`, no kind-filter buttons (single-kind repository), 16 nav links, nav counts 95 / 407 / 45, all
  four DOJ sources listed with `Connected` badges, 36 "Cited by" chips on Google Patents, zero overflow, no console
  errors; captures `screenshots/tmp/m52-{news,court,patents}.png`.
- **Live verification for M5.2 (commit `83c6940`, 2026-12-26):** pushed to `main` and checked on the live GitHub Pages
  URL — `data/research/industry-news.json` HTTP 200 with 95 records, `google-patents.json` 45, `google-court-cases.json`
  407, `collection-status.json` newest run `run-20261226T214455Z` with 3 runs, `index.html` carries the
  `#/research-news` nav link and the chip "Milestone 5 · Research automation".
- **Not verified for M5.2:** the workflow-driven collection run — `.github/workflows/collect-sources.yml` is still
  untracked (no `workflow` scope), so the run log holds local runs only.
- Milestone 5.2 decision (superseded in M5.3): `discovery.maxWatch` stayed at **45** on 2026-12-26 because the watch
  list was saturated (45/45). M5.3 raised it 45 → **150** on 2026-12-27, and the same day's two `--only=` runs took
  patents 45 → 94 (watch 94/150). Discovery now pauses on pacing, not on the cap.
- **Milestone 5.3 validation (2026-12-27):** `npm run validate` PASS — 158 nodes across 6 chains, 26 sources across 10
  repositories (16 connected, 4 blocked, 1 not-configured, 5 manual), **713 records, 713 unreviewed**, 5 runs logged,
  0 errors, 1 pre-existing warning (empty repository register). The validator now checks `smc-paper-templates.json`
  (`tpl-` ids, `SECTION_ID`, ≥ 2 sections, ≥ 1 required with `minWords`, required sections must declare `minWords`),
  the `templatesFile` agreement between the registry and `smc-research-papers.json`, and every SMC paper record (id
  prefix, `url: null` allowed only there, `reviewStatus` never `promoted`, template exists, revisions 1…n, every
  required answer of every version at or above its minimum). Paper rules key on `repo.templatesFile`, so the 24 arXiv
  `paper` records in `research-papers` are unaffected. Unit checks `screenshots/tmp/test-papers.mjs`,
  `test-triage.mjs` and `test-paper-validate.mjs` run clean; browser harness `screenshots/tmp/cdp-m53.mjs` → ALL CHECKS
  PASSED (output in `screenshots/tmp/m53-browser-out.txt`): 17 nav links, header `0 papers | 0 recorded versions |
  3 templates`, 3 templates, 158 node suggestions, 4 principles, claim card `Google SEO | Crawl Accessibility |
  1 evidence record` (Confirmed), 7 answer fields, word chip `46 / 40 words · is-ok`, packet
  `smc.research-packet.v1` / `tpl-evidence-review` / `gseo-crawl-robots-txt · confirmed`, record
  `spap-sitemap-inclusion-as-a-canonicalisation-signal` (`paper · unreviewed · url null`, v1 with 7 sections,
  `src-owner-smc-papers`), import accepted as pending, same-version re-import refused, continuation accepted as v2,
  draft restored after reload while the uncommitted import is not, 5 triage leads with digest `713 collected records
  scanned | 713 unreviewed | 50 new on 2026-12-27`, `#/research-papers` still 24 arXiv cards with no workbench,
  `#/chain/google-seo` still `37 Nodes | 30 Confirmed | 7 Suspected`, and at 390px: 0px overflow, Menu reachable, sheet
  closed, drawer opens and closes on navigation, no console errors. Captures
  `screenshots/tmp/m53-papers-{workbench,import,mobile,mobile-drawer}.png`.
- Milestone 5.3 collections (local, 2026-12-27): `run-20261227T115828Z` (`--only=src-google-patents-document-pages`)
  +49 → patents 94; `run-20261227T120038Z` (`--only=…`) +0 with 52 of 94 watched pages answering and four `HTTP 429`
  samples in `errors`. `discovery.maxWatch` raised 45 → 150 in the same edit stream, so watch is 94/150 and discovery is
  paused by pacing rather than by the cap.
- **Live verification for M5.3 (commit `e43f502`, 2026-12-27, harness `screenshots/tmp/live-m53.mjs`):** pushed to
  `main` and checked on the live GitHub Pages URL — `index.html` HTTP 200 and carries the `#/research-smc-papers` nav
  link (9 repository nav links, 17 in total); `assets/js/research-papers.js`, `paper-templates.js` and
  `research-triage.js` HTTP 200; `data/research/smc-research-papers.json` HTTP 200, 0 records, `templatesFile`
  `data/research/smc-paper-templates.json`; `smc-paper-templates.json` 200 with 4 principles and the templates
  `tpl-evidence-review` (7 sections), `tpl-node-status-audit` (6) and `tpl-chain-brief` (6); `google-patents.json` 94
  records; `collection-status.json` 5 runs, newest `run-20261227T120038Z`, totals 26 sources / 713 records;
  `sources.json` 10 repositories / 26 sources.
- **Post-verification patents batch (2026-12-27, local `--only=src-google-patents-document-pages`):**
  `run-20261227T123129Z` — 0 of 94 pages answered, all four recorded samples `HTTP 429`, +0 records →
  `src-google-patents-document-pages` is `connectionStatus: "error"`, `consecutiveFailures: 1`,
  `lastSuccessfulCheck: 2026-12-27T12:00:38Z`, `discoveredRecords: 52`; the 94 patents are untouched and the run is
  logged (6 runs total, newest `run-20261227T123129Z`). `POLITE_DELAY_MS` in `scripts/collect-sources.mjs` is now 2500
  ms by default and overridable per run with `SMC_POLITE_DELAY_MS`. Because a throttled source must keep the records it
  collected while it answered, `scripts/validate-data.mjs` now accepts auto-collected records from a `connected` source
  or from an `error` source that has a `lastSuccessfulCheck` (`docs/DECISIONS.md` **D-016**); `npm run validate` PASS —
  26 sources (15 connected, 4 blocked, 1 error, 1 not-configured, 5 manual), 713 records, 6 runs, 0 errors, 1 warning.
  Next patents attempt only after a pause of hours. Live check of commit `e1baf34` (2026-12-27): the Pages site serves
  `sources.json` with the patents source at `connectionStatus: "error"`, `consecutiveFailures: 1`,
  `lastSuccessfulCheck: 2026-12-27T12:00:38Z`; `collection-status.json` 6 runs, newest `run-20261227T123129Z`;
  `google-patents.json` still 94 records.
- **Not verified for M5.3:** the workflow-driven run (file still untracked, see above); the first SMC paper itself —
  `data/research/smc-research-papers.json` holds 0 records until the owner commits one. The live check is an HTTP/JSON
  read of the deployed assets (the browser harness ran locally, not against the live URL).
- **Milestone 5.4 validation (2026-12-27):** `npm run validate` PASS — 158 nodes, 25 evidence records, 26 sources
  across 10 repositories (15 connected, 4 blocked, 1 error, 1 not-configured, 5 manual), 713 collector records,
  **5 research tasks (5 open, 0 in progress, 0 answered, 0 blocked)**, 6 runs, 0 errors, 1 known warning.
  `screenshots/tmp/test-task-rules.mjs` — 21 checks pass: `taskSlug`, `nextTaskId` (never re-uses an id), unknown
  state falling back to `open`, overdue vs unscheduled review dates, a valid task accepted and a `promoted` task
  refused, then the real task view rendered against the committed data with a DOM stub (header, queue, all five
  committed tasks, the labelled state badge, the trail disclosure, the blocking-source hop, the four workbench
  states and the import panel). `screenshots/tmp/test-tasks.mjs` — 11 validator cases behave as expected: the
  committed queue passes, a complete task behind a committed paper passes, and a task whose paper is not committed,
  a missing or unknown state, a `promoted` task, an `auto-collected` task, an unregistered `blockedBy` source, a
  malformed `dueReview` and an unknown node id all fail. Not verified: human visual review in a real browser (the
  task view has only been rendered headlessly) and the live Pages build of this commit.
- **Live verification for M5.4 (commit `10766d6`, 2026-12-27, harness `screenshots/tmp/live-m54.mjs`):** after a
  135 s Pages rebuild wait, the deployed `index.html` is HTTP 200 and carries the `#/research-tasks` nav link;
  `assets/js/research-tasks.js` and `assets/js/task-rules.js` are both HTTP 200 and their served byte counts
  (26,815 / 8,307) match the committed files after git's CRLF → LF normalisation; the served
  `data/research/research-tasks.json` still holds the 5 committed records, all `details.state: "open"`, `updated`
  2026-12-26. The task queue therefore deploys without touching the committed data.
- **Local vault audit (2026-12-27, read-only):** `D:\google-algo-wiki` inspected without writing — 11,039 files /
  71.7 MB, not a git repository, 39 Markdown files (21 wiki pages, 79,075 words), hexdoc `factors-index.json`
  2,593 modules / 14,031 attributes / 129 categories with 2,033 module summaries and 9,520 attribute descriptions,
  six archived hex versions with computed diffs, 17 raw captures, empty `raw/testimonies/`, `raw/assets/`,
  `wiki/concepts/` and `wiki/entities/`, 3,048 of 3,200 wikilinks unresolved. Report and proposal:
  `docs/AUDIT-GOOGLE-ALGO-WIKI.md`.
- **Milestone 5.5 validation (2026-12-27):** `npm run validate` PASS — 158 nodes, 25 evidence records, 26
  sources across 10 repositories (15 connected, 4 blocked, 1 error, 1 not-configured, 5 manual), **719 records now
  (713 at the newest collection run `run-20261227T123129Z`)**, **11 research tasks (11 open)**, **research
  progress: 16 categories (16 packet-ready), 6 task links**, 6 runs, 0 errors, 1 known warning (empty repository
  register). `screenshots/tmp/test-m55.mjs` — 36 checks pass: the due-gate (`daily` due/not due, `manual` never,
  `--force`), `daysSince` / `addDays`, the digest (26 sources, 16 automated, 10 manual, the throttled patents source
  flagged, a recovered source not flagged), the run snapshot vs current totals (both keys), the re-review schedule
  (37 nodes dated, 0 past due, all 37 overdue 200 days on), and 15 validator cases — the committed ledger passes;
  a stage ahead of its artefacts, an artefact without the ones before it, an unknown key (`vaultPath`), an
  over-long note, a node count disagreeing with the chain, an uncommitted task link, `integrated` with no paper or
  applied change, and a missing `categories` array all fail; a run snapshot below the current total passes with no
  warning, one above it warns "records were removed", the pre-D-019 `records` key passes with a migration warning,
  and a missing count, a `scope: "current"` block or a `runId` naming another run fail. Browser harness
  `screenshots/tmp/cdp-m55.mjs` → **ALL CHECKS PASSED** (40 checks, output in `screenshots/tmp/m55-browser-out.txt`):
  19 nav links; `#/research-health` header 15 of 26 connected · 16 automated · 1 need attention · 3 due now, the
  attention panel showing only `src-google-patents-document-pages` (Error badge, 1 consecutive failed attempt,
  three `HTTP 429` samples), backlog 3 due now / 13 waiting / 10 manual with the row count matching, run chips
  "Records now 719 across 9 records files" and "At the newest run run-20261227T123129Z: 713 records (snapshot)"
  with the 6-record difference explained, 5 run rows, schedule 0 past due / 158 scheduled / 158 dated across 6
  chains, tasks 11 in the queue / 0 with a review date; `#/research-progress` header 16 categories · 37 nodes ·
  30 confirmed · 16 at packet ready · 0 beyond, 16 cards all `packet-ready`, 5 stage rows, 6 filter buttons, 80
  artefact rows with 16 done, the `gseo-quality` card naming its 2 research tasks, filtering to Adjudication
  showing the empty state and back to All showing 16 again; regressions `#/google-seo` 37 nodes / 16 categories,
  `#/research-tasks` 11 cards, `#/research-papers` 24 cards; at 390×844 both views 0px over, Menu 44px, filter
  buttons 44px; no console errors. Captures `screenshots/tmp/m55-{health,progress,health-mobile,progress-mobile}.png`.
- KB side, same session: `npm run pdfs` extracted all 9 vault PDFs (5–36 pages, 1.3k–13.8k words, letters/chars
  0.76–0.83, PyMuPDF 2.3 / MuPDF 1.28.7); `npm run index` rebuilt the database (62.5 MB, 1,245 chunks,
  158 nodes, 25 evidence, 719 records, 26 sources, 11 tasks) and `npm run matrix` repopulated 703 `node_links`;
  `npm run validate -- --drift` inside the KB: **45 checks passed** (9 of 9 PDFs extracted, 279 PDF chunks,
  extraction hashes matching the manifest, the public progress ledger re-derived and equal, no research content
  in it). `imports.mjs` round trip proven on fixtures and reverted: a paper merged and validated then restored, an
  adjudication proposal recorded (and the ledger refused to advance on it because the analysis and review
  artefacts were missing — the stage-order guard), an evidence proposal staged with its nine-field record printed;
  fixtures removed and the ledger re-derived to the true state. `tasks.mjs import --apply` merged the six candidate
  tasks (5 → 11 tasks).
- **Not verified for M5.5:** human visual review of the two new views in a real browser (headless Edge plus
  screenshot review only); the live Pages build of this commit (verified after the push, see below).
- **Live verification for M5.5 (commit `02f4b14`, 2026-12-27, harness `screenshots/tmp/live-m55.mjs`):** pushed to
  `main`; the deployed `index.html` is HTTP 200 and carries both new nav links and the chip "Milestone 5.5 ·
  Research monitoring"; `assets/js/research-health.js` (8,070), `research-monitor.js` (16,699),
  `research-progress.js` (11,658), `data.js`, `app.js` and `assets/css/app.css` are HTTP 200 and byte-identical to
  the committed files after CRLF normalisation; the served `data/research/gseo-research-progress.json` is
  `smc.research-progress.v1` with 16 categories all `packet-ready` and 6 task links; the served run log has 6 runs,
  `scope: "newest-run"`, `recordsAtRun: 713` and no legacy `records` key; `research-tasks.json` serves 11 records,
  all `open`; `sources.json` serves 26 sources with the patents source at `error`, `consecutiveFailures: 1`. The
  browser harness ran locally only.


## Known state of the research content

- All chains are **provisional conceptual research maps**, not verified algorithm execution order.
- Confirmed (green) nodes are limited to mechanisms documented in official Google and Anthropic documentation that
  was fetched and read on 2026-12-21 and 2026-12-22. Everything else is suspected (orange).
- Google SEO categories 1–4 (URL discovery, crawl accessibility, rendering, indexing) were adjudicated on
  2026-12-21 against Google Search Central documentation; all 11 nodes in those categories are confirmed, with
  claims scoped to the quoted source wording. Extrapolations the sources do not state (lastmod recrawl frequency,
  JavaScript indexed later than static content, link discovery "primarily", quality signals in index selection)
  were removed from the claims and recorded as open questions.
- Google SEO categories 5–16 (canonicalisation, query interpretation, candidate retrieval, search intent, content
  relevance, links, authority, content quality, freshness, page experience, spam, presentation) were adjudicated on
  2026-12-22: 26 nodes reviewed, 12 promoted to confirmed, 7 left suspected (query understanding, language/locale
  retrieval, candidate set construction, intent classification, textual relevance, entity coverage, recrawl
  scheduling) because no fetched source states them. Google SEO is now 37 nodes: 30 confirmed, 7 suspected.
- Confirmed wording that differs from earlier drafts: Helpful content is part of core ranking systems since March
  2024 (Panda 2015, Penguin 2016 retired); Google states there is no single "page experience signal" and that Core
  Web Vitals are used by ranking systems; snippets come from page content with a meta description fallback, and the
  snippets guide does not state that structured data influences snippet text (kept as an open question).
- Bing, ChatGPT and Google AEO chains are almost entirely suspected: primary documentation is either
  client-rendered (Bing Webmaster guidelines) or does not disclose ranking logic.
- `data/research/research-register.json` holds no ingested repository-backed research yet.

## Deployment

Live. GitHub Pages serves `main` from the repository root (legacy build, status `built` on 2026-12-21) at
https://kevincreedycars-debug.github.io/search-marketing-chain/. Any push to `main` from a user account redeploys
automatically; a commit pushed by a workflow with `GITHUB_TOKEN` does **not** trigger a build, so the collection
workflow requests one itself (`POST /repos/{repo}/pages/builds`) and polls the live `collection-status.json`.
Re-verify the URL after each push.
