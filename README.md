# Search Marketing Engine

An interactive, evidence-classified research dashboard for SEO and AEO. It maps the factors that plausibly
influence organic ranking in Google and Bing and answer visibility in Google AEO, ChatGPT and Claude, then bridges
them with a Master Optimisation chain of cross-engine actions.

The platform lands on its **architecture map** (`#/architecture`): nine layers and 47 modules in the order a
signal travels through the system, each stating whether it is live, local only, paused or still planned. The
*Search Marketing Chain* is the optimisation chain inside the Engine; the repository, the Pages URL and the
`smc` storage prefix keep their original names.

Static site: plain HTML, CSS and native ES modules. No build step, no framework, no backend, no API keys, no
runtime dependencies.

## Evidence rule

- **Green = confirmed.** The exact claim is supported by a source that was fetched and read, and the claim is
  worded only as far as that source goes.
- **Orange = suspected.** The default state: unconfirmed, partially supported, untested or unreviewed.
- A patent does not prove deployment, correlation does not prove causation, a leak is scoped to its context, and an
  article asserting something never promotes a node to green.
- The chains are **conceptual research maps**, not verified representations of any engine's algorithm execution
  order.

Every node opens a contextual evidence panel with its claim, explanation, evidence records, limitations, open
questions, recommendations, related nodes and (for optimisation actions) the engine nodes it links to.

## Destinations

| Destination | What it holds |
| --- | --- |
| Architecture | The platform map (landing route): ten layers, 53 modules, their maturity and what each holds. |
| Google SEO | Organic ranking and visibility in Google Search. |
| Bing SEO | Organic ranking and visibility in Bing and Copilot. |
| Google AEO | Visibility in Google AI Overviews and AI Mode. |
| ChatGPT AEO | Visibility in ChatGPT answers that search the web. |
| Claude AEO | Visibility in Claude answers that use web search. |
| Master Optimisation | Cross-engine optimisation actions linked to the engine nodes that supply the reasoning. |
| Optimisation Modules | The optimisation-module registry: 12 modules declared against one standard interface, the orchestration plan and the integration interfaces they wait on. |
| Websites | The website registry: portfolios, the synthetic committed websites, the Add Website workflow (browser-local), the data availability and module eligibility matrices and the connector contracts. |
| Website Audits | The audit engine's output and the controlled change workflow: the audit overview, crawl history, data coverage, module check coverage, the task queue, the proposed changes with their approval queue, before-and-after, execution, verification and rollback records and the implementation history, findings by module, blocked checks — the synthetic demonstration record on Pages, the private local store through the bridge on localhost. |
| Research Inbox | Browser-local capture, dedupe, triage and note-taking for sources. |
| Algorithm Updates | Google Search status incidents — core, spam and ranking disruptions as announced. |
| Google Documentation | Google Search Central documentation and blog changes from Google's own feeds. |
| Algorithm Leaks | Published reporting on leaked internal search documentation, with its provenance. |
| Google Patents | Watched Google patent documents on search ranking and retrieval. |
| Google Court Cases | DOJ antitrust filings, opinions, the 2020 trial exhibit index and the remedies exhibits. |
| Industry News | Search industry and vendor publications collected from each publisher's own RSS feed. |
| Research Papers | Scholarly works on retrieval, ranking and generative search (OpenAlex). |
| Research Tasks | Owner-authored open research questions and next checks. |
| SMC Research Papers | The owner's own templated, versioned papers, drafted in the workbench and committed by hand. |
| Research Ingested | Browser records marked ingested, plus the committed repository research register. |

The nine repository destinations show collected records **read-only** together with the measured health of the
sources that feed them; no record changes a node's claim or status. SMC Research Papers is the one repository whose
records are written by the owner: the workbench emits record JSON and never writes the file itself.

**The website registry holds synthetic records only.** `data/website-registry.json` names example websites on
reserved `.example` domains; the owner's real websites are added in the browser and stay in `localStorage
smc.websites.v1`. No credential is stored anywhere, no connector is connected, and no page crawls, audits or changes
a website from the public site.

**The audit engine runs on your machine.** `npm run audit -- add …` and `npm run audit -- run --website <id>` crawl a
website you are allowed to crawl, run the audit checks and write the findings and optimisation tasks to a private
SQLite store (`audit/smc-audit.sqlite`, gitignored). Nothing about that audit is committed or served. The public
Website Audits view shows one committed synthetic demonstration record (`data/website-audit-demo.json`), produced by
the same engine against the bundled fixture site; `npm run audit:serve` plus the dashboard on
`http://localhost:4173` shows your own audits instead.

