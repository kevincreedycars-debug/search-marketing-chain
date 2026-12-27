// research-papers.js — the SMC Research Papers workbench (M5.3). A paper is written against one
// of the templates in data/research/smc-paper-templates.json, about one claim that is already
// recorded on a chain node. The draft is kept in this browser; the panel exports a research
// packet to write against and turns the finished draft into a record JSON the owner commits to
// data/research/smc-research-papers.json by hand. Nothing here changes a node, an evidence
// record, a review status or the register: a paper reports what the evidence supports.

import { state } from './data.js';
import { esc } from './chain-view.js';
import { buildResearchPacket, chainIndex, nodeProposalsFor, recordDigest } from './research-triage.js';
import {
  templateDoc, templateFor, sectionState, sectionsState, validatePaperRecord, appendRevision, nextVersion,
  latestRevision, paperSlug, PACKET_SCHEMA
} from './paper-templates.js';

const DRAFT_KEY = 'smc.papers.draft.v1';
const PAPER_PREFIX_FALLBACK = 'spap';

let controller = null;
let renderedNodeId = '';
// Papers imported through this panel that are not in the file yet. They are shown so the owner
// can see what is waiting to be committed, and they are lost on reload, as a draft is.
const pending = new Map();
const draft = { templateId: '', nodeId: '', title: '', summary: '', answers: {} };
let draftLoaded = false;

function today() {
  return new Date().toISOString().slice(0, 10);
}

function loadDraft() {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;
    draft.templateId = String(saved.templateId || '');
    draft.nodeId = String(saved.nodeId || '');
    draft.title = String(saved.title || '');
    draft.summary = String(saved.summary || '');
    draft.answers = saved.answers && typeof saved.answers === 'object' ? saved.answers : {};
  } catch (error) {
    console.warn('Paper draft could not be read:', error);
  }
}

function saveDraft() {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch (error) {
    console.warn('Paper draft could not be saved:', error);
  }
}

function context() {
  const repo = (state.registry.repositories || []).find((entry) => entry.templatesFile) || null;
  const doc = repo ? (state.repositories.get(repo.id) || null) : null;
  const templatesDoc = doc && doc.templatesFile ? (state.templates.get(doc.templatesFile) || null) : null;
  const records = doc && Array.isArray(doc.records) ? doc.records : [];
  const sources = repo ? (state.registry.sources || []).filter((source) => source.repository === repo.id) : [];
  const prefix = (repo && repo.recordPrefix) || PAPER_PREFIX_FALLBACK;
  return { repo, doc, templatesDoc, records, sources, prefix: prefix, idPrefix: prefix + '-' };
}

function knownNodeIds() {
  const ids = new Set();
  chainIndex().entries.forEach((entry) => ids.add(entry.nodeId));
  return ids;
}

// The claim a paper is written about: a real node from a real chain, never a free-text claim.
function nodeEntry(nodeId) {
  if (!nodeId) return null;
  for (const chainId of state.order) {
    const chain = state.chains[chainId];
    if (!chain) continue;
    const found = chain.nodesById.get(nodeId);
    if (found) return { chainId, chainName: chain.name, category: found.category, node: found.node };
  }
  return null;
}

// Committed records with anything imported in this session laid over them by id, so a paper
// that has just been prepared for a second version is listed once.
function papersById(records) {
  const map = new Map();
  (records || []).forEach((record) => map.set(record.id, record));
  pending.forEach((record, id) => map.set(id, record));
  return [...map.values()];
}

function revisionCount(record) {
  return (record.details && Array.isArray(record.details.revisions)) ? record.details.revisions.length : 0;
}

function headerMarkup(ctx) {
  const { repo, doc, templatesDoc } = ctx;
  const papers = papersById(ctx.records);
  const versions = papers.reduce((sum, record) => sum + revisionCount(record), 0);
  const templates = templateDoc(templatesDoc).templates;
  const chips = [
    '<span class="chip">' + papers.length + ' paper' + (papers.length === 1 ? '' : 's') + '</span>',
    '<span class="chip">' + versions + ' recorded version' + (versions === 1 ? '' : 's') + '</span>',
    '<span class="chip">' + templates.length + ' template' + (templates.length === 1 ? '' : 's') + '</span>',
    doc && doc.updated ? '<span class="chip">Records updated ' + esc(doc.updated) + '</span>' : '<span class="chip">No records file committed</span>'
  ];

  return (
    '<header class="chain-head">' +
      '<div class="chain-head-main">' +
        '<h1>' + esc(repo.name) + '</h1>' +
        '<p class="chain-tagline">' + esc(repo.tagline || '') + '</p>' +
        '<div class="chain-meta">' + chips.join('') + '</div>' +
      '</div>' +
      '<div class="chain-progress" aria-label="Paper counts">' +
        '<div class="progress-item"><span class="progress-value">' + papers.length + '</span><span class="progress-label">Papers</span></div>' +
        '<div class="progress-item"><span class="progress-value">' + versions + '</span><span class="progress-label">Versions</span></div>' +
        '<div class="progress-item"><span class="progress-value">' + templates.length + '</span><span class="progress-label">Templates</span></div>' +
      '</div>' +
    '</header>'
  );
}

