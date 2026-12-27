// research-monitor.js — M5.5: the research health view. It reads the registry, the collection run
// log and the chain data that data.js has already loaded, and derives one digest: which sources
// are healthy, which need attention, what the collector will fetch next, the run log's snapshot
// against the current repository totals, and when each node's evidence comes due for re-review.
// Nothing here writes data, re-adjudicates a claim or changes a node status.

import { state } from './data.js';
import { esc } from './chain-view.js';
import { formatMoment, sourceBadge } from './research-repository.js';
import {
  FREQUENCY_LABELS, REVIEW_WINDOW_DAYS, currentTotals, healthDigest,
  reReviewSchedule, runSnapshotTotals, daysSince
} from './research-health.js';

const RUN_TRIGGERS = {
  schedule: 'Scheduled',
  workflow_dispatch: 'Manual refresh',
  local: 'Local run',
  push: 'Repository push'
};

const RUN_OUTCOMES = {
  connected: 'last run connected',
  blocked: 'last run blocked',
  disconnected: 'last run failed',
  error: 'last run errored',
  'check-only': 'robots check only'
};

const MAX_SCHEDULE_ROWS = 12;

function chip(text, extraClass) {
  return '<span class="chip' + (extraClass ? ' ' + extraClass : '') + '">' + esc(String(text)) + '</span>';
}

function sourceName(sourceId, sourcesById) {
  const source = sourcesById.get(sourceId);
  return source ? source.name : sourceId;
}

// One source row: the same badge and vocabulary the repository view uses, with the health
// figures the digest was computed from.
function healthRowMarkup(row, source, sourcesById) {
  const frequency = source.collectionFrequency;
  const frequencyNote = FREQUENCY_LABELS[frequency];
  const meta = [
    chip(frequencyNote && frequencyNote !== frequency ? frequency + ' · ' + frequencyNote : frequency),
    chip(source.repository)
  ];
  if (row.lastRunOutcome) meta.push(chip(RUN_OUTCOMES[row.lastRunOutcome] || row.lastRunOutcome));
  if (row.lastSuccessAgeDays !== null) {
    meta.push(chip('last good check ' + (row.lastSuccessAgeDays === 0 ? 'today' : row.lastSuccessAgeDays + ' day' + (row.lastSuccessAgeDays === 1 ? '' : 's') + ' ago')));
  }
  if (row.lastAttemptAgeDays !== null) {
    meta.push(chip('last attempted ' + (row.lastAttemptAgeDays === 0 ? 'today' : row.lastAttemptAgeDays + ' day' + (row.lastAttemptAgeDays === 1 ? '' : 's') + ' ago')));
  }
  if (row.consecutiveFailures > 0) {
    meta.push(chip(row.consecutiveFailures + ' consecutive failed attempt' + (row.consecutiveFailures === 1 ? '' : 's'), 'task-overdue'));
  }
  if (row.due) meta.push(chip('due now'));
  else if (row.nextDueAt) meta.push(chip('next due ' + formatMoment(row.nextDueAt)));

  const errors = (source.errors || []).length
    ? '<ul class="source-errors">' + source.errors.slice(0, 3).map((text) => '<li>' + esc(text) + '</li>').join('') + '</ul>'
    : '';

  return (
    '<li class="source-row" data-source="' + esc(row.id) + '">' +
      '<div class="source-head">' +
        '<span class="source-name">' + esc(source.name) + '</span>' +
        sourceBadge(row.status) +
      '</div>' +
      '<div class="source-meta">' + meta.join('') + '</div>' +
      errors +
    '</li>'
  );
}

function panel(headingId, title, note, body) {
  return (
    '<section class="panel" aria-labelledby="' + headingId + '">' +
      '<h2 id="' + headingId + '">' + esc(title) + '</h2>' +
      '<p class="panel-note">' + note + '</p>' +
      body +
    '</section>'
  );
}

function listMarkup(rows, sourcesById, emptyText) {
  if (!rows.length) return '<p class="muted list-empty">' + esc(emptyText) + '</p>';
  return '<ul class="source-list">' + rows.map((row) => healthRowMarkup(row, sourcesById.get(row.id), sourcesById)).join('') + '</ul>';
}

