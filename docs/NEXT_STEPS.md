# NEXT STEPS

## Milestone 2 — Evidence adjudication (recommended next)

1. **Adjudicate Google SEO chain against primary sources.** Work category by category, in order: URL discovery, crawl
   accessibility, rendering, indexing, canonicalisation, query interpretation, candidate retrieval, intent, relevance,
   link analysis, authority, content quality, freshness, page experience, spam adjustments, result presentation.
   Progress: categories 1–4 adjudicated 2026-12-21 (11 nodes, all confirmed; next: canonicalisation).
2. **Record evidence properly.** Every promotion to green needs an `evidence.json` record with `primaryChecked: true`
   and a scope note that limits the claim to what the source actually states.
3. **Build the Bing SEO primary-source set.** Bing Webmaster Guidelines are client-rendered; capture their text via
   a retrieval method that renders JavaScript, or use official Bing Webmaster blog posts, before promoting nodes.
4. **Write separate AEO chains.** Do not copy Google AEO into ChatGPT AEO or Claude AEO; each engine's
   retrieval/answer pipeline must be evidenced independently (OpenAI and Anthropic documentation, help centres,
   published behaviour).
5. **Research register.** Start `data/research/research-register.json` with the first ingested items carried over from
   the Inbox, so repository-backed research begins to exist.

## Milestone 3 — Workflow depth

- Optimisation action → research node coverage matrix and gap detection (which actions lack cross-engine evidence).
- Per-engine audit checklists derived from confirmed nodes.
- Import/export merge review UI (diff between local `localStorage` research and the repository register).

## Milestone 4 — Research repositories (complete, v0.5, 2026-12-26)

Delivered: the seven commit-backed repositories as first-class destinations, 14 registered sources with measured
connection status and 446 collected records (read-only). See `docs/ACTIVE_MILESTONE.md` and `docs/DECISIONS.md`
D-012. Optional follow-ups, only on direction:

- Refresh the repositories by re-running `npm run collect` (`node scripts/collect-sources.mjs`); the four blocked sources stay blocked
  until a permitted retrieval route exists.
- A record → research-node link (adjudication), which needs Milestone 2 and is the only path from a record to green.

## Milestone 5 — Automation (design only for now)

- Article retrieval and extraction into draft research records for Astra review.
- Evidence adjudication workflow with Astra sign-off.
- Monitoring and re-review scheduling based on `lastReviewed` dates.