function nodeOptionsMarkup() {
  const options = chainIndex().entries
    .slice()
    .sort((left, right) => left.nodeId.localeCompare(right.nodeId))
    .map((entry) => '<option value="' + esc(entry.nodeId) + '">' + esc(entry.nodeName + ' — ' + entry.chainName) + '</option>')
    .join('');
  return '<datalist id="paper-nodes">' + options + '</datalist>';
}

function claimMarkup(entry) {
  if (!entry) {
    return '<p class="muted">Name a chain node above. A paper is written about one recorded claim, so the ' +
      'node id has to be one that exists in a chain.</p>';
  }
  const node = entry.node;
  const confirmed = node.status === 'confirmed';
  const limits = (node.limitations || []).length
    ? '<ul class="source-limits">' + node.limitations.map((text) => '<li>' + esc(text) + '</li>').join('') + '</ul>'
    : '';
  return (
    '<div class="paper-claim" data-claim="' + esc(node.id) + '">' +
      '<div class="record-head">' +
        '<span class="record-id">' + esc(node.id) + '</span>' +
        '<span class="record-title">' + esc(node.name) + '</span>' +
        '<span class="badge ' + (confirmed ? 'badge-confirmed' : 'badge-suspected') + '">' + (confirmed ? 'Confirmed' : 'Suspected') + '</span>' +
      '</div>' +
      '<p class="record-summary">' + esc(node.claim || '') + '</p>' +
      '<div class="record-meta">' +
        '<span class="chip">' + esc(entry.chainName) + '</span>' +
        '<span class="chip">' + esc(entry.category.name || entry.category.title || entry.category.id) + '</span>' +
        '<span class="chip">' + esc(String((node.evidence || []).length)) + ' evidence record' + ((node.evidence || []).length === 1 ? '' : 's') + '</span>' +
      '</div>' +
      limits +
    '</div>'
  );
}

function sectionFieldsMarkup(template) {
  const sections = (template && template.sections) || [];
  return sections.map((section) => {
    const answer = draft.answers[section.id] || '';
    const state_ = sectionsState(template, draft.answers).find((item) => item.id === section.id) || { words: 0, minWords: 0 };
    const words = state_.words + (state_.minWords ? ' / ' + state_.minWords + ' words' : ' words');
    return (
      '<div class="field paper-field">' +
        '<label for="paper-' + esc(section.id) + '">' + esc(section.label) + '</label>' +
        '<p class="paper-section-prompt">' + esc(section.prompt) + '</p>' +
        '<textarea class="textarea" id="paper-' + esc(section.id) + '" rows="4" data-answer="' + esc(section.id) + '">' + esc(answer) + '</textarea>' +
        '<span class="chip paper-words" data-words="' + esc(section.id) + '">' + esc(words) + '</span>' +
      '</div>'
    );
  }).join('');
}

