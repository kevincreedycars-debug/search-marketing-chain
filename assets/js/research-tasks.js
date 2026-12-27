// research-tasks.js — the research task queue (M5.4). A task records a question the research
// still has to answer: what to read, which node cannot move until something is found. The draft
// lives in this browser; the panel hands back a task record JSON the owner commits to
// data/research/research-tasks.json by hand, the same never-writes rule as the paper workbench.
// A task carries no evidential weight: it never adds an evidence record, never moves a node
// status and never touches data/research/research-register.json.

import { state } from './data.js';
import { esc } from './chain-view.js';
import { chainIndex } from './research-triage.js';
import {
  TASK_STATES, TASK_STATE_LABELS, TASK_STATE_BADGES, isTaskRecord, taskState, taskStateLabel,
  dueState, nextTaskId, taskTrail, validateTaskRecord, taskCounts
} from './task-rules.js';

const DRAFT_KEY = 'smc.tasks.draft.v1';
const TASK_PREFIX_FALLBACK = 'task-';

let controller = null;
let renderedFilter = 'all';
let draftLoaded = false;
const draft = {
  title: '', summary: '', url: '', state: 'open', nodeIds: '', paperId: '', dueReview: '',
  nextStep: '', blockedBy: ''
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function loadDraft() {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;
    Object.keys(draft).forEach((key) => {
      if (typeof saved[key] === 'string') draft[key] = saved[key];
    });
    if (!TASK_STATES.includes(draft.state)) draft.state = 'open';
  } catch (error) {
    console.warn('Task draft could not be read:', error);
  }
}

function saveDraft() {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch (error) {
    console.warn('Task draft could not be saved:', error);
  }
}

// The repository is the one whose registry entry declares the "task" kind: nothing here names a
// repository id, so the queue follows the registry if the repository is ever renamed.
function context() {
  const repo = (state.registry.repositories || []).find((entry) =>
    Array.isArray(entry.kinds) && entry.kinds.includes('task')) || null;
  const doc = repo ? (state.repositories.get(repo.id) || null) : null;
  const records = doc && Array.isArray(doc.records) ? doc.records : [];
  const sources = repo ? (state.registry.sources || []).filter((source) => source.repository === repo.id) : [];
  const prefix = (repo && repo.recordPrefix ? repo.recordPrefix + '-' : TASK_PREFIX_FALLBACK);
  return { repo, doc, records, sources, prefix };
}

// Every committed paper in the registry, whatever repository holds it: a task points at a paper
// by id and the trail resolves it from the loaded data.
function papers() {
  const list = [];
  (state.registry.repositories || []).forEach((repo) => {
    const doc = state.repositories.get(repo.id);
    if (!doc || !Array.isArray(doc.records)) return;
    doc.records.forEach((record) => {
      if (record && record.kind === 'paper') list.push(record);
    });
  });
  return list.sort((left, right) => String(left.id).localeCompare(String(right.id)));
}

function knownNodeIds() {
  const ids = new Set();
  chainIndex().entries.forEach((entry) => ids.add(entry.nodeId));
  return ids;
}

function knownSourceIds() {
  return new Set((state.registry.sources || []).map((source) => source.id));
}

function nodeEntry(nodeId) {
  if (!nodeId) return null;
  for (const chainId of state.order) {
    const chain = state.chains[chainId];
    if (!chain) continue;
    const found = chain.nodesById.get(nodeId);
    if (found) return { chainId, chainName: chain.name, category: found.category, node: found.node };
  }
  return null;
}

function sourceName(sourceId) {
  const source = (state.registry.sources || []).find((entry) => entry.id === sourceId);
  return source ? source.name : sourceId;
}

function splitList(value) {
  return String(value || '').split(/[\s,]+/).map((item) => item.trim()).filter(Boolean);
}