**The change engine is controlled.** An audit task plus the intent you declare becomes a proposal; nothing is written
until you approve that exact version, the page is checked again, the pre-change state is captured, and the change is
verified by a fresh crawl and a fresh audit. One adapter is implemented and it edits a controlled local working copy
only (`adp-static-files`); WordPress, WooCommerce, Shopify and Magento are declared boundaries with no code.
`npm run change -- help` lists the steps; `npm run change:serve` opens the loopback control bridge (127.0.0.1:8790)
the local dashboard's Approve / Execute buttons talk to. The public Pages dashboard shows the synthetic demonstration
and no control at all.

## Run locally

```bash
npm run serve      # npx serve on http://localhost:4173
npm run validate   # offline data integrity check (node scripts/validate-data.mjs)
npm run collect    # re-fetch the registered sources into data/research/*.json (network)
npm run test:modules  # unit checks for the optimisation-module rules
npm run test:websites # unit checks for the website registry rules, the browser store and module eligibility
npm run test:audit    # unit checks for the audit checks, the finding vocabulary and the task engine
npm run test:crawl    # the crawler, the private store and the loopback bridge against the fixture site
npm run test:changes  # unit checks for the change rules, the approval gate and the adapter rewrites
npm run test:lifecycle # the change lifecycle end to end on a working copy of the fixture site
npm run test:bridge   # the loopback control bridge: approve, execute, refuse, roll back

npm run audit -- help     # the audit engine: add, crawl, audit, run, import-sf, tasks, report, demo, serve
npm run audit:demo        # run the demonstration audit against the bundled fixture site
npm run audit:serve       # read-only loopback bridge (127.0.0.1:8789) for the private audit store
npm run change -- help    # the change engine: intent, propose, approve, reject, execute, verify, rollback, history
npm run change:serve      # loopback control bridge (127.0.0.1:8790) for the dashboard's approval controls
```

Serve the folder over HTTP. Opening `index.html` from disk does not work, because the app loads ES modules and
`data/*.json` with `fetch`.

## Repository layout

```text
index.html                   single page shell, hash routing
assets/css/app.css           design system and 3D chain stage
assets/js/app.js             router, shell, sidebar, sidebar counters, drawer/sheet, toasts
assets/js/architecture.js    architecture map: layers, modules, derived maturity, rails and flows
assets/js/optimisation-modules.js optimisation-module registry view: digest, plan, integrations, interface
assets/js/module-rules.js    optimisation-module rules (states, dependency order, placeholder-vs-implemented)
assets/js/websites.js        website registry view: portfolios, registry, Add Website, matrices, contracts, detail
assets/js/website-rules.js   website registry rules (domains, duplicates, connections, module eligibility)
assets/js/website-store.js   browser-local website registry (localStorage smc.websites.v1)
assets/js/chain-view.js      chain stage, connectors, search, filters, zoom, node selection
assets/js/evidence-panel.js  contextual evidence panel
assets/js/research-store.js  localStorage research store, export/import
assets/js/research-view.js   Research Inbox and Research Ingested views
assets/js/research-repository.js read-only repository view (records + registered sources)
assets/js/research-papers.js SMC Research Papers workbench (draft, packet, import, commit JSON)
assets/js/paper-templates.js paper template rules (sections, minimums, record shape)
assets/js/research-triage.js read-only node suggestions and the collection digest
assets/js/data.js            data loading and derived counters
data/chains/*.json           one file per engine chain
data/master-optimisation.json optimisation actions with cross-engine links
data/optimisation-modules.json optimisation-module registry: interface, integrations, modules
data/website-registry.json   website registry: persistence contract, interface, portfolios, synthetic websites
data/website-connectors.json connector contracts for the ten platforms and data sources
data/evidence.json           evidence records cited by nodes
data/research/research-register.json committed, validated research
data/research/sources.json   source registry: repositories and sources with connection status
data/research/collection-status.json  collection run log (newest first, 30 runs)
data/research/smc-paper-templates.json paper templates for the SMC Research Papers workbench
data/research/<repo>.json    collected records for one repository (read-only pointers)
scripts/validate-data.mjs    data integrity validator
scripts/test-module-rules.mjs  unit checks for the optimisation-module rules (npm run test:modules)
scripts/test-website-rules.mjs unit checks for the website registry rules (npm run test:websites)
scripts/collect-sources.mjs  source collector: writes records files, connection status and the run log
.github/workflows/collect-sources.yml  daily collection run (05:17 UTC), manual dispatch, Pages rebuild
docs/, .clinerules/, AGENTS.md  project memory and development harness
```

## Working with the data

- Research content lives only in `data/`. Presentation code never hardcodes chain content or progress numbers.
- IDs are permanent: category `<prefix>-<slug>`, node `<category-id>-<slug>`, child node `<parent-node-id>-<slug>`,
  optimisation action `moc-<category>-<action>`, evidence `ev-<slug>`. Prefixes: `gseo`, `bseo`, `gaeo`, `caeo`,
  `claeo`, `moc`.
