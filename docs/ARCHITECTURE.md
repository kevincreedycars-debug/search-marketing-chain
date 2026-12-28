# ARCHITECTURE — Search Marketing Engine

## Shape of the system

```text
data/                     research content (source of truth, edited by agents/Astra)
  chains/*.json           one file per engine chain
  master-optimisation.json optimisation actions + cross-engine links
  evidence.json           evidence records referenced by node.evidence
  optimisation-modules.json the 15-field module interface, 10 integration interfaces and 12 modules (M8)
  website-registry.json  the website registry: persistence contract, 16-field interface, portfolios, synthetic websites (M9)
  website-connectors.json the connector contracts for 10 platforms and data sources (M9)
  website-audit-demo.json the one committed audit record: a synthetic demonstration produced by the real engine
                         against the bundled fixture site (M10)
  research/               repository-backed validated research register
    research-register.json validated research entries (app-allocated RES-#### ids)
    sources.json          source registry: repositories[] + sources[] with measured connection status
    <repository-id>.json   collected records for one repository (counts, kindLimitations, records[])
assets/
  css/app.css             design system
  js/app.js               router, shell, sidebar counters, drawer/sheet, toasts
  js/architecture.js      architecture map (default route): ten layers, 53 modules, derived maturity,
                          per-layer rails and travelling-light flows, module expand/collapse
  js/module-rules.js      optimisation-module interface rules: plan order, states, evidence reading, labels (M8)
  js/optimisation-modules.js the Optimisation Modules view: digest, plan, integration interfaces, module interface (M8)
  js/website-rules.js     website registry rules: domains, ids, duplicates, validation, connections, eligibility (M9)
  js/website-store.js     browser-local website registry (localStorage smc.websites.v1), never the committed file (M9)
  js/websites.js          the Websites view: portfolios, registry, Add Website, matrices, contracts, detail (M9)
  js/audit-rules.js       the audit checks (30, 19 implemented / 11 blocked), evaluateChecks, checkCoverage,
                          the priority formula and the task engine — one rules file for runner, validator, tests, view (M10)
  js/website-audits.js    the Website Audits view: overview, crawl history, coverage, module status, task queue,
                          findings by module, blocked checks, pages collected; localhost-only bridge probe (M10)
  js/chain-view.js        chain stage rendering, connectors, search, filters, zoom, node selection
  js/evidence-panel.js    right-hand contextual evidence panel
  js/research-store.js    localStorage research store + export/import
  js/research-view.js     Research Inbox and Research Ingested views
  js/research-repository.js read-only repository view (collected records + registered sources)
  js/research-papers.js   SMC Research Papers workbench (claim card, answer form, packet, import, commit JSON)
  js/paper-templates.js   paper template rules: sections, word minimums, record shape
  js/research-triage.js   read-only node suggestions + collection digest
  js/data.js              data loading + derived progress counters
index.html                single page shell (hash routing)
scripts/validate-data.mjs offline data integrity validator (npm run validate)
scripts/validate-audit-demo.mjs the rules for the committed demonstration audit record (M10)
scripts/collect-sources.mjs source collector: fetches, writes records files, connection status + collection run log
scripts/crawl.mjs         the local read-only crawler: robots.txt, sitemaps, HTML observations (the int-crawl reader) (M10)
scripts/audit.mjs         the audit engine CLI: add / crawl / audit / run / import-sf / tasks / report / demo / serve (M10)
scripts/audit-store.mjs   the private SQLite audit store (gitignored audit/), STORE_INTERFACE, snapshots (M10)
scripts/sf-import.mjs     Screaming Frog CSV import into the same observation shape (M10)
scripts/audit-server.mjs  loopback read-only bridge (127.0.0.1:8789) for the private store (M10)
scripts/fixture-site.mjs  serves scripts/fixtures/test-site on loopback: the controlled crawl target (M10)
scripts/test-audit-rules.mjs / scripts/test-crawl-engine.mjs  npm run test:audit / test:crawl (M10)
audit/                    the private audit store (gitignored): smc-audit.sqlite — never committed or served (M10)
.github/workflows/collect-sources.yml  daily collector run (05:17 UTC) + manual dispatch, commits, then rebuilds Pages
```

