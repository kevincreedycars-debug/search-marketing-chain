// research-repository.js — renders one commit-backed research repository: the records the
// collector (or the owner) has written into data/research/, together with the measured state
// of the sources that feed it. Nothing here changes a chain, a node or the register: a
// collected record is a pointer to a primary source that still has to be read.

import { state } from './data.js';
import { esc } from './chain-view.js';
import { runSnapshotTotals } from './research-health.js';

const PAGE_SIZE = 60;

// Detail fields worth surfacing as chips, by record kind. Everything else stays in the file.
const DETAIL_CHIPS = {
  'documentation-update': ['feedTitle'],
  'blog-post': ['path'],
  patent: ['assignees', 'publicationNumber', 'claimsCount'],
  'court-filing': ['section', 'dateText'],
  'trial-exhibit': ['exhibitId', 'listedDate'],
  paper: ['venue', 'authors', 'type'],
  incident: ['affectedProducts', 'beganAt'],
  'leak-report': ['publisher'],
  'industry-post': ['author', 'categories'],
  task: ['state']
};

// A bare number in a chip is ambiguous, so some detail fields carry a unit suffix.
const DETAIL_SUFFIX = { claimsCount: ' claims' };

const SOURCE_STATUS = {
  connected: { label: 'Connected', badge: 'badge-confirmed' },
  blocked: { label: 'Blocked', badge: 'badge-suspected' },
  // A source that was once reachable and now fails keeps its last outcome on the row: the
  // label says disconnected or error, never connected, so the status stays measured (M5.2).
  disconnected: { label: 'Disconnected', badge: 'badge-suspected' },
  error: { label: 'Error', badge: 'badge-suspected' },
  manual: { label: 'Manual entry', badge: 'badge-evidence' },
  'not-configured': { label: 'Not configured', badge: 'badge-evidence' }
};

// Shared with the research health view (M5.5): the registry badge vocabulary and the two date
// formats live here once, so a source reads the same on every surface.
export { SOURCE_STATUS };

const REVIEW_BADGES = {
  unreviewed: { label: 'Unreviewed', badge: 'badge-evidence' },
  reviewed: { label: 'Reviewed', badge: 'badge-suspected' },
  promoted: { label: 'Promoted', badge: 'badge-confirmed' },
  excluded: { label: 'Excluded', badge: 'badge-evidence' }
};

// What the collector recorded for a source's last attempted run (M5.1). "check-only" means
// the collector only re-read robots.txt; it never fetched anything from that source.
const RUN_OUTCOMES = {
  connected: 'last run connected',
  blocked: 'last run blocked',
  disconnected: 'last run failed',
  error: 'last run errored',
  'check-only': 'robots check only'
};

const RUN_TRIGGERS = {
  schedule: 'Scheduled',
  workflow_dispatch: 'Manual refresh',
  local: 'Local run',
  push: 'Repository push'
};

let controller = null;
const view = { repositoryId: null, kind: 'all', query: '', limit: PAGE_SIZE };

