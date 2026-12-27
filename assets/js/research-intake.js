// research-intake.js — "+ Add Research" available from every screen, and the intake queue
// (Milestone 6). A submission is written to this browser first and then offered to the local
// intake bridge, which hands it to the Knowledge Base on the owner's machine. The public
// dashboard never shows an uploaded document and never publishes intake: the record here is the
// researcher's own queue, and the file itself only ever travels to a loopback server.
//
// Nothing in this module writes to a chain, an evidence record, the research register or a node
// status. A submission is a pointer that awaits analysis; an outcome classification is a lead.

import { state } from './data.js';
import { esc } from './chain-view.js';
import * as rules from './intake-rules.js';
import * as store from './intake-store.js';

let controller = null;
let dialog = null;
let backdrop = null;
let opener = null;
let toastFn = () => {};
let changeFn = () => {};
let activeMode = 'link';
let renderedFilter = 'all';

export function setIntakeHandlers(handlers) {
  const options = handlers || {};
  toastFn = typeof options.onToast === 'function' ? options.onToast : () => {};
  changeFn = typeof options.onChange === 'function' ? options.onChange : () => {};
}

function toast(message, isError) {
  toastFn(message, !!isError);
}

// The ids of every loaded node, so a node reference can be checked as it is typed.
function knownNodeIds() {
  const ids = new Set();
  state.order.forEach((chainId) => {
    const chain = state.chains[chainId];
    if (chain) chain.nodesById.forEach((entry, id) => ids.add(id));
  });
  return ids;
}

function parseNodeIds(value) {
  const known = knownNodeIds();
  const ids = [];
  const unknown = [];
  String(value || '').split(/[\s,;]+/).map((part) => part.trim()).filter(Boolean).forEach((id) => {
    if (known.has(id)) {
      if (!ids.includes(id)) ids.push(id);
    } else {
      unknown.push(id);
    }
  });
  return { ids, unknown };
}

// ------------------------------------------------------------------------------- the dialog

const MODES = [
  { id: 'link', label: 'Links' },
  { id: 'paste', label: 'Paste text' },
  { id: 'upload', label: 'Upload' },
  { id: 'note', label: 'Note' },
  { id: 'experiment', label: 'Experiment' }
];

