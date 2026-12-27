// research-progress.js — M5.5: the Google SEO research progress view. Each of the sixteen
// categories is shown at the research stage its completed artefacts support (packet ready →
// frontier analysis → critical review → adjudication → integrated). The stage comes from the
// progress ledger, which the local Knowledge Base derives from its own artefacts; this view adds
// the live node counts from the chain, so the reader sees both the stage and the evidence state.
// Nothing here writes data, changes a node status or adds an evidence record: a packet is a lead
// document, and a stage is progress through the research, not a promotion of any claim.

import { state } from './data.js';
import { esc } from './chain-view.js';

const STAGE_BADGES = {
  'packet-ready': 'badge-evidence',
  'frontier-analysis': 'badge-suspected',
  'critical-review': 'badge-suspected',
  adjudication: 'badge-suspected',
  integrated: 'badge-confirmed'
};

let controller = null;
const view = { stage: 'all' };

function chip(text, extraClass) {
  return '<span class="chip' + (extraClass ? ' ' + extraClass : '') + '">' + esc(String(text)) + '</span>';
}

function categoriesOf(chain) {
  return (chain && chain.categories) || [];
}

// Live node counts from the chain for one ledger category. The ledger is validated against the
// chain, so a mismatch here means the chain moved after the ledger was derived: the live number
// is shown and the reader is told the ledger is behind, rather than the ledger being trusted.
function liveCategory(chain, categoryId) {
  return categoriesOf(chain).find((category) => category.id === categoryId) || null;
}

function stageDefinition(doc, stageId) {
  return (doc.stages || []).find((stage) => stage.id === stageId) || null;
}

function stageBadge(doc, stageId) {
  if (!stageId) return '<span class="badge badge-evidence">No artefact yet</span>';
  const definition = stageDefinition(doc, stageId);
  const badge = STAGE_BADGES[stageId] || 'badge-evidence';
  return '<span class="badge ' + badge + '">' + esc((definition && definition.label) || stageId) + '</span>';
}

function artefactMarkup(category, stageId) {
  const definitions = [
    { key: 'packet', flag: 'ready', label: 'Packet prepared' },
    { key: 'analysis', flag: 'completed', label: 'Frontier analysis answered' },
    { key: 'review', flag: 'completed', label: 'Critical review completed' },
    { key: 'adjudication', flag: 'completed', label: 'Adjudication proposal recorded' },
    { key: 'integrated', flag: 'completed', label: 'Outcome integrated' }
  ];
  return '<ul class="progress-artefacts">' + definitions.map((definition) => {
    const artefact = (category.artefacts || {})[definition.key] || {};
    const done = artefact[definition.flag] === true;
    const detail = done
      ? (definition.key === 'packet' && Number.isInteger(artefact.words)
          ? artefact.words + ' words · ' + artefact.at
          : definition.key === 'adjudication'
            ? artefact.proposals + ' proposal' + (artefact.proposals === 1 ? '' : 's') + ' · ' + artefact.at
            : definition.key === 'integrated'
              ? artefact.applied + ' applied · ' + artefact.at
              : artefact.at)
      : 'not yet';
    return (
      '<li data-artefact="' + definition.key + '">' +
        '<span class="progress-artefact-name">' + esc(definition.label) + '</span>' +
        '<span class="artefact-state ' + (done ? 'is-done' : 'is-open') + '">' + (done ? 'done' : 'open') + '</span>' +
        '<span class="chip">' + esc(String(detail)) + '</span>' +
      '</li>'
    );
  }).join('') + '</ul>';
}