function headerMarkup(ctx) {
  const counts = taskCounts(ctx.records, today());
  const asking = counts.open + counts['in-progress'];
  const chips = [
    '<span class="chip">' + counts.total + ' task' + (counts.total === 1 ? '' : 's') + '</span>',
    '<span class="chip">' + asking + ' still asking</span>',
    '<span class="chip">' + counts.answered + ' answered</span>',
    counts.overdue ? '<span class="chip task-overdue">' + counts.overdue + ' past review date</span>' : '',
    ctx.doc && ctx.doc.updated ? '<span class="chip">Queue updated ' + esc(ctx.doc.updated) + '</span>' : '<span class="chip">No records file committed</span>'
  ].filter(Boolean);

  return (
    '<header class="chain-head">' +
      '<div class="chain-head-main">' +
        '<h1>' + esc(ctx.repo.name) + '</h1>' +
        '<p class="chain-tagline">' + esc(ctx.repo.tagline || '') + '</p>' +
        '<div class="chain-meta">' + chips.join('') + '</div>' +
      '</div>' +
      '<div class="chain-progress" aria-label="Task counts">' +
        '<div class="progress-item"><span class="progress-value">' + counts.open + '</span><span class="progress-label">Open</span></div>' +
        '<div class="progress-item"><span class="progress-value">' + counts['in-progress'] + '</span><span class="progress-label">In progress</span></div>' +
        '<div class="progress-item"><span class="progress-value">' + counts.answered + '</span><span class="progress-label">Answered</span></div>' +
        '<div class="progress-item"><span class="progress-value">' + counts.blocked + '</span><span class="progress-label">Blocked</span></div>' +
      '</div>' +
    '</header>'
  );
}

// The task → paper → claim → evidence trail. Every hop is resolved from loaded data; a hop that
// cannot be resolved is shown as missing, never assumed.
function trailMarkup(record, ctx) {
  const trail = taskTrail(record, { papers: papers() });
  const rows = [];

  if (trail.paper) {
    const revs = (trail.paper.details && Array.isArray(trail.paper.details.revisions)) ? trail.paper.details.revisions.length : 0;
    rows.push(
      '<div class="task-hop">' +
        '<span class="task-hop-label">Paper</span>' +
        '<span class="record-id">' + esc(trail.paper.id) + '</span>' +
        '<span class="task-hop-title">' + esc(trail.paper.title || '') + '</span>' +
        '<span class="chip">' + revs + ' version' + (revs === 1 ? '' : 's') + '</span>' +
        '<span class="chip">' + esc(trail.paper.reviewStatus || 'unreviewed') + '</span>' +
      '</div>'
    );
  } else if (trail.paperId) {
    rows.push(
      '<div class="task-hop">' +
        '<span class="task-hop-label">Paper</span>' +
        '<span class="record-id">' + esc(trail.paperId) + '</span>' +
        '<span class="chip">Not committed yet</span>' +
      '</div>'
    );
  }

  const nodes = trail.nodeIds.map((nodeId) => nodeEntry(nodeId)).filter(Boolean);
  if (nodes.length) {
    const items = nodes.map((entry) => {
      const confirmed = entry.node.status === 'confirmed';
      const evidence = (entry.node.evidence || []).map((id) => state.evidence.get(id)).filter(Boolean);
      return (
        '<li class="task-claim">' +
          '<span class="record-id">' + esc(entry.node.id) + '</span> ' +
          '<span>' + esc(entry.node.name) + '</span> ' +
          '<span class="badge ' + (confirmed ? 'badge-confirmed' : 'badge-suspected') + '">' + (confirmed ? 'Confirmed' : 'Suspected') + '</span>' +
          ' <span class="chip">' + esc(entry.chainName) + '</span>' +
          (evidence.length
            ? '<span class="task-evidence">' + evidence.map((item) =>
                '<span class="chip' + (item.primaryChecked ? ' task-primary' : '') + '">' +
                  esc(item.id) + (item.primaryChecked ? ' · primary checked' : ' · pointer only') +
                '</span>').join(' ') + '</span>'
            : '<span class="task-evidence"><span class="chip">No evidence record yet</span></span>') +
        '</li>'
      );
    }).join('');
    rows.push(
      '<div class="task-hop">' +
        '<span class="task-hop-label">Claim' + (nodes.length === 1 ? '' : 's') + '</span>' +
        '<ul class="task-claims">' + items + '</ul>' +
      '</div>'
    );
  }

  if (trail.blockedBy.length) {
    rows.push(
      '<div class="task-hop">' +
        '<span class="task-hop-label">Blocked by</span>' +
        trail.blockedBy.map((id) => '<span class="chip">' + esc(sourceName(id)) + '</span>').join(' ') +
      '</div>'
    );
  }

  if (!rows.length) {
    return '<p class="muted">This task names no paper, claim or blocking source yet, so there is no trail to follow.</p>';
  }
  return rows.join('');
}

