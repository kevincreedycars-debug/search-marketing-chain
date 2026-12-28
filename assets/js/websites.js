// websites.js — M9: the Websites dashboard.
//
// `#/websites` is the portfolio overview: where the registry lives, the portfolios, the website
// registry itself, the Add Website workflow, the data availability matrix, the module eligibility
// matrix and the connector contracts. `#/websites/<website-id>` is one website: its stack, its
// connections and their state, the data it still owes the modules, the modules it is eligible for
// and its audit readiness.
//
// Everything is derived at render time from data the shell has loaded: the committed registry
// (synthetic records only), the browser-local records in localStorage smc.websites.v1, the connector
// contracts and the M8 module registry. The rules live in assets/js/website-rules.js, the browser
// store in assets/js/website-store.js. Nothing here crawls, connects, audits or changes a website,
// marks a connector connected, runs a module or writes a chain, an evidence record or the register.

import { state } from './data.js';
import { esc } from './chain-view.js';
import * as rules from './website-rules.js';
import { MODULE_MATURITY_LABELS } from './module-rules.js';
import * as store from './website-store.js';
import { findingSummary, taskSummary } from './audit-rules.js';

let controller = null;
let portalFilter = 'all';
const openConnectors = new Set();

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
  const doc = state.websites;
  return doc && Array.isArray(doc.websites) ? doc : null;
}

function connectorsDoc() {
  const doc = state.connectors;
  return doc && Array.isArray(doc.connectors) ? doc : null;
}

function modulesDoc() {
  const doc = state.modules;
  return doc && Array.isArray(doc.modules) ? doc : null;
}

function websites() {
  return store.allWebsites(registry());
}

function engineName(engineId) {
  const chain = state.chains[engineId];
  return chain ? chain.name : engineId;
}

function portfolioOf(doc, portfolioId) {
  const list = doc && Array.isArray(doc.portfolios) ? doc.portfolios : [];
  return list.find((portfolio) => portfolio.id === portfolioId) || null;
}

function integrationName(interfaceId) {
  const doc = modulesDoc();
  const list = doc && Array.isArray(doc.integrations) ? doc.integrations : [];
  const found = list.find((integration) => integration.id === interfaceId);
  return found ? found.name : interfaceId;
}

function platformLabel(platform) {
  return rules.PLATFORM_LABELS[platform] || platform || 'Unknown';
}

function integrationCounts() {
  const doc = modulesDoc();
  const list = doc && Array.isArray(doc.integrations) ? doc.integrations : [];
  return {
    total: list.length,
    implemented: list.filter((integration) => integration.state === 'implemented').length
  };
}


// ---- the header --------------------------------------------------------------------------------

function headerMarkup(doc, list) {
  const summary = rules.registrySummary(list, connectorsDoc(), modulesDoc());
  const modules = integrationCounts();
  const tier = (doc.persistence && doc.persistence.tier) || 'synthetic-committed';
  const chips = [
    chip(doc.portfolios.length + ' ' + plural(doc.portfolios.length, 'portfolio')),
    chip(summary.websites + ' ' + plural(summary.websites, 'website') + ' · ' + summary.synthetic + ' synthetic' +
      (summary.local ? ' · ' + summary.local + ' in this browser' : '')),
    chip('Storage: ' + (rules.PERSISTENCE_TIER_LABELS[tier] || tier) + (summary.local ? ' + this browser' : '')),
    chip(summary.connectors + ' ' + plural(summary.connectors, 'connector') + ' · ' + summary.tested + ' tested'),
    chip(summary.connected + ' connected ' + plural(summary.connected, 'source')),
    chip(summary.eligiblePairs + ' of ' + summary.relevantPairs + ' module-site pairs eligible'),
    chip(modules.total + ' integration ' + plural(modules.total, 'interface') + ' · ' + modules.implemented + ' implemented')
  ];
  return (
    '<section class="panel site-intro">' +
      '<p class="site-eyebrow">Websites</p>' +
      '<h2 class="site-title">' + esc(doc.name || 'Website registry') + '</h2>' +
      (doc.purpose ? '<p class="site-lede">' + esc(doc.purpose) + '</p>' : '') +
      '<p class="site-lede site-lede-quiet">' + esc(doc.note || '') + '</p>' +
      '<p class="site-lede site-lede-quiet">A website record is a scope, not a result: registering a site connects nothing ' +
        'and proves nothing. No connector is connected until a recorded read test says so, and no optimisation module ' +
        'becomes executable because a website was registered.</p>' +
      '<div class="site-digest">' + chips.join('') + '</div>' +
    '</section>'
  );
}

// ---- where the registry lives ------------------------------------------------------------------

function persistenceMarkup(doc) {
  const persistence = doc.persistence || {};
  const backend = persistence.privateBackend || {};
  const tier = persistence.tier || 'synthetic-committed';
  const counts = store.counts(doc);
  const chips = [
    chip('Tier: ' + (rules.PERSISTENCE_TIER_LABELS[tier] || tier)),
    chip('Private backend: ' + (backend.available ? 'available' : 'not available')),
    chip('Committed file: ' + (persistence.committedFile || 'data/website-registry.json')),
    chip('Browser store: ' + (persistence.browserKey || store.STORE_KEY)),
    chip(counts.synthetic + ' synthetic committed · ' + counts.local + ' in this browser')
  ];
  const ruleList = Array.isArray(persistence.rules) ? persistence.rules : [];
  return (
    '<section class="panel" aria-labelledby="site-persistence-heading">' +
      '<h2 id="site-persistence-heading">Where the registry lives</h2>' +
      '<p class="panel-note">The private website inventory is not published. The committed registry holds synthetic ' +
        'records on reserved domains; the owner\'s real websites stay in this browser. No credential is stored in ' +
        'either place, and the private research intake follows the same rule: what this browser holds is not on ' +
        'GitHub Pages.</p>' +
      '<div class="record-meta">' + chips.join('') + '</div>' +
      '<ul class="site-rules">' + ruleList.map((rule) => '<li>' + esc(rule) + '</li>').join('') + '</ul>' +
      (backend.note ? '<p class="panel-note site-backend-note">Private backend (' + esc(backend.provider || 'none') + '): ' +
        esc(backend.status || 'not-configured') + '. ' + esc(backend.note) + '</p>' : '') +
      '<div class="form-actions">' +
        '<button class="btn btn-sm" type="button" data-site-export>Export this browser\'s websites</button>' +
        '<label class="btn btn-sm site-import-label">Import a copy<input class="site-import-input" type="file" accept=".json" data-site-import></label>' +
      '</div>' +
      '<p class="site-caveat">An exported copy is the owner\'s own file: it is never committed to this repository and ' +
        'never served by GitHub Pages.</p>' +
    '</section>'
  );
}