function workbenchMarkup(templatesDoc) {
  const doc = templateDoc(templatesDoc);
  const template = templateFor(doc, draft.templateId) || doc.templates[0] || null;
  if (!template) return '';
  if (!draft.templateId) draft.templateId = template.id;
  const options = doc.templates
    .map((item) => '<option value="' + esc(item.id) + '"' + (item.id === template.id ? ' selected' : '') + '>' + esc(item.name) + '</option>')
    .join('');

  return (
    '<section class="panel" aria-labelledby="workbench-heading">' +
      '<h2 id="workbench-heading">Paper workbench</h2>' +
      '<p class="panel-note">Choose the template and the claim, write the answers, then export. The draft stays in ' +
        'this browser; the paper record is a JSON you commit to <code>data/research/smc-research-papers.json</code>. ' +
        'No answer here changes a node status, adds an evidence record or moves anything into the register.</p>' +
      '<div class="field">' +
        '<label for="paper-template">Template</label>' +
        '<select class="input" id="paper-template" data-field="templateId">' + options + '</select>' +
      '</div>' +
      '<div class="field">' +
        '<label for="paper-node">Claim node</label>' +
        '<input class="input" id="paper-node" list="paper-nodes" data-field="nodeId" value="' + esc(draft.nodeId) + '" placeholder="Node id, for example gseo-discovery-sitemaps">' +
        nodeOptionsMarkup() +
      '</div>' +
      '<div data-claim-slot>' + claimMarkup(nodeEntry(draft.nodeId)) + '</div>' +
      '<div class="field">' +
        '<label for="paper-title">Paper title</label>' +
        '<input class="input" id="paper-title" data-field="title" value="' + esc(draft.title) + '" placeholder="What question does this paper answer?">' +
      '</div>' +
      '<div class="field">' +
        '<label for="paper-summary">Summary</label>' +
        '<textarea class="textarea" id="paper-summary" rows="3" data-field="summary">' + esc(draft.summary) + '</textarea>' +
      '</div>' +
      '<div data-section-fields>' + sectionFieldsMarkup(template) + '</div>' +
      '<div class="form-actions">' +
        '<button class="btn btn-sm btn-primary" type="button" data-action="packet">Build research packet</button>' +
        '<button class="btn btn-sm" type="button" data-action="record">Create paper record JSON</button>' +
        '<button class="btn btn-sm" type="button" data-action="save">Save draft</button>' +
        '<button class="btn btn-sm" type="button" data-action="clear">Clear draft</button>' +
      '</div>' +
      '<div class="paper-output-wrap" data-output-wrap hidden>' +
        '<div class="form-actions">' +
          '<span class="panel-note" data-output-label></span>' +
          '<button class="btn btn-sm" type="button" data-action="copy">Copy JSON</button>' +
          '<button class="btn btn-sm" type="button" data-action="download">Download JSON</button>' +
        '</div>' +
        '<pre class="paper-output" data-output></pre>' +
      '</div>' +
    '</section>'
  );
}

const REVIEW_LABELS = {
  unreviewed: { label: 'Unreviewed', badge: 'badge-evidence' },
  reviewed: { label: 'Reviewed', badge: 'badge-suspected' },
  promoted: { label: 'Promoted', badge: 'badge-confirmed' },
  excluded: { label: 'Excluded', badge: 'badge-evidence' }
};

function paperCardMarkup(record, ctx) {
  const details = record.details || {};
  const revisions = Array.isArray(details.revisions) ? details.revisions : [];
  const latest = latestRevision(record);
  const template = templateFor(templateDoc(ctx.templatesDoc), details.templateId);
  const review = REVIEW_LABELS[record.reviewStatus] || REVIEW_LABELS.unreviewed;
  const pendingNow = pending.has(record.id);

  const answered = latest
    ? (latest.sections || []).filter((section) => String(section.answer || '').trim())
    : [];
  const reading = latest
    ? '<details class="paper-revision">' +
        '<summary>Read version ' + esc(String(latest.version)) + (latest.importedAt ? ' · ' + esc(latest.importedAt) : '') +
          ' · ' + answered.length + ' answered section' + (answered.length === 1 ? '' : 's') + '</summary>' +
        (answered.length
          ? answered.map((section) => (
              '<div class="paper-answer">' +
                '<h4>' + esc(section.label || section.id) + '</h4>' +
                '<p>' + esc(String(section.answer)) + '</p>' +
              '</div>'
            )).join('')
          : '<p class="muted">This version records no answer yet.</p>') +
      '</details>'
    : '';

  return (
    '<article class="record record-collected" data-kind="' + esc(record.kind) + '" data-paper="' + esc(record.id) + '">' +
      '<div class="record-head">' +
        '<span class="record-id">' + esc(record.id) + '</span>' +
        '<span class="record-title">' + esc(record.title) + '</span>' +
        '<span class="badge ' + review.badge + '">' + esc(review.label) + '</span>' +
      '</div>' +
      '<p class="record-summary">' + esc(record.summary) + '</p>' +
      '<div class="record-meta">' +
        '<span class="chip chip-kind">' + esc(template ? template.name : (details.templateName || details.templateId || 'No template')) + '</span>' +
        (record.publishedAt ? '<span class="chip">' + esc(record.publishedAt) + '</span>' : '') +
        revisions.map((revision) => '<span class="chip">v' + esc(String(revision.version)) + '</span>').join('') +
        (details.author ? '<span class="chip">' + esc(details.author) + '</span>' : '') +
        ((record.nodeIds || []).length
          ? '<span class="chip">Claim ' + esc((record.nodeIds || []).join(', ')) + '</span>'
          : '<span class="chip">No claim linked yet</span>') +
        (pendingNow ? '<span class="chip">Not committed yet</span>' : '') +
      '</div>' +
      reading +
    '</article>'
  );
}

