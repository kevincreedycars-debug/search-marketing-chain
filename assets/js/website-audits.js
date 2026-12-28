// website-audits.js — M10: the Website Audits dashboard.
//
// `#/website-audits` is the read-only home of the audit engine's output: the audit overview, the
// crawl history, what data the crawl collected, how far each optimisation module is covered by an
// implemented check, the findings by module, the checks that are blocked and why, and the
// prioritised optimisation task queue. `#/website-audits/<website-id>` shows one website.
//
// Two sources feed it and the page always says which one is on screen:
//   - the committed synthetic demonstration record (data/website-audit-demo.json): the output of
//     the real crawl, checks and task engine run against the bundled fixture site on loopback;
//   - the owner's private local audit store, read only through the loopback bridge
//     (scripts/audit-server.mjs on 127.0.0.1:8789) when it is running on this machine.
//
// Nothing here crawls, audits, changes a task, a website, a chain, a node status, an evidence
// record or the register, and no number is hardcoded: every count is derived from the record.

import { state } from './data.js';
import { esc } from './chain-view.js';
import * as rules from './audit-rules.js';
import * as changes from './change-rules.js';
import { planModules, MODULE_MATURITY_LABELS, MODULE_MATURITY_BADGES, PLAN_STATE_LABELS, PLAN_STATE_BADGES } from './module-rules.js';

export const BRIDGE_DEFAULT = 'http://127.0.0.1:8789';
const BRIDGE_TIMEOUT_MS = 3000;
// M11: the change workflow has its own loopback control bridge, because it can approve and execute a
// change (a write) while the audit bridge is read-only. It answers a page served from this machine
// only; the public Pages dashboard never probes it and shows no control.
export const CHANGE_BRIDGE_DEFAULT = 'http://127.0.0.1:8790';
const CHANGE_BRIDGE_TIMEOUT_MS = 3000;

let bridgeDoc = null;
let bridgeState = 'unknown';
let bridgeError = '';
let changeBridgeState = 'unknown';
let changeBridgeError = '';
let changeBusy = '';

function plural(count, singular, pluralWord) {
  return count === 1 ? singular : (pluralWord || singular + 's');
}

function badge(label, badgeClass) {
  return '<span class="badge ' + badgeClass + '">' + esc(label) + '</span>';
}

function chip(text) {
  return '<span class="chip">' + esc(String(text)) + '</span>';
}

function modulesDoc() {
  const doc = state.modules;
  return doc && Array.isArray(doc.modules) ? doc : null;
}

function sourceDoc() {
  if (bridgeDoc && bridgeDoc.websites && Object.keys(bridgeDoc.websites).length) return bridgeDoc;
  return state.auditDemo && state.auditDemo.websites ? state.auditDemo : null;
}

function snapshotsOf(doc) {
  if (!doc || !doc.websites) return [];
  return Object.keys(doc.websites).map((id) => doc.websites[id]).filter(Boolean);
}

function moduleName(moduleId) {
  const doc = modulesDoc();
  const found = doc ? doc.modules.find((module) => module.id === moduleId) : null;
  return found ? found.name : moduleId;
}

function moduleOrder(modules) {
  const doc = modules || modulesDoc();
  const plan = doc ? planModules(doc) : { order: [], entries: [] };
  const byId = new Map((doc ? doc.modules : []).map((module) => [module.id, module]));
  return { order: plan.order, entries: plan.entries, byId };
}

function nodeLinks(nodeIds) {
  const list = Array.isArray(nodeIds) ? nodeIds : [];
  if (!list.length) return '';
  return '<div class="audit-nodes">' + list.map((id) => {
    // The chain a node belongs to is derived from the loaded chains, never from its id prefix.
    const dest = state.order.find((chainId) => {
      const chain = state.chains[chainId];
      return chain && chain.nodesById.has(id);
    });
    return dest
      ? '<a class="chip audit-node" href="#/' + esc(dest) + '/' + esc(id) + '">' + esc(id) + '</a>'
      : '<span class="chip audit-node" title="Node not loaded">' + esc(id) + '</span>';
  }).join('') + '</div>';
}

function observedList(observed) {
  if (!observed || typeof observed !== 'object') return '';
  const entries = Object.keys(observed).filter((key) => {
    const value = observed[key];
    return value !== null && value !== undefined && value !== '' &&
      !(Array.isArray(value) && value.length === 0);
  });
  if (!entries.length) return '';
  return '<dl class="audit-observed">' + entries.map((key) => {
    const value = observed[key];
    const printed = typeof value === 'object' ? JSON.stringify(value) : String(value);
    return '<dt>' + esc(key) + '</dt><dd>' + esc(printed.length > 220 ? printed.slice(0, 220) + '…' : printed) + '</dd>';
  }).join('') + '</dl>';
}

// ---- the header and where the data lives -----------------------------------------------------------

function headerMarkup(doc, snapshots, demo) {
  const source = doc.source || 'synthetic-demo';
  const coverage = rules.checkCoverage(modulesDoc());
  const findings = snapshots.flatMap((snapshot) => snapshot.findings || []);
  const tasks = snapshots.flatMap((snapshot) => snapshot.tasks || []);
  const summary = rules.findingSummary(findings);
  const taskCounts = rules.taskSummary(tasks);
  // The note describes the record on screen, never the one that is not: a private local audit is
  // not described as the synthetic demonstration, and the demonstration is never presented as real.
  const note = source === 'local-audit-store'
    ? 'These are the audits stored on this machine in the private local store (audit/smc-audit.sqlite): nothing here ' +
      'is committed to the repository or served by GitHub Pages. The page read them through the loopback bridge on ' +
      '127.0.0.1.'
    : (demo && demo.note ? demo.note : '');
  const chips = [
    chip(snapshots.length + ' ' + plural(snapshots.length, 'website') + ' with an audit'),
    chip(summary.total + ' ' + plural(summary.total, 'finding') + ' · ' + summary.failed + ' failed'),
    chip(taskCounts.open + ' open ' + plural(taskCounts.open, 'task')),
    chip(coverage.counts.implemented + ' of ' + coverage.counts.checks + ' checks implemented'),
    chip(coverage.counts.modulesWithChecks + ' of ' + coverage.counts.modules + ' modules covered')
  ];
  return (
    '<section class="panel site-intro audit-intro">' +
      '<p class="site-eyebrow">Website audits</p>' +
      '<h2 class="site-title">Operational audit engine</h2>' +
      '<p class="site-lede">The local crawler reads a website\'s own pages, the audit checks turn what it found into ' +
        'findings, and the task engine turns each failed finding into one persistent optimisation task with a ' +
        'documented priority. A check that cannot run in this build is declared and blocked, never faked.</p>' +
      '<p class="site-lede site-lede-quiet">' + esc(note) + '</p>' +
      '<div class="site-digest">' +
        badge(rules.SOURCE_LABELS[source] || source, rules.SOURCE_BADGES[source] || 'badge-evidence') +
        chips.join('') +
      '</div>' +
    '</section>'
  );
}