## The audit engine (M10)

```text
registered website (the private store's websites table; for the demonstration, the synthetic registry record)
  ↓  npm run audit -- add --id web-name --domain … --base https://…
scripts/crawl.mjs        one host, declared user agent, robots.txt obeyed, delay, maxPages / maxDepth / pathPrefix
  ↓  observation: config, robots, sitemap, pages[] (status, redirect chain, timing, HTML observations), links[], errors[]
scripts/audit-store.mjs  saves the crawl snapshot (SQLite, gitignored audit/) and reads it back for a re-audit
  ↓
assets/js/audit-rules.js 30 checks → 19 findings states (passed / failed / not applicable / insufficient data /
  ↓                      blocked / not implemented) → 1 task per failed check (stable id, priority formula, history)
scripts/audit-store.mjs  saves the run, its findings and the tasks
  ↓  snapshotFor / auditDoc  (smc.website-audits.v1)
scripts/audit-server.mjs loopback read-only bridge  →  assets/js/website-audits.js  (#/website-audits)
                         or, for the public page only: data/website-audit-demo.json (a synthetic demonstration)
```

- **Two sources, one shape.** The committed demonstration record and the private store export the same snapshot, so
  one renderer serves both and the page always names the source it is showing.
- **Never mixed.** A real audit never enters `data/`; the demonstration never claims to be a real website.
- **Nothing writes a website.** The engine reads public output, stores findings, proposes tasks; a person (or a
  later, assisted module) makes the change.

## The change engine (M11)

```text
audit task (failed or observed) + the owner's declared intent (website.intent)
  ↓  npm run change -- propose --website <id>
assets/js/change-rules.js   planProposals → a proposal (exact element rewrite) or a manual implementation task
  ↓                         approvalGate: approval at the exact version, risk, adapter, permission, backup,
scripts/change-engine.mjs                        verification, rollback, dependency, staleness, duplicate run
  ↓  npm run change -- approve --proposal <id>   → approval record (version + state hashes)
scripts/exec-adapters.mjs   adp-static-files: read → validate → dry run → capture → apply → read back
  ↓  (data/execution-adapters.json is the registry; WordPress / WooCommerce / Shopify / Magento are planned)
scripts/audit.mjs           re-crawl the site (includeUrls) and re-run every check
  ↓  assets/js/change-rules.js verificationResult: verified | failed | incomplete
scripts/audit-store.mjs     proposals, versions, approvals, executions, snapshots, observations,
  ↓                         verifications, rollbacks, events  (SQLite, gitignored audit/)
scripts/change-server.mjs   loopback control bridge (127.0.0.1:8790, POST /action with confirm: true)
  ↓                         → assets/js/website-audits.js: the changes panel and its controls
scripts/change-server.mjs   rollback: restore the captured file, re-crawl, verify the finding is back
```

- **The write is the narrow part.** One adapter, four low-risk kinds, one exact element rewrite per change, a
  uniqueness check, a snapshot before the write, and a gate that refuses anything not explicitly approved.
- **The audit bridge stays read-only.** Approving and executing use a second loopback server; a page that is not
  served from this machine is refused, and GitHub Pages never calls it.
- **Verified means the technical issue is resolved** on a fresh crawl and a fresh audit, with no unintended change and
  no new failed check. It never means a ranking, traffic or revenue outcome.

## Data model

