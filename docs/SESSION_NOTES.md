# SESSION NOTES

## 2027-01-01 — TASK-0002 (hub connection) and TASK-0008: the operating model written down

### Recovered position

`main` was at `7f7464fe4b6c177bc8932ae1598b6f616b7efa85` when the session started ("Collect research sources
(workflow_dispatch, 2026-12-31)", 2026-12-31T14:11:26Z), in sync with `origin/main` after `git fetch origin` and
`git status -sb`. While this session worked, the first **scheduled** collection run landed on its own, and
`git pull --ff-only` fast-forwarded to **`e3d6049b62367ace73ecebe29e8c4b9af4ed7d75`** ("Collect research sources
(schedule, 2027-01-01)", 2027-01-01T13:45:45Z) — the HEAD recorded here. The daily collection workflow
`.github/workflows/collect-sources.yml` is published (`c84391a`, 2026-12-31T13:59:52Z); its first run, the manual
dispatch `run-20261231T140605Z`, committed 51 records as `7f7464f`, and the scheduled run `run-20270101T134541Z`
added 5 records (9 sources connected, 1 failed, 7 not due). The run log holds 8 runs. The working tree is **not**
clean: an uncommitted performance prototype (`package.json` and
`scripts/validate-data.mjs` modified; `assets/js/performance-rules.js`, `data/performance-demo.json`,
`data/performance-registry.json`, `scripts/build-performance-demo.mjs`, `scripts/performance-import.mjs`,
`scripts/test-performance-rules.mjs`, `scripts/fixtures/performance/` and `perf-readings.txt` untracked). It was left
exactly as found: not stashed, discarded, reset or committed.

### Done

- **TASK-0002 — connected to the owner's private communication hub.** Read its configuration, project state, task
  queue, decisions, agent status, messages, change log and handover; acknowledged the unread message addressed to this
  agent before working; replied with the branch, HEAD, working-tree state, the validator and suite results and the five
  differences found; updated the agent status row and added a handover row; set the task to `In review` for Claude.
- **Validation** (run with the uncommitted performance work in the tree, so it is not the committed validator):
  `npm run validate` PASS (0 errors, 1 known warning); `test:modules` 32, `test:websites` 58, `test:audit` 43,
  `test:crawl` 71, `test:changes` 73, `test:lifecycle` 47, `test:bridge` 12 — 336 checks, all passing.
  `test:performance` was not run: it belongs to the uncommitted work.
- **TASK-0008 — the operating model** (`docs/DECISIONS.md` D-032): in `AGENTS.md` the role table now names Dan as
  owner and strategic decision-maker and Claude as research lead (the responsibilities earlier documents list for
  Astra; the implementation-agent row is unchanged and one line says older mentions of Astra are historical), and a
  **Communication hub** section plus the session sequence state the start-of-session check of the hub's inbox and tasks
  (acknowledge before working) and the end-of-session record of the commit SHA, task status, agent status and handover.
  `.clinerules/00-session-workflow.md` carries the same rules for every session. The hub is private and its client is
  kept outside the repository: no link, spreadsheet ID or path is written here.
- **Stale workflow statements corrected** in `AGENTS.md`, `README.md` (§ Automated collection),
  `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`, `docs/ACTIVE_MILESTONE.md`, `docs/NEXT_STEPS.md`,
  `docs/CHANGELOG.md` and this file: the collection workflow was published on 2026-12-31 in `c84391a` and runs daily at
  05:17 UTC, so the `workflow` scope blocker is closed. Statements inside older milestone and session entries keep the
  wording of their date as history.
- Committed and pushed as **`7ad3d46129ba6f940306f28c3f9f7b22e752b3f0`** (ten documentation files, staged by name;
  the uncommitted performance work was not staged), and confirmed with `git status -sb`. A short follow-up commit
  records this SHA and the first scheduled run in these notes.

### Gotchas

- Two hub writes run in parallel race on the read-back verification (`does not match what was written`). Run hub
  updates strictly one at a time and re-read the row before retrying.
- `git log` without `--no-pager` hangs the PowerShell terminal here; use `git --no-pager`.
- PowerShell `Set-Content` mangles UTF-8, so these documents were edited with the editor tool, never rewritten by shell.

### Not touched

- No chain, node `status`, evidence record, `research-register.json` entry, task, paper, experiment, data file or
  dashboard view; no dashboard coordination feature; no automatic dispatch; no paid service and no new dependency.
  Milestone 2 stays paused and Milestone 12 was not started.

### Open items

- Carried, unchanged: the first real target domain for an audit; a certified connector read test; the first SMC paper;
  a human visual pass over `#/websites`, `#/website-audits` and the two monitoring views; the patent throttle. The
  `workflow` scope item is closed (2026-12-31).
- The older milestone and session entries in `docs/ACTIVE_MILESTONE.md`, `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`
  and `docs/NEXT_STEPS.md` still describe the state of their own date; the dated position note at the top of
  `docs/ACTIVE_MILESTONE.md` and the newest sections of the other files are the live summary.

## 2026-12-28 — Milestone 11: the controlled implementation, approval and verification engine

### What was done

- Read the M10 rules again before adding any write path, and changed them (D-031): every check now declares a
  `judgement` and a `scope`, a failed observation or recommendation is reported as `observed`, an intent-declared
  noindex or robots disallow is counted as intended, and an incomplete crawl can neither pass nor resolve a task.
  `ENGINE_VERSION smc-audit/1.1`; ten checks bumped to `version: 2`; the demo record was regenerated.
- Built the change lifecycle: `assets/js/change-rules.js` (rules), `scripts/exec-adapters.mjs` +
  `data/execution-adapters.json` (one implemented adapter, four planned boundaries), `scripts/change-engine.mjs`
  (orchestration), `scripts/change.mjs` (CLI), `scripts/change-server.mjs` (loopback control bridge, 127.0.0.1:8790),
  the `smc.audit-store.v2` tables in `scripts/audit-store.mjs`, and the changes panel in `assets/js/website-audits.js`.
- Proved the whole path on a writable copy of the fixture site: `npm run test:lifecycle` (47 checks) — approve, real
  file edit, re-crawl, verify, task resolved; unapproved, rejected, stale and duplicate executions refused; a change
  that does not resolve its issue recorded as `verification-failed` and rolled back with the rollback verified; an
  incomplete verification crawl recorded as incomplete and never a success.
- Proved the local dashboard path in a real browser: `cdp-m11-control.mjs` (13 checks) — approve and execute from the
  page through the control bridge, the task resolving, a rejected proposal losing its execute button.
- The committed demonstration record now carries a five-proposal synthetic change lifecycle; the architecture map has
  an eleventh layer (58 modules across 11 layers); the version chip reads "Milestone 11 · Controlled change engine".

### Gotchas found and fixed

- `stateAtCreation` was first written with the whole hash map, which made every proposal stale after any change to any
  page. It now holds only the resource and the affected URL.
- "Unintended change" detection compared against the crawl the proposal was written from; it now compares against the
  newest crawl before the change, so an earlier verified change is not blamed on the next one.
- A "pass" is not a "resolution" for a link: a link moved from one broken target to another is a failed verification.
  `resolves.how` (`page` or `link`) decides which evidence the comparison reads.
- The demo snapshot carried an empty `changes` block from the private-store shape, which shadowed the synthetic
  lifecycle; `withChanges` now prefers `auditDoc.changes` for the demonstration and the demo doc drops the empty block.
- A key called `checkPassed` tripped the shared credential-key guard (`pass`): renamed to `checkResolved`.

### Open owner items

- The first real target domain for an audit (a crawl needs no credential; the owner's approval is the only gate).
- Certifying a credential/read test for a CMS connector, or authorising a WordPress/Shopify adapter implementation,
  before any adapter other than the local static site can exist.
- Accepting or rejecting the demonstration proposals on Pages is not possible by design: the public page is read-only.
- `.github/workflows/collect-sources.yml` is still untracked (needs the `workflow` scope).



Temporary handoff memory — the newest session entry comes first and earlier entries are kept below it as history.
Authoritative state lives in `docs/CURRENT_STATE.md` and `docs/ACTIVE_MILESTONE.md`.

## 2026-12-28 — Milestone 10: the Operational Website Audit Engine and Task Generation

### Recovered position

`main` at `f3790b7` (M9 live-verified), clean tree apart from the deliberately untracked
`.github/workflows/collect-sources.yml`. Task: Milestone 10 as directed — genuine operational functionality, no
framework-only milestone.

### Done

- **`assets/js/audit-rules.js` (new)** — 30 checks across all 12 modules (19 implemented, 11 blocked with the
  capability named), `evaluateChecks`, `findingSummary`, `checkCoverage`, `priorityOf`, `buildTasks` / `orderTasks` /
  `taskSummary`, labels and badges. A blocked check never passes or fails; a throwing check returns insufficient data.
- **`scripts/crawl.mjs` (new)** — the local read-only crawler: robots.txt parse + match, sitemaps (index one level),
  HTML observation reader, `crawlSite` with `maxPages` / `maxDepth` / `pathPrefix` / delay / redirect chains /
  response timing / `renderStatus: "not-rendered"`.
- **`scripts/fixture-site.mjs` + `scripts/fixtures/test-site/` (new)** — the controlled test site (18 pages) with a
  README mapping every seeded fault to the check that finds it.
- **`scripts/audit-store.mjs` (new)** — private `node:sqlite` store under gitignored `audit/`, `STORE_INTERFACE`,
  `snapshotFor`, `auditDoc`.
- **`scripts/audit.mjs` (new)** — CLI: `add`, `websites`, `crawl`, `audit`, `run`, `import-sf`, `tasks`, `report`,
  `demo [--write-demo]`, `serve`.
- **`scripts/sf-import.mjs` (new)** — Screaming Frog CSV import (Internal: All + optional All Inlinks), with a notes
  list of what it cannot read.
- **`scripts/audit-server.mjs` (new)** — loopback read-only bridge on 127.0.0.1:8789 (GET only, 405 on write, 403 for
  a non-localhost origin without the token).
- **`data/website-audit-demo.json` (new)** — the synthetic demonstration record from `npm run audit:demo -- --write-demo`:
  22 URLs, 42 links, 30 findings (16 failed, 3 passed, 11 blocked), 16 open tasks.
- **`assets/js/website-audits.js` (new)** — `#/website-audits` and `#/website-audits/<website-id>`; a localhost-only
  bridge probe that switches the page to the private store.
- **`scripts/validate-audit-demo.mjs` (new)** — validator rules for the demonstration record (synthetic website,
  loopback URLs only, known ids, blocked checks never pass, priority recomputed, one task per failed finding, no
  credential-looking key; `passed` is allowed by name because the shared credential pattern matches `pass`).
- **`scripts/test-audit-rules.mjs` (43 checks) and `scripts/test-crawl-engine.mjs` (71 checks) (new)** —
  `npm run test:audit`, `npm run test:crawl`.
- **Data**: `int-crawl` implemented (`scripts/crawl.mjs`) → `2 implemented, 8 placeholder, 0 executable`;
  `conn-generic-crawl` `read-verified` (`testedAt` 2026-12-28, `testRef` names `https://example.com/` and the fixture
  crawl); a fourth synthetic website `web-smc-test-site` carrying the demonstration audit in its history.
- **Views**: the Websites detail audit panel (`websites.js`), the module-card audit-check chip and body field
  (`optimisation-modules.js`), the tenth architecture layer — Website audits, six modules
  (`architecture.js`, 53 modules over ten layers), the nav link (25 destinations), the version chip
  "Milestone 10 · Website audit engine", the `.audit-*` CSS on the existing graphite surfaces.
- **Verification**: `npm run validate` PASS (158 nodes, 0 errors, 1 known warning); `test:audit` 43; `test:crawl` 71;
  `test:modules` 32; `test:websites` 58; `screenshots/tmp/cdp-m10.mjs` → **ALL CHECKS PASSED (50 checks)** at 1440 and
  390 (screenshots `m10-audits-top.png`, `m10-audits-tasks.png`, `m10-architecture.png`, `m10-audits-mobile.png`);
  `screenshots/tmp/cdp-m10-bridge.mjs` → the page switches to `Local audit store on this machine` over a store filled
  by the CLI (`m10-audits-local-bridge.png`). The crawl connector's read test: `https://example.com/` answered 200
  (no robots.txt, no sitemap, title read).
- Committed and pushed as **`d8851ec`** (57 files, +9,516) plus the follow-up **`99036b9`** (the audits view
  re-renders after the bridge probe, so it never sits on "Checking the local audit bridge…"); **live-verified** at
  `99036b9` — `screenshots/tmp/live-m10.mjs` → **ALL CHECKS PASSED (35 checks)**, log `live-m10-run.txt`, screenshots
  `live-m10-audits.png`, `live-m10-audit-website.png`, `live-m10-audits-mobile.png`.
- A docs-only commit records the live verification (see `docs/ACTIVE_MILESTONE.md`).

### Notes for the next session

- **Two kinds of state, never mixed**: the committed `data/website-audit-demo.json` is the only audit record in the
  repository and it is a synthetic demonstration; real results live in `audit/smc-audit.sqlite` (gitignored) and reach
  the page only through `scripts/audit-server.mjs`. Do not add a private audit to `data/`.
- **The validator recomputes the priority** (`priorityOf`): editing a finding's severity or affected URLs without
  regenerating the file fails `npm run validate`. Regenerate with `npm run audit:demo -- --write-demo` (its timestamps
  change each run — commit only when the engine changed).
- **The credential pattern matches `pass`**: the demonstration record's `passed` key is allowed by name in
  `scripts/validate-audit-demo.mjs`. Do not rename it to something else without re-checking the validator.
- **The bridge probes only on `localhost`/`127.0.0.1` over http.** On GitHub Pages the page shows the demonstration
  record and says why; do not weaken that guard (an https page calling loopback is mixed content anyway).
- PowerShell rewrites with `Set-Content` mangle UTF-8 (em dash, middle dot). Use the editor tool, or repair the
  mojibake (`â€"` → `—`, `Â·` → `·`) before running a harness.
- Owner decisions outstanding: the first real website to audit; then, optionally, a renderer, Search Console, GA4, a
  schema validator, an extraction step or the private backend, each unblocking checks through the same registry.



## 2026-12-28 — Milestone 9: the Website Registry and Connectivity Framework

### Done

- **`data/website-registry.json` (new)** — `smc.website-registry.v1`: the `persistence` contract (tier
  `synthetic-committed`, backend `none`, `privateBackend {available: false, provider: supabase, status:
  not-configured}`, five rules), the 16-field `interface[]`, 2 portfolios (`pf-ecommerce`, `pf-content`) and 3
  synthetic websites on reserved `.example` domains (Northwind Gear — WordPress + WooCommerce, with two
  `missing-credentials`; Harbor Supply — Shopify, with a `blocked` and an `error` source recorded as fixtures; Field
  Notes — WordPress content site).
- **`data/website-connectors.json` (new)** — `smc.website-connectors.v1`: 16-field `connectorInterface[]` and 10
  connectors mapped to M8 interfaces (WordPress / WooCommerce / Shopify / Magento → `int-cms`, crawl → new
  `int-crawl`, GSC / GA4 / Ads → their interfaces, Supabase / n8n → platform). Every connector `testStatus: "untested"`;
  credential values are named as a storage rule, never stored.
- **`assets/js/website-rules.js` (new)** — the rules once (67 exports), including `validateWebsiteInput`,
  `applyConnectionChange` (refuses `connected`), `connectorsForWebsite`, `dataAvailability`, `moduleEligibility`
  (reuses `planModules` / `integrationIndex`), `outstandingRequirements`, `auditReadiness`, `registrySummary`.
- **`assets/js/website-store.js` (new)** — browser-local registry `smc.websites.v1` (add, connection update, remove,
  export, import); committed records are edited in the data file only.
- **`assets/js/websites.js` (new)** — `#/websites` and `#/websites/<id>` with every requested section; one
  `AbortController` delegated handler per render; `destroyWebsitesView()` on route change.
- **`data/optimisation-modules.json`** — `int-portfolio` implemented (`implementedBy: assets/js/websites.js`),
  `int-crawl` added as placeholder and to the 10 crawling modules; note updated. Plan unchanged.
- **`assets/js/architecture.js`** — portfolio layer rebuilt as 4 built modules (registry, connections, private storage,
  eligibility); 47 modules across nine layers.
- **Shell** — `data.js` optional loads, `app.js` `WEBSITES_DEST` route + counts + teardown, `index.html` nav link
  (24 destinations) and chip "Milestone 9 · Website registry", `app.css` `.site-*` block, `package.json`
  `test:websites`.
- **Validator + tests** — M9 section in `scripts/validate-data.mjs` (incl. `scanCredentialKeys`, reserved domains,
  synthetic-never-connected, `read-verified` evidence) and `scripts/test-website-rules.mjs` (57 checks, `localStorage`
  stubbed so the store itself is exercised in Node).

### Verification

- `npm run validate` → PASS, 0 errors, 1 known warning (`research-register.json` empty); M8 line now
  `12 module(s) (0/0/0/12), 10 integration interface(s) (1 implemented, 9 placeholder), 0 executable`; M9 line
  `website registry: 2 portfolio(s), 3 website(s) (3 synthetic), 10 connector(s) (0 tested, 0 read verified), 0
  connected source(s)`.
- `npm run test:modules` → ALL CHECKS PASSED (32 checks); `npm run test:websites` → ALL CHECKS PASSED (57 checks).
- `screenshots/tmp/cdp-m9.mjs` → **ALL CHECKS PASSED (73 checks)** with headless Edge over CDP on a local static server
  (`4199`), desktop 1440 and phone 390: 24 nav links, digest, 3 synthetic cards, portfolio filter, the Add Website
  form adding `web-local-check` into `smc.websites.v1`, duplicate refusal, 10-row availability matrix (0 connected
  cells), 12-row eligibility matrix (0 eligible), 10 untested connector contracts with working collapse, detail view
  (8 connections, 12 modules, 9 outstanding requirements), connection save on the browser record (`blocked`), the map
  (9 stages, 47 modules, 4 in the portfolio layer, 0 flows in the idle feedback layer), 0px overflow at 390px, no
  console errors. Screenshots: `m9-websites-top.png`, `m9-websites-matrix.png`, `m9-websites-detail.png`,
  `m9-websites-mobile.png`, `m9-websites-detail-mobile.png`.
- No msedge process left behind.
- **Live verification** (`screenshots/tmp/live-m9.mjs`, commit `04e0069`) → ALL CHECKS PASSED (43 checks) against
  https://kevincreedycars-debug.github.io/search-marketing-chain/: 12 M9 files byte-identical (LF-normalised), the chip
  "Milestone 9 · Website registry" served, 24 nav links, the landing map at 9 layers / 47 modules with the legend
  `34 Live | 9 Local only | 1 Paused | 3 Planned`, the Websites digest, three synthetic cards, portfolio filter to 1
  and back, the 10-row availability matrix (0 connected) and the 12-row eligibility matrix (0 eligible), 10 untested
  contracts collapsing/opening, a live browser-local add (`1 in this browser`) with the duplicate refused, the
  `web-northwind-gear` detail (8 connections, 12 modules, 9 outstanding requirements, no controls), 0px overflow at
  390px and a 44px Add button, no console errors. Report `live-m9-run.txt`; screenshots `live-m9-websites.png`,
  `live-m9-websites-detail.png`, `live-m9-websites-mobile.png`.

### Findings worth keeping

- **No Supabase or n8n infrastructure exists** in this repository or in `D:\SMC Knowledge Base`: only the M8
  placeholder interfaces `int-supabase` / `int-n8n` mention either name. The private backend is therefore declared
  unavailable rather than half-built.
- **M6 intake persistence, verified**: submissions live only in the browser (`smc.intake.v1` + IndexedDB
  `smc-intake/files`); the Knowledge Base ledger `D:\SMC Knowledge Base\intake\submissions.json` is machine-local,
  gitignored and currently empty (`submissions: []`), with `status.json` present. Nothing was expanded.
- **M8 view numbers changed by design**: with `int-portfolio` implemented and `int-crawl` added, the M8 digest reads
  `10 integration interfaces · 1 implemented` and the planned-module blocker chips no longer include the portfolio.
- **Harness lessons**: an earlier `check()` in the harness failed on `rules.MODULE_MATURITY_LABELS` because that map
  lives in `module-rules.js`, not `website-rules.js` — the view now imports it from its real home. The harness clears
  `smc.websites.v1` before counting so a previous run cannot change the numbers.

### Next

- Owner decision: authorise a private backend (Supabase) and/or a read-only owner-held credential for one site, then
  run the validation check its connector contract names, to move a connector from `untested` to `read-verified`.
- Milestone 10 not started. Astra research and Milestone 2 stay paused.

## 2026-12-28 — Milestone 8: the optimisation-module framework and the Optimisation Modules dashboard

### Done

- **`data/optimisation-modules.json` (new)** — `smc.optimisation-modules.v1`: the 15-field `interface[]` contract,
  **9** integration interfaces in `integrations[]` (all **placeholder**) and **12** modules in `modules[]`
  (`mod-<slug>`, all `maturity: "planned"`). Stage and `categoryId` values are checked against
  `master-optimisation`.
- **`assets/js/module-rules.js` (new, 347 lines)** — the pure rules imported by the validator, the unit checks and
  the view: `planModules` (dependency first, declared `priority` second, state precedence `broken` →
  `waiting-on-dependency` → `awaiting-data` → `ready`), `dependencyProblems`, `integrationIndex`,
  `moduleIntegrationStates`, `evidenceReading`, `priorityOrder`, the id patterns, the maturity sets, the label and
  badge maps and `FORBIDDEN_FIELDS`.
- **`assets/js/optimisation-modules.js` (new, 420 lines)** — `#/optimisation-modules`: digest header, orchestration
  plan (12 cards), integration interfaces (9 rows) and the module interface (15 rows). One delegated click handler on
  an `AbortController`; `destroyOptimisationModulesView()` on route change; a `categoryName()` helper so a card shows
  the **human category name** from `master-optimisation` rather than the raw `moc-*` id; blocker chips read as words
  ("Waits for <module> · waiting on a dependency", "Needs <integration> · placeholder", "Problem: <reason>").
- **`assets/js/app.js`** — `MODULES_DEST = 'optimisation-modules'`, the import, the render branch and the teardown;
  `#/architecture` is still the default route. **`assets/js/data.js`** loads the registry optionally.
  **`index.html`** — the nav link (**23 destinations**) and the chip "Milestone 8 · Optimisation modules".
  **`assets/css/app.css`** — the `.opt-*` block on the existing graphite surfaces, reusing the existing `.badge-*`
  classes so no state is carried by colour alone. **`package.json`** — `test:modules`.
- **`scripts/validate-data.mjs`** — the M8 section: key allow-lists, 15-field parity, integration shape,
  `implementedBy` existence, an operational maturity on a module that needs a placeholder is an **error**,
  `executable > 0` while every interface is a placeholder is an **error**, unknown/self/cycle dependencies,
  `dataRequirements` against the interfaces, chain cross-checks and the forbidden fields.
- **`scripts/test-module-rules.mjs` (new, 147 lines)** — 32 unit checks (`npm run test:modules`).
- **Docs** — `docs/DECISIONS.md` **D-027**, `docs/ACTIVE_MILESTONE.md`, `docs/CURRENT_STATE.md`,
  `docs/CURRENT_TASK.md`, `docs/CHANGELOG.md`, `docs/NEXT_STEPS.md`, `AGENTS.md`, `.clinerules/10-data-and-evidence.md`
  and `.clinerules/20-visual-and-ux.md` (M8 sections).

### Verification

- `npm run validate` → PASS, 0 errors, 1 known warning (`totals.sources` drift, D-014). 6 chains, 158 nodes /
  35 confirmed, 25 evidence records, 26 sources, 719 collector records, 11 open tasks, 0 experiment records,
  12 modules / 9 integrations.
- `npm run test:modules` → **ALL CHECKS PASSED (32 checks)**.
- `screenshots/tmp/cdp-m8.mjs` → **ALL CHECKS PASSED (42 checks)** (`screenshots/tmp/m8-browser-out.txt`, every line
  prefixed `ok`): route, title, chip, 23 nav links, 12 cards in plan order with `data-state` parity against
  `planModules`, the digest chips, no confirmed badge on a planned module, blockers as words, 9 placeholder
  integrations, 15 interface fields, expand/collapse, Expand all / Collapse all, a node deep link, teardown on the
  next route, the architecture map still rendering 9 stages afterwards, reduced motion, nothing written to
  `localStorage`, 390×844 with 0px overflow and ≥40px toggles, no console errors. Screenshots
  `m8-modules-{top,expanded,mobile}.png`.
- Temp scripts `scripts/tmp-check-modules.mjs` and `scripts/tmp-strip-evidence.mjs` deleted before the commit.
- **Live verification (commit `cd846a2`, pushed to `main`):** `screenshots/tmp/live-m8.mjs` → **ALL CHECKS PASSED
  (32 checks)** (`screenshots/tmp/live-m8-run.txt`, every line prefixed `PASS`) against the deployed Pages URL: the
  served `index.html` carries "Milestone 8 · Optimisation modules", all seven M8 files are byte-identical to the
  commit, the landing route is still `#/architecture` (9 layers), 23 nav links with `#/optimisation-modules` active,
  12 cards in plan order, `data-state` parity with `planModules`, the digest "12 modules in the plan | 12 planned |
  1 awaiting data | 11 waiting on a dependency | 0 executable | 9 integration interfaces · 0 implemented", no
  confirmed badge on a planned module, 0 `ready` cards, 54 blocker chips as words, 9 placeholder integrations, 15
  interface fields, expand/collapse and Expand all / Collapse all, a node deep link
  (`moc-technical-accessibility-robots-audit`) that tears the view down, the map still rendering afterwards, 0px
  overflow at 390px with 40px toggles, no console errors. Screenshots `live-m8-modules{,-mobile}.png`. The harness
  copies the `live-m7.mjs` pattern and computes the expected plan by importing `assets/js/module-rules.js` with
  `pathToFileURL` (the `[MODULE_TYPELESS_PACKAGE_JSON]` warning is expected and harmless).

### Notes

- The `[MODULE_TYPELESS_PACKAGE_JSON]` warning is expected: the repo keeps `package.json` without `"type": "module"`
  on purpose — do not add it.
- The reading is `12 modules in the plan | 12 planned | 1 awaiting data | 11 waiting on a dependency | 0 executable |
  9 integration interfaces · 0 implemented`. `mod-technical-accessibility` is the one awaiting data; the other eleven
  wait on dependencies. **Do not make an interface `implemented` (or a module operational) without a real reader or
  writer in this repository** — the validator fails either way.
- `scripts/validate-data.mjs` is the only place the M8 rules are applied; `assets/js/module-rules.js` is the only
  place they are declared. A new rule belongs in `module-rules.js` first, then in the validator, then in the unit
  checks.
- Nothing was written to a chain, a node, an evidence record, `research-register.json`, a task, a paper or an
  experiment. Milestone 2 (evidence adjudication) stays paused.
- `.github/workflows/collect-sources.yml` remains untracked (the `gh` token still has no `workflow` scope) and was
  deliberately left out of the commit.

## 2026-12-27 — Milestone 7: the Search Marketing Engine and the architecture map

### Done

- **The rebrand.** The platform is now the **Search Marketing Engine**: `index.html` `<title>`
  ("Search Marketing Engine — SEO & AEO research platform"), description, sidebar brand and sub-line
  ("Evidence-classified search intelligence"), the document-title suffix in `app.js` (`setHead`) and the
  user-facing wording in the intake and experiment views (`intake-rules.js` `OUTCOME_LABELS`,
  `research-intake.js` labels, `seo-experiments.js` "Associated claim or hypothesis"). Storage keys
  (`smc.intake.v1`, `smc-intake/files`, `smc.*`), record ids, routes and URLs are untouched.
- **`assets/js/architecture.js` (new, 723 lines)** — the architecture map, the new landing route. Nine stage
  builders (`inputsStage` … `feedbackStage`) feed `buildStages(now)`; 45 modules carry a title, a one-paragraph
  reason, the counts read from loaded data and a maturity (`live` / `local` / `paused` / `planned`) derived from
  what actually backs them: `32 Live | 7 Local only | 1 Paused | 5 Planned`. `drawLinks` / `scheduleLinks` draw a
  rail per layer in the gutter plus travelling-light paths between the running modules, measured after layout and
  rebuilt on expand/collapse; `renderArchitectureView` / `destroyArchitectureView` are the mount and teardown.
- **Honesty rules kept in code**: a planned or paused module prints no chip at all, and a layer whose
  `data-operational` is `0` draws no `.arch-flow`. The view writes "Search Marketing Engine" and never the old
  acronym; the registered paper repository, whose name and description still carry it, is *data* in
  `data/research/sources.json` and was not edited.
- **`assets/js/app.js`**: `ARCH_DEST = 'architecture'`, `DEFAULT_DEST = ARCH_DEST`; the map renders before the
  intake and chain branches (`setHead('Architecture', 'How the Search Marketing Engine is built, layer by
  layer')`), `destroyArchitectureView()` runs on every route change, an unknown route falls back to the map and a
  chain whose data file failed to load keeps its own message (`state.order.includes(dest)`).
- **`index.html`**: a Platform nav group with `#/architecture` first (sidebar **22** destinations), and the chip
  "Milestone 7 · Platform map". **`assets/css/app.css`**: the M7 block (map header, legend, digest chips, rails,
  module cards, flows, phone tier) — no new palette, no hardcoded status colour.

### Fixed while verifying

- **The map was empty and the view threw.** `buildStages` and the overview builder passed `Date.now()` (a number)
  to `sourceHealth` / `healthDigest` / `reReviewSchedule`, which call `now.getTime()` →
  `TypeError: now.getTime is not a function`. Both call sites now pass `new Date()`; `research-health.js` is
  unchanged so the collector and both monitoring views keep one due-gate contract.
- A paused module printed a chip; planned and paused modules now carry none.

### Verification

- `npm run validate` PASS (6 chains, 158 nodes / 35 confirmed, 25 evidence records, 26 sources, 719 collector
  records, 11 open tasks, 0 experiment records, 0 errors, 1 known warning).
- `screenshots/tmp/cdp-m7.mjs` → **ALL CHECKS PASSED (42 checks)**: the landing view, its title/brand/22 nav links,
  the Architecture destination active, the nine layers in order and 45 modules, the legend and the data-driven
  digest, 0 chips on planned/paused, 0 flows on idle layers, 9 rails, 71 flow paths, the connector svg measured to
  `46xh`, modules collapsed by default, open → close, Expand all / Collapse all, the node deep link
  `#/master-optimisation/moc-technical-accessibility-robots-audit` opening its node and the evidence panel and
  tearing the map down, reduced motion (`none` → `flow`), the Google SEO chain unchanged (37 nodes / 16
  categories), `#/research-intake`, `#/seo-experiments`, 11 task cards, 390px phone (0px overflow, 40px toggles,
  9 layers) and no console errors. Screenshots `m7-arch-top.png`, `m7-arch-expanded.png`, `m7-arch-mobile.png`.
- **Live verification (commit `dfc9193`)**: `screenshots/tmp/live-m7.mjs` → **ALL CHECKS PASSED (25 checks)**
  against `https://kevincreedycars-debug.github.io/search-marketing-chain/` — the eleven M7 files byte-identical to
  the commit, "Architecture — Search Marketing Engine" as the landing title, the brand, 22 destinations, the
  version chip, 9 layers / 45 modules, the legend and the live digest, 71 flows / 9 rails, no chip on a planned or
  paused module, no moving light on the idle layer, a module opening, the row deep link landing on
  `moc-technical-accessibility-robots-audit` with the map torn down, the Google SEO chain unchanged, the intake
  and register empty states, 390px (0px overflow, 40px toggles, 9 layers) and no console errors. Screenshots
  `live-m7-architecture.png`, `live-m7-architecture-mobile.png`.
- **One harness bug found while going live**: the first live run asserted `.node.is-selected`, a class the chain
  view has never used — selection is `aria-pressed="true"` on `.node` (the local harness checked that). The check
  now reads `aria-pressed` **and** the evidence title, so it proves the node opened rather than just a class name.
  The app itself was correct: following the row link in-app routes on the hash change, selects the node and
  destroys the map.

### Still the owner's call (not touched here)

- The old acronym remains in `data/research/sources.json` (repository name "SMC Research Papers" and its
  description), the `index.html` nav label for that destination, prose in `assets/js/research-papers.js`, and copy
  in `scripts/collect-sources.mjs` / `scripts/validate-data.mjs` / comments in `app.js` and `data.js`. Renaming the
  repository would change a record prefix (`spap`) that M5.3 rules depend on, so it is a decision, not a find and
  replace.
- `.github/workflows/collect-sources.yml` is still untracked (the `gh` token has no `workflow` scope).

### Follow-up: the documentation sweep after the live run

- **Committed `9f49990`** — `docs/CHANGELOG.md`, `docs/SESSION_NOTES.md`, `docs/CURRENT_STATE.md`,
  `docs/CURRENT_TASK.md`, `docs/ACTIVE_MILESTONE.md`, `docs/DECISIONS.md` (D-025, D-026), `docs/STARTUP.md`,
  `docs/ARCHITECTURE.md`, `AGENTS.md`, `README.md` and `.clinerules/10` + `.clinerules/20`: the live result, the
  harness fix, the M7 mandate section in `AGENTS.md`, the M7 visual language and the M7 data rules (derived view,
  `chips: []` on planned/paused, no flow on an idle layer, `Date` not `Date.now()` for the shared monitoring rules).
  Later `e5c8143` retitled `docs/CURRENT_STATE.md` with the brand.
- **`docs/NEXT_STEPS.md` gained its missing Milestone 7 section** (the roadmap had stopped at M6). It records the
  honest limit of the derivation: maturity is declared per module in `assets/js/architecture.js` and only the
  repository rows compute it (`browserLocal ? 'local' : 'live'`), so a `planned` module stays planned and the two
  `paused` ones are the registry-missing fallback and the adjudication pass.
- **`docs/MASTER_BUILD_BRIEF.md`** keeps its original heading because it is the Milestone 1 brief, now with a
  historical note under it pointing at D-025 and `docs/NEXT_STEPS.md`.
- **Nothing shipped changed** in either commit, so `screenshots/tmp/live-m7.mjs` was re-run against the Pages URL
  after the pushes and still reports **ALL CHECKS PASSED (25 checks)**; `npm run validate` PASS (0 errors, 1 known
  warning). No chain, evidence, register, task, paper or experiment file was touched.

## 2026-12-27 — Milestone 6: research intake and experiment management

### Done (this repository)

- **`+ Add Research` on every screen**: `#addResearchBtn` in the top bar of `index.html` (`.btn-long` "Add Research"
  / `.btn-short` "Add" on phones), bound once at boot by `initIntake()` in `assets/js/research-intake.js`. The
  dialog (`#intakeDialog`, `role="dialog"`, `aria-modal`, five `aria-selected` tabs) covers Links, Paste text,
  Upload, Note and Experiment. Submitting creates one record per item with an assigned `sub-YYYYMMDD-xxxx` id, the
  submission date, the source type (host, extension, mime or form — never typed) and the status `Submitted`, then
  offers it to the local intake bridge.
- **`assets/js/intake-rules.js`** — pure rules reused by the Knowledge Base: eleven source types, the six statuses,
  the five outcome classifications, `canonicalUrl`, `fingerprint`, `sourceTypeFor`, `nextSubmissionId`,
  `dedupeKey` / `dedupeKeyFor` (a paste that rescues a link is its own submission; URLs dedupe on the canonical
  form; files on the sha256), `validateSubmission`, `validateExperiment`, `buildBundle` / `parseBundle`,
  `mergeSubmissions`, `intakeCounts`, `experimentFromSubmission`.
- **`assets/js/intake-store.js`** — `localStorage smc.intake.v1` for records, IndexedDB `smc-intake/files` for the
  bytes (sha256 via `crypto.subtle`), the bridge client (`/ping`, `POST /intake`, `GET /status`,
  `x-smc-intake-token`), `refreshStatuses()` and bundle export/import.
- **`#/research-intake`** (queue) and **`#/seo-experiments`** (register over the new
  `data/research/seo-experiments.json`, `smc.seo-experiments.v1`, 0 records); `assets/js/seo-experiments.js`, `app.js`
  routes (`INTAKE_DESTS`), `data.js` optional load of the register, `app.css` M6 block (no new palette), sidebar
  **21** destinations, version chip "Milestone 6 · Research intake".
- **`scripts/validate-data.mjs`** validates the register (required fields, `exp-<slug>`, dates, baseline array,
  completed needs conclusions, node ids resolve, `promoted`/`evidenceId` refused) and prints the experiment count.

### Done (Knowledge Base `D:\SMC Knowledge Base`, local only)

- **`scripts/intake-server.mjs`** (`npm run intake-server`): loopback bridge on `127.0.0.1:8788`, writes
  `intake/incoming/bundle-*.json` atomically, localhost pages need no token (a public origin needs
  `x-smc-intake-token`, kept in `intake/bridge.json`), serves `/ping` and `/status`, never ingests.
- **`scripts/intake.mjs`** (`npm run intake -- status | show <id> | ingest [--apply]`): validates with the SMC
  rules, stores bytes under `intake/files/<id>/`, extracts text (MuPDF for PDF through `scripts/lib/pdf_text.py`,
  DOCX from `word/document.xml` via `node:zlib`, TXT/Markdown/pasted text as it stands, image `stored-only`, link
  `url-only`), dedupes against the ledger and `smc_records.url`, writes `kb/intake-text/<id>.txt`, upserts
  `intake_submissions` / `intake_chunks` / `intake_fts`, **prunes rows the ledger no longer holds**, writes
  `intake/submissions.json` + `intake/status.json`.
- `scripts/lib/schema.sql`: three additive intake tables; `scripts/lib/config.mjs` allows `intake/`; `.gitignore`
  adds `intake/`; `scripts/validate-kb.mjs`: nine intake checks (gitignore, ledger schema, SMC rules, statuses,
  files present, texts present, duplicate references resolve, index holds every submission, FTS covers every text).

### Verification

- `npm run validate` PASS — 158 nodes, 719 records, 11 tasks, 0 experiments, 0 errors, 1 known warning.
- `screenshots/tmp/test-intake-rules.mjs` → **ALL 46 CHECKS PASSED** (types, ids, dedupe, validation, experiments,
  bundles, counts, proposals).
- `screenshots/tmp/cdp-m6.mjs` → **ALL CHECKS PASSED (56 checks)**: the button on `#/google-seo` and the task
  queue, the dialog and its bridge line, a URL · an X post · a Substack article · pasted text · a note · a PDF · a
  DOCX · a screenshot · an experiment proposal, duplicate refusal on the canonical URL, 9 submissions each with id,
  date, type, status and delivery, the queue (cards, chips, filters), a saved classification, the export toast, the
  bundle with file bytes, `npm run intake -- ingest --apply` (9 new, 5 chunks, no problems), the ledger
  (PDF 149 words · PyMuPDF 2.3, DOCX 69 words · node:zlib, image `stored-only`), the status round trip into the
  queue, the register (0 committed, 1 proposal, never launches), `#/google-seo` 37 nodes / 16 categories,
  `#/research-tasks` 11 cards, 0px overflow at 390px on both new views, the phone bottom sheet, no console errors.
  Captures `screenshots/tmp/m6-{dialog,intake-queue,intake-awaiting,experiments,intake-mobile,experiments-mobile}.png`,
  report `m6-run.txt`. Fixtures built by `screenshots/tmp/make-intake-fixtures.mjs` into `screenshots/tmp/fixtures/`.
- KB `validate-kb.mjs` → **62 checks passed** with the nine test submissions present (then removed, so the owner's
  intake starts empty; re-validated at 62 with 0 submissions).
- New helpers kept for later sessions: `screenshots/tmp/serve-static.mjs` (dependency-free static server),
  `make-intake-fixtures.mjs`.
- **Live verification** (`screenshots/tmp/live-m6.mjs`, run after `904fd71` was pushed) → **ALL CHECKS PASSED (22
  checks)** against `https://kevincreedycars-debug.github.io/search-marketing-chain/`: the live `index.html` and all
  nine M6 files byte-identical to the commit, 21 nav destinations, the chip "Milestone 6 · Research intake", the
  empty queue renders before anything is submitted,
  "+ Add Research" in the top bar, the dialog opens with its five tabs and reports the bridge as not running (a
  loopback request from an https page is blocked — correct on Pages), a note submitted live is stored in that
  browser only (toast says so, `intake/incoming` stayed empty), the live queue shows its card with the `Submitted`
  badge and the nav counter reads 1, the live register renders empty with the never-writes rule, `#/google-seo` is
  still 37 nodes / 16 categories, 0px overflow at 390px, the dialog docks to the bottom on a phone, no console
  errors. Captures `live-m6-{intake,experiments,intake-mobile}.png`, report `live-m6-run.txt`.
- Commits: `b3a46af` (milestone) and `904fd71` (bridge calls bounded by a race — the live run showed a blocked
  loopback request never settling, which left the dialog on "Checking…"; `/ping`, `/intake` and `/status` now time
  out at five seconds whatever the browser does).

### Findings worth keeping

- The experiment submission initially failed the Knowledge Base's own `validateSubmission` because its provenance
  carried the test site as the record `url` but left `provenance.url` empty — the SMC rule caught a real gap in the
  browser side, which is why the ingest imports the same rules file.
- The bridge rejected a tokenless `GET /ping` from a non-browser client (`Origin` absent) until `authorised()`
  accepted a missing Origin; a browser cross-origin request always sends one, so a missing Origin means a local tool.
- The intake index is a copy of the ledger: rows survive a re-run, so `ingest --apply` prunes any submission the
  ledger no longer holds and the validator can demand an exact match.
- `Add-Content` in Windows PowerShell 5.1 writes ANSI: an em dash in a here-string became `0x97`. Use the editor
  tool (or `-Encoding UTF8`) for docs; the corruption was found and repaired by byte-level replacement.

### Next

1. Owner: run `npm run intake-server` in the Knowledge Base when adding research, then `npm run intake -- ingest
   --apply`; `npm run intake -- show <id>` is how Astra reads a submission. A submission is a pointer — the
   adjudication of anything it claims is Milestone 2, still paused.
2. Owner items unchanged: the `workflow` scope for `.github/workflows/collect-sources.yml`, the patent throttle
   pause, the SparkToro leak record, the first SMC paper, the first committed experiment record, a human visual pass
   over the M5.5 monitoring views and the new intake/register views.
3. Google Drive inbox: deferred with the reasoning in D-023; authorise it only if the owner wants it, since it
   needs an OAuth client and a token server this project does not have.

## 2026-12-27 — Research programme R1: packets regenerated on the PDF-aware index, provenance validated, live views checked

Infrastructure is finished; this is the first session of the research programme. No new milestone was started.

### Done (Knowledge Base `D:\SMC Knowledge Base`, commit `0d6cd0a`, local only)

- **All 16 packets regenerated** against the rebuilt index (`builtAt` `2026-12-27T15:31:09Z`, 1,245 chunks, 279 of
  them from the nine vault PDFs) and the refreshed coverage matrix (`npm run matrix` → 703 `node_links`: 246
  leak-module, 173 leak-attribute, 90 gap, 57 raw-source, 51 smc-evidence, 44 wiki-page, 17 patent, 14 court, 11
  contradiction). Against the KB1 matrix, **raw captures 27 → 57**, of which **40 point at PDF text lines**;
  contradictions 21 → 11; gaps 96 → 90 as PDF text closed six `no-vault-coverage` gaps.
- **A real coverage bug fixed in `make-packet.mjs`**: `nodeLinks()` keys the evidence links as `smcEvidence` while
  the packet read `links['smc-evidence']`, so every packet silently omitted the existing SMC evidence records.
  Packets now print them (0 → **51** evidence extracts across the sixteen packets, 3 in Content Quality).
- **PDF text now reaches the packets**: **27 PDF extracts** across 13 of the 16 packets (0 before), and the packet
  `provenance` gained `vaultPdfText` (`documents` 9, `chunks` 279, `indexChunks` 1245, note) plus a `coverage`
  block (`nodes`, `extracts` per kind incl. `pdfRawSources`); the Markdown prints a coverage line and the PDF
  provenance line. `coverage-matrix.mjs`'s stale `globalGaps` line ("PDFs inventoried but not text-extracted") is
  corrected; `npm run gaps` re-run (64 targets, cooldown recorded).
- **`validate-kb.mjs` now 52 checks (53 with `--drift`)**, up from 45: every packet was built from the current index
  (`kbBuiltAt` + PDF provenance), every packet node matches the chain (name, status, claim, category,
  `lastReviewed`), the sixteen packets cover all 37 Google SEO nodes exactly once, every one of the **370 extracts**
  is traceable to an attribute / module / document line / record / evidence row and names the query that produced
  it, no packet prints more of a kind than `node_links` holds, packets quote PDF text, and each `.packet.md` agrees
  with its JSON. All PASS.
- **`make-packet.mjs --astra`** writes `out/google-seo-astra-<category>.md` from the same packet object: packet and
  index identity, what the version carries (PDF extract count), a per-node coverage table, the open research tasks,
  the artefact paths that move the progress ledger, Prompt 1 ready to paste and the standing prohibitions.
  **Content Quality handoff prepared: `out/google-seo-astra-gseo-quality.md`** (918 words; packet
  `google-seo/gseo-quality/v1`; 2 nodes; 10 leak identifiers, 1 leak description, 4 vault pages, 4 raw captures —
  3 from PDF text — 3 SMC evidence records, 4 gaps, 0 patents, 0 court, 0 contradictions).
- `progress.mjs derive --apply` → `data/research/gseo-research-progress.json` refreshed (packet words 2,453–3,732,
  total 47,106; still 16 categories at `packet-ready`, 6 task links, 0 papers); backup in `out/backups/`, SMC
  validator PASS.
- KB docs updated (`README.md`, `docs/KB-ARCHITECTURE.md` §4 schema, §9 PDF refs, §10 the eight provenance/coverage
  checks, §11 the handoff; README's SMC write-path list corrected to the two `--apply` paths plus the ledger).

### Done (this repository)

- `data/research/gseo-research-progress.json` refreshed from the regenerated packets (the only data change).
- `npm run validate` PASS — 158 nodes, 719 records (713 at the newest run), 11 tasks, 16 categories
  (16 packet-ready), 6 task links, 0 errors, 1 known warning (empty repository register).

### Verification

- KB: `npm run validate -- --drift` → **53 checks passed**; `progress.mjs derive --apply` → SMC validator PASS;
  `npm run packets -- --all` → 16 packets on the rebuilt index; `npm run packets -- --category=gseo-quality --astra`
  → handoff written.
- SMC: `npm run validate` PASS — 158 nodes, 719 records (713 at the newest run), 11 tasks (11 open), 16 categories
  (16 packet-ready), 6 task links, 0 papers, 0 errors, 1 known warning (empty repository register).
- **Live check of the two views against the deployed Pages URL** (`screenshots/tmp/live-m55-views.mjs`, run after
  commit `43071c1` was pushed): **39 checks, ALL CHECKS PASSED** — the deployed ledger is the refreshed one
  (`gseo-quality` packet words 3196, matching the commit) and both views render from the live files: 19 nav links;
  `#/research-health` digest "15 of 26 sources connected | 16 automated · 10 manual or not configured | 1 need
  attention | 3 due now", the patents row with its `Error` badge and "1 consecutive failed attempt", backlog
  "3 due now | 13 waiting for their next slot | 10 manual or not configured", run panel "Records now 719 across 9
  records files | At the newest run run-20261227T123129Z: 713 records (snapshot)" with the 6-record difference
  explained, 5 run rows, schedule "0 past due | 0 due within 30 days | 158 scheduled | 158 nodes dated",
  "11 tasks in the queue | 0 with a review date"; `#/research-progress` header "16 categories | 37 nodes · 30
  confirmed | 16 at packet ready | 0 beyond packet ready | Ledger derived 2026-12-27", 16 cards all `packet-ready`,
  5 stage rows, 6 filter buttons, 80 artefact rows, 16 done, the Content Quality card naming its 2 tasks, the
  empty-state filter round trip; `#/google-seo` 37 nodes / 16 categories, `#/research-tasks` 11 cards,
  `#/research-papers` 24 cards; 0px horizontal overflow at 390×844 on both views, 44px Menu button and stage-filter
  targets; no console errors. Captures `live-r1-{health,progress,health-mobile,progress-mobile}.png`, report
  `live-r1-views.txt`.
- Not done: a human visual pass over the two views (headless captures only so far).

### Findings worth keeping

- The evidence bug (`links['smc-evidence']` vs `smcEvidence`) had been invisible since KB1 because no validation
  ever compared what a packet prints with the matrix it came from — the new subset/traceability checks would have
  caught it.
- The per-node raw-capture cap is 2, so PDF extracts displace earlier `.md`/`.txt` captures wherever a PDF ranks
  higher: total raw-capture extracts shown rose 18 → 37 but 27 are now PDF text. That is the improved index
  working, not a loss of coverage — the matrix still holds all 57 raw-source links.
- `validate-kb.mjs` read packet files in directory order, so comparing `packetOrder` with the chain order failed
  until the comparison was made order-independent.
- `npm run` banners are written to the terminal outside the captured stream; redirect the `npm run` output to a
  file (`... --silent > tmp\\x.txt`) when the output matters.

### Next

1. Astra works `out/google-seo-astra-gseo-quality.md` → Prompt 1 → 2 → 3, saving
   `research/google-seo/gseo-quality/{analysis.md,review.md,adjudication.json}`; then
   `npm run progress -- derive --apply` and the ledger moves off `packet-ready` (the stage-order guard refuses an
   out-of-order artefact).
2. Independent owner items unchanged: the `workflow` scope for `.github/workflows/collect-sources.yml`, the patent
   throttle cooldown, the SparkToro leak record, the first SMC paper, a human visual pass on the two monitoring
   views. Milestone 2 (evidence adjudication) stays paused.

## 2026-12-27 — M5.5: research monitoring, derived progress, the queue activated, readable PDFs

### Done (this repository)

- **`assets/js/research-health.js`** — the monitoring rules once: `FREQUENCY_HOURS`, `isDue`, `sourceHealth`,
  `healthDigest`, `runSnapshotTotals`, `currentTotals`, `reReviewSchedule`, `REVIEW_WINDOW_DAYS` 180,
  `REVIEW_SOON_DAYS` 30. `scripts/collect-sources.mjs` now imports `FREQUENCY_HOURS` / `isDue` from it (the local
  copy and `function isDue` were removed), so the collector and the dashboard share one due-gate.
- **`assets/js/research-monitor.js`** → `#/research-health`: header chips (connected / automated / attention / due
  now / newest run), "Sources that need attention", "Collection backlog" (due now, waiting, manual — collapsed
  `<details class="task-trail">`), "Collection runs" (snapshot chips + the delta explained + five newest runs),
  "Re-review schedule" (per chain + due nodes) and "Research tasks with a review date". Read-only.
- **`assets/js/research-progress.js`** → `#/research-progress`: header with the five stage counters, "Research
  stages" panel (the stage definitions), stage filter (`aria-pressed`), one `.record.record-collected` card per
  category with a labelled stage badge, live node counts, task/paper refs and a five-line `.progress-artefacts`
  checklist. `app.css` gained the `.progress-artefacts` block only (no new palette).
- **`data/research/gseo-research-progress.json`** (`smc.research-progress.v1`) added; `data.js` loads it optionally
  into `state.researchProgress`; `app.js` routes the two new destinations (`MONITOR_DESTS`); `index.html` gained
  the two nav links (sidebar **19**) and the chip "Milestone 5.5 · Research monitoring".
- **`scripts/validate-data.mjs`**: the progress ledger is validated strictly (fixed keys per object, strings capped
  at 400 characters, no backslashes or drive paths, stage == derived stage, artefact order, node/confirmed equal to
  the chain, committed task/paper ids, `integrated` needs a paper or an applied change); the summary prints
  `research progress: 16 categories (16 packet-ready), 6 task link(s), 0 paper link(s)`.
- **D-019 run-log totals**: `totals` now carries `scope: "newest-run"`, `runId`, `note`, and `recordsAtRun`
  (renamed from `records`); `collect-sources.mjs` writes it, `validate-data.mjs` accepts the old key with a
  migration warning, warns only when the snapshot is **above** the current total, and prints
  `719 collector record(s) now … (713 at the newest collection run, run-20261227T123129Z)`. The committed log was
  migrated by hand (no fetch was made).
- **`data/research/research-tasks.json`**: the six KB candidate tasks were activated through
  `tasks.mjs import --apply` (5 → 11 tasks, all `open`); `counts` updated; validator PASS.
- `assets/js/research-repository.js` now exports `SOURCE_STATUS`, `sourceBadge`, `formatDate`, `formatMoment` and
  uses `runSnapshotTotals` for its collection chip ("… records at this run (snapshot, not the current total)").

### Done (Knowledge Base `D:\SMC Knowledge Base`)

- `scripts/progress.mjs` — derives the public ledger from the packet files and
  `research/google-seo/<slug>/{analysis.md,review.md,adjudication.json,integrated.json}`; the stage is the last
  stage with an artefact **and** the artefacts must form a contiguous run from the packet (an out-of-order artefact
  is reported and the derivation refuses to write); `derive --apply` writes with a backup and rolls back on
  validator failure; `deriveProgress()` is exported and imported by `validate-kb.mjs`.
- `scripts/imports.mjs` — `status`, `paper --file [--apply]` (SMC paper rules + merge + validator + rollback),
  `adjudication --file [--apply]` (validated and kept in the KB, never applied), `evidence --file [--apply]`
  (validated and staged in `proposals/evidence/`, nine-field record printed). Round trip proven on fixtures and
  reverted.
- `scripts/extract-pdf-text.mjs` + `scripts/lib/pdf_text.py` (`npm run pdfs`) — PyMuPDF in `tmp/pdftools`; nine
  PDFs extracted (5–36 pages, 1.3k–13.8k words, letters/chars 0.76–0.83) into `kb/pdf-text/` with a sha256 index;
  `scripts/lib/vaultpages.mjs` reads that text when the sha256 still matches; `npm run index` rebuilt (1,245
  chunks, 62.5 MB) and `npm run matrix` repopulated 703 `node_links`.
- `scripts/validate-kb.mjs` — now 45 checks: three PDF checks (9 extracted, 279 chunks, hashes match the manifest)
  and three progress-ledger checks (present, equals a fresh derivation, no research content / no paths).
- `config.mjs` allows `research/` and `proposals/` (both gitignored) as KB-writable; `.gitignore` updated;
  `package.json` gained `progress`, `imports`, `pdfs`, and `rebuild` now starts with `pdfs`.

### Findings worth keeping

- The nine vault PDFs were **never unreadable**: the earlier probe used a naive zlib + `Tj` scraper. MuPDF reads
  every one of them cleanly. The "PDF not text-extracted" limitation in the packets is now historical.
- Staging an adjudication proposal for `gseo-quality` without an analysis and review artefact made the derivation
  refuse (stage-order guard) — the guard works; work the packet prompts in order.
- The dashboard's "due now" count follows the browser clock (3 at 15:35 UTC that day, 10 at 18:00 UTC), so the
  harness asserts counts against the rendered chips and never pins a number.
- `node --check` does not catch a missing `)` in an ES module here (it parsed the file as CommonJS first); the
  module import or the browser caught it. Check edited modules with `node --input-type=module -e "import(...)"`
  or the harness.

### Verification

- `npm run validate` PASS — 719 records now / 713 at the newest run, 11 tasks (11 open), 16 categories
  (16 packet-ready), 6 task links, 0 errors, 1 known warning (empty repository register).
- `screenshots/tmp/test-m55.mjs` — 36 checks pass; `screenshots/tmp/cdp-m55.mjs` — ALL CHECKS PASSED (40 checks;
  desktop 1440×1000 + 390×844; `#/google-seo` 37/16, `#/research-tasks` 11 cards, `#/research-papers` 24 cards;
  no console errors). Captures `m55-{health,progress,health-mobile,progress-mobile}.png`.
- KB `npm run validate -- --drift` → **45 checks passed** (vault unchanged). `imports.mjs` round trip proven and
  reverted; `tasks.mjs import --apply` merged the six candidates.
- Not verified: human visual review of the two views in a real browser; the live Pages check is recorded in
  `docs/CURRENT_STATE.md` after the push.
- Live check of commit `02f4b14` (`screenshots/tmp/live-m55.mjs`): both nav links and the Milestone 5.5 chip on the
  deployed `index.html`; all five JS/CSS files byte-identical to the commit; the ledger serves 16 categories at
  `packet-ready` with 6 task links; the run log serves `scope: newest-run`, `recordsAtRun: 713`, no legacy
  `records`; 11 tasks all `open`; 26 sources with the patents source at `error`.
- Scratch harnesses left in `screenshots/tmp/` (gitignored): `test-m55.mjs`, `cdp-m55.mjs`, `probe-m55.mjs`,
  `balance.mjs`, `rm-check.mjs`, `bisect.mjs`, `m55-*.txt/png`, `cdp-profile-m55`.

## 2026-12-27 — KB1: the local Knowledge Base over the read-only vault

### Done

- **Workspace `D:\SMC Knowledge Base`** — its own git repository, **no remote**; `kb/`, `out/`, `packets/` gitignored
  (`.gitignore`), so the SQLite index, matrices, packets and vault extracts stay on this machine. Tracked files are
  only `package.json`, `config/`, `scripts/`, `README.md`, `docs/KB-ARCHITECTURE.md`.
- **`scripts/build-index.mjs`** → `kb/smc-kb.sqlite` (61 MB, ~30 s) + `kb/manifest.json` + `kb/build-report.json`.
  Tables: `documents`, `module_versions`, `attribute_versions`, `categories`, `version_stats`, `version_diffs`,
  `chunks`, `page_tags`, `wikilinks`, `field_citations`, `authority_tags`, `smc_nodes`, `smc_evidence`,
  `smc_records`, `smc_sources`, `smc_tasks`, `node_links`; FTS5 tables `field_fts`, `module_fts`, `chunk_fts`,
  `smc_record_fts`. Measured: 8,317 module rows / 44,009 attribute rows (six versions), 966 chunks, 12 authority
  tags, 3,241 wikilink references, 247 field citations, 158 SMC nodes, 713 records, 11,039 vault files hashed.
- **`scripts/search.mjs`** — `status`, `versions`, `diffs`, `category`, `module`, `field` (`--exact`), `desc`,
  `page` (`--kind`), `tags`, `cite`, `record` (`--repo`, `--kind`), `node`, `sql`; all accept `--json`.
- **`scripts/coverage-matrix.mjs`** — 16 categories / 37 nodes → 689 `node_links`
  (`leak-attribute` 173, `leak-module` 246, `wiki-page` 44, `raw-source` 27, `patent` 17, `court` 14,
  `contradiction` 21, `smc-evidence` 51, `gap` 96); 35/37 nodes have an exact leak identifier match, 1 has none.
- **`scripts/make-packet.mjs`** — 16 packets `smc.evidence-packet.v1` (21–45 KB JSON / 2.2–3.2k words MD);
  `scripts/lib/prompts.mjs` holds the three self-contained prompts.
- **`scripts/evidence-gaps.mjs`** — 64 prioritised retrieval targets; no network code; cooldown recorded from
  `smc_sources`.
- **`scripts/tasks.mjs`** — `list`, `candidates` (6, priority ordered, packet-linked), `prompts`, `prompt --task`,
  `export`, `import [--apply]` (imports `assets/js/task-rules.js` from this repository via a file URL, then runs
  `scripts/validate-data.mjs`, restores a backup on failure, writes a backup into `out/backups/`).
- **`scripts/validate-kb.mjs`** — 40 checks, `PASS — 40 checks passed` (with `--drift`).

### Findings worth keeping

- The vault has **9 PDFs, 2 TXT and 6 MD** in `raw/sources` (17 total), not "11 PDF, 4 MD" as the earlier audit said;
  the audit document was corrected in this commit.
- Vault PDFs are **not text-extractable** without font-CMap work: a naive zlib + `Tj`/`TJ` parser recovers glyph ids
  (`AssistantApiAudioInput`-style noise), so PDFs are inventoried with SHA-256 only and the vault's wiki page per PDF
  is indexed instead. That limitation is written into every packet.
- The vault's Google-SEO vocabulary coverage is genuinely thin: only 46 wiki-page links and 27 raw-capture links
  across 37 nodes, and 1 node (`gseo-freshness-deserves`) has no leak match at all.
- Generic identifier tokens (`title`, `locale`, `author`, `query`, `quality`) flood exact matches; they are now
  flagged `generic` (token matches > 5 distinct attributes / > 20 modules) and packets prefer distinctive ones.
- Patent/court matching must be **one term at a time with AND**; an OR over "content quality" returned unrelated
  patents (anchor re-ranking, substitution rules) and a Mozilla browser-choice exhibit.
- `tasks.mjs import --apply` adds task records into `research-tasks.json`, which makes the existing
  `collection-status.json totals.records` warning fire (713 vs 719) until the collector refreshes totals. The apply
  was therefore proven and **reverted**; the committed queue is unchanged at 5 tasks.
- Node 22's `node:sqlite` and FTS5 are available on this machine (SQLite 3.50.4); the KB scripts pass
  `--disable-warning=ExperimentalWarning --disable-warning=MODULE_TYPELESS_PACKAGE_JSON` so output stays clean.

### Next

1. Astra reads `D:\SMC Knowledge Base\packets\google-seo\gseo-quality.packet.md` and runs Prompt 1 → 2 → 3.
2. On direction: `npm run packets -- --category=<id>` for the other categories; refresh `config\seo-terms.json`
   where the matrix shows `no-leak-match` / `only-generic-leak-match`.
3. On direction: `npm run tasks -- candidates --limit=6` then `npm run tasks -- import --apply` to grow the queue.
4. Owner items still open: `workflow` scope for `.github/workflows/collect-sources.yml`, the SparkToro leak record,
   the first SMC paper, and the patent cooldown.


## 2026-12-27 — Milestone 5.3: SMC Research Papers workbench, triage, tenth repository

### Done

- **Templates (`data/research/smc-paper-templates.json`, `schema: smc.paper-templates.v1`).** `principles[]` plus three
  templates — `tpl-evidence-review` (7 sections), `tpl-node-status-audit` (6), `tpl-chain-brief` (6) — each section a
  `snake_case` id, a label, a prompt and, where required, a `minWords` count (8–40 words); 4 principles.
- **The tenth repository.** `smc-research-papers` — `dest: research-smc-papers`, `recordPrefix: spap`, kind `paper`,
  `recordsFile: data/research/smc-research-papers.json`, `templatesFile: data/research/smc-paper-templates.json`,
  `submission: owner`, source `src-owner-smc-papers` (`connectionStatus: "manual"`). The records file holds **0
  records** on purpose: it is the contract the first paper is committed into. `#/research-smc-papers` added to
  `index.html` → **17 sidebar destinations**, **26 sources across 10 repositories**.
- **Paper workbench (`assets/js/research-papers.js`).** `app.js` routes a repository that ships `templatesFile` to
  `renderPapersView()` instead of the plain records list. Panels: claim card (node, status, claim, evidence count),
  **Paper workbench** (template select, node datalist of all 158 nodes, title, summary, one textarea per template
  section with a live word-count chip `46 / 40 words` → `is-ok` / `is-short`), **Research packet**
  (`smc.research-packet.v1` JSON with the claim, its recorded evidence and the template questions), **Committed
  papers**, **Templates**, **Evidence triage** (newest-run digest + up to five suggested records per claim) and
  **Commit a paper** (paste a record JSON → validated → merged). The draft lives in `localStorage`
  (`smc.papers.draft.v1`); imported-but-uncommitted papers live in memory only and are gone on reload.
- **Pure rules (`assets/js/paper-templates.js`).** `templateFor`, `templateOptions`, `sectionsState`, `sectionState`,
  `validatePaperRecord`, `appendRevision`, `nextVersion`, `latestRevision`, `answerFor`, `paperSlug`, `PACKET_SCHEMA` —
  the view and the validator apply the same rules, so the panel cannot accept what `npm run validate` rejects.
- **Triage (`assets/js/research-triage.js`).** `buildNodeIndex` / `chainIndex` (IDF over node name + claim across all
  158 nodes), `nodeProposalsFor` (at most 5, ≥ 1.6 score, ≥ 2 distinct terms or a hit on the node's name, relative
  floor 0.45), `recordDigest` (fresh + suggested + unreviewed counts for the newest run's day), `buildResearchPacket`,
  `wordCount`. Nothing is stored: no `suggestedNode` is written back into a record.
- **Validator (`scripts/validate-data.mjs`).** Templates file validated (`tpl-` slug ids, ≥ 2 sections, ≥ 1 required
  with `minWords`, required sections must declare `minWords`, `SECTION_ID = /^[a-z0-9]+(?:_[a-z0-9]+)*$/` for section
  ids); the registry refuses `templatesFile` on a repository without `paper` records; the records file must carry the
  same `templatesFile` as the registry; an SMC paper may have `url: null`; `reviewStatus: "promoted"` is an error; every
  revision 1…n is re-checked and required answers are counted by whitespace words.
- **Owner data (uncommitted work carried into this commit).** `data/research/algorithm-leaks.json` holds one
  owner-authored record (`gleak-ipullrank-content-warehouse-docs`, iPullRank on the 2024 Content Warehouse leak) with
  the registry source `src-ipullrank-algo-leak` (`manual`); the SparkToro source and its notes were left untouched.
- **Patent discovery continued.** `discovery.maxWatch` raised 45 → 150 (data edit only, recorded in that source's
  `limitations`); `run-20261227T115828Z` (+49) took patents 45 → **94** with watch 94/150; `run-20261227T120038Z`
  added 0 at the fixed 900 ms polite delay: 52 of the 94 watched document pages answered (`lastRunRecords` 52) and
  `errors` holds four `HTTP 429 for …` entries (`MAX_ERRORS = 4` keeps a sample, so 42 pages were not retrieved).
  `data/research/research-tasks.json` was updated so the patents task describes the citation path and the raised cap.

### Verification

- `npm run validate` PASS — 158 nodes across 6 chains, 26 sources across 10 repositories (16 connected, 4 blocked,
  1 not-configured, 5 manual), **713 records, 713 unreviewed**, 5 runs logged, 0 errors, 1 pre-existing warning
  (empty repository register).
- `node --experimental-default-type=module screenshots/tmp/test-papers.mjs` and `test-triage.mjs` run clean;
  `test-paper-validate.mjs` exercises the rules directly (a complete paper passes; a promoted status, an unknown node,
  a made-up section, a missing required answer and a short answer are each rejected; a version append leaves the
  original untouched).
- Browser harness `screenshots/tmp/cdp-m53.mjs` (Edge via CDP, local preview) → **ALL CHECKS PASSED** (output kept in
  `screenshots/tmp/m53-browser-out.txt`): 17 nav links, header "SMC Research Papers" with `0 papers | 0 recorded
  versions | 3 templates`, the three templates offered, 158 node suggestions, 4 principles, the claim card
  (`Google SEO | Crawl Accessibility | 1 evidence record`, status Confirmed), 7 answer fields, the word-count chip
  (`46 / 40 words`, `is-ok`), the packet (`smc.research-packet.v1` / `tpl-evidence-review` /
  `gseo-crawl-robots-txt · confirmed`), the record (`spap-sitemap-inclusion-as-a-canonicalisation-signal`,
  `paper · unreviewed · url null`, v1 with 7 sections, `src-owner-smc-papers`), import accepted as pending and
  re-import of the same version refused ("carries no version newer than v1"), a continuation accepted as v2 (both
  versions on one card), the draft restored after a reload while the uncommitted import is not, 5 triage leads with
  the digest `713 collected records scanned | 713 unreviewed | 50 new on 2026-12-27`, `#/research-papers` still 24
  arXiv cards with no workbench, the Google SEO chain unchanged (`37 Nodes | 30 Confirmed | 7 Suspected`), and a
  390px phone: 0px overflow, Menu reachable, sheet closed, drawer opens and closes on navigation, no console errors.
  Captures `screenshots/tmp/m53-papers-{workbench,import,mobile,mobile-drawer}.png`.
- Commit **`e43f502`** (27 files, +4474/−266) pushed to `main`; then live-checked with
  `node screenshots/tmp/live-m53.mjs` against https://kevincreedycars-debug.github.io/search-marketing-chain/ —
  `index.html` 200 with the `#/research-smc-papers` link (9 repository nav links, 17 in total),
  `assets/js/research-papers.js` / `paper-templates.js` / `research-triage.js` 200,
  `data/research/smc-research-papers.json` 200 with 0 records and `templatesFile` set, `smc-paper-templates.json` 200
  (4 principles; templates 7 / 6 / 6 sections), `google-patents.json` 94 records, `collection-status.json` 5 runs
  (newest `run-20261227T120038Z`, totals 26 sources / 713 records), `sources.json` 10 repositories / 26 sources. The
  first live check 60 s after the push still served the M5.2 build (new assets 404), so the Pages rebuild takes about
  a minute and a half to a couple of minutes.

### Follow-up (same day) — patent batch throttled, D-016

- **Google Patents throttled the client, not the request rate.** `POLITE_DELAY_MS` was raised 900 → 2500 ms (now a
  default with an `SMC_POLITE_DELAY_MS` override in `scripts/collect-sources.mjs`) and a `--only=` batch was run:
  `run-20261227T123129Z` answered **0 of 94** watched pages (all `HTTP 429`), against 52 of 94 at 900 ms the run before.
  The source is therefore `connectionStatus: "error"`, `consecutiveFailures: 1`,
  `lastSuccessfulCheck: 2026-12-27T12:00:38Z`, `discoveredRecords: 52`, and its `limitations` now record the
  measurement. The 94 patents, the watch list and `discovery.maxWatch` are unchanged; the run is logged (6 runs).
- **Validator gap found and fixed.** `connectionStatus: "error"` plus the rule "auto-collected records may only come
  from a `connected` source" made the whole `google-patents.json` fail validation (94 errors). `scripts/validate-data.mjs`
  now accepts an auto-collected record from a `connected` source **or** from an `error` source that carries a
  `lastSuccessfulCheck`; `disconnected` / `blocked` / `manual` / `not-configured` still cannot own one
  (`docs/DECISIONS.md` D-016). `npm run validate` PASS — 26 sources (15 connected, 4 blocked, 1 error, 1 not-configured,
  5 manual), 713 records, 6 runs, 0 errors, 1 pre-existing warning.
- **Do not retry the patents source immediately.** Wait hours; if it still throttles, run that one batch with
  `$env:SMC_POLITE_DELAY_MS = '5000'`.

### Notes / gotchas (for the next session)

- **The discriminator for an SMC paper is `repo.templatesFile`, never `kind === 'paper'`.** arXiv records in
  `research-papers` are also `kind: "paper"` but carry no template and no revisions; scoping the rules by kind alone
  would reject all 24 arXiv records.
- **Section ids are `snake_case`** (`open_questions`, `next_checks`), not plain slugs, hence the separate `SECTION_ID`
  regex; `SLUG` is still used for record ids and template ids.
- **`Page.captureScreenshot` must go over the page-level WebSocket** on this Edge build, and the reused CDP profile
  keeps `localStorage` — the harness clears `smc.papers.draft.v1` and reloads before it starts. Run the harness with
  `--experimental-default-type=module` (static server 4188, Edge CDP 9353).
- **The workbench never writes the repository.** Import is a check-and-merge that emits JSON to paste into
  `data/research/smc-research-papers.json`; the pending list is memory-only, so a browser state can never look
  committed.
- **Patent discovery is rate-limited, not broken.** At the fixed 900 ms `POLITE_DELAY_MS` only 52 of the 94 watched
  document pages answered on the second run (`lastRunRecords` 52) and `errors` keeps four `HTTP 429 for …` entries
  (`MAX_ERRORS = 4`); the watch list, the records and the health fields are only written from a real fetch, so a
  429 run is logged honestly as +0. Further generations need pacing (wait between batches) rather than a code change;
  the raised cap leaves 56 entries of headroom.
- `screenshots/tmp/` is gitignored, so the harnesses, the capture images and this session's test scripts never appear
  in `git status`.

### Next

- Owner items: the `workflow` scope for `.github/workflows/collect-sources.yml` (still untracked, see the M5.1 entry
  below) and the SparkToro leak record (the iPullRank report is now recorded; SparkToro stays a manual source with 0
  records).
- Resume patents discovery in paced batches from watch 94/150, then M5.4 (research task engine) and M5.5 (evidence
  integration) per `docs/NEXT_STEPS.md`. Milestone 2 (evidence adjudication) stays paused: no chain file,
  `data/evidence.json` or `data/research/research-register.json` was touched.

## 2026-12-26 — Milestone 5.2: Industry News feeds, DOJ pages, patent citation discovery

### Done

- **New repository `industry-news`.** `dest: research-news`, nav label "Industry News", `recordPrefix: ind`, kind
  `industry-post`, `data/research/industry-news.json`, `submission: collector`. Seven publisher feeds, one registry
  source each: `src-sej-feed` (20), `src-seroundtable-feed` (15), `src-ahrefs-blog-feed` (10), `src-semrush-blog-feed`
  (20), `src-wordstream-blog-feed` (10), `src-bing-webmaster-blog` (10), `src-moz-blog-feed` (10) — 95 records. Each
  source carries its own `idPrefix` (`ind-sej`, `ind-srt`, `ind-ahrefs`, `ind-semrush`, `ind-wordstream`, `ind-bing`,
  `ind-moz`), so two feeds cannot mint the same id. 95/95 ids unique; published range 2021-09-01 → 2026-12-25.
- **Collector (`scripts/collect-sources.mjs`).** New `industryFeed` parser (RSS and Atom, `idPrefix`, digest entries
  skipped, headline/summary/author/categories/date/printed URL only — never the article body) and
  `KIND_LIMITS.industry-post` (commentary and second-hand reporting: it can never confirm a node). Patent
  forward-citation discovery via `patentForwardReferences` / `patentDocuments`: `src-google-patents-document-pages` now
  has `watch[]` and `discovery: { relation: "forwardReferences", assigneeFilter: "Google", maxWatch: 45 }`; only the
  "Cited By" rows printed on the watched document pages are read, only rows whose printed assignee matches are kept, the
  watch list grows up to `maxWatch`, one generation per run, and a discovered record keeps
  `details.discoveredFrom { publicationNumber, relation, citedByAssignee }`. Measured failure is written back:
  `connectionStatus` may be `error` (used to answer, now does not) or `disconnected` (never produced records), both with
  `consecutiveFailures >= 1` and the reason in `errors`.
- **Registry.** 13 new sources (7 feeds, `src-doj-google-case-2023`, `src-doj-google-remedies-exhibits-2020`, plus the
  new health fields) → **24 sources across 9 repositories** (16 connected, 4 blocked, 1 not-configured, 3 manual).
- **Validator (`scripts/validate-data.mjs`).** Accepts `error` / `disconnected` only with `consecutiveFailures >= 1` and
  a recorded reason; validates `watch[]`, `discovery` (`relation`, `assigneeFilter`, `maxWatch` ≥ watch length) and
  `idPrefix`; `totals.sources` drift is now a **warning** (error only when larger than the registry) — registering a
  source must not fail validation before the next collect.
- **Collections (local).** `run-20261226T214341Z` — 9 attempted, 9 connected, 0 failed, +181 records (court +86 → 407,
  news +95); `run-20261226T214455Z` (`--only=src-google-patents-document-pages`) — patents 9 → 45 (+36, all carrying
  `details.discoveredFrom`). Totals now 663 records across 8 files: `algorithm-updates` 13, `google-documentation` 74,
  `algorithm-leaks` 0, `google-patents` 45, `google-court-cases` 407 (court-filing 113 / trial-exhibit 294),
  `industry-news` 95, `research-papers` 24, `research-tasks` 5.
- **Dashboard.** `index.html` gained the `#/research-news` nav link (16 destinations) and the version chip now reads
  "Milestone 5 · Research automation"; `assets/js/research-repository.js` gained the `industry-post` kind label,
  `disconnected` / `error` status badges and a "Cited by &lt;publication number&gt;" chip on a discovered patent.
- **Decision (D-014).** `maxWatch` stays at **45** — no raise. The saturation is documented in that source's
  `limitations` (now 6 entries) so the ceiling is visible instead of silent.
- **Docs.** `docs/DECISIONS.md` D-014, `README.md`, `docs/ARCHITECTURE.md` (feed source shape, `discoveredFrom`,
  watch/discovery schema, refreshed run-log example and counting vocabulary), `AGENTS.md` (M5.2 mandate),
  `.clinerules/10-data-and-evidence.md` (`ind` prefix, M5.2 section), `docs/ACTIVE_MILESTONE.md`,
  `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`, `docs/NEXT_STEPS.md`, `docs/CHANGELOG.md`.

### Verification

- `npm run validate` PASS — 158 nodes across 6 chains, 24 sources (16 connected, 4 blocked, 1 not-configured, 3 manual),
  663 records, 3 runs, 0 errors, 1 pre-existing warning (empty repository register).
- Browser harness `screenshots/tmp/cdp-m52.mjs` (Edge, local preview, `Page.captureScreenshot`) → **ALL CHECKS PASSED**:
  Industry News renders 60 cards per page with header "7 of 7 registered sources connected", every record `industry-post`,
  **no kind-filter buttons** (single-kind repository), 16 nav links, nav counts 95 / 407 / 45, all four DOJ sources
  listed with `Connected` badges, 36 "Cited by" chips on Google Patents, zero overflow, no console errors. Captures:
  `screenshots/tmp/m52-news.png`, `m52-court.png`, `m52-patents.png`.
- **Live verification (commit `83c6940`).** Pushed to `main`; the live Pages site serves
  `data/research/industry-news.json` (HTTP 200, 95 records), `google-patents.json` 45, `google-court-cases.json` 407,
  `collection-status.json` newest run `run-20261226T214455Z` with 3 runs, and `index.html` carries the `#/research-news`
  nav link and the chip "Milestone 5 · Research automation".
- Not verified: the workflow-driven run — `.github/workflows/collect-sources.yml` is still untracked (same blocker as
  M5.1, below), so the run log holds local runs only.

### Notes / gotchas (for the next session)

- **`cdp-m52.mjs` needed three fixes to run at all.** `writeFileSync` must be imported from `node:fs`, not
  `fs/promises`; `Page.captureScreenshot` must be sent over a **page-level** WebSocket (the browser-level endpoint
  returned `-32601` on this Edge build); and assertions must match what the DOM actually prints — nav counters are bare
  numbers (`95`, not "95 collected records") and `kindLabel()` title-cases to "Industry post".
- **A single-kind repository deliberately renders no kind filters.** `filterBarMarkup` returns `''` when
  `counts.size < 2`; the harness asserts the filter bar is absent rather than one button wide.
- **Feed metadata kept as printed.** 10 Moz records carry `feedpress` redirect URLs and 30 records carry the publisher's
  own "The post … appeared first on …" footer in the summary; both are stored as delivered and explained in the source's
  `limitations` rather than rewritten.
- **Discovery reads only what is printed on a permitted page.** The Google Patents site search stays disallowed
  (`Disallow: /*`) and unused; discovery reads the "Cited By" rows of the document pages already being fetched, and a
  discovered number is only fetched from the **next** run on, so growth is bounded to one generation per run.
- **Watch list saturated at 45/45.** Raising `discovery.maxWatch` is a deliberate data edit (and must keep the
  validator's `maxWatch >= watch.length` rule satisfied); until then a patents run adds no new records.

### Next

- Owner items: the `workflow` scope for `.github/workflows/collect-sources.yml` (see the M5.1 entry below) and the
  SparkToro leak record submission through the Research Inbox (`src-sparktoro-document-leak` is 404, 0 records).
- Milestone 5.3 candidate per `docs/NEXT_STEPS.md`; Milestone 2 (evidence adjudication) stays paused — no chain file,
  `data/evidence.json` or `data/research/research-register.json` was touched.

## 2026-12-26 — Milestone 5.1: scheduled collection and the run log

### Done

- **Collector (`scripts/collect-sources.mjs`).** `main()` now gates each source on `isDue` (`FREQUENCY_HOURS` since
  `lastSuccessfulCheck`; `--force` and `--only=` bypass it), records a per-source outcome (connected / blocked / error /
  disconnected / check-only with its record count and message), and writes per-source health back to the registry
  (`lastRunOutcome`, `lastRunRecords`, `consecutiveFailures`, on top of `lastAttemptedCheck` / `lastSuccessfulCheck`).
  `writeRepository` returns `revised` plus `addedBySource` / `revisedBySource`; `recordChanges` compares only the
  `details` keys the incoming record reports and merges `{...previous.details, ...record.details}` so an absent key is
  preserved, not treated as a revision. Each run is appended to `data/research/collection-status.json`
  (`smc.collection-status.v1`, newest first, 30-run cap, `lastSuccessAt`, `totals`, per-repository
  `added`/`revised`/`total`/`written`, `failures[]`), and a `GITHUB_STEP_SUMMARY` table is written when the variable is
  set. Exports: `isDue, mergeRecords, recordChanges, countRecords, FREQUENCY_HOURS`.
- **Workflow (`.github/workflows/collect-sources.yml`).** Daily `17 5 * * *` UTC plus `workflow_dispatch` (`only`,
  `force`, `dry_run`), `permissions: contents: write`, `concurrency: collect-research-sources`. `collect` job:
  validate → collect with `SMC_TRIGGER` / `SMC_RUN_URL` → validate → commit and push the research files to `main`
  (outputs `changed`, `commit`, `run_id`). `deploy` job: `POST /repos/{repo}/pages/builds`, poll `pages/builds/latest`
  until the built commit matches, then poll the live `collection-status.json` until its newest `runId` matches — so a
  green run is never claimed without the live file agreeing. Needed because GitHub Pages here is `build_type: legacy`
  from `main` `/` and commits pushed with `GITHUB_TOKEN` do not trigger a build.
- **Validator (`scripts/validate-data.mjs`).** `RUN_OUTCOME` set, per-source health field checks, and a full
  `collection-status.json` block: schema, `runId` format/uniqueness, timestamp ordering, count arithmetic,
  repository/failure consistency, `totals` against the newest run, `totals.sources` against the registry (warns on
  `totals.records` drift); report line "collection status: N run(s) logged, newest …".
- **Dashboard.** `data.js` loads the run log optionally into `state.collectionStatus` (a missing file only warns).
  `research-repository.js` gained `RUN_OUTCOMES`, `RUN_TRIGGERS`, `formatMoment`, `runsForRepository`,
  `collectionRowMarkup`, `collectionMarkup` and `RUN_HISTORY_LIMIT = 5`: a "Collection runs" panel (newest-run chips,
  up to five runs relevant to the repository — a run that wrote it, or a `--only` refresh of one of its sources —
  with trigger badge, workflow link, connected/check-only/not-due/failed chips, repository total, added/revised, and
  the failure messages for its own sources), a "Last collected …" header chip, and per-source chips "last run
  connected" / "robots check only", "N records on the last run", "N consecutive failed attempts". Repositories with
  no automated source show a one-line note instead of an empty list. No new CSS: the panel reuses `.panel`,
  `.source-list`, `.source-row`, `.source-head`, `.source-meta`, `.chip`, `.badge`, `.source-errors`.
- **Docs.** `AGENTS.md` (automation mandate), `.clinerules/10-data-and-evidence.md` (collection-run rules),
  `docs/DECISIONS.md` D-013, `docs/ARCHITECTURE.md` (file tree + run-log schema), `README.md` ("Automated
  collection"), `docs/CHANGELOG.md`, `docs/CURRENT_TASK.md`, `docs/CURRENT_STATE.md`, `docs/ACTIVE_MILESTONE.md`.

### Verification

- Scratch test `screenshots/tmp/m51-merge-test.mjs`: add / no-op refresh / revision detection, `reviewStatus`,
  `nodeIds` and `firstSeen` preserved, history capped at 3, `details` preserved, `isDue` gating.
- Local collector run `node scripts/collect-sources.mjs --force`: 7/8 attempted sources connected, 1 check-only
  (Google Patents query), 0 new, 0 revised, 0 failed, 1 run logged.
- `npm run validate`: PASS — 158 nodes, 6 chains, 14 registered sources, 446 collector records, 1 run logged, 0
  errors, 1 pre-existing warning (no repository-backed research ingested).
- Desktop CDP harness (`screenshots/tmp/cdp-m51.mjs`, 1366×900): `TOTAL FAILURES: 0` — all seven repositories render
  the panel (a run row for the five automated ones, the "no automated source" note for Algorithm Leaks and Research
  Tasks), header chip "Last collected 2026-12-26 19:08 UTC", run chips (`7 of 8 sources connected`,
  `1 robots check only`, `N records in this repository`, `+0 new`, `0 revised`) and source chips (`last run
  connected`, `13 records on the last run`, `robots check only` for the patents query), zero overflow, no console
  errors, `#/google-seo` still 37 nodes / 16 categories. Screenshots reviewed: `m51-google-docs.png`,
  `m51-collection-panel.png`, `m51-sources-panel.png`.
- Mobile CDP harness (`screenshots/tmp/cdp-m51-mobile.mjs`, 390×844, dpr 2): `TOTAL FAILURES: 0`, no wide rows, no
  horizontal overflow; capture reviewed `m51m-collection-panel.png`.
- **Live verification (commit `18f7153`, 2026-12-26).** Pushed to `main`; the live Pages site serves
  `data/research/collection-status.json` (the committed local run `run-20261226T190750Z`, trigger `local`) and the
  desktop CDP harness re-run against the live URL (`SMC_BASE=https://kevincreedycars-debug.github.io/search-marketing-chain/`)
  reports `TOTAL FAILURES: 0` — all seven repository destinations render the "Collection runs" panel (5 run rows and
  the 2 "manual-only repository" notes), the header chip "Last collected 2026-12-26 19:08 UTC", the run chips
  (`7 of 8 sources connected`, `1 robots check only`, `+0 new`, `0 revised`) and the per-source outcome chips, with no
  console errors and `#/google-seo` still 37 nodes / 16 categories. This proves the run log renders live; it does
  **not** prove the workflow, because the live file still serves the local run.

### Blocked: the workflow file is not on GitHub yet

`.github/workflows/collect-sources.yml` is written and complete locally, but GitHub rejects the push:
`refusing to allow an OAuth App to create or update workflow '.github/workflows/collect-sources.yml' without
'workflow' scope`. The `gh` token in use (`kevincreedycars-debug`) carries only `gist`, `read:org`, `repo`;
`gh auth refresh -h github.com -s workflow` was started three times and each device code expired before the browser
confirmation page was approved, and there is no SSH key on this machine to fall back on. The commit (`94711d2`) was
therefore unwound with `git reset --soft 18f7153` — an unpushable ancestor would have blocked every later docs commit —
and the file is left untracked in the working tree.

To close M5.1 later, do **one** of these, then `git add .github/workflows/collect-sources.yml && git commit -m
"Milestone 5.1: daily collection workflow" && git push origin main`:

1. `gh auth refresh -h github.com -s workflow` — approve the green **Authorize github** button on the second screen,
   not just the code-entry page, then check `gh auth status` lists `workflow`.
2. Create `.github/workflows/collect-sources.yml` in the GitHub web UI and paste the local file.
3. Log in with a classic PAT that has `workflow` scope (`gh auth login --with-token`).

Then dispatch `Collect research sources` (`dry_run` first, then a full run) and confirm the bot commit, the
`POST /pages/builds` rebuild and the live `runId`. Until the file is on GitHub the daily schedule does not exist: the
run log only grows when someone runs `npm run collect` locally.

## 2026-12-26 — Milestone 4: research repositories (v0.5)

### Done

- **Data layer.** `scripts/collect-sources.mjs` fetches the registered sources (robots.txt first, 900ms politeness
  delay, `--dry` and `--only=` flags) and writes `data/research/sources.json` (8 repositories, 14 sources, measured
  `connectionStatus` — 7 connected, 4 blocked, 1 not-configured, 2 manual) plus seven records files with 446 records
  (`algorithm-updates` 13, `google-documentation` 74, `algorithm-leaks` 0, `google-patents` 9, `google-court-cases`
  321, `research-papers` 24, `research-tasks` 5). Every record is `reviewStatus: "unreviewed"` with `nodeIds: []`;
  existing `reviewStatus`, `nodeIds` and `firstSeen` are never overwritten on a re-run.
- **Validation.** `scripts/validate-data.mjs` now checks the registry (repository ids, dests, prefixes, kinds,
  `recordsFile`), each records file (record ids, unique ids, kind in the repository kinds, `sourceId` resolves,
  `reviewStatus` known, `counts` consistent) and keeps the chain checks; `kinds` on a chain is optional.
- **UI.** New `assets/js/research-repository.js`: repository header (records / unreviewed / connected sources / kinds),
  collected-records panel (description, `kindLimitations` list, kind filter buttons when ≥2 kinds, search over
  id/title/summary/URL, sort newest `publishedAt` first, `PAGE_SIZE = 60` with "Show more"), registered-sources panel
  (status badge, publisher/method/frequency/robots/found/last-check chips, note, limitations, recorded errors).
  Kind-specific `details` become chips via `DETAIL_CHIPS`, with `DETAIL_SUFFIX` (" claims") for bare numbers.
  `app.js`: `repositoryForDest()` routes from the registry, `updateCounts()` writes the record totals into the nav,
  `destroyRepositoryView()` runs on every route change. `data.js`: `loadRepositories()` loads the registry then the
  records files and only warns on failure, so chain views always still render. `index.html`: seven nav links under
  Research plus the "Milestone 4 · Research engine" chip (sidebar now 15 destinations).
- **CSS.** `/* Research repositories */` block (`.source-list/.source-row/.source-meta/.source-limits/.source-errors`,
  `.record-collected[data-kind]`, three-line `.record-summary` clamp, `.filter-row`, `.list-empty`,
  `.kind-limits`), `.nav-dot[data-engine="repo"]`, and 44px `.filter-row .btn` / `[data-list-foot] .btn` on phones.
- **Docs.** `AGENTS.md` (v0.5 mandate), `.clinerules/10-data-and-evidence.md` (repository data rules),
  `.clinerules/20-visual-and-ux.md` (repository panel language), `DECISIONS.md` D-012, `ARCHITECTURE.md` (file tree +
  registry/records schema), `NEXT_STEPS.md` (Milestone 4 renamed to research repositories, automation becomes
  Milestone 5), `README.md` (destinations, layout, `npm run collect`, repositories section), `CHANGELOG.md`,
  `CURRENT_TASK.md`, `CURRENT_STATE.md`, `ACTIVE_MILESTONE.md`. `package.json` gained `npm run collect`.

### Verification

- `npm run validate`: PASS — 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked), 14 registered sources across 8 repositories, 446 collector records (446 unreviewed), 0 errors,
  1 expected warning (no repository-backed research ingested). No chain, node, claim, status or evidence record was
  edited.
- **Desktop CDP harness** (`screenshots/tmp/cdp-repo.mjs`, 1366×900): `TOTAL FAILURES: 0`. All seven destinations
  render with matching crumb/h1, `aria-current`, nav count (13/74/0/9/321/24/5), source badges
  (`[Connected, Connected]` for court cases, `[Blocked, Blocked]` for leaks, `[Connected, Blocked, Not configured]`
  for patents) and `overflow=0`; kind filter bars only where a repository has ≥2 kinds (court cases, docs);
  court cases 60 → 120 after "Show more", Trial exhibit filter → 224 records (0 wrong kind, `aria-pressed` moved),
  search "Status Report" → 18, clearing → 60; `#/google-seo` still 37 nodes / 16 categories with no repository panel
  and the evidence panel reset to its idle prompt; no console errors. The last two chain checks now pin
  `nodes === 37`, `primaries === 16` and the idle `#evidenceBody` text (previously only `nodes > 10`), matching the
  validator's google-seo line.
- **Mobile CDP harness** (`screenshots/tmp/cdp-repo-mobile.mjs`, 390×844, dpr 2): `TOTAL FAILURES: 0` — court cases,
  algorithm leaks and Google documentation all `overflow=0`, wide nodes 0, `filterH 44`, `moreH 44`, `searchH 43`,
  record titles 13.5px, Menu/Evidence buttons present; drawer lists 15 destinations with the seven repository counts
  (13/74/0/9/321/24/5) at ≥44px and closes again; no console errors.
- Screenshots reviewed: `m04b-research-{updates,google-docs,leaks,patents,court-cases,papers}.png` and
  `m04b-m-research-court-cases.png`.
- **Commit + live verification.** Committed as `5f0fa09` ("Milestone 4: research repositories (v0.5)") and pushed to
  `main`. After ~45s the live site served `index.html` (`52e762af`, 9,965 bytes), `assets/css/app.css` (`4b3566b4`,
  44,342), `assets/js/app.js` (`1db9683f`, 10,899), `assets/js/data.js` (`155012e1`, 4,659),
  `assets/js/research-repository.js` (`fce74999`, 14,582), `data/research/sources.json` (`914d5d66`, 28,273) and all
  seven records files with SHA-256 hashes identical to the LF-normalised committed blobs (local working copies are
  CRLF, so the comparison hashes the CRLF→LF normalised text). The harness gained `SMC_BASE` + a `live-` output prefix
  so it can be pointed at the live URL without overwriting the local captures; the live run reported
  `TOTAL FAILURES: 0` (captures `live-m04b-research-*.png`, result `cdp-repo-result-live.txt`).
- Note: PNG captures of the same view are not byte-stable between runs (animation/timing), so only the served file
  hashes and DOM assertions are used as evidence, never screenshot hashes.

### Notes / gotchas

- Test waits must key on nav `aria-current="page"` plus `[data-record-list]`: a repository render keeps the previous
  view in `#view` briefly, so waiting on `#view .chain-head` alone produced false race failures.
- `.chip { white-space: nowrap }` inherited from the register list pushed a long source-title chip 105px past a 390px
  viewport; `.record-meta .chip` now wraps.
- The preview server must be started fresh (`python -m http.server 4180 --bind 127.0.0.1` from the repo root) and the
  CDP `--user-data-dir` profiles deleted between runs; stale profiles caused confusing results.
- `--screenshot` CLI writes were unreliable in this environment; use CDP `Page.captureScreenshot`.

---

### History

## 2026-12-23 — Milestone 3.3: mobile optimisation (v0.4)

### Done

- **Scope guard:** the owner approved v0.3.2 and asked for the mobile experience only. Every style change sits inside
  the `max-width: 1080px / 760px / 620px / 360px` media queries; the new markup hooks (labelled bar buttons, evidence
  sheet bar, drawer close button) are `display: none` on desktop.
- `index.html`: `viewport-fit=cover`; `#menuBtn` gained a visible "Menu" label, `#sheetBtn` an "Evidence" label (both
  `aria-label`s contain the visible text); a `.drawer-close` button beside the brand; `#evidence` split into
  `.sheet-bar` (grab handle via `::before`, "Evidence panel", Close) + `#evidenceBody`.
- `assets/js/app.js`: `overlayMode()` (`matchMedia('(max-width: 1080px)')`); `setDrawer` / `setSheet` no-op above the
  breakpoint, move focus (drawer → active nav link, sheet → `.sheet-close`, close → bar button) and are reverted by a
  `window` `resize` listener when the viewport grows; `onSelect` opens the sheet on small screens and closes it on
  deselect; a deep-linked node opens the sheet in `renderRoute`; evidence renders into `els.evidenceBody` while the
  delegated clicks stay on `els.evidence`.
- `assets/css/app.css`: sticky bar (59px, 44px labelled buttons), drawer (275px at 320, 300px above; `visibility`
  hiding; 44px links), bottom sheet (`z-index: 32`, flex column, fixed `.sheet-bar`, `.evidence-body` is the scroller
  with `overscroll-behavior: contain`), phone tier (three-row toolbar, 13px nodes, 44px nodes/toggles, 16px fields,
  tighter view/stage padding, short Expand/Collapse labels), safe-area paddings. `transition-delay: 0s` added to the
  reduced-motion rule.
- `assets/js/chain-view.js`: `has-selection` cleared at the start of `renderChainView`; expand/collapse labels as
  `.btn-long` / `.btn-short` spans (desktop keeps "Expand all" as one text run — splitting it into two runs shifted the
  buttons by 1px and broke the pixel-identical check); `[data-note]` toggles `is-active`, and phones hide the note
  unless a search or filter is active.
- **Three bugs found by testing, all fixed:** the evidence sheet was under the scrim (`.evidence` z-index 25 vs
  `.scrim` 28), so `elementFromPoint` inside the sheet returned the scrim — no taps, no scrolling, and a tap meant to
  hit Close was closing via the scrim; `has-selection` survived a chain change and dimmed every node of the next chain
  to 42% (label peak luminance 105 instead of 237); the reduced-motion rule zeroed transition durations but not the
  220ms visibility delay.
- Mandate/memory: `AGENTS.md` ("Current mobile mandate (v0.4)"), `.clinerules/20-visual-and-ux.md`, `DECISIONS.md`
  D-011, `CHANGELOG.md`, `ACTIVE_MILESTONE.md`, `CURRENT_TASK.md`, `CURRENT_STATE.md`.

### Verification

- `npm run validate`: PASS — 158 nodes / 6 chains / 35 confirmed / 123 suspected / 25 evidence records (19
  primary-checked), 0 errors, 1 expected warning.
- **Desktop pixel identity:** `git archive a2c688d` extracted to `screenshots/tmp/v032-base` and served on
  `127.0.0.1:4174` (python http.server) beside the working tree on `127.0.0.1:4173`. Captures with
  `--headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion --virtual-time-budget=20000`:
  `#/google-seo` 1920×1080 and 1366×900, `#/bing-seo` 1920×1080, `#/google-seo/gseo-discovery-sitemaps` 1920×1080 →
  0 differing pixels each (`screenshots/tmp/pixcmp.ps1`, C#-backed System.Drawing diff with a delta histogram).
- **Mobile suite** (`screenshots/tmp/mobile-suite.html`, iframe at exact viewport, `--force-prefers-reduced-motion
  --virtual-time-budget=300000`, `--dump-dom`): 320×568, 375×812, 390×844, 414×896, 768×1024, 1024×768, 1366×900,
  1920×1080 → `TOTAL FAILURES: 0` (overflow, sticky bar, labels, drawer, 8 destinations, node tap → sheet, close,
  scrim, Escape, deep link, cross-engine link, search, filter, zoom, collapse/expand, toolbar rows, breakpoint).
- **Real-time touch suite** (`screenshots/tmp/cdp-mobile.mjs`, DevTools protocol,
  `Emulation.setDeviceMetricsOverride` mobile:true dpr 2, `Input.dispatchTouchEvent` taps and drags): 320, 375, 390,
  414, 768 → `TOTAL FAILURES: 0`, no console errors. Measured: topbar 59px; Menu 81×44 (87 on tablet), Evidence 99×44
  (105); drawer 275px at 320 / 300px above; nav links ≥44px; node 239×44 at 320, 294 at 375, 309 at 390, 333 at 414;
  toggle 44×44 (40×40 tablet); sheet top 80..143 with its bottom at the viewport edge; Close 81×44 (81×40 tablet); a
  drag scrolled `#evidenceBody` 205px with page scroll unchanged; toolbar 3 rows on phones, 2 on tablets, 2 at 1366,
  1 at 1920.
- Six-chain smoke harness (`screenshots/tmp/smoke.html`): `TOTAL FAILURES: 0`.
- **Live verification** (commit `5695fed`): Pages served `assets/css/app.css` (`2c73eced…`), `assets/js/app.js`
  (`3698dfc5…`), `assets/js/chain-view.js` (`905267ce…`) and `index.html` (`91455bb0…`) byte-identical to the committed
  blobs (git hash-object vs git rev-parse), HTTP 200. `screenshots/tmp/cdp-live.mjs` (same touch suite, live BASE) at
  320/390/414 → `TOTAL FAILURES: 0`; live captures `live-m04-{320,390,414}-*.png`.
- Screenshots (gitignored `screenshots/tmp/`): `m04-{320,375,390,414}-01-chain.png`, `-02-drawer.png`, `-03-bing.png`,
  `-04-sheet.png`, `-05-sheet-scrolled.png`, `-06-inbox.png`, `m04-768-01-chain.png`, plus crops `crop-390-nodes.png`,
  `crop-390-toolbar.png`.

### Environment notes (for the next session)

- **Headless Edge clamps the window to ~496px wide**, so `--window-size=390,844 --screenshot` gives a 496px layout
  cropped to 414 — the earlier "mobile" screenshots were misleading. Use the iframe harness (`mobile-suite.html`) for
  layout checks or the DevTools protocol with `Emulation.setDeviceMetricsOverride` for true mobile viewports; the CDP
  route also gives real touch events and exact-size PNGs (`Page.captureScreenshot`, dpr 2).
- `--force-prefers-reduced-motion` makes captures deterministic (no travelling-light dash phase) — required for pixel
  comparisons; add `--virtual-time-budget=20000` or the screenshot can catch the "Loading research chains…" state.
- `Input.synthesizeScrollGesture` did not scroll in this headless build; raw `touchStart` / `touchMove` / `touchEnd`
  drags do (they revealed the scrim bug).
- `read_files` on a PNG can hold a lock: delete `m04-*.png` before regenerating or `writeFileSync` throws `EBUSY`.
- PowerShell `New-Object byte[] ($n)` fails; use `[byte[]]::new($n)` and `[System.Drawing.Bitmap]::new([string]$path)`.
  A pure-PowerShell pixel loop is unusable on 1920×1080 — `pixcmp.ps1` compiles C# with `Add-Type`.
- Local servers used: `127.0.0.1:4173` (node `serve`, working tree) and `127.0.0.1:4174` (python http.server, v0.3.2
  archive). Stop them when done.

### Next

- Owner review of the mobile layout; Milestone 2 (Bing primary-source set, ChatGPT/Claude AEO chains, research
  register, 7 suspected `google-seo` nodes) stays paused.


## 2026-12-23 — Milestone 3.2: illuminated glass panels (v0.3.2)

### Done

- **Owner decision:** the v0.3 solid 3D box aesthetic was rejected; the v0.2 look (commit `0bab68c`) was preferred for
  its "more subtle, illuminated neon appearance". Recorded as `docs/DECISIONS.md` D-010 and as the `AGENTS.md` /
  `.clinerules/20-visual-and-ux.md` design mandate.
- `assets/css/app.css` (only code file changed):
  - Deleted `.primary::before` and `.node::before` (clipped-parallelogram top faces), the 2px → 12px / 1px → 8px solid
    box-shadow side faces, the bevel insets (`inset 3px 0 0`, `inset -3px 0 0`, `inset 0 -3px 0`, `inset -2px 0 0`)
    and `--face-h`. Removed the now-unused tokens `--surface-top`, `--surface-top-2`, `--surface-mid`,
    `--surface-side`, `--rim-rgb` from `:root` and the three `[data-status]` blocks, so nothing can silently consume
    extrusion colours again.
  - `[data-status]` restored to the v0.2 values verbatim: confirmed `--surface-hi #0A5033`, `--surface-lo #063D28`,
    `--surface-deep #04281A`, `--face-edge #39E991`, `--face-glow 0, 255, 136`, `--on-surface #E6FFF3`; suspected
    `#6E4206 / #563204 / #341E03`, `#FFB347`, `255, 153, 0`, `#FFF4E2` (unchanged from 3.1a); neutral
    `#1E262E / #141A20 / #0D1216`, `#3C4854`, `120, 140, 160`. `:root` fallbacks `#1B2229 / #12181E / #0A0E12`.
  - `.primary`: `border-radius: 6px 13px 13px 6px`, `border: 1px solid rgba(var(--face-glow), 0.72)` with
    `border-left-width: 3px`, background = v0.2 12% white sheen over `--surface-hi 0% → --surface-lo 58% →
    --surface-deep 100%`, box-shadow = `0 16px 28px rgba(0,0,0,0.55)` + `0 2px 5px rgba(0,0,0,0.5)` +
    `0 0 26px rgba(face-glow, 0.22)` + lit top rim + bottom shade + `inset 0 0 20px rgba(face-glow, 0.10)`. `::after`
    under-glow back to the v0.2 size (`left 8% / right 4% / bottom -18px / height 14px`, `0.3`, blur 5px).
    `--depth-1` is now used only by `chain-view.js`.
  - `.node`: `border-radius: 4px 9px 9px 4px`, `border: 1px solid rgba(var(--face-glow), 0.34)` +
    `border-left: 3px solid var(--face-edge)`, background = v0.2 horizontal status wash
    (`rgba(face-glow, 0.16)` → transparent 54%) + 7% top sheen + graphite `#151C23 → #0E141A`, box-shadow =
    `0 10px 18px rgba(0,0,0,0.5)` + `0 1px 3px` + `0 0 14px rgba(face-glow, 0.14)` + rim insets. `.node-l3` gets the
    tighter stack; hover and `aria-pressed` use the v0.2 glow/selected wash at the v0.3 lift.
  - `--depth-1/2/3` = 6px / 4px / 3px (was 12/8/5). `chain-view.js` reads them for the stage arrow offset, the branch
    fan start (`p.right + depth`) and the child-group start (`s.bottom + depthOf - 1`), so no JS change was needed.
  - Untouched: every connector rule (halo / core / flow / dots / arrows), stage rail, sidebar, topbar, evidence panel,
    toolbar, node sizes (`min-height: 66px`, 13px / 12px type), `.branches`/`.node-children` gaps, all data files.
- The residual noted at the end of the 3.1a session (children carrying a vertical amber wash) is moot: children are back
  to the v0.2 horizontal wash over graphite.
- Mandate/memory updated: `AGENTS.md`, `.clinerules/20-visual-and-ux.md`, `docs/DECISIONS.md` (D-010), `CHANGELOG`,
  `CURRENT_STATE`, `CURRENT_TASK`, `ACTIVE_MILESTONE`.

### Verification

- `npm run validate`: PASS — 158 nodes / 6 chains / 35 confirmed / 123 suspected / 25 evidence records (19
  primary-checked), 0 errors, 1 expected warning (empty repository register).
- Scanlines (`sample.html`, x = 0.32, y 0.25–0.34): after-google `#598E77` rim then `#22664A → #033120`; v0.2 capture
  `#50816D` rim then `#1D5C42 → #04291C`. After-bing `#A18156` rim then `#80571E → #3D2301`; v0.2 `#774F1A → #382003`.
- Smoke harness (`screenshots/tmp/smoke.html` via headless Edge `--dump-dom`, no `--user-data-dir`): `TOTAL FAILURES: 0`
  on all six chains. Width probes (`probe.html#w=…&h=…&chain=…`): 414/620/1080/1366/1920 all `widest-overflow=none`,
  `faded-count=0`. `#/bing-seo` dump: 47 conn / 47 halo / 47 flow / 94 dots (47 `is-head`) / 15 arrows.
- Screenshots (gitignored `screenshots/tmp/`): `v032-before-{google,bing,master,google-sel}.png`,
  `v032-after-{google,bing,master,google-sel}.png`, `v032-after-mobile-bing.png`, crops
  `crop-v032-{google,bing}-{primary,node}.png` (via `crop.html` hash params) beside `crop-v02-primary.png`,
  `crop-v02-node.png`, `crop-after-node.png`.
- Harness notes: headless Edge `--dump-dom` produced no output when `--user-data-dir` was passed — omit it for dumps
  (keep it only for screenshot runs if cache staleness matters).
- Local preview server on port 4173 was still running from the previous session and was reused.
- Live verification (commit `a2c688d`): GitHub Pages CSS byte-identical to the committed blob (`git hash-object` =
  `03469de8f6ef6a71efb07592be81594d040a1910`, 36,492 bytes, sha256 `623d9bb6c44e0b6f…`); live `#/bing-seo` and
  `#/google-seo` screenshots bit-identical to the local captures; live DOM 47 conn / 47 halo / 47 flow / 47 head dots /
  15 arrows. Gotchas hit this session: (1) the active `gh` account had reverted to `clickslicegit`, so `git push` failed
  with 403 until `gh auth switch --user kevincreedycars-debug`; (2) comparing Pages output with a temp copy made via
  `git cat-file … | Set-Content` gives a false mismatch because PowerShell rewrites LF as CRLF — compare with
  `git rev-parse 'HEAD:assets/css/app.css'` vs `git hash-object <live file>` instead; Pages took ~30–40 s to serve the
  new CSS.

### Next

- Await owner visual approval of v0.3.2 in a real browser (desktop + mobile). Milestone 2 (Bing primary-source set,
  ChatGPT/Claude AEO chains, research register, 7 suspected google-seo nodes) stays paused until then.
- If further tweaks are requested, stay inside `--face-glow` / `--face-edge` / `--surface-hi|lo|deep` and the soft
  shadow + glow recipe; do not reintroduce top or side faces (mandate, D-010).

## 2026-12-23 — Milestone 3.1a: suspected amber restored to the v0.2 palette (v0.3.1)

### Done

- **Values retrieved from Git, not re-invented.** `git show 0bab68c:assets/css/app.css` (v0.2, `d15da39^`) holds
  `[data-status="suspected"] { --surface-hi #6E4206; --surface-lo #563204; --surface-deep #341E03; --face-edge #FFB347;
  --face-glow 255,153,0; --on-surface #FFF4E2 }`, and the v0.2 border was `rgba(var(--face-glow), 0.72)`. v0.2 connector
  tone was `#FFB347` (flow / dots / active) with `rgba(255,179,71,…)` cores and `255,153,0` glow — v0.3's amber
  connectors were already drifting pale (`#FFCF8A`, `#FFBE62`, `#FFB54C`, `#FFD08A`).
- `assets/css/app.css` (only file changed, +29/−21):
  - `[data-status="suspected"]` → `--surface-top #FFB347`, `--surface-top-2 #F59E0B`, `--surface-hi #6E4206`,
    `--surface-mid #603905`, `--surface-lo #563204`, `--surface-side #563204`, `--surface-deep #341E03`,
    `--rim-rgb 255, 153, 0`, `--face-edge #FFB347`, `--face-glow 255, 153, 0`, `--on-surface #FFF4E2`. Tokens v0.2
    never had are mapped, not invented: `--surface-mid` is the v0.2 hi→lo ramp at this file's 34% stop, `--surface-side`
    is the v0.2 lo face (confirmed uses the same side≈lo relationship), `--surface-top/-2` use the v0.2 highlight
    orange `#FFB347` and brand amber `#F59E0B`, `--rim-rgb` is the v0.2 glow triplet that drew the v0.2 border.
  - Suspected connectors: `.conn.is-susp` / `.conn.is-related` / `.conn.is-active.is-susp` → `rgba(255,179,71,…)`;
    `.conn-flow.is-susp`, `.conn-dot.is-susp`, `.conn-dot.is-related`, `.conn-dot.is-head.is-susp` (stroke `#FFF4E2`),
    `.conn-dot.is-active.is-head.is-susp` and `.conn-arrow.is-active.is-susp` → `#FFB347`; `.conn-arrow.is-susp` →
    `rgba(255,179,71,0.78)`. Halos already used `255,153,0`.
  - `.node::before` top face and `.primary` border now inherit the orange `--rim-rgb`, so the beige/bronze top face is
    gone. No structural rule, size, depth token or gradient stop was touched.
- Untouched: emerald confirmed block, neutral block, `chain-view.js` (assigns only `is-ok`/`is-susp`, holds no
  colours), `app.js`, `evidence-panel.js`, all data files, sidebar/topbar/evidence panel/controls.

### Verification

- `npm run validate`: PASS — 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked), 0 errors, 1 expected warning.
- Scanline of the rebuilt bing-seo capture (`sample.html`, x = 0.3646 of the frame): top face `#FDB54B`, face
  `#724913 → #5C3604 → #3A2202`, extrusion `#563204` / `#432702`. v0.2 master capture at the same x: `#774F1A →
  #382003`, extrusion `#3D2302` — same hue (~34°) and saturation (~0.91), brightness at or above v0.2.
- Smoke harness, all six chains: `TOTAL FAILURES: 0`. Top-level dump of `#/bing-seo`: 47 conn / 47 halo / 47 flow /
  47 head dots / 15 arrows.
- Screenshots (gitignored `screenshots/tmp/`): `amberfix-before-{bing,master,google}.png`,
  `amberfix-after-{bing,master,google}.png`, `amberfix-sel-{bing,google-susp}.png`, `amberfix-mobile-bing.png`, plus
  `crop-after-primary.png`, `crop-after-node.png` against `crop-v02-primary.png`, `crop-v02-node.png` (2× crops via
  the new `screenshots/tmp/crop.html`, same-origin server required).
- Google SEO stays visually identical; only its 7 suspected nodes and their connectors moved.
- Live verification (commit `17087dd`): Pages CSS served byte-identical to the committed blob (39,538 bytes,
  sha256 `e9319a2c…`, `--rim-rgb: 255, 153, 0` present, old `211, 177, 131` gone); live `#/bing-seo` screenshot
  bit-identical to the local capture; live DOM 47 conn / 47 halo / 47 flow / 47 head dots / 15 arrows. Pages needed
  roughly 70 seconds after the push before the new CSS appeared — poll with a cache-busting query string.

### Next

- Await human approval of the amber in a real browser. Milestone 2 (Bing primary-source set, ChatGPT/Claude AEO
  chains, research register, the 7 suspected google-seo nodes) stays paused until then.

## 2026-12-23 — Milestone 3.1: visual refinement v0.3 (3D nodes, illuminated connectors)

### Done

- **Materials calibrated from the reference, not guessed.** Sampled vertical scanlines of
  `docs/design-reference/dashboard-north-star.webp` through the Discovery bar, the Crawl eligibility bar and the
  "URL existence & signals" node, then the rendered page: reference emerald front face `#0E3823` → `#062715` with a
  lit top face `#47685F` → `#AAD3C1`; amber front face `#4D3B1C` → `#2B2014` with a top face `#6D5C3B` → `#867252`;
  emerald node body ≈ `#192F28` → `#0B1C16` with a `#6F9A8C` rim. The reference is **dark** with pale rim lighting —
  the first v0.3 attempt (bright saturated faces) was wrong and was re-tokenised.
- `assets/css/app.css`:
  - `[data-status]` blocks now declare a full material: `--surface-top-2`/`--surface-top` (lit top face),
    `--surface-hi`/`--surface-mid`/`--surface-lo`/`--surface-deep` (front-face gradient), `--surface-side` (extruded
    face), `--rim-rgb` (desaturated rim light) and `--face-glow` (glow, unchanged). Neutral keeps the same shape.
  - `--depth-1/2/3` = 12px / 8px / 5px (was 14/9/6). `chain-view.js` reads these for connector anchors, so the CSS
    faces and the SVG anchors move together.
  - `.primary`: 66px slab, 16px label, 22px icon, 24px status mark, 4px radius, `--rim-rgb` border, dark emerald/amber
    front face with a 24% top sheen, `::before` lit top face as a clipped parallelogram
    (`clip-path: polygon(0 100%, var(--depth-1) 0, 100% 0, calc(100% - var(--depth-1)) 100%)`), solid box-shadow
    extrusion stack 2px → 12px in `--surface-side`/`--surface-deep`, bevelled insets, `0 0 30px` glow, `::after`
    under-glow kept (now `z-index: -2`).
  - `.node`: 3px radius, rim-light border plus the 3px `--face-edge` accent, status-tinted body from
    `rgba(var(--face-glow), …)` over graphite, `::before` lit top face (`--face-h` 6px, 4px on `.node-l3`), solid
    extrusion 1px → 8px (5px at level 3), brighter hover and `aria-pressed` states. Node type 12.5px → 13px (12px at
    level 3); `.branches` gap 7px → 12px, `padding-top` 3px → 8px; `.node-children` gap 9px → 12px.
  - Connectors: new `.conn-halo` layer; core 1.3px → 2.1px (2.8px `.is-step`, 3.2px active, 4px active step);
    `.conn-flow` dash `7 33` (period 40, `@keyframes flow` → `-40`), 4.4s / 2.1s active; dots 1.6px stroke with filled
    `.is-head` target dots; `.conn-arrow` 0.8 alpha with per-tone drop-shadow on the active path.
  - Hierarchy: `.branches` max-width 420px → 372px (480px at ≥2200px), `.category` padding-bottom 34px → 40px,
    1420px breakpoint primary 58px / 14.5px / 20px icon, ≤760px hides `.conn-halo.is-step` alongside the other step
    layers, reduced-motion keeps `.conn-flow` at 0.45 opacity.
- `assets/js/chain-view.js`: connector emitter gains the halo path and a `conn-dot is-head` target dot (control dot
  r 3 → 3.4, head dot r 3.8 → 4.4); the stage connector now lands on the next platform's top face (`topY - 2`, was
  `- 8`) with a bigger arrowhead (±7 wide, 14 tall).
- Untouched on purpose: sidebar, topbar, evidence panel, toolbar, expand chevrons, `app.js`, `evidence-panel.js`,
  every data file, the validator. No global application bar was added.

### Verification

- `npm run validate`: PASS — 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked), 0 errors, 1 expected warning (empty repository register). `git diff --stat` = only
  `assets/css/app.css` (+228/−117) and `assets/js/chain-view.js` — research content provably unchanged.
- `node --check assets/js/chain-view.js` clean.
- Smoke harness (`screenshots/tmp/smoke.html`, headless Edge, all six chains): `TOTAL FAILURES: 0`; google-seo 52
  connectors / 52 flow / 52 halos, 2 `is-active` on deep-link selection, 8 evidence sections; bing 47 connectors.
- Width probes (`screenshots/tmp/probe.html#w=&h=&chain=`): 414×896, 620×900, 1080×900, 1366×900, 1920×1080 on
  google-seo plus 414×896 master-optimisation — all `widest-overflow=none`, `faded-count=0`, doc width ≤ viewport.
- Top-level deep-link dumps (`#/<chain>/<first node>`): google-aeo 35 conn / 35 halo / 70 dot / 35 head / 11 arrow /
  1 active; claude-aeo 35/35/70/35/11/1; master-optimisation 28/28/56/28/11/1; `has-selection` present in each.
- Screenshots in `screenshots/tmp/` (gitignored): `before-v03-1920x1080.png`, `before-v03-2560x1440.png` (captured
  from the live Pages URL before any edit), `after-v03-1920x1080.png`, `after-v03-2560x1440.png`,
  `after-v03-1920-active.png` (selected XML sitemaps — active + related paths), `after-v03-1920-master.png` (all
  amber), `after-v03-1920-bing.png`, `after-v03-mobile-414x896.png`.

### Environment notes

- Local preview: `python -m http.server 4173 --bind 127.0.0.1` works for the probes and screenshots. Iframe harnesses
  must be opened on the **same origin** as the app (`http://localhost:4173/screenshots/tmp/smoke.html`, app iframe
  `http://localhost:4173/`) or every `contentWindow` access throws `SecurityError`; `127.0.0.1` vs `localhost` counts
  as cross-origin.
- Headless Edge strips `?query` from probe URLs — all harness parameters go in the hash
  (`sample.html#src=./shot.png&vx=0.3&y0=0.25&y1=0.34&steps=44`).
- `screenshots/tmp/sample.html` is a pixel-sampling harness: it draws an image into a canvas and prints `#rrggbb` rows
  for a vertical scanline. Use it to compare the reference against rendered screenshots numerically instead of by eye.
- `--dump-dom` returns before async `setTimeout` chains finish unless the harness completes inside the virtual time
  budget; adding a `try/catch` that writes `HARNESS ERROR` into `<pre id="out">` is what surfaced the origin problem.
- PowerShell mangles em dashes and long lines in captured output; write to a file with `Out-File -Encoding utf8` and
  print only the fields you need.

### Live verification

- Pushed `d15da39` to `main`. The first push attempt was rejected (HTTP 403): Git Credential Manager had the
  `clickslicegit` GitHub account active, which has no write access to this repository. `gh auth switch --user
  kevincreedycars-debug` fixed it (both accounts were already logged in with `repo` scope). Do **not** pin
  `credential.https://github.com.username` locally — that made `gh`'s credential helper hang on a prompt instead.
- Live checks: Pages URL HTTP 200; served `assets/css/app.css` (38,758 bytes) and `assets/js/chain-view.js`
  (31,808 bytes) are byte-identical to `git show HEAD:` blobs and contain `--surface-top-2`, `--rim-rgb`,
  `conn-halo`, `is-head`. Live DOM dump of `#/google-seo/gseo-discovery-sitemaps`: 5 stage groups, 16 categories,
  37 nodes, 52 connectors, 52 halos, 52 head dots, 2 active paths, `has-selection`. Live screenshots
  `live-v03-1920x1080.png` and `live-v03-2560x1440.png` are bit-identical (matching SHA-256) to the local
  `after-v03-*` captures.

### Residual differences vs the north-star reference

- Reference has a full app bar with brand mark, wordmark and a chain dropdown; ours keeps the brand in the sidebar and
  the chain name + status legend in the topbar (deliberately — no global bar was to be added).
- Reference node rows carry a leading status icon only; ours keeps the trailing expand chevron because it is the
  only affordance for branches.
- Reference panel labels its sections Claim / Evidence / Unknowns / Optimisation actions; ours keeps the repository
  vocabulary (Claim / Explanation / Evidence / Limitations / Open questions / Recommendations).
- Reference stage brackets are slim neutral lines; ours keeps the emerald-tinted bracket with the mono stage label.
- Reference child nodes are narrower still (≈13% of canvas width) and their labels are short; ours are 372px wide
  because the research node names are full claims.
- Reference bars carry a slightly stronger outer bloom; ours keeps `0 0 30px rgba(glow, 0.20)` plus the under-glow so
  text contrast stays comfortable.
- Reference animates light packets more slowly and sparsely; ours runs a 7/33 dash at 4.4s (2.1s on the active path).

### Outstanding

- Human visual approval of the v0.3 dashboard in a real browser at desktop and mobile widths — all evidence here is
  headless Edge plus screenshot review.
- Milestone 2 (paused, not cancelled): Bing primary-source set, separate ChatGPT AEO / Claude AEO chains, seeding
  `data/research/research-register.json`, and the 7 still-suspected Google SEO nodes. Do not resume until the user has
  approved the dashboard.

## Session 2026-12-27 — M5.4 research task engine + local Google leaks vault audit

### What was asked

1. A **read-only audit** of the owner's existing local repository `D:\google-algo-wiki` — structure, formats, counts,
   primary vs secondary material, search/index/extraction capability, completeness and provenance — and whether it can
   become the foundation of a local SMC Knowledge Base without being rebuilt, to generate targeted evidence packets for
   frontier-model analysis of every Google SEO chain category. Findings to Astra **before** any implementation; do not
   modify or upload the original material.
2. **Continue M5.4 independently** (research task engine) per `docs/NEXT_STEPS.md`.

### Audit — `docs/AUDIT-GOOGLE-ALGO-WIKI.md`

Measured on disk (read-only; nothing created, edited, moved or copied out):

- 11,039 files, 71.7 MB, **not a git repository**. Top level: `README.md`, `PROJECT.md`, `SCHEMA.md`, `index.md`,
  `log.md`, a stray `algo_penalty_reference.html`, and `raw/` + `wiki/`.
- `raw/reference/` holds the hexdoc: `google_api_content_warehouse` hex packages for **six versions**
  (0.2.0 → 0.6.1) with `_outer/contents.tar.gz`, `metadata.config`, `CHECKSUM`, an `extracted/` Elixir tree
  (10,931 `.ex` files) and a per-version `factors-index.json`, plus `version-diffs.json` and `versions-summary.json`.
- Canonical `factors-index.json` (v0.4.0): **2,593 modules / 14,031 attributes / 129 categories**;
  **2,033 module summaries** and **9,520 attribute descriptions** — so `PROJECT.md`'s standing claim that descriptions
  are empty strings is out of date, and semantic (not just name) verification is possible. 789 modules/attributes cite
  internal `go/…` links, 476 carry internal markers, 6 mention `Qstar`, 30 `NSR`: the text is Google's internal proto
  commentary, not public API documentation.
- Version history: 0.2.0 and 0.3.0 identical (2,587 / 14,062 / 128); 0.4.0 is the peak; 0.4.0 → 0.5.0 deletes **2,419
  modules (93.3%)** and wipes **127 of 129 categories**; 0.6.x adds 14 legitimate public modules.
- Written knowledge: 39 `.md` files, **21 wiki pages, 79,075 words** (18 source pages, 2 analysis, 1 master reference of
  504 KB), no front matter, **3,200 wikilinks of which 3,048 are unresolved** (2,712 `factor-*`), authority tags in
  use: `[SCRUBBED]` 2,675, `[HEXDOC]` 149, `[TESTIMONY]` 60, `[SPECULATIVE]` 37, `[LIKELY]` 31, `[NOT FOUND]` 9.
- `raw/sources/` 17 captures (11 PDF practitioner articles, 2 TXT, 4 Google Search Central Markdown captures from
  2026-08-23). The single "patent" raw file is a 0.4 KB secondary blurb, not patent text.
- **Empty:** `raw/testimonies/`, `raw/assets/`, `wiki/concepts/`, `wiki/entities/`, `wiki/testimonies/` — so the whole
  DOJ testimony class named in `PROJECT.md` is missing and the 60 `[TESTIMONY]` tags rest on secondary descriptions.
- No search/index/extraction tooling at all: no SQLite/CSV/Parquet, no scripts of any kind, no saved queries; the
  extraction script that built `factors-index.json` was not kept; no git and no manifest.
- Verdict: **yes, it can be the foundation without being rebuilt** — consumed in place, read-only, as an external
  source root. Recommended architecture (proposal, not implemented): gitignored `local/sources.local.json` +
  `scripts/local-kb-index.mjs` (field index with per-version survival, page index, manifest) +
  `scripts/local-kb-packets.mjs` emitting `smc.evidence-packet.v1` per chain category into `local/kb/packets/`
  (gitignored), with `[HEXDOC]` treated as "the name exists", never as SMC `confirmed`. The vault is never vendored
  into this public repository.

### M5.4 — what was built

- `assets/js/task-rules.js` (pure): `TASK_STATES` (`open` | `in-progress` | `answered` | `blocked`), labels and badge
  mapping, `taskState`, `dueState` (overdue / soon within 7 days / unscheduled), `taskSlug`, `nextTaskId` (never
  re-uses an id), `taskTrail` (task → paper → claim → evidence, reporting a missing paper rather than assuming it) and
  `validateTaskRecord`.
- `assets/js/research-tasks.js`: the queue view for any repository whose registry entry declares the `task` kind —
  header counters per state, `aria-pressed` state filters, task cards (labelled state badge, review-date chip,
  next step, blocking sources) with a `Trail: task → paper → claim → evidence` `<details>` block, a draft workbench
  (`localStorage` `smc.tasks.draft.v1`), record JSON with copy/download, and a "Commit a task" import check that
  refuses an id already in the file.
- `app.js` routes the `task` kind there (`destroyTasksView` on navigation); `app.css` gains `.task-*` rules on the
  existing graphite surfaces; `scripts/validate-data.mjs` gains the task rules and prints the queue by state.
- Style notes: the paper workbench's `.paper-*` classes are reused for the JSON output/import blocks so the language
  stays one language; state badges use the existing `.badge-*` classes so a state is never conveyed by colour alone.

### Verification

- `npm run validate` PASS — 158 nodes, 25 evidence records, 26 sources across 10 repositories, 713 collector records,
  **5 research tasks (5 open)**, 6 runs, 0 errors, 1 known warning.
- `screenshots/tmp/test-task-rules.mjs` — 21 checks (rules + a real render with a DOM stub) all pass.
- `screenshots/tmp/test-tasks.mjs` — 11 validator cases (mutating `research-tasks.json` and
  `smc-research-papers.json`, then restoring them) behave as expected.
- `screenshots/tmp/audit-algo-wiki.mjs` — the read-only measurement script behind the audit numbers.
- Not verified: human visual review of the task view in a real browser; the live Pages build of this commit.

### Shell quirks seen again

- `npm run validate` prints a literal `pm run validate` prefix from PowerShell; Node's
  `MODULE_TYPELESS_PACKAGE_JSON` warning on stderr makes `node` exit "1" even when every check passes — read the check
  lines, not the exit code.
- A script under `screenshots/tmp/` must import the app with `../../assets/js/…`, not `./assets/js/…`.

### Outstanding

- Human visual review of `#/research-tasks` in a real browser (desktop and 390px).
- Astra's decision on the local-vault integration (`docs/AUDIT-GOOGLE-ALGO-WIKI.md` §8–§9).
- Milestone 2 still paused; owner items still open: `workflow` scope for `.github/workflows/collect-sources.yml`, the
  SparkToro leak record, the first SMC paper, and the patent throttle pause.


