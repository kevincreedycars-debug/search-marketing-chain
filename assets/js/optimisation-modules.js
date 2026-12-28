// optimisation-modules.js — M8: the Optimisation Modules dashboard.
//
// A read-only view of data/optimisation-modules.json: every optimisation module against the one
// standard interface, the orchestration plan the registry supports (dependency order, priority,
// the integration interfaces each module still waits for) and the integration interfaces
// themselves with their declared state.
//
// Nothing here runs a module, calls an interface, schedules a job or writes data. The plan is a
// reading of the declared registry, rebuilt at render time (assets/js/module-rules.js), so it can
// never disagree with the validator or the unit checks. A module is a definition, not a finding:
// no card changes a node status, adds an evidence record or edits research-register.json, and the
// evidence reading on a card is derived from the research nodes the module names.

import { state } from './data.js';
import { esc } from './chain-view.js';
import * as rules from './module-rules.js';
import { checkCoverage, COVERAGE_STATE_LABELS, COVERAGE_STATE_BADGES } from './audit-rules.js';

let controller = null;
const openModules = new Set();

function plural(count, singular, pluralWord) {
  return count === 1 ? singular : (pluralWord || singular + 's');
}

function badge(label, badgeClass) {
  return '<span class="badge ' + badgeClass + '">' + esc(label) + '</span>';
}

function chip(text) {
  return '<span class="chip">' + esc(String(text)) + '</span>';
}

function registry() {
  const doc = state.modules;
  return doc && Array.isArray(doc.modules) ? doc : null;
}

// Every loaded node in every chain, the shape evidenceReading() expects (id → { node, chainId }).
function nodeIndex() {
  const index = new Map();
  state.order.forEach((chainId) => {
    const chain = state.chains[chainId];
    if (!chain) return;
    chain.nodesById.forEach((entry, id) => index.set(id, entry));
  });
  return index;
}

// Node evidence may be stored as a list or as a space-separated string; both read the same.
function evidenceIdsOf(node) {
  const raw = node && node.evidence;
  if (Array.isArray(raw)) return raw.filter((id) => typeof id === 'string' && id);
  if (typeof raw === 'string') return raw.split(/\s+/).filter(Boolean);
  return [];
}

// Supporting evidence is derived, never stored on the module: the evidence records are read from
// the nodes the module names, so a module cannot cite a record of its own.
function derivedEvidence(module, index) {
  const ids = new Set();
  (module.nodeIds || []).forEach((nodeId) => {
    const entry = index.get(nodeId);
    const node = entry && entry.node ? entry.node : entry;
    if (!node) return;
    evidenceIdsOf(node).forEach((id) => ids.add(id));
  });
  const records = [...ids].map((id) => state.evidence.get(id) || { id, missing: true });
  return {
    ids: records.map((record) => record.id),
    primary: records.filter((record) => record.primaryChecked === true).length,
    missing: records.filter((record) => record.missing).length
  };
}

function stageName(stageId) {
  const chain = state.chains['master-optimisation'];
  const stages = chain && Array.isArray(chain.stages) ? chain.stages : [];
  const found = stages.find((stage) => stage.id === stageId);
  return found ? found.name : stageId;
}

function categoryName(categoryId) {
  const chain = state.chains['master-optimisation'];
  const categories = chain && Array.isArray(chain.categories) ? chain.categories : [];
  const found = categories.find((category) => category.id === categoryId);
  return found ? found.name : categoryId;
}

function destForNode(nodeId) {
  let dest = '';
  state.order.forEach((chainId) => {
    const chain = state.chains[chainId];
    if (!dest && chain && chain.nodesById.has(nodeId)) dest = chainId;
  });
  return dest;
}

function nodeChips(nodeIds) {
  const list = Array.isArray(nodeIds) ? nodeIds : [];
  if (!list.length) return '';
  return list.map((id) => {
    const dest = destForNode(id);
    if (!dest) return '<span class="chip" title="Node not loaded">' + esc(id) + '</span>';
    return '<a class="chip" href="#/' + esc(dest) + '/' + esc(id) + '">' + esc(id) + '</a>';
  }).join('');
}

function field(label, markup) {
  if (!markup) return '';
  return '<div class="opt-field"><span class="opt-label">' + esc(label) + '</span>' + markup + '</div>';
}

function listMarkup(items, ordered) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) return '';
  const tag = ordered ? 'ol' : 'ul';
  return '<' + tag + ' class="opt-list">' + list.map((item) => '<li>' + esc(String(item)) + '</li>').join('') + '</' + tag + '>';
}