```jsonc
// data/chains/google-seo.json
{
  "id": "google-seo",              // stable chain id
  "prefix": "gseo",               // node id prefix
  "engine": "google",             // google | bing | openai | anthropic | all
  "kind": "seo",                  // seo | aeo | optimisation
  "name": "Google SEO",
  "status": "provisional",        // the chain's own research maturity
  "updated": "2026-12-21",
  "categories": [
    {
      "id": "gseo-crawl",
      "name": "Crawl Accessibility",
      "summary": "…",
      "nodes": [
        {
          "id": "gseo-crawl-robots-txt",
          "name": "robots.txt directives",
          "status": "confirmed",       // confirmed | suspected
          "claim": "exactly what is claimed",
          "explanation": "…",
          "evidence": ["ev-google-robots-doc"],
          "limitations": ["…"],
          "questions": ["…"],
          "recommendations": ["…"],
          "related": ["gseo-crawl-meta-robots"],
          "relations": [{ "to": "gseo-crawl-meta-robots", "type": "parallel" }],
          "children": [ /* same node shape, deeper level */ ],
          "lastReviewed": "2026-12-21"
        }
      ]
    }
  ]
}
```

`relations[].type` is one of `sequential`, `parallel`, `conditional`, `feedback`.

```jsonc
// data/master-optimisation.json — same category/node shape plus links
"links": [{ "chain": "google-aeo", "node": "gaeo-extract-passages" }]
```

```jsonc
// data/evidence.json
{
  "id": "ev-google-canonical-doc",
  "type": "official-documentation",   // official-documentation | leak | court-document | research-paper
                                      // | patent | controlled-experiment | industry-observation
  "title": "Consolidate duplicate URLs",
  "publisher": "Google Search Central",
  "url": "https://developers.google.com/…",
  "date": "2026-12-21",
  "primaryChecked": true,             // fetched and read by the agent on `date`
  "scope": "What the source does and does not support.",
  "notes": "…"
}
```

```jsonc
// data/research/sources.json — registry
{
  "version": 1,
  "updated": "2026-12-26",
  "repositories": [
    {
      "id": "google-patents",
      "name": "Google Patents",
      "dest": "research-patents",        // hash destination (#/research-patents)
      "recordPrefix": "gpat",            // record id prefix (never re-used)
      "kinds": ["patent"],
      "recordsFile": "data/research/google-patents.json",
      "storage": "repository",           // repository | browser-local
      "submission": "watchlist",         // collector | watchlist | owner
      // a templated repository (smc-research-papers, M5.3) also declares
      // "templatesFile": "data/research/smc-paper-templates.json"
      "tagline": "…",
      "description": "…"
    }
  ],
  "sources": [
    {
      "id": "src-google-patents-document-pages",
      "name": "Google Patents document pages",
      "publisher": "Google Patents",
      "repository": "google-patents",
      "url": "https://patents.google.com/…",
      "collectionMethod": "…",
      "collectionFrequency": "…",
      "automated": true,
      "parser": "…",
      "robotsPolicy": "…",
      "access": "…",
      "connectionStatus": "connected",   // connected | blocked | not-configured | manual | error | disconnected
                                        // — measured by a real fetch, never assumed
      "lastAttemptedCheck": "2026-12-26",
      "lastSuccessfulCheck": "2026-12-26",
      "discoveredRecords": 45,
      "watch": ["us8024326b2", "…"],     // document pages read one at a time (never the disallowed search endpoint)
      "discovery": {                     // optional: grow the watch list from the cited-by rows (M5.2)
        "relation": "forwardReferences",
        "assigneeFilter": "Google",      // only rows whose printed assignee matches
        "maxWatch": 45                   // hard ceiling; the validator refuses a cap below the watch length
      },
      "errors": [],
      "limitations": ["…"],
      "notes": "…"
    }
  ]
}
```

```jsonc
// data/research/google-patents.json — one repository's collected records
{
  "version": 1,
  "repository": "google-patents",
  "name": "Google Patents",
  "prefix": "gpat",
  "recordKinds": ["patent"],
  "sourceIds": ["src-google-patents-document-pages"],
  "updated": "2026-12-26",
  "collectedAt": "2026-12-26T21:44:55Z",
  "counts": { "total": 45, "unreviewed": 45, "reviewed": 0, "promoted": 0, "excluded": 0, "kinds": { "patent": 45 } },
  "kindLimitations": { "patent": "A patent describes a mechanism its applicant chose to claim. …" },
  "records": [
    {
      "id": "gpat-us20260339967a1",       // permanent, never re-used
      "repository": "google-patents",
      "kind": "patent",
      "sourceId": "src-google-patents-document-pages",
      "title": "Distance Based Search Ranking Demotion",
      "summary": "…",
      "url": "https://patents.google.com/patent/US20260339967A1/en",
      "publishedAt": "2026-10-29",
      "provenance": "auto-collected",
      "reviewStatus": "unreviewed",       // unreviewed | reviewed | promoted | excluded
      "nodeIds": [],                      // adjudication links a record to research nodes; always [] until reviewed
      "details": { "publicationNumber": "US20260339967A1", "assignees": ["Google LLC"], "claimsCount": 20 }
    }
  ]
}
```