function cardMarkup(doc, entry, chain) {
  const live = liveCategory(chain, entry.categoryId);
  const nodes = live ? live.flatNodes || [] : [];
  const confirmed = nodes.filter((node) => node.status === 'confirmed').length;
  const total = nodes.length || entry.nodes;
  const drift = live && (entry.nodes !== total || entry.confirmed !== confirmed);
  const meta = [
    chip(total + ' node' + (total === 1 ? '' : 's') + ' · ' + confirmed + ' confirmed'),
    chip('stage updated ' + entry.updated),
    entry.tasks.length ? chip(entry.tasks.length + ' research task' + (entry.tasks.length === 1 ? '' : 's')) : chip('no research task'),
    entry.papers.length ? chip(entry.papers.length + ' paper' + (entry.papers.length === 1 ? '' : 's')) : '',
    drift ? chip('the ledger is behind the chain', 'task-soon') : ''
  ].filter(Boolean);
  const refs = [...entry.tasks, ...entry.papers]
    .map((id) => '<span class="record-id">' + esc(id) + '</span>')
    .join(' ');

  return (
    '<article class="record record-collected" data-category="' + esc(entry.categoryId) + '" data-stage="' + esc(entry.stage || 'none') + '">' +
      '<div class="record-head">' +
        '<span class="record-id">' + esc(entry.categoryId) + '</span>' +
        '<span class="record-title">' + esc(entry.categoryName) + '</span>' +
        stageBadge(doc, entry.stage) +
      '</div>' +
      '<div class="record-meta">' + meta.join('') +
        '<a class="source-name" href="#/' + esc(chain.id) + '">Open in the chain</a>' +
      '</div>' +
      (refs ? '<p class="task-next"><strong>Recorded artefacts</strong>' + refs + '</p>' : '') +
      artefactMarkup(entry, entry.stage) +
    '</article>'
  );
}