function taskCardMarkup(record, ctx) {
  const stateKey = taskState(record);
  const due = dueState(record, today());
  const trail = taskTrail(record, { papers: papers() });
  const dueChip = due.due
    ? '<span class="chip' + (due.overdue ? ' task-overdue' : (due.soon ? ' task-soon' : '')) + '">' +
        'Review ' + esc(due.due) +
        (due.overdue ? ' · ' + Math.abs(due.days) + ' day' + (Math.abs(due.days) === 1 ? '' : 's') + ' late'
          : (due.days === 0 ? ' · today' : ' · in ' + due.days + ' day' + (due.days === 1 ? '' : 's'))) +
      '</span>'
    : '<span class="chip">No review date</span>';

  return (
    '<article class="record record-collected task-card" data-task="' + esc(record.id) + '" data-state="' + esc(stateKey) + '">' +
      '<div class="record-head">' +
        '<span class="record-id">' + esc(record.id) + '</span>' +
        '<span class="record-title">' + esc(record.title) + '</span>' +
        '<span class="badge ' + esc(TASK_STATE_BADGES[stateKey]) + '">' + esc(taskStateLabel(record)) + '</span>' +
      '</div>' +
      '<p class="record-summary">' + esc(record.summary) + '</p>' +
      '<div class="record-meta">' +
        dueChip +
        (trail.paper ? '<span class="chip">Paper ' + esc(trail.paper.id) + '</span>' : '') +
        (trail.nodeIds.length ? '<span class="chip">' + trail.nodeIds.length + ' claim' + (trail.nodeIds.length === 1 ? '' : 's') + '</span>' : '') +
        (trail.blockedBy.length ? '<span class="chip">' + trail.blockedBy.length + ' blocking source' + (trail.blockedBy.length === 1 ? '' : 's') + '</span>' : '') +
        (record.firstSeen ? '<span class="chip">Added ' + esc(record.firstSeen) + '</span>' : '') +
      '</div>' +
      (trail.nextStep ? '<p class="task-next"><strong>Next step</strong> ' + esc(trail.nextStep) + '</p>' : '') +
      '<details class="task-trail">' +
        '<summary>Trail: task → paper → claim → evidence</summary>' +
        trailMarkup(record, ctx) +
      '</details>' +
    '</article>'
  );
}

function filterMarkup(counts) {
  const options = [{ key: 'all', label: 'All', value: counts.total }].concat(
    TASK_STATES.map((key) => ({ key: key, label: TASK_STATE_LABELS[key], value: counts[key] }))
  );
  return (
    '<div class="task-filters" role="group" aria-label="Filter tasks by state">' +
      options.map((option) => (
        '<button class="btn btn-sm task-filter" type="button" data-filter="' + esc(option.key) + '" aria-pressed="' +
          (option.key === renderedFilter ? 'true' : 'false') + '">' +
          esc(option.label) + ' <span class="chip">' + option.value + '</span>' +
        '</button>'
      )).join('') +
    '</div>'
  );
}

function tasksMarkup(ctx) {
  const counts = taskCounts(ctx.records, today());
  const all = ctx.records.filter(isTaskRecord);
  const shown = renderedFilter === 'all' ? all : all.filter((record) => taskState(record) === renderedFilter);
  const ordered = shown.slice().sort((left, right) => {
    const leftDue = dueState(left, today());
    const rightDue = dueState(right, today());
    return (leftDue.due || '9999-12-31').localeCompare(rightDue.due || '9999-12-31') ||
      String(left.id).localeCompare(String(right.id));
  });

  return (
    '<section class="panel" aria-labelledby="tasks-heading">' +
      '<h2 id="tasks-heading">The queue</h2>' +
      '<p class="panel-note">Every task in <code>' + esc(ctx.repo.recordsFile) + '</code>. A task records a question that ' +
        'is still open: it carries no evidential weight, it never adds an evidence record and no node status moves ' +
        'because of it.</p>' +
      ((ctx.doc && ctx.doc.kindLimitations && ctx.doc.kindLimitations.task)
        ? '<p class="panel-note">' + esc(ctx.doc.kindLimitations.task) + '</p>' : '') +
      filterMarkup(counts) +
      (ordered.length
        ? '<div class="records">' + ordered.map((record) => taskCardMarkup(record, ctx)).join('') + '</div>'
        : '<p class="muted">' + (all.length
            ? 'No task is in that state.'
            : 'No task has been committed yet. Draft one below, then add the record to <code>' + esc(ctx.repo.recordsFile) +
              '</code> and run <code>npm run validate</code>.') + '</p>') +
    '</section>'
  );
}