function paragraph(text) {
  return text ? '<p>' + esc(String(text)) + '</p>' : '';
}

// ---- one module -------------------------------------------------------------------------------

function moduleMarkup(module, entry, index, position) {
  const stateBadge = badge(
    rules.PLAN_STATE_LABELS[entry.state] || entry.state,
    rules.PLAN_STATE_BADGES[entry.state] || 'badge-evidence'
  );
  const maturityBadge = badge(
    rules.MODULE_MATURITY_LABELS[entry.maturity] || entry.maturity,
    rules.MODULE_MATURITY_BADGES[entry.maturity] || 'badge-evidence'
  );

  const reading = rules.evidenceReading(module, index);
  const evidence = derivedEvidence(module, index);
  const readingChip = reading.total
    ? chip('Research nodes: ' + reading.confirmed + ' of ' + reading.total + ' confirmed · ' + reading.state)
    : chip('No research node named yet');

  const meta = [];
  meta.push(chip('Priority ' + entry.priority));
  meta.push(chip('Step ' + position + ' of the plan'));
  if (module.stage) meta.push(chip('Stage ' + stageName(module.stage)));
  if (module.categoryId) meta.push(chip('Category ' + categoryName(module.categoryId)));
  if (module.lastReviewed) meta.push(chip('Reviewed ' + module.lastReviewed));
  meta.push(readingChip);
  // M10: how many of the audit checks declared for this module actually run in this build. A
  // running check never makes the module operational: the maturity and the plan state are M8's.
  const coverage = checkCoverage(registry());
  const coverageRow = coverage.rows.find((row) => row.moduleId === entry.id) || null;
  if (coverageRow) {
    meta.push(chip('Audit checks: ' + coverageRow.implemented + ' of ' + coverageRow.checks + ' implemented' +
      (coverageRow.blocked ? ' · ' + coverageRow.blocked + ' blocked' : '')));
  }

  // What the module still waits for, named rather than counted: an interface by name and state, a
  // dependency by name and its own state, a broken definition by its reason.
  const blockers = [];
  entry.waitingOn.forEach((dep) => {
    blockers.push(chip('Waits for ' + dep.name + ' · ' + (rules.PLAN_STATE_LABELS[dep.state] || dep.state).toLowerCase()));
  });
  entry.missing.forEach((missing) => {
    blockers.push(chip('Needs ' + missing.name + ' · ' + rules.INTEGRATION_STATE_LABELS[missing.state].toLowerCase()));
  });
  entry.reasons.forEach((reason) => blockers.push(chip('Problem: ' + reason)));

  const bodyId = 'opt-body-' + entry.id;
  const open = openModules.has(entry.id);
  const implementation = module.implementation || {};
  const performance = module.performance || {};
  const modeLabel = rules.IMPLEMENTATION_MODE_LABELS[implementation.mode] || implementation.mode || '';
  const evidenceChips = evidence.ids.map((id) => {
    const record = state.evidence.get(id);
    const suffix = record && record.primaryChecked === true
      ? ' · primary checked'
      : (record ? ' · not primary checked' : ' · record not loaded');
    return '<span class="chip">' + esc(id + suffix) + '</span>';
  }).join('');

  const body = [
    field('What it checks, in order', listMarkup(module.auditLogic, true)),
    field('What it recommends', listMarkup(module.recommendations, false)),
    field('How a change is made', (modeLabel ? '<p>' + esc(modeLabel) + '</p>' : '') + listMarkup(implementation.steps, true)),
    field('How the change is verified', listMarkup(module.verification, false)),
    field('How the outcome is measured',
      (Array.isArray(performance.metrics) && performance.metrics.length ? listMarkup(performance.metrics, false) : '') +
      paragraph(performance.baseline) +
      (performance.cadence ? '<p>Cadence: ' + esc(String(performance.cadence)) + '</p>' : '')),
    coverageRow
      ? field('Audit checks in this build (M10)',
        '<p>' + badge(COVERAGE_STATE_LABELS[coverageRow.state] || coverageRow.state,
          COVERAGE_STATE_BADGES[coverageRow.state] || 'badge-evidence') + '</p>' +
        (coverageRow.implementedCheckIds.length
          ? '<p class="opt-derivation">Implemented and run by the audit engine: ' +
            coverageRow.implementedCheckIds.map((id) => '<code>' + esc(id) + '</code>').join(', ') + '.</p>'
          : '') +
        (coverageRow.blockedCheckIds.length
          ? '<p class="opt-derivation">Declared and blocked: ' +
            coverageRow.blockedCheckIds.map((id) => '<code>' + esc(id) + '</code>').join(', ') +
            '. Each blocked check states what it would observe and what is missing.</p>'
          : '') +
        '<p class="opt-derivation">A check that runs is not a running module: this reading never changes the maturity ' +
          'above or the plan state. The findings and the tasks are on the Website Audits view.</p>')
      : '',
    field('Research nodes it rests on',
      (module.nodeIds || []).length
        ? '<div class="opt-nodes">' + nodeChips(module.nodeIds) + '</div>' +
          '<p class="opt-derivation">Evidence confidence is derived from these nodes: ' + reading.confirmed + ' of ' +
          reading.total + ' ' + plural(reading.total, 'node') + ' confirmed, so the module reads ' + reading.state +
          '. A module stores no evidence of its own and confirms no claim.</p>'
        : '<p class="opt-derivation">No research node is named yet.</p>'),
    evidence.ids.length
      ? field('Supporting evidence, derived from those nodes',
        '<div class="opt-nodes">' + evidenceChips + '</div>' +
        '<p class="opt-derivation">' + evidence.primary + ' of ' + evidence.ids.length + ' ' +
        plural(evidence.ids.length, 'record') + ' primary checked' +
        (evidence.missing ? ' · ' + evidence.missing + ' record' + (evidence.missing === 1 ? '' : 's') + ' not loaded' : '') + '.</p>')
      : ''
  ].join('');

  return (
    '<article class="record record-collected opt-card" data-module="' + esc(entry.id) + '" data-state="' + esc(entry.state) +
      '" data-maturity="' + esc(entry.maturity) + '">' +
      '<div class="record-head">' +
        '<span class="record-id">' + esc(entry.id) + '</span>' +
        '<span class="record-title">' + esc(entry.name) + '</span>' +
        stateBadge +
        maturityBadge +
      '</div>' +
      '<div class="record-meta">' + meta.join('') + '</div>' +
      (blockers.length ? '<div class="record-meta opt-blockers">' + blockers.join('') + '</div>' : '') +
      '<button class="btn btn-sm opt-toggle" type="button" data-opt-toggle aria-expanded="' + (open ? 'true' : 'false') +
        '" aria-controls="' + esc(bodyId) + '">' + (open ? 'Hide the definition' : 'Show the definition') + '</button>' +
      '<div class="opt-body" id="' + esc(bodyId) + '"' + (open ? '' : ' hidden') + '>' + body + '</div>' +
    '</article>'
  );
}