function papersMarkup(ctx) {
  const papers = papersById(ctx.records)
    .slice()
    .sort((left, right) => String(right.publishedAt || '').localeCompare(String(left.publishedAt || '')) ||
      String(left.id).localeCompare(String(right.id)));

  return (
    '<section class="panel" aria-labelledby="papers-heading">' +
      '<h2 id="papers-heading">Committed papers</h2>' +
      '<p class="panel-note">Every paper in <code>' + esc(ctx.repo.recordsFile) + '</code>. ' +
        'A paper is this project\'s own synthesis of the evidence already recorded: it reports a claim, it never becomes ' +
        'evidence, and its status stays Unreviewed until a reviewed commit says otherwise.</p>' +
      ((ctx.doc && ctx.doc.repositoryNote) ? '<p class="panel-note">' + esc(ctx.doc.repositoryNote) + '</p>' : '') +
      (papers.length
        ? '<div class="records">' + papers.map((paper) => paperCardMarkup(paper, ctx)).join('') + '</div>'
        : '<p class="muted">No paper has been committed yet. Draft one in the workbench below, then add the record to ' +
          '<code>data/research/smc-research-papers.json</code> and run <code>npm run validate</code>.</p>') +
    '</section>'
  );
}

function templatesMarkup(templatesDoc) {
  const doc = templateDoc(templatesDoc);
  if (!doc.templates.length) {
    return (
      '<section class="panel" aria-labelledby="templates-heading">' +
        '<h2 id="templates-heading">Templates</h2>' +
        '<p class="muted">No template is committed yet, so no paper can be drafted here.</p>' +
      '</section>'
    );
  }

  const principles = (doc.principles || []).length
    ? '<ul class="source-limits kind-limits">' + doc.principles.map((text) => '<li>' + esc(text) + '</li>').join('') + '</ul>'
    : '';

  const cards = doc.templates.map((template) => {
    const sections = (template.sections || []).map((section) => (
      '<li>' +
        '<span class="paper-section-label">' + esc(section.label) + '</span>' +
        '<span class="chip">' + (section.required ? 'Required' : 'Optional') + '</span>' +
        (section.minWords ? '<span class="chip">' + esc(String(section.minWords)) + '+ words</span>' : '') +
        '<p class="paper-section-prompt">' + esc(section.prompt) + '</p>' +
      '</li>'
    )).join('');

    return (
      '<article class="record record-collected" data-template="' + esc(template.id) + '">' +
        '<div class="record-head">' +
          '<span class="record-id">' + esc(template.id) + '</span>' +
          '<span class="record-title">' + esc(template.name) + '</span>' +
          '<span class="badge badge-evidence">' + esc(String((template.sections || []).length)) + ' sections</span>' +
        '</div>' +
        '<p class="record-summary">' + esc(template.purpose || '') + '</p>' +
        '<ul class="paper-sections">' + sections + '</ul>' +
      '</article>'
    );
  }).join('');

  return (
    '<section class="panel" aria-labelledby="templates-heading">' +
      '<h2 id="templates-heading">Templates</h2>' +
      '<p class="panel-note">' + esc(doc.description || '') +
        ' The template decides which questions a paper answers, not what the answer is.</p>' +
      principles +
      '<div class="records">' + cards + '</div>' +
    '</section>'
  );
}

function collectedRecords(ctx) {
  const list = [];
  (state.registry.repositories || []).forEach((repo) => {
    if (repo.id === ctx.repo.id) return;
    const doc = state.repositories.get(repo.id);
    if (!doc || !Array.isArray(doc.records)) return;
    doc.records.forEach((record) => list.push(record));
  });
  return list;
}

function repositoryName(repositoryId) {
  const repo = (state.registry.repositories || []).find((entry) => entry.id === repositoryId);
  return repo ? repo.name : repositoryId;
}

let proposalCache = { key: '', items: [] };