function sourceMarkup(doc) {
  const isLocal = doc && doc.source === 'local-audit-store';
  const bridgeLine = isLocal
    ? 'Local audit store connected — this page is showing the audits stored on this machine.'
    : bridgeState === 'on'
      ? 'The local audit bridge answered but holds no audit yet.'
      : bridgeState === 'off'
        ? 'Local audit bridge not running — showing the committed synthetic demonstration record.'
        : 'Checking the local audit bridge…';
  return (
    '<section class="panel audit-source">' +
      '<h3 class="panel-title">Where the audit data lives</h3>' +
      '<p class="panel-note">Public GitHub Pages can only show synthetic records. The committed demonstration ' +
        '(<code>data/website-audit-demo.json</code>) is the output of the real engine run against the bundled fixture ' +
        'site on loopback. A real audit of a real website stays in the private local store ' +
        '(<code>audit/smc-audit.sqlite</code>, gitignored) and reaches this page only through the bridge ' +
        '(<code>' + esc(BRIDGE_DEFAULT) + '</code>).</p>' +
      '<p class="audit-bridge' + (isLocal ? ' is-on' : '') + '" data-audit-bridge>' + esc(bridgeLine) + '</p>' +
      (bridgeError ? '<p class="site-caveat">' + esc(bridgeError) + '</p>' : '') +
      '<ul class="site-rules audit-commands">' +
        '<li><code>npm run audit -- add --id web-name --name "Name" --domain example.co.uk --base https://example.co.uk/</code> — register a website privately.</li>' +
        '<li><code>npm run audit -- run --website web-name</code> — crawl it, run the checks and generate the tasks.</li>' +
        '<li><code>npm run audit -- report --website web-name</code> — the same findings and tasks on the command line.</li>' +
        '<li><code>npm run audit:serve</code>, then open the dashboard on <code>http://localhost:4173</code> — read the private store here.</li>' +
        '<li><code>npm run audit:demo -- --write-demo</code> — regenerate the committed demonstration record.</li>' +
        '<li><code>npm run audit -- import-sf --website web-name --internal internal-all.csv</code> — audit a Screaming Frog export.</li>' +
      '</ul>' +
    '</section>'
  );
}

// ---- one website's audit: overview, history, data coverage ------------------------------------------

function crawlChips(snapshot) {
  const crawl = snapshot.crawl || {};
  const config = crawl.config || {};
  const summary = crawl.summary || {};
  return [
    chip('crawl ' + (crawl.crawlId || 'none')),
    chip(summary.pages + ' ' + plural(summary.pages, 'page') + ' · ' + summary.fetched + ' fetched'),
    chip(summary.links + ' ' + plural(summary.links, 'link') + ' · ' + summary.errors + ' errors'),
    chip('max ' + config.maxPages + ' pages · depth ' + config.maxDepth),
    chip('robots.txt ' + (config.respectRobots ? 'obeyed' : 'ignored') + ' · delay ' + config.delayMs + ' ms'),
    chip('server HTML only (not rendered)'),
    chip('run ' + ((snapshot.run && snapshot.run.id) || 'none'))
  ];
}

function websiteHeadMarkup(snapshot) {
  const website = snapshot.website || {};
  const summary = rules.findingSummary(snapshot.findings || []);
  const tasks = rules.taskSummary(snapshot.tasks || []);
  return (
    '<section class="panel audit-website-head">' +
      '<p class="site-eyebrow"><a class="site-back" href="#/websites/' + esc(snapshot.websiteId) + '">← ' +
        esc(website.name || snapshot.websiteId) + ' in the registry</a></p>' +
      '<h3 class="panel-title">' + esc(website.name || snapshot.websiteId) + '</h3>' +
      '<p class="panel-note">' + esc(website.domain || '') +
        (snapshot.crawl && snapshot.crawl.startedAt
          ? ' · crawled ' + esc(String(snapshot.crawl.startedAt).replace('T', ' ').replace(/\.\d+Z$/, 'Z'))
          : '') + '</p>' +
      '<div class="site-digest">' +
        badge((snapshot.crawl && snapshot.crawl.summary && snapshot.crawl.summary.pages) + ' pages crawled',
          'badge-evidence') +
        badge(summary.failed + ' failed ' + plural(summary.failed, 'check'),
          summary.failed ? 'badge-suspected' : 'badge-confirmed') +
        badge(summary.blocked + ' blocked ' + plural(summary.blocked, 'check'), 'badge-suspected') +
        badge(tasks.open + ' open ' + plural(tasks.open, 'task'), tasks.open ? 'badge-suspected' : 'badge-confirmed') +
        crawlChips(snapshot).join('') +
      '</div>' +
    '</section>'
  );
}

function overviewMarkup(snapshot) {
  const run = snapshot.run || {};
  const summary = run.summary || {};
  const counts = summary.byStatus || {};
  const statusChips = rules.FINDING_STATUSES.map((status) =>
    chip((counts[status] || 0) + ' ' + (rules.FINDING_STATUS_LABELS[status] || status).toLowerCase())
  ).join('');
  const severityChips = rules.SEVERITIES.map((severity) =>
    chip((summary.bySeverity && summary.bySeverity[severity] ? summary.bySeverity[severity] : 0) + ' failed · ' +
      (rules.SEVERITY_LABELS[severity] || severity).toLowerCase())
  ).join('');
  return (
    '<section class="panel audit-overview">' +
      '<h3 class="panel-title">Audit overview</h3>' +
      '<p class="panel-note">Run <code>' + esc(run.id || 'none') + '</code> on crawl <code>' + esc(run.crawlId || '') +
        '</code> by <code>' + esc(run.engineVersion || '') + '</code>' +
        (run.finishedAt ? ' · finished ' + esc(String(run.finishedAt).replace('T', ' ').replace(/\.\d+Z$/, 'Z')) : '') + '.</p>' +
      '<p class="panel-note">Every declared check reports once: a check that passed on this data says so, a check whose ' +
        'capability does not exist in this build is blocked, and a check the crawl had no data for reports insufficient ' +
        'data. Nothing is inferred from a directive alone.</p>' +
      '<div class="site-digest">' + statusChips + '</div>' +
      '<div class="site-digest">' + severityChips + chip(summary.affectedUrls + ' affected ' +
        plural(summary.affectedUrls, 'URL')) + '</div>' +
    '</section>'
  );
}

function historyMarkup(snapshot) {
  const history = Array.isArray(snapshot.history) ? snapshot.history : [];
  const crawls = Array.isArray(snapshot.crawls) ? snapshot.crawls : [];
  if (!history.length && !crawls.length) {
    return '<section class="panel audit-history"><h3 class="panel-title">Crawl history</h3>' +
      '<p class="panel-note">No crawl is recorded for this website yet.</p></section>';
  }
  const rows = history.map((entry) => (
    '<tr><td><code>' + esc(entry.runId) + '</code></td><td><code>' + esc(entry.crawlId) + '</code></td>' +
    '<td>' + esc(String(entry.at || '').replace('T', ' ').replace(/\.\d+Z$/, 'Z')) + '</td>' +
    '<td>' + esc(entry.pages) + '</td><td>' + esc(entry.failed) + '</td><td>' + esc(entry.affectedUrls) + '</td></tr>'
  )).join('');
  return (
    '<section class="panel audit-history">' +
      '<h3 class="panel-title">Crawl history</h3>' +
      '<p class="panel-note">Every run recorded for this website, newest first: the crawl it read, how many pages it ' +
        'collected and how many checks failed. A recurring finding updates its task; it never creates a second one.</p>' +
      '<div class="site-matrix-wrap"><table class="site-matrix">' +
        '<thead><tr><th>Run</th><th>Crawl</th><th>Finished</th><th>Pages</th><th>Failed checks</th><th>Affected URLs</th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table></div>' +
      '<p class="site-caveat">' + crawls.length + ' crawl snapshot(s) stored: ' +
        crawls.map((entry) => entry.crawlId + ' (' + entry.pages + ' pages, ' + entry.errors + ' errors)').join(' · ') + '</p>' +
    '</section>'
  );
}

