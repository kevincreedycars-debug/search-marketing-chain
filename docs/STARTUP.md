# STARTUP — Search Marketing Engine

The first document every session must read. Adapted from the `trading-agent-dashboard` harness (`CODEX_STARTUP.md`)
for the Astro/Cline implementation model.

> **Brand (M7, 2026-12-27):** the platform is the **Search Marketing Engine**. The repository is still
> `search-marketing-chain`, the Pages URL and every storage key (`smc.*`) are unchanged — the *Search Marketing
> Chain* is now the optimisation chain inside the Engine. See `docs/DECISIONS.md` D-025.

## Purpose

Recover project state from repository memory and repository evidence rather than chat history, so a new session can
continue safely without re-reading the whole repository.

## Startup sequence

1. Read this file.
2. Read the core project memory:
   - `docs/CURRENT_STATE.md`
   - `docs/CURRENT_TASK.md`
   - `docs/ACTIVE_MILESTONE.md`
   - `docs/SESSION_NOTES.md`
3. Perform the repository health check.
4. Inspect the files relevant to the active task before assuming anything.
5. Present a startup summary (repository state, milestone state, next immediate action) before editing.
6. Preserve user changes already in the working tree.

### Smart startup — read only when relevant

| Task type | Additional documents |
| --- | --- |
| Architecture / structure | `docs/ARCHITECTURE.md` |
| Scope / roadmap questions | `docs/MASTER_BUILD_BRIEF.md`, `docs/NEXT_STEPS.md` |
| Rationale for past choices | `docs/DECISIONS.md` |
| Recent completed work | `docs/CHANGELOG.md` |
| Data or evidence edits | `.clinerules/10-data-and-evidence.md` |
| Visual work | `.clinerules/20-visual-and-ux.md` |

## Repository health check

```bash
git status --short --untracked-files=all
git branch --show-current
npm run validate
```

## Startup summary format

```text
Repository:  branch / working tree status / modified or untracked files
State:       current feature / current milestone / current task
Health:      validate result, live deployment status
Next action: the single next immediate action
```

## Working rules

Think → inspect → plan → code → validate → document → commit → push.

- Reuse existing implementations; never duplicate functionality before checking whether it exists.
- Prefer extending existing code over replacing it.
- Keep changes small and isolated; preserve existing behaviour unless told otherwise.
- Treat `data/` as the source of truth for chains and evidence; never patch research content in JS.

## Documentation drift

If documentation no longer matches the repository, raise it in the startup summary rather than silently rewriting it,
then update `CURRENT_STATE`, `CURRENT_TASK`, `ACTIVE_MILESTONE`, `SESSION_NOTES` and, when appropriate, `CHANGELOG`.

## Commit frequency

Prefer several logical milestone commits over one large commit. Each milestone commit contains code, documentation
and a `CHANGELOG.md` entry.

## Active milestone

`docs/ACTIVE_MILESTONE.md` is the live checkpoint: current feature, current milestone, status, completed work,
remaining work, files being modified, blockers, the single next immediate action and the last-updated date.

Status values: `Planning`, `In Progress`, `Testing`, `Complete`, `Blocked`.

## Memory rules

- Project memory documents are the authoritative baseline between sessions, validated against repository evidence.
- Never commit secrets or credentials.
- Keep updates factual, dated and scoped to completed or active work.
- `docs/SESSION_NOTES.md` is temporary handoff memory, replaced each session.
