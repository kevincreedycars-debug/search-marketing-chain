# ACTIVE MILESTONE

## Current Feature

The **Search Marketing Engine** — public live proof of concept, landed on the animated architecture map
(`#/architecture`). The *Search Marketing Chain* is the optimisation chain inside it.

## Current Milestone

Milestone 11 — Controlled Optimisation Implementation, Approval and Verification (2026-12-28)

*Milestones 5, 6, 7, 8, 9 and 10 and the local Knowledge Base (KB1) are complete; the research programme R1 is
delivered. Milestone 2 (evidence adjudication) remains paused. Milestone 12 (measurement) is not started.*

*Position on 2027-01-01: `main` at `e3d6049`, the first **scheduled** collection run (`run-20270101T134541Z`, +5
records, 8 runs in the log), after `c84391a` published `.github/workflows/collect-sources.yml` and the manual dispatch
`run-20261231T140605Z` added 51 records as `7f7464f`. No milestone is open — Milestone 11 is delivered and Milestone 12
is not started. The session of that date was documentation only: TASK-0008 wrote the operating model (D-032) into
`AGENTS.md` and `.clinerules/00-session-workflow.md` and corrected the statements that the collection workflow is not on
GitHub. An uncommitted performance prototype (modified `package.json` and `scripts/validate-data.mjs`, untracked
`assets/js/performance-rules.js`, `data/performance-demo.json`, `data/performance-registry.json` and their scripts and
fixtures) sits in the working tree on the owner's machine and is not on `main`.*

## Status

Delivered (2026-12-28) — **M11 (Controlled Optimisation Implementation, Approval and Verification)** is code-complete,
validated (`npm run validate` PASS; `npm run test:changes` 73 checks; `npm run test:lifecycle` 47 checks;
`npm run test:bridge` 12 checks; `npm run test:audit` 43; `npm run test:crawl` 71; `npm run test:modules` 32;
`npm run test:websites` 58), browser-verified (`screenshots/tmp/cdp-m11.mjs` 28 checks, `screenshots/tmp/cdp-m11-control.mjs`
13 checks: a real approve → execute → verify → task resolved from the local dashboard), and live-verified against the
Pages URL. The audit engine now has a controlled write side: `assets/js/change-rules.js` (12 statuses, 4 risk levels,
8 change kinds, `planProposals`, `approvalGate`, `verificationResult`), `scripts/change-engine.mjs` (plan, approve,
reject, schedule, execute, verify, roll back), `scripts/exec-adapters.mjs` + `data/execution-adapters.json` (one
implemented adapter for a controlled local static site; WordPress, WooCommerce, Shopify and Magento are planned
boundaries), `scripts/change.mjs` (the CLI) and `scripts/change-server.mjs` (the loopback control bridge on
127.0.0.1:8790; the M10 audit bridge stays read-only). The M10 audit rules were reviewed first (D-031): every check
declares a `judgement`, a failed observation is `observed` rather than `failed`, a declared intentional restriction is
counted as intended, and an incomplete crawl can neither pass nor resolve a task. `int-change-adapter` is implemented
(`0 executable` modules); the architecture map has an eleventh layer (Controlled implementation) — 58 modules across 11
layers; sidebar 25 destinations; version chip "Milestone 11 · Controlled change engine". No chain, node status,
evidence record, register entry, task, paper or experiment was touched; Milestone 2 stays paused.