// ---- what the crawl collected, and how far the modules are covered -----------------------------------

function coverageMarkup(snapshot) {
  const crawl = snapshot.crawl || {};
  const summary = crawl.summary || {};
  const robots = crawl.robots || null;
  const sitemap = crawl.sitemap || null;
  const coverage = rules.checkCoverage(modulesDoc());
  const chips = [
    chip(robots
      ? 'robots.txt ' + (robots.status === 200 ? 'read' : 'answered ' + robots.status) +
        (robots.found ? ' · ' + robots.disallowCount + ' disallow ' + plural(robots.disallowCount, 'rule') : ' · none served')
      : 'robots.txt not collected'),
    chip(sitemap ? 'sitemap: ' + sitemap.entries + ' ' + plural(sitemap.entries, 'entry', 'entries') +
      ' from ' + (sitemap.files ? sitemap.files.length : 0) + ' ' + plural(sitemap.files ? sitemap.files.length : 0, 'file') : 'sitemap not collected'),
    chip(summary.pages + ' ' + plural(summary.pages, 'URL') + ' observed'),
    chip(summary.links + ' ' + plural(summary.links, 'link') + ' recorded'),
    chip(summary.truncated ? 'crawl truncated (' + (summary.stopReason || 'limit') + ')' : 'crawl complete'),
    chip(coverage.counts.checks + ' checks declared · ' + coverage.counts.implemented + ' run · ' + coverage.counts.blocked + ' blocked')
  ];
  return (
    '<section class="panel audit-coverage">' +
      '<h3 class="panel-title">Data coverage</h3>' +
      '<p class="panel-note">What this crawl actually collected, and what the audit engine can do with it. Response codes, ' +
        'redirect chains, robots.txt, sitemaps, canonicals, headings, metadata, JSON-LD and internal links are read from ' +
        'the server HTML. There is no JavaScript renderer, no Search Console or GA4 data and no field measurement: the ' +
        'checks that would need them are declared and blocked.</p>' +
      '<div class="site-digest">' + chips.join('') + '</div>' +
      '<p class="site-caveat">Response time is the wall time of one request: it is recorded as a page characteristic and ' +
        'is not a Core Web Vitals measurement. The rendered DOM is not recorded at all, because no renderer is ' +
        'implemented.</p>' +
    '</section>'
  );
}

function moduleStatusMarkup(snapshot) {
  const doc = modulesDoc();
  if (!doc) {
    return '<section class="panel audit-modules"><h3 class="panel-title">Module execution status</h3>' +
      '<p class="panel-note">The optimisation module registry could not be loaded, so no module can be named here.</p></section>';
  }
  const coverage = rules.checkCoverage(doc);
  const rowsById = new Map(coverage.rows.map((row) => [row.moduleId, row]));
  const plan = moduleOrder(doc);
  const findings = snapshot.findings || [];
  const findingsByModule = new Map();
  findings.forEach((finding) => {
    const list = findingsByModule.get(finding.moduleId) || [];
    list.push(finding);
    findingsByModule.set(finding.moduleId, list);
  });
  const rows = plan.order.map((moduleId) => {
    const module = plan.byId.get(moduleId) || { id: moduleId, name: moduleId, maturity: 'planned' };
    const entry = plan.entries.find((candidate) => candidate.id === moduleId) || { state: 'broken' };
    const row = rowsById.get(moduleId) || { checks: 0, implemented: 0, blocked: 0, state: 'no-checks' };
    const own = findingsByModule.get(moduleId) || [];
    const ownSummary = rules.findingSummary(own);
    return (
      '<tr data-module="' + esc(moduleId) + '">' +
        '<td>' + esc(module.name) + '</td>' +
        '<td>' + badge(MODULE_MATURITY_LABELS[row.maturity] || row.maturity, MODULE_MATURITY_BADGES[row.maturity] || 'badge-evidence') + '</td>' +
        '<td>' + badge(PLAN_STATE_LABELS[entry.state] || entry.state, PLAN_STATE_BADGES[entry.state] || 'badge-evidence') + '</td>' +
        '<td>' + esc(row.implemented) + ' of ' + esc(row.checks) + ' checks run</td>' +
        '<td>' + esc(ownSummary.failed) + ' failed · ' + esc(ownSummary.passed) + ' passed · ' + esc(ownSummary.blocked) + ' blocked</td>' +
        '<td>' + badge(rules.COVERAGE_STATE_LABELS[row.state] || row.state, rules.COVERAGE_STATE_BADGES[row.state] || 'badge-evidence') + '</td>' +
      '</tr>'
    );
  }).join('');
  return (
    '<section class="panel audit-modules">' +
      '<h3 class="panel-title">Module execution status</h3>' +
      '<p class="panel-note">The checks run in the orchestration plan\'s order: a dependency first, then the module\'s ' +
        'declared priority. A module that only partly has a check behind it is reported as partial — a running check ' +
        'never makes a whole module operational, and no module here is executable while the interfaces it needs are ' +
        'placeholders.</p>' +
      '<div class="site-matrix-wrap"><table class="site-matrix">' +
        '<thead><tr><th>Module</th><th>Maturity</th><th>Plan state</th><th>Check coverage</th><th>This run</th><th>State</th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table></div>' +
    '</section>'
  );
}

// ---- findings, by module ------------------------------------------------------------------------------

function findingMarkup(finding) {
  const status = finding.status;
  const urls = Array.isArray(finding.affectedUrls) ? finding.affectedUrls : [];
  return (
    '<details class="audit-finding" data-finding="' + esc(finding.checkId) + '" data-status="' + esc(status) + '">' +
      '<summary>' +
        badge(rules.FINDING_STATUS_LABELS[status] || status, rules.FINDING_STATUS_BADGES[status] || 'badge-evidence') +
        badge(rules.JUDGEMENT_LABELS[finding.judgement] || finding.judgement || 'observation', rules.JUDGEMENT_BADGES[finding.judgement] || 'badge-evidence') +
        badge(rules.SEVERITY_LABELS[finding.severity] || finding.severity, rules.SEVERITY_BADGES[finding.severity] || 'badge-evidence') +
        '<span class="audit-finding-title">' + esc(finding.title || finding.checkId) + '</span>' +
        '<span class="audit-finding-id">' + esc(finding.checkId) + ' v' + esc(finding.checkVersion || 1) +
          (urls.length ? ' · ' + urls.length + ' ' + plural(urls.length, 'URL') : '') + '</span>' +
      '</summary>' +
      '<div class="audit-finding-body">' +
        '<p class="audit-claim">' + esc(finding.explanation || '') + '</p>' +
        '<p class="audit-limitation"><strong>Footing.</strong> ' + esc((rules.JUDGEMENT_LABELS[finding.judgement] || 'Observed condition') +
          (finding.judgement === 'defect'
            ? ' — the site contradicts itself or breaks access; this is a confirmed issue.'
            : ' — a condition to weigh before any change; the wording is the owner\'s to decide and the audit generates none.')) + '</p>' +
        (urls.length
          ? '<ul class="audit-urls">' + urls.slice(0, 25).map((url) => '<li><code>' + esc(url) + '</code></li>').join('') +
            (urls.length > 25 ? '<li class="muted">… and ' + (urls.length - 25) + ' more</li>' : '') + '</ul>'
          : '') +
        observedList(finding.observed) +
        '<p class="audit-action"><strong>Proposed corrective action.</strong> ' + esc(finding.action || '') + '</p>' +
        '<p class="audit-limitation"><strong>What this observation cannot tell you.</strong> ' + esc(finding.limitation || '') + '</p>' +
        (finding.evidenceNote ? '<p class="audit-evidence-note"><strong>Footing.</strong> ' + esc(finding.evidenceNote) + '</p>' : '') +
        nodeLinks(finding.nodeIds) +
      '</div>' +
    '</details>'
  );
}

