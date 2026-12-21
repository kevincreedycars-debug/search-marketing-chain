# Cline rule 00 — session workflow

At the start of every session in this repository, read these files before editing anything:

1. `docs/STARTUP.md`
2. `docs/CURRENT_STATE.md`
3. `docs/CURRENT_TASK.md`
4. `docs/ACTIVE_MILESTONE.md`
5. `docs/SESSION_NOTES.md`

Then:

- run `git status --short --untracked-files=all` and `git branch --show-current`;
- state the recovered position (current feature, milestone, task, next immediate action);
- continue the active task from `docs/ACTIVE_MILESTONE.md` unless the user assigns different work.

At the end of every session or completed milestone:

- run `npm run validate`;
- update `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`, `docs/ACTIVE_MILESTONE.md`, `docs/SESSION_NOTES.md`;
- add a `docs/CHANGELOG.md` entry for completed milestones;
- commit and push.

Do not claim a deployment succeeded without verifying the live GitHub Pages URL.