// Collected records whose wording points at the selected node. This is the only triage the
// paper workbench offers: a suggestion to read one record against one claim. It is never a
// finding, it is never stored, and no status moves because of it.
function proposalsForNode(nodeId, records, ctx) {
  const last = records.length ? records[records.length - 1].id : '';
  const key = nodeId + '|' + ctx.repo.id + '|' + records.length + '|' + last;
  if (proposalCache.key === key) return proposalCache.items;
  const index = chainIndex();
  const items = [];
  records.forEach((record) => {
    const hit = nodeProposalsFor(record, index).find((entry) => entry.nodeId === nodeId);
    if (hit) items.push({ record, matched: hit.matched, score: hit.score });
  });
  items.sort((left, right) => right.score - left.score || String(left.record.id).localeCompare(String(right.record.id)));
  proposalCache = { key, items };
  return items;
}

function digestMarkup(digest) {
  const freshList = digest.records.slice(0, 10).map((item) => (
    '<li>' +
      '<span class="record-id">' + esc(item.id) + '</span> ' +
      '<span>' + esc(item.title || 'Untitled record') + '</span>' +
      (item.fresh ? ' <span class="chip">New</span>' : '') +
      (item.suggestedNodeId ? ' <span class="chip">Suggests ' + esc(item.suggestedNodeId) + '</span>' : '') +
    '</li>'
  )).join('');

  return (
    '<div class="source-meta">' +
      '<span class="chip">' + digest.total + ' collected record' + (digest.total === 1 ? '' : 's') + ' scanned</span>' +
      '<span class="chip">' + digest.unreviewed + ' unreviewed</span>' +
      '<span class="chip">' + digest.fresh + ' new' + (digest.day ? ' on ' + esc(digest.day) : '') + '</span>' +
      '<span class="chip">' + digest.suggested + ' carrying a node suggestion</span>' +
    '</div>' +
    (freshList
      ? '<ul class="source-limits paper-digest">' + freshList + '</ul>' +
        (digest.records.length > 10
          ? '<p class="panel-note">' + (digest.records.length - 10) + ' further record(s) are flagged; the newest run is in ' +
            '<code>data/research/collection-status.json</code>.</p>'
          : '')
      : '<p class="muted">Nothing arrived on the newest run and no record carries a node suggestion.</p>')
  );
}

function leadCardMarkup(item) {
  const record = item.record;
  const stamped = record.publishedAt || record.firstSeen || '';
  return (
    '<article class="record record-collected paper-lead" data-lead="' + esc(record.id) + '">' +
      '<div class="record-head">' +
        '<span class="record-id">' + esc(record.id) + '</span>' +
        '<span class="record-title">' + esc(record.title || 'Untitled record') + '</span>' +
        '<span class="badge badge-evidence">Suggestion</span>' +
      '</div>' +
      '<div class="record-meta">' +
        '<span class="chip chip-kind">' + esc(record.kind || 'record') + '</span>' +
        '<span class="chip">' + esc(repositoryName(record.repository)) + '</span>' +
        (stamped ? '<span class="chip">' + esc(stamped) + '</span>' : '') +
        '<span class="chip">Matched: ' + esc(item.matched.join(', ')) + '</span>' +
      '</div>' +
      (typeof record.url === 'string' && record.url
        ? '<a class="record-url" href="' + esc(record.url) + '" target="_blank" rel="noopener noreferrer">' + esc(record.url) + '</a>'
        : '') +
    '</article>'
  );
}

function leadsMarkup(ctx, records, entry) {
  if (!entry) {
    return '<p class="muted">Name a claim node in the workbench and the collected records whose wording points at it are ' +
      'listed here.</p>';
  }
  const items = proposalsForNode(draft.nodeId, records, ctx);
  if (!items.length) {
    return '<p class="muted">No collected record currently reads close to <code>' + esc(draft.nodeId) + '</code>. A paper can ' +
      'still be written from the evidence already recorded for the claim.</p>';
  }
  const shown = items.slice(0, 10);
  return (
    '<p class="panel-note">Read against <code>' + esc(draft.nodeId) + '</code>. A suggestion only says the wording is close: ' +
      'the paper still has to say what the record actually establishes.</p>' +
    '<div class="records">' + shown.map(leadCardMarkup).join('') + '</div>' +
    (items.length > shown.length
      ? '<p class="panel-note">' + (items.length - shown.length) + ' further record(s) matched with a lower score.</p>'
      : '')
  );
}