function findingsMarkup(snapshot) {
  const doc = modulesDoc();
  const findings = Array.isArray(snapshot.findings) ? snapshot.findings : [];
  if (!findings.length) {
    return '<section class="panel audit-findings"><h3 class="panel-title">Findings by module</h3>' +
      '<p class="panel-note">This run produced no findings.</p></section>';
  }
  const plan = moduleOrder(doc);
  const byModule = new Map();
  findings.forEach((finding) => {
    const list = byModule.get(finding.moduleId) || [];
    list.push(finding);
    byModule.set(finding.moduleId, list);
  });
  const order = [...plan.order, ...[...byModule.keys()].filter((id) => !plan.order.includes(id))];
  const blocks = order.filter((moduleId) => byModule.has(moduleId)).map((moduleId) => {
    const own = byModule.get(moduleId);
    const sorted = [...own].sort((a, b) => {
      const rank = (finding) => (finding.status === 'failed' ? 0 : finding.status === 'passed' ? 1 : 2);
      const byRank = rank(a) - rank(b);
      if (byRank !== 0) return byRank;
      const bySeverity = rules.SEVERITIES.indexOf(a.severity) - rules.SEVERITIES.indexOf(b.severity);
      return bySeverity !== 0 ? bySeverity : String(a.checkId).localeCompare(String(b.checkId));
    });
    const summary = rules.findingSummary(own);
    return (
      '<div class="audit-module-block" data-module="' + esc(moduleId) + '">' +
        '<h4 class="audit-module-name">' + esc(moduleName(moduleId)) + '</h4>' +
        '<div class="site-digest">' +
          chip(summary.total + ' ' + plural(summary.total, 'check')) +
          chip(summary.failed + ' failed') +
          chip(summary.passed + ' passed') +
          chip(summary.blocked + ' blocked') +
          chip(summary.affectedUrls + ' affected ' + plural(summary.affectedUrls, 'URL')) +
        '</div>' +
        sorted.map(findingMarkup).join('') +
      '</div>'
    );
  }).join('');
  return (
    '<section class="panel audit-findings">' +
      '<h3 class="panel-title">Findings by module</h3>' +
      '<p class="panel-note">One finding per declared check, in the orchestration plan\'s module order: failed first, then ' +
        'passed, then the checks with nothing to observe. Open a finding for what it observed, the URLs it affects, what ' +
        'it proposes and what it cannot tell you.</p>' +
      blocks +
    '</section>'
  );
}

function blockedMarkup(snapshot) {
  const findings = Array.isArray(snapshot.findings) ? snapshot.findings : [];
  const blocked = findings.filter((finding) => ['blocked', 'insufficient-data', 'not-applicable'].includes(finding.status));
  if (!blocked.length) return '';
  const rows = blocked.map((finding) => (
    '<tr>' +
      '<td><code>' + esc(finding.checkId) + '</code><span class="site-matrix-id">' + esc(moduleName(finding.moduleId)) + '</span></td>' +
      '<td>' + badge(rules.FINDING_STATUS_LABELS[finding.status] || finding.status,
        rules.FINDING_STATUS_BADGES[finding.status] || 'badge-evidence') + '</td>' +
      '<td>' + esc(finding.title || '') + '</td>' +
      '<td>' + esc(finding.explanation || '') + '</td>' +
    '</tr>'
  )).join('');
  return (
    '<section class="panel audit-blocked">' +
      '<h3 class="panel-title">Blocked checks and missing data</h3>' +
      '<p class="panel-note">What this audit could not do, and why. A blocked check names the capability that does not exist ' +
        'in this build; insufficient data names something the crawl did not collect. Neither is reported as a pass.</p>' +
      '<div class="site-matrix-wrap"><table class="site-matrix">' +
        '<thead><tr><th>Check</th><th>Status</th><th>What it would observe</th><th>Why it did not run</th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table></div>' +
    '</section>'
  );
}

// ---- the optimisation task queue --------------------------------------------------------------------

function taskMarkup(task) {
  const priority = task.priority || {};
  const urls = Array.isArray(task.affectedUrls) ? task.affectedUrls : [];
  const dependencies = Array.isArray(task.dependencies) ? task.dependencies : [];
  const history = Array.isArray(task.history) ? task.history : [];
  const verification = task.verification || {};
  return (
    '<details class="audit-task" data-task="' + esc(task.id) + '" data-band="' + esc(priority.band || '') + '">' +
      '<summary>' +
        badge(rules.PRIORITY_BAND_LABELS[priority.band] || priority.band || 'P4',
          priority.band === 'P1' || priority.band === 'P2' ? 'badge-suspected' : 'badge-evidence') +
        badge(rules.TASK_STATUS_LABELS[task.status] || task.status, rules.TASK_STATUS_BADGES[task.status] || 'badge-evidence') +
        (task.judgementRequired ? badge('Needs judgement', 'badge-evidence') : '') +
        '<span class="audit-finding-title">' + esc(task.title || task.id) + '</span>' +
        '<span class="audit-finding-id">' + esc(task.id) + ' · score ' + esc(priority.score) +
          (task.timesSeen > 1 ? ' · seen ' + esc(task.timesSeen) + ' times' : '') + '</span>' +
      '</summary>' +
      '<div class="audit-finding-body">' +
        '<p class="audit-claim">' + esc(task.issue || '') + '</p>' +
        '<p class="audit-action"><strong>Recommended action.</strong> ' + esc(task.action || '') + '</p>' +
        '<p class="audit-limitation"><strong>Why this priority.</strong> ' + esc(priority.rationale || '') + '</p>' +
        '<p class="audit-limitation"><strong>Verification.</strong> ' + esc(verification.how || '') + '</p>' +
        (urls.length
          ? '<ul class="audit-urls">' + urls.slice(0, 15).map((url) => '<li><code>' + esc(url) + '</code></li>').join('') +
            (urls.length > 15 ? '<li class="muted">… and ' + (urls.length - 15) + ' more</li>' : '') + '</ul>'
          : '') +
        (dependencies.length
          ? '<p class="audit-limitation"><strong>Depends on.</strong> ' + dependencies.map((dependency) =>
            esc(dependency.name) + ' (' + esc(MODULE_MATURITY_LABELS[dependency.maturity] || dependency.maturity) + ')').join('; ') + '.</p>'
          : '') +
        '<p class="audit-evidence-note"><strong>History.</strong> ' + history.map((entry) =>
          esc(String(entry.at || '').replace('T', ' ').replace(/\.\d+Z$/, 'Z') + ' ' + entry.event)).join(' · ') + '</p>' +
        '<p class="audit-evidence-note">Module: ' + esc(moduleName(task.moduleId)) + ' · check <code>' + esc(task.checkId) +
          '</code> · created ' + esc(String(task.createdAt || '').replace('T', ' ').replace(/\.\d+Z$/, 'Z')) + '</p>' +
        nodeLinks(task.nodeIds) +
      '</div>' +
    '</details>'
  );
}