// ---- the three sections -----------------------------------------------------------------------

function headerMarkup(doc, plan, integrations) {
  const modules = doc.modules || [];
  const maturity = {};
  rules.MODULE_MATURITY.forEach((key) => { maturity[key] = 0; });
  modules.forEach((module) => {
    const key = rules.MODULE_MATURITY.includes(module.maturity) ? module.maturity : 'planned';
    maturity[key] += 1;
  });
  const implemented = integrations.filter((integration) => integration.state === 'implemented').length;

  const chips = [chip(plan.counts.total + ' ' + plural(plan.counts.total, 'module') + ' in the plan')];
  rules.MODULE_MATURITY.forEach((key) => {
    if (maturity[key]) chips.push(chip(maturity[key] + ' ' + rules.MODULE_MATURITY_LABELS[key].toLowerCase()));
  });
  if (plan.counts.ready) chips.push(chip(plan.counts.ready + ' with every interface in place'));
  if (plan.counts.awaitingData) chips.push(chip(plan.counts.awaitingData + ' awaiting data'));
  if (plan.counts.waitingOnDependency) chips.push(chip(plan.counts.waitingOnDependency + ' waiting on a dependency'));
  if (plan.counts.broken) chips.push(chip(plan.counts.broken + ' with a broken definition'));
  chips.push(chip(plan.counts.executable + ' executable'));
  chips.push(chip(integrations.length + ' integration ' + plural(integrations.length, 'interface') + ' · ' + implemented + ' implemented'));
  // M10: how many of the audit checks declared across the registry run in this build.
  const coverage = checkCoverage(doc);
  chips.push(chip(coverage.counts.implemented + ' of ' + coverage.counts.checks + ' audit checks implemented · ' +
    coverage.counts.partial + ' ' + plural(coverage.counts.partial, 'module') + ' partly covered'));

  return (
    '<section class="panel opt-intro">' +
      '<p class="opt-eyebrow">Optimisation modules</p>' +
      '<h2 class="opt-title">' + esc(doc.name || 'Optimisation modules') + '</h2>' +
      (doc.purpose ? '<p class="opt-lede">' + esc(doc.purpose) + '</p>' : '') +
      '<p class="opt-lede opt-lede-quiet">' + esc(doc.note || 'A module is a definition, not a runner.') + '</p>' +
      '<p class="opt-lede opt-lede-quiet">Maturity is what backs a module in this build, never the confidence of the ' +
        'research behind it: the evidence reading on each card is derived from the research nodes the module names. ' +
        'The plan below is a reading of the registry, rebuilt at render time — nothing here schedules, runs or changes a module.</p>' +
      '<div class="opt-digest">' + chips.join('') + '</div>' +
      '<div class="opt-tools">' +
        '<button class="btn opt-tool" type="button" data-opt-all="expand">Expand all</button>' +
        '<button class="btn opt-tool" type="button" data-opt-all="collapse">Collapse all</button>' +
        '<span class="opt-tool-note">' + plan.counts.total + ' ' + plural(plan.counts.total, 'module') +
          ' in dependency order, then priority</span>' +
      '</div>' +
    '</section>'
  );
}