function triageMarkup(ctx) {
  const records = collectedRecords(ctx);
  const status = state.collectionStatus;
  const latestRunAt = status
    ? (status.collectedAt || (Array.isArray(status.runs) && status.runs[0] && status.runs[0].finishedAt) || '')
    : '';
  const digest = recordDigest(records, { latestRunAt });
  const entry = nodeEntry(draft.nodeId);

  return (
    '<section class="panel" aria-labelledby="triage-heading">' +
      '<h2 id="triage-heading">Evidence triage</h2>' +
      '<p class="panel-note">Collected records are pointers. The digest says what arrived on the newest collection run; the ' +
        'leads below say which records read close to the claim in the workbench. Neither one confirms anything, and nothing ' +
        'on this page writes a node status, an evidence record or <code>data/research/research-register.json</code>.</p>' +
      digestMarkup(digest) +
      leadsMarkup(ctx, records, entry) +
    '</section>'
  );
}

function importMarkup() {
  return (
    '<section class="panel" aria-labelledby="import-heading">' +
      '<h2 id="import-heading">Commit a paper</h2>' +
      '<p class="panel-note">Paste a paper record JSON to check it. An id that is already recorded becomes the next version ' +
        'of that paper instead of a replacement, and earlier versions are kept as they were. This panel never writes the ' +
        'repository: it hands back the record JSON to paste into <code>data/research/smc-research-papers.json</code>, ' +
        'update <code>counts</code> and run <code>npm run validate</code>.</p>' +
      '<div class="field">' +
        '<label for="paper-import">Paper record JSON</label>' +
        '<textarea class="textarea paper-import-input" id="paper-import" rows="8" data-import-json></textarea>' +
      '</div>' +
      '<div class="form-actions">' +
        '<button class="btn btn-sm btn-primary" type="button" data-action="import">Check import</button>' +
      '</div>' +
      '<div class="paper-output-wrap" data-import-wrap hidden>' +
        '<div class="form-actions">' +
          '<span class="panel-note" data-import-label></span>' +
          '<button class="btn btn-sm" type="button" data-action="copy-import">Copy JSON</button>' +
          '<button class="btn btn-sm" type="button" data-action="download-import">Download JSON</button>' +
        '</div>' +
        '<pre class="paper-output" data-import-output></pre>' +
      '</div>' +
    '</section>'
  );
}

export function destroyPapersView() {
  if (controller) {
    controller.abort();
    controller = null;
  }
}

export function renderPapersView(container, options) {
  const ctx = context();
  if (!ctx.repo) {
    destroyPapersView();
    container.innerHTML = '<p class="muted">The SMC Research Papers repository is not registered in ' +
      '<code>data/research/sources.json</code>, so there is nothing to write papers against.</p>';
    return;
  }
  if (!draftLoaded) {
    loadDraft();
    draftLoaded = true;
  }
  renderedNodeId = draft.nodeId;

  container.innerHTML =
    headerMarkup(ctx) +
    papersMarkup(ctx) +
    workbenchMarkup(ctx.templatesDoc) +
    triageMarkup(ctx) +
    importMarkup() +
    templatesMarkup(ctx.templatesDoc);

  bind(container, options);
}

function revisionFromDraft(template, doc, version) {
  return {
    version: version,
    importedAt: today(),
    template: template.id,
    templateSchema: doc.schema || null,
    packetSchema: PACKET_SCHEMA,
    sections: (template.sections || []).map((section) => ({
      id: section.id,
      label: section.label,
      answer: String(draft.answers[section.id] || '').trim()
    }))
  };
}

// The record a draft would become. An id that is already recorded is continued as the next
// version: the earlier revisions stay in the record exactly as they were written.
function draftRecord(ctx) {
  const doc = templateDoc(ctx.templatesDoc);
  const template = templateFor(doc, draft.templateId) || doc.templates[0] || null;
  if (!template) return { ok: false, errors: ['No template is committed, so a paper cannot be built.'] };
  const title = draft.title.trim();
  const summary = draft.summary.trim();
  const id = ctx.idPrefix + paperSlug(title || draft.nodeId || 'untitled-paper');
  const existing = papersById(ctx.records).find((record) => record.id === id) || null;
  const version = existing ? nextVersion(existing) : 1;
  const revision = revisionFromDraft(template, doc, version);

  const record = existing
    ? appendRevision(existing, revision)
    : {
        id: id,
        repository: ctx.repo.id,
        kind: 'paper',
        title: title,
        summary: summary,
        url: null,
        publishedAt: today(),
        sourceId: (ctx.doc && Array.isArray(ctx.doc.sourceIds) && ctx.doc.sourceIds[0]) || undefined,
        provenance: 'owner-authored',
        reviewStatus: 'unreviewed',
        nodeIds: draft.nodeId ? [draft.nodeId] : [],
        details: { templateId: template.id, templateName: template.name, revisions: [revision] },
        firstSeen: today(),
        lastSeen: today()
      };

  const check = validatePaperRecord(record, ctx.templatesDoc, { prefix: ctx.idPrefix, nodeIds: knownNodeIds() });
  return { ok: check.ok, errors: check.errors, record: record, existing: Boolean(existing), version: version, id: id };
}

