// app.js — shell wiring: hash routing, sidebar counts, evidence panel,
// mobile drawer/sheet, toasts. Chain content comes from data files only.

import { state, loadAll, getChain } from './data.js';
import { renderChainView } from './chain-view.js';
import { initEvidencePanel, renderEvidence, renderEvidenceEmpty } from './evidence-panel.js';
import { renderResearchView, destroyResearchView } from './research-view.js';
import { renderRepositoryView, destroyRepositoryView } from './research-repository.js';
import { renderPapersView, destroyPapersView } from './research-papers.js';
import { renderTasksView, destroyTasksView } from './research-tasks.js';
import { renderMonitorView, destroyMonitorView } from './research-monitor.js';
import { renderProgressView, destroyProgressView } from './research-progress.js';
import { initIntake, renderIntakeView, destroyIntakeView } from './research-intake.js';
import { renderExperimentsView, destroyExperimentsView } from './seo-experiments.js';
import { intakeCounts } from './intake-rules.js';
import * as intakeStore from './intake-store.js';
import * as store from './research-store.js';
import { renderArchitectureView, destroyArchitectureView } from './architecture.js';
import { renderOptimisationModulesView, destroyOptimisationModulesView } from './optimisation-modules.js';
import { renderWebsitesView, destroyWebsitesView } from './websites.js';
import * as websiteStore from './website-store.js';
import { renderAuditsView, destroyAuditsView } from './website-audits.js';

// M7: the architecture overview is the landing map of the Search Marketing Engine — what exists,
// what runs only in this browser, what is paused and what is still planned. It is a destination of
// its own and the default route, so the app opens on the map instead of on one engine's chain.
const ARCH_DEST = 'architecture';
const DEFAULT_DEST = ARCH_DEST;

// M8: the optimisation modules are the definitions that carry the Search Marketing Chain's
// optimisation logic into an audit and a change. The registry is data; the plan on the view is a
// reading of it, rebuilt at render time, and nothing on the view runs or writes a module.
const MODULES_DEST = 'optimisation-modules';

// M9: the website registry is the portfolio the optimisation modules are scoped to. `#/websites`
// is the portfolio overview and `#/websites/<website-id>` is one registered website. The committed
// registry holds synthetic records only; what the owner adds stays in this browser.
const WEBSITES_DEST = 'websites';

// M10: `#/website-audits` is the read-only home of the audit engine's output — findings, blocked
// checks, module coverage and the prioritised optimisation task queue — and
// `#/website-audits/<website-id>` is one audited website. The public page shows the committed
// synthetic demonstration record; the owner's own audits arrive only through the loopback bridge.
const AUDITS_DEST = 'website-audits';
const RESEARCH_DESTS = {
  'research-inbox': { mode: 'inbox', title: 'Research Inbox', sub: 'Capture and triage sources in this browser' },
  'research-ingested': { mode: 'ingested', title: 'Research Ingested', sub: 'Browser records marked ingested, plus the repository register' }
};

// The two monitoring views (M5.5) are destinations of their own: the source-health digest and the
// per-category research progress. Both render from data the shell has already loaded.
const MONITOR_DESTS = {
  'research-health': { title: 'Research Health', sub: 'Source health, collection backlog and the re-review schedule' },
  'research-progress': { title: 'Research Progress', sub: 'Google SEO categories at the research stage their artefacts support' }
};

// The private research intake (M6) and the SEO experiment register are destinations of their own
// too: the queue of submissions and the tests proposed or committed on the owner's own sites.
const INTAKE_DESTS = {
  'research-intake': { title: 'Research Intake', sub: 'Private submissions, their processing status and the local Knowledge Base hand-off' },
  'seo-experiments': { title: 'SEO Experiments', sub: 'Proposed and active tests — hypothesis, method, baseline and result' }
};

const els = {};
let activeCleanup = null;

function parseRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const parts = raw.split('/');
  return { dest: decodeURIComponent(parts[0] || '') || DEFAULT_DEST, nodeId: parts[1] ? decodeURIComponent(parts[1]) : null };
}

function engineForChain(chainId) {
  if (chainId === 'chatgpt-aeo') return 'openai';
  if (chainId === 'claude-aeo') return 'anthropic';
  if (chainId === 'bing-seo') return 'bing';
  return 'google';
}

function toast(message, isError) {
  const node = document.createElement('div');
  node.className = 'toast' + (isError ? ' is-error' : '');
  node.textContent = message;
  els.toasts.appendChild(node);
  window.setTimeout(() => node.remove(), 4600);
}

function setCount(dest, value, title) {
  const el = document.querySelector('[data-count="' + dest + '"]');
  if (!el) return;
  el.textContent = String(value);
  if (title) el.title = title;
}