function dialogMarkup() {
  const tabs = MODES.map((mode) => (
    '<button class="intake-tab" type="button" role="tab" data-intake-mode="' + mode.id + '" aria-selected="' +
      (mode.id === activeMode ? 'true' : 'false') + '">' + mode.label + '</button>'
  )).join('');

  return (
    '<div class="intake-backdrop" data-intake-backdrop hidden></div>' +
    '<section class="intake-dialog" id="intakeDialog" role="dialog" aria-modal="true" aria-labelledby="intakeTitle" hidden>' +
      '<header class="intake-head">' +
        '<h2 id="intakeTitle">Add research</h2>' +
        '<button class="btn intake-close" type="button" data-intake-close aria-label="Close add research">Close</button>' +
      '</header>' +
      '<div class="intake-tabs" role="tablist" aria-label="What are you adding?">' + tabs + '</div>' +
      '<form class="intake-form" data-intake-form novalidate>' +
        '<div class="intake-body">' +
          '<div class="intake-panel" data-intake-panel="link">' +
            '<div class="field">' +
              '<label for="intake-urls">Web links — one per line</label>' +
              '<textarea class="textarea" id="intake-urls" name="urls" placeholder="https://developers.google.com/search/docs/… | optional title&#10;https://x.com/…/status/…   (X post or thread)&#10;https://name.substack.com/p/…   (Substack article)"></textarea>' +
            '</div>' +
            '<p class="panel-note">A post, thread or Substack article is recognised from its host. Add an optional title after a pipe character. A page that cannot be fetched can be rescued with the Paste text or Upload tab.</p>' +
          '</div>' +
          '<div class="intake-panel" data-intake-panel="paste" hidden>' +
            '<div class="field"><label for="intake-paste-title">Title</label><input class="input" id="intake-paste-title" name="pasteTitle" type="text" placeholder="What this is"></div>' +
            '<div class="field"><label for="intake-paste-url">Source link (optional)</label><input class="input" id="intake-paste-url" name="pasteUrl" type="text" placeholder="https://… — the page this text came from"></div>' +
            '<div class="field"><label for="intake-paste-text">Pasted text</label><textarea class="textarea" id="intake-paste-text" name="pasteText" placeholder="Paste the post, thread, article text or your excerpt here"></textarea></div>' +
          '</div>' +
          '<div class="intake-panel" data-intake-panel="upload" hidden>' +
            '<div class="field"><label for="intake-files">Files</label><input class="input" id="intake-files" name="files" type="file" multiple accept=".pdf,.docx,.txt,.md,.markdown,image/*"></div>' +
            '<p class="panel-note">PDF, DOCX, TXT, Markdown, images and screenshots. The Knowledge Base reads PDF text layers and DOCX text; a screenshot is kept as it is for a person to read.</p>' +
          '</div>' +
          '<div class="intake-panel" data-intake-panel="note" hidden>' +
            '<div class="field"><label for="intake-note-title">Note title</label><input class="input" id="intake-note-title" name="noteTitle" type="text" placeholder="What you observed"></div>' +
            '<div class="field"><label for="intake-note-text">Your research note</label><textarea class="textarea" id="intake-note-text" name="noteText" placeholder="What you saw, where, and what it might mean"></textarea></div>' +
          '</div>' +
          '<div class="intake-panel" data-intake-panel="experiment" hidden>' +
            '<div class="field"><label for="intake-exp-name">Experiment name</label><input class="input" id="intake-exp-name" name="expName" type="text" placeholder="Internal links to money pages — anchor text"></div>' +
            '<div class="field"><label for="intake-exp-site">Test site URL</label><input class="input" id="intake-exp-site" name="expSite" type="text" placeholder="https://test.example.com"></div>' +
            '<div class="field"><label for="intake-exp-hypothesis">Associated SMC hypothesis</label><textarea class="textarea" id="intake-exp-hypothesis" name="expHypothesis" placeholder="Which claim or node this tests"></textarea></div>' +
            '<div class="field"><label for="intake-exp-method">Test methodology</label><textarea class="textarea" id="intake-exp-method" name="expMethod" placeholder="How the test is set up and measured"></textarea></div>' +
            '<div class="field"><label for="intake-exp-control">Control</label><input class="input" id="intake-exp-control" name="expControl" type="text" placeholder="Untouched pages / baseline"></div>' +
            '<div class="field"><label for="intake-exp-treatment">Treatment</label><input class="input" id="intake-exp-treatment" name="expTreatment" type="text" placeholder="The change applied"></div>' +
            '<div class="field"><label for="intake-exp-baseline">Baseline measurements — one per line</label><textarea class="textarea" id="intake-exp-baseline" name="expBaseline" placeholder="impressions 2026-12-01 | 1,240"></textarea></div>' +
            '<p class="panel-note">An experiment is a proposal only: nothing is created, scheduled or launched. The register at SEO Experiments lists what has been committed.</p>' +
          '</div>' +

          '<div class="field">' +
            '<label for="intake-nodes">SMC node references (optional)</label>' +
            '<input class="input" id="intake-nodes" name="nodes" type="text" placeholder="gseo-quality-helpful-core, gseo-crawl-budget">' +
          '</div>' +
          '<p class="intake-hint">Every submission is given a permanent id, a submission date, a source type and the status <strong>Submitted</strong>. A submission is a pointer, never evidence: it changes no node status and confirms nothing.</p>' +
        '</div>' +
        '<footer class="intake-foot">' +
          '<button class="btn btn-primary" type="submit">Submit research</button>' +
          '<button class="btn" type="button" data-intake-close>Cancel</button>' +
          '<span class="intake-bridge" data-bridge-line>Checking the local intake bridge…</span>' +
        '</footer>' +
      '</form>' +
    '</section>'
  );
}

function ensureDialog() {
  if (dialog) return;
  const wrap = document.createElement('div');
  wrap.id = 'intakeRoot';
  wrap.innerHTML = dialogMarkup();
  document.body.appendChild(wrap);
  dialog = wrap.querySelector('#intakeDialog');
  backdrop = wrap.querySelector('[data-intake-backdrop]');

  wrap.addEventListener('click', (event) => {
    if (event.target.closest('[data-intake-close]') || event.target === backdrop) {
      closeIntake();
      return;
    }
    const tab = event.target.closest('[data-intake-mode]');
    if (tab) setMode(tab.getAttribute('data-intake-mode'));
  });
  wrap.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-intake-form]');
    if (!form) return;
    event.preventDefault();
    submitIntake(form);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && dialog && !dialog.hidden) closeIntake();
  });
}