// ---- portfolios --------------------------------------------------------------------------------

function portfolioMarkup(doc, list) {
  const portfolios = Array.isArray(doc.portfolios) ? doc.portfolios : [];
  const cards = portfolios.map((portfolio) => {
    const owned = list.filter((website) => website.portfolioId === portfolio.id);
    const summary = rules.registrySummary(owned, connectorsDoc(), modulesDoc());
    const meta = [
      chip(portfolio.id),
      chip(rules.PORTFOLIO_KIND_LABELS[portfolio.kind] || portfolio.kind),
      chip(owned.length + ' ' + plural(owned.length, 'website')),
      chip(summary.connected + ' connected ' + plural(summary.connected, 'source')),
      chip(summary.eligiblePairs + ' eligible module ' + plural(summary.eligiblePairs, 'pair'))
    ];
    const members = owned.length
      ? '<div class="record-meta site-members">' + owned.map((website) =>
        '<a class="chip" href="#/websites/' + esc(website.id) + '">' + esc(website.name) + '</a>').join('') + '</div>'
      : '<p class="site-empty">No website is registered in this portfolio yet.</p>';
    return (
      '<article class="record record-collected site-portfolio" data-portfolio="' + esc(portfolio.id) + '">' +
        '<div class="record-head">' +
          '<span class="record-id">' + esc(portfolio.id) + '</span>' +
          '<span class="record-title">' + esc(portfolio.name) + '</span>' +
        '</div>' +
        (portfolio.description ? '<p class="site-description">' + esc(portfolio.description) + '</p>' : '') +
        '<div class="record-meta">' + meta.join('') + '</div>' +
        members +
        (portfolio.note ? '<p class="site-caveat">' + esc(portfolio.note) + '</p>' : '') +
      '</article>'
    );
  }).join('');
  return (
    '<section class="panel" aria-labelledby="site-portfolios-heading">' +
      '<h2 id="site-portfolios-heading">Portfolios</h2>' +
      '<p class="panel-note">A portfolio groups websites that share a business model and a way of measuring success. ' +
        'The counts below are derived from the registered websites at render time.</p>' +
      (cards ? '<div class="records site-portfolios">' + cards + '</div>' : '<p class="muted">No portfolio is registered.</p>') +
    '</section>'
  );
}

// ---- the website registry ----------------------------------------------------------------------

function websiteCard(website, doc) {
  const connectors = connectorsDoc();
  const connections = rules.connectionCounts(connectors, website);
  const readiness = rules.auditReadiness(modulesDoc(), connectors, website);
  const portfolio = portfolioOf(doc, website.portfolioId);
  const meta = [
    chip(website.domain),
    chip(portfolio ? portfolio.name : website.portfolioId),
    chip(platformLabel(website.stack && website.stack.cms)),
    chip(platformLabel(website.stack && website.stack.commerce)),
    chip(rules.WEBSITE_TYPE_LABELS[website.type] || website.type),
    chip((website.engines || []).length + ' ' + plural((website.engines || []).length, 'engine')),
    chip(connections.connected + ' of ' + connections.total + ' sources connected'),
    chip(readiness.eligible + ' of ' + readiness.relevant + ' modules eligible')
  ];
  return (
    '<article class="record record-collected site-card" data-website="' + esc(website.id) + '" data-record="' + esc(website.record) + '">' +
      '<div class="record-head">' +
        '<span class="record-id">' + esc(website.id) + '</span>' +
        '<span class="record-title">' + esc(website.name) + '</span>' +
        badge(rules.RECORD_LABELS[website.record] || website.record, rules.RECORD_BADGES[website.record] || 'badge-evidence') +
        badge(readiness.label, readiness.badge) +
      '</div>' +
      '<div class="record-meta">' + meta.join('') + '</div>' +
      '<div class="record-controls">' +
        '<a class="btn btn-sm" href="#/websites/' + esc(website.id) + '">Open the website</a>' +
        (website.record === 'browser-local'
          ? '<button class="btn btn-sm" type="button" data-site-remove="' + esc(website.id) + '">Remove from this browser</button>'
          : '') +
      '</div>' +
    '</article>'
  );
}

function registryMarkup(doc, list) {
  const portfolios = Array.isArray(doc.portfolios) ? doc.portfolios : [];
  const buttons = [{ id: 'all', label: 'All portfolios' }]
    .concat(portfolios.map((portfolio) => ({ id: portfolio.id, label: portfolio.name })))
    .map((entry) => '<button class="btn btn-sm task-filter site-filter" type="button" data-site-filter="' + esc(entry.id) +
      '" aria-pressed="' + (portalFilter === entry.id ? 'true' : 'false') + '">' + esc(entry.label) + '</button>')
    .join('');
  const visible = portalFilter === 'all' ? list : list.filter((website) => website.portfolioId === portalFilter);
  const cards = visible.map((website) => websiteCard(website, doc)).join('');
  const counts = store.counts(doc);
  return (
    '<section class="panel" aria-labelledby="site-registry-heading">' +
      '<h2 id="site-registry-heading">Website registry</h2>' +
      '<p class="panel-note">' + counts.total + ' ' + plural(counts.total, 'website') + ': ' + counts.synthetic +
        ' synthetic committed ' + plural(counts.synthetic, 'record') + ' and ' + counts.local + ' in this browser. ' +
        'A synthetic record names no real site; a browser record is the owner\'s own and is not published.</p>' +
      '<div class="task-filters site-filters" role="group" aria-label="Filter websites by portfolio">' + buttons + '</div>' +
      (cards ? '<div class="records site-list">' + cards + '</div>' : '<p class="muted">No website is registered in this portfolio yet.</p>') +
    '</section>'
  );
}

