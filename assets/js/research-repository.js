// research-repository.js — renders one commit-backed research repository: the records the
// collector (or the owner) has written into data/research/, together with the measured state
// of the sources that feed it. Nothing here changes a chain, a node or the register: a
// collected record is a pointer to a primary source that still has to be read.

import { state } from './data.js';
import { esc } from './chain-view.js';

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
  task: ['state']
};

// A bare number in a chip is ambiguous, so some detail fields carry a unit suffix.
const DETAIL_SUFFIX = { claimsCount: ' claims' };

const SOURCE_STATUS = {
  connected: { label: 'Connected', badge: 'badge-confirmed' },
  blocked: { label: 'Blocked', badge: 'badge-suspected' },
  manual: { label: 'Manual entry', badge: 'badge-evidence' },
  'not-configured': { label: 'Not configured', badge: 'badge-evidence' }
};

const REVIEW_BADGES = {
  unreviewed: { label: 'Unreviewed', badge: 'badge-evidence' },
  reviewed: { label: 'Reviewed', badge: 'badge-suspected' },
  promoted: { label: 'Promoted', badge: 'badge-confirmed' },
  excluded: { label: 'Excluded', badge: 'badge-evidence' }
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
    sourcesMarkup(sources);

  renderList(container, records, sourceNames, emptyText);
  bind(container, records, sourceNames, emptyText);
}