**Live verification (2026-12-28, `screenshots/tmp/live-m11.mjs` → ALL CHECKS PASSED, 23 checks, against
https://kevincreedycars-debug.github.io/search-marketing-chain/ at `1d0792e`):** the 11 M11 files byte-identical, the
Milestone 11 chip, 25 nav links, the eleven-layer map with the implementation layer (5 modules, `58 modules across 11
layers`), the synthetic demonstration record and its regenerated digest (`30 findings · 8 failed`), the change control
bridge reported as not reachable from Pages, 0 approve/execute controls on the public page, the five-proposal
synthetic change lifecycle (`1 verified`, `1 rolled back`, `1 rejected`, `2 awaiting review`, 13 history rows, before
and after rendered), the verified and rolled-back cards with their crawl and check text, an observed finding carrying
its status and judgement, 0px overflow at 390px and no console errors; screenshots `live-m11-audits.png`,
`live-m11-audits-mobile.png`, log `live-m11-run.txt`.

Delivered (2026-12-28) — **M10 (the Operational Website Audit Engine and Task Generation)** is code-complete,
validated (`npm run validate` PASS; `npm run test:audit` → ALL CHECKS PASSED, 43 checks; `npm run test:crawl` → ALL
CHECKS PASSED, 71 checks; `npm run test:modules` → ALL CHECKS PASSED, 32 checks; `npm run test:websites` → ALL CHECKS
PASSED, 58 checks), browser-verified (`screenshots/tmp/cdp-m10.mjs` → **ALL CHECKS PASSED, 50 checks**, desktop 1440
and phone 390), committed and pushed as **`d8851ec`** with the follow-up **`99036b9`**, **live-verified** against the
deployed Pages URL (`screenshots/tmp/live-m10.mjs` → **ALL CHECKS PASSED, 35 checks**), and proved on the private
path in a real browser (`screenshots/tmp/cdp-m10-bridge.mjs`: with the loopback bridge running, `#/website-audits`
switches to the local audit store and shows the private website). The
engine is operational: `scripts/crawl.mjs` crawls a host's server HTML and obeys robots.txt, `assets/js/audit-rules.js`
declares 30 checks across all 12 modules (**19 implemented, 11 blocked with their reason**), `scripts/audit-store.mjs`
keeps websites, crawl snapshots, runs, findings and tasks in a private SQLite database under the gitignored `audit/`
directory, and the task engine turns each failed finding into one persistent task (`task-<website-id>-<check-id>`)
with a documented, recomputable priority. The controlled test site (`scripts/fixtures/test-site`, 18 pages, served on
loopback by `scripts/fixture-site.mjs`) exercises the whole path: **22 URLs crawled, 42 links, 30 findings (16 failed,
3 passed, 11 blocked), 16 open optimisation tasks** — and the public dashboard shows that run as the synthetic
demonstration record (`data/website-audit-demo.json`), while the owner's own audits stay local and reach the page only
through the read-only loopback bridge (`scripts/audit-server.mjs`, 127.0.0.1:8789). `int-crawl` is now implemented
(`implementedBy: scripts/crawl.mjs`) and `conn-generic-crawl` is `read-verified` after a real read of
`https://example.com/` and the fixture site; every other connector stays `untested`, no connection is `connected` and
no module is executable. The architecture map gained a tenth layer (Website audits, six modules → 53 modules across ten
layers); sidebar **25 destinations**; version chip "Milestone 10 · Website audit engine". No chain, node status,
evidence record, register entry, task, paper or experiment was touched; Milestone 2 stays paused.

Delivered (2026-12-28) — **M9 (the Website Registry and Connectivity Framework)** is code-complete, validated
(`npm run validate` PASS, `npm run test:websites` → ALL CHECKS PASSED, 57 checks, `npm run test:modules` → ALL CHECKS
PASSED, 32 checks), browser-verified (`screenshots/tmp/cdp-m9.mjs` → ALL CHECKS PASSED, 73 checks, desktop 1440 and
phone 390), committed and pushed as **`04e0069`**, and **live-verified** against the deployed Pages URL
(`screenshots/tmp/live-m9.mjs` → ALL CHECKS PASSED, 43 checks: 12 M9 files byte-identical, 24 nav links, 47 modules,
the digest, 3 synthetic cards, the matrices, the untested contracts, a browser-local add and a duplicate refusal, the
detail view, 0px overflow at 390px, no console errors). The portal is a permanent website registry
(`data/website-registry.json`, `smc.website-registry.v1`: 2 portfolios, 3 **synthetic** websites on reserved `.example`
domains, a 16-field website interface and a persistence contract), a connector contract for all ten platforms and
sources (`data/website-connectors.json`, `smc.website-connectors.v1`: WordPress, WooCommerce, Shopify, Magento, a
generic crawl, Search Console, GA4, Google Ads, Supabase, n8n — every one `untested`), the pure rules once in
`assets/js/website-rules.js`, the browser-local store `smc.websites.v1` (`assets/js/website-store.js`) and the new
`#/websites` + `#/websites/<id>` view (`assets/js/websites.js`) — portfolio overview, registry, Add Website workflow,
data availability matrix, module eligibility matrix, connector contracts, and a detail view with connections, the
outstanding data requirements, audit readiness and history. The M8 registry was extended: **`int-portfolio` is now
implemented** (`implementedBy: assets/js/websites.js`), **`int-crawl` is a new placeholder interface** added to the ten
crawling modules, so the plan still reads `12 planned | 1 awaiting data | 11 waiting on a dependency | 0 executable`
over `10 integration interfaces · 1 implemented`. **Nothing is connected**: 0 connected sources, 0 of 48 module-site
pairs eligible for a future audit, and no connector is presented as tested. The architecture map's portfolio layer is
now four built modules (`Website registry`, `Website connections`, `Private website storage`, `Module eligibility`) —
47 modules across nine layers. Sidebar **24 destinations**; version chip "Milestone 9 · Website registry". No chain,
node status, evidence record, register entry, task, paper or experiment was touched; Milestone 2 stays paused.

Delivered (2026-12-28) — **M8 (the optimisation-module framework and the Optimisation Modules dashboard)** is
code-complete, validated (`npm run validate` PASS, `npm run test:modules` → ALL CHECKS PASSED, 32 checks) and
browser-verified (`screenshots/tmp/cdp-m8.mjs` → ALL CHECKS PASSED, 42 checks), committed and pushed as **`cd846a2`**,
and **live-verified** against the deployed Pages URL (`screenshots/tmp/live-m8.mjs` → ALL CHECKS PASSED, 32 checks): one standard 15-field module
interface and a registry of 12 optimisation modules (`data/optimisation-modules.json`,
`smc.optimisation-modules.v1`) with 9 integration interfaces, every one of them a **placeholder**, so no module is
executable (`12 planned | 1 awaiting data | 11 waiting on a dependency | 0 executable`). The pure rules live once in
`assets/js/module-rules.js` and are shared by the validator, the unit checks and the new view; `#/optimisation-modules`
(sidebar **23 destinations**, version chip "Milestone 8 · Optimisation modules") renders the digest, the orchestration
plan in dependency-then-priority order, the integration interfaces and the module interface, and writes nothing. A
module is a definition, not a finding: maturity is what backs a module in this build, evidence confidence is derived
from the nodes it names, and `promoted` / `status` / `evidenceId` / `reviewStatus` are refused on the registry
(`docs/DECISIONS.md` D-027). No chain, node status, evidence record or register entry was touched; Milestone 2 stays
paused.

Delivered (2026-12-27) — **M7 (the rebrand to the Search Marketing Engine and the architecture overview)** is
code-complete, validated (`npm run validate` PASS), browser-verified (`screenshots/tmp/cdp-m7.mjs` → ALL CHECKS
PASSED, 42 checks), committed as `dfc9193`, pushed and live-verified (`screenshots/tmp/live-m7.mjs` → ALL CHECKS
PASSED, 25 checks against the deployed Pages URL): the platform map
(`#/architecture`) is the landing route of the twenty-two destination sidebar, the brand reads "Search Marketing
Engine" everywhere the platform speaks about itself, 45 modules sit on nine layers with derived maturity
(`32 Live | 7 Local only | 1 Paused | 5 Planned`), planned and paused modules carry no counts and an idle layer
draws no moving light, and the connector/expand/deep-link/reduced-motion journeys all behave. Two defects found
during verification were fixed in the same change: `Date.now()` handed to the monitoring rules that expect a
`Date` (the view threw and rendered empty) and a chip on a paused module. See `docs/DECISIONS.md` D-025 (the
rebrand and what it deliberately leaves alone) and D-026 (the architecture map as a derived, honest view).
**M6 (research intake and experiment management)** is code-complete, validated,
browser-verified (`screenshots/tmp/cdp-m6.mjs` → ALL CHECKS PASSED, 56 checks), committed, pushed and live-verified:
`+ Add Research` on every screen, the private intake queue (`#/research-intake`), the loopback bridge and ingest in
the local Knowledge Base, the outcome-classification infrastructure and the SEO Experiment Register
(`#/seo-experiments`, `docs/DECISIONS.md` D-023 / D-024). **M5.1 (scheduled collection and the run log)** is code-complete, validated, committed and
pushed (commit `18f7153`) and live-verified against the Pages URL; the only open item is the workflow file itself,
which GitHub refuses to accept because the `gh` token has no `workflow` scope (see Blockers). **M5.2 (expanded source
coverage: Industry News feeds, two more DOJ case pages, patent forward-citation discovery)** is code-complete,
validated and browser-verified, committed and pushed as `83c6940`, and live-verified against the Pages URL (see Blockers
for the untracked workflow file). **M5.3 (the SMC Research Papers workbench, triage and the tenth repository)** is
code-complete, validated, browser-verified, committed and pushed as `e43f502`, and live-verified against the Pages URL
(see Blockers for the untracked workflow file). **M5.4 (the research task engine)** is code-complete, validated,
committed and pushed as `10766d6`, and live-verified (recorded in `1271ca5`).
**KB1 (the local Knowledge Base over `D:\google-algo-wiki`, Astra-approved 2026-12-27)** is built and validated as a
separate local workspace at `D:\SMC Knowledge Base` — outside this repository, no remote, derived material
gitignored, vault untouched. **M5.5 (evidence integration and source-health monitoring)** is code-complete,
validated, browser-verified, committed and pushed as `02f4b14`, and live-verified against the Pages URL —
`#/research-health` and `#/research-progress`, the derived progress ledger, the run-log totals distinction (D-019),
the six activated research tasks, the KB import path for papers / adjudication proposals / evidence proposals
(D-021) and PDF text extraction (D-022).
**The research programme has begun (R1, 2026-12-27)**: the Knowledge Base regenerated all sixteen packets on the
PDF-aware index (27 PDF extracts, 51 existing SMC evidence records, 370 extracts in total), `validate-kb.mjs` now
checks packet provenance and coverage (53 checks with `--drift`), the derived ledger was refreshed here, the two
monitoring views were verified against the live Pages URL and the Content Quality handoff
(`D:\SMC Knowledge Base\out\google-seo-astra-gseo-quality.md`) was prepared for Astra. No new milestone was
started.
Evidence adjudication (Milestone 2) is still paused, not cancelled: no claim, node status, evidence record or
register entry changed.

## Completed Work

### Milestone 11 — Controlled Optimisation Implementation, Approval and Verification (complete, 2026-12-28)

- Trigger: the owner accepted M10 and asked for a controlled optimisation system capable of proposing, approving,
  implementing, verifying and reversing website changes — with real modifications to a controlled local website, and
  without resuming Astra research or Milestone 2.
- **The audit review came first** (D-031). `assets/js/audit-rules.js`: every check declares a `judgement` (`defect`,
  `observation`, `recommendation`) and a `scope` (`crawl`, `source`); `evaluateChecks` reports a failed observation as
  the new status `observed`, never as `failed`; `website.intent.restrictions` makes a deliberate noindex or robots
  disallow intended instead of a defect; a truncated crawl turns a crawl-scoped pass into `insufficient-data`,
  `orphan-pages` reports insufficient data, `buildTasks` refuses to resolve on an incomplete pass, and an observed
  condition still creates a task marked `judgementRequired`. `ENGINE_VERSION smc-audit/1.1`; ten checks hold
  `version: 2`.
- **The crawler** (`scripts/crawl.mjs`, `smc-crawler/1.1`): `includeUrls` (a verification crawl always reads the
  affected URLs), per-page `bodyHash`, `fetchedAt`, `etag` and `lastModified`.
- **`assets/js/change-rules.js`** — the change vocabulary once: 12 statuses, 4 risk levels (low and medium executable),
  8 kinds (canonical, robots, noindex and redirect are high risk and `manualOnly`), the 33-field proposal contract,
  `planProposals` (a proposal from a redirect chain or the owner's declared intent, otherwise a manual implementation
  task), `approvalGate` (approval status, exact version, risk, adapter, kind, permission, backup capability,
  verification requirement, rollback method, open blocking dependency, staleness by state hash, duplicate execution),
  `verificationResult` and `proposalSummary`. No wording is generated anywhere.
- **`scripts/exec-adapters.mjs` + `data/execution-adapters.json`** — the adapter contract and one implemented adapter
  (`adp-static-files`) that rewrites exactly one element (title, meta description, h1, link href) in a working copy of
  the fixture site, refuses the committed fixture as a root, captures the file first and can restore it. WordPress,
  WooCommerce, Shopify and Magento are `planned` boundaries.
- **`scripts/change-engine.mjs`** — plan, submit, approve, reject, schedule, execute (gate → prerequisites → dry run →
  snapshot → apply → read back → verify), verify again, roll back and verify the rollback; `syntheticChangeDemo`
  produces the committed demonstration.
- **`scripts/audit-store.mjs`** (schema `smc.audit-store.v2`) — proposals, proposal versions, approvals, executions,
  snapshots, observations, verifications, rollbacks and the event trace, all in the existing gitignored SQLite store.
- **`scripts/change.mjs` / `scripts/change-server.mjs`** — the CLI and the loopback control bridge (127.0.0.1:8790):
  GET reads, POST `/action` with `confirm: true`, non-local origins refused; the audit bridge stays read-only.
- **The dashboard** — a "Proposed changes and implementation" panel per website with the approval queue, proposal cards
  (before/after, risk, permissions, verification, rollback, execution, verification and rollback records, history),
  blocked changes, the implementation history and Approve / Reject / Execute / Roll back controls on the local store
  only. Findings show their judgement and footing; judgement tasks say so.
- **The lifecycle demonstration** (`npm run test:lifecycle`, 47 checks): register → crawl → audit → task → proposal →
  approve → real file edit → re-crawl → verify → task resolved, plus: unapproved, rejected, stale and duplicate
  executions refused; a change that does not resolve its issue recorded as `verification-failed` and rolled back with
  the rollback verified; an incomplete verification crawl recorded as incomplete and never a success.
- **Connector and interface states**: `int-change-adapter` implemented (`scripts/exec-adapters.mjs`) → 11 integration
  interfaces, 3 implemented, `0 executable`; `conn-*` states unchanged (no CMS read or write tested).
- **The committed demonstration** (`data/website-audit-demo.json`) now carries `changes`: 5 synthetic proposals (1
  verified, 1 rejected, 1 rolled back, 2 awaiting review), validated by `scripts/validate-audit-demo.mjs`.
- **Checks run**: `npm run validate` PASS; test:changes 73; test:lifecycle 47; test:bridge 12; test:audit 43;
  test:crawl 71; test:modules 32; test:websites 58; `cdp-m11.mjs` 28; `cdp-m11-control.mjs` 13.

### Milestone 10 — Operational Website Audit Engine and Task Generation (complete, 2026-12-28)

- Trigger: the owner accepted M9 and asked for genuine operational functionality — "do not deliver another milestone
  consisting exclusively of interfaces, placeholders and synthetic demonstrations" — and set the acceptance
  criterion: a functioning website audit and task-generation pipeline.
- **The crawler.** `scripts/crawl.mjs` (`CRAWL_VERSION smc-crawler/1.0`, the `int-crawl` implementation): one host,
  a declared user agent, robots.txt parsed and matched (longest rule wins, allow on a tie, `*` and `$` honoured),
  sitemaps from robots.txt or `/sitemap.xml` (an index is read one level), a delay between requests, `maxPages`,
  `maxDepth`, `pathPrefix`, manual redirect following with the full chain recorded, network failures recorded per URL,
  and an HTML observation reader for title, description, meta robots, X-Robots-Tag, canonical, hreflang, headings,
  images and alt text, anchors (including image-only links), JSON-LD (validity and types), microdata count, language
  and word count. Every page row carries `renderStatus: "not-rendered"`: no JavaScript rendering is claimed.
- **The check registry.** `assets/js/audit-rules.js`: 30 checks, all 12 modules covered, **19 implemented** (5 technical
  accessibility, 5 indexing/canonicalisation, 4 internal linking, 2 structured data, 3 page metadata and headings) and
  **11 blocked** with the capability named (render parity, structured-data validation, content relevance, authority
  signals, Core Web Vitals, mobile parity, date consistency, answer extraction, citation corroboration, index
  coverage, change record). Each check returns its id, version, module, research nodes, observed data, affected URLs,
  severity, explanation, limitation, action and footing; statuses are `passed`, `failed`, `not-applicable`,
  `insufficient-data`, `blocked` and `not-implemented`. No check states a weight, a threshold, a predicted outcome or
  an index state.
- **The private store.** `scripts/audit-store.mjs`: `node:sqlite` at `audit/smc-audit.sqlite` (gitignored) with
  websites, crawls, crawl_pages, crawl_links, crawl_errors, audit_runs, findings, tasks and task_runs; a crawl
  snapshot round-trips (so a stored crawl can be re-audited without fetching), `snapshotFor` and `auditDoc` produce
  the `smc.website-audits.v1` document the page reads, and `STORE_INTERFACE` records the contract a Supabase backend
  would satisfy.
- **The engine and the task engine.** `scripts/audit.mjs` (`add`, `websites`, `crawl`, `audit`, `run`, `import-sf`,
  `tasks`, `report`, `demo`, `serve`). Tasks: id `task-<website-id>-<check-id>`, module + research nodes, issue,
  action, affected URLs, dependencies (the module's declared dependencies), verification, history, and priority
  `severityWeight × 1000 + scopeBucket × 100 + (120 − modulePriority)` banded P1–P4 with the arithmetic printed. A
  recurring finding updates the same task; a check that passes on a re-crawl resolves it; insufficient data and
  blocked checks change nothing.
- **The controlled test website.** `scripts/fixtures/test-site/` (18 pages) + `scripts/fixture-site.mjs`: a robots
  disallow, an X-Robots-Tag header, a two-hop redirect chain, a redirect ending in a 404, a broken link, a noindex page
  in the sitemap, a canonical pointing at a noindex page, missing and duplicate titles and descriptions, an image
  without alt text, an unparseable JSON-LD block, an orphan page, a four-click chain, generic and empty anchors, an
  entry without `lastmod`, a sitemap URL that 404s and an external link the crawl must not follow. The README maps
  every seeded fault to the check that finds it.
- **The demonstration.** `data/website-audit-demo.json` from `npm run audit:demo -- --write-demo`: 22 URLs (21
  fetched, 1 disallowed), 42 links, 30 findings (16 failed, 3 passed, 11 blocked) and 16 open tasks (1 P1, 4 P2,
  5 P3, 6 P4). The validator (`scripts/validate-audit-demo.mjs`) enforces synthetic website, loopback URLs, known
  ids, blocked checks that never pass, the recomputed priority, a task per failed finding and no credential key.
- **The dashboard.** `assets/js/website-audits.js`: `#/website-audits` and `#/website-audits/<website-id>` with the
  source badge, "where the audit data lives" and the local commands, overview, crawl history, data coverage, module
  execution table, the task queue, findings by module, blocked checks and the pages collected; a localhost-only probe
  of the bridge. `websites.js` gained a per-website audit panel, `optimisation-modules.js` a derived check-coverage
  chip per module, `architecture.js` the tenth layer (six modules).
- **Connector + interface states.** `int-crawl` implemented (`implementedBy: scripts/crawl.mjs`) → `2 implemented,
  8 placeholder, 0 executable`; `conn-generic-crawl` `read-verified` (`testedAt` 2026-12-28, `testRef` naming
  `https://example.com/` and the fixture crawl) → `1 tested, 1 read verified`, every other connector `untested`,
  `0 connected sources`.
- **Checks run**: `npm run validate` PASS (158 nodes, 0 errors, 1 known warning); `test:audit` 43; `test:crawl` 71;
  `test:modules` 32; `test:websites` 58; `screenshots/tmp/cdp-m10.mjs` 50 (1440 + 390); bridge path proved with
  `screenshots/tmp/cdp-m10-bridge.mjs`.
- **Live verification**: `screenshots/tmp/live-m10.mjs` → **ALL CHECKS PASSED (35 checks)** against
  https://kevincreedycars-debug.github.io/search-marketing-chain/ at `99036b9` — the 13 M10 files byte-identical, the
  Milestone 10 chip, 25 nav links, the ten-layer map with the audit layer (six modules, operational), the audit
  digest and source badge, the bridge line stating it is not reachable from Pages, the task queue in priority order,
  30 findings, 11 blocked checks, the module table, the pages table, the website detail audit panel, the module
  coverage reading, the websites digest (4 synthetic, 1 tested connector, 2 implemented interfaces), only one
  connector read-verified, 0px overflow at 390px and no console errors; screenshots `live-m10-audits.png`,
  `live-m10-audit-website.png`, `live-m10-audits-mobile.png`, log `live-m10-run.txt`.

### Milestone 9 — Website Registry and Connectivity Framework (complete, 2026-12-28)

- Trigger: the owner accepted M8 and asked for the operational infrastructure next — a permanent website registry
  across multiple portfolios, a private persistence contract, the connectivity contracts for ten platforms and data
  sources, the Websites dashboard, and the bridge from a registered website to the 12 optimisation modules. Astra
  research and Milestone 2 were explicitly not to be resumed.
- **`data/website-registry.json` (new)** — `smc.website-registry.v1`: `persistence` (tier `synthetic-committed`,
  backend `none`, `privateBackend` `{ available: false, provider: supabase, status: not-configured }`, five rules),
  `interface[]` (the **16** website fields), `portfolios[]` (`pf-ecommerce`, `pf-content`) and `websites[]` (**3
  synthetic records** on reserved `.example` domains: Northwind Gear — WordPress + WooCommerce; Harbor Supply —
  Shopify, with a blocked and a failed source recorded as fixtures; Field Notes — WordPress content site). Each
  website carries id, name, domain, record, portfolio, stack, type, objectives, markets, languages, engines,
  connections, history, notes, addedAt, lastReviewed.
- **`data/website-connectors.json` (new)** — `smc.website-connectors.v1`: `connectorInterface[]` (16 fields) and
  **10 connectors** — `conn-wordpress`, `conn-woocommerce`, `conn-shopify`, `conn-magento` (CMS / e-commerce →
  `int-cms`), `conn-generic-crawl` (→ the new `int-crawl`), `conn-gsc`, `conn-ga4`, `conn-google-ads`,
  `conn-supabase`, `conn-n8n` — each with the auth method, requirements, permissions, where the credential is kept
  (never a value), what it can read, what it must not read (customer and order data excluded), the validation check,
  the error handling and `testStatus: "untested"`.
- **`assets/js/website-rules.js` (new)** — the rules once: id and domain patterns, `normaliseDomain`,
  `isSyntheticDomain` (RFC 2606 reserved names), `nextWebsiteId`, `findDuplicateWebsite`, `CREDENTIAL_KEY`,
  `validateWebsiteInput`, `applyConnectionChange` (`connected` cannot be set from the dashboard), `connectorsForWebsite`,
  `dataAvailability`, `connectionCounts`, `moduleEngines` (from node-id prefixes), `moduleEligibility` (reuses
  `planModules` / `integrationIndex` from `module-rules.js`), `outstandingRequirements`, `auditReadiness`,
  `registrySummary`, plus the label and badge maps.
- **`assets/js/website-store.js` (new)** — the browser-local registry (`smc.websites.v1`): add (same rules as the
  validator), connection updates (non-operational states only), remove, export and import. Never writes the committed
  file and never asks for a credential.
- **`assets/js/websites.js` (new)** — `#/websites`: header digest, "Where the registry lives", portfolios, the registry
  with `aria-pressed` portfolio filters, the **Add Website** form, the **data availability matrix**, the **module
  eligibility matrix** and the **connector contracts** (collapsible); `#/websites/<website-id>`: the website head,
  audit readiness and history, outstanding data requirements, connections with the contract each must satisfy and the
  owner's connection controls (browser records only), and module eligibility module by module. Writes nothing to a
  chain, an evidence record or the register.
- **`data/optimisation-modules.json`** — `int-portfolio` is **implemented** (`implementedBy: "assets/js/websites.js"`,
  the first real integration interface), `int-crawl` added as a placeholder and to the 10 modules that read the site,
  the registry note updated. Plan unchanged: `12 planned | 1 awaiting data | 11 waiting on a dependency | 0 executable`;
  integrations now `10 · 1 implemented`.
- **`assets/js/app.js`, `assets/js/data.js`, `index.html`, `assets/css/app.css`, `package.json`** — the `WEBSITES_DEST`
  route and its two shapes, the optional registry and connector loads, the nav link (**24 destinations**) and the
  version chip "Milestone 9 · Website registry", the `.site-*` rules on the existing graphite surfaces, and
  `npm run test:websites`.
- **`assets/js/architecture.js`** — the portfolio layer rebuilt around the registry (4 modules, all backed by data),
  47 modules in nine layers; the feedback layer still draws no flow.
- **`scripts/validate-data.mjs`** — the M9 validators: persistence contract consistency, the website interface, the
  portfolios, reserved domains only, **credential-looking keys refused anywhere** in either file, connection states and
  their required evidence, a synthetic record cannot be `connected`, connector `interface` resolution against the M8
  registry, `read-verified` needing `testedAt` + `testRef`; report line added.
- **`scripts/test-website-rules.mjs` (new)** — 57 unit checks: registration, duplicate prevention, portfolio
  assignment, unsupported platforms, missing credentials, connection failures, the `connected` refusal, data
  availability, module eligibility (fixtures), audit readiness, and the honesty checks over the committed files.
- **Private storage architecture** — there is **no Supabase or n8n infrastructure to reuse**: the only existing
  contract is the M8 placeholder `int-supabase` / `int-n8n`. The persistence contract is therefore a tier
  (`synthetic-committed` + `browser-local`) with the private backend recorded as unavailable; nothing private is
  committed or served by the site.
- **M6 intake persistence scope, verified (not expanded)** — the private intake still lives only in the browser
  (`localStorage smc.intake.v1` + IndexedDB `smc-intake/files`) and the Knowledge Base ledger is machine-local
  (`D:\SMC Knowledge Base\intake\submissions.json`, gitignored, `submissions: []` today, status file present). There is
  no server-side intake store in this repository and none was added: M6 was not expanded.
- **Definition of done** — `npm run validate` PASS (0 errors, 1 known warning), `npm run test:websites` 57 checks,
  `npm run test:modules` 32 checks, `screenshots/tmp/cdp-m9.mjs` **73 checks** (desktop + phone; five screenshots
  reviewed: `m9-websites-top.png`, `m9-websites-matrix.png`, `m9-websites-detail.png`, `m9-websites-mobile.png`,
  `m9-websites-detail-mobile.png`).
- **Live verification (commit `04e0069`, 2026-12-28)** — `screenshots/tmp/live-m9.mjs` drove the deployed site at
  https://kevincreedycars-debug.github.io/search-marketing-chain/ over CDP: **ALL CHECKS PASSED (43 checks)**. The
  live `index.html` serves "Milestone 9 · Website registry"; all 12 M9 files (the four new modules, the two data files
  and the six edited ones) are byte-identical to the commit; the landing route is still `#/architecture` with 9 layers,
  47 modules and the legend `34 Live | 9 Local only | 1 Paused | 3 Planned`; 24 nav links; `#/websites` active with the
  digest `2 portfolios | 3 websites · 3 synthetic | Storage: Synthetic committed registry | 10 connectors · 0 tested |
  0 connected sources | 0 of 36 module-site pairs eligible | 10 integration interfaces · 1 implemented`; three synthetic
  cards (readiness "Not ready to audit"), portfolio filter to 1 and back; a 10-row availability matrix with 0 connected
  cells and a 12-row eligibility matrix with 0 eligible pairs; 10 untested connector contracts that start collapsed and
  open on click; a website added on the live site becomes `1 in this browser` (localStorage only) and a duplicate
  domain is refused; the `web-northwind-gear` detail view lists 8 connections, 12 modules, 9 outstanding requirements,
  no controls (synthetic read-only) and "No audit or change has been recorded"; 0px overflow at 390px with a 44px Add
  button; no console errors. Screenshots: `live-m9-websites.png`, `live-m9-websites-detail.png`,
  `live-m9-websites-mobile.png`. Report: `screenshots/tmp/live-m9-run.txt`.
- **Not done, by design** — no connector is connected or tested (`0 tested`, `0 connected sources`); no audit, ranking
  factor, performance figure or recommendation was invented; the private backend stays unavailable; nothing crawls,
  connects or changes a website; no new account or paid service.

### Milestone 8 — the optimisation-module framework and the Optimisation Modules dashboard (complete, 2026-12-28)

- Trigger: the owner asked for the optimisation-module framework — every optimisation module defined once against one
  standard interface (what it rests on, what data it needs, how it audits, what it recommends, how a change is
  implemented and verified, how the outcome is measured) — and a dashboard destination that shows the modules, what
  stands between each one and running, and the integration interfaces they depend on.
- **`data/optimisation-modules.json` (new)** — `smc.optimisation-modules.v1`: `interface[]` (the 15-field contract:
  `id`, `name`, `stage`, `categoryId`, `priority`, `dependsOn`, `dataRequirements`, `nodeIds`, `auditLogic`,
  `recommendations`, `implementation`, `verification`, `performance`, `maturity`, `lastReviewed`, each with its label,
  kind, required flag and note), `integrations[]` (**9** interfaces — website portfolio, CMS, Google Search Console,
  GA4 and the rest — every one a **placeholder**) and `modules[]` (**12** modules, `mod-<slug>`,
  `mod-technical-accessibility` first).
- **`assets/js/module-rules.js` (new, 347 lines)** — the pure rules: `MODULE_SCHEMA`, the id patterns,
  `MODULE_MATURITY` / `OPERATIONAL_MATURITY`, `INTEGRATION_STATES` / `_GROUPS`, `IMPLEMENTATION_MODES`,
  `PLAN_STATES`, `MODULE_IDENTITY_FIELDS`, `FORBIDDEN_FIELDS`, `priorityOrder`, `integrationIndex`,
  `dependencyProblems` (unknown, self, cycle — each cycle reported once from a stable start), `planModules`,
  `evidenceReading`, the label/badge maps and `moduleIntegrationStates`. Imported by the validator, the unit checks
  and the view, so the three cannot disagree.
- **`assets/js/optimisation-modules.js` (new, 420 lines)** — `#/optimisation-modules`: the digest header (derived
  counts plus Expand all / Collapse all), the orchestration plan (one `.record.record-collected.opt-card` per module
  in plan order, with its state badge, maturity badge, priority, step, stage name, **human category name**,
  review date, the derived evidence reading and blocker chips spelled out in words), the integration interfaces
  (`.source-row.opt-integration`: state badge, group, mode, "Needed by n modules", purpose, the recorded limitation
  and the using modules) and the module interface (`.source-row.opt-interface`, 15 rows). Delegated listeners with an
  `AbortController`; `destroyOptimisationModulesView()` on route change; node references are deep-link chips.
- **`assets/js/app.js`** — `MODULES_DEST = 'optimisation-modules'`; the branch renders the view and registers the
  teardown; the map is still the default route (`DEFAULT_DEST`).
- **`index.html` / `assets/css/app.css`** — the nav link under the optimisation group (**23** destinations), the
  version chip "Milestone 8 · Optimisation modules", and the `.opt-*` rules on the existing graphite surfaces (no new
  palette; state and maturity badges reuse the existing `.badge-*` classes so nothing is conveyed by colour alone).
- **`scripts/validate-data.mjs`** — the M8 validators: top-level and per-module key allow-lists, the 15-field
  interface parity with `MODULE_IDENTITY_FIELDS`, integration shape (`int-<slug>`, group, mode, state, purpose, note),
  `implementedBy` must be a file that exists in this repository and a placeholder may not name one, `dependsOn`
  unknown/self/cycle detection, `dataRequirements` against the registered interfaces, `stage` / `categoryId`
  cross-checks against `master-optimisation`, maturity-versus-placeholder (an operational maturity on a module that
  needs a placeholder is an **error**), the plan totals (`executable > 0` while every interface is a placeholder is an
  error) and the forbidden fields.
- **`scripts/test-module-rules.mjs` (new, 147 lines)** — `npm run test:modules`, 32 checks over the rules and the
  committed registry.
- Verification: `npm run validate` PASS (158 nodes, 6 chains, 26 sources, 0 errors, 1 known warning);
  `npm run test:modules` → ALL CHECKS PASSED (32 checks); `screenshots/tmp/cdp-m8.mjs` → **ALL CHECKS PASSED (42
  checks)** in a headless Edge: the route, the title and chip, 23 nav links with the destination active, 12 cards in
  plan order, per-card `data-state` parity with `planModules`, the digest chips ("12 modules in the plan | 12 planned
  | 1 awaiting data | 11 waiting on a dependency | 0 executable | 9 integration interfaces · 0 implemented"), no
  confirmed badge on a planned module, blocker chips as words, 9 integration rows all placeholder, 15 interface
  fields, expand/collapse and Expand all / Collapse all, a node deep link, teardown on the next route, the
  architecture map still rendering 9 stages afterwards, reduced motion, no old-acronym brand text, nothing written to
  `localStorage`, 390px phone (0 overflow, ≥40px toggles) and no console errors. Screenshots
  `m8-modules-{top,expanded,mobile}.png`.
- **Live verification (commit `cd846a2`, pushed to `main`, 2026-12-28):** `screenshots/tmp/live-m8.mjs` →
  **ALL CHECKS PASSED (32 checks)** against `https://kevincreedycars-debug.github.io/search-marketing-chain/`. The
  deployed `index.html` serves "Milestone 8 · Optimisation modules" and all seven M8 files (`index.html`,
  `assets/css/app.css`, `assets/js/app.js`, `assets/js/data.js`, `assets/js/module-rules.js`,
  `assets/js/optimisation-modules.js`, `data/optimisation-modules.json`) are byte-identical to the commit. In a
  headless Edge on the live site: the landing route is still `#/architecture` with 9 layers, the sidebar lists 23
  destinations, `#/optimisation-modules` is the active destination, 12 cards render in plan order with `data-state`
  parity against `planModules`, the digest reads "12 modules in the plan | 12 planned | 1 awaiting data | 11 waiting
  on a dependency | 0 executable | 9 integration interfaces · 0 implemented", no planned module carries a confirmed
  badge, no card is `ready`, 54 blocker chips read as words, 9 integration rows are all `placeholder`, 15 interface
  fields, definitions start collapsed, a module opens, Expand all / Collapse all work, a node deep link opens
  `moc-technical-accessibility-robots-audit` in `master-optimisation` and tears the view down, the platform map
  still renders afterwards, 0px horizontal overflow at 390px with ≥40px toggles, and no console errors. Report
  `screenshots/tmp/live-m8-run.txt` (every line prefixed `PASS`), screenshots `live-m8-modules{,-mobile}.png`.
- Decisions: `docs/DECISIONS.md` D-027 (the standard interface, implemented-versus-placeholder, maturity ≠ evidence
  confidence, the human category chip). Nothing written to a chain, a node, an evidence record or
  `research-register.json`; Milestone 2 stays paused.

### Milestone 7 — the Search Marketing Engine and the architecture map (complete, 2026-12-27)

- Trigger: the owner asked for the platform to be renamed the **Search Marketing Engine** and for an animated,
  cyberpunk-flavoured architecture overview as the first screen — what the platform is made of, in the order a
  signal travels through it.
- **`assets/js/architecture.js` (new, 723 lines)** — nine stage builders composed by `buildStages(now)` into nine
  layers and **45 modules**, each with a name, a summary, chips/facts read from the loaded data and a maturity
  derived from what backs it (`32 Live | 7 Local only | 1 Paused | 5 Planned`). `drawLinks` / `scheduleLinks` draw a
  rail per layer plus the travelling-light flows; `renderArchitectureView` / `destroyArchitectureView` mount and
  tear down.
- **Honesty is structural**: a planned or paused module carries `chips: []`, and a layer whose modules are all
  non-operational (`data-operational="0"` — the feedback layer) draws no flow at all.
- **`assets/js/app.js`**: `ARCH_DEST = 'architecture'` is `DEFAULT_DEST`; the map renders before the intake and
  chain branches, the view is destroyed on every route change, an unknown route falls back to the map while a
  chain whose file failed to load keeps its own message.
- **`index.html` / `assets/css/app.css` / copy**: the rebrand (title, description, brand, sub-line, title suffix),
  a Platform nav group with `#/architecture` first (**22** sidebar destinations), the chip "Milestone 7 · Platform
  map", the M7 CSS block (no new palette), and the old acronym removed from the user-facing intake/experiment
  strings. Storage keys, record ids, prefixes and routes unchanged (`docs/DECISIONS.md` D-025, D-026).
- **Fixed**: `Date.now()` (a number) passed to `sourceHealth` / `healthDigest` / `reReviewSchedule` — the view threw
  `now.getTime is not a function` and rendered empty; both call sites now pass `new Date()`. A chip printed on a
  paused module.
- **Verification**: `npm run validate` PASS (0 errors, 1 known warning); `screenshots/tmp/cdp-m7.mjs` → ALL CHECKS
  PASSED (42 checks); commit `dfc9193` pushed; `screenshots/tmp/live-m7.mjs` → ALL CHECKS PASSED (25 checks) against
  the deployed Pages URL. No data, evidence, node status, register or chain file touched; Milestone 2 stays paused.

### Milestone 6 — Research intake and experiment management (complete, 2026-12-27)

- Trigger: the owner asked for a quick, private "+ Add Research" journey covering every kind of research they
  collect, a permanent id / date / source type / processing status per submission, the infrastructure for a later
  analysis to classify a finding without promoting it, a dedicated SEO Experiment Register, and a durable private
  store the Knowledge Base and future research sessions can read — with no paid service, no Astra call and nothing
  private on the public Pages site.
- **`+ Add Research` in the top bar on every screen** (`#addResearchBtn`, `assets/js/research-intake.js`): one
  dialog, five tabs (Links, Paste text, Upload, Note, Experiment). Single and multiple URLs, X posts and threads and
  Substack articles typed from the host, PDF/DOCX/TXT/Markdown/image uploads, pasted text with an optional source
  link, personal notes and proposed SEO experiments. The type is assigned, never typed; every submission gets a
  permanent `sub-YYYYMMDD-xxxx` id, its submission date and the status `Submitted`. Escape closes, focus returns to
  the trigger, and on phones the dialog docks as a bottom sheet with the button shortened to "+ Add".
- **`assets/js/intake-rules.js`** holds the pure rules once (eleven source types, six statuses
  `submitted` / `processing` / `awaiting-analysis` / `analysed` / `integrated` / `blocked`, five outcome
  classifications, `canonicalUrl`, `fingerprint`, `sourceTypeFor`, `nextSubmissionId`, `dedupeKey`,
  `validateSubmission`, `validateExperiment`, bundle build/parse, the merge rule). The Knowledge Base imports the
  same file, so the browser and the ingest can never disagree about what a submission is.
- **`assets/js/intake-store.js`** keeps the record in `localStorage smc.intake.v1` and the uploaded bytes in
  IndexedDB `smc-intake/files` (with a sha256), offers them to the loopback bridge, merges the status the
  Knowledge Base reports back, and exports/imports the bundle that carries the file bytes.
- **`#/research-intake`**: status counters, `aria-pressed` filters, one card per submission (type, date, delivery,
  processing chips), the finding classification select, the node reference field and the finding textarea, plus
  Deliver / Add pasted content instead / Mark blocked / Delete. `Blocked` is the only status the browser sets.
- **`#/seo-experiments`**: the SEO Experiment Register over `data/research/seo-experiments.json`
  (`smc.seo-experiments.v1`, `exp-<slug>`, 0 records) — read-only, filtered by status, node references as deep
  links — plus the intake's experiment proposals listed separately. The dashboard never creates, schedules or
  launches a test; `scripts/validate-data.mjs` enforces the shape and refuses `promoted` / `evidenceId`.
- **Knowledge Base** (`D:\SMC Knowledge Base`, local only): `scripts/intake-server.mjs` (loopback bridge on
  `127.0.0.1:8788`, writes bundles into `intake/incoming/` only), `scripts/intake.mjs` (`status`, `show <id>`,
  `ingest [--apply]`: validate with the SMC rules, store the bytes, extract text with MuPDF for PDF and
  `node:zlib` for DOCX, dedupe against the ledger and `smc_records.url`, index `intake_submissions` /
  `intake_chunks` / `intake_fts`, prune rows the ledger dropped), the three additive tables in
  `scripts/lib/schema.sql`, `intake/` allowed and gitignored, and nine intake checks in `validate-kb.mjs`.
- Verification: `npm run validate` PASS (158 nodes, 719 records, 11 tasks, 0 experiments, 1 known warning);
  `screenshots/tmp/test-intake-rules.mjs` 46 checks; `screenshots/tmp/cdp-m6.mjs` → **ALL CHECKS PASSED (56
  checks)** over the real journey (URL, X post, Substack article, pasted text, note, PDF 149 words, DOCX 69 words,
  screenshot stored only, experiment proposal → bridge → ingest → status round trip), the untouched chain and task
  views, 0px overflow at 390px and no console errors. KB `validate-kb.mjs` → 62 checks with the intake tables
  present; the nine test submissions were then removed so the owner's intake starts empty.
- Decisions: `docs/DECISIONS.md` D-023 (the loopback bridge, the submission rules, the Google Drive investigation)
  and D-024 (the register is owner-committed; nothing is launched). Mandates: `AGENTS.md` (M6), `.clinerules/10`,
  `.clinerules/20`, KB `README.md` and `docs/KB-ARCHITECTURE.md` §12.
- Commits: **`b3a46af`** (the milestone) and **`904fd71`** (every bridge call bounded by a race, so a blocked
  loopback request can never leave the dialog on "Checking…"). Live verification (2026-12-27,
  `screenshots/tmp/live-m6.mjs`): **22 checks, ALL CHECKS PASSED** against the Pages URL — the nine M6 files match
  the commit byte for byte, "+ Add Research" opens the dialog, the bridge reads as not running on Pages, a note
  submitted live stays in that browser and nothing reached the Knowledge Base, both new views render, `#/google-seo`
  is unchanged at 37 nodes, 0px overflow at 390px, no console errors.

### Milestone 5 — Research Intelligence Automation

#### KB1 — Local Knowledge Base over the read-only vault (complete, 2026-12-27)

- Trigger: Astra approved the architecture proposed in `docs/AUDIT-GOOGLE-ALGO-WIKI.md` and assigned the build.
- **Workspace:** `D:\SMC Knowledge Base` — a separate local repository with **no remote**; `kb/`, `out/` and
  `packets/` are gitignored, so no database, matrix, packet or extract is committed anywhere. The vault
  (`D:\google-algo-wiki`) stays read-only and nothing from it is copied into this public repository.
- **Index (`kb/smc-kb.sqlite`, 61 MB, `smc.local-kb.schema.v1`):** built by `scripts/build-index.mjs` in ~30 s from
  Node's built-in `node:sqlite` with FTS5. Six archived hexdoc versions (8,317 module rows / 44,009 attribute rows),
  category counts, five version diffs, six tarballs with SHA-256, 18 wiki pages + 1 reference + 2 analysis, 6 root
  documents, 17 raw captures (9 PDF inventoried without text extraction at KB1 — corrected in M5.5 / D-022:
  MuPDF reads all nine),
  966 page chunks, authority tags parsed from `SCHEMA.md`, 3,241 wikilink references (162 resolved), 247 field
  citations, and the SMC side (6 chains / 158 nodes, 25 evidence records, 713 repository records, 26 sources,
  5 tasks). `kb/manifest.json` hashes all **11,039 vault files** (69.5 MB) so drift is detectable without a write.
- **Search CLI (`scripts/search.mjs`):** `field`, `desc`, `module`, `category`, `page`, `tags`, `cite`, `record`,
  `node`, `versions`, `diffs`, `sql` — exact identifiers, descriptions, categories, versions, pages, records.
- **Connection to the Google SEO chain (`scripts/coverage-matrix.mjs`):** all **16 categories / 37 nodes** mapped
  to `node_links`: 173 exact leak-attribute links, 246 module links, 44 vault pages, 27 raw captures, 17 patent and
  14 court links, 21 contradictions, 51 evidence links, 96 gaps. `exact` = leaked identifier, `semantic` =
  description/prose match only — neither is evidence, and no node status changed.
- **Research packets (`scripts/make-packet.mjs`):** one `smc.evidence-packet.v1` packet per category (16), 21–45 KB
  JSON and 2.2–3.2k words Markdown each, containing the objective, the SMC claims and evidence, the extracts with
  provenance, the exact queries, the contradictions, the gaps, and three self-contained prompts (analysis,
  critical review, adjudication). The first packet is **Content Quality** (`packets/google-seo/gseo-quality.packet.*`).
- **Evidence gaps (`scripts/evidence-gaps.mjs`):** 64 prioritised retrieval targets (30 patent searches, 32 DOJ
  court targets, 2 local-vault vocabularies) with existing related records listed so nothing is collected twice;
  no network code, and the patent source's cooldown is written into the output.
- **Task automation (`scripts/tasks.mjs`):** candidate tasks from the gaps with `nextTaskId` from this
  repository's own `assets/js/task-rules.js`, copyable Astra prompts, packet links in `details.nextStep`, and a
  validated import (`validateTaskRecord` + `validate-data.mjs`, rollback on failure). The round trip was proven
  against the real task file (11 tasks, validator PASS) and then reverted, so the committed queue is unchanged.
- **Privacy:** the audit's one verbatim leaked field description was paraphrased and its PDF count corrected
  (9 PDF, 2 TXT, 6 MD); `validate-kb.mjs` fails if the phrasing returns or if any KB output appears in this repo.
- **Validation:** `npm run validate -- --drift` in the KB — **40 checks passed**.


#### Milestone 5.5 — Evidence integration and source-health monitoring (complete, 2026-12-27)

- Trigger: the KB1 delivery was accepted and Astra began Content Quality research, so the owner asked for the
  monitoring infrastructure around that work: source health, the run-log totals warning resolved properly, the
  queued research tasks activated, the vault PDFs made readable, a validated import for Astra's artefacts, and a
  Google SEO research progress view whose stages are derived from real artefacts.
- **New destinations** (sidebar 19, version chip "Milestone 5.5 · Research monitoring"):
  - `#/research-health` — `assets/js/research-monitor.js` over `assets/js/research-health.js`: source-health
    digest (26 sources: 15 connected, 1 error, 4 blocked, 1 not-configured, 5 manual), "sources that need
    attention" (the throttled Google Patents document source with its `HTTP 429` samples), the due-gate backlog
    (due now / waiting / manual), the run log against the current totals (719 records now across 9 files vs 713
    at `run-20261227T123129Z`, difference explained), the re-review schedule (158 dated nodes, 180-day window,
    30-day notice, 0 past due) and the tasks carrying a review date.
  - `#/research-progress` — `assets/js/research-progress.js` over `data/research/gseo-research-progress.json`:
    16 Google SEO categories × 5 stages, stage filter, artefact checklist per category, task and paper links,
    live node counts and a drift chip when the ledger is behind the chain. All 16 categories are at Packet ready.
- **Derived ledger** `data/research/gseo-research-progress.json` (`smc.research-progress.v1`): written only by
  `progress.mjs derive --apply` in the KB from the packets and `research/google-seo/<category>/` artefacts, with a
  backup and rollback; validated strictly by `scripts/validate-data.mjs` (fixed keys, 400-character string cap, no
  paths, stage == derived stage, node counts equal to the chain, committed task/paper ids, `integrated` backed by
  a paper or an applied change) and re-derived by `validate-kb.mjs`.
- **Run-log totals** (D-019): `totals.scope: "newest-run"`, `totals.runId`, `totals.note`, `totals.records` →
  `totals.recordsAtRun`; the old key validates with a migration warning; only a snapshot above the current total
  warns, so a hand-committed paper or task import no longer produces a warning. The validator summary prints
  `719 collector record(s) now … (713 at the newest collection run, …)`.
- **Six research tasks activated** (`tasks.mjs import --apply`): queue 5 → **11 tasks, all open**; 6 task links
  appear on the progress ledger.
- **KB import path** (`imports.mjs`, D-021): `paper --apply` merges a validated paper into
  `smc-research-papers.json` (own paper rules + validator + rollback); `adjudication` validates and keeps a
  proposal in the KB; `evidence` validates and stages a proposed record in `proposals/evidence/` with the
  nine-field record printed. Adjudication and evidence are never applied while Milestone 2 is paused.
- **PDF text** (D-022): the nine vault PDFs are text-layer files, not scans; MuPDF (PyMuPDF, local interpreter in
  `tmp/pdftools`) extracts 5–36 pages / 1.3k–13.8k words each into gitignored `kb/pdf-text/`, keyed by each PDF's
  sha256; `vaultpages.mjs` indexes that text only when the sha256 still matches; index 966 → 1,245 chunks.
- Verification: `npm run validate` PASS (0 errors, 1 known warning); `screenshots/tmp/test-m55.mjs` 36 checks;
  `screenshots/tmp/cdp-m55.mjs` → ALL CHECKS PASSED (40 checks, desktop + 390px); KB `validate-kb --drift` → 45
  checks passed; `imports.mjs` round trip proven and reverted. Decisions D-019…D-022.

#### Milestone 5.3 — SMC Research Papers workbench, triage and the tenth repository (complete, 2026-12-27)

- Trigger: the owner asked for Search Marketing Chain's own research papers to be drafted against a fixed question
  set, versioned as they are revised, and kept in the repository — as the owner's own work, committed by hand, with no
  backend and no change to the evidence rules.
- New repository: `smc-research-papers` — `dest: research-smc-papers`, nav label "SMC Research Papers",
  `recordPrefix: spap`, kinds `["paper"]`, `recordsFile: data/research/smc-research-papers.json`,
  `templatesFile: data/research/smc-paper-templates.json`, `submission: owner`, source `src-owner-smc-papers`
  (`connectionStatus: "manual"`). The records file holds 0 records on purpose. Registry: **26 sources across 10
  repositories** (16 connected, 4 blocked, 1 not-configured, 5 manual at the commit; 15 connected + 1 error after the
  throttled patents batch, see the follow-up bullet below); sidebar **17 destinations**.
- Templates (`smc.paper-templates.v1`): four principles and three templates — `tpl-evidence-review` (7 sections),
  `tpl-node-status-audit` (6), `tpl-chain-brief` (6) — with `snake_case` section ids, a label, a prompt and, for the
  required sections, a `minWords` count (8–40 words).
- Paper record shape: `id: spap-<slug>`, `kind: "paper"`, `provenance: "owner-authored"`, `reviewStatus` never
  `"promoted"`, `nodeIds` naming real nodes, `details.templateId` and `details.revisions[]` numbered 1…n with
  `importedAt` and `sections[]`; every required answer of every version is re-checked against its template minimum.
  `url: null` is allowed for this repository only.
- Workbench (`assets/js/research-papers.js`, routed from `app.js` when a repository ships `templatesFile`): claim card,
  the answer form with live word-count chips, the research packet (`smc.research-packet.v1`), committed papers,
  templates, evidence triage (newest-run digest + at most five suggested records per claim, IDF-weighted wording
  overlap from `assets/js/research-triage.js`, nothing stored) and "Commit a paper" (paste a record JSON → validated by
  `assets/js/paper-templates.js` → listed as waiting to be committed). The draft persists in `localStorage`
  (`smc.papers.draft.v1`); the pending list is memory-only. **The workbench never writes the repository** — it emits
  JSON for the owner to paste into the records file and commit.
- Validation (`scripts/validate-data.mjs`): templates file (id slug, ≥ 2 sections, ≥ 1 required with `minWords`,
  required sections must declare `minWords`, `SECTION_ID`), registry/records `templatesFile` agreement, and the paper
  rules — scoped to `repo.templatesFile`, never to `kind === 'paper'`, so the 24 arXiv records are untouched.
- Owner data carried in: `data/research/algorithm-leaks.json` now holds one owner-authored record
  (`gleak-ipullrank-content-warehouse-docs`) with `src-ipullrank-algo-leak` (`manual`); the SparkToro source was not
  touched and still holds 0 records.
- Patent discovery: `discovery.maxWatch` raised 45 → 150; `run-20261227T115828Z` +49 → **94 patents**, watch 94/150;
  `run-20261227T120038Z` +0 — 52 of the 94 watched pages answered and `errors` keeps four `HTTP 429` samples.
  `research-tasks.json` revised to describe the citation path and the cap. Totals now **713 collector records**,
  713 unreviewed, 5 runs logged.
- Verification: `npm run validate` PASS (0 errors, 1 pre-existing warning); unit checks `test-papers.mjs`,
  `test-triage.mjs`, `test-paper-validate.mjs`; browser harness `screenshots/tmp/cdp-m53.mjs` → ALL CHECKS PASSED
  (workbench, packet, record JSON, import/refusal/v2 continuation, reload persistence, `#/research-papers` and
  `#/chain/google-seo` unchanged, 390px phone clean, no console errors). Details in `docs/SESSION_NOTES.md`.
- Decision: `docs/DECISIONS.md` D-015. Mandates: `AGENTS.md` (M5.3), `.clinerules/10-data-and-evidence.md`.
- Commit: **`e43f502`** (27 files, +4474/−266), pushed to `main`.
- **Live verification (commit `e43f502`, 2026-12-27, harness `screenshots/tmp/live-m53.mjs`):** the live Pages site
  serves `index.html` with the `#/research-smc-papers` nav link (9 repository links, 17 in total),
  `assets/js/research-papers.js` / `paper-templates.js` / `research-triage.js`, and
  `data/research/smc-research-papers.json` (0 records, `templatesFile` set). `smc-paper-templates.json` serves 4
  principles and the templates 7 / 6 / 6 sections; `google-patents.json` 94 records; `collection-status.json` 5 runs,
  newest `run-20261227T120038Z`, totals 26 sources / 713 records; `sources.json` 10 repositories / 26 sources.
- Not verified: the workflow-driven run (file still untracked) and the browser harness against the live URL (it ran
  locally); the first SMC paper is still to be written by the owner.
- Follow-up after the live check (2026-12-27): a third patents-only batch at a 2500 ms polite delay
  (`run-20261227T123129Z`) collected 0 records — all 94 watched pages answered `HTTP 429` — so
  `src-google-patents-document-pages` now reads `connectionStatus: "error"` with its 94 records kept, `POLITE_DELAY_MS`
  defaults to 2500 ms (overridable with `SMC_POLITE_DELAY_MS`) and `scripts/validate-data.mjs` accepts auto-collected
  records from an `error` source that has a `lastSuccessfulCheck` (`docs/DECISIONS.md` D-016).

#### Milestone 5.2 — Source expansion: Industry News, DOJ pages, patent citation discovery (code complete, 2026-12-26)

- Trigger: after M5.1 the owner asked for broader automated coverage — publisher industry news as its own repository,
  the remaining working DOJ Google case pages, and patent discovery through citations, with connection status still
  measured and the records still read-only.
- New repository `industry-news` (`dest: research-news`, nav label "Industry News", `recordPrefix: ind`, kind
  `industry-post`, `data/research/industry-news.json`, `submission: collector`): seven publisher RSS feeds, one registry
  source each (`src-sej-feed`, `src-seroundtable-feed`, `src-ahrefs-blog-feed`, `src-semrush-blog-feed`,
  `src-wordstream-blog-feed`, `src-bing-webmaster-blog`, `src-moz-blog-feed`), each with its own `idPrefix`
  (`ind-sej`, `ind-srt`, `ind-ahrefs`, `ind-semrush`, `ind-wordstream`, `ind-bing`, `ind-moz`) so ids from two feeds
  cannot collide. A record is the publisher's own headline, summary, author, categories, printed URL and date — never the
  article text; the 10 Moz `feedpress` URLs and the 30 "… appeared first on …" footers are stored as printed and
  explained in those sources' `limitations`.
- Collector (`scripts/collect-sources.mjs`): new `industryFeed` parser (RSS/Atom, `idPrefix`, digest entries skipped),
  `KIND_LIMITS.industry-post` (commentary, cannot confirm a node), patent forward-citation discovery
  (`patentForwardReferences` / `patentDocuments`): only the "Cited By" rows printed on the watched document pages are
  read, only rows whose printed assignee matches `discovery.assigneeFilter` are kept, the watch list grows up to
  `discovery.maxWatch` one generation per run, and a discovered record keeps
  `details.discoveredFrom { publicationNumber, relation, citedByAssignee }`. Measured failure is written back:
  `connectionStatus` may now be `error` (a source that used to answer stopped) or `disconnected` (never produced
  records), both requiring `consecutiveFailures >= 1` and a recorded reason.
- Registry: 13 new sources (7 feeds, `src-doj-google-case-2023`, `src-doj-google-remedies-exhibits-2020`, plus the
  status/health fields above) — **24 sources across 9 repositories** (16 connected, 4 blocked, 1 not-configured,
  3 manual). `src-google-patents-document-pages` now carries `watch[]` and
  `discovery: { relation: "forwardReferences", assigneeFilter: "Google", maxWatch: 45 }`.
- Validator (`scripts/validate-data.mjs`): accepts `error`/`disconnected` (only with `consecutiveFailures >= 1` and a
  reason in `errors`), validates `watch[]`, `discovery` and `idPrefix`, and downgrades `totals.sources` drift to a
  warning (`docs/DECISIONS.md` D-014) — `totals.sources` is a snapshot of the registry at the newest run, so registering
  a source makes it smaller until the next collect; it is only an error when larger.
- Collections: `run-20261226T214341Z` — 9 attempted, 9 connected, 0 failures, +181 records (court +86 → 407 with the
  two new DOJ sources, news +95); `run-20261226T214455Z` (`--only=src-google-patents-document-pages`) — patents 9 → 45
  (+36, all with `details.discoveredFrom`). Record totals: 663 (`algorithm-updates` 13, `google-documentation` 74,
  `algorithm-leaks` 0, `google-patents` 45, `google-court-cases` 407 — court-filing 113 / trial-exhibit 294,
  `research-papers` 24, `research-tasks` 5, `industry-news` 95 — SEJ 20, Search Engine Roundtable 15, Semrush 20,
  Ahrefs 10, WordStream 10, Bing 10, Moz 10). 95/95 industry ids unique; published range 2021-09-01 → 2026-12-25. Every
  record still `reviewStatus: "unreviewed"` with `nodeIds: []`.
- Front-end: `index.html` gains the `#/research-news` nav link (16 sidebar destinations) and the version chip now reads
  "Milestone 5 · Research automation"; `assets/js/research-repository.js` gains the `industry-post` kind label,
  `disconnected`/`error` status badges and the "Cited by &lt;publication number&gt;" chip for a discovered patent. A
  single-kind repository (Industry News) correctly renders no kind-filter buttons.
- Decision: `maxWatch` stays at **45** (no raise); the saturation is documented in that source's `limitations`
  (6 entries) so the cap is visible rather than silent.
- Verification: `npm run validate` PASS (158 nodes, 24 sources, 663 records, 3 runs, 0 errors, 1 pre-existing warning);
  browser harness `screenshots/tmp/cdp-m52.mjs` → ALL CHECKS PASSED (60 cards per page on Industry News, header
  "7 of 7 registered sources connected", all records `industry-post`, kind filter hidden, 16 nav links, nav counts
  95 / 407 / 45, all four DOJ sources listed with Connected badges, 36 "Cited by" chips, no console errors; captures
  `m52-news.png`, `m52-court.png`, `m52-patents.png`). `#/google-seo` unaffected.
- Live verification (commit `83c6940`, 2026-12-26, pushed to `main`): the live Pages site serves
  `data/research/industry-news.json` (HTTP 200, 95 records), `google-patents.json` 45 and `google-court-cases.json` 407,
  `collection-status.json` newest run `run-20261226T214455Z` with 3 runs, and `index.html` carries the
  `#/research-news` link and the "Milestone 5 · Research automation" chip.
- Not verified: the workflow-driven run — the file is still untracked, so the run log holds local runs only
  (see Blockers).

#### Milestone 5.1 — Scheduled collection and the run log (code complete, 2026-12-26)

- Trigger: the owner asked for the collector to run on a schedule, report what it did, and surface that in the
  dashboard, extending the existing collector/validator/repository views rather than rebuilding them.
- `scripts/collect-sources.mjs`: due-gating via `isDue` + `FREQUENCY_HOURS` (`--force` and `--only=<source-id>` bypass;
  a source that is not due is `skippedNotDue`, not a failure), per-source run records with outcome
  (connected / blocked / error / disconnected / check-only), record count and message, per-source health written to the
  registry (`lastRunOutcome`, `lastRunRecords`, `consecutiveFailures`), run aggregation, a `GITHUB_STEP_SUMMARY` table
  and the run log `data/research/collection-status.json` (`smc.collection-status.v1`, newest first, 30-run cap). The
  log is written only after the registry has been re-read, so a failed registry write cannot leave a misleading entry.
  `recordChanges` now compares only the `details` keys the incoming record reports and merges them, so an absent key is
  preserved instead of counted as a revision.
- `.github/workflows/collect-sources.yml`: daily `17 5 * * *` UTC plus `workflow_dispatch` (`only`, `force`,
  `dry_run`), `permissions: contents: write`, `concurrency: collect-research-sources`. `collect` job: validate →
  collect (`SMC_TRIGGER` / `SMC_RUN_URL`) → validate → commit and push the changed research files to `main`.
  `deploy` job: request a Pages build (`POST /pages/builds`), wait for the built commit, then poll the live
  `data/research/collection-status.json` until the new `runId` is served — required because commits pushed with
  `GITHUB_TOKEN` do not trigger a build and Pages here is a legacy `main` build.
- `scripts/validate-data.mjs`: per-source health fields (`RUN_OUTCOME`) and the whole run log — schema, `runId`
  format and uniqueness, timestamp ordering, count arithmetic, repository/failure consistency, `totals` against the
  newest run and `totals.sources` against the registry.
- Dashboard: `data.js` loads the run log optionally into `state.collectionStatus`; `research-repository.js` renders a
  "Collection runs" panel for the runs that concerned that repository, a "Last collected" header chip and per-source
  "last run connected" / "robots check only" / record-count / consecutive-failure chips. Repositories with no automated
  source say so in one line; no new CSS was needed.
- Verification: `npm run validate` PASS (158 nodes, 14 sources, 446 records, 1 run logged, 0 errors, 1 known warning);
  merge/refresh scratch test passes; desktop harness `screenshots/tmp/cdp-m51.mjs` → `TOTAL FAILURES: 0`; mobile harness
  `screenshots/tmp/cdp-m51-mobile.mjs` (390×844) → `TOTAL FAILURES: 0`; `#/google-seo` still 37 nodes.
- **Live verification (commit `18f7153`, 2026-12-26):** the live Pages site serves
  `data/research/collection-status.json` and the desktop harness re-run against the live URL reports
  `TOTAL FAILURES: 0` (seven repository destinations, run panel, header chip, per-source outcome chips, `#/google-seo`
  still 37 nodes / 16 categories).
- **Not verified:** the workflow itself (first dispatch, bot commit, Pages rebuild, live `runId`). The file is written
  but cannot be pushed — see Blockers.

### Milestone 4 — Research repositories (v0.5, complete, 2026-12-26)

- Trigger: the owner asked for the collected research repositories (Algorithm Updates, Google Documentation, Algorithm
  Leaks, Google Patents, Google Court Cases, Research Papers, Research Tasks) to be visible as real destinations with
  their source health, rather than existing only as files in `data/research/`.
- Data layer: `data/research/sources.json` registers 8 repositories and 14 sources (7 connected, 4 blocked,
  1 not-configured, 2 manual — status written by `scripts/collect-sources.mjs` from a real fetch, never assumed);
  seven records files hold 446 collected records (13 / 74 / 0 / 9 / 321 / 24 / 5), all `reviewStatus: "unreviewed"` and
  `nodeIds: []`; `scripts/validate-data.mjs` now validates the registry, the repository entries, every record (IDs,
  kinds, `sourceId` resolution) and the counts.
- UI: `assets/js/research-repository.js` renders the repository header (records, unreviewed, connected sources, kinds),
  the collected-records panel (description, kind limitations, kind filters, search, 60-per-page "Show more") and the
  registered-sources panel (status badge, metadata chips, note, limitations, recorded errors); `app.js` routes
  repository destinations from the registry and fills the nav counters from the record counts; `index.html` gained the
  seven nav links (sidebar now lists 15 destinations) and the "Milestone 4 · Research engine" chip.
- Read-only by construction: no control in the repository view writes to a chain, a node, `evidence.json` or the
  register; records stay pointers until Milestone 2 adjudication links them.
- Verification: `npm run validate` PASS (158 nodes, 25 evidence records, 0 errors, 1 known warning); DevTools-protocol
  desktop harness `screenshots/tmp/cdp-repo.mjs` → `TOTAL FAILURES: 0` (7 destinations: header, `aria-current`, nav
  count, source badges, zero overflow, no console errors; court cases 60 → 120 on "Show more", Trial exhibit filter
  → 224, search "Status Report" → 18, cleared → 60; `#/google-seo` still 37 nodes / 16 categories, evidence panel back
  to its idle prompt, harness pins those exact numbers); mobile harness
  `screenshots/tmp/cdp-repo-mobile.mjs` at 390×844 (2×) → `TOTAL FAILURES: 0` (no horizontal overflow, 44px filters,
  pager and drawer links, 43px search field, drawer lists the 7 repositories with counts and closes).
- Live verification (2026-12-26, commit `5f0fa09`): the live site serves `index.html`, `assets/css/app.css`,
  `assets/js/{app,data,research-repository}.js`, `data/research/sources.json` and all seven records files with SHA-256
  hashes identical to the committed blobs, and the desktop harness re-run against the live URL
  (`SMC_BASE=…`) reports `TOTAL FAILURES: 0` (captures `screenshots/tmp/live-m04b-research-*.png`). Details in
  `docs/CURRENT_STATE.md`.
- Defects found and fixed while verifying: `.record-meta .chip` inherited `white-space: nowrap` and a full source title
  pushed the meta row 105px past a 390px viewport (chips now wrap); the records panel was moved above the registered-
  sources panel; kind limitations moved from the description paragraph into a `.source-limits` list; `claimsCount`
  reads "20 claims".

### Milestone 3.3 — Mobile optimisation (v0.4, complete, 2026-12-23)

- Trigger: the owner approved the v0.3.2 desktop design and asked for the mobile experience to be improved without
  changing the desktop appearance, the research data or existing behaviour.
- Mobile navigation (`index.html`, `app.js`, `app.css` ≤1080px): the existing sticky top bar is now the permanent
  mobile navigation bar — hamburger + **Menu** label, the current section name (ellipsised `.crumb`; the tagline is
  hidden on phones), and the **Evidence** button. Both buttons are 44px tall (Menu 81×44, Evidence 99×44 on phones;
  87/105 on tablets). Menu opens the existing sidebar as a slide-out drawer (275px at 320, 300px above) which gained a
  close button beside the brand; all eight destinations stay listed at 44px each, the current one keeps
  `aria-current="page"`, and the drawer closes itself after navigation (also on scrim tap, close button or Escape).
- Mobile chain display: single column below 760px with tighter view/stage padding so nodes use the full width
  (239×44 at 320, 294 at 375, 309 at 390, 333 at 414), the emerald/amber illuminated panels, illuminated connectors
  and travelling light unchanged, node labels at 13px (12px at level 3), and no horizontal scrolling at any width.
- Evidence panel: tapping a research node (or following a node deep link) now opens the bottom sheet. `#evidence` is a
  flex column — a fixed `.sheet-bar` (grab handle, "Evidence panel", prominent **Close** at 81×44) over
  `#evidenceBody`, which scrolls independently (`overscroll-behavior: contain`) while the page behind stays put.
  Focus moves to the Close button on open and back to the bar on close.
- Mobile controls: the toolbar resolves into three rows on phones (search full width | evidence filter + zoom |
  Expand/Collapse) and two rows on tablets; the live count note only appears while a search or filter is active;
  "Expand all"/"Collapse all" shorten to "Expand"/"Collapse" below 760px through `.btn-long`/`.btn-short` spans (the
  desktop keeps a single text run, so its toolbar is pixel-identical); form fields are 16px to avoid iOS zoom-on-focus.
- Three defects found and fixed while testing mobile:
  - the evidence sheet sat *below* the scrim (`z-index` 25 vs 28), so it could not be tapped or scrolled at all — the
    sheet is now `z-index: 32` in the overlay tier;
  - `renderChainView` never cleared `has-selection`, so a selection made in one chain dimmed every node of the next
    chain to 42% — the class is cleared on every render;
  - the `prefers-reduced-motion` rule zeroed transition durations but not delays, leaving the closed sheet
    `visibility: visible` for 220ms — `transition-delay: 0s` is now included.
- Verification: `npm run validate` PASS (unchanged totals); desktop captures at 1920×1080 (`google-seo`, `bing-seo`,
  deep link) and 1366×900 (`google-seo`) are pixel-identical (0 differing pixels) to commit `a2c688d`; mobile suite
  across 320/375/390/414/768/1024/1366/1920 `TOTAL FAILURES: 0`; real-time DevTools-protocol touch suite (true
  mobile viewport, 2×, raw touch taps and drags) at 320/375/390/414/768 `TOTAL FAILURES: 0` with no console errors;
  six-chain smoke harness `TOTAL FAILURES: 0`. Screenshots reviewed at 320, 375, 390, 414 and 768.
- Live verification (commit `5695fed`, 2026-12-23): GitHub Pages serves `assets/css/app.css` (`2c73eced…`,
  42,326 bytes), `assets/js/app.js` (`3698dfc5…`, 9,526 bytes), `assets/js/chain-view.js` (`905267ce…`, 32,229 bytes)
  and `index.html` (`91455bb0…`, 7,824 bytes) byte-identical to the committed blobs, HTTP 200; the real-touch suite
  run against the live URL at 320/390/414 → `TOTAL FAILURES: 0`; live captures `live-m04-{320,390,414}-*.png`.

### Milestone 3.2 — Illuminated glass panels, v0.2 node aesthetic restored (v0.3.2, complete, 2026-12-23)

- Trigger: the owner reviewed v0.3 / v0.3.1 in a browser and did not approve the 3D box aesthetic — the v0.2
  treatment (commit `0bab68c`) read as a more subtle, illuminated neon surface.
- Change (`assets/css/app.css` only):
  - Removed the v0.3 extrusion: `.primary::before` and `.node::before` clipped-parallelogram top faces, the
    2px → 12px (1px → 8px on nodes) solid box-shadow side faces and the bevelled insets. `--face-h` and the
    top/side-only tokens (`--surface-top`, `--surface-top-2`, `--surface-mid`, `--surface-side`, `--rim-rgb`) are gone.
  - Restored the v0.2 shapes and gradients: radii `6px 13px 13px 6px` (primary) and `4px 9px 9px 4px` (nodes); body
    gradient `--surface-hi 0% → --surface-lo 58% → --surface-deep 100%` with the v0.2 12% white sheen; confirmed
    `#0A5033 / #063D28 / #04281A` (`--face-edge #39E991`), suspected `#6E4206 / #563204 / #341E03` (`#FFB347`),
    neutral `#1E262E / #141A20 / #0D1216`.
  - Depth now comes from an illuminated `rgba(var(--face-glow), 0.72)` border with a 3px left accent, a restrained
    neon glow (`0 0 26px` primary, `0 0 14px` nodes), soft drop shadows and lit-rim insets; the `::after` under-glow
    stays at the v0.2 size. Node bodies keep the v0.2 status wash over graphite (`#151C23 → #0E141A`).
  - `--depth-1/2/3` are now 6 / 4 / 3px — the small connector-anchor lift `chain-view.js` reads; no JS change needed.
- Kept from v0.3: the branching diagram, connector halos, travelling light, head dots, arrowhead sizes, node
  hierarchy and sizes, all interaction behaviour, the sidebar, topbar, evidence panel and every data file.
- Mandate updated: `AGENTS.md` ("Current design mandate (v0.3.2)"), `.clinerules/20-visual-and-ux.md` and
  `docs/DECISIONS.md` D-010.
- Verification: `npm run validate` PASS (158 nodes, 35 confirmed, 25 evidence records, 19 primary-checked); smoke
  harness across all six chains `TOTAL FAILURES: 0`; width probes 414/620/1080/1366/1920 all `widest-overflow=none`,
  `faded-count=0`; `#/bing-seo` dump 47 conn / 47 halo / 47 flow / 47 head dots / 15 arrows; scanlines confirm the
  restored emerald (`#22664A → #033120`) and amber (`#80571E → #3D2301`) gradients; before/after screenshots and 2×
  crops compared against the v0.2 crops.
- Live verification (commit `a2c688d`, 2026-12-23): GitHub Pages serves `assets/css/app.css` byte-identical to the
  committed blob (`03469de8…`, 36,492 bytes, sha256 `623d9bb6…`); live `#/bing-seo` and `#/google-seo` screenshots at
  1920×1080 are bit-identical to the local captures; live DOM 47 connectors / 47 halos / 47 flow / 47 head dots /
  15 arrows. The push required `gh auth switch --user kevincreedycars-debug` (the active gh account had reverted).

### Milestone 3.1a — Suspected amber restored to v0.2 (v0.3.1, complete, 2026-12-23)

- Trigger: human visual review of v0.3 reported the suspected nodes reading too dark/brown (front face `#4F3712` →
  `#2C1E0A`, lit top face `#CDAC7F`, rim `211,177,131`).
- Change (`assets/css/app.css` only): `[data-status="suspected"]` restored to the v0.2 amber values taken from commit
  `0bab68c` — `--surface-hi #6E4206`, `--surface-lo #563204`, `--surface-deep #341E03`, `--face-edge #FFB347`,
  `--face-glow 255,153,0`, `--on-surface #FFF4E2` — with the v0.3-only tokens mapped from them (`--surface-mid #603905`,
  `--surface-side #563204`, `--surface-top #FFB347`, `--surface-top-2 #F59E0B`, `--rim-rgb 255, 153, 0`). Suspected
  connector tone back to `#FFB347` / `rgba(255,179,71,…)` at v0.3 widths and opacities.
- Rendered result: suspected platforms `#724913 → #5C3604 → #3A2202` under a `#FDB54B` top face (v0.2 capture at the
  same scanline: `#774F1A → #382003`).
- Kept: extrusion, bevelled edges, lit top faces, `--depth-1/2/3`, illuminated connectors, travelling light, head dots,
  arrowheads, node dimensions and hierarchy, the emerald confirmed material, neutral material, sidebar/topbar/evidence
  panel and controls. No research data touched; Milestone 2 stays paused.
- Verification: `npm run validate` PASS (158 nodes, 35 confirmed, 25 evidence records, 19 primary-checked); smoke
  harness across all six chains `TOTAL FAILURES: 0`; `#/bing-seo` dump 47 conn / 47 halo / 47 flow / 47 head dots /
  15 arrows; before/after screenshots and 2× crops compared against v0.2 captures.

### Milestone 3.1 — Visual refinement v0.3 (complete, 2026-12-23)

- Scope: close the remaining gap to `docs/design-reference/dashboard-north-star.webp` without redesigning the sidebar,
  topbar, evidence panel or controls, and without touching research content. Evidence adjudication stayed paused.
- Materials: every `[data-status]` now declares a full material (lit top face `--surface-top-2` → `--surface-top`,
  front-face gradient `--surface-hi/mid/lo/deep`, extruded `--surface-side`, rim light `--rim-rgb`, glow
  `--face-glow`), calibrated against pixel scanlines of the reference image (reference emerald front face
  `#0E3823` → `#062715`, lit top face `#47685F` → `#AAD3C1`).
- Three-dimensional nodes: `.primary` gained a lit top face (`::before` parallelogram), 12px extruded right/bottom
  faces, bevelled edges, a restrained glow and a 66px slab; `.node` gained the same treatment at 6px (4px at level 3)
  with 8px (5px) extrusion and a status-tinted body. Depth tokens `--depth-1/2/3` = 12px / 8px / 5px drive both the
  CSS faces and the SVG connector anchors.
- Illuminated connections: halo layer, 2.1px core stroke (2.8px stage-to-stage, 3.2–4px active), brighter travelling
  light, filled `is-head` target dots, larger stage arrowheads, and stage connectors that land on the platform top face.
- Hierarchy: primary 66px / 16px label versus 13px nodes and 12px level-3 nodes, branch column narrowed to 372px
  (480px on ≥2200px canvases) and 40px category spacing, so the primary chain dominates the column.
- Verification: `npm run validate` PASS with unchanged research totals (158 nodes, 35 confirmed, 25 evidence records,
  19 primary-checked); smoke harness across six chains `TOTAL FAILURES: 0`; width probes 414/620/1080/1366/1920 all
  `widest-overflow=none`; top-level deep-link dumps show equal connector/halo/dot/arrow counts on google-aeo,
  claude-aeo and master-optimisation; before/after screenshots at 1920×1080 and 2560×1440 plus selected, amber,
  master, bing and 414px captures reviewed.
- Residual differences against the reference are recorded in `docs/SESSION_NOTES.md`.

### Milestone 3 — Visual redesign v0.2 (complete, 2026-12-23)

### Milestone 3 — Visual redesign v0.2 (complete, 2026-12-23)

- Target: `docs/design-reference/dashboard-north-star.webp` — a 3D vertical branching systems diagram of extruded
  graphite node bars with emerald (confirmed) and amber (suspected) status, stage bands down the left, branching
  module rows, flowing SVG connectors and a restyled contextual evidence panel.
- Data: optional `stages` metadata added to all six chain files (five conceptual bands per chain); categories, nodes,
  claims, evidence and IDs untouched. `scripts/validate-data.mjs` validates `stages` (slug IDs, unique IDs, categories
  must exist in the same chain and cannot be grouped twice). Schema note: `docs/DECISIONS.md` D-008.
- Presentation: `assets/css/app.css` retuned for the new grid at every width (`.category` 3 columns
  `minmax(160px,1.05fr) minmax(200px,1fr) auto`, 48px gap; breakpoint 1420px; wide-canvas clamps at ≥1890px and
  ≥2200px; ≤760px single column with waterfall connectors hidden); status badges retokenised.
- Behaviour: `assets/js/chain-view.js` gains stage bands and `kind: 'step'` stage connectors, a deselect toggle
  (re-click the selected node or press Escape), `clear()`/`refresh()` on the view API; `assets/js/app.js` resets the
  evidence panel and hash on deselect (`docs/DECISIONS.md` D-009).
- Verification: `npm run validate` PASS (158 nodes, 35 confirmed, 25 evidence records, 0 errors, 1 expected warning);
  interactive smoke harness across all six chains `TOTAL FAILURES: 0`; width probes at 414/620/1080 show
  `widest-overflow=none` and `faded-count=0`; connector highlighting confirmed by top-level deep-link DOM dumps;
  screenshots captured at 1366/1920/2560 and 414px.
- Residual differences against the reference are recorded in `docs/SESSION_NOTES.md` (app bar, depth of the bar
  extrusion, connector stroke weight, trailing chevrons, panel section vocabulary).

### Milestone 2 — Evidence adjudication (paused)

- Step 2 (2026-12-22): Google SEO categories 5–16 (canonicalisation, query interpretation, candidate retrieval,
  search intent, content relevance, links, authority, content quality, freshness, page experience, spam,
  presentation) adjudicated against Google Search Central documentation fetched and read that day — 26 nodes
  reviewed, 12 promoted to confirmed, 7 left suspected.
- Promoted suspected → confirmed with claims scoped to source wording: `gseo-intent-locale`, `gseo-links-anchor-text`,
  `gseo-links-internal`, `gseo-authority-site`, `gseo-authority-expertise`, `gseo-quality-originality`,
  `gseo-freshness-deserves`, `gseo-experience-cwv`, `gseo-experience-mobile`, `gseo-spam-manual`,
  `gseo-presentation-title`, `gseo-presentation-snippets`. Renamed (IDs unchanged): `gseo-intent-locale`
  ("Location, language and device context"), `gseo-links-internal` ("Internal linking and crawlable links"),
  `gseo-authority-site` ("Site-wide signals and classifiers").
- Re-verified confirmed nodes with rescoped explanations: `gseo-canonical-rel`, `gseo-canonical-hreflang`,
  `gseo-canonical-https`, `gseo-retrieval-systems` (Panda 2015, Penguin 2016, Helpful content March 2024),
  `gseo-retrieval-spambrain`, `gseo-quality-helpful-core`, `gseo-spam-policies`.
- Stayed suspected with recorded reasons: `gseo-query-understanding`, `gseo-query-language`,
  `gseo-retrieval-candidate-set`, `gseo-intent-classification`, `gseo-relevance-text-match`,
  `gseo-relevance-entities`, `gseo-freshness-recrawl`.
- Evidence register: added `ev-google-hreflang-doc`, `ev-google-title-link-doc`, `ev-google-snippets-doc`,
  `ev-google-mobile-first-doc`, `ev-google-links-doc`, `ev-google-manual-actions-doc` (all `primaryChecked: true`);
  upgraded `ev-google-helpful-content-doc` and `ev-google-page-experience-doc`; rewrote scope notes for
  `ev-google-canonical-doc`, `ev-google-ranking-systems`, `ev-google-how-search-works`, `ev-google-crawling-overview`;
  corrected two moved source URLs. Totals: 25 evidence records, 19 primary-checked; 35 confirmed / 123 suspected.
- Unsupported clause removed: the snippets guide does not state that structured data influences snippet text, so the
  claim was rescoped and the structured-data question kept open.
- Step 1 (2026-12-21): Google SEO categories 1–4 (URL discovery, crawl accessibility, rendering, indexing)
  adjudicated against Google Search Central documentation fetched and read that day — 11 nodes, all confirmed.
- Promoted suspected → confirmed with claims scoped to source wording: `gseo-discovery-sitemaps-lastmod` (renamed
  "lastmod accuracy signal", ID unchanged), `gseo-discovery-links`, `gseo-crawl-budget`, `gseo-render-queue`,
  `gseo-index-selection`; `gseo-index-noindex` additionally cites `ev-google-noindex-doc`; `gseo-discovery-sitemaps`
  re-verified unchanged against the current canonicalisation guide.
- Evidence register: added `ev-google-crawl-budget`, `ev-google-sitemaps-build`, `ev-google-noindex-doc`; upgraded
  `ev-google-sitemaps-doc` and `ev-google-how-search-works` to `primaryChecked: true`. Totals: 19 evidence records,
  10 primary-checked; 23 confirmed / 135 suspected nodes.
- Extrapolations unsupported by the sources (lastmod recrawl frequency, JavaScript indexed later than static
  content, link discovery "primarily", quality signals in index selection) removed from claims and kept as open
  questions.

### Milestone 1 — Live Proof of Concept v0.1 (complete)

- Emerald green workspace frame configured in `.vscode/settings.json`.
- Harness: `AGENTS.md`, `.clinerules/`, `docs/` memory set, `README.md`.
- Six interactive chains with provisional research categories and nodes, evidence records, relations
  (6 chains, 80 categories, 158 nodes — 18 confirmed, 140 suspected; 16 evidence records, 5 primary-checked).
- Dashboard: sidebar navigation (8 destinations), vertical 3D waterfall stage, animated connectors, node selection,
  evidence panel, confirmed/suspected filter, search, zoom, expand/collapse, related-node highlighting.
- Master Optimisation Chain: cross-engine linked actions with navigation into engine nodes.
- Research Inbox: URL capture (single/multi), dedupe, titles, notes, engine tags, statuses, edit, delete, search.
- Research Ingested: archive with retained history and restore-to-inbox, plus the committed register view.
- JSON export/import with validation and duplicate protection.
- `package.json`, `scripts/validate-data.mjs` (`npm run validate`), `docs/SESSION_NOTES.md`.
- Data corrected against the validator: four Google SEO nodes promoted to category level so child IDs follow
  `<parent-id>-<slug>`; one double-encoded em dash fixed in `data/evidence.json`.
- Git repository on `main` (first commit `708d8b6`), public GitHub repository
  `kevincreedycars-debug/search-marketing-chain`, GitHub Pages from the repository root, live URL
  https://kevincreedycars-debug.github.io/search-marketing-chain/ verified HTTP 200 with headless Microsoft Edge
  rendering of chain, master optimisation, inbox and deep-link routes.

## Remaining Work

- Milestone 10 (owner decision): **no real website has been audited.** The engine has only read the bundled fixture
  site and `https://example.com/`. The first real audit needs the owner to name a site they are allowed to crawl and
  run `npm run audit -- add` / `run` on their machine; a crawl needs no credential.
- Milestone 10 (blocked checks, each needing a capability the build does not have): **11 of 30 checks are blocked** —
  render parity, mobile parity, Core Web Vitals, index coverage, structured-data validation, content relevance,
  authority signals, date consistency, answer extraction, citation corroboration and the change record. Each states
  what it would observe; a renderer, Search Console, GA4, a schema validator, an extraction step or the private
  backend would each unblock one or more through the same registry.
- Milestone 10 (optional): the Screaming Frog import is tested on two representative fixtures (Internal: All, All
  Inlinks) only; another export layout is reported by its unrecognised headers rather than parsed.
- Milestone 10 (optional): a human visual pass over `#/website-audits` and the website detail audit panel (verified
  headlessly: 50 checks, 390×844 screenshot).
- Milestone 9 (owner decision): **no connector is connected or tested.** All 10 connectors are `untested`, every
  website connection is `not-configured` / `missing-credentials` / a recorded failure, and no website has an eligible
  module (`0 of 48 module-site pairs`). The first `read-verified` connector needs an owner-held read-only credential
  and the validation check its contract names; the dashboard cannot set `connected` (`docs/DECISIONS.md` D-028).
- Milestone 9 (owner decision): **the private backend stays unavailable.** `persistence.privateBackend` is
  `{ available: false, provider: supabase }`; enabling it needs a project, tables, row-level security, a restricted key
  and a server-side writer (the browser cannot hold a service-role key). Until then the registry is synthetic-committed
  plus the browser store `smc.websites.v1`.
- Milestone 9 (optional): a human visual pass over `#/websites` and `#/websites/<id>` at desktop and phone widths
  (verified headlessly: 73 local checks).
- Milestone 9 (optional, data): `conn-generic-crawl` notes that a renderer would be needed for the render comparison a
  module asks for; adding one is a new milestone sized change.
- Milestone 8 (open, by design): every integration interface in `data/optimisation-modules.json` is a **placeholder**
  (9 of 9), so no module is executable (`0 executable`). An interface becomes `implemented` only when something in
  this repository actually reads or writes through it and `implementedBy` names that file; until then a module stays
  at awaiting data or waiting on a dependency, and the validator refuses an operational maturity on a module that
  needs a placeholder (`docs/DECISIONS.md` D-027). A real integration (for example a Search Console reader) is a new
  milestone sized change, not a data edit.
- Milestone 8 (open, data): 12 optimisation modules are declared against the interface with `maturity: "planned"`.
  Their `auditLogic` / `recommendations` / `verification` / `performance` text is a definition for review, not a
  verified procedure — tightening any wording against the nodes a module names is a data edit with no new nodes.
- Milestone 8 (optional, only on direction): a human visual pass over `#/optimisation-modules` at desktop and phone
  widths — verified headlessly (42 checks, 390×844 screenshot) but not by eye.
- Milestone 7 (owner decision, not started): the old acronym still appears in `data/research/sources.json` (the
  repository named "SMC Research Papers" and its description), the `index.html` nav label for that destination,
  prose in `assets/js/research-papers.js` and copy in `scripts/collect-sources.mjs` / `scripts/validate-data.mjs`.
  Renaming that repository would touch its `spap` record prefix and the 24 committed records, so it stays the
  owner's call (`docs/DECISIONS.md` D-025).
- Milestone 7 (optional, only on direction): a human visual pass over the architecture map at desktop and phone
  widths — it has been verified headlessly (42 local checks, 25 live checks, 390×844 screenshots) but not by eye.
- Milestone 4/5: none blocking. The sidebar version chip now reads "Milestone 9 · Website registry" (before that
  "Milestone 8 · Optimisation modules", "Milestone 7 · Platform map", "Milestone 6 · Research intake",
  "Milestone 5.5 · Research monitoring", then "Milestone 5 · Research automation", then "Milestone 4 · Research engine").
- Milestone 5.5 (open, research): the sixteen packets are prepared and every category sits at **Packet ready** on
  `#/research-progress`; work follows the packet prompts in order (Content Quality first). Each finished artefact is
  imported with `imports.mjs` and the ledger re-derived, so the stage advances from the work, not from a typed
  value. The patent source stays in `error` and is listed under "needs attention" until a paced retry answers.
- Milestone 5.5 (optional, only on direction): the two monitoring views have been verified headlessly and at
  390×844; a human pass in a real browser at desktop and phone widths is still worth doing.
- Milestone 4 (optional, only on direction): a "Review" control on a collected record (which would open a research
  record in the Inbox) — deliberately not built, because records are read-only until adjudication exists.
- Milestone 5.2 (optional, only on direction): re-run `npm run collect` (`node scripts/collect-sources.mjs`) to refresh
  records and connection status; the four blocked sources (the two Search Engine Land leak reports, the Google Patents
  site search endpoint and the arXiv API) stay blocked until a permitted retrieval route exists, and Google Patents
  Public Data is registered but not configured.
- Milestone 5.2/5.3 (open): patent discovery is paused at **94 of `maxWatch` 150** watch entries. The last run
  (`run-20261227T120038Z`) added 0: only 52 of the 94 watched document pages answered at the fixed 900 ms polite delay
  and `errors` keeps four `HTTP 429` samples, so further generations need pacing (wait between patents-only batches)
  rather than a code change. Resume with
  `node scripts/collect-sources.mjs --only=src-google-patents-document-pages` and watch `consecutiveFailures` /
  `errors`.
- Milestone 5.3 (owner): the first paper has not been written yet — `data/research/smc-research-papers.json` holds 0
  records by design. The owner drafts in `#/research-smc-papers`, exports the record JSON and commits it (the workbench
  never writes the repository).
- Milestone 5.2 (owner): the SparkToro leak article returns 404 and stays a manual-entry source
  (`src-sparktoro-document-leak`, 0 records) until the owner submits the record through the Research Inbox.
- Milestone 4 (optional, only on direction): the mobile harness ran at 390×844 only; 320/375/414 are unverified for the
  repository views (the chain layout is already covered at those widths).
- Milestone 3.3 (optional, only on direction): the mobile branch connectors still fan from the platform's right edge
  as they do on desktop and are partly hidden behind the stacked nodes.
- Milestone 3.2 (optional, only on direction): layout differences against `docs/design-reference/dashboard-north-star.webp`
  that are deliberately kept — topbar brand mark and chain switcher (not added), leading-icon-only node rows (ours
  keeps the expand chevron), shorter panel section labels (ours keeps the repository vocabulary), left-rail bracket
  styling. Node surfaces no longer follow the reference's extruded slabs (D-010: the v0.2 aesthetic is the target).
- Milestone 2 (paused): build the Bing primary-source set and write separate ChatGPT AEO / Claude AEO chains.
- Milestone 2 (paused): start `data/research/research-register.json` with real ingested research items.
- Milestone 2 (paused): re-review the 7 suspected Google SEO nodes if Google publishes supporting documentation (query
  understanding, language/locale retrieval, candidate set construction, intent classification, textual relevance,
  entity coverage, recrawl scheduling).

## Current Files Being Modified

None committed-and-dirty. The M10 work is: the new `assets/js/audit-rules.js`, `assets/js/website-audits.js`,
`scripts/crawl.mjs`, `scripts/fixture-site.mjs`, `scripts/fixtures/test-site/` (18 pages + README),
`scripts/audit-store.mjs`, `scripts/audit.mjs`, `scripts/sf-import.mjs`, `scripts/audit-server.mjs`,
`scripts/validate-audit-demo.mjs`, `scripts/test-audit-rules.mjs`, `scripts/test-crawl-engine.mjs`,
`data/website-audit-demo.json`, and the `assets/js/app.js`, `assets/js/data.js`, `assets/js/websites.js`,
`assets/js/optimisation-modules.js`, `assets/js/architecture.js`, `assets/css/app.css`, `index.html`, `package.json`,
`.gitignore`, `scripts/validate-data.mjs`, `scripts/test-website-rules.mjs`, `data/optimisation-modules.json`,
`data/website-registry.json`, `data/website-connectors.json` changes, plus the project memory docs
(`docs/CHANGELOG.md`, `docs/SESSION_NOTES.md`, `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`,
`docs/ACTIVE_MILESTONE.md`, `docs/DECISIONS.md` D-029, `docs/NEXT_STEPS.md`, `docs/ARCHITECTURE.md`, `AGENTS.md`,
`.clinerules/10` and `.clinerules/20`). The M9 work is: the new `assets/js/website-rules.js`, `assets/js/website-store.js`,
`assets/js/websites.js`, `data/website-registry.json`, `data/website-connectors.json`,
`scripts/test-website-rules.mjs`, and the `assets/js/app.js`, `assets/js/data.js`, `assets/js/architecture.js`,
`assets/css/app.css`, `index.html`, `package.json`, `scripts/validate-data.mjs`, `data/optimisation-modules.json`
changes, plus the project memory docs (`docs/CHANGELOG.md`, `docs/SESSION_NOTES.md`, `docs/CURRENT_STATE.md`,
`docs/CURRENT_TASK.md`, `docs/ACTIVE_MILESTONE.md`, `docs/DECISIONS.md` D-028, `docs/NEXT_STEPS.md`,
`docs/ARCHITECTURE.md`, `AGENTS.md`, `.clinerules/10` and `.clinerules/20`).
The M8 work is: the new `assets/js/module-rules.js`, `assets/js/optimisation-modules.js`,
`data/optimisation-modules.json`, `scripts/test-module-rules.mjs`, and the `assets/js/app.js`, `assets/js/data.js`,
`assets/css/app.css`, `index.html`, `package.json`, `scripts/validate-data.mjs` changes, plus the project memory docs
(`docs/CHANGELOG.md`, `docs/SESSION_NOTES.md`, `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`,
`docs/ACTIVE_MILESTONE.md`, `docs/DECISIONS.md` D-027, `docs/NEXT_STEPS.md`, `AGENTS.md`, `.clinerules/10` and
`.clinerules/20`). The M7 work is in `dfc9193`: the new `assets/js/architecture.js`, the `assets/js/app.js`,
`assets/css/app.css`, `index.html`, `assets/js/intake-rules.js`, `assets/js/research-intake.js`,
`assets/js/seo-experiments.js` changes, plus the project memory docs (`docs/CHANGELOG.md`,
`docs/SESSION_NOTES.md`, `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`, `docs/ACTIVE_MILESTONE.md`,
`docs/STARTUP.md`, `docs/DECISIONS.md` D-025 / D-026). The M5.1 work is in `18f7153` (new `scripts/collect-sources.mjs` run log, `data/research/collection-status.json`,
`assets/js/research-repository.js` collection panel, `assets/js/data.js`, `scripts/validate-data.mjs`, plus the project
memory docs). The M5.2 work is in `83c6940`: `scripts/collect-sources.mjs`, `scripts/validate-data.mjs`,
`assets/js/research-repository.js`, `index.html`, `data/research/sources.json`, the new `data/research/industry-news.json`,
the regrown `google-court-cases.json` / `google-patents.json` / `collection-status.json`, and the project memory docs.
The M5.3 work is in `e43f502`: the new `assets/js/research-papers.js`, `assets/js/paper-templates.js`,
`assets/js/research-triage.js`, `data/research/smc-paper-templates.json`, `data/research/smc-research-papers.json`, the
`assets/js/app.js` / `data.js` / `app.css` / `index.html` / `scripts/validate-data.mjs` changes, the collector's patent
and leak data updates, and the project memory docs.
The one file that was untracked then, `.github/workflows/collect-sources.yml`, was published on 2026-12-31 in
`c84391a` (see Blockers). No chain file, `data/master-optimisation.json`, `data/evidence.json` or
`data/research/research-register.json` was touched. The CDP harnesses (`screenshots/tmp/cdp-m51.mjs`,
`cdp-m51-mobile.mjs`, `cdp-m52.mjs`, `cdp-m53.mjs`, `cdp-repo*.mjs`) and the `test-*.mjs` unit checks are verification
scripts, not shipped code, and `screenshots/tmp/` is gitignored.

## Blockers

- **M9: no credential and no private backend (owner decision, not a defect).** Every connector is a declared contract
  that has never been read against a live property, and `persistence.privateBackend.available` is `false`. Nothing in
  M9 is blocked from being delivered; the next step (a `read-verified` connector, or a private website store) needs the
  owner to authorise a credential of their own or a Supabase project. No account was created and no paid service used.
- **The M5.1 workflow blocker is closed (2026-12-31).** The `workflow` scope was granted, and
  `.github/workflows/collect-sources.yml` was published in `c84391a`; it runs in GitHub Actions daily at 05:17 UTC and
  on `workflow_dispatch` (`only`, `force`, `dry_run`), committing the changed research files itself and requesting the
  Pages rebuild. Its first run, `run-20261231T140605Z` (manual dispatch), added 51 records and committed them as
  `7f7464f`, the newest commit on `main`. Statements in older sections of the docs that the workflow file is not on
  GitHub or needs a login permission describe the position before that date and are superseded.
- Known permanent source failures (not blockers): Search Engine Land 403 (both leak reports), the Google Patents
  site-search endpoint (robots `Disallow: /*`), the arXiv API (blocked), the Google Patents Public Data set
  (registered, not configured) and the SparkToro leak article 404 (manual entry). The Bing Webmaster blog feed that
  was 404 before M5.2 now collects 10 records.

## Milestone 5.4 — research task engine (complete, 2026-12-27)

Delivered: `research-tasks` is a working queue. `assets/js/task-rules.js` holds the pure rules (four states,
`taskSlug`, `nextTaskId`, `dueState`, `taskTrail`, `validateTaskRecord`) and `assets/js/research-tasks.js` renders
the queue, the draft workbench and the import check at `#/research-tasks`; `app.js` routes any repository whose
registry entry declares the `task` kind there. A task carries `details.state` (`open` | `in-progress` | `answered` |
`blocked`), optional `paperId`, `dueReview`, `blockedBy` and `nextStep`. The view renders the
task → paper → claim → evidence trail from loaded data and never writes the repository; the validator refuses a
`promoted` or `auto-collected` task, resolves `paperId` across every records file and checks `blockedBy` against the
registry (`docs/DECISIONS.md` D-017). `npm run validate` PASS — 5 research tasks (5 open), 713 collector records,
26 sources across 10 repositories, 0 errors, 1 known warning.

Also delivered this session: the read-only audit of the owner's local Google leaks vault `D:\google-algo-wiki`
(`docs/AUDIT-GOOGLE-ALGO-WIKI.md`) with the recommended architecture for a local SMC Knowledge Base and per-category
evidence packets. Nothing was copied out of the vault and no integration code was written; the proposal awaits
Astra's decision.

## Research programme R1 — packets on the PDF-aware index, provenance validated, Content Quality handoff (complete, 2026-12-27)

Infrastructure is finished (M5.1 → M5.5 all delivered); this is the first session of the research programme and it
started no new milestone. Work was done in the Knowledge Base (`D:\SMC Knowledge Base`, commit `0d6cd0a`, local
only) plus one data refresh here:

- **All 16 packets regenerated** on the rebuilt index (`builtAt` `2026-12-27T15:31:09Z`, 1,245 chunks, 279 from the
  nine vault PDFs) and the refreshed matrix (`npm run matrix` → 703 `node_links`; raw captures 27 → 57, 40 of them
  PDF text line ranges; contradictions 21 → 11; gaps 96 → 90). `npm run gaps` re-run (64 targets, cooldown
  recorded).
- **Coverage bug fixed**: `make-packet.mjs` read the evidence links under the wrong key, so no packet had ever
  shown a node's existing SMC evidence records; 51 evidence extracts now appear (3 in Content Quality).
- **PDF text in the packets**: 27 PDF extracts across 13 packets (0 before), with `provenance.vaultPdfText` and a
  `coverage` block in the schema and a coverage line in the Markdown.
- **Provenance and coverage validated** by `validate-kb.mjs` — 45 → **52 checks (53 with `--drift`)**: built from
  the current index, node matches the chain, all 37 Google SEO nodes covered exactly once, 370 extracts each
  traceable to an index row and naming its query, extracts inside the matrix, PDF text quoted, Markdown agrees
  with the JSON.
- **Ledger refreshed** here: `data/research/gseo-research-progress.json` re-derived (packet words 2,453–3,732;
  16 categories at `packet-ready`, 6 task links, 0 papers) — the only data change in this repository.
- **Content Quality handoff for Astra**: `D:\SMC Knowledge Base\out\google-seo-astra-gseo-quality.md` (918 words),
  written by the new `make-packet.mjs --astra`, beside the packet
  `packets/google-seo/gseo-quality.packet.{json,md}`.
- **Live verification**: `#/research-health` and `#/research-progress` driven over the Chrome DevTools Protocol
  against the deployed Pages URL, with the refreshed ledger served (details in `docs/SESSION_NOTES.md`).

## Next Immediate Action

**Milestone 10 is delivered, pushed and live-verified; the audit engine runs on this machine.** The next action is an
**owner decision**, not more code: name the first real website the owner is allowed to crawl, so the engine can audit
it for real. Concretely, in order:

1. **Audit the first real website.** On the owner's machine:
   `npm run audit -- add --id web-name --name "Name" --domain example.co.uk --base https://example.co.uk/` then
   `npm run audit -- run --website web-name` and `npm run audit -- report --website web-name`. The result stays in the
   private local store; `npm run audit:serve` with the dashboard on `http://localhost:4173` shows it on
   `#/website-audits`. A crawl needs no credential — the owner's explicit approval of the target is the only gate.
2. **Optional, each unblocking more checks through the same registry, none required to start:**
   - a **JavaScript renderer** step for the crawl → unblocks render parity and mobile parity;
   - **Search Console** (read-only, owner-held) → unblocks index coverage; **GA4** → Core Web Vitals and outcome data;
   - a **structured-data validator** and a **passage-extraction step** → unblock those two checks;
   - the **private backend** (Supabase project, tables, row-level security, restricted key, and a server or edge
     function for any write) → the store interface already exists (`STORE_INTERFACE`), so nothing in the engine changes.
3. **Screaming Frog exports** can be audited now: `npm run audit -- import-sf --website <id> --internal
   internal-all.csv [--links all-inlinks.csv]`. Only the Internal: All and All Inlinks layouts are tested.
4. **Milestone 11 was delivered on 2026-12-28** (see above); Milestone 12 is not started. Await the owner's direction;
   do not resume Astra research or Milestone 2 (evidence adjudication) without an explicit instruction.

Owner items carried, unchanged and blocking nothing: the patent throttle (wait hours before another
`node scripts/collect-sources.mjs --only=src-google-patents-document-pages`, raise `SMC_POLITE_DELAY_MS` if it still
throttles); the SparkToro leak record (article 404, source stays manual); the first SMC paper (the owner commits it or
imports it with `imports.mjs paper --apply`); a human visual pass over `#/websites`, `#/website-audits` and the two
monitoring views. Milestone 2 (evidence adjudication) stays paused: an adjudication proposal is kept and shown, never
applied.

## Last Updated

2027-01-01