// ---- the Add Website workflow ------------------------------------------------------------------

function optionsMarkup(values, labels, selected) {
  return values.map((value) => '<option value="' + esc(value) + '"' + (value === selected ? ' selected' : '') + '>' +
    esc(labels[value] || value) + '</option>').join('');
}

function checksMarkup(name, values, labels) {
  return values.map((value) => '<label class="check"><input type="checkbox" name="' + esc(name) + '" value="' + esc(value) + '">' +
    esc(labels[value] || value) + '</label>').join('');
}

function addFormMarkup(doc) {
  const portfolios = Array.isArray(doc.portfolios) ? doc.portfolios : [];
  const portfolioOptions = portfolios.map((portfolio) => '<option value="' + esc(portfolio.id) + '">' +
    esc(portfolio.name) + '</option>').join('');
  return (
    '<section class="panel" aria-labelledby="site-add-heading">' +
      '<h2 id="site-add-heading">Add a website</h2>' +
      '<p class="panel-note">The website is checked by the same rules the validator runs, then kept in this browser ' +
        'only (localStorage smc.websites.v1). Nothing is committed and no credential is asked for: a connection is set ' +
        'on the website afterwards, and it records a credential state, never a value.</p>' +
      '<form class="site-form" data-site-form novalidate>' +
        '<div class="site-form-grid">' +
          '<div class="field"><label for="site-name">Website name</label>' +
            '<input class="input" id="site-name" name="name" type="text" placeholder="Northwind Gear" autocomplete="off"></div>' +
          '<div class="field"><label for="site-domain">Domain</label>' +
            '<input class="input" id="site-domain" name="domain" type="text" placeholder="shop.example — the host only" autocomplete="off"></div>' +
          '<div class="field"><label for="site-portfolio">Portfolio</label>' +
            '<select class="select" id="site-portfolio" name="portfolioId">' + portfolioOptions + '</select></div>' +
          '<div class="field"><label for="site-cms">CMS platform</label>' +
            '<select class="select" id="site-cms" name="cms">' + optionsMarkup(rules.CMS_PLATFORMS, rules.PLATFORM_LABELS, 'wordpress') + '</select></div>' +
          '<div class="field"><label for="site-commerce">E-commerce platform</label>' +
            '<select class="select" id="site-commerce" name="commerce">' + optionsMarkup(rules.COMMERCE_PLATFORMS, rules.PLATFORM_LABELS, 'none') + '</select></div>' +
          '<div class="field"><label for="site-type">Website type</label>' +
            '<select class="select" id="site-type" name="type">' + optionsMarkup(rules.WEBSITE_TYPES, rules.WEBSITE_TYPE_LABELS, 'ecommerce-store') + '</select></div>' +
          '<div class="field"><label for="site-markets">Target markets (comma separated)</label>' +
            '<input class="input" id="site-markets" name="markets" type="text" placeholder="United Kingdom, Ireland" autocomplete="off"></div>' +
          '<div class="field"><label for="site-languages">Languages (comma separated)</label>' +
            '<input class="input" id="site-languages" name="languages" type="text" placeholder="en-GB" autocomplete="off"></div>' +
        '</div>' +
        '<p class="field-label">Business objectives</p>' +
        '<div class="checks">' + checksMarkup('objectives', rules.OBJECTIVES, rules.OBJECTIVE_LABELS) + '</div>' +
        '<p class="field-label">Engines in scope</p>' +
        '<div class="checks">' + checksMarkup('engines', rules.ENGINES, {}) + '</div>' +
        '<div class="field"><label for="site-notes">Notes (optional)</label>' +
          '<textarea class="textarea" id="site-notes" name="notes" placeholder="What matters about this website. Never a credential."></textarea></div>' +
        '<ul class="site-error" data-site-error hidden></ul>' +
        '<div class="form-actions"><button class="btn btn-primary" type="submit">Add website</button>' +
          '<span class="site-caveat">A duplicate domain, an unsupported platform or a missing field is refused here.</span></div>' +
      '</form>' +
    '</section>'
  );
}


// ---- the data availability matrix --------------------------------------------------------------

function statusBadge(status) {
  return badge(rules.CONNECTION_STATE_LABELS[status] || status, rules.CONNECTION_STATE_BADGES[status] || 'badge-evidence');
}

function availabilityMarkup(list) {
  const doc = connectorsDoc();
  const connectors = doc ? doc.connectors : [];
  const head = '<tr><th scope="col">Connector</th><th scope="col">Interface</th>' +
    list.map((website) => '<th scope="col"><a href="#/websites/' + esc(website.id) + '">' + esc(website.name) + '</a></th>').join('') +
    '</tr>';
  const rows = connectors.map((connector) => {
    const cells = list.map((website) => {
      const applies = rules.connectorsForWebsite(doc, website).some((entry) => entry.id === connector.id);
      if (!applies) return '<td class="site-na">Not applicable</td>';
      const status = rules.connectionStatusOf(website, connector.id);
      return '<td data-connector="' + esc(connector.id) + '" data-status="' + esc(status) + '">' + statusBadge(status) + '</td>';
    }).join('');
    return '<tr data-connector-row="' + esc(connector.id) + '">' +
      '<th scope="row">' + esc(connector.name) + '</th>' +
      '<td>' + esc(connector.interface) + '</td>' + cells + '</tr>';
  }).join('');
  const summary = rules.registrySummary(list, doc, modulesDoc());
  return (
    '<section class="panel" aria-labelledby="site-availability-heading">' +
      '<h2 id="site-availability-heading">Data availability</h2>' +
      '<p class="panel-note">Which source is connected for each website. Every state is declared on the website or ' +
        'not configured at all: ' + summary.connected + ' of the applicable sources ' +
        (summary.connected === 1 ? 'is' : 'are') + ' connected. A connector that does not apply to a website\'s ' +
        'platform reads not applicable.</p>' +
      (connectors.length && list.length
        ? '<div class="site-matrix-wrap"><table class="site-matrix"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>'
        : '<p class="muted">No connector contract or no website is loaded, so there is no matrix to show.</p>') +
    '</section>'
  );
}