function tasksMarkup(snapshot) {
  const tasks = rules.orderTasks(Array.isArray(snapshot.tasks) ? snapshot.tasks : []);
  const summary = rules.taskSummary(tasks);
  const open = tasks.filter((task) => task.status === 'open' || task.status === 'in-progress');
  const closed = tasks.filter((task) => task.status !== 'open' && task.status !== 'in-progress');
  if (!tasks.length) {
    return '<section class="panel audit-tasks"><h3 class="panel-title">Prioritised optimisation task queue</h3>' +
      '<p class="panel-note">No task has been generated for this website: no check failed on the newest run.</p></section>';
  }
  return (
    '<section class="panel audit-tasks">' +
      '<h3 class="panel-title">Prioritised optimisation task queue</h3>' +
      '<p class="panel-note">One persistent task per failed check, in priority order: severity first, then how many URLs ' +
        'the issue touches, then the module\'s declared execution priority. The priority is a formula, not an opinion, ' +
        'and the task spells the arithmetic out. Nothing here performs the work: the engine proposes, a person decides.</p>' +
      '<div class="site-digest">' +
        chip(summary.open + ' open ' + plural(summary.open, 'task')) +
        chip(summary.openUrls + ' affected ' + plural(summary.openUrls, 'URL')) +
        chip(summary.byBand.P1 + ' P1 · ' + summary.byBand.P2 + ' P2 · ' + summary.byBand.P3 + ' P3 · ' + summary.byBand.P4 + ' P4') +
        chip(summary.resolved + ' resolved') +
      '</div>' +
      open.map(taskMarkup).join('') +
      (closed.length
        ? '<details class="audit-closed"><summary>' + closed.length + ' closed ' + plural(closed.length, 'task') + '</summary>' +
          closed.map(taskMarkup).join('') + '</details>'
        : '') +
    '</section>'
  );
}

// ---- the pages the crawl collected ---------------------------------------------------------------------

function pagesMarkup(snapshot) {
  const pages = Array.isArray(snapshot.pages) ? snapshot.pages : [];
  if (!pages.length) return '';
  const rows = pages.slice(0, 30).map((page) => (
    '<tr>' +
      '<td><code>' + esc(page.url) + '</code>' +
        (page.redirects ? '<span class="site-matrix-id">→ ' + esc(page.finalUrl) + '</span>' : '') + '</td>' +
      '<td>' + esc(page.status) + '</td>' +
      '<td>' + esc(page.depth === null || page.depth === undefined ? '—' : page.depth) + '</td>' +
      '<td>' + esc(page.responseTimeMs === null || page.responseTimeMs === undefined ? '—' : page.responseTimeMs + ' ms') + '</td>' +
      '<td>' + esc(page.discoveredFrom || '') + '</td>' +
      '<td>' + esc(page.title || '') + '</td>' +
      '<td>' + badge(page.indexable ? 'Indexable as served' : page.robotsDisallowed ? 'Blocked by robots.txt' : 'Not indexable',
        page.indexable ? 'badge-confirmed' : 'badge-evidence') + '</td>' +
    '</tr>'
  )).join('');
  return (
    '<section class="panel audit-pages">' +
      '<h3 class="panel-title">Pages the crawl collected</h3>' +
      '<p class="panel-note">One row per URL the crawl requested or was refused: the HTTP status, how many clicks from the ' +
        'entry URL it was first reached at, how long the response took and the title. "Indexable as served" is an ' +
        'observation about the response and its noindex directive — never a claim that an engine has indexed the URL.</p>' +
      '<div class="site-matrix-wrap"><table class="site-matrix">' +
        '<thead><tr><th>URL</th><th>Status</th><th>Depth</th><th>Response</th><th>Discovered</th><th>Title</th><th>Served as</th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table></div>' +
      (pages.length > 30 ? '<p class="site-caveat">Showing 30 of ' + pages.length + ' URLs.</p>' : '') +
    '</section>'
  );
}

// ---- change proposals, approvals, execution and rollback (M11) ------------------------------------------

function adapterRecord(adapterId) {
  const doc = state.adapters;
  const list = doc && Array.isArray(doc.adapters) ? doc.adapters : [];
  return list.find((entry) => entry && entry.id === adapterId) || null;
}

function pageHashes(snapshot) {
  const map = {};
  (Array.isArray(snapshot.pages) ? snapshot.pages : []).forEach((page) => {
    if (page && page.url && page.bodyHash) map[page.url] = page.bodyHash;
  });
  return map;
}

function changeList(snapshot) {
  const doc = snapshot && snapshot.changes ? snapshot.changes : null;
  return {
    proposals: doc && Array.isArray(doc.proposals) ? doc.proposals : [],
    events: doc && Array.isArray(doc.events) ? doc.events : []
  };
}

