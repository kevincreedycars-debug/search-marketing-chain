# CURRENT TASK

## Task

Milestone 5.2 — Research Intelligence Automation: source expansion (Industry News feeds, two more DOJ case pages,
patent forward-citation discovery).

- **Industry News repository:** `industry-news` (`dest: research-news`, nav label "Industry News", `recordPrefix: ind`,
  kind `industry-post`, `data/research/industry-news.json`) collects seven publisher RSS feeds — Search Engine Journal,
  Search Engine Roundtable, Semrush, Ahrefs, WordStream, the Bing Webmaster blog and Moz — one registry source each with
  its own `idPrefix`. Records are the publisher's own headline, summary, author, categories and printed URL.
- **DOJ coverage:** `src-doj-google-case-2023` (16 records) and `src-doj-google-remedies-exhibits-2020` (70 records)
  bring Google Court Cases to 407 records across four DOJ sources.
- **Patent discovery:** `src-google-patents-document-pages` follows the "Cited By" rows printed on its watched document
  pages, keeps only rows naming the configured assignee, grows `watch[]` up to `discovery.maxWatch` (45, one generation
  per run), and stores `details.discoveredFrom` on each discovered record — 36 discovered, patents 9 → 45.
- **Measured failure written back:** `connectionStatus` may be `error` or `disconnected`, never inferred; the validator
  requires `consecutiveFailures >= 1` and a reason, and the view shows a labelled badge.
- **Visible in the dashboard:** the new `#/research-news` destination, the `industry-post` kind label, the
  `disconnected`/`error` badges and a "Cited by …" chip on discovered patents.

Expansion is **coverage, not adjudication**: no repository work changes a node `status`, adds an evidence record or
edits a record's `reviewStatus`, `nodeIds` or `firstSeen`. Evidence adjudication (Milestone 2) is still **paused**.

## Definition of done

- Registry holds 24 sources across 9 repositories with measured connection status; eight records files hold 663
  records, every one `reviewStatus: "unreviewed"` with `nodeIds: []`.
- Two collection runs logged (`run-20261226T214341Z`, `run-20261226T214455Z`) with 0 failures among attempted sources.
- `npm run validate` PASS (validator accepts `error`/`disconnected`, `watch`, `discovery`, `idPrefix`; `totals.sources`
  drift is a warning).
- Browser harness `screenshots/tmp/cdp-m52.mjs` passes for the three affected repositories and `#/google-seo` is
  unaffected.
- Project memory, mandate rules, decision record (`D-014`) and changelog updated; committed.

## Status

Complete on 2026-12-26: code, registry, records, docs and the browser harness all pass, `npm run validate` is clean
(0 errors, 1 pre-existing warning), the milestone is committed (`83c6940`) and the live GitHub Pages site serves it
(`industry-news.json` 95 records, patents 45, court 407, newest run `run-20261226T214455Z`, 16 nav links).

Two owner items remain open and are **not** part of this milestone's code: the `workflow` scope needed to push
`.github/workflows/collect-sources.yml` (see `docs/SESSION_NOTES.md` → "Blocked: the workflow file is not on GitHub
yet"), and submitting the SparkToro leak record through the Research Inbox (its article is 404, so
`src-sparktoro-document-leak` stays a manual-entry source with 0 records).

Next: Milestone 5.3 as set out in `docs/NEXT_STEPS.md`; the workflow file stays the first thing to land once the owner
provisions the scope.