Records are **read-only pointers**. Presenting a record never changes a chain node's `status` or adds an evidence
record; `nodeIds` stays empty until an adjudication pass (Milestone 2) links it.

Two further registry shapes came with M5.2:

```jsonc
// a publisher feed in data/research/sources.json — one source per feed, one shared `industryFeed` parser
{
  "id": "src-sej-feed", "repository": "industry-news",
  "url": "https://www.searchenginejournal.com/feed/",
  "collectionMethod": "http-rss", "collectionFrequency": "daily",
  "parser": "industryFeed", "idPrefix": "ind-sej"   // ids look like ind-sej-<slug>, so two feeds cannot collide
}
```

```jsonc
// a discovered patent record in data/research/google-patents.json
"details": {
  "publicationNumber": "US11816114B1", "assignees": ["Google LLC"], "claimsCount": 20,
  "discoveredFrom": { "publicationNumber": "US8024326B2", "relation": "forwardReferences", "citedByAssignee": "Google" }
}
```

A record discovered through a citation shows `discoveredFrom` as a "Cited by …" chip in the repository view. The
collector follows one generation per run: only the citation rows of the documents watched at the start of the run are
read, and the discovered numbers are watched from the next run on.

`connectionStatus` is written only by the collector from a real fetch. `error` (a source that used to answer stopped
answering) and `disconnected` (a source that never produced records) both require `consecutiveFailures >= 1` and a
recorded reason in `errors`; the validator enforces that and the views show them as labelled badges.

### SMC Research Papers (M5.3)

The tenth repository, `smc-research-papers` (`dest: research-smc-papers`, `recordPrefix: spap`, kind `paper`,
`submission: owner`, source `src-owner-smc-papers`), is the one repository the owner writes. It is also the only one
that declares `templatesFile`, and that field — not `kind: "paper"` — is what marks a repository as templated, so the
24 arXiv `paper` records in `research-papers` keep their original rules.

```jsonc
// data/research/smc-paper-templates.json — smc.paper-templates.v1
{
  "version": 1, "schema": "smc.paper-templates.v1", "updated": "2026-12-27",
  "principles": ["A paper reports evidence that is already recorded. …"],   // 4 statements, shown in the workbench
  "templates": [
    {
      "id": "tpl-evidence-review",         // tpl-<slug>
      "name": "Evidence review",
      "purpose": "…",
      "sections": [
        { "id": "findings",                // SECTION_ID (snake_case), not the record SLUG
          "label": "What the evidence shows",
          "prompt": "…",
          "required": true,                // required sections must declare minWords
          "minWords": 40 }                 // 8–40 across the 3 templates
      ]
    }
  ]
}
```

Templates shipped: `tpl-evidence-review` (7 sections), `tpl-node-status-audit` (6) and `tpl-chain-brief` (6).

```jsonc
// a paper record in data/research/smc-research-papers.json
{
  "id": "spap-sitemap-inclusion-as-a-canonicalisation-signal",   // spap-<slug>, permanent
  "repository": "smc-research-papers", "kind": "paper",
  "title": "…", "summary": "…",
  "url": null,                             // allowed only in this repository: the paper has no external URL
  "publishedAt": "2026-12-27",
  "sourceId": "src-owner-smc-papers",
  "provenance": "owner-authored",
  "reviewStatus": "unreviewed",            // never "promoted": a paper is not evidence
  "nodeIds": ["gseo-crawl-robots-txt"],    // the node the paper is about (optional, must exist)
  "details": {
    "templateId": "tpl-evidence-review", "templateName": "Evidence review",
    "revisions": [
      { "version": 1, "importedAt": "2026-12-27", "template": "tpl-evidence-review",
        "templateSchema": "smc.paper-templates.v1", "packetSchema": "smc.research-packet.v1",
        "sections": [{ "id": "question", "label": "Question", "answer": "…" }] }
    ]
  },
  "firstSeen": "2026-12-27", "lastSeen": "2026-12-27"
}
```