function setMode(mode) {
  activeMode = MODES.some((entry) => entry.id === mode) ? mode : 'link';
  if (!dialog) return;
  dialog.querySelectorAll('[data-intake-mode]').forEach((tab) => {
    tab.setAttribute('aria-selected', tab.getAttribute('data-intake-mode') === activeMode ? 'true' : 'false');
  });
  dialog.querySelectorAll('[data-intake-panel]').forEach((panel) => {
    panel.hidden = panel.getAttribute('data-intake-panel') !== activeMode;
  });
}

async function refreshBridgeLine() {
  if (!dialog) return;
  const line = dialog.querySelector('[data-bridge-line]');
  if (!line) return;
  line.textContent = 'Checking the local intake bridge…';
  line.classList.remove('is-on');
  const pong = await store.bridgePing();
  if (pong.ok) {
    line.textContent = 'Local intake bridge connected — submissions go straight to the Knowledge Base inbox.';
    line.classList.add('is-on');
  } else {
    line.textContent = 'Local intake bridge not running — submissions stay in this browser and can be exported for the Knowledge Base.';
  }
}

export function openIntake(prefill) {
  ensureDialog();
  const entry = prefill || {};
  opener = document.activeElement;
  setMode(entry.mode || activeMode);
  const set = (name, value) => {
    const field = dialog.querySelector('[name="' + name + '"]');
    if (field && typeof value === 'string') field.value = value;
  };
  set('urls', entry.urls || '');
  set('pasteTitle', entry.title || '');
  set('pasteUrl', entry.url || '');
  set('pasteText', entry.text || '');
  set('noteTitle', entry.title || '');
  set('noteText', entry.text || '');
  set('nodes', entry.nodes || '');
  dialog.hidden = false;
  if (backdrop) backdrop.hidden = false;
  document.body.classList.add('intake-open');
  const first = dialog.querySelector('.intake-panel:not([hidden]) textarea, .intake-panel:not([hidden]) input');
  if (first) first.focus({ preventScroll: true });
  refreshBridgeLine();
}

export function closeIntake() {
  if (!dialog || dialog.hidden) return;
  dialog.hidden = true;
  if (backdrop) backdrop.hidden = true;
  document.body.classList.remove('intake-open');
  if (opener && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
}

// The global "+ Add Research" button: present on every screen, bound once at boot.
export function initIntake(handlers) {
  setIntakeHandlers(handlers);
  ensureDialog();
  const button = document.getElementById('addResearchBtn');
  if (button && !button.dataset.intakeBound) {
    button.dataset.intakeBound = 'true';
    button.addEventListener('click', () => openIntake());
  }
}

function parseUrlLines(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|');
      return { url: parts[0].trim(), title: parts.slice(1).join('|').trim() };
    });
}

function refreshView() {
  if (typeof refreshIntakeView === 'function') refreshIntakeView();
}

