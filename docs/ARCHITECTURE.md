# ARCHITECTURE — Search Marketing Chain

## Shape of the system

```text
data/                     research content (source of truth, edited by agents/Astra)
  chains/*.json           one file per engine chain
  master-optimisation.json optimisation actions + cross-engine links
  evidence.json           evidence records referenced by node.evidence
  research/               repository-backed validated research register
assets/
  css/app.css             design system
  js/app.js               router, shell, sidebar counters, drawer/sheet, toasts
  js/chain-view.js        chain stage rendering, connectors, search, filters, zoom, node selection
  js/evidence-panel.js    right-hand contextual evidence panel
  js/research-store.js    localStorage research store + export/import
  js/research-view.js     Research Inbox and Research Ingested views
  js/data.js              data loading + derived progress counters
index.html                single page shell (hash routing)
scripts/validate-data.mjs offline data integrity validator (npm run validate)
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