// ---- the module eligibility matrix -------------------------------------------------------------

function eligibilityCell(entry) {
  if (!entry) return '<span class="chip">Not in the plan</span>';
  if (!entry.relevant) return badge('Not in scope', 'badge-evidence');
  if (entry.eligible) return badge('Eligible for a future audit', 'badge-evidence');
  if (entry.broken) return badge('Broken definition', 'badge-suspected');
  if (entry.missing.length) return badge('Missing data', 'badge-suspected');
  return badge('Blocked by dependency', 'badge-suspected');
}

function eligibilityByWebsite(list) {
  const modules = modulesDoc();
  const connectors = connectorsDoc();
  const map = new Map();
  list.forEach((website) => {
    const result = rules.moduleEligibility(modules, connectors, website);
    map.set(website.id, {
      result,
      byModule: new Map(result.entries.map((entry) => [entry.moduleId, entry]))
    });
  });
  return map;
}

function eligibilityMarkup(list) {
  const modules = modulesDoc();
  const map = eligibilityByWebsite(list);
  const first = list.length ? map.get(list[0].id).result.entries : [];
  const head = '<tr><th scope="col">Module</th>' +
    list.map((website) => '<th scope="col"><a href="#/websites/' + esc(website.id) + '">' + esc(website.name) + '</a></th>').join('') +
    '</tr>';
  const rows = first.map((entry) => {
    const cells = list.map((website) => {
      const cell = map.get(website.id).byModule.get(entry.moduleId);
      return '<td data-module="' + esc(entry.moduleId) + '">' + eligibilityCell(cell) + '</td>';
    }).join('');
    return '<tr data-module-row="' + esc(entry.moduleId) + '">' +
      '<th scope="row">' + esc(entry.name) + '<span class="site-matrix-id">' + esc(entry.moduleId) + '</span></th>' + cells + '</tr>';
  }).join('');
  const totalEligible = [...map.values()].reduce((sum, item) => sum + item.result.counts.eligible, 0);
  const totalRelevant = [...map.values()].reduce((sum, item) => sum + item.result.counts.relevant, 0);
  return (
    '<section class="panel" aria-labelledby="site-eligibility-heading">' +
      '<h2 id="site-eligibility-heading">Module eligibility</h2>' +
      '<p class="panel-note">The bridge between the website registry and the ' + (modules ? modules.modules.length : 0) +
        ' optimisation modules: a module is eligible for a website when every integration interface it needs is covered for ' +
        'that site — implemented in the module registry, or served by a connected connector — and every dependency is ' +
        'eligible too. Eligible means its data is in place for a future audit; it does not make a planned module ' +
        'executable. ' + totalEligible + ' of ' + totalRelevant + ' relevant module-site pairs are eligible.</p>' +
      (modules && list.length
        ? '<div class="site-matrix-wrap"><table class="site-matrix"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>'
        : '<p class="muted">No module registry or no website is loaded, so there is no eligibility to show.</p>') +
    '</section>'
  );
}

// ---- the connector contracts -------------------------------------------------------------------

function listMarkup(items) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) return '';
  return '<ul class="opt-list">' + list.map((item) => '<li>' + esc(String(item)) + '</li>').join('') + '</ul>';
}

function fieldRow(label, markup) {
  return markup ? '<div class="opt-field"><span class="opt-label">' + esc(label) + '</span>' + markup + '</div>' : '';
}

function connectorMarkup(connector) {
  const open = openConnectors.has(connector.id);
  const bodyId = 'site-connector-' + connector.id;
  const auth = connector.auth || {};
  const validation = connector.validation || {};
  const testStatus = connector.testStatus || 'untested';
  const platforms = Array.isArray(connector.platforms) ? connector.platforms : [];
  const meta = [
    chip(rules.CONNECTOR_KIND_LABELS[connector.kind] || connector.kind),
    chip('Interface: ' + integrationName(connector.interface) + ' (' + connector.interface + ')'),
    chip('Access: ' + (connector.access || 'read-only')),
    chip(platforms.length ? 'Platform: ' + platforms.map(platformLabel).join(', ') : 'Applies to every website')
  ];
  const body = [
    fieldRow('How it authenticates', auth.method ? '<p>' + esc(auth.method) + '</p>' : ''),
    fieldRow('What it needs', listMarkup(auth.requirements)),
    fieldRow('Permissions it asks for', listMarkup(auth.permissions)),
    fieldRow('Where the credential is kept', auth.credentialStorage ? '<p>' + esc(auth.credentialStorage) + '</p>' : ''),
    fieldRow('What it can read', listMarkup(connector.data)),
    fieldRow('What it must not read', listMarkup(connector.notCovered)),
    fieldRow('How a connection is validated',
      (validation.check ? '<p>Check: ' + esc(validation.check) + '</p>' : '') +
      (validation.success ? '<p>Success: ' + esc(validation.success) + '</p>' : '') +
      (validation.failure ? '<p>Failure: ' + esc(validation.failure) + '</p>' : '')),
    fieldRow('What happens when it fails', listMarkup(connector.errorHandling)),
    fieldRow('How far it has been tested', connector.testNotes ? '<p>' + esc(connector.testNotes) + '</p>' : ''),
    fieldRow('Limitations', listMarkup(connector.limitations))
  ].join('');
  return (
    '<li class="source-row site-connector" data-connector-contract="' + esc(connector.id) + '" data-test-status="' + esc(testStatus) + '">' +
      '<div class="source-head">' +
        '<span class="source-name">' + esc(connector.name || connector.id) + '</span>' +
        badge(rules.CONNECTOR_TEST_LABELS[testStatus] || testStatus, rules.CONNECTOR_TEST_BADGES[testStatus] || 'badge-evidence') +
      '</div>' +
      '<div class="source-meta">' + meta.join('') + '</div>' +
      '<button class="btn btn-sm site-conn-toggle" type="button" data-conn-toggle="' + esc(connector.id) + '" aria-expanded="' +
        (open ? 'true' : 'false') + '" aria-controls="' + esc(bodyId) + '">' +
        (open ? 'Hide the contract' : 'Show the contract') + '</button>' +
      '<div class="site-conn-body" id="' + esc(bodyId) + '"' + (open ? '' : ' hidden') + '>' +
        (body || '<p class="arch-module-empty">Nothing further is recorded for this connector yet.</p>') +
      '</div>' +
    '</li>'
  );
}