async function submitIntake(form) {
  const parsedNodes = parseNodeIds(form.querySelector('[name="nodes"]').value);
  const values = (name) => {
    const field = form.querySelector('[name="' + name + '"]');
    return field ? String(field.value || '').trim() : '';
  };
  let inputs = [];

  if (activeMode === 'link') {
    inputs = parseUrlLines(values('urls')).map((entry) => ({ mode: 'link', url: entry.url, title: entry.title }));
    if (!inputs.length) {
      toast('Enter at least one link.', true);
      return;
    }
  } else if (activeMode === 'paste') {
    const body = values('pasteText');
    if (!body) {
      toast('Paste the text you want to keep.', true);
      return;
    }
    inputs = [{ mode: 'paste', title: values('pasteTitle'), url: values('pasteUrl'), text: body }];
  } else if (activeMode === 'upload') {
    const files = Array.from(form.querySelector('[name="files"]').files || []);
    if (!files.length) {
      toast('Choose one or more files.', true);
      return;
    }
    inputs = files.map((file) => ({ mode: 'upload', file, title: file.name }));
  } else if (activeMode === 'note') {
    const body = values('noteText');
    if (!body) {
      toast('Write the note first.', true);
      return;
    }
    inputs = [{ mode: 'note', title: values('noteTitle'), text: body }];
  } else {
    const details = {
      name: values('expName'),
      testSite: values('expSite'),
      hypothesis: values('expHypothesis'),
      methodology: values('expMethod'),
      control: values('expControl'),
      treatment: values('expTreatment'),
      baseline: values('expBaseline').split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
      startDate: '',
      endDate: '',
      results: '',
      conclusions: ''
    };
    if (!details.name || !details.testSite) {
      toast('An experiment needs a name and a test site URL.', true);
      return;
    }
    inputs = [{ mode: 'experiment', title: details.name, details }];
  }

  const added = [];
  const problems = [];
  for (const input of inputs) {
    const result = await store.addSubmission({ ...input, nodeIds: parsedNodes.ids });
    if (result.ok) added.push(result.record);
    else problems.push(result.error);
  }

  if (added.length) {
    const delivery = await store.deliver(added);
    const noun = added.length === 1 ? 'submission' : 'submissions';
    if (delivery.ok) {
      toast(added.length + ' ' + noun + ' delivered to the Knowledge Base inbox.', false);
    } else {
      toast(added.length + ' ' + noun + ' saved in this browser — the local intake bridge is not running, so nothing has reached the Knowledge Base yet.', false);
    }
  }
  if (problems.length) toast(problems.join(' '), true);
  if (parsedNodes.unknown.length) {
    toast('These node ids are not in the chains and were not recorded: ' + parsedNodes.unknown.join(', ') + '.', true);
  }

  form.reset();
  setMode('link');
  closeIntake();
  if (added.length || problems.length) {
    changeFn();
    refreshView();
  }
}

// --------------------------------------------------------------------------- the intake queue

let viewContainer = null;
let viewOptions = null;

function formatDate(iso) {
  if (!iso) return 'not recorded';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toISOString().slice(0, 10);
}

function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (!value) return '';
  if (value < 1024) return value + ' B';
  if (value < 1048576) return (value / 1024).toFixed(1) + ' KB';
  return (value / 1048576).toFixed(1) + ' MB';
}

function statusBadge(status) {
  const key = rules.STATUSES.includes(status) ? status : 'submitted';
  return '<span class="badge ' + rules.STATUS_BADGES[key] + '">' + esc(rules.STATUS_LABELS[key]) + '</span>';
}

function headerMarkup(submissions) {
  const counts = rules.intakeCounts(submissions);
  return (
    '<header class="chain-head">' +
      '<div class="chain-head-main">' +
        '<h1>Research Intake</h1>' +
        '<p class="chain-tagline">Every link, upload, paste, note and proposed experiment goes in here with a permanent id, a submission date, a source type and a processing status. Submissions are private: they live in this browser and in the local Knowledge Base, never in the public repository.</p>' +
        '<div class="chain-meta">' +
          '<span class="chip">' + counts.total + ' submission' + (counts.total === 1 ? '' : 's') + '</span>' +
          rules.STATUSES.map((status) => '<span class="chip">' + counts.byStatus[status] + ' ' + esc(rules.STATUS_LABELS[status].toLowerCase()) + '</span>').join('') +
          '<span class="chip">' + counts.delivered + ' reached the Knowledge Base</span>' +
          '<span class="chip">' + counts.classified + ' classified</span>' +
        '</div>' +
      '</div>' +
      '<div class="chain-progress" aria-label="Intake counts">' +
        '<div class="progress-item"><span class="progress-value">' + counts.total + '</span><span class="progress-label">Submitted</span></div>' +
        '<div class="progress-item"><span class="progress-value is-suspected">' + (counts.byStatus['awaiting-analysis'] + counts.byStatus.processing + counts.byStatus.submitted) + '</span><span class="progress-label">In the queue</span></div>' +
        '<div class="progress-item"><span class="progress-value is-confirmed">' + (counts.byStatus.analysed + counts.byStatus.integrated) + '</span><span class="progress-label">Analysed</span></div>' +
      '</div>' +
    '</header>'
  );
}