function headerMarkup(digest, status) {
  const chips = [
    chip(digest.connected + ' of ' + digest.total + ' sources connected'),
    chip(digest.automated + ' automated · ' + digest.manual.length + ' manual or not configured'),
    digest.attention.length
      ? chip(digest.attention.length + ' need attention', 'task-soon')
      : chip('no source needs attention'),
    chip(digest.dueNow.length + ' due now')
  ];
  if (status && (status.finishedAt || status.collectedAt)) {
    chips.push(chip('Newest run ' + formatMoment(status.finishedAt || status.collectedAt)));
  }
  return (
    '<header class="chain-head">' +
      '<div class="chain-head-main">' +
        '<h1>Research health</h1>' +
        '<p class="chain-tagline">Source health, collection backlog and the re-review schedule, derived at render ' +
          'time from the source registry, the collection run log and the chain data.</p>' +
        '<div class="chain-meta">' + chips.join('') + '</div>' +
      '</div>' +
      '<div class="chain-progress" aria-label="Source health counts">' +
        '<div class="progress-item"><span class="progress-value">' + digest.connected + '</span><span class="progress-label">Connected</span></div>' +
        '<div class="progress-item"><span class="progress-value' + (digest.attention.length ? ' is-suspected' : '') + '">' + digest.attention.length + '</span><span class="progress-label">Attention</span></div>' +
        '<div class="progress-item"><span class="progress-value">' + digest.dueNow.length + '</span><span class="progress-label">Due now</span></div>' +
      '</div>' +
    '</header>'
  );
}

// The run log's totals describe the newest run; the repository files hold the current totals.
// Both are shown, named, and the difference is explained rather than hidden.
function runsPanel(status) {
  if (!status || !Array.isArray(status.runs) || !status.runs.length) {
    return panel(
      'runs-heading',
      'Collection runs',
      'The collection run log is not available, so no run is reported here. A missing log never stops the registry ' +
        'digest above from rendering.',
      ''
    );
  }
  const snapshot = runSnapshotTotals(status);
  const current = currentTotals([...state.repositories.values()]);
  const chips = [
    chip('Records now ' + current.records + ' across ' + current.files + ' records files'),
    snapshot.atRun === null ? '' : chip('At the newest run ' + snapshot.runId + ': ' + snapshot.atRun + ' records (snapshot)'),
    snapshot.sources === null ? '' : chip('Sources at that run: ' + snapshot.sources),
    status.lastSuccessAt ? chip('Last successful run ' + formatMoment(status.lastSuccessAt)) : ''
  ].filter(Boolean);

  const delta = snapshot.atRun === null ? 0 : current.records - snapshot.atRun;
  const deltaNote = snapshot.atRun === null
    ? ''
    : delta === 0
      ? '<p class="panel-note">The repository files hold the same number of records as the newest run.</p>'
      : '<p class="panel-note">' + esc(String(Math.abs(delta))) + ' record' + (Math.abs(delta) === 1 ? '' : 's') +
        (delta > 0 ? ' were committed by hand after the newest run' : ' fewer are held now than the newest run recorded') +
        ' (an owner-authored paper or a task import does that without a collection run). The log is a snapshot; ' +
        'the repository files are the current total.</p>';

  const rows = status.runs.slice(0, 5).map((run) => {
    return runRowMarkup(run);
  }).join('');

  return panel(
    'runs-heading',
    'Collection runs',
    'Each row is one collector run. The chips above it name the two different totals: the record total at the newest ' +
      'run (a snapshot kept in the log) and the total held in the repository files now. A run records what a source ' +
      'served; it never reviews a record or changes the status of any node.',
    '<div class="source-meta">' + chips.join('') + '</div>' + deltaNote +
      '<ul class="source-list">' + rows + '</ul>'
  );
}

function runRowMarkup(run) {
  const meta = [
    chip(formatMoment(run.finishedAt)),
    chip(RUN_TRIGGERS[run.trigger] || run.trigger),
    chip(run.succeeded + ' of ' + run.attempted + ' sources connected')
  ];
  if (run.checkOnly) meta.push(chip(run.checkOnly + ' robots check only'));
  if (run.skippedNotDue) meta.push(chip(run.skippedNotDue + ' not due'));
  meta.push(chip('+' + run.added + ' new'));
  meta.push(chip(run.revised + ' revised'));
  if (run.failed) meta.push(chip(run.failed + ' failed', 'task-soon'));
  if (run.partial) meta.push(chip('single source ' + run.only));
  const failures = (run.failures || []).length
    ? '<ul class="source-errors">' + run.failures.map((failure) => '<li>' + esc(failure.sourceId) + ' (' + esc(failure.outcome) + ') — ' + esc(failure.message || 'no message recorded') + '</li>').join('') + '</ul>'
    : '';
  return (
    '<li class="source-row" data-run="' + esc(run.runId) + '">' +
      '<div class="source-head"><span class="record-id">' + esc(run.runId) + '</span></div>' +
      '<div class="source-meta">' + meta.join('') + '</div>' +
      failures +
    '</li>'
  );
}