function stageCounts(doc) {
  const counts = new Map();
  (doc.categories || []).forEach((entry) => {
    const key = entry.stage || 'none';
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  return counts;
}

function headerMarkup(doc, chain, counts) {
  const totalNodes = (chain && chain.stats) ? chain.stats.total : 0;
  const confirmed = (chain && chain.stats) ? chain.stats.confirmed : 0;
  const prepared = counts.get('packet-ready') || 0;
  const beyond = (doc.categories || []).length - prepared - (counts.get('none') || 0);
  const chips = [
    chip((doc.categories || []).length + ' categories'),
    chip(totalNodes + ' nodes · ' + confirmed + ' confirmed'),
    chip(prepared + ' at packet ready'),
    chip(beyond + ' beyond packet ready'),
    chip('Ledger derived ' + doc.updated)
  ];
  const items = (doc.stages || []).map((stage) => (
    '<div class="progress-item"><span class="progress-value">' + (counts.get(stage.id) || 0) +
      '</span><span class="progress-label">' + esc(stage.label) + '</span></div>'
  )).join('');
  return (
    '<header class="chain-head">' +
      '<div class="chain-head-main">' +
        '<h1>' + esc((chain && chain.name) || doc.chain) + ' research progress</h1>' +
        '<p class="chain-tagline">Each category at the research stage its completed artefacts support, derived from ' +
          'the progress ledger the local Knowledge Base writes. A stage records progress through the research: it is ' +
          'not a promotion of any claim and it changes no node status.</p>' +
        '<div class="chain-meta">' + chips.join('') + '</div>' +
      '</div>' +
      '<div class="chain-progress" aria-label="Categories by research stage">' + items + '</div>' +
    '</header>'
  );
}

function stagesPanel(doc, counts) {
  const rows = (doc.stages || []).map((stage) => (
    '<li class="source-row" data-stage="' + esc(stage.id) + '">' +
      '<div class="source-head"><span class="source-name">' + esc(stage.label) + '</span>' +
        '<span class="badge ' + (STAGE_BADGES[stage.id] || 'badge-evidence') + '">' + (counts.get(stage.id) || 0) +
          ' categor' + ((counts.get(stage.id) || 0) === 1 ? 'y' : 'ies') + '</span>' +
      '</div>' +
      '<div class="source-meta"><span class="chip">' + esc(stage.artefact) + '</span></div>' +
      '<p class="source-note">' + esc(stage.description) + '</p>' +
    '</li>'
  )).join('');
  return (
    '<section class="panel" aria-labelledby="stages-heading">' +
      '<h2 id="stages-heading">Research stages</h2>' +
      '<p class="panel-note">A category reaches a stage only when the artefact that stage names exists: a packet, the ' +
        'analysis answer, the critical review, an adjudication proposal, then an outcome applied in this repository. ' +
        'The ledger is derived, and the validator refuses a stage that the artefacts do not support.</p>' +
      '<ul class="source-list">' + rows + '</ul>' +
    '</section>'
  );
}

function filterBarMarkup(doc, counts) {
  const buttons = [
    '<button class="btn btn-sm" type="button" data-stage-filter="all" aria-pressed="' +
      (view.stage === 'all' ? 'true' : 'false') + '">All ' + (doc.categories || []).length + '</button>'
  ];
  (doc.stages || []).forEach((stage) => {
    buttons.push(
      '<button class="btn btn-sm" type="button" data-stage-filter="' + esc(stage.id) + '" aria-pressed="' +
        (view.stage === stage.id ? 'true' : 'false') + '">' + esc(stage.label) + ' ' + (counts.get(stage.id) || 0) + '</button>'
    );
  });
  return '<div class="form-actions filter-row" role="group" aria-label="Filter categories by research stage">' + buttons.join('') + '</div>';
}

function visibleCategories(doc) {
  return (doc.categories || []).filter((entry) => view.stage === 'all' || entry.stage === view.stage);
}

function renderList(container, doc, chain) {
  const list = container.querySelector('[data-category-list]');
  const count = container.querySelector('[data-category-count]');
  if (!list) return;
  const visible = visibleCategories(doc);
  if (count) count.textContent = String(visible.length);
  list.innerHTML = visible.length
    ? '<div class="records">' + visible.map((entry) => cardMarkup(doc, entry, chain)).join('') + '</div>'
    : '<p class="muted list-empty">No category is at that stage yet.</p>';
}

export function destroyProgressView() {
  if (controller) {
    controller.abort();
    controller = null;
  }
}

export function renderProgressView(container) {
  const doc = state.researchProgress;
  if (!doc || !Array.isArray(doc.categories) || !doc.categories.length) {
    container.innerHTML =
      '<div class="empty-state"><strong>No research progress ledger yet</strong>' +
      'This view reads <code>data/research/gseo-research-progress.json</code>, which the local Knowledge Base derives ' +
      'from its completed artefacts. Until that file exists there is no derived stage to show.</div>';
    return;
  }
  const chain = state.chains[doc.chain] || null;
  const counts = stageCounts(doc);

  view.stage = 'all';
  container.innerHTML =
    headerMarkup(doc, chain, counts) +
    stagesPanel(doc, counts) +
    '<section class="panel" aria-labelledby="categories-heading">' +
      '<h2 id="categories-heading">Categories <span class="record-count" data-category-count></span></h2>' +
      '<p class="panel-note">One card per Google SEO category: the stage its artefacts support, the artefacts ' +
        'themselves, the research tasks and papers recorded against it, and the live node counts from the chain. ' +
        'A packet is a lead document and never evidence.</p>' +
      filterBarMarkup(doc, counts) +
      '<div data-category-list></div>' +
    '</section>';

  renderList(container, doc, chain);

  if (controller) controller.abort();
  controller = new AbortController();
  container.addEventListener('click', (event) => {
    const button = event.target.closest('[data-stage-filter]');
    if (!button) return;
    view.stage = button.getAttribute('data-stage-filter') || 'all';
    container.querySelectorAll('[data-stage-filter]').forEach((node) => {
      node.setAttribute('aria-pressed', node.getAttribute('data-stage-filter') === view.stage ? 'true' : 'false');
    });
    renderList(container, doc, chain);
  }, { signal: controller.signal });
}