function controlsMarkup() {
  const settings = store.bridgeSettings();
  return (
    '<section class="panel" aria-labelledby="intake-controls-heading">' +
      '<h2 id="intake-controls-heading">Private intake</h2>' +
      '<p class="panel-note">A submission is written to this browser and then offered to the local intake bridge, a loopback server the Knowledge Base runs on this machine. When the bridge is not running, export a bundle and drop it into <code>intake/incoming</code> in the Knowledge Base, then run <code>npm run intake -- --apply</code> there.</p>' +
      '<div class="form-actions">' +
        '<button class="btn btn-primary" type="button" data-intake-open>+ Add research</button>' +
        '<button class="btn" type="button" data-intake-export>Export bundle</button>' +
        '<label class="btn" for="intake-import">Import bundle</label>' +
        '<input id="intake-import" type="file" accept="application/json,.json" data-intake-import hidden>' +
        '<button class="btn" type="button" data-intake-refresh>Refresh from Knowledge Base</button>' +
      '</div>' +
      '<details class="task-trail intake-bridge-details">' +
        '<summary>Local intake bridge settings</summary>' +
        '<div class="intake-bridge-form">' +
          '<div class="field"><label for="intake-bridge-base">Bridge address</label>' +
            '<input class="input" id="intake-bridge-base" type="text" value="' + esc(settings.base) + '" placeholder="http://127.0.0.1:8788"></div>' +
          '<div class="field"><label for="intake-bridge-token">Token (only needed when the page is not served from localhost)</label>' +
            '<input class="input" id="intake-bridge-token" type="text" value="' + esc(settings.token) + '" placeholder="printed by npm run intake-server"></div>' +
          '<div class="form-actions">' +
            '<button class="btn" type="button" data-bridge-save>Save bridge settings</button>' +
            '<button class="btn" type="button" data-bridge-test>Test bridge</button>' +
          '</div>' +
        '</div>' +
      '</details>' +
    '</section>'
  );
}

function recordMarkup(record) {
  const id = esc(record.id);
  const typeLabel = rules.SOURCE_TYPE_LABELS[record.sourceType] || record.sourceType;
  const provenance = record.provenance || {};
  const payload = record.payload || {};
  const kb = record.kb || {};
  const delivered = Boolean(record.delivery && record.delivery.bridge);
  const urlType = ['url', 'x-thread', 'substack'].includes(record.sourceType);
  const fileChip = provenance.fileName
    ? '<span class="chip">' + esc(provenance.fileName) + (provenance.bytes ? ' · ' + esc(formatBytes(provenance.bytes)) : '') + '</span>'
    : '';
  const kbChip = kb.textStatus
    ? '<span class="chip">Knowledge Base: ' + esc(kb.textStatus) + (kb.words ? ' · ' + kb.words + ' words' : '') + '</span>'
    : '';
  const duplicateChip = kb.duplicateOf ? '<span class="chip">Duplicate of ' + esc(kb.duplicateOf) + '</span>' : '';
  const nodeChip = (record.nodeIds || []).length ? '<span class="chip">Nodes ' + esc(record.nodeIds.join(', ')) + '</span>' : '';

  return (
    '<article class="record record-collected intake-card" data-submission="' + id + '" data-status="' + esc(record.status) + '">' +
      '<div class="record-head">' +
        '<span class="record-id">' + id + '</span>' +
        '<span class="record-title">' + esc(record.title) + '</span>' +
        statusBadge(record.status) +
      '</div>' +
      (record.url ? '<a class="record-url" href="' + esc(record.url) + '" target="_blank" rel="noopener noreferrer">' + esc(record.url) + '</a>' : '') +
      '<div class="record-meta">' +
        '<span class="chip">' + esc(typeLabel) + '</span>' +
        '<span class="chip">Submitted ' + esc(formatDate(record.submittedAt)) + '</span>' +
        '<span class="chip">' + (delivered ? 'In the Knowledge Base inbox' : 'In this browser only') + '</span>' +
        fileChip +
        (payload.chars ? '<span class="chip">' + payload.chars + ' characters</span>' : '') +
        kbChip + duplicateChip + nodeChip +
      '</div>' +
      '<div class="record-fields">' +
        '<div class="field">' +
          '<label for="outcome-' + id + '">Finding classification</label>' +
          '<select class="select" id="outcome-' + id + '" data-outcome>' +
            rules.OUTCOMES.map((outcome) => '<option value="' + outcome + '"' + ((record.outcome || 'unclassified') === outcome ? ' selected' : '') + '>' + esc(rules.OUTCOME_LABELS[outcome]) + '</option>').join('') +
          '</select>' +
        '</div>' +
        '<div class="field">' +
          '<label for="nodes-' + id + '">SMC node references</label>' +
          '<input class="input" id="nodes-' + id + '" type="text" data-nodes value="' + esc((record.nodeIds || []).join(', ')) + '" placeholder="gseo-quality-helpful-core">' +
        '</div>' +
        '<div class="field">' +
          '<label for="finding-' + id + '">What this submission says</label>' +
          '<textarea class="textarea" id="finding-' + id + '" data-finding placeholder="The finding, kept with its provenance">' + esc(record.finding || '') + '</textarea>' +
        '</div>' +
      '</div>' +
      '<div class="record-controls">' +
        '<button class="btn btn-sm btn-primary" type="button" data-save>Save classification</button>' +
        (delivered ? '' : '<button class="btn btn-sm" type="button" data-deliver>Deliver to Knowledge Base</button>') +
        (urlType ? '<button class="btn btn-sm" type="button" data-paste-instead>Add pasted content instead</button>' : '') +
        (delivered ? '' : (record.status === 'blocked'
          ? '<button class="btn btn-sm" type="button" data-reopen>Reopen</button>'
          : '<button class="btn btn-sm" type="button" data-block>Mark blocked</button>')) +
        '<button class="btn btn-sm btn-danger" type="button" data-delete>Delete from this browser</button>' +
      '</div>' +
      '<p class="intake-caveat">A classification is a lead for adjudication: it never confirms a node, adds an evidence record or changes a status.</p>' +
    '</article>'
  );
}