The flow is template → research packet (`smc.research-packet.v1`: the template, the principles, the chain/node and the
records that concern it) → the answered packet imported back → record JSON the owner commits. Import merge rule: a new
id is accepted; an existing id is accepted only when the incoming revision continues at `latest + 1`, and the earlier
revisions are kept verbatim. The workbench keeps the draft in `localStorage` (`smc.papers.draft.v1`) and the pending
list in memory, and **never writes the repository** — `data/research/smc-research-papers.json` holds 0 records until the
owner commits one. `assets/js/paper-templates.js` mirrors the validator's rules (`scripts/validate-data.mjs`);
`assets/js/research-triage.js` suggests nodes for a record and builds the collection digest, read-only
(`docs/DECISIONS.md` D-015).

### Collection run log (`data/research/collection-status.json`)

```jsonc
// example: the run-20261226T214455Z snapshot (the file's newest run is run-20261227T120038Z; live totals: 26
// sources, 713 records across nine records files)
{
  "version": 1,
  "schema": "smc.collection-status.v1",
  "updated": "2026-12-26",                     // date of the newest run
  "collectedAt": "2026-12-26T21:44:55Z",       // newest run start
  "runId": "run-20261226T214455Z",             // newest run (run-YYYYMMDDTHHMMSSZ, unique, permanent)
  "trigger": "local",                          // schedule | workflow_dispatch | local | push
  "workflowRunUrl": null,                      // GitHub Actions run URL when a workflow triggered it
  "startedAt": "…", "finishedAt": "…",
  "lastSuccessAt": "2026-12-26T21:45:44Z",     // newest full run with at least one connected source
  "totals": {
    "sources": 24, "automated": 16, "attempted": 1, "checkOnly": 0, "skippedNotDue": 0,
    "uncollectable": 0, "succeeded": 1, "failed": 0, "added": 36, "revised": 0, "records": 663
  },
  "runs": [                                    // newest first, capped at 30
    {
      "runId": "run-20261226T214341Z",
      "trigger": "local", "partial": false, "only": null,   // partial = a --only= single-source refresh
      "startedAt": "…", "finishedAt": "…", "workflowRunUrl": null,
      "attempted": 9, "checkOnly": 0, "skippedNotDue": 8, "succeeded": 9, "failed": 0,
      "added": 181, "revised": 0,
      "repositories": [
        { "repository": "google-court-cases", "total": 407, "added": 86, "revised": 0, "written": true },
        { "repository": "industry-news", "total": 95, "added": 95, "revised": 0, "written": true }
      ],
      "failures": [{ "sourceId": "src-…", "outcome": "blocked", "message": "…" }]
    }
  ]
}
```

The run log is a record of what the collector attempted and what changed. It never edits a node, an evidence record or
a record's `reviewStatus`; the repository views show the runs beside the sources and `docs/DECISIONS.md` D-013 records
the rules (due-gating, per-source health fields, the Pages rebuild the workflow requests after committing).

Counting vocabulary, kept identical in the collector, the validator and the views:

- `totals.sources` — every source in the registry at the time of the newest run (26 in the current log). Because that is
  a snapshot, registering a source makes it smaller than the registry until the next collect: the validator warns on
  that drift and only errors when the total is *larger* than the registry (M5.2, `docs/DECISIONS.md` D-014).
- `totals.automated` — sources flagged `automated: true` (16): the ones the collector is expected to fetch records from.
- `attempted` — every source the run actually called this time: the automated ones that were due plus a check-only
  robots verification such as the Google Patents site search (`src-google-patents-query`), which never yields records.
  The `--only=` run of 2026-12-27 shows the minimum (1, the newest run in the file).