function connectorsMarkup() {
  const doc = connectorsDoc();
  const list = doc ? doc.connectors : [];
  const tested = list.filter((connector) => connector.testStatus && connector.testStatus !== 'untested').length;
  return (
    '<section class="panel" aria-labelledby="site-connectors-heading">' +
      '<h2 id="site-connectors-heading">Connector contracts</h2>' +
      '<p class="panel-note">What each connector needs to authenticate, what it may read, which permissions it asks for, ' +
        'how a connection is validated and what happens when it fails. ' + list.length + ' ' +
        plural(list.length, 'contract') + ' · ' + tested + ' tested: no credential exists in this repository, no request ' +
        'has been made to a live site or property, and no connector is presented as operational.</p>' +
      (list.length
        ? '<ul class="source-list site-connectors">' + list.map(connectorMarkup).join('') + '</ul>'
        : '<p class="muted">The connector contract (data/website-connectors.json) could not be loaded.</p>') +
    '</section>'
  );
}



// ---- one website -------------------------------------------------------------------------------

// Committed experiments that name this domain as their test site. Derived from the experiment
// register: nothing is written back to either record.
function experimentRefs(website) {
  const records = state.experiments && Array.isArray(state.experiments.records) ? state.experiments.records : [];
  const domain = rules.normaliseDomain(website.domain);
  return records.filter((record) => {
    if (!record || typeof record.testSite !== 'string') return false;
    try {
      return rules.normaliseDomain(new URL(record.testSite).hostname) === domain;
    } catch (error) {
      return rules.normaliseDomain(record.testSite) === domain;
    }
  });
}

function detailHeadMarkup(website, doc) {
  const portfolio = portfolioOf(doc, website.portfolioId);
  const readiness = rules.auditReadiness(modulesDoc(), connectorsDoc(), website);
  const meta = [
    chip('Domain: ' + website.domain),
    chip('Portfolio: ' + (portfolio ? portfolio.name : website.portfolioId)),
    chip('CMS: ' + platformLabel(website.stack && website.stack.cms)),
    chip('E-commerce: ' + platformLabel(website.stack && website.stack.commerce)),
    chip('Type: ' + (rules.WEBSITE_TYPE_LABELS[website.type] || website.type)),
    chip('Added ' + (website.addedAt || 'unknown') + ' · reviewed ' + (website.lastReviewed || 'unknown'))
  ];
  const objectives = (website.objectives || []).map((id) => chip(rules.OBJECTIVE_LABELS[id] || id)).join('');
  const engines = (website.engines || []).map((id) => chip(engineName(id))).join('');
  return (
    '<section class="panel site-intro site-detail-head">' +
      '<p class="site-eyebrow"><a class="site-back" href="#/websites">← All websites</a></p>' +
      '<h2 class="site-title">' + esc(website.name) + '</h2>' +
      '<div class="record-head site-detail-badges">' +
        '<span class="record-id">' + esc(website.id) + '</span>' +
        badge(rules.RECORD_LABELS[website.record] || website.record, rules.RECORD_BADGES[website.record] || 'badge-evidence') +
        badge(readiness.label, readiness.badge) +
      '</div>' +
      '<div class="site-digest">' + meta.join('') + '</div>' +
      '<div class="site-detail-lists">' +
        '<div><p class="field-label">Business objectives</p><div class="record-meta">' + objectives + '</div></div>' +
        '<div><p class="field-label">Engines in scope</p><div class="record-meta">' + engines + '</div></div>' +
        '<div><p class="field-label">Target markets and languages</p><div class="record-meta">' +
          (website.markets || []).map((market) => chip(market)).join('') +
          (website.languages || []).map((language) => chip(language)).join('') + '</div></div>' +
      '</div>' +
      (website.notes ? '<p class="site-lede site-lede-quiet">' + esc(website.notes) + '</p>' : '') +
      (website.record === 'synthetic'
        ? '<p class="site-caveat">Synthetic record: this website is an example on a reserved domain. No real site is named here.</p>'
        : '<p class="site-caveat">Held in this browser only (localStorage ' + esc(store.STORE_KEY) + '). It is not committed to the repository and not served by GitHub Pages.</p>') +
    '</section>'
  );
}

// What the website still owes the modules: one row per interface that is not covered here, with the
// connectors on this site that would serve it and the modules waiting for it.
function outstandingMarkup(website) {
  const rows = rules.outstandingRequirements(modulesDoc(), connectorsDoc(), website);
  const items = rows.map((row) => {
    const connectors = (row.connectors || []).map((connector) =>
      '<span class="chip">' + esc(connector.name) + ' · ' + esc(connector.label) + '</span>').join('');
    return (
      '<li class="source-row site-requirement" data-interface="' + esc(row.interfaceId) + '">' +
        '<div class="source-head">' +
          '<span class="source-name">' + esc(row.interfaceName) + '</span>' +
          badge('Missing', 'badge-suspected') +
        '</div>' +
        '<div class="source-meta">' +
          chip(row.interfaceId) +
          chip(row.neededBy.length + ' ' + plural(row.neededBy.length, 'module') + ' waiting') +
        '</div>' +
        (connectors
          ? '<div class="source-meta site-req-connectors">' + connectors + '</div>'
          : '<p class="source-note">No registered connector serves this interface yet.</p>') +
      '</li>'
    );
  }).join('');
  return (
    '<section class="panel" aria-labelledby="site-outstanding-heading">' +
      '<h2 id="site-outstanding-heading">Outstanding data requirements</h2>' +
      '<p class="panel-note">What this website still owes the optimisation modules it is in scope for. A requirement is ' +
        'listed until a connector that serves its interface is connected for this site.</p>' +
      (items ? '<ul class="source-list site-requirements">' + items + '</ul>'
        : '<p class="muted">Every interface the relevant modules need is covered for this website.</p>') +
    '</section>'
  );
}