function kindLabel(kind) {
  const words = String(kind || '').replace(/[-_]/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Record';
}

function formatDate(value) {
  if (!value) return 'not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toISOString().slice(0, 10);
}

// Collector timestamps are UTC to the second; the views show date and time so two runs on
// the same day stay distinguishable.
function formatMoment(value) {
  if (!value) return 'not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
}

export { formatDate, formatMoment };

// The runs that concerned this repository: either a run that wrote it, or a single-source
// manual refresh of one of its sources.
function runsForRepository(repo, sources) {
  const status = state.collectionStatus;
  const runs = status && Array.isArray(status.runs) ? status.runs : [];
  const sourceIds = new Set(sources.map((source) => source.id));
  return runs.filter((run) => {
    if (run.partial && sourceIds.has(run.only)) return true;
    return (run.repositories || []).some((entry) => entry.repository === repo.id);
  });
}

function chipValue(value, suffix) {
  if (Array.isArray(value)) {
    const shown = value.slice(0, 2).map(String).join(', ');
    return value.length > 2 ? shown + ' +' + (value.length - 2) : shown;
  }
  return String(value) + (suffix || '');
}

function detailChips(record) {
  const details = record.details || {};
  const chips = [];
  // A patent the collector discovered is shown with the citation that found it (M5.2), so a
  // reader can see how it entered the watch list rather than taking the record on trust.
  const cited = details.discoveredFrom && details.discoveredFrom.publicationNumber;
  if (cited) chips.push('Cited by ' + cited);
  (DETAIL_CHIPS[record.kind] || []).forEach((key) => {
    const value = details[key];
    if (value === null || value === undefined || value === '') return;
    if (Array.isArray(value) && value.length === 0) return;
    chips.push(chipValue(value, DETAIL_SUFFIX[key]));
  });
  return chips;
}

function sourceBadge(status) {
  const found = SOURCE_STATUS[status] || { label: String(status || 'Unknown'), badge: 'badge-evidence' };
  return '<span class="badge ' + found.badge + '">' + esc(found.label) + '</span>';
}

export { sourceBadge };

function recordMarkup(record, sourceName) {
  const review = REVIEW_BADGES[record.reviewStatus] || REVIEW_BADGES.unreviewed;
  const chips = detailChips(record).map((text) => '<span class="chip">' + esc(text) + '</span>').join('');
  const nodes = (record.nodeIds || []).join(', ');
  const date = record.publishedAt
    ? '<span class="chip">Published ' + esc(formatDate(record.publishedAt)) + '</span>'
    : '<span class="chip">No publication date listed</span>';

  return (
    '<article class="record record-collected" data-kind="' + esc(record.kind) + '" data-record="' + esc(record.id) + '">' +
      '<div class="record-head">' +
        '<span class="record-id">' + esc(record.id) + '</span>' +
        '<span class="record-title">' + esc(record.title) + '</span>' +
        '<span class="badge ' + review.badge + '">' + esc(review.label) + '</span>' +
      '</div>' +
      '<p class="record-summary">' + esc(record.summary) + '</p>' +
      '<a class="record-url" href="' + esc(record.url) + '" target="_blank" rel="noopener noreferrer">' + esc(record.url) + '</a>' +
      '<div class="record-meta">' +
        '<span class="chip chip-kind">' + esc(kindLabel(record.kind)) + '</span>' +
        date +
        (sourceName ? '<span class="chip">' + esc(sourceName) + '</span>' : '') +
        chips +
        (nodes ? '<span class="chip">Nodes ' + esc(nodes) + '</span>' : '') +
      '</div>' +
    '</article>'
  );
}

function headerMarkup(repo, doc, records, sources) {
  const unreviewed = records.filter((record) => record.reviewStatus === 'unreviewed').length;
  const connected = sources.filter((source) => source.connectionStatus === 'connected').length;
  const kinds = (doc && Array.isArray(doc.recordKinds) ? doc.recordKinds : repo.kinds) || [];
  const chips = [
    '<span class="chip">' + records.length + ' record' + (records.length === 1 ? '' : 's') + '</span>',
    '<span class="chip">' + unreviewed + ' unreviewed</span>',
    '<span class="chip">' + connected + ' of ' + sources.length + ' registered source' + (sources.length === 1 ? '' : 's') + ' connected</span>'
  ];
  if (doc && doc.updated) chips.push('<span class="chip">Records updated ' + esc(doc.updated) + '</span>');
  else chips.push('<span class="chip">No records file committed</span>');
  const runs = runsForRepository(repo, sources);
  if (runs.length) chips.push('<span class="chip">Last collected ' + esc(formatMoment(runs[0].finishedAt)) + '</span>');

  return (
    '<header class="chain-head">' +
      '<div class="chain-head-main">' +
        '<h1>' + esc(repo.name) + '</h1>' +
        '<p class="chain-tagline">' + esc(repo.tagline || '') + '</p>' +
        '<div class="chain-meta">' + chips.join('') + '</div>' +
      '</div>' +
      '<div class="chain-progress" aria-label="Repository counts">' +
        '<div class="progress-item"><span class="progress-value">' + records.length + '</span><span class="progress-label">Records</span></div>' +
        '<div class="progress-item"><span class="progress-value is-suspected">' + unreviewed + '</span><span class="progress-label">Unreviewed</span></div>' +
        '<div class="progress-item"><span class="progress-value">' + kinds.length + '</span><span class="progress-label">Kinds</span></div>' +
      '</div>' +
    '</header>'
  );
}

function sourceRowMarkup(source) {
  const meta = [
    '<span class="chip">' + esc(source.publisher) + '</span>',
    '<span class="chip">' + esc(source.collectionMethod) + '</span>',
    '<span class="chip">' + esc(source.collectionFrequency) + '</span>',
    '<span class="chip">robots: ' + esc(source.robotsPolicy) + '</span>',
    '<span class="chip">' + esc(String(source.discoveredRecords)) + ' found</span>'
  ];
  if (source.lastSuccessfulCheck) meta.push('<span class="chip">Last good check ' + esc(source.lastSuccessfulCheck) + '</span>');
  else if (source.lastAttemptedCheck) meta.push('<span class="chip">Last attempt ' + esc(source.lastAttemptedCheck) + '</span>');
  if (source.lastRunOutcome) meta.push('<span class="chip">' + esc(RUN_OUTCOMES[source.lastRunOutcome] || source.lastRunOutcome) + '</span>');
  if (Number.isInteger(source.lastRunRecords) && source.lastRunRecords > 0) {
    meta.push('<span class="chip">' + esc(String(source.lastRunRecords)) + ' record' + (source.lastRunRecords === 1 ? '' : 's') + ' on the last run</span>');
  }
  if (Number(source.consecutiveFailures) > 0) {
    meta.push('<span class="chip">' + esc(String(source.consecutiveFailures)) + ' consecutive failed attempt' + (source.consecutiveFailures === 1 ? '' : 's') + '</span>');
  }

  const limitations = (source.limitations || []).length
    ? '<ul class="source-limits">' + source.limitations.map((text) => '<li>' + esc(text) + '</li>').join('') + '</ul>'
    : '';
  const problems = (source.errors || []).length
    ? '<ul class="source-errors">' + source.errors.map((text) => '<li>' + esc(text) + '</li>').join('') + '</ul>'
    : '';

  return (
    '<li class="source-row" data-source="' + esc(source.id) + '">' +
      '<div class="source-head">' +
        '<a class="source-name" href="' + esc(source.url) + '" target="_blank" rel="noopener noreferrer">' + esc(source.name) + '</a>' +
        sourceBadge(source.connectionStatus) +
      '</div>' +
      '<div class="source-meta">' + meta.join('') + '</div>' +
      (source.notes ? '<p class="source-note">' + esc(source.notes) + '</p>' : '') +
      limitations +
      problems +
    '</li>'
  );
}

function sourcesMarkup(sources) {
  const rows = sources.length
    ? '<ul class="source-list">' + sources.map(sourceRowMarkup).join('') + '</ul>'
    : '<p class="muted">No source is registered for this repository yet.</p>';

  return (
    '<section class="panel" aria-labelledby="sources-heading">' +
      '<h2 id="sources-heading">Registered sources</h2>' +
      '<p class="panel-note">Each card is one source from the registry file: what it is, how often it is ' +
        'collected, how robots.txt treats it, and what that source cannot prove.</p>' +
      rows +
    '</section>'
  );
}

const RUN_HISTORY_LIMIT = 5;

function collectionRowMarkup(run, repo, sources) {
  const entry = (run.repositories || []).find((item) => item.repository === repo.id) || null;
  const trigger = RUN_TRIGGERS[run.trigger] || run.trigger;
  const meta = [
    '<span class="chip">' + esc(formatMoment(run.finishedAt)) + '</span>',
    '<span class="chip">' + esc(String(run.succeeded)) + ' of ' + esc(String(run.attempted)) + ' sources connected</span>'
  ];
  if (run.checkOnly) meta.push('<span class="chip">' + esc(String(run.checkOnly)) + ' robots check only</span>');
  if (run.skippedNotDue) meta.push('<span class="chip">' + esc(String(run.skippedNotDue)) + ' not due</span>');
  if (entry) {
    meta.push('<span class="chip">' + esc(String(entry.total)) + ' records in this repository</span>');
    meta.push('<span class="chip">+' + esc(String(entry.added)) + ' new</span>');
    meta.push('<span class="chip">' + esc(String(entry.revised)) + ' revised</span>');
  } else {
    meta.push('<span class="chip">+' + esc(String(run.added)) + ' new</span>');
    meta.push('<span class="chip">' + esc(String(run.revised)) + ' revised</span>');
  }
  if (run.failed) meta.push('<span class="chip">' + esc(String(run.failed)) + ' failed</span>');

  const sourceIds = new Set(sources.map((source) => source.id));
  const failures = (run.failures || []).filter((failure) => sourceIds.has(failure.sourceId));
  const failureList = failures.length
    ? '<ul class="source-errors">' +
      failures
        .map((failure) => '<li>' + esc(failure.sourceId) + ' (' + esc(failure.outcome) + ') — ' + esc(failure.message || 'no message recorded') + '</li>')
        .join('') +
      '</ul>'
    : '';

  return (
    '<li class="source-row" data-run="' + esc(run.runId) + '">' +
      '<div class="source-head">' +
        '<span class="record-id">' + esc(run.runId) + '</span>' +
        '<span class="badge badge-evidence">' + esc(trigger) + '</span>' +
        (run.partial ? '<span class="badge badge-evidence">Single source ' + esc(run.only) + '</span>' : '') +
        (run.workflowRunUrl
          ? '<a class="source-name" href="' + esc(run.workflowRunUrl) + '" target="_blank" rel="noopener noreferrer">Workflow run</a>'
          : '') +
      '</div>' +
      '<div class="source-meta">' + meta.join('') + '</div>' +
      failureList +
    '</li>'
  );
}

// The collection run log for one repository. It reports what the collector attempted and
// what changed; it is not evidence, and nothing in it promotes a claim.
function collectionMarkup(repo, sources) {
  const status = state.collectionStatus;
  if (!status || !Array.isArray(status.runs) || !status.runs.length) return '';
  const runs = runsForRepository(repo, sources);
  if (!runs.length) {
    const automated = sources.filter((source) => source.automated === true).length;
    return (
      '<section class="panel" aria-labelledby="collection-heading">' +
        '<h2 id="collection-heading">Collection runs</h2>' +
        '<p class="panel-note">' +
          (automated
            ? 'No collection run has reported this repository yet. Run <code>npm run collect</code> or dispatch the ' +
              'Collect research sources workflow, and the next run will be listed here.'
            : 'None of the sources registered for this repository is automated, so the collector never fetches it. ' +
              'Records here arrive through the Research Inbox or by hand, and no run log applies.') +
        '</p>' +
      '</section>'
    );
  }

  const totals = runSnapshotTotals(status);
  const rows = runs.slice(0, RUN_HISTORY_LIMIT).map((run) => collectionRowMarkup(run, repo, sources)).join('');
  const hidden = runs.length > RUN_HISTORY_LIMIT
    ? '<p class="panel-note">' + esc(String(runs.length - RUN_HISTORY_LIMIT)) + ' older run(s) are recorded in <code>data/research/collection-status.json</code>.</p>'
    : '';

  return (
    '<section class="panel" aria-labelledby="collection-heading">' +
      '<h2 id="collection-heading">Collection runs</h2>' +
      '<p class="panel-note">Each row is one collector run written by <code>scripts/collect-sources.mjs</code>: how many ' +
        'sources answered, what was new or revised and what failed. A run records what a source served. It does not ' +
        'review a record or change the status of any node.</p>' +
      '<div class="source-meta">' +
        '<span class="chip">Newest run ' + esc(formatMoment(status.finishedAt || status.collectedAt)) + '</span>' +
        (status.lastSuccessAt ? '<span class="chip">Last successful run ' + esc(formatMoment(status.lastSuccessAt)) + '</span>' : '') +
        (totals.atRun === null
          ? ''
          : '<span class="chip">' + esc(String(totals.atRun)) + ' records at this run (snapshot, not the current total)</span>') +
      '</div>' +
      '<ul class="source-list">' + rows + '</ul>' +
      hidden +
    '</section>'
  );
}


function filterBarMarkup(records) {
  const counts = new Map();
  records.forEach((record) => counts.set(record.kind, (counts.get(record.kind) || 0) + 1));
  if (counts.size < 2) return '';

  const buttons = [
    '<button class="btn btn-sm" type="button" data-kind-filter="all" aria-pressed="' + (view.kind === 'all' ? 'true' : 'false') + '">' +
      'All ' + records.length + '</button>'
  ];
  counts.forEach((count, kind) => {
    buttons.push(
      '<button class="btn btn-sm" type="button" data-kind-filter="' + esc(kind) + '" aria-pressed="' +
        (view.kind === kind ? 'true' : 'false') + '">' + esc(kindLabel(kind)) + ' ' + count + '</button>'
    );
  });
  return '<div class="form-actions filter-row" role="group" aria-label="Filter records by kind">' + buttons.join('') + '</div>';
}

function searchMarkup() {
  return (
    '<div class="field">' +
      '<label for="repo-search">Search records</label>' +
      '<input class="input" id="repo-search" type="search" data-search value="' + esc(view.query) + '" ' +
        'placeholder="Title, summary or record ID">' +
    '</div>'
  );
}

function visibleRecords(records) {
  const query = view.query.trim().toLowerCase();
  return records
    .filter((record) => view.kind === 'all' || record.kind === view.kind)
    .filter((record) => {
      if (!query) return true;
      return [record.id, record.title, record.summary, record.url]
        .some((value) => String(value || '').toLowerCase().includes(query));
    })
    .sort((left, right) => {
      const leftDate = left.publishedAt || '';
      const rightDate = right.publishedAt || '';
      if (leftDate === rightDate) return String(left.id).localeCompare(String(right.id));
      if (!leftDate) return 1;
      if (!rightDate) return -1;
      return rightDate.localeCompare(leftDate);
    });
}

function renderList(container, records, sourceNames, emptyText) {
  const list = container.querySelector('[data-record-list]');
  const foot = container.querySelector('[data-list-foot]');
  const count = container.querySelector('[data-record-count]');
  if (!list || !foot) return;

  const visible = visibleRecords(records);
  const shown = visible.slice(0, view.limit);

  if (shown.length) {
    list.innerHTML = '<div class="records">' +
      shown.map((record) => recordMarkup(record, sourceNames.get(record.sourceId) || '')).join('') +
      '</div>';
  } else {
    list.innerHTML = '<p class="muted list-empty">' +
      esc(records.length ? 'No record matches the current filter or search.' : emptyText) + '</p>';
  }

  const hidden = visible.length - shown.length;
  foot.innerHTML = hidden > 0
    ? '<button class="btn" type="button" data-more>Show ' + Math.min(PAGE_SIZE, hidden) + ' more (' + hidden + ' remaining)</button>'
    : '';
  if (count) count.textContent = String(visible.length);
}

function bind(container, records, sourceNames, emptyText) {
  if (controller) controller.abort();
  controller = new AbortController();
  const signal = controller.signal;

  container.addEventListener('click', (event) => {
    const filter = event.target.closest('[data-kind-filter]');
    if (filter) {
      view.kind = filter.getAttribute('data-kind-filter') || 'all';
      view.limit = PAGE_SIZE;
      container.querySelectorAll('[data-kind-filter]').forEach((button) => {
        const active = button.getAttribute('data-kind-filter') === view.kind;
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      renderList(container, records, sourceNames, emptyText);
      return;
    }
    if (event.target.closest('[data-more]')) {
      view.limit += PAGE_SIZE;
      renderList(container, records, sourceNames, emptyText);
    }
  }, { signal });

  container.addEventListener('input', (event) => {
    const input = event.target.closest('[data-search]');
    if (!input) return;
    view.query = input.value;
    view.limit = PAGE_SIZE;
    renderList(container, records, sourceNames, emptyText);
  }, { signal });
}

export function destroyRepositoryView() {
  if (controller) {
    controller.abort();
    controller = null;
  }
}

export function renderRepositoryView(container, options) {
  const repositoryId = options && options.repositoryId;
  const repo = (state.registry.repositories || []).find((entry) => entry.id === repositoryId);

  if (!repo) {
    container.innerHTML =
      '<div class="empty-state"><strong>Research repository not found</strong>' +
      'This destination is in the navigation but no repository with that id is registered in ' +
      '<code>data/research/sources.json</code>.</div>';
    return;
  }

  if (view.repositoryId !== repo.id) {
    view.repositoryId = repo.id;
    view.kind = 'all';
    view.query = '';
    view.limit = PAGE_SIZE;
  }

  const doc = state.repositories.get(repo.id) || null;
  const records = doc && Array.isArray(doc.records) ? doc.records : [];
  const sources = (state.registry.sources || []).filter((source) => source.repository === repo.id);
  const sourceNames = new Map(sources.map((source) => [source.id, source.name]));
  const emptyText = (doc && doc.repositoryNote) || 'No records are committed for this repository yet.';
  const limitations = doc && doc.kindLimitations && typeof doc.kindLimitations === 'object'
    ? Object.values(doc.kindLimitations).filter((text) => typeof text === 'string' && text)
    : [];

  container.innerHTML =
    headerMarkup(repo, doc, records, sources) +
    '<section class="panel" aria-labelledby="records-heading">' +
      '<h2 id="records-heading">Collected records <span class="record-count" data-record-count></span></h2>' +
      '<p class="panel-note">' + esc(repo.description || '') + ' Records are shown as collected: a record is a ' +
        'pointer to a primary source and does not by itself change the status of any node.</p>' +
      (limitations.length
        ? '<ul class="source-limits kind-limits">' +
          limitations.map((text) => '<li>' + esc(text) + '</li>').join('') + '</ul>'
        : '') +
      filterBarMarkup(records) +
      searchMarkup() +
      '<div data-record-list></div>' +
      '<div class="form-actions" data-list-foot></div>' +
    '</section>' +
    sourcesMarkup(sources) +
    collectionMarkup(repo, sources);

  renderList(container, records, sourceNames, emptyText);
  bind(container, records, sourceNames, emptyText);
}