- `checkOnly` — attempted sources that only verified access; `succeeded` — attempted sources that returned records;
  `failed` — attempted sources that did not (outcome blocked / error / disconnected); `skippedNotDue` — automated
  sources whose `collectionFrequency` had not elapsed; `uncollectable` — registry sources with no parser (manual,
  not-configured and browser-local ones).
- `added` / `revised` — new records and existing records whose reported details changed; `totals.records` — the record
  count across the repository files after the run (713 today).

### Website registry and connector contracts (M9)

Two committed files describe the sites the optimisation modules are scoped to; the owner's real inventory stays in the
browser store `smc.websites.v1`.

```jsonc
// data/website-registry.json — smc.website-registry.v1
{
  "schema": "smc.website-registry.v1", "version": 1, "updated": "2026-12-28",
  "name": "Website registry", "purpose": "…", "note": "…",
  "persistence": {
    "tier": "synthetic-committed",              // synthetic-committed | browser-local | private-backend
    "backend": "none",
    "privateBackend": { "available": false, "provider": "supabase", "status": "not-configured", "note": "…" },
    "committedFile": "data/website-registry.json",
    "browserKey": "smc.websites.v1",
    "rules": ["The committed registry holds synthetic records only …", "…"]
  },
  "interface": [ { "key": "domain", "label": "Domain", "kind": "domain", "required": true, "note": "…" } ],
  "portfolios": [ { "id": "pf-ecommerce", "name": "E-commerce portfolio", "kind": "ecommerce", "description": "…" } ],
  "websites": [
    {
      "id": "web-northwind-gear",              // web-<slug>, permanent
      "name": "Northwind Gear",
      "domain": "northwind-gear.example",      // bare host; committed records must use a reserved name
      "record": "synthetic",                   // synthetic in the file; browser-local in smc.websites.v1
      "portfolioId": "pf-ecommerce",
      "stack": { "cms": "wordpress", "commerce": "woocommerce" },
      "type": "ecommerce-store",
      "objectives": ["organic-revenue", "ai-citations"],
      "markets": ["United Kingdom"], "languages": ["en-GB"],
      "engines": ["google-seo", "bing-seo", "google-aeo"],
      "connections": [
        { "connector": "conn-gsc", "status": "missing-credentials", "credentialState": "none",
          "requirement": "Read-only Search Console access to the property (webmasters.readonly).",
          "error": "", "lastAttemptedAt": null, "lastSuccessAt": null, "validatedAt": null, "testRef": "", "note": "…" }
      ],
      "history": [],                           // audit / change references; empty until one is recorded
      "notes": "…", "addedAt": "2026-12-28", "lastReviewed": "2026-12-28"
    }
  ]
}
```

`status` is one of `connected`, `blocked`, `missing-credentials`, `not-configured`, `error`, `disconnected`,
`manual`. `connected` needs `validatedAt`, `testRef` and `lastSuccessAt`, and a synthetic record may never carry it;
the browser store refuses `connected` outright. A failed state needs the message that explains it. A
credential-looking key is refused anywhere in either file — a connection records `credentialState`
(`none` | `owner-held`), never a value.

```jsonc
// data/website-connectors.json — smc.website-connectors.v1
{
  "schema": "smc.website-connectors.v1", "version": 1, "updated": "2026-12-28",
  "connectorInterface": [ { "key": "testStatus", "label": "Test status", "kind": "enum", "required": true, "note": "…" } ],
  "connectors": [
    {
      "id": "conn-wordpress", "name": "WordPress", "kind": "cms",      // cms | commerce | crawl | search-console | analytics | ads | platform
      "interface": "int-cms",                                           // the M8 integration interface it serves
      "platforms": ["wordpress"],                                       // [] = applies to every website
      "access": "read-only",
      "auth": { "method": "…", "requirements": ["…"], "permissions": ["…"], "credentialStorage": "Owner-held only …" },
      "data": ["…"], "notCovered": ["…"],
      "validation": { "check": "…", "success": "…", "failure": "…" },
      "errorHandling": ["…"],
      "testStatus": "untested",                 // untested | fixture-tested | read-verified | failed
      "testNotes": "…", "limitations": ["…"]
    }
  ]
}
```