// Connection management: the state of each applicable connector on this website, the contract it
// has to satisfy and, for a website the owner added in this browser, the control to record a state.
function connectionControlMarkup(website, connector) {
  if (website.record !== 'browser-local') {
    return '<p class="site-caveat">Committed synthetic record: edit data/website-registry.json to change it.</p>';
  }
  const connection = rules.connectionOf(website, connector.id) || {};
  const current = connection.status || 'not-configured';
  const options = rules.SETTABLE_CONNECTION_STATES.map((state) => '<option value="' + esc(state) + '"' +
    (state === current ? ' selected' : '') + '>' + esc(rules.CONNECTION_STATE_LABELS[state]) + '</option>').join('');
  return (
    '<div class="site-conn-controls">' +
      '<div class="field"><label for="conn-status-' + esc(connector.id) + '">Connection state</label>' +
        '<select class="select" id="conn-status-' + esc(connector.id) + '" data-conn-status>' + options + '</select></div>' +
      '<div class="field"><label for="conn-note-' + esc(connector.id) + '">Note or failure message</label>' +
        '<input class="input" id="conn-note-' + esc(connector.id) + '" type="text" data-conn-note value="' +
          esc(connection.note || connection.error || '') + '"></div>' +
      '<button class="btn btn-sm" type="button" data-conn-save="' + esc(connector.id) + '">Save connection</button>' +
      '<p class="site-caveat">A connection cannot be marked connected here: only a recorded read test can do that, and ' +
        'this dashboard performs none.</p>' +
    '</div>'
  );
}

function connectionRowMarkup(website, connector) {
  const connection = rules.connectionOf(website, connector.id);
  const status = connection ? connection.status : 'not-configured';
  const credentialState = (connection && connection.credentialState) || 'none';
  const meta = [
    chip(rules.CONNECTOR_KIND_LABELS[connector.kind] || connector.kind),
    chip('Interface: ' + connector.interface),
    chip('Credential: ' + (rules.CREDENTIAL_STATE_LABELS[credentialState] || credentialState)),
    chip('Connector: ' + (rules.CONNECTOR_TEST_LABELS[connector.testStatus] || connector.testStatus).toLowerCase())
  ];
  if (connection && connection.lastAttemptedAt) meta.push(chip('Last attempted ' + connection.lastAttemptedAt));
  if (connection && connection.lastSuccessAt) meta.push(chip('Last success ' + connection.lastSuccessAt));
  if (connection && connection.failures) meta.push(chip(connection.failures + ' failed ' + plural(connection.failures, 'attempt')));
  const notes = [];
  if (connection && connection.requirement) notes.push('<p class="source-note">Requirement: ' + esc(connection.requirement) + '</p>');
  if (connection && connection.error) notes.push('<p class="site-failure">Recorded error: ' + esc(connection.error) + '</p>');
  if (connection && connection.note) notes.push('<p class="source-note">' + esc(connection.note) + '</p>');
  const validation = connector.validation || {};
  const check = validation.check
    ? '<ul class="source-limits"><li>How a connection would be proved: ' + esc(validation.check) + '</li></ul>'
    : '';
  return (
    '<li class="source-row site-connection" data-connector="' + esc(connector.id) + '" data-status="' + esc(status) + '">' +
      '<div class="source-head">' +
        '<span class="source-name">' + esc(connector.name || connector.id) + '</span>' +
        statusBadge(status) +
      '</div>' +
      '<div class="source-meta">' + meta.join('') + '</div>' +
      notes.join('') +
      check +
      connectionControlMarkup(website, connector) +
    '</li>'
  );
}

function connectionsMarkup(website) {
  const doc = connectorsDoc();
  const applicable = rules.connectorsForWebsite(doc, website);
  const counts = rules.connectionCounts(doc, website);
  return (
    '<section class="panel" aria-labelledby="site-connections-heading">' +
      '<h2 id="site-connections-heading">Connections</h2>' +
      '<p class="panel-note">The data sources that apply to this website\'s platform: ' + counts.total + ' ' +
        plural(counts.total, 'connector') + ', ' + counts.connected + ' connected, ' + counts.missingCredentials +
        ' missing credentials and ' + counts.notConfigured + ' not configured. No request has been made on this ' +
        'page; a state is what is recorded on the website.</p>' +
      (applicable.length
        ? '<ul class="source-list site-connections-list">' + applicable.map((connector) => connectionRowMarkup(website, connector)).join('') + '</ul>'
        : '<p class="muted">No connector contract is loaded, so no connection can be shown.</p>') +
    '</section>'
  );
}


// Audit readiness and history: a schedule of what is recorded, never a result the dashboard invents.
function readinessMarkup(website) {
  const readiness = rules.auditReadiness(modulesDoc(), connectorsDoc(), website);
  const history = Array.isArray(website.history) ? website.history : [];
  const experiments = experimentRefs(website);
  const historyItems = history.map((entry) => '<li class="site-history-item">' + chip(entry && entry.at ? entry.at : 'undated') +
    chip(entry && entry.kind ? entry.kind : 'record') +
    '<span>' + esc((entry && entry.note) || '') + '</span>' +
    (entry && entry.ref ? chip(entry.ref) : '') + '</li>').join('');
  return (
    '<section class="panel" aria-labelledby="site-readiness-heading">' +
      '<h2 id="site-readiness-heading">Audit readiness and history</h2>' +
      '<div class="record-meta">' +
        badge(readiness.label, readiness.badge) +
        chip(readiness.eligible + ' of ' + readiness.relevant + ' modules eligible') +
        chip(readiness.connections.connected + ' of ' + readiness.connections.total + ' sources connected') +
      '</div>' +
      '<ul class="site-rules site-reasons">' + readiness.reasons.map((reason) => '<li>' + esc(reason) + '</li>').join('') + '</ul>' +
      '<p class="field-label">Audit and change history</p>' +
      (historyItems
        ? '<ul class="site-history">' + historyItems + '</ul>'
        : '<p class="muted">No audit or change has been recorded for this website yet. An audit result would be recorded ' +
          'here with its date and what it read, never invented by this dashboard.</p>') +
      '<p class="field-label">Experiments on this site</p>' +
      (experiments.length
        ? '<div class="record-meta">' + experiments.map((record) =>
          '<a class="chip" href="#/seo-experiments">' + esc(record.name || record.id) + '</a>').join('') + '</div>'
        : '<p class="muted">No committed experiment names this domain as its test site.</p>') +
    '</section>'
  );
}

