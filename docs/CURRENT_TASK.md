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

Nearly complete on 2026-12-26. Code, data, docs, local harnesses and the **live** harness against the Pages URL all
pass (`TOTAL FAILURES: 0`, commit `18f7153`). One item cannot be completed from this machine: the workflow file
`.github/workflows/collect-sources.yml` exists locally but GitHub refuses the push — the `gh` token has no `workflow`
scope and the device-code refresh was never confirmed. The file is left untracked in the working tree; the commit was
unwound so later documentation pushes still work. See `docs/SESSION_NOTES.md` → "Blocked: the workflow file is not on
GitHub yet" for the three ways to land it.

Next: land the workflow file (owner action: `gh auth refresh -h github.com -s workflow`, then
`git add .github/workflows/collect-sources.yml && git commit && git push`), dispatch it and confirm the bot commit,
the Pages rebuild and the live `runId`; then Milestone 5.2 (source expansion and Google-patent discovery).
