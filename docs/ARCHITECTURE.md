# ARCHITECTURE — Search Marketing Chain

## Shape of the system

```text
data/                     research content (source of truth, edited by agents/Astra)
  chains/*.json           one file per engine chain
  master-optimisation.json optimisation actions + cross-engine links
  evidence.json           evidence records referenced by node.evidence
  research/               repository-backed validated research register
    research-register.json validated research entries (app-allocated RES-#### ids)
    sources.json          source registry: repositories[] + sources[] with measured connection status
    <repository-id>.json   collected records for one repository (counts, kindLimitations, records[])
assets/
  css/app.css             design system
  js/app.js               router, shell, sidebar counters, drawer/sheet, toasts
  js/chain-view.js        chain stage rendering, connectors, search, filters, zoom, node selection
  js/evidence-panel.js    right-hand contextual evidence panel
  js/research-store.js    localStorage research store + export/import
  js/research-view.js     Research Inbox and Research Ingested views
  js/research-repository.js read-only repository view (collected records + registered sources)
  js/data.js              data loading + derived progress counters
index.html                single page shell (hash routing)
scripts/validate-data.mjs offline data integrity validator (npm run validate)
scripts/collect-sources.mjs source collector: fetches, writes records files + connection status
```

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
      "connectionStatus": "connected",   // connected | blocked | not-configured | manual — measured, never assumed
      "lastAttemptedCheck": "2026-12-26",
      "lastSuccessfulCheck": "2026-12-26",
      "discoveredRecords": 9,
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
  "collectedAt": "2026-12-26T16:22:09Z",
  "counts": { "total": 9, "unreviewed": 9, "reviewed": 0, "promoted": 0, "excluded": 0, "kinds": { "patent": 9 } },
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