function updateCounts() {
  state.order.forEach((id) => {
    const chain = state.chains[id];
    if (!chain) return;
    setCount(id, chain.stats.total, chain.stats.confirmed + ' confirmed · ' + chain.stats.suspected + ' suspected');
  });
  const counts = store.counts(store.loadRecords());
  setCount('research-inbox', counts.pending + counts.underReview, counts.pending + ' pending · ' + counts.underReview + ' under review');
  setCount('research-ingested', counts.ingested, counts.ingested + ' marked ingested in this browser');
  const intake = intakeCounts(intakeStore.loadSubmissions());
  setCount('research-intake', intake.total, intake.total + ' submission' + (intake.total === 1 ? '' : 's') + ' · ' + (intake.byStatus['awaiting-analysis'] || 0) + ' awaiting analysis');
  const experiments = state.experiments && Array.isArray(state.experiments.records) ? state.experiments.records.length : 0;
  setCount('seo-experiments', experiments, experiments + ' committed experiment' + (experiments === 1 ? '' : 's'));
  const sites = websiteStore.counts(state.websites);
  setCount('websites', sites.total, sites.total + ' registered website' + (sites.total === 1 ? '' : 's') + ' · ' +
    sites.synthetic + ' synthetic, ' + sites.local + ' in this browser');
  const auditSnapshots = state.auditDemo && state.auditDemo.websites ? Object.values(state.auditDemo.websites) : [];
  const auditOpen = auditSnapshots.reduce((total, snapshot) =>
    total + (Array.isArray(snapshot.tasks) ? snapshot.tasks.filter((task) => task.status === 'open').length : 0), 0);
  setCount('website-audits', auditOpen, auditOpen + ' open optimisation task' + (auditOpen === 1 ? '' : 's') +
    ' in the committed demonstration audit');
  (state.registry.repositories || []).forEach((repo) => {
    const doc = state.repositories.get(repo.id);
    if (!doc) return;
    const records = Array.isArray(doc.records) ? doc.records : [];
    const total = doc.counts && typeof doc.counts.total === 'number' ? doc.counts.total : records.length;
    const unreviewed = doc.counts && typeof doc.counts.unreviewed === 'number'
      ? doc.counts.unreviewed
      : records.filter((record) => record.reviewStatus === 'unreviewed').length;
    setCount(repo.dest, total, total + ' collected record' + (total === 1 ? '' : 's') + ' · ' + unreviewed + ' unreviewed');
  });
}

// Research destinations that show a commit-backed repository are declared by their
// `dest` in data/research/sources.json, not in this file.
function repositoryForDest(dest) {
  return (state.registry.repositories || []).find((repo) => repo.dest === dest) || null;
}