A `read-verified` connector must carry `testedAt` and `testRef`; no other connector may carry them. All ten connectors
are `untested` today: nothing in this repository reads a live property.

```jsonc
// localStorage smc.websites.v1 — the owner's own websites (assets/js/website-store.js)
{ "version": 1, "schema": "smc.website-registry.local.v1", "savedAt": "…", "websites": [ { "id": "web-…", "record": "browser-local", "…": "…" } ] }
```

The rules live once in `assets/js/website-rules.js` (`normaliseDomain`, `isSyntheticDomain`, `nextWebsiteId`,
`findDuplicateWebsite`, `validateWebsiteInput`, `applyConnectionChange`, `connectorsForWebsite`, `dataAvailability`,
`connectionCounts`, `moduleEngines`, `moduleEligibility`, `outstandingRequirements`, `auditReadiness`,
`registrySummary`). `moduleEligibility` reuses `planModules` and `integrationIndex` from `assets/js/module-rules.js`, so
the plan and the bridge cannot disagree: a module is eligible for a website when every integration interface it needs
is covered for that site (implemented in the M8 registry, or served by a connected connector) and every dependency is
eligible too. Eligible means "its data is in place for a future audit"; it never makes a planned module executable
(`docs/DECISIONS.md` D-028).

## Rendering approach

- **No build step.** Native ES modules, loaded from `index.html`. Works on GitHub Pages as-is.
- **Hash routing** (`#/google-seo`, `#/research-inbox`, `#/node/gseo-crawl-robots-txt`-style deep links via
  `#/google-seo/gseo-crawl-robots-txt`) so the static host needs no rewrite rules.
- **Vertical waterfall.** Each category is a layered extruded "stage platform"; primary nodes sit on the platform and
  branch to subnodes. Connectors are an SVG overlay in layout coordinates, recomputed on layout changes
  (`ResizeObserver`, debounced) rather than per-scroll.
- **3D without a runtime download.** CSS perspective, translated Z-layers and stepped extrusion shadows plus animated
  SVG connector flow. Three.js was evaluated and deferred: it adds a CDN/network dependency and pointer-hit complexity
  for the same visual result at this node count. Decision recorded in `docs/DECISIONS.md`.
- **Scale.** One delegated click listener on the stage; node DOM is created once per chain render; filtering toggles
  classes and connector visibility. Thousands of nodes remain workable because nothing is animated per node at rest.

## Research persistence

- `assets/js/research-store.js` owns `localStorage["smc.research.v1"]`.
- `assets/js/website-store.js` owns `localStorage["smc.websites.v1"]` — the owner's own websites (M9). The committed
  registry `data/website-registry.json` holds synthetic records only, and a credential is never stored in either place
  (`docs/DECISIONS.md` D-028).
- `assets/js/research-papers.js` owns `localStorage["smc.papers.draft.v1"]` (one in-progress paper draft). The pending
  import list is memory only, so a reload restores the draft but never re-queues an uncommitted import.
- Records: `id`, `title`, `url`, `addedAt`, `engines[]`, `status` (`pending` | `under-review` | `ingested`), `notes`,
  `findings`, `nodeIds[]`, `reviewedAt`, `ingestedAt`.
- URL dedupe uses a normalised key (lower-cased host, no trailing slash, tracking parameters stripped).
- Export writes a versioned JSON envelope; import validates shape, skips duplicates, reports counts.
- Validated research lives in `data/research/research-register.json` and is only changed by commits, so locally
  stored research is always distinguishable from repository-backed validated research.

## Extension points (Milestone 2+)

- `scripts/` for an article fetcher/extractor that proposes research records.
- `data/research/research-register.json` as the merge target for adjudicated findings.
- Audit and monitoring modules as new views behind the same router, reading the same `data/` contract.
