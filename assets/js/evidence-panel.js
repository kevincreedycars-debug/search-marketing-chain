// evidence-panel.js — right-hand contextual panel. Every field required by the
// brief is rendered here: claim, explanation, evidence, limitations,
// questions, recommendations, related nodes and cross-chain links.

import { state, locateNode, chainLabel } from './data.js';
import { esc } from './chain-view.js';

let current = null;
let handlers = {};

export function initEvidencePanel(container, callbacks) {
  handlers = callbacks || {};
  container.addEventListener('click', (event) => {
    const goto = event.target.closest('[data-goto-node]');
    if (goto) {
      if (typeof handlers.onNavigate === 'function') {
        handlers.onNavigate(goto.getAttribute('data-goto-chain'), goto.getAttribute('data-goto-node'));
      }
      return;
    }
    const inbox = event.target.closest('[data-send-inbox]');
    if (inbox) {
      if (typeof handlers.onSendToInbox === 'function' && current) handlers.onSendToInbox(current);
      return;
    }
    const close = event.target.closest('[data-close-sheet]');
    if (close && typeof handlers.onClose === 'function') handlers.onClose();
  });
}

function emptyMarkup() {
  return (
    '<div class="evidence-empty">' +
      '<h2>Evidence panel</h2>' +
      '<p>Select any node in the chain to see its claim, the evidence behind it, what the evidence does not cover, open questions and recommended actions.</p>' +
      '<p class="muted">Master Optimisation actions also list the engine nodes they draw on, with links straight into those chains.</p>' +
    '</div>'
  );
}

export function renderEvidenceEmpty(container) {
  current = null;
  container.innerHTML = emptyMarkup();
}

function listSection(title, items, emptyText, kind) {
  const list = (items || []).filter((item) => typeof item === 'string' && item.trim());
  const open = '<section class="ev-section"' + (kind ? ' data-kind="' + kind + '"' : '') + '>';
  if (!list.length) {
    return open + '<h3>' + esc(title) + '</h3><p class="muted">' + esc(emptyText) + '</p></section>';
  }
  return open + '<h3>' + esc(title) + '</h3><ul>' +
    list.map((item) => '<li>' + esc(item) + '</li>').join('') +
    '</ul></section>';
}

function evidenceMarkup(ids) {
  const records = (ids || []).map((id) => state.evidence.get(id)).filter(Boolean);
  if (!records.length) {
    return '<section class="ev-section" data-kind="evidence"><h3>Evidence</h3><p class="muted">No source has been recorded for this claim yet, so it stays suspected.</p></section>';
  }
  const cards = records.map((record) => {
    const checked = record.primaryChecked
      ? '<span class="badge badge-confirmed">Primary checked</span>'
      : '<span class="badge badge-evidence">Not primary-checked</span>';
    return (
      '<div class="evidence-card">' +
        '<a class="ev-title-link" href="' + esc(record.url) + '" target="_blank" rel="noopener noreferrer">' + esc(record.title) + '</a>' +
        '<span class="ev-pub">' + esc(record.publisher || '') + (record.type ? ' · ' + esc(record.type) : '') + '</span>' +
        '<div class="ev-badges">' + checked + (record.date ? '<span class="badge badge-evidence">' + esc(record.date) + '</span>' : '') + '</div>' +
        (record.scope ? '<p class="ev-scope">' + esc(record.scope) + '</p>' : '') +
      '</div>'
    );
  }).join('');
  return '<section class="ev-section" data-kind="evidence"><h3>Evidence · ' + records.length + ' source' + (records.length === 1 ? '' : 's') + '</h3>' + cards + '</section>';
}

function referenceMarkup(label, refs, emptyText, kind) {
  const open = '<section class="ev-section"' + (kind ? ' data-kind="' + kind + '"' : '') + '>';
  if (!refs.length) {
    return open + '<h3>' + esc(label) + '</h3><p class="muted">' + esc(emptyText) + '</p></section>';
  }
  const buttons = refs.map((ref) => {
    return (
      '<button class="ev-link-btn" type="button" data-goto-chain="' + esc(ref.chainId) + '" data-goto-node="' + esc(ref.id) + '">' +
        '<span class="ev-link-chain">' + esc(ref.chainName) + (ref.relation ? ' · ' + esc(ref.relation) : '') + '</span>' +
        '<span class="ev-link-name">' + esc(ref.name) + '</span>' +
      '</button>'
    );
  }).join('');
  return open + '<h3>' + esc(label) + '</h3><div class="ev-linked">' + buttons + '</div></section>';
}