function filtersMarkup(submissions) {
  const counts = rules.intakeCounts(submissions);
  const entries = [{ id: 'all', label: 'All', count: counts.total }].concat(
    rules.STATUSES.map((status) => ({ id: status, label: rules.STATUS_LABELS[status], count: counts.byStatus[status] }))
  );
  return '<div class="task-filters intake-filters" role="group" aria-label="Filter submissions by status">' +
    entries.map((entry) => (
      '<button class="btn btn-sm task-filter" type="button" data-intake-filter="' + entry.id + '" aria-pressed="' +
        (renderedFilter === entry.id ? 'true' : 'false') + '">' + esc(entry.label) +
        '<span class="chip">' + entry.count + '</span></button>'
    )).join('') +
  '</div>';
}

function refreshIntakeView() {
  if (!viewContainer) return;
  renderIntakeView(viewContainer, viewOptions);
}

export function renderIntakeView(container, options) {
  viewContainer = container;
  viewOptions = options || {};
  setIntakeHandlers(viewOptions);
  if (controller) {
    controller.abort();
    controller = null;
  }

  const submissions = store.loadSubmissions();
  const visible = submissions
    .filter((record) => renderedFilter === 'all' || record.status === renderedFilter)
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));

  container.innerHTML =
    headerMarkup(submissions) +
    controlsMarkup() +
    '<section class="panel" aria-labelledby="intake-queue-heading">' +
      '<h2 id="intake-queue-heading">Intake queue</h2>' +
      '<p class="panel-note">Newest first. Once a submission has reached the Knowledge Base the status it reports is used here; <code>Blocked</code> is the one status you can set yourself when a link cannot be read.</p>' +
      filtersMarkup(submissions) +
      (visible.length
        ? '<div class="records">' + visible.map(recordMarkup).join('') + '</div>'
        : '<p class="muted">' + (submissions.length
          ? 'No submissions with this status.'
          : 'Nothing submitted yet. Use <strong>+ Add Research</strong> to add a link, a PDF, a screenshot, pasted text, a note or a proposed experiment.') + '</p>') +
    '</section>';

  bindView(container);
}

export function destroyIntakeView() {
  if (controller) {
    controller.abort();
    controller = null;
  }
  viewContainer = null;
  viewOptions = null;
}

async function downloadBundle() {
  const submissions = store.loadSubmissions();
  if (!submissions.length) {
    toast('There is nothing to export yet.', true);
    return;
  }
  const bundle = await store.exportBundle(submissions);
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'smc-intake-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Intake bundle downloaded with ' + bundle.submissions.length + ' submission' + (bundle.submissions.length === 1 ? '' : 's') + '. Drop it in the Knowledge Base intake/incoming folder.', false);
}