// The bridge, module by module, for this one website.
function siteEligibilityMarkup(website) {
  const result = rules.moduleEligibility(modulesDoc(), connectorsDoc(), website);
  const rows = result.entries.map((entry) => {
    const engineCount = (website.engines || []).length;
    const meta = [
      chip('Priority ' + entry.priority),
      chip(MODULE_MATURITY_LABELS[entry.maturity] || entry.maturity),
      chip(entry.relevant ? 'In scope for ' + engineCount + ' ' + plural(engineCount, 'engine') : 'Not in scope'),
      chip(entry.eligible ? 'Eligible for a future audit' : 'Not eligible yet')
    ];
    const covered = entry.available.map((item) => chip('Covered: ' + item.name + ' · ' +
      (item.via === 'registry' ? 'in place in the module registry' : 'via ' + item.via))).join('');
    const missing = entry.missing.map((item) => {
      const via = (item.connectors || []).map((connector) => connector.name + ' · ' + connector.label).join(' / ');
      return '<span class="chip">Missing: ' + esc(item.name) + (via ? ' — ' + esc(via) : ' — no connector') + '</span>';
    }).join('');
    const blocked = entry.blockedBy.map((item) => '<span class="chip">Waits for ' + esc(item.name) + '</span>').join('');
    return (
      '<li class="source-row site-module" data-module="' + esc(entry.moduleId) + '" data-eligible="' + (entry.eligible ? 'true' : 'false') + '">' +
        '<div class="source-head">' +
          '<span class="source-name">' + esc(entry.name) + '</span>' +
          badge(entry.eligible ? 'Eligible for a future audit' : 'Not eligible yet', entry.eligible ? 'badge-evidence' : 'badge-suspected') +
        '</div>' +
        '<div class="source-meta">' + meta.join('') + '</div>' +
        (covered || missing || blocked
          ? '<div class="source-meta site-module-needs">' + covered + missing + blocked + '</div>'
          : '') +
        (entry.broken ? '<p class="site-failure">The module definition is broken in the module registry, so nothing about its data can make it eligible.</p>' : '') +
      '</li>'
    );
  }).join('');
  return (
    '<section class="panel" aria-labelledby="site-modules-heading">' +
      '<h2 id="site-modules-heading">Module eligibility</h2>' +
      '<p class="panel-note">Every optimisation module, in plan order, for this website: which interfaces it needs are covered, ' +
        'which connectors would cover the rest, and which dependency blocks it. ' + result.counts.eligible + ' of ' +
        result.counts.relevant + ' relevant ' + plural(result.counts.relevant, 'module') + ' ' +
        (result.counts.eligible === 1 ? 'is' : 'are') + ' eligible for a future audit. A module that is eligible is still a ' +
        'planned definition: nothing here makes it executable.</p>' +
      (rows ? '<ul class="source-list site-modules">' + rows + '</ul>'
        : '<p class="muted">The module registry is not loaded, so eligibility cannot be read.</p>') +
    '</section>'
  );
}


// ---- views -------------------------------------------------------------------------------------

// ---- audits recorded for this website (M10) -----------------------------------------------------

// The committed demonstration record is the only audit this page can read; the owner's own audits
// live in the private local store and are shown on `#/website-audits` through the loopback bridge.
function auditSnapshotFor(websiteId) {
  const doc = state.auditDemo;
  const snapshots = doc && doc.websites ? doc.websites : null;
  return snapshots ? snapshots[websiteId] || null : null;
}

function auditMarkup(website) {
  const snapshot = auditSnapshotFor(website.id);
  if (!snapshot) {
    return (
      '<section class="panel"><h2>Audits</h2>' +
        '<p class="panel-note">No audit is recorded for this website. The audit engine runs on your machine: ' +
          '<code>npm run audit -- run --website ' + esc(website.id) + '</code> crawls it, runs the checks and writes the ' +
          'findings and tasks to the private local store (<code>audit/smc-audit.sqlite</code>), which this page reads ' +
          'only through the local bridge. <a class="site-back" href="#/website-audits">Website Audits</a> shows the ' +
          'committed synthetic demonstration record.</p>' +
      '</section>'
    );
  }
  const summary = findingSummary(snapshot.findings || []);
  const tasks = taskSummary(snapshot.tasks || []);
  const crawl = snapshot.crawl || {};
  const run = snapshot.run || {};
  return (
    '<section class="panel" data-site-audit="' + esc(website.id) + '">' +
      '<h2>Audits</h2>' +
      '<p class="panel-note">The synthetic demonstration audit recorded in <code>data/website-audit-demo.json</code>: the ' +
        'output of the real crawl, checks and task engine run against the bundled fixture site. It is not an audit of a ' +
        'real website.</p>' +
      '<div class="record-meta">' +
        chip('run ' + (run.id || 'none')) +
        chip(summary.total + ' ' + plural(summary.total, 'check') + ' · ' + summary.failed + ' failed') +
        chip(summary.blocked + ' blocked') +
        chip(tasks.open + ' open ' + plural(tasks.open, 'task')) +
        chip(crawl.crawlId ? 'crawl ' + crawl.crawlId : 'no crawl') +
      '</div>' +
      '<p class="site-caveat"><a class="site-back" href="#/website-audits/' + esc(website.id) + '">Open the audit: ' +
        'findings, blocked checks and the task queue</a></p>' +
    '</section>'
  );
}


function websiteDetailMarkup(website, doc) {
  return (
    '<div class="site-view site-detail">' +
      detailHeadMarkup(website, doc) +
      readinessMarkup(website) +
      outstandingMarkup(website) +
      connectionsMarkup(website) +
      siteEligibilityMarkup(website) +
      auditMarkup(website) +
    '</div>'
  );
}

function overviewMarkup(doc, list) {
  return (
    '<div class="site-view">' +
      headerMarkup(doc, list) +
      persistenceMarkup(doc) +
      portfolioMarkup(doc, list) +
      registryMarkup(doc, list) +
      addFormMarkup(doc) +
      availabilityMarkup(list) +
      eligibilityMarkup(list) +
      connectorsMarkup() +
    '</div>'
  );
}