function schedulePanel(now) {
  const chains = state.order.map((id) => state.chains[id]).filter(Boolean);
  const perChain = chains.map((chain) => ({ chain, schedule: reReviewSchedule(chain, now, { windowDays: REVIEW_WINDOW_DAYS }) }));
  const total = perChain.reduce((acc, entry) => ({
    overdue: acc.overdue + entry.schedule.counts.overdue,
    dueSoon: acc.dueSoon + entry.schedule.counts.dueSoon,
    scheduled: acc.scheduled + entry.schedule.counts.scheduled,
    undated: acc.undated + entry.schedule.counts.undated,
    dated: acc.dated + entry.schedule.counts.total - entry.schedule.counts.undated
  }), { overdue: 0, dueSoon: 0, scheduled: 0, undated: 0, dated: 0 });

  const rows = perChain.map(({ chain, schedule }) => {
    const earliest = schedule.categories.map((entry) => entry.earliestDueAt).filter(Boolean).sort()[0];
    const meta = [
      chip(schedule.counts.total + ' node' + (schedule.counts.total === 1 ? '' : 's')),
      chip(schedule.counts.overdue + ' past due'),
      chip(schedule.counts.dueSoon + ' due within ' + schedule.soonDays + ' days'),
      chip(schedule.counts.scheduled + ' scheduled'),
      schedule.counts.undated ? chip(schedule.counts.undated + ' undated') : '',
      earliest ? chip('earliest due ' + earliest) : ''
    ].filter(Boolean);
    return (
      '<li class="source-row" data-chain="' + esc(chain.id) + '">' +
        '<div class="source-head"><span class="source-name">' + esc(chain.name) + '</span>' +
          (schedule.counts.overdue
            ? '<span class="badge badge-suspected">Past due</span>'
            : '<span class="badge badge-evidence">Scheduled</span>') +
        '</div>' +
        '<div class="source-meta">' + meta.join('') + '</div>' +
      '</li>'
    );
  }).join('');

  const due = perChain.flatMap(({ chain, schedule }) => [
    ...schedule.buckets.overdue.map((row) => ({ ...row, chainName: chain.name })),
    ...schedule.buckets.dueSoon.map((row) => ({ ...row, chainName: chain.name }))
  ]).sort((a, b) => a.daysUntilDue - b.daysUntilDue).slice(0, MAX_SCHEDULE_ROWS);

  const dueList = due.length
    ? '<details class="task-trail"><summary>Nodes due for re-review (' + due.length + ')</summary>' +
      due.map((row) => (
        '<div class="task-hop">' +
          '<span class="task-hop-label">' + esc(row.chainName) + '</span>' +
          '<span class="record-id">' + esc(row.nodeId) + '</span>' +
          '<span class="task-hop-title">' + esc(row.name) + '</span>' +
          chip('last reviewed ' + row.lastReviewed) +
          chip(
            row.daysUntilDue < 0 ? Math.abs(row.daysUntilDue) + ' days past due' : 'due in ' + row.daysUntilDue + ' days',
            row.daysUntilDue < 0 ? 'task-overdue' : 'task-soon'
          ) +
        '</div>'
      )).join('') +
      '</details>'
    : '';

  return panel(
    'schedule-heading',
    'Re-review schedule',
    'When each node\'s recorded evidence comes up for another look: every node\'s <code>lastReviewed</code> plus ' +
      REVIEW_WINDOW_DAYS + ' days, with a ' + REVIEW_WINDOW_DAYS + '-day window and a 30-day advance notice. This is a ' +
      'schedule, not a review: re-adjudicating a claim is Milestone 2, which is paused, and nothing on this page ' +
      'changes a node status or adds an evidence record.',
    '<div class="source-meta">' +
      chip(total.overdue + ' past due') +
      chip(total.dueSoon + ' due within 30 days') +
      chip(total.scheduled + ' scheduled') +
      chip(total.dated + ' nodes dated') +
    '</div>' +
    '<ul class="source-list">' + rows + '</ul>' +
    dueList
  );
}

