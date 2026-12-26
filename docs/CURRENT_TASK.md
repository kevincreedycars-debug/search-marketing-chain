# CURRENT TASK

## Task

Milestone 5.1 — Research Intelligence Automation: scheduled collection and the run log.

- **Scheduled collector:** `.github/workflows/collect-sources.yml` runs `npm run validate` → `npm run collect` →
  `npm run validate` daily at 05:17 UTC and on `workflow_dispatch` (`only`, `force`, `dry_run`), commits the changed
  research files to `main`, then requests a Pages build and polls the live `collection-status.json` until the new
  `runId` is served.
- **Due-gating and per-source health:** `scripts/collect-sources.mjs` fetches a source only when its registered
  `collectionFrequency` has elapsed (`--force` / `--only=` bypass), writes `lastRunOutcome`, `lastRunRecords` and
  `consecutiveFailures` to the registry, and appends each run to `data/research/collection-status.json`
  (`smc.collection-status.v1`, newest first, 30-run cap).
- **Visible in the dashboard:** the repository view shows a "Collection runs" panel for the runs that concerned that
  repository, a "Last collected" header chip and each source's last outcome and record count.

A collector run is a **log, not adjudication**: no run changes a node `status`, adds an evidence record or edits a
record's `reviewStatus`, `nodeIds` or `firstSeen`. Evidence adjudication (Milestone 2) is still **paused**.

## Definition of done

- `.github/workflows/collect-sources.yml` committed and dispatched at least once (dry run and live) with the bot
  commit, the Pages rebuild and the live `runId` verified.
- `data/research/collection-status.json` validated by `npm run validate` (schema, run ids, ordering, counts, totals)
  with no errors.
- Desktop (1366×900) and mobile (390×844) CDP harnesses pass for all seven repository destinations and `#/google-seo`
  still renders 37 nodes.
- Project memory, mandate rules, decision record and changelog updated; committed, pushed, live-verified.

## Status

In progress on 2026-12-26 — code, data, docs and local verification complete; commit, push, workflow dispatch and live
verification pending. See `docs/SESSION_NOTES.md` → "Milestone 5.1".

Next: dispatch `Collect research sources` (`dry_run` first, then live) and verify the bot commit, the Pages rebuild and
the live `runId`; then Milestone 5.2 (source expansion and Google-patent discovery).