function stateValue(value) {
  if (value === null || value === undefined || value === '') return '(none)';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function beforeAfterMarkup(proposal) {
  const current = proposal.currentState && typeof proposal.currentState === 'object' ? proposal.currentState : {};
  const proposed = proposal.proposedState && typeof proposal.proposedState === 'object' ? proposal.proposedState : {};
  const keys = [...new Set([...Object.keys(current), ...Object.keys(proposed)])];
  if (!keys.length) return '';
  const rows = keys.map((key) => (
    '<tr><td><code>' + esc(key) + '</code></td><td class="change-before">' + esc(stateValue(current[key])) + '</td>' +
    '<td class="change-after">' + esc(stateValue(proposed[key])) + '</td></tr>'
  )).join('');
  return (
    '<div class="site-matrix-wrap"><table class="site-matrix change-compare">' +
      '<thead><tr><th>Field</th><th>Before</th><th>Proposed</th></tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
    '</table></div>'
  );
}

function executionMarkup(proposal) {
  const executions = Array.isArray(proposal.executions) ? proposal.executions : [];
  if (!executions.length) return '<p class="audit-limitation"><strong>Execution.</strong> Not executed: no attempt is recorded.</p>';
  const rows = executions.map((execution) => {
    const blockers = Array.isArray(execution.blockers) ? execution.blockers : [];
    const files = Array.isArray(execution.files) ? execution.files : [];
    const statusBadge = execution.status === 'implemented' ? 'badge-confirmed'
      : (execution.status === 'refused' || execution.status === 'failed') ? 'badge-suspected' : 'badge-evidence';
    return (
      '<li><code>' + esc(execution.id) + '</code> · attempt ' + esc(execution.attempt) + ' · ' + badge(execution.status || 'unknown', statusBadge) +
        (execution.adapterId ? ' · adapter <code>' + esc(execution.adapterId) + '</code>' : '') +
        (execution.dryRun && execution.dryRun.summary ? '<br><span class="change-detail">dry run: ' + esc(execution.dryRun.summary) + '</span>' : '') +
        (files.length ? '<br><span class="change-detail">written: ' + files.map((file) => esc(file.file) + ' (' + esc(String(file.afterSha256 || '').slice(0, 12)) + ')').join(' ') + '</span>' : '') +
        (blockers.length ? '<br><span class="change-detail">refused: ' + blockers.map((blocker) => esc(blocker.code + ' — ' + blocker.message)).join('; ') + '</span>' : '') +
        (execution.error ? '<br><span class="change-detail">error: ' + esc(execution.error) + '</span>' : '') +
      '</li>'
    );
  }).join('');
  return '<p class="audit-limitation"><strong>Execution.</strong></p><ul class="change-list">' + rows + '</ul>';
}

function changesMarkup(snapshot, doc) {
  const list = changeList(snapshot);
  const proposals = list.proposals;
  const summary = changes.proposalSummary(proposals);
  const adapterId = snapshot.website && snapshot.website.execution ? snapshot.website.execution.adapterId : '';
  const adapter = adapterRecord(adapterId);
  const hashes = pageHashes(snapshot);
  const controls = changeBridgeState === 'on' && Boolean(doc) && doc.source === 'local-audit-store';
  const context = {
    controls,
    adapterId,
    gateFor: (proposal) => changes.approvalGate(proposal, {
      adapter,
      currentHashes: hashes,
      proposals,
      executions: Array.isArray(proposal.executions) ? proposal.executions : []
    })
  };
  const bridgeLine = controls
    ? 'Change control bridge connected (' + CHANGE_BRIDGE_DEFAULT + '): the buttons below approve, reject, execute and roll back on this machine.'
    : changeBridgeState === 'on'
      ? 'Change control bridge connected, but this record is the committed demonstration: the controls are shown on the local store only.'
      : changeBridgeState === 'off'
        ? 'Change control bridge not running: this page can read the change history but cannot approve or execute. On this machine: npm run change:serve, then open the dashboard on http://localhost:4173.'
        : 'Checking the change control bridge…';
  const chips = [
    chip(proposals.length + ' ' + plural(proposals.length, 'proposal')),
    chip(summary.awaitingReview + ' awaiting review'),
    chip(summary.approved + ' approved'),
    chip(summary.verified + ' verified'),
    chip(summary.verificationFailed + ' verification failed'),
    chip(summary.rolledBack + ' rolled back'),
    chip(summary.rejected + ' rejected'),
    chip(summary.rollbackAvailable + ' with a rollback available')
  ];
  const queue = proposals.filter((proposal) => proposal.status === 'awaiting-review' || proposal.status === 'draft');
  const outstanding = proposals
    .map((proposal) => ({ proposal, gate: context.gateFor(proposal) }))
    .filter((entry) => !entry.gate.ok && !['rejected', 'verified', 'rolled-back'].includes(entry.proposal.status));
  const events = list.events.slice(-20);
  return (
    '<section class="panel audit-changes">' +
      '<h3 class="panel-title">Proposed changes and implementation</h3>' +
      '<p class="panel-note">A proposal is written from an audit task and the intended state the owner declared; it is never ' +
        'executed automatically. Every write needs an explicit approval of the exact proposal version, the website state is ' +
        'checked again before the write, the pre-change state is captured, and the change is verified by a fresh crawl and a ' +
        'fresh audit. A change that does not resolve its issue is recorded as a failed verification, never as a success. ' +
        'Resolving the technical issue is not a claim about ranking, traffic or revenue.</p>' +
      '<p class="audit-bridge' + (controls ? ' is-on' : '') + '" data-change-bridge>' + esc(bridgeLine) + '</p>' +
      (changeBridgeError ? '<p class="site-caveat">' + esc(changeBridgeError) + '</p>' : '') +
      '<div class="site-digest">' + chips.join('') + '</div>' +
      '<p class="site-caveat">Execution adapter: ' + esc(adapter
        ? adapter.id + ' — ' + adapter.name + ' (' + adapter.state + (adapter.capabilities ? ', ' + adapter.capabilities.length + ' capabilities' : ', ' + (adapter.capabilityMissing || 'not implemented')) + ')'
        : 'none declared for this website') + '. A change the adapter cannot make, or a high-risk change, is a manual implementation task.</p>' +
      (queue.length
        ? '<h4 class="audit-module-name">Approval queue</h4><ul class="change-list">' + queue.map((proposal) =>
          '<li><code>' + esc(proposal.id) + '</code> v' + esc(proposal.version || 1) + ' — ' + esc(proposal.modification && proposal.modification.summary ? proposal.modification.summary : proposal.title) +
          ' ' + badge(changes.RISK_LABELS[proposal.risk] || proposal.risk, changes.RISK_BADGES[proposal.risk] || 'badge-evidence') + '</li>').join('') + '</ul>'
        : '<p class="site-caveat">Nothing is waiting for approval.</p>') +
      (outstanding.length
        ? '<h4 class="audit-module-name">Blocked changes and outstanding requirements</h4><ul class="change-list">' + outstanding.map((entry) =>
          '<li><code>' + esc(entry.proposal.id) + '</code> — ' + entry.gate.blockers.map((blocker) => esc(blocker.code + ': ' + blocker.message)).join(' | ') + '</li>').join('') + '</ul>'
        : '') +
      (proposals.length
        ? proposals.map((proposal) => proposalMarkup(proposal, context)).join('')
        : '<p class="panel-note">No change has been proposed for this website. Plan proposals from the open tasks: ' +
          '<code>npm run change -- propose --website ' + esc(snapshot.websiteId) + '</code>.</p>') +
      (events.length
        ? '<h4 class="audit-module-name">Implementation history</h4>' +
          '<div class="site-matrix-wrap"><table class="site-matrix change-history">' +
            '<thead><tr><th>When</th><th>Event</th><th>Proposal</th><th>Note</th></tr></thead><tbody>' +
            events.map((event) => '<tr><td>' + esc(String(event.at || '').replace('T', ' ').replace(/\.\d+Z$/, 'Z')) + '</td><td>' +
              badge(event.type || '', /verified|implemented|rolled-back/.test(event.type || '') ? 'badge-confirmed' : 'badge-evidence') + '</td><td><code>' +
              esc(event.proposalId || '—') + '</code></td><td>' + esc(event.note || '') + '</td></tr>').join('') +
          '</tbody></table></div>'
        : '') +
    '</section>'
  );
}

// ---- assembling the page, and the loopback bridge ------------------------------------------------------

function websiteAuditMarkup(snapshot, doc) {
  return (
    '<div class="audit-website" data-website="' + esc(snapshot.websiteId) + '">' +
      websiteHeadMarkup(snapshot) +
      overviewMarkup(snapshot) +
      historyMarkup(snapshot) +
      coverageMarkup(snapshot) +
      moduleStatusMarkup(snapshot) +
      tasksMarkup(snapshot) +
      changesMarkup(snapshot, doc) +
      findingsMarkup(snapshot) +
      blockedMarkup(snapshot) +
      pagesMarkup(snapshot) +
    '</div>'
  );
}

// The committed demonstration carries its own synthetic change lifecycle (state.auditDemo.changes);
// the private store carries the owner's. One renderer serves both.
function withChanges(snapshot, doc) {
  const demoChanges = state.auditDemo && state.auditDemo.changes ? state.auditDemo.changes : null;
  if (doc && doc.source === 'synthetic-demo' && demoChanges && demoChanges.websiteId === snapshot.websiteId) {
    return { ...snapshot, changes: { proposals: demoChanges.proposals || [], events: demoChanges.events || [] } };
  }
  return snapshot;
}

function emptyMarkup() {
  return (
    '<section class="panel site-intro audit-intro">' +
      '<p class="site-eyebrow">Website audits</p>' +
      '<h2 class="site-title">No audit record yet</h2>' +
      '<p class="site-lede">The demonstration record (<code>data/website-audit-demo.json</code>) could not be loaded, and ' +
        'the local audit store is not reachable from this page. Nothing is invented in their place.</p>' +
    '</section>'
  );
}

let renderToken = 0;

async function probeBridge(container, opts) {
  const token = renderToken;
  const host = window.location.hostname;
  const onLocalhost = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  if (window.location.protocol !== 'http:' || !onLocalhost) {
    // An https page (or any page not served from this machine) cannot or should not call a
    // loopback server: the page shows the committed demonstration record and says why.
    bridgeState = 'off';
    bridgeError = 'The local audit bridge is reachable only from a dashboard served on this machine ' +
      '(npm run serve, then http://localhost:4173). This page is showing the committed demonstration record.';
  } else {
    try {
      const abort = new AbortController();
      const timer = window.setTimeout(() => abort.abort(), BRIDGE_TIMEOUT_MS);
      const response = await fetch(BRIDGE_DEFAULT + '/audits', { signal: abort.signal, cache: 'no-store' });
      window.clearTimeout(timer);
      if (!response.ok) throw new Error('the bridge answered ' + response.status);
      const json = await response.json();
      bridgeDoc = json && json.websites ? json : null;
      bridgeState = 'on';
      bridgeError = '';
    } catch (error) {
      bridgeDoc = null;
      bridgeState = 'off';
      bridgeError = '';
    }
  }
  if (token === renderToken && container.isConnected) renderAuditsView(container, { ...opts, probe: false });
}

export function destroyAuditsView() {
  renderToken += 1;
}

export function renderAuditsView(container, options) {
  if (!container) return null;
  const opts = options || {};
  const doc = sourceDoc();
  const all = snapshotsOf(doc);
  const websiteId = opts.websiteId || null;
  const snapshots = websiteId ? all.filter((snapshot) => snapshot.websiteId === websiteId) : all;

  if (!doc || !snapshots.length) {
    container.innerHTML =
      '<div class="audit-view site-view">' +
        (doc ? headerMarkup(doc, all, state.auditDemo) : emptyMarkup()) +
        sourceMarkup(doc) +
        (websiteId && doc
          ? '<section class="panel"><h3 class="panel-title">No audit for that website</h3>' +
            '<p class="panel-note">No audit is recorded for <code>' + esc(websiteId) + '</code>. ' +
            '<a class="site-back" href="#/website-audits">All audits</a></p></section>'
          : '') +
      '</div>';
  } else {
    container.innerHTML =
      '<div class="audit-view site-view">' +
        headerMarkup(doc, snapshots, state.auditDemo) +
        sourceMarkup(doc) +
        (websiteId
          ? '<p class="site-eyebrow"><a class="site-back" href="#/website-audits">← All audited websites</a></p>'
          : '') +
        snapshots.map((snapshot) => websiteAuditMarkup(withChanges(snapshot, doc), doc)).join('') +
      '</div>';
  }

  if (opts.probe !== false) {
    if (bridgeDoc === null && (bridgeState === 'unknown' || bridgeState === 'off')) probeBridge(container, opts);
    if (changeBridgeState === 'unknown' || changeBridgeState === 'off') probeChangeBridge(container, opts);
  }
  bindChangeControls(container, opts);
  return container.querySelector('.audit-view');
}

// The change control bridge answers a page served from this machine over http only, like the audit
// bridge. On GitHub Pages (https) the page never calls it and shows the demonstration record alone.
async function probeChangeBridge(container, opts) {
  const token = renderToken;
  const host = window.location.hostname;
  const onLocalhost = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  if (window.location.protocol !== 'http:' || !onLocalhost) {
    changeBridgeState = 'off';
    changeBridgeError = '';
  } else {
    try {
      const abort = new AbortController();
      const timer = window.setTimeout(() => abort.abort(), CHANGE_BRIDGE_TIMEOUT_MS);
      const response = await fetch(CHANGE_BRIDGE_DEFAULT + '/ping', { signal: abort.signal, cache: 'no-store' });
      window.clearTimeout(timer);
      if (!response.ok) throw new Error('the bridge answered ' + response.status);
      changeBridgeState = 'on';
      changeBridgeError = '';
    } catch (error) {
      changeBridgeState = 'off';
      changeBridgeError = '';
    }
  }
  if (token === renderToken && container.isConnected) renderAuditsView(container, { ...opts, probe: false });
}

let changeControlsBound = false;
let changeContainer = null;
let changeOptions = {};

// One delegated listener on the view: the buttons post to the loopback control bridge, which asks
// the same approval gate the CLI uses. Nothing here can approve or execute without that server.
function bindChangeControls(container, opts) {
  changeContainer = container;
  changeOptions = opts;
  if (changeControlsBound) return;
  changeControlsBound = true;
  container.addEventListener('click', (event) => {
    const button = event.target.closest('[data-change-action]');
    if (!button || button.disabled) return;
    const action = button.getAttribute('data-change-action');
    const proposalId = button.getAttribute('data-proposal');
    sendChangeAction(action, proposalId);
  });
}

async function sendChangeAction(action, proposalId) {
  if (!changeContainer) return;
  const opts = changeOptions || {};
  changeBusy = proposalId;
  changeBridgeError = '';
  renderAuditsView(changeContainer, { ...opts, probe: false });
  try {
    const response = await fetch(CHANGE_BRIDGE_DEFAULT + '/action', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, proposalId, actor: 'dashboard', confirm: true })
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok || !json.ok) {
      changeBridgeError = (action + ' ' + proposalId + ' was refused: ' + (json.error || json.blockers || ('the bridge answered ' + response.status)));
    }
  } catch (error) {
    changeBridgeError = 'The change control bridge could not be reached (' + (error && error.message ? error.message : error) + ').';
  }
  changeBusy = '';
  // Refresh the private audit document so the page shows what the store now holds.
  bridgeDoc = null;
  bridgeState = 'unknown';
  renderAuditsView(changeContainer, { ...opts, probe: true });
}