function resolveRefs(node, chainId) {
  const refs = [];
  const seen = new Set();
  const add = (id, relation) => {
    if (!id || seen.has(id) || id === node.id) return;
    const found = locateNode(id);
    seen.add(id);
    if (!found) {
      refs.push({ id, name: id + ' (reference not found)', chainId, chainName: chainLabel(chainId), relation });
      return;
    }
    refs.push({
      id,
      name: found.node.name,
      chainId: found.chain.id,
      chainName: found.chain.name,
      relation: relation || ''
    });
  };
  (node.related || []).forEach((ref) => add(typeof ref === 'string' ? ref : ref && (ref.id || ref.to)));
  (node.relations || []).forEach((rel) => add(rel && (rel.to || rel.id), rel && rel.type ? rel.type : ''));
  return refs;
}

function linkRefs(node) {
  return (node.links || []).map((link) => {
    const found = locateNode(link.node);
    return found
      ? { id: link.node, name: found.node.name, chainId: found.chain.id, chainName: found.chain.name, relation: '' }
      : { id: link.node, name: link.node + ' (reference not found)', chainId: link.chain || '', chainName: link.chain || 'unknown chain', relation: '' };
  });
}

export function renderEvidence(container, payload) {
  if (!payload || !payload.node) {
    renderEvidenceEmpty(container);
    return;
  }
  current = payload;
  const { node, category, chainId } = payload;
  const status = node.status === 'confirmed' ? 'confirmed' : 'suspected';
  const statusText = status === 'confirmed' ? 'Confirmed' : 'Suspected';
  const related = resolveRefs(node, chainId);
  const linked = linkRefs(node);
  const evidenceUrl = (node.evidence || []).map((id) => state.evidence.get(id)).find((record) => record && record.url);

  container.innerHTML =
    '<div class="ev-head">' +
      '<span class="ev-kicker">' + esc(chainLabel(chainId)) + (category ? ' · ' + esc(category.name) : '') + '</span>' +
      '<h2 class="ev-title">' + esc(node.name) + '</h2>' +
      '<div><span class="status-pill" data-status="' + status + '">' + statusText + '</span></div>' +
    '</div>' +
    '<section class="ev-section" data-kind="claim"><h3>Claim</h3><p class="ev-claim">' + esc(node.claim) + '</p></section>' +
    '<section class="ev-section" data-kind="explanation"><h3>Explanation</h3><p>' + esc(node.explanation || 'No explanation recorded.') + '</p></section>' +
    evidenceMarkup(node.evidence) +
    listSection('Limitations', node.limitations, 'No limitations recorded yet. Treat the claim as a hypothesis.', 'limits') +
    listSection('Open questions', node.questions, 'No open questions recorded.', 'unknowns') +
    listSection('Recommended actions', node.recommendations, 'No recommended action recorded.', 'actions') +
    referenceMarkup('Related nodes', related, 'No related nodes recorded.', 'related') +
    (node.links ? referenceMarkup('Linked engine evidence', linked, 'No engine nodes linked.', 'related') : '') +
    '<section class="ev-section" data-kind="record"><h3>Record</h3>' +
      '<p class="muted">Node ID ' + esc(node.id) + '<br>Last reviewed ' + esc(node.lastReviewed || 'not recorded') + '</p>' +
    '</section>' +
    '<div class="ev-actions">' +
      '<button class="btn btn-primary" type="button" data-send-inbox' + (evidenceUrl ? '' : ' disabled title="No evidence URL recorded for this node yet"') + '>Send to research inbox</button>' +
      '<button class="btn sheet-close" type="button" data-close-sheet>Close panel</button>' +
    '</div>';
  container.scrollTop = 0;
}