function showFormErrors(container, errors) {
  const list = container.querySelector('[data-site-error]');
  if (!list) return;
  if (!errors || !errors.length) {
    list.hidden = true;
    list.innerHTML = '';
    return;
  }
  list.hidden = false;
  list.innerHTML = errors.map((error) => '<li>' + esc(error) + '</li>').join('');
}

function readForm(form) {
  const data = new FormData(form);
  return {
    name: data.get('name') || '',
    domain: data.get('domain') || '',
    portfolioId: data.get('portfolioId') || '',
    stack: { cms: data.get('cms') || '', commerce: data.get('commerce') || '' },
    type: data.get('type') || '',
    objectives: data.getAll('objectives'),
    markets: data.get('markets') || '',
    languages: data.get('languages') || '',
    engines: data.getAll('engines'),
    notes: data.get('notes') || ''
  };
}

// The owner's copy of the browser records: a local download, never an upload and never a commit.
function downloadExport() {
  const blob = new Blob([store.exportLocal()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'smc-websites-local.json';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return blob.size;
}

export function destroyWebsitesView() {
  if (controller) {
    controller.abort();
    controller = null;
  }
}


export function renderWebsitesView(container, options) {
  if (!container) return null;
  destroyWebsitesView();
  const opts = options || {};
  const toast = typeof opts.onToast === 'function' ? opts.onToast : () => {};
  const changed = typeof opts.onChange === 'function' ? opts.onChange : () => {};
  const doc = registry();

  if (!doc) {
    container.innerHTML =
      '<div class="site-view">' +
        '<section class="panel site-intro">' +
          '<p class="site-eyebrow">Websites</p>' +
          '<h2 class="site-title">Website registry</h2>' +
          '<p class="site-lede">The website registry (<code>data/website-registry.json</code>) could not be loaded, so there ' +
            'is no portfolio to show. Nothing is invented in its place.</p>' +
        '</section>' +
      '</div>';
    return container.firstElementChild;
  }

  const list = websites();
  const websiteId = opts.websiteId || null;
  let website = null;
  if (websiteId) {
    website = list.find((entry) => entry.id === websiteId) || null;
    if (!website) {
      container.innerHTML =
        '<div class="site-view">' +
          '<section class="panel site-intro">' +
            '<p class="site-eyebrow"><a class="site-back" href="#/websites">← All websites</a></p>' +
            '<h2 class="site-title">Website not found</h2>' +
            '<p class="site-lede">No registered website has the id <code>' + esc(websiteId) + '</code>. It may have been ' +
              'removed from this browser.</p>' +
          '</section>' +
        '</div>';
      return container.firstElementChild;
    }
    container.innerHTML = websiteDetailMarkup(website, doc);
  } else {
    container.innerHTML = overviewMarkup(doc, list);
  }
  const root = container.querySelector('.site-view');
  const rerender = () => renderWebsitesView(container, opts);

  controller = new AbortController();
  const signal = controller.signal;

  container.addEventListener('click', (event) => {
    const filter = event.target.closest('[data-site-filter]');
    if (filter) {
      portalFilter = filter.getAttribute('data-site-filter') || 'all';
      rerender();
      return;
    }
    const toggle = event.target.closest('[data-conn-toggle]');
    if (toggle) {
      const id = toggle.getAttribute('data-conn-toggle');
      const body = document.getElementById('site-connector-' + id);
      const next = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', next ? 'true' : 'false');
      toggle.textContent = next ? 'Hide the contract' : 'Show the contract';
      if (body) body.hidden = !next;
      if (next) openConnectors.add(id);
      else openConnectors.delete(id);
      return;
    }
    const remove = event.target.closest('[data-site-remove]');
    if (remove) {
      const id = remove.getAttribute('data-site-remove') || '';
      const result = store.removeWebsite(id);
      if (!result.ok) return;
      toast('Removed ' + id + ' from this browser.', false);
      changed();
      if (opts.websiteId === id) window.location.hash = '#/websites';
      else rerender();
      return;
    }
    const save = event.target.closest('[data-conn-save]');
    if (save && website) {
      const connectorId = save.getAttribute('data-conn-save') || '';
      const row = save.closest('.site-connection');
      const select = row ? row.querySelector('[data-conn-status]') : null;
      const note = row ? row.querySelector('[data-conn-note]') : null;
      const result = store.updateConnection(website.id, connectorId, {
        status: select ? select.value : '',
        note: note ? note.value : ''
      }, { committedDoc: doc });
      if (!result.ok) {
        toast('The connection was not saved: ' + (result.errors[0] || 'unknown reason'), true);
        return;
      }
      toast('Recorded ' + connectorId + ' on ' + website.name + ' in this browser.', false);
      changed();
      rerender();
      return;
    }
    const exportButton = event.target.closest('[data-site-export]');
    if (exportButton) {
      const bytes = downloadExport();
      toast('Exported this browser\'s website records (' + bytes + ' bytes). Keep the file private.', false);
    }
  }, { signal });

  container.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-site-form]');
    if (!form) return;
    event.preventDefault();
    const result = store.addWebsite(readForm(form), { committedDoc: doc });
    if (!result.ok) {
      showFormErrors(container, result.errors);
      toast('The website was not added: ' + (result.errors[0] || 'unknown reason'), true);
      return;
    }
    showFormErrors(container, []);
    toast('Added ' + result.website.name + ' to this browser only.', false);
    changed();
    rerender();
  }, { signal });

  container.addEventListener('change', (event) => {
    const input = event.target.closest('[data-site-import]');
    if (!input || !input.files || !input.files[0]) return;
    input.files[0].text().then((text) => {
      const result = store.importLocal(text, { committedDoc: doc });
      if (!result.ok) {
        toast(result.error || 'The file could not be imported.', true);
        return;
      }
      const refused = result.refused.length ? ' · ' + result.refused.length + ' refused' : '';
      toast('Imported ' + result.added.length + ' ' + plural(result.added.length, 'website') + refused + ' into this browser.', false);
      changed();
      rerender();
    }).catch(() => toast('The file could not be read.', true));
  }, { signal });

  return root;
}