function markActiveNav(dest) {
  document.querySelectorAll('.nav-link').forEach((link) => {
    if (link.getAttribute('data-dest') === dest) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

// The drawer and the bottom sheet only exist below 1080px: on desktop the sidebar and the
// evidence panel are permanent columns, so the open/closed state is ignored there.
function overlayMode() {
  return window.matchMedia('(max-width: 1080px)').matches;
}

function setDrawer(open) {
  const next = !!open && overlayMode();
  const was = els.app.classList.contains('drawer-open');
  els.app.classList.toggle('drawer-open', next);
  els.menuBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
  syncScrim();
  if (next && !was) {
    const active = els.sidebar.querySelector('.nav-link[aria-current="page"]') || els.sidebar.querySelector('.nav-link');
    if (active) active.focus({ preventScroll: true });
  } else if (!next && was && els.sidebar.contains(document.activeElement)) {
    els.menuBtn.focus({ preventScroll: true });
  }
}

function setSheet(open, opts) {
  const next = !!open && overlayMode();
  const was = els.app.classList.contains('sheet-open');
  els.app.classList.toggle('sheet-open', next);
  els.sheetBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
  syncScrim();
  if (next && !was && opts && opts.focus) {
    const close = els.evidence.querySelector('.sheet-close');
    if (close) close.focus({ preventScroll: true });
  } else if (!next && was && els.evidence.contains(document.activeElement)) {
    els.sheetBtn.focus({ preventScroll: true });
  }
}

function syncScrim() {
  const open = els.app.classList.contains('drawer-open') || els.app.classList.contains('sheet-open');
  els.scrim.hidden = !open;
}

function setHead(title, sub, pageTitle) {
  els.crumb.textContent = title;
  els.sub.textContent = sub || '';
  document.title = (pageTitle || title) + ' — Search Marketing Engine';
}

function sendToInbox(payload) {
  const { node, chainId } = payload;
  const sources = (node.evidence || []).map((id) => state.evidence.get(id)).filter((record) => record && record.url);
  if (!sources.length) {
    toast('No evidence URL is recorded for this node yet, so there is nothing to queue.', true);
    return;
  }
  const result = store.addEntries(
    sources.map((record) => ({ url: record.url, title: record.title })),
    {
      engines: [engineForChain(chainId)],
      notes: 'Captured from ' + node.name + ' (' + node.id + ')',
      nodeIds: [node.id]
    }
  );
  if (result.added.length) {
    toast('Sent ' + result.added.length + ' source' + (result.added.length === 1 ? '' : 's') + ' to the Research Inbox.', false);
  } else {
    toast('Those sources are already in the research store.', false);
  }
  updateCounts();
}

function renderRoute() {
  const { dest, nodeId } = parseRoute();
  setDrawer(false);
  setSheet(false);

  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  destroyResearchView();
  destroyRepositoryView();
  destroyPapersView();
  destroyTasksView();
  destroyMonitorView();
  destroyProgressView();
  destroyIntakeView();
  destroyExperimentsView();
  destroyArchitectureView();
  destroyOptimisationModulesView();
  destroyWebsitesView();
  destroyAuditsView();

  if (dest === ARCH_DEST) {
    markActiveNav(dest);
    setHead('Architecture', 'How the Search Marketing Engine is built, layer by layer', 'Architecture');
    els.view.innerHTML = '';
    renderEvidenceEmpty(els.evidenceBody);
    renderArchitectureView(els.view);
    activeCleanup = () => destroyArchitectureView();
    window.scrollTo(0, 0);
    return;
  }

  if (dest === MODULES_DEST) {
    markActiveNav(dest);
    setHead('Optimisation Modules', 'The optimisation modules, their standard interface and the plan the registry supports', 'Optimisation Modules');
    els.view.innerHTML = '';
    renderEvidenceEmpty(els.evidenceBody);
    renderOptimisationModulesView(els.view);
    activeCleanup = () => destroyOptimisationModulesView();
    window.scrollTo(0, 0);
    return;
  }

  if (dest === WEBSITES_DEST) {
    markActiveNav(dest);
    setHead(
      'Websites',
      nodeId
        ? 'One registered website: its stack, connections, data availability and module eligibility'
        : 'The website registry, its portfolios, the connector contracts and the module eligibility bridge',
      nodeId ? 'Website' : 'Websites'
    );
    els.view.innerHTML = '';
    renderEvidenceEmpty(els.evidenceBody);
    renderWebsitesView(els.view, { websiteId: nodeId, onToast: toast, onChange: updateCounts });
    activeCleanup = () => destroyWebsitesView();
    window.scrollTo(0, 0);
    return;
  }

  if (dest === AUDITS_DEST) {
    markActiveNav(dest);
    setHead(
      'Website Audits',
      nodeId
        ? 'One audited website: its findings, the blocked checks and its optimisation tasks'
        : 'The audit engine\'s output: findings, coverage, blocked checks and the optimisation task queue',
      nodeId ? 'Website audit' : 'Website Audits'
    );
    els.view.innerHTML = '';
    renderEvidenceEmpty(els.evidenceBody);
    renderAuditsView(els.view, { websiteId: nodeId });
    activeCleanup = () => destroyAuditsView();
    window.scrollTo(0, 0);
    return;
  }

  const intake = INTAKE_DESTS[dest];
  if (intake) {
    markActiveNav(dest);
    setHead(intake.title, intake.sub, intake.title);
    els.view.innerHTML = '';
    renderEvidenceEmpty(els.evidenceBody);
    if (dest === 'research-intake') {
      renderIntakeView(els.view, { onToast: toast, onChange: updateCounts });
      activeCleanup = () => destroyIntakeView();
    } else {
      renderExperimentsView(els.view, { onToast: toast });
      activeCleanup = () => destroyExperimentsView();
    }
    window.scrollTo(0, 0);
    return;
  }

  const monitor = MONITOR_DESTS[dest];
  if (monitor) {
    markActiveNav(dest);
    setHead(monitor.title, monitor.sub, monitor.title);
    els.view.innerHTML = '';
    renderEvidenceEmpty(els.evidenceBody);
    if (dest === 'research-health') {
      renderMonitorView(els.view);
      activeCleanup = () => destroyMonitorView();
    } else {
      renderProgressView(els.view);
      activeCleanup = () => destroyProgressView();
    }
    window.scrollTo(0, 0);
    return;
  }

  const research = RESEARCH_DESTS[dest];
  if (research) {
    markActiveNav(dest);
    setHead(research.title, research.sub);
    els.view.innerHTML = '';
    renderEvidenceEmpty(els.evidenceBody);
    renderResearchView(els.view, { mode: research.mode, onToast: toast, onChange: updateCounts });
    activeCleanup = () => destroyResearchView();
    window.scrollTo(0, 0);
    return;
  }

  const repo = repositoryForDest(dest);
  if (repo) {
    markActiveNav(dest);
    setHead(repo.name, repo.tagline || '', repo.name);
    els.view.innerHTML = '';
    renderEvidenceEmpty(els.evidenceBody);
    // A repository that ships templates (SMC Research Papers) opens the paper
    // workbench instead of the plain records list.
    if (repo.templatesFile) {
      renderPapersView(els.view, { onToast: toast, onChange: updateCounts });
      activeCleanup = () => destroyPapersView();
    } else if (Array.isArray(repo.kinds) && repo.kinds.includes('task')) {
      // A repository whose records are tasks (Research Tasks) opens the task queue.
      renderTasksView(els.view, { onToast: toast, onChange: updateCounts });
      activeCleanup = () => destroyTasksView();
    } else {
      renderRepositoryView(els.view, { repositoryId: repo.id });
      activeCleanup = () => destroyRepositoryView();
    }
    window.scrollTo(0, 0);
    return;
  }

  const chain = getChain(dest);
  if (!chain) {
    // A chain whose file did not load keeps its own message; anything else falls back to the map.
    if (state.order.includes(dest)) {
      els.view.innerHTML = '<div class="empty-state"><strong>Chain data could not be found</strong>Reload the page or check the files in the data folder.</div>';
      return;
    }
    window.location.replace('#/' + DEFAULT_DEST);
    return;
  }

  markActiveNav(dest);
  setHead(chain.name, chain.tagline || '', chain.name);
  els.view.innerHTML = '';

  const chainView = renderChainView(els.view, {
    chain,
    selectedNodeId: nodeId,
    onSelect: (payload) => {
      if (!payload) {
        renderEvidenceEmpty(els.evidenceBody);
        setSheet(false);
        const cleared = '#/' + chain.id;
        if (window.location.hash !== cleared) window.history.replaceState(null, '', cleared);
        return;
      }
      renderEvidence(els.evidenceBody, payload);
      // Tapping a research node opens its evidence sheet on small screens.
      setSheet(true, { focus: true });
      const hash = '#/' + payload.chainId + '/' + payload.node.id;
      if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
    }
  });
  activeCleanup = () => { chainView.destroy(); };

  const entry = nodeId ? chain.nodesById.get(nodeId) : null;
  if (entry) renderEvidence(els.evidenceBody, { node: entry.node, category: entry.category, chainId: chain.id });
  else renderEvidenceEmpty(els.evidenceBody);
  // A deep link to a node shows its evidence straight away on small screens.
  if (entry) setSheet(true);

  window.scrollTo(0, 0);
}

function bindShell() {
  els.menuBtn.addEventListener('click', () => setDrawer(!els.app.classList.contains('drawer-open')));
  els.sheetBtn.addEventListener('click', () => setSheet(!els.app.classList.contains('sheet-open')));
  els.scrim.addEventListener('click', () => { setDrawer(false); setSheet(false); });
  els.sidebar.addEventListener('click', (event) => {
    if (event.target.closest('.nav-link') || event.target.closest('[data-close-drawer]')) setDrawer(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setDrawer(false);
      setSheet(false);
    }
  });
  // Growing past the mobile breakpoint makes the sidebar and the evidence panel columns again.
  window.addEventListener('resize', () => {
    if (!overlayMode()) {
      setDrawer(false);
      setSheet(false);
    }
  });
  window.addEventListener('hashchange', renderRoute);
}

async function boot() {
  els.app = document.getElementById('app');
  els.sidebar = document.getElementById('sidebar');
  els.view = document.getElementById('view');
  els.evidence = document.getElementById('evidence');
  els.evidenceBody = document.getElementById('evidenceBody') || els.evidence;
  els.crumb = document.getElementById('viewTitle');
  els.sub = document.getElementById('viewSub');
  els.menuBtn = document.getElementById('menuBtn');
  els.sheetBtn = document.getElementById('sheetBtn');
  els.scrim = document.getElementById('scrim');
  els.toasts = document.getElementById('toasts');

  bindShell();
  initEvidencePanel(els.evidence, {
    onNavigate: (chainId, nodeId) => { window.location.hash = '#/' + chainId + '/' + nodeId; },
    onSendToInbox: sendToInbox,
    onClose: () => setSheet(false)
  });
  // "+ Add Research" is part of the shell, so it is available on every screen.
  initIntake({ onToast: toast, onChange: updateCounts });

  try {
    await loadAll();
  } catch (error) {
    console.error(error);
    els.view.innerHTML =
      '<div class="empty-state"><strong>Research data could not be loaded</strong>' +
      'This dashboard reads JSON files from the data folder, so it must be served over HTTP (for example <code>npx serve .</code> or any local static server) rather than opened straight from disk.' +
      '<p class="muted">' + String(error && error.message ? error.message : error) + '</p></div>';
    return;
  }

  updateCounts();
  renderRoute();
}

boot();