function verificationMarkup(proposal) {
  const verifications = Array.isArray(proposal.verifications) ? proposal.verifications : [];
  if (!verifications.length) return '';
  const rows = verifications.map((verification) => {
    const outcomeBadge = verification.outcome === 'verified' ? 'badge-confirmed'
      : verification.outcome === 'failed' ? 'badge-suspected' : 'badge-evidence';
    const label = verification.outcome === 'verified' ? 'Verified'
      : verification.outcome === 'failed' ? 'Verification failed' : 'Verification incomplete';
    return (
      '<li>' + badge(label, outcomeBadge) + ' · check <code>' + esc(verification.checkId) + '</code>: ' +
        esc(verification.beforeStatus || '—') + ' → ' + esc(verification.afterStatus || '—') +
        '<br><span class="change-detail">' + esc(verification.reasoning || '') + '</span>' +
        (Array.isArray(verification.resolvedUrls) && verification.resolvedUrls.length
          ? '<br><span class="change-detail">resolved: ' + verification.resolvedUrls.map((url) => esc(url)).join(', ') + '</span>' : '') +
        (Array.isArray(verification.unintendedChanges) && verification.unintendedChanges.length
          ? '<br><span class="change-detail">unintended changes: ' + verification.unintendedChanges.map((url) => esc(url)).join(', ') + '</span>' : '') +
        (Array.isArray(verification.newFailures) && verification.newFailures.length
          ? '<br><span class="change-detail">new failures: ' + verification.newFailures.map((id) => esc(id)).join(', ') + '</span>' : '') +
        '<br><span class="change-detail">crawl <code>' + esc(verification.crawlId || '') + '</code> · run <code>' + esc(verification.runId || '') +
          '</code> · ' + esc(String(verification.verifiedAt || '').replace('T', ' ').replace(/\.\d+Z$/, 'Z')) + '</span>' +
      '</li>'
    );
  }).join('');
  return '<p class="audit-limitation"><strong>Verification (re-crawl and re-audit).</strong></p><ul class="change-list">' + rows + '</ul>';
}