function packetForDraft(ctx) {
  const doc = templateDoc(ctx.templatesDoc);
  const template = templateFor(doc, draft.templateId) || doc.templates[0] || null;
  const entry = nodeEntry(draft.nodeId);
  const records = collectedRecords(ctx).filter((record) =>
    (record.nodeIds || []).indexOf(draft.nodeId) !== -1 ||
    (record.suggestedNode && record.suggestedNode.nodeId === draft.nodeId));
  return buildResearchPacket(template, {
    generated: new Date().toISOString(),
    principles: doc.principles || [],
    chainId: entry ? entry.chainId : '',
    chainName: entry ? entry.chainName : '',
    node: entry ? entry.node : null,
    records: records.slice(0, 25)
  });
}

function mergeImport(ctx, incoming) {
  const check = validatePaperRecord(incoming, ctx.templatesDoc, { prefix: ctx.idPrefix, nodeIds: knownNodeIds() });
  if (!check.ok) return { ok: false, errors: check.errors };
  const existing = papersById(ctx.records).find((record) => record.id === incoming.id) || null;
  if (!existing) return { ok: true, record: incoming, label: 'New paper ' + incoming.id + ' — paste it into the records file' };

  const recorded = (existing.details && existing.details.revisions) || [];
  const latestVersion = recorded.reduce((top, revision) => Math.max(top, Number(revision.version) || 0), 0);
  const fresh = (incoming.details.revisions || []).filter((revision) => Number(revision.version) > latestVersion);
  if (!fresh.length) {
    return { ok: false, errors: ['The imported paper carries no version newer than v' + latestVersion + ', which is already recorded.'] };
  }
  let expected = latestVersion + 1;
  for (const revision of fresh) {
    if (Number(revision.version) !== expected) {
      return { ok: false, errors: ['Imported versions must continue from v' + expected + '.'] };
    }
    expected += 1;
  }
  let merged = existing;
  fresh.forEach((revision) => { merged = appendRevision(merged, { ...revision, version: Number(revision.version) }); });
  const mergedCheck = validatePaperRecord(merged, ctx.templatesDoc, { prefix: ctx.idPrefix, nodeIds: knownNodeIds() });
  if (!mergedCheck.ok) return { ok: false, errors: mergedCheck.errors };
  return {
    ok: true,
    record: merged,
    label: incoming.id + ' becomes version ' + (latestVersion + fresh.length) + ' — replace that record in the file'
  };
}

