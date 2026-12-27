// seo-experiments.js — the SEO Experiment Register (Milestone 6).
//
// The register is a committed data file the owner writes: the dashboard reads it and never
// writes it, and nothing here creates, schedules or launches a test. An experiment proposed
// through "+ Add Research" is listed as a proposal from the private intake; it becomes a
// register record only when the owner commits one. A result is an observation on one site: it
// never confirms a node, adds an evidence record or changes a status.

import { state } from './data.js';
import { esc } from './chain-view.js';
import * as rules from './intake-rules.js';
import * as store from './intake-store.js';

let controller = null;
let renderedFilter = 'all';

function experimentStatusBadge(status) {
  const key = rules.EXPERIMENT_STATUSES.includes(status) ? status : 'proposed';
  return '<span class="badge ' + rules.EXPERIMENT_STATUS_BADGES[key] + '">' + esc(rules.EXPERIMENT_STATUS_LABELS[key]) + '</span>';
}

// A node reference links to the chain that holds it; the chain is found from the loaded data, so
// a reference to a node that is not loaded is still shown but not linked.
function nodeChips(nodeIds) {
  return (nodeIds || []).map((id) => {
    let dest = '';
    state.order.forEach((chainId) => {
      const chain = state.chains[chainId];
      if (!dest && chain && chain.nodesById.has(id)) dest = chainId;
    });
    if (!dest) return '<span class="chip" title="Node not loaded">' + esc(id) + '</span>';
    return '<a class="chip" href="#/' + esc(dest) + '/' + esc(id) + '">' + esc(id) + '</a>';
  }).join('');
}

function field(label, value) {
  if (!value) return '';
  return '<div class="exp-field"><span class="exp-label">' + esc(label) + '</span><p>' + esc(value) + '</p></div>';
}

function experimentMarkup(record, proposed) {
  const baseline = Array.isArray(record.baseline) ? record.baseline : [];
  const baselineMarkup = baseline.length
    ? '<div class="exp-field"><span class="exp-label">Baseline measurements</span><ul class="exp-baseline">' +
      baseline.map((entry) => '<li>' + esc(typeof entry === 'string' ? entry : JSON.stringify(entry)) + '</li>').join('') + '</ul></div>'
    : '';
  const dates = [record.startDate ? 'Start ' + record.startDate : '', record.endDate ? 'End ' + record.endDate : ''].filter(Boolean).join(' · ');

  return (
    '<article class="record record-collected exp-card" data-experiment="' + esc(record.id) + '" data-status="' + esc(record.status) + '">' +
      '<div class="record-head">' +
        '<span class="record-id">' + esc(record.id) + '</span>' +
        '<span class="record-title">' + esc(record.name || 'Untitled experiment') + '</span>' +
        experimentStatusBadge(record.status) +
      '</div>' +
      (record.testSite ? '<a class="record-url" href="' + esc(record.testSite) + '" target="_blank" rel="noopener noreferrer">' + esc(record.testSite) + '</a>' : '') +
      '<div class="record-meta">' +
        '<span class="chip">' + (proposed ? 'Proposed from intake' : 'Committed record') + '</span>' +
        (dates ? '<span class="chip">' + esc(dates) + '</span>' : '') +
        ((record.nodeIds || []).length ? nodeChips(record.nodeIds) : '') +
      '</div>' +
      field('Associated claim or hypothesis', record.hypothesis) +
      field('Test methodology', record.methodology) +
      field('Control', record.control) +
      field('Treatment', record.treatment) +
      baselineMarkup +
      field('Results', record.results) +
      field('Conclusions', record.conclusions) +
    '</article>'
  );
}

function register() {
  const doc = state.experiments;
  const records = doc && Array.isArray(doc.records) ? doc.records : [];
  return { doc, records };
}