function datalistsMarkup() {
  const nodes = chainIndex().entries
    .slice()
    .sort((left, right) => left.nodeId.localeCompare(right.nodeId))
    .map((entry) => '<option value="' + esc(entry.nodeId) + '">' + esc(entry.nodeName + ' — ' + entry.chainName) + '</option>')
    .join('');
  const paperOptions = papers()
    .map((paper) => '<option value="' + esc(paper.id) + '">' + esc(paper.title || paper.id) + '</option>')
    .join('');
  const sourceOptions = (state.registry.sources || [])
    .map((source) => '<option value="' + esc(source.id) + '">' + esc(source.name) + '</option>')
    .join('');
  return (
    '<datalist id="task-nodes">' + nodes + '</datalist>' +
    '<datalist id="task-papers">' + paperOptions + '</datalist>' +
    '<datalist id="task-sources">' + sourceOptions + '</datalist>'
  );
}

function workbenchMarkup() {
  const stateOptions = TASK_STATES
    .map((key) => '<option value="' + esc(key) + '"' + (key === draft.state ? ' selected' : '') + '>' + esc(TASK_STATE_LABELS[key]) + '</option>')
    .join('');

  return (
    '<section class="panel" aria-labelledby="task-workbench-heading">' +
      '<h2 id="task-workbench-heading">Write a task</h2>' +
      '<p class="panel-note">A task records a question the research has not answered yet. Fill it in, export the record ' +
        'JSON and commit it to the records file by hand. The draft stays in this browser. Nothing here changes a node ' +
        'status, adds an evidence record or writes the repository.</p>' +
      '<div class="field">' +
        '<label for="task-state">State</label>' +
        '<select class="input" id="task-state" data-field="state">' + stateOptions + '</select>' +
      '</div>' +
      '<div class="field">' +
        '<label for="task-title">What is still unknown</label>' +
        '<input class="input" id="task-title" data-field="title" value="' + esc(draft.title) + '" placeholder="One question, in the form of a task title">' +
      '</div>' +
      '<div class="field">' +
        '<label for="task-summary">Why it is open and what would close it</label>' +
        '<textarea class="textarea" id="task-summary" rows="4" data-field="summary">' + esc(draft.summary) + '</textarea>' +
      '</div>' +
      '<div class="field">' +
        '<label for="task-url">Where the answer would be found</label>' +
        '<input class="input" id="task-url" data-field="url" value="' + esc(draft.url) + '" placeholder="https://…">' +
      '</div>' +
      '<div class="field">' +
        '<label for="task-nodes-field">Claim nodes (comma separated, optional)</label>' +
        '<input class="input" id="task-nodes-field" list="task-nodes" data-field="nodeIds" value="' + esc(draft.nodeIds) + '" placeholder="gseo-discovery-sitemaps">' +
      '</div>' +
      '<div class="field">' +
        '<label for="task-paper-field">Paper this task is behind (optional)</label>' +
        '<input class="input" id="task-paper-field" list="task-papers" data-field="paperId" value="' + esc(draft.paperId) + '" placeholder="spap-…">' +
      '</div>' +
      '<div class="field">' +
        '<label for="task-due">Review date (optional)</label>' +
        '<input class="input" id="task-due" type="date" data-field="dueReview" value="' + esc(draft.dueReview) + '">' +
      '</div>' +
      '<div class="field">' +
        '<label for="task-next">Next step</label>' +
        '<textarea class="textarea" id="task-next" rows="2" data-field="nextStep">' + esc(draft.nextStep) + '</textarea>' +
      '</div>' +
      '<div class="field">' +
        '<label for="task-blocked">Blocked by (source ids, comma separated, optional)</label>' +
        '<input class="input" id="task-blocked" list="task-sources" data-field="blockedBy" value="' + esc(draft.blockedBy) + '" placeholder="src-…">' +
      '</div>' +
      datalistsMarkup() +
      '<div class="form-actions">' +
        '<button class="btn btn-sm btn-primary" type="button" data-action="record">Create task record JSON</button>' +
        '<button class="btn btn-sm" type="button" data-action="save">Save draft</button>' +
        '<button class="btn btn-sm" type="button" data-action="clear">Clear draft</button>' +
      '</div>' +
      '<div class="paper-output-wrap" data-output-wrap hidden>' +
        '<div class="form-actions">' +
          '<span class="panel-note" data-output-label></span>' +
          '<button class="btn btn-sm" type="button" data-action="copy">Copy JSON</button>' +
          '<button class="btn btn-sm" type="button" data-action="download">Download JSON</button>' +
        '</div>' +
        '<pre class="paper-output" data-output></pre>' +
      '</div>' +
    '</section>'
  );
}