function rollbackMarkup(proposal) {
  const rollbacks = Array.isArray(proposal.rollbacks) ? proposal.rollbacks : [];
  if (!rollbacks.length) return '';
  const rows = rollbacks.map((rollback) => (
    '<li>' + badge(rollback.status === 'verified' ? 'Rollback verified' : 'Rollback not confirmed',
      rollback.status === 'verified' ? 'badge-confirmed' : 'badge-suspected') +
      '<br><span class="change-detail">' + esc(rollback.note || '') + '</span>' +
      (Array.isArray(rollback.restoredFiles) && rollback.restoredFiles.length
        ? '<br><span class="change-detail">restored: ' + rollback.restoredFiles.map((file) => esc(file.file) + ' (' + esc(String(file.sha256 || '').slice(0, 12)) + ')').join(', ') + '</span>' : '') +
      '<br><span class="change-detail">crawl <code>' + esc(rollback.crawlId || '') + '</code> · run <code>' + esc(rollback.runId || '') + '</code></span>' +
    '</li>'
  )).join('');
  return '<p class="audit-limitation"><strong>Rollback.</strong></p><ul class="change-list">' + rows + '</ul>';
}

function changeControlsMarkup(proposal, context) {
  if (!context || context.controls !== true) return '';
  const id = proposal.id;
  const busy = changeBusy === id;
  const button = (action, label, primary) => '<button type="button" class="' + (primary ? 'btn btn-primary' : 'btn') +
    ' change-act" data-change-action="' + action + '" data-proposal="' + esc(id) + '"' + (busy ? ' disabled' : '') + '>' + esc(label) + '</button>';
  const parts = [];
  if (proposal.status === 'awaiting-review' || proposal.status === 'blocked') parts.push(button('approve', 'Approve', true));
  if (['awaiting-review', 'approved', 'scheduled', 'blocked'].includes(proposal.status)) parts.push(button('reject', 'Reject', false));
  if (['approved', 'scheduled'].includes(proposal.status)) parts.push(button('execute', 'Execute', true));
  if (['implemented', 'verification-pending', 'verified', 'verification-failed'].includes(proposal.status)) {
    parts.push(button('rollback', 'Roll back', false));
  }
  if (!parts.length) return '';
  return '<div class="change-actions">' + parts.join('') + (busy ? '<span class="change-detail">Working…</span>' : '') + '</div>';
}

function proposalMarkup(proposal, context) {
  const status = proposal.status;
  const risk = proposal.risk;
  const gate = context && context.gateFor ? context.gateFor(proposal) : null;
  const blockers = gate && !gate.ok ? gate.blockers : [];
  const kind = changes.kindSpec(proposal.kind);
  const history = Array.isArray(proposal.history) ? proposal.history : [];
  const snapshots = Array.isArray(proposal.snapshots) ? proposal.snapshots : [];
  const adapter = (context && context.adapterId) || '';
  return (
    '<details class="audit-proposal change-card" data-proposal="' + esc(proposal.id) + '" data-status="' + esc(status) + '" data-risk="' + esc(risk) + '">' +
      '<summary>' +
        badge(changes.PROPOSAL_STATUS_LABELS[status] || status, changes.PROPOSAL_STATUS_BADGES[status] || 'badge-evidence') +
        badge(changes.RISK_LABELS[risk] || risk, changes.RISK_BADGES[risk] || 'badge-evidence') +
        badge((kind && kind.label) || proposal.kind || 'change', 'badge-evidence') +
        '<span class="audit-finding-title">' + esc(proposal.title || proposal.id) + '</span>' +
        '<span class="audit-finding-id">' + esc(proposal.id) + ' v' + esc(proposal.version || 1) + '</span>' +
      '</summary>' +
      '<div class="audit-finding-body">' +
        '<p class="audit-claim">' + esc(proposal.modification && proposal.modification.summary ? proposal.modification.summary : '') + '</p>' +
        (proposal.statusNote ? '<p class="audit-action"><strong>Status note.</strong> ' + esc(proposal.statusNote) + '</p>' : '') +
        '<p class="audit-limitation"><strong>Why.</strong> ' + esc(proposal.reason || '') + '</p>' +
        '<p class="audit-limitation"><strong>Expected outcome (technical, not a ranking claim).</strong> ' + esc(proposal.expectedOutcome || '') + '</p>' +
        '<p class="audit-limitation"><strong>Risk.</strong> ' + esc(proposal.riskReason || '') + '</p>' +
        beforeAfterMarkup(proposal) +
        '<p class="audit-limitation"><strong>Task and references.</strong> <code>' + esc(proposal.taskId || '') + '</code> · check <code>' +
          esc(proposal.checkId || '') + '</code> · module ' + esc(moduleName(proposal.moduleId)) +
          (proposal.categoryId ? ' · chain category <code>' + esc(proposal.categoryId) + '</code>' : '') +
          (adapter ? ' · adapter <code>' + esc(adapter) + '</code>' : '') + '</p>' +
        '<p class="audit-limitation"><strong>Permissions and dependencies.</strong> ' + esc((proposal.permissions || []).join(', ') || 'none declared') +
          ((proposal.dependencies || []).length
            ? ' · depends on ' + proposal.dependencies.map((dependency) => esc(dependency.name || dependency.proposalId || '')).join(', ')
            : ' · no declared dependency') + '</p>' +
        '<p class="audit-limitation"><strong>Verification requirement.</strong> ' + esc(proposal.verification && proposal.verification.method ? proposal.verification.method : '') + '</p>' +
        '<p class="audit-limitation"><strong>Rollback.</strong> ' + esc(proposal.rollback && proposal.rollback.method ? proposal.rollback.method : '') +
          (snapshots.length
            ? ' · captured snapshot: ' + snapshots.map((snapshot) => (snapshot.files || []).map((file) => esc(file.file) + ' (' + esc(String(file.sha256 || '').slice(0, 12)) + ')').join(', ')).join('; ')
            : ' · no snapshot captured yet') + '</p>' +
        (blockers.length
          ? '<p class="audit-limitation"><strong>Blocked by.</strong> ' + blockers.map((blocker) => esc(blocker.code + ': ' + blocker.message)).join(' | ') + '</p>'
          : '') +
        executionMarkup(proposal) +
        verificationMarkup(proposal) +
        rollbackMarkup(proposal) +
        changeControlsMarkup(proposal, context) +
        '<p class="audit-evidence-note"><strong>History.</strong> ' + history.map((entry) =>
          esc(String(entry.at || '').replace('T', ' ').replace(/\.\d+Z$/, 'Z') + ' ' + entry.event)).join(' · ') + '</p>' +
        nodeLinks(proposal.nodeIds) +
      '</div>' +
    '</details>'
  );
}

