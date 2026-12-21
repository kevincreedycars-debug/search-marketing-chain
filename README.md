# Search Marketing Chain

An interactive, evidence-classified research dashboard for SEO and AEO. It maps the factors that plausibly
influence organic ranking in Google and Bing and answer visibility in Google AEO, ChatGPT and Claude, then bridges
them with a Master Optimisation chain of cross-engine actions.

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
| Google SEO | Organic ranking and visibility in Google Search. |
| Bing SEO | Organic ranking and visibility in Bing and Copilot. |
| Google AEO | Visibility in Google AI Overviews and AI Mode. |
| ChatGPT AEO | Visibility in ChatGPT answers that search the web. |
| Claude AEO | Visibility in Claude answers that use web search. |
| Master Optimisation | Cross-engine optimisation actions linked to the engine nodes that supply the reasoning. |
| Research Inbox | Browser-local capture, dedupe, triage and note-taking for sources. |
| Research Ingested | Browser records marked ingested, plus the committed repository research register. |

## Run locally

```bash
npm run serve      # npx serve on http://localhost:4173
npm run validate   # offline data integrity check (node scripts/validate-data.mjs)
```

Serve the folder over HTTP. Opening `index.html` from disk does not work, because the app loads ES modules and
`data/*.json` with `fetch`.

## Repository layout

```text
index.html                   single page shell, hash routing
assets/css/app.css           design system and 3D chain stage
assets/js/app.js             router, shell, sidebar, sidebar counters, drawer/sheet, toasts
assets/js/chain-view.js      chain stage, connectors, search, filters, zoom, node selection
assets/js/evidence-panel.js  contextual evidence panel
assets/js/research-store.js  localStorage research store, export/import
assets/js/research-view.js   Research Inbox and Research Ingested views
assets/js/data.js            data loading and derived counters
data/chains/*.json           one file per engine chain
data/master-optimisation.json optimisation actions with cross-engine links
data/evidence.json           evidence records cited by nodes
data/research/research-register.json committed, validated research
scripts/validate-data.mjs    data integrity validator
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

## Project memory

`AGENTS.md`, `.clinerules/` and `docs/` hold the research integrity rules, architecture, decisions, milestone state
and changelog. Start from `docs/STARTUP.md` and `docs/CURRENT_STATE.md` before editing anything.