- New nodes start as `"suspected"` with `lastReviewed` set to the date they were added.
- Every node needs `claim`, `explanation`, `evidence`, `limitations`, `questions`, `recommendations`, `related` and
  `lastReviewed`. `relations[].type` is one of `sequential`, `parallel`, `conditional`, `feedback`.
- A node may only be `"confirmed"` when it cites at least one evidence record with `primaryChecked: true`.
- Run `npm run validate` after every data edit; it fails on schema, ID, evidence-discipline and cross-reference
  problems.

## Research storage

- The inbox and ingested views use `localStorage["smc.research.v1"]`; nothing leaves the browser.
- Statuses: `pending` → `under-review` → `ingested`. Records keep their notes, findings, engine tags, node links
  and dates, and can be exported and imported as versioned JSON.
- Marking a record ingested in the browser is a workflow state, not proof that it entered repository data. Validated
  research lives in `data/research/research-register.json` and only changes through commits.

## Research repositories

- `data/research/sources.json` declares every repository and source: publisher, collection method and frequency,
  robots policy, access, connection status, last check dates, discovered counts, limitations and recorded errors.
- `connectionStatus` (`connected` / `blocked` / `manual` / `not-configured` / `error` / `disconnected`) is written by
  `node scripts/collect-sources.mjs` from a real fetch attempt — a listed URL is never assumed to work, and a source
  that stops answering says so instead of disappearing.
- Each repository's records live in `data/research/<repository-id>.json`; they are pointers to primary sources
  (`url`, `publishedAt`, `provenance`) with `reviewStatus: "unreviewed"` and empty `nodeIds` until adjudication.
- The dashboard renders them read-only: kind filters, search, 60 records per page and the source cards. Nothing there
  edits research data, and `npm run validate` checks the registry, the records and their counts.
- `industry-news` holds publisher RSS items from seven feeds as `industry-post` records (headline, summary, author,
  categories, date — never the article text); each source's `idPrefix` keeps the ids of different feeds apart.
- Patent discovery follows the "Cited By" rows printed on the watched Google Patents pages, keeps the rows naming the
  configured assignee, and grows the watch list up to `discovery.maxWatch`. A discovered record carries
  `details.discoveredFrom`, shown as a "Cited by …" chip. One watch list is watched per run: newly found numbers are
  followed from the next run on.
- `smc-research-papers` is the owner-written repository. Its templates (`data/research/smc-paper-templates.json`,
  `smc.paper-templates.v1`) define the questions — `tpl-evidence-review`, `tpl-node-status-audit`, `tpl-chain-brief` —
  and each required section carries a `minWords` minimum. A paper is a versioned report (`spap-…`,
  `details.revisions[]` 1…n): draft it in `#/research-smc-papers`, copy the emitted record JSON and commit it into
  `data/research/smc-research-papers.json`. A paper is never an evidence record and can never be `promoted`.

## Automated collection (Milestone 5)

- `.github/workflows/collect-sources.yml` runs the collector daily at 05:17 UTC and on demand (`workflow_dispatch`
  inputs: `only`, `force`, `dry_run`). It validates the data, collects, validates again, commits and pushes to `main`,
  then asks GitHub Pages to rebuild and polls the live `collection-status.json` until the new `runId` is served.
  The file was published on 2026-12-31 (commit `c84391a`); its first run, the manual dispatch `run-20261231T140605Z`,
  committed 51 new records as `7f7464f`, and the schedule fired on its own on 2027-01-01 (`run-20270101T134541Z`, +5
  records). Local `npm run collect` runs stay available and write to the same log.
- Each run is logged in `data/research/collection-status.json` (newest first, capped at 30): trigger, timings,
  sources attempted/connected/failed, robots check-only count, records added or revised per repository and the
  failure messages. Each source also carries `lastRunOutcome`, `lastRunRecords` and `consecutiveFailures` in
  `data/research/sources.json`.
- Sources are fetched only when their registered `collectionFrequency` is due; `force` (or `--force`) overrides that
  and `only` (or `--only=<source-id>`) refreshes a single source.
- Collector runs are a log, not adjudication: no run changes a node's `status`, adds an evidence record or edits a
  record's `reviewStatus`.
- The repository views show the runs for their own sources ("Collection runs" panel) and each source card shows its
  last outcome and record count.

## Project memory

`AGENTS.md`, `.clinerules/` and `docs/` hold the research integrity rules, architecture, decisions, milestone state
and changelog. Start from `docs/STARTUP.md` and `docs/CURRENT_STATE.md` before editing anything.