async function handleAction(action, card, container) {
  const id = card.getAttribute('data-submission');
  const record = store.loadSubmissions().find((entry) => entry.id === id);

  if (action === 'save') {
    const parsed = parseNodeIds(card.querySelector('[data-nodes]').value);
    store.updateSubmission(id, {
      outcome: card.querySelector('[data-outcome]').value,
      finding: card.querySelector('[data-finding]').value,
      nodeIds: parsed.ids
    });
    if (parsed.unknown.length) toast('Unknown node ids were not recorded: ' + parsed.unknown.join(', ') + '.', true);
    else toast(id + ' classification saved.', false);
    changeFn();
    refreshIntakeView();
    return;
  }
  if (action === 'deliver' && record) {
    const result = await store.deliver([record]);
    toast(result.ok
      ? id + ' delivered to the Knowledge Base inbox.'
      : 'The local intake bridge is not answering: ' + result.error, !result.ok);
    changeFn();
    refreshIntakeView();
    return;
  }
  if (action === 'paste-instead' && record) {
    openIntake({ mode: 'paste', url: record.url, title: record.title, nodes: (record.nodeIds || []).join(', ') });
    return;
  }
  if (action === 'block') {
    store.updateSubmission(id, { status: 'blocked' });
    toast(id + ' marked blocked. Add pasted content or a screenshot as the alternative.', false);
    changeFn();
    refreshIntakeView();
    return;
  }
  if (action === 'reopen') {
    store.updateSubmission(id, { status: 'submitted' });
    toast(id + ' reopened.', false);
    changeFn();
    refreshIntakeView();
    return;
  }
  if (action === 'delete') {
    if (!window.confirm('Delete ' + id + ' from this browser? A copy already delivered to the Knowledge Base stays there.')) return;
    await store.removeSubmission(id);
    toast(id + ' removed from this browser.', false);
    changeFn();
    refreshIntakeView();
    return;
  }
  if (!container) return;
}

function bindView(container) {
  controller = new AbortController();
  const signal = controller.signal;

  container.addEventListener('click', async (event) => {
    if (event.target.closest('[data-intake-open]')) {
      openIntake();
      return;
    }
    if (event.target.closest('[data-intake-export]')) {
      await downloadBundle();
      return;
    }
    if (event.target.closest('[data-intake-refresh]')) {
      const result = await store.refreshStatuses();
      if (!result.ok) {
        toast('The local intake bridge is not answering: ' + result.error, true);
        return;
      }
      toast(result.updated
        ? result.updated + ' submission' + (result.updated === 1 ? '' : 's') + ' updated from the Knowledge Base.'
        : 'Nothing changed: the Knowledge Base reports the statuses already shown.', false);
      refreshIntakeView();
      return;
    }
    if (event.target.closest('[data-bridge-save]')) {
      const base = container.querySelector('#intake-bridge-base').value;
      const token = container.querySelector('#intake-bridge-token').value;
      const saved = store.saveBridgeSettings({ base, token });
      toast('Bridge settings saved: ' + saved.base, false);
      return;
    }
    if (event.target.closest('[data-bridge-test]')) {
      const pong = await store.bridgePing();
      toast(pong.ok
        ? 'Local intake bridge is answering at ' + store.bridgeSettings().base + '.'
        : 'No answer from ' + store.bridgeSettings().base + '. Start it in the Knowledge Base with npm run intake-server.', !pong.ok);
      return;
    }
    const filter = event.target.closest('[data-intake-filter]');
    if (filter) {
      renderedFilter = filter.getAttribute('data-intake-filter');
      refreshIntakeView();
      return;
    }
    const card = event.target.closest('[data-submission]');
    if (!card) return;
    const action = ['save', 'deliver', 'paste-instead', 'block', 'reopen', 'delete']
      .find((name) => event.target.closest('[data-' + name + ']'));
    if (action) await handleAction(action, card, container);
  }, { signal });

  container.addEventListener('change', (event) => {
    const input = event.target.closest('[data-intake-import]');
    if (!input || !input.files || !input.files[0]) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const result = await store.importBundle(String(reader.result || ''));
      if (!result.ok) {
        toast(result.error, true);
        return;
      }
      toast('Imported ' + result.added.length + ' submission' + (result.added.length === 1 ? '' : 's') +
        (result.skipped.length ? ' · skipped ' + result.skipped.length + ' already recorded' : '') + '.', result.added.length === 0);
      changeFn();
      refreshIntakeView();
    };
    reader.onerror = () => toast('The bundle could not be read.', true);
    reader.readAsText(input.files[0]);
  }, { signal });
}