function downloadJson(filename, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showOutput(wrap, label, value) {
  if (!wrap) return;
  const labelEl = wrap.querySelector('[data-output-label], [data-import-label]');
  const outEl = wrap.querySelector('[data-output], [data-import-output]');
  if (labelEl) labelEl.textContent = label;
  if (outEl) outEl.textContent = value;
  wrap.hidden = false;
}

function refreshClaim(container) {
  const slot = container.querySelector('[data-claim-slot]');
  if (slot) slot.innerHTML = claimMarkup(nodeEntry(draft.nodeId));
}

function refreshWords(container, sectionId) {
  const ctx = context();
  const template = templateFor(templateDoc(ctx.templatesDoc), draft.templateId);
  const chip = container.querySelector('[data-words="' + sectionId + '"]');
  if (!template || !chip) return;
  const section = (template.sections || []).find((entry) => entry.id === sectionId);
  if (!section) return;
  const result = sectionState(section, draft.answers[sectionId]);
  chip.textContent = result.words + (result.minWords ? ' / ' + result.minWords + ' words' : ' words');
  chip.classList.toggle('is-ok', result.ok);
  chip.classList.toggle('is-short', result.required && !result.ok);
}

function bind(container, options) {
  if (controller) controller.abort();
  controller = new AbortController();
  const signal = controller.signal;

  const notify = (message, isError) => {
    if (typeof options.onToast === 'function') options.onToast(message, !!isError);
  };
  const rerender = () => renderPapersView(container, options);

  container.addEventListener('input', (event) => {
    const field = event.target.closest('[data-field]');
    if (field) {
      const name = field.getAttribute('data-field');
      if (name === 'templateId') return;
      draft[name] = field.value;
      saveDraft();
      if (name === 'nodeId') refreshClaim(container);
      return;
    }
    const answer = event.target.closest('[data-answer]');
    if (answer) {
      const id = answer.getAttribute('data-answer');
      draft.answers[id] = answer.value;
      saveDraft();
      refreshWords(container, id);
    }
  }, { signal });

  container.addEventListener('change', (event) => {
    const templateSelect = event.target.closest('[data-field="templateId"]');
    if (templateSelect) {
      draft.templateId = templateSelect.value;
      saveDraft();
      rerender();
      return;
    }
    const nodeField = event.target.closest('[data-field="nodeId"]');
    if (nodeField && nodeField.value.trim() !== renderedNodeId) {
      draft.nodeId = nodeField.value.trim();
      saveDraft();
      rerender();
    }
  }, { signal });

  container.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.getAttribute('data-action');
    const draftWrap = container.querySelector('[data-output-wrap]');
    const importWrap = container.querySelector('[data-import-wrap]');

    if (action === 'packet') {
      const packet = packetForDraft(context());
      showOutput(draftWrap, 'Research packet' + (draft.nodeId ? ' for ' + draft.nodeId : '') +
        ' — write the answers against this, then commit the record', JSON.stringify(packet, null, 2));
      notify('Research packet built.', false);
      return;
    }

    if (action === 'record') {
      const built = draftRecord(context());
      if (!built.ok) {
        showOutput(draftWrap, 'The draft cannot be committed yet', built.errors.join('\n'));
        notify('The paper record is not valid yet: ' + built.errors.length + ' thing(s) to fix.', true);
        return;
      }
      showOutput(draftWrap, built.id + (built.existing ? ' · version ' + built.version + ' of an existing paper' : ' · version 1') +
        ' — paste into data/research/smc-research-papers.json', JSON.stringify(built.record, null, 2));
      notify('Paper record built: ' + built.id + '.', false);
      return;
    }

    if (action === 'save') {
      saveDraft();
      notify('Draft saved in this browser.', false);
      return;
    }

    if (action === 'clear') {
      if (!window.confirm('Clear the paper draft in this browser? Committed papers are not touched.')) return;
      draft.nodeId = '';
      draft.title = '';
      draft.summary = '';
      draft.answers = {};
      saveDraft();
      rerender();
      notify('Paper draft cleared.', false);
      return;
    }

    if (action === 'copy' || action === 'copy-import') {
      const outEl = container.querySelector(action === 'copy' ? '[data-output]' : '[data-import-output]');
      const text = outEl ? outEl.textContent : '';
      if (!text) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          () => notify('JSON copied to the clipboard.', false),
          () => notify('The clipboard refused the copy; use Download JSON instead.', true)
        );
      } else {
        notify('This browser has no clipboard access here; use Download JSON instead.', true);
      }
      return;
    }

    if (action === 'download' || action === 'download-import') {
      const outEl = container.querySelector(action === 'download' ? '[data-output]' : '[data-import-output]');
      const text = outEl ? outEl.textContent : '';
      if (!text) return;
      downloadJson('smc-paper-' + paperSlug(draft.title || draft.nodeId || 'draft') + '.json', text);
      notify('JSON downloaded.', false);
      return;
    }

    if (action === 'import') {
      const area = container.querySelector('[data-import-json]');
      const text = area ? area.value.trim() : '';
      if (!text) {
        notify('Paste a paper record JSON first.', true);
        return;
      }
      let incoming;
      try {
        incoming = JSON.parse(text);
      } catch (error) {
        showOutput(importWrap, 'The pasted JSON could not be read', String(error && error.message ? error.message : error));
        notify('The pasted JSON could not be read.', true);
        return;
      }
      const result = mergeImport(context(), incoming);
      if (!result.ok) {
        showOutput(importWrap, 'The import was refused', result.errors.join('\n'));
        notify('The import was refused: ' + result.errors.length + ' thing(s) to fix.', true);
        return;
      }
      pending.set(result.record.id, result.record);
      rerender();
      const newWrap = container.querySelector('[data-import-wrap]');
      const newArea = container.querySelector('[data-import-json]');
      if (newArea) newArea.value = text;
      showOutput(newWrap, result.label + ' — then update counts and run npm run validate',
        JSON.stringify(result.record, null, 2));
      notify(result.record.id + ' checked and listed as not committed yet.', false);
    }
  }, { signal });
}




