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
- check the communication hub (below): read Project State, your inbox and your tasks, check dependencies and what other
  agents have in progress, and acknowledge every unread message before starting work; set the task to `In progress`
  when you start it;
- continue the active task from `docs/ACTIVE_MILESTONE.md` unless the user assigns different work.

At the end of every session or completed milestone:

- run `npm run validate`;
- update `docs/CURRENT_STATE.md`, `docs/CURRENT_TASK.md`, `docs/ACTIVE_MILESTONE.md`, `docs/SESSION_NOTES.md`;
- add a `docs/CHANGELOG.md` entry for completed milestones;
- commit and push;
- record the result in the hub: the commit SHA, the task status, your own agent status row and a `Handover` row (current
  position, completed work, blockers, next actions).

Do not claim a deployment succeeded without verifying the live GitHub Pages URL.

## Communication hub

The owner keeps a private communication hub — a shared spreadsheet (project state, task queue, agent status, decisions,
messages, change log, handover) plus a small client program that lives outside this repository on the owner's computer.
**The hub is private and its client is kept outside the repository**: write no link, spreadsheet ID, file path or hub
text into a file here, a commit message, a document, the public site or the dashboard.

- GitHub is the source of truth for code, chain data, validated research and project memory; the hub is the source of
  truth for assignments and messages. If the two disagree, check the repository and say so in the reply.
- Edit only your own task, status and message rows. Never delete a row, never change an ID, never put a credential, a
  client name or client data in the hub, and report only what you ran and saw.
- Prompts are still pasted by the owner: there is no automatic dispatch yet.