function planMarkup(doc, plan, index) {
  const byId = new Map((doc.modules || []).map((module) => [module.id, module]));
  const cards = plan.order.map((id, position) => moduleMarkup(byId.get(id), plan.entries[position], index, position + 1));
  const problems = plan.problems;
  const found = problems.unknown.length + problems.self.length + problems.cycles.length;
  const problemNote = found
    ? '<p class="opt-problem">' + problems.unknown.length + ' unknown ' + plural(problems.unknown.length, 'dependency', 'dependencies') +
      ', ' + problems.self.length + ' self ' + plural(problems.self.length, 'dependency', 'dependencies') + ' and ' +
      problems.cycles.length + ' ' + plural(problems.cycles.length, 'cycle') + ' found in the registry. Each one is reported ' +
      'on its own module below and none of them is run.</p>'
    : '';
  return (
    '<section class="panel" aria-labelledby="opt-plan-heading">' +
      '<h2 id="opt-plan-heading">Orchestration plan</h2>' +
      '<p class="panel-note">Every module in an order that respects its dependencies and, between modules that are ' +
        'otherwise equal, its declared priority. A module is executable only when every integration interface it needs ' +
        'is implemented and its own maturity is live or local; a module that is only planned is ready to build on, not ' +
        'something that runs.</p>' +
      problemNote +
      (cards.length
        ? '<div class="records opt-plan">' + cards.join('') + '</div>'
        : '<p class="muted">The registry declares no module yet.</p>') +
    '</section>'
  );
}

function integrationsMarkup(doc, modules) {
  const integrations = Array.isArray(doc.integrations) ? doc.integrations : [];
  const rows = integrations.map((integration) => {
    const users = modules.filter((module) => (module.dataRequirements || []).includes(integration.id));
    const stateLabel = rules.INTEGRATION_STATE_LABELS[integration.state] || integration.state;
    const stateBadge = badge(stateLabel, rules.INTEGRATION_STATE_BADGES[integration.state] || 'badge-evidence');
    const meta = [chip(integration.id)];
    if (integration.group) meta.push(chip(rules.INTEGRATION_GROUP_LABELS[integration.group] || integration.group));
    if (integration.mode) meta.push(chip('Mode: ' + (rules.IMPLEMENTATION_MODE_LABELS[integration.mode] || integration.mode)));
    meta.push(chip('Needed by ' + users.length + ' ' + plural(users.length, 'module')));
    return (
      '<li class="source-row opt-integration" data-integration="' + esc(integration.id) + '" data-state="' + esc(integration.state) + '">' +
        '<div class="source-head">' +
          '<span class="source-name">' + esc(integration.name || integration.id) + '</span>' +
          stateBadge +
        '</div>' +
        '<div class="source-meta">' + meta.join('') + '</div>' +
        (integration.purpose ? '<p class="source-note">' + esc(integration.purpose) + '</p>' : '') +
        (integration.note ? '<ul class="source-limits"><li>' + esc(integration.note) + '</li></ul>' : '') +
        (users.length ? '<div class="source-meta opt-users">' + users.map((module) => chip(module.id)).join('') + '</div>' : '') +
      '</li>'
    );
  }).join('');
  return (
    '<section class="panel" aria-labelledby="opt-integrations-heading">' +
      '<h2 id="opt-integrations-heading">Integration interfaces</h2>' +
      '<p class="panel-note">The interfaces a module can ask for. An interface is <strong>implemented</strong> only when ' +
        'something in this repository already reads or writes through it; it is a <strong>placeholder</strong> when ' +
        'nothing is connected. While an interface a module needs is a placeholder, that module stays at awaiting data ' +
        'whatever its maturity says.</p>' +
      (rows ? '<ul class="source-list">' + rows + '</ul>' : '<p class="muted">The registry declares no integration interface.</p>') +
    '</section>'
  );
}