function importMarkup() {
  return (
    '<section class="panel" aria-labelledby="task-import-heading">' +
      '<h2 id="task-import-heading">Commit a task</h2>' +
      '<p class="panel-note">Paste a task record JSON to check it against the same rules the validator applies. An id ' +
        'that is already recorded is refused: a task id is permanent and is never re-used. This panel never writes the ' +
        'repository — it hands back the record JSON to paste into the records file, update <code>counts</code> and run ' +
        '<code>npm run validate</code>.</p>' +
      '<div class="field">' +
        '<label for="task-import">Task record JSON</label>' +
        '<textarea class="textarea paper-import-input" id="task-import" rows="8" data-import-json></textarea>' +
      '</div>' +
      '<div class="form-actions">' +
        '<button class="btn btn-sm btn-primary" type="button" data-action="import">Check import</button>' +
      '</div>' +
      '<div class="paper-output-wrap" data-import-wrap hidden>' +
        '<div class="form-actions">' +
          '<span class="panel-note" data-import-label></span>' +
          '<button class="btn btn-sm" type="button" data-action="copy-import">Copy JSON</button>' +
          '<button class="btn btn-sm" type="button" data-action="download-import">Download JSON</button>' +
        '</div>' +
        '<pre class="paper-output" data-import-output></pre>' +
      '</div>' +
    '</section>'
  );
}

export function destroyTasksView() {
  if (controller) {
    controller.abort();
    controller = null;
  }
}

export function renderTasksView(container, options) {
  const ctx = context();
  if (!ctx.repo) {
    destroyTasksView();
    container.innerHTML = '<p class="muted">No repository in <code>data/research/sources.json</code> declares the "task" ' +
      'kind, so there is no queue to show.</p>';
    return;
  }
  if (!draftLoaded) {
    loadDraft();
    draftLoaded = true;
  }

  container.innerHTML =
    headerMarkup(ctx) +
    tasksMarkup(ctx) +
    workbenchMarkup() +
    importMarkup();

  bind(container, options);
}

// The record a draft would become. details.state is the only progress a task carries, and a task
// is never promoted: it records a question, not a finding.
function draftRecord(ctx) {
  const title = draft.title.trim();
  const summary = draft.summary.trim();
  const id = nextTaskId(ctx.records, title || 'untitled-task', ctx.prefix);
  const details = { state: TASK_STATES.includes(draft.state) ? draft.state : 'open' };
  const nextStep = draft.nextStep.trim();
  if (nextStep) details.nextStep = nextStep;
  if (draft.paperId.trim()) details.paperId = draft.paperId.trim();
  if (draft.dueReview.trim()) details.dueReview = draft.dueReview.trim();
  const blockedBy = splitList(draft.blockedBy);
  if (blockedBy.length) details.blockedBy = blockedBy;

  const record = {
    id: id,
    repository: ctx.repo.id,
    kind: 'task',
    title: title,
    summary: summary,
    url: draft.url.trim(),
    provenance: 'owner-authored',
    reviewStatus: 'unreviewed',
    nodeIds: splitList(draft.nodeIds),
    details: details,
    firstSeen: today(),
    lastSeen: today()
  };

  const check = validateTaskRecord(record, {
    prefix: ctx.prefix,
    nodeIds: knownNodeIds(),
    sourceIds: knownSourceIds(),
    paperIds: new Set(papers().map((paper) => paper.id))
  });
  return { ok: check.ok, errors: check.errors, record: record, id: id };
}

