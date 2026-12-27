# CURRENT TASK

## Task

Milestone 5.3 — the SMC Research Papers workbench: templates, a research packet, validated record import and the tenth
repository (done 2026-12-27).

- **Repository:** `smc-research-papers` (`dest: research-smc-papers`, nav label "SMC Research Papers",
  `recordPrefix: spap`, kind `paper`, `data/research/smc-research-papers.json` — 0 records by design,
  `templatesFile: data/research/smc-paper-templates.json`, source `src-owner-smc-papers` manual). Sidebar: 17
  destinations; registry: 26 sources across 10 repositories.
- **Templates:** four principles and three templates (`tpl-evidence-review` 7 sections, `tpl-node-status-audit` 6,
  `tpl-chain-brief` 6) with `snake_case` section ids, prompts and `minWords` on the required sections (8–40 words).
- **Workbench** (`#/research-smc-papers`): claim card, answer form with live word-count chips, research packet
  (`smc.research-packet.v1`), committed papers, templates, evidence triage (newest-run digest + up to five suggested
  records per claim) and "Commit a paper" (paste a record JSON → validated → listed as waiting to be committed). The
  draft is browser-local (`smc.papers.draft.v1`); the pending list is memory-only; **the workbench never writes the
  repository** — the owner pastes the emitted JSON and commits it.
- **Record shape:** `spap-<slug>`, `kind: "paper"`, `provenance: "owner-authored"`, `reviewStatus` never `"promoted"`,
  `nodeIds` of real nodes, `details.templateId`, `details.revisions[]` 1…n with `importedAt` and `sections[]`; every
  required answer of every version checked against the template minimum; `url: null` allowed for this repository only.
- **Validator scope:** the paper rules key on `repo.templatesFile`, never on `kind === 'paper'`, so the 24 arXiv paper
  records in `research-papers` are untouched.

A paper reports recorded evidence: it never adds an evidence record, never changes a node `status`, `evidence.json`,
`reviewStatus`, `nodeIds` or `firstSeen`, and can never be `promoted`. Evidence adjudication (Milestone 2) is still
**paused**.

## Definition of done

- Templates file and empty records file registered in `data/research/sources.json`; `#/research-smc-papers` in
  `index.html`; `app.js`, `data.js`, `app.css` and `scripts/validate-data.mjs` extended.
- `npm run validate` PASS (0 errors, 1 pre-existing warning: 158 nodes, 26 sources, 713 records, 5 runs).
- `screenshots/tmp/test-papers.mjs`, `test-triage.mjs`, `test-paper-validate.mjs` pass.
- Browser harness `screenshots/tmp/cdp-m53.mjs` → ALL CHECKS PASSED (draft, packet, record JSON, import, refused
  duplicate, v2 continuation, reload persistence, `#/research-papers` and `#/chain/google-seo` unchanged, 390px clean,
  no console errors).
- Decision `D-015`, mandates (`AGENTS.md`, `.clinerules/10-data-and-evidence.md`), project memory and `CHANGELOG.md`
  updated; committed and pushed (`e43f502`), then live-verified on the Pages URL.

## Status

Complete on 2026-12-27: code, registry, templates, docs and the browser harness all pass, `npm run validate` is clean
(0 errors, 1 pre-existing warning), and the milestone is committed and pushed as **`e43f502`**. Live verification
against the Pages URL (`screenshots/tmp/live-m53.mjs`, run 2026-12-27) passed and is recorded in
`docs/CURRENT_STATE.md`: `#/research-smc-papers` present, the three new modules 200, `smc-research-papers.json` 0
records with `templatesFile` set, `smc-paper-templates.json` 4 principles / templates 7-6-6, `google-patents.json` 94,
`collection-status.json` 5 runs (newest `run-20261227T120038Z`), `sources.json` 10 repositories / 26 sources.

Carried in the same commit: `data/research/algorithm-leaks.json` gained the owner-authored
`gleak-ipullrank-content-warehouse-docs` record with `src-ipullrank-algo-leak` (manual), and patent discovery continued
(`discovery.maxWatch` 45 → 150; patents 45 → 94, watch 94/150; the latest run added 0, with 52 of the 94 watched pages
answering and four `HTTP 429` samples kept in `errors`).

Two owner items remain open and are **not** part of this milestone's code: the `workflow` scope needed to push
`.github/workflows/collect-sources.yml` (see `docs/SESSION_NOTES.md` → "Blocked: the workflow file is not on GitHub
yet"), and the SparkToro leak record (`src-sparktoro-document-leak` stays a manual-entry source with 0 records). The
first SMC paper itself is also owner work: the records file stays empty until the owner commits one.

Next: resume patent discovery in paced batches, then Milestone 5.4 (research task engine) and M5.5 (evidence
integration) per `docs/NEXT_STEPS.md`.