function interfaceMarkup(doc) {
  const contract = Array.isArray(doc.interface) ? doc.interface : [];
  const rows = contract.map((entry) => (
    '<li class="source-row opt-interface">' +
      '<div class="source-head">' +
        '<span class="opt-interface-key">' + esc(entry.key || '') + '</span>' +
        '<span class="source-name">' + esc(entry.label || entry.key || '') + '</span>' +
        chip(entry.kind || '') +
        (entry.required ? chip('Required') : chip('Optional')) +
      '</div>' +
      (entry.note ? '<p class="source-note">' + esc(entry.note) + '</p>' : '') +
    '</li>'
  )).join('');
  return (
    '<section class="panel" aria-labelledby="opt-interface-heading">' +
      '<h2 id="opt-interface-heading">The module interface</h2>' +
      '<p class="panel-note">Every module is declared against this one contract, so a new module is a data edit and ' +
        'nothing else. A module may never carry a promotion, a status, a review status or an evidence id: it is a ' +
        'definition, not a finding.</p>' +
      (rows ? '<ul class="source-list">' + rows + '</ul>' : '<p class="muted">The registry declares no interface fields.</p>') +
    '</section>'
  );
}

// ---- view -------------------------------------------------------------------------------------

export function destroyOptimisationModulesView() {
  if (controller) {
    controller.abort();
    controller = null;
  }
}

export function renderOptimisationModulesView(container) {
  if (!container) return null;
  destroyOptimisationModulesView();
  const doc = registry();
  if (!doc) {
    container.innerHTML =
      '<div class="opt-view">' +
        '<section class="panel opt-intro">' +
          '<p class="opt-eyebrow">Optimisation modules</p>' +
          '<h2 class="opt-title">Optimisation modules</h2>' +
          '<p class="opt-lede">The module registry (<code>data/optimisation-modules.json</code>) could not be loaded, so ' +
            'there is no plan to show. Nothing is invented in its place.</p>' +
        '</section>' +
      '</div>';
    return container.firstElementChild;
  }

  const plan = rules.planModules(doc);
  const index = nodeIndex();
  const modules = Array.isArray(doc.modules) ? doc.modules : [];
  const integrations = Array.isArray(doc.integrations) ? doc.integrations : [];

  container.innerHTML =
    '<div class="opt-view">' +
      headerMarkup(doc, plan, integrations) +
      planMarkup(doc, plan, index) +
      integrationsMarkup(doc, modules) +
      interfaceMarkup(doc) +
    '</div>';

  const root = container.querySelector('.opt-view');
  controller = new AbortController();
  container.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-opt-toggle]');
    if (toggle) {
      const card = toggle.closest('.opt-card');
      const body = card ? card.querySelector('.opt-body') : null;
      if (!card || !body) return;
      const id = card.getAttribute('data-module');
      const next = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', next ? 'true' : 'false');
      toggle.textContent = next ? 'Hide the definition' : 'Show the definition';
      body.hidden = !next;
      if (next) openModules.add(id);
      else openModules.delete(id);
      return;
    }
    const all = event.target.closest('[data-opt-all]');
    if (!all || !root) return;
    const expand = all.getAttribute('data-opt-all') === 'expand';
    root.querySelectorAll('.opt-card').forEach((card) => {
      const id = card.getAttribute('data-module');
      const button = card.querySelector('[data-opt-toggle]');
      const body = card.querySelector('.opt-body');
      if (button) {
        button.setAttribute('aria-expanded', expand ? 'true' : 'false');
        button.textContent = expand ? 'Hide the definition' : 'Show the definition';
      }
      if (body) body.hidden = !expand;
      if (expand) openModules.add(id);
      else openModules.delete(id);
    });
  }, { signal: controller.signal });

  return root;
}
