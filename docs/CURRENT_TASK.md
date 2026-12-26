# CURRENT TASK

## Task

Milestone 4 — Research repositories (v0.5): surface the collected research repositories as first-class destinations
with their records and their source health.

- **Seven new destinations:** Algorithm Updates, Google Documentation, Algorithm Leaks, Google Patents, Google Court
  Cases, Research Papers, Research Tasks, listed under Research in the sidebar (15 destinations in total).
- **Registered source health:** `data/research/sources.json` declares 8 repositories and 14 sources with their
  publisher, collection method and frequency, robots policy, access, connection status, last attempted/successful
  check, discovered records, limitations and recorded errors. Status is measured by `scripts/collect-sources.mjs` from
  a real fetch — a source is never marked connected because its URL is listed.
- **Collected records, read-only:** seven records files hold 446 records (13 / 74 / 0 / 9 / 321 / 24 / 5), all
  `reviewStatus: "unreviewed"`. The view pages them 60 at a time, filters by kind, searches record id / title / summary
  / URL, sorts newest `publishedAt` first, and links each record to its primary source. Nothing in the view writes to
  a chain, a node, `evidence.json` or the register.

Evidence adjudication (Milestone 2) is **paused**, not cancelled: no claim, status, note, evidence record or node ID
was edited, and no collected record is linked to a node.

## Definition of done

- `data/research/sources.json` + seven records files, validated by `npm run validate` (registry, records, kinds,
  `sourceId` resolution, counts) with no errors.
- Repository routing and nav counters derived from the registry (`app.js`, `data.js`), seven nav links in `index.html`,
  a repository view in `assets/js/research-repository.js`, styled in `assets/css/app.css`.
- Desktop CDP harness passes for all seven destinations (header, `aria-current`, nav count, source badges, paging,
  kind filter, search, clear, zero overflow, no console errors) and `#/google-seo` still renders 37 nodes.
- Mobile (390×844) harness passes: no horizontal overflow, 44px filters and pager, 43px search field, drawer lists
  the seven repositories with counts and closes.
- Project memory, mandate rules and changelog updated; committed, pushed and live-verified on GitHub Pages.

## Status

Complete on 2026-12-26 — committed as `5f0fa09`, pushed to `main` and verified live on GitHub Pages (served assets
hash-identical to the committed blobs; desktop harness re-run against the live URL → `TOTAL FAILURES: 0`). See
`docs/ACTIVE_MILESTONE.md` → "Milestone 4 — Research repositories". New files:
`assets/js/research-repository.js`, `scripts/collect-sources.mjs`, `data/research/sources.json` and the seven records
files; edited `index.html`, `assets/js/app.js`, `assets/js/data.js`, `assets/css/app.css`,
`scripts/validate-data.mjs`. Research chains, evidence and the register are untouched (6 chains, 80 categories,
158 nodes, 35 confirmed / 123 suspected, 25 evidence records). Fixed while verifying: record chips wrapping on
phones, records panel placed above the sources panel, kind limitations as a list, `claimsCount` unit suffix.

Next: the owner's review of the seven repository destinations; Milestone 2 stays paused (Bing primary-source set,
separate ChatGPT AEO / Claude AEO chains, `data/research/research-register.json`, 7 suspected `google-seo` nodes).
See `docs/ACTIVE_MILESTONE.md` and `docs/CHANGELOG.md`.