function mergeImport(ctx, incoming) {
  const check = validateTaskRecord(incoming, {
    prefix: ctx.prefix,
    nodeIds: knownNodeIds(),
    sourceIds: knownSourceIds(),
    paperIds: new Set(papers().map((paper) => paper.id))
  });
  if (!check.ok) return { ok: false, errors: check.errors };
  const existing = ctx.records.find((record) => record.id === incoming.id);
  if (existing) {
    return {
      ok: false,
      errors: ['Task id ' + incoming.id + ' is already recorded. A task id is permanent: change the title and a new id ' +
        'is built, or edit the existing record in the file by hand.']
    };
  }
  return { ok: true, record: incoming, label: 'New task ' + incoming.id + ' — paste it into ' + ctx.repo.recordsFile };
}

function downloadJson(filename, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showOutput(wrap, label, value) {
  if (!wrap) return;
  const labelEl = wrap.querySelector('[data-output-label], [data-import-label]');
  const outEl = wrap.querySelector('[data-output], [data-import-output]');
  if (labelEl) labelEl.textContent = label;
  if (outEl) outEl.textContent = value;
  wrap.hidden = false;
}

function outputValue(wrap) {
  const outEl = wrap ? wrap.querySelector('[data-output], [data-import-output]') : null;
  return outEl ? outEl.textContent : '';
}

function bind(container, options) {
  if (controller) controller.abort();
  controller = new AbortController();
  const signal = controller.signal;

  const notify = (message, isError) => {
    if (typeof options.onToast === 'function') options.onToast(message, !!isError);
  };
  const rerender = () => renderTasksView(container, options);

  container.addEventListener('input', (event) => {
    const field = event.target.closest('[data-field]');
    if (!field) return;
    draft[field.getAttribute('data-field')] = field.value;
    saveDraft();
  }, { signal });

  container.addEventListener('change', (event) => {
    const select = event.target.closest('[data-field="state"]');
    if (!select) return;
    draft.state = select.value;
    saveDraft();
  }, { signal });

  container.addEventListener('click', (event) => {
    const filterButton = event.target.closest('[data-filter]');
    if (filterButton) {
      renderedFilter = filterButton.getAttribute('data-filter') || 'all';
      rerender();
      return;
    }

    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.getAttribute('data-action');
    const draftWrap = container.querySelector('[data-output-wrap]');
    const importWrap = container.querySelector('[data-import-wrap]');

    if (action === 'record') {
      const built = draftRecord(context());
      if (!built.ok) {
        showOutput(draftWrap, 'The draft cannot be committed yet', built.errors.join('\n'));
        notify('The task record is not valid yet: ' + built.errors.length + ' thing(s) to fix.', true);
        return;
      }
      showOutput(draftWrap, built.id + ' — paste into the research tasks records file', JSON.stringify(built.record, null, 2));
      notify('Task record built: ' + built.id + '.', false);
      return;
    }

    if (action === 'save') {
      saveDraft();
      notify('Draft saved in this browser.', false);
      return;
    }

    if (action === 'clear') {
      Object.keys(draft).forEach((key) => { draft[key] = key === 'state' ? 'open' : ''; });
      saveDraft();
      rerender();
      notify('Draft cleared.', false);
      return;
    }

    if (action === 'copy' || action === 'copy-import') {
      const value = outputValue(action === 'copy' ? draftWrap : importWrap);
      if (!value) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(
          () => notify('JSON copied to the clipboard.', false),
          () => notify('The clipboard refused the copy. Select the JSON and copy it by hand.', true)
        );
      } else {
        notify('This browser cannot copy for you. Select the JSON and copy it by hand.', true);
      }
      return;
    }

    if (action === 'download' || action === 'download-import') {
      const value = outputValue(action === 'download' ? draftWrap : importWrap);
      if (!value) return;
      downloadJson(action === 'download' ? 'smc-task-record.json' : 'smc-task-import.json', value);
      notify('JSON downloaded.', false);
      return;
    }

    if (action === 'import') {
      const input = container.querySelector('[data-import-json]');
      const raw = input ? input.value.trim() : '';
      let parsed = null;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        showOutput(importWrap, 'The pasted text is not JSON', String(error && error.message ? error.message : error));
        notify('That is not JSON, so nothing can be checked.', true);
        return;
      }
      const result = mergeImport(context(), parsed);
      if (!result.ok) {
        showOutput(importWrap, 'The task record cannot be committed yet', result.errors.join('\n'));
        notify('The task record is not valid yet: ' + result.errors.length + ' thing(s) to fix.', true);
        return;
      }
      showOutput(importWrap, result.label, JSON.stringify(result.record, null, 2));
      notify('Task record checked: ' + result.record.id + '.', false);
    }
  }, { signal });
}