// Tasks that carry a review date, so the monitor and the task view agree about the queue.
function taskDuePanel(now) {
  const taskRepo = (state.registry.repositories || []).find((repo) => Array.isArray(repo.kinds) && repo.kinds.includes('task'));
  const doc = taskRepo ? state.repositories.get(taskRepo.id) : null;
  const records = doc && Array.isArray(doc.records) ? doc.records : [];
  const dated = records
    .filter((record) => record.details && record.details.dueReview)
    .map((record) => ({ record, days: daysSince(record.details.dueReview, now) }))
    .sort((a, b) => b.days - a.days);
  const overdue = dated.filter((entry) => entry.days > 0).length;
  const body = dated.length
    ? '<ul class="source-list">' + dated.slice(0, MAX_SCHEDULE_ROWS).map(({ record, days }) => (
        '<li class="source-row" data-task="' + esc(record.id) + '">' +
          '<div class="source-head"><span class="record-id">' + esc(record.id) + '</span>' +
            '<span class="source-name">' + esc(record.title) + '</span>' +
          '</div>' +
          '<div class="source-meta">' +
            chip('state ' + ((record.details && record.details.state) || 'open')) +
            chip('review date ' + record.details.dueReview) +
            chip(days > 0 ? days + ' days late' : 'not due yet', days > 0 ? 'task-overdue' : '') +
          '</div>' +
        '</li>'
      )).join('') + '</ul>'
    : '<p class="muted list-empty">No research task carries a review date yet.</p>';
  return panel(
    'tasks-heading',
    'Research tasks with a review date',
    'Tasks from the research queue that name a <code>dueReview</code> date. A task records an open question; it is ' +
      'never evidence, and a review date here is a reminder to look, not a change to any claim.',
    '<div class="source-meta">' +
      chip(records.length + ' task' + (records.length === 1 ? '' : 's') + ' in the queue') +
      chip(dated.length + ' with a review date') +
      chip(overdue + ' past their review date', overdue ? 'task-overdue' : '') +
    '</div>' + body
  );
}

export function destroyMonitorView() {
  /* the monitor view is a static render: there is nothing to unlisten */
}

export function renderMonitorView(container) {
  const now = new Date();
  const sources = state.registry.sources || [];
  const digest = healthDigest(sources, now);
  const sourcesById = new Map(sources.map((source) => [source.id, source]));
  const status = state.collectionStatus;

  const attention = panel(
    'attention-heading',
    'Sources that need attention',
    'Automated sources whose measured state is an error or a disconnection, or that have failed more than once. The ' +
      'reading comes from the registry, which the collector writes only after a real fetch: a source is never called ' +
      'healthy or failing because of what its URL looks like.',
    listMarkup(digest.attention, sourcesById, 'No source needs attention right now.')
  );

  const backlog = panel(
    'backlog-heading',
    'Collection backlog',
    'The due-gate: a source is fetched only when its registered frequency has elapsed, so the collector never ' +
      're-requests a feed that is not due. "Due now" is what the next <code>npm run collect</code> run will attempt.',
    '<div class="source-meta">' +
      chip(digest.dueNow.length + ' due now') +
      chip(digest.waiting.length + ' waiting for their next slot') +
      chip(digest.manual.length + ' manual or not configured') +
    '</div>' +
      listMarkup(digest.dueNow, sourcesById, 'No automated source is due right now.') +
      '<details class="task-trail"><summary>Waiting for their next slot (' + digest.waiting.length + ')</summary>' +
        listMarkup(digest.waiting, sourcesById, 'Every automated source is due now.') +
      '</details>' +
      '<details class="task-trail"><summary>Manual and not-configured sources (' + digest.manual.length + ')</summary>' +
        listMarkup(digest.manual, sourcesById, 'Every registered source is automated.') +
      '</details>'
  );

  container.innerHTML =
    headerMarkup(digest, status) +
    attention +
    backlog +
    runsPanel(status) +
    schedulePanel(now) +
    taskDuePanel(now);
}