function headerMarkup(records, proposals) {
  const byStatus = {};
  rules.EXPERIMENT_STATUSES.forEach((status) => { byStatus[status] = 0; });
  records.forEach((record) => {
    const status = rules.EXPERIMENT_STATUSES.includes(record.status) ? record.status : 'proposed';
    byStatus[status] += 1;
  });
  return (
    '<header class="chain-head">' +
      '<div class="chain-head-main">' +
        '<h1>SEO Experiments</h1>' +
        '<p class="chain-tagline">Proposed and active tests on your own sites: the hypothesis, the site, the methodology, the control and treatment, the baseline, the dates, the results and the conclusion. Nothing here is created or launched by the dashboard, and a result on one site never confirms a node.</p>' +
        '<div class="chain-meta">' +
          '<span class="chip">' + records.length + ' committed experiment' + (records.length === 1 ? '' : 's') + '</span>' +
          rules.EXPERIMENT_STATUSES.map((status) => '<span class="chip">' + byStatus[status] + ' ' + esc(rules.EXPERIMENT_STATUS_LABELS[status].toLowerCase()) + '</span>').join('') +
          '<span class="chip">' + proposals.length + ' proposed in the intake</span>' +
        '</div>' +
      '</div>' +
      '<div class="chain-progress" aria-label="Experiment counts">' +
        '<div class="progress-item"><span class="progress-value">' + records.length + '</span><span class="progress-label">In the register</span></div>' +
        '<div class="progress-item"><span class="progress-value is-suspected">' + (byStatus.active + byStatus.approved) + '</span><span class="progress-label">Active or approved</span></div>' +
        '<div class="progress-item"><span class="progress-value is-confirmed">' + byStatus.completed + '</span><span class="progress-label">Completed</span></div>' +
      '</div>' +
    '</header>'
  );
}

function filtersMarkup(records) {
  const counts = { all: records.length };
  rules.EXPERIMENT_STATUSES.forEach((status) => {
    counts[status] = records.filter((record) => record.status === status).length;
  });
  const entries = [{ id: 'all', label: 'All', count: counts.all }].concat(
    rules.EXPERIMENT_STATUSES.map((status) => ({ id: status, label: rules.EXPERIMENT_STATUS_LABELS[status], count: counts[status] || 0 }))
  );
  return '<div class="task-filters exp-filters" role="group" aria-label="Filter experiments by status">' +
    entries.map((entry) => (
      '<button class="btn btn-sm task-filter" type="button" data-exp-filter="' + entry.id + '" aria-pressed="' +
        (renderedFilter === entry.id ? 'true' : 'false') + '">' + esc(entry.label) +
        '<span class="chip">' + entry.count + '</span></button>'
    )).join('') +
  '</div>';
}

export function destroyExperimentsView() {
  if (controller) {
    controller.abort();
    controller = null;
  }
}

export function renderExperimentsView(container, options) {
  if (controller) {
    controller.abort();
    controller = null;
  }
  const notify = (message, isError) => {
    if (options && typeof options.onToast === 'function') options.onToast(message, !!isError);
  };

  const { doc, records } = register();
  const proposals = store.loadSubmissions()
    .filter((record) => record.sourceType === 'experiment')
    .map((record) => rules.experimentFromSubmission(record));
  const visible = records
    .filter((record) => renderedFilter === 'all' || record.status === renderedFilter)
    .slice()
    .sort((a, b) => String(b.startDate || '').localeCompare(String(a.startDate || '')));

  container.innerHTML =
    headerMarkup(records, proposals) +
    '<section class="panel" aria-labelledby="exp-register-heading">' +
      '<h2 id="exp-register-heading">Experiment register</h2>' +
      '<p class="panel-note">Committed records in <code>data/research/seo-experiments.json</code>' +
        (doc && doc.updated ? ', last updated ' + esc(doc.updated) : '') +
        '. The owner commits each record by hand; the dashboard never writes the file, never creates a test and never launches one.</p>' +
      filtersMarkup(records) +
      (visible.length
        ? '<div class="records">' + visible.map((record) => experimentMarkup(record, false)).join('') + '</div>'
        : '<p class="muted">' + (records.length
          ? 'No experiments with this status.'
          : 'No experiment has been committed yet. A proposed test can be started with <strong>+ Add Research</strong> → Experiment; it stays in the private intake until a record is committed here.') + '</p>') +
    '</section>' +
    '<section class="panel" aria-labelledby="exp-proposals-heading">' +
      '<h2 id="exp-proposals-heading">Proposed from the intake</h2>' +
      '<p class="panel-note">Experiments proposed in this browser with <strong>+ Add Research</strong>. They are proposals only: nothing has been set up or measured, and a proposal is not a register record until the owner commits one.</p>' +
      (proposals.length
        ? '<div class="records">' + proposals.map((record) => experimentMarkup(record, true)).join('') + '</div>'
        : '<p class="muted">No experiment has been proposed in this browser.</p>') +
    '</section>';

  controller = new AbortController();
  container.addEventListener('click', (event) => {
    const filter = event.target.closest('[data-exp-filter]');
    if (!filter) return;
    renderedFilter = filter.getAttribute('data-exp-filter');
    renderExperimentsView(container, options);
    notify('Showing ' + (renderedFilter === 'all' ? 'all experiments' : rules.EXPERIMENT_STATUS_LABELS[renderedFilter].toLowerCase() + ' experiments') + '.', false);
  }, { signal: controller.signal });
}

