# Cline rule 10 — data, evidence and IDs

## Data files

- Chain data: `data/chains/<chain-id>.json` (google-seo, bing-seo, google-aeo, chatgpt-aeo, claude-aeo).
- Optimisation chain: `data/master-optimisation.json`.
- Evidence records: `data/evidence.json`.
- Repository-validated research: `data/research/research-register.json`.
- Presentation code must never hardcode chain content, node names or progress numbers.

## ID conventions (permanent, never re-used)

- Category: `<chain-prefix>-<slug>` e.g. `gseo-crawl`.
- Node: `<category-id>-<slug>` e.g. `gseo-crawl-robots-txt`.
- Child node: `<parent-node-id>-<slug>` e.g. `gseo-crawl-robots-txt-disallow`.
- Optimisation action: `moc-<category-slug>-<action-slug>`.
- Evidence: `ev-<short-slug>`.
- Research entry: `RES-0001`, `RES-0002`, … allocated monotonically by the app.

Chain prefixes: `gseo`, `bseo`, `gaeo`, `caeo` (ChatGPT AEO), `claeo` (Claude AEO), `moc`.

## Evidence discipline

- `status` on a node is either `"confirmed"` (green) or `"suspected"` (orange). Orange is the default.
- A node may only be `"confirmed"` when `evidence` cites at least one record with `primaryChecked: true`
  that supports the exact claim as worded, and the claim is scoped to what the source states.
- Every node needs: `claim`, `explanation`, `evidence`, `limitations`, `questions`, `recommendations`, `related`, `lastReviewed`.
- Never invent URLs, quotes, dates, patents or test results. If unsure, record an outstanding question instead.
- New nodes default to `"suspected"` with `lastReviewed` set to the date they were added.

## Compatibility

Any schema change must be backward compatible or include a migration in `assets/js/research-store.js`
and a note in `docs/DECISIONS.md`. Run `npm run validate` after any data edit.
