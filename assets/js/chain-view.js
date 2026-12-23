// chain-view.js — renders one chain as a vertical branching systems map:
// layered 3D category platforms, extruded evidence nodes, animated SVG connectors,
// filtering, zoom and selection. All colour comes from data status; nothing here
// hardcodes chain content, node names or progress numbers.

import { state } from './data.js';

const ZOOMS = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3];
const STATUS_TEXT = { confirmed: 'Confirmed', suspected: 'Suspected', neutral: 'No claims recorded' };
const STATUS_GLYPH = { confirmed: '\u2713', suspected: '?', neutral: '\u00b7' };

let view = null;

export function esc(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function statusOf(node) {
  return node.status === 'confirmed' ? 'confirmed' : 'suspected';
}

// A category platform is green only when every claim beneath it is confirmed.
function categoryStatus(category) {
  if (!category.flatNodes.length) return 'neutral';
  return category.flatNodes.every((node) => statusOf(node) === 'confirmed') ? 'confirmed' : 'suspected';
}

function primaryCount(node) {
  return (node.evidence || []).filter((id) => {
    const record = state.evidence.get(id);
    return record && record.primaryChecked;
  }).length;
}

function statusGlyph(status) {
  return STATUS_GLYPH[status] || STATUS_GLYPH.suspected;
}

/* ---------- Decorative glyphs, derived from wording rather than a hardcoded map ---------- */
const ICONS = {
  node: '<path d="M12 3.4l7.4 4.3v8.6L12 20.6 4.6 16.3V7.7z"/><circle cx="12" cy="12" r="2.4"/>',
  discovery: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.4"/><path d="M12 12l5.6-5.6"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/>',
  crawl: '<rect x="4.6" y="8.6" width="14.8" height="10.4" rx="3"/><path d="M12 4.2v4.4M9.6 13.6h.01M14.4 13.6h.01M9.2 19v2M14.8 19v2M1.8 12.6h2.8M19.4 12.6h2.8"/>',
  render: '<rect x="3" y="4.6" width="18" height="14.8" rx="2.6"/><path d="M3 9.2h18M7 13.4h5.4M7 16.4h8.4"/>',
  index: '<ellipse cx="12" cy="6.6" rx="7" ry="2.9"/><path d="M5 6.6v10.8c0 1.6 3.1 2.9 7 2.9s7-1.3 7-2.9V6.6M5 12c0 1.6 3.1 2.9 7 2.9s7-1.3 7-2.9"/>',
  query: '<circle cx="10.9" cy="10.9" r="5.9"/><path d="M15.4 15.4l5 5"/>',
  link: '<path d="M10.4 13.6a4 4 0 005.7 0l2.5-2.5a4 4 0 00-5.7-5.7l-1.3 1.3"/><path d="M13.6 10.4a4 4 0 00-5.7 0l-2.5 2.5a4 4 0 005.7 5.7l1.3-1.3"/>',
  bars: '<path d="M4.2 20V11.4M9.3 20V4.6M14.7 20v-6.6M20 20V7.8"/>',
  shield: '<path d="M12 3.3l7.2 2.6v5.9c0 4.3-2.9 7.6-7.2 9.1-4.3-1.5-7.2-4.8-7.2-9.1V5.9z"/><path d="M9.1 11.9l2.2 2.2 4.2-4.4"/>',
  clock: '<circle cx="12" cy="12" r="8.1"/><path d="M12 7.5V12l3.2 2.1"/>',
  graph: '<circle cx="6.2" cy="7" r="2.3"/><circle cx="18" cy="9.6" r="2.3"/><circle cx="11" cy="18" r="2.3"/><path d="M8.4 8.2l7.4 1.1M7.8 9.2l2.5 6.6M16.4 11.5l-4 4.9"/>',
  quote: '<path d="M9.6 6.4C7 7.5 5.6 9.8 5.6 12.9v4.7h5V12H8.1c0-1.8.6-3.1 2.3-3.9zM18.6 6.4c-2.6 1.1-4 3.4-4 6.5v4.7h5V12h-2.5c0-1.8.6-3.1 2.3-3.9z" fill="currentColor" stroke="none"/>',
  sparkle: '<path d="M11.2 3.4l1.8 4.9 4.9 1.8-4.9 1.8-1.8 4.9-1.8-4.9L4.5 10l4.9-1.8z"/><path d="M18.4 15.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  monitor: '<path d="M4 19.4V4.8M4 19.4h16"/><path d="M7.2 15.4l3.9-3.9 3 2.5 3.6-5.2"/>'
};

const ICON_RULES = [
  [/spam|penalt|policy|violation|governance|compliance|manual action/, 'shield'],
  [/fresh|recrawl|updated|update|timeliness|decay/, 'clock'],
  [/render|javascript|html|script|stylesheet|hydration/, 'render'],
  [/crawl|robots|access|fetch|noindex|block|bandwidth|uptime/, 'crawl'],
  [/discover|sitemap|submit|indexnow|url/, 'discovery'],
  [/index|canonical|duplicate|consolidat|storage/, 'index'],
  [/query|search|intent|interpret|retriev|eligib|reformulat|rewrit/, 'query'],
  [/link|anchor|reference|internal/, 'link'],
  [/authority|trust|signal|rank|score|quality|relevance|selection|weight|entity/, 'bars'],
  [/graph|knowledge|semantic|relationship|taxonomy/, 'graph'],
  [/citation|quote|source|corrobor|extract|passage|evidence|reliab/, 'quote'],
  [/answer|synthesis|assemble|model|reason|present|snippet|generat/, 'sparkle'],
  [/monitor|measur|analytic|report|track|audit|review/, 'monitor']
];

function iconNameFor(text) {
  const haystack = String(text || '').toLowerCase();
  for (const [pattern, name] of ICON_RULES) if (pattern.test(haystack)) return name;
  return 'node';
}

function iconSvg(name) {
  return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" ' +
    'stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || ICONS.node) + '</svg>';
}

/* ---------- Markup ---------- */

function nodeMarkup(node, depth) {
  const children = node.children || [];
  const hasChildren = children.length > 0;
  const status = statusOf(node);
  const sources = (node.evidence || []).length;
  const primary = primaryCount(node);
  const id = esc(node.id);
  const summary = ' ' + STATUS_TEXT[status] +
    ' \u00b7 ' + (sources ? sources + ' source' + (sources === 1 ? '' : 's') : 'no source recorded') +
    (primary ? ', ' + primary + ' primary checked' : '') +
    (hasChildren ? ' \u00b7 ' + children.length + ' branch' + (children.length === 1 ? '' : 'es') : '');
  return (
    '<div class="branch" data-branch="' + id + '">' +
      '<div class="branch-head">' +
        '<button class="node node-l' + depth + ' node-3d" type="button" data-node="' + id + '" data-status="' + status + '"' +
          ' aria-pressed="false" title="' + esc(node.claim || node.name) + '">' +
          '<span class="glyph" aria-hidden="true">' + statusGlyph(status) + '</span>' +
          '<span class="node-name">' + esc(node.name) + '</span>' +
          '<span class="sr-only">' + esc(summary) + '</span>' +
        '</button>' +
        (hasChildren
          ? '<button class="node-toggle" type="button" data-toggle="' + id + '" aria-expanded="false"' +
              ' aria-label="' + esc('Show branches of ' + node.name) + '">' +
              '<span class="chev" aria-hidden="true">&#9656;</span>' +
            '</button>'
          : '') +
      '</div>' +
      (hasChildren
        ? '<div class="node-children" data-children="' + id + '">' +
            children.map((child) => nodeMarkup(child, depth + 1)).join('') +
          '</div>'
        : '') +
    '</div>'
  );
}

function categoryMarkup(category, position, total) {
  const status = categoryStatus(category);
  const flat = category.flatNodes;
  const confirmed = flat.filter((node) => statusOf(node) === 'confirmed').length;
  const index = String(position).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
  return (
    '<section class="category" data-category="' + esc(category.id) + '" data-status="' + status + '" aria-labelledby="cat-' + esc(category.id) + '">' +
      '<div class="primary node-3d" data-status="' + status + '" title="' + esc(category.summary || category.name) + '">' +
        '<span class="primary-icon" aria-hidden="true">' + iconSvg(iconNameFor(category.name + ' ' + (category.summary || ''))) + '</span>' +
        '<h2 class="primary-name" id="cat-' + esc(category.id) + '">' + esc(category.name) + '</h2>' +
        '<span class="status-mark" aria-hidden="true">' + statusGlyph(status) + '</span>' +
        '<span class="sr-only">' + esc(STATUS_TEXT[status] + ' \u00b7 ' + confirmed + ' of ' + flat.length + ' claims confirmed') + '</span>' +
      '</div>' +
      '<div class="branches">' + category.roots.map((node) => nodeMarkup(node, 2)).join('') + '</div>' +
      '<span class="category-index" aria-hidden="true">' + index + '</span>' +
    '</section>'
  );
}

function groupsFor(chain) {
  const byId = new Map(chain.categories.map((category) => [category.id, category]));
  const used = new Set();
  const groups = [];
  (chain.stages || []).forEach((stage) => {
    const members = (stage.categories || []).map((id) => byId.get(id)).filter(Boolean);
    if (!members.length) return;
    members.forEach((category) => used.add(category.id));
    groups.push({ id: stage.id, name: stage.name || '', categories: members });
  });
  const rest = chain.categories.filter((category) => !used.has(category.id));
  if (rest.length) groups.push({ id: 'ungrouped', name: '', categories: rest });
  return groups;
}

function stageMarkup(group, chain) {
  const total = chain.categories.length;
  const rail = group.name
    ? '<div class="stage-rail"><div class="rail-inner">' +
        '<span class="rail-label">' + esc(group.name) + '</span>' +
        '<span class="rail-bracket" aria-hidden="true"></span>' +
      '</div></div>'
    : '<div class="stage-rail" aria-hidden="true"></div>';
  const body = group.categories
    .map((category) => categoryMarkup(category, chain.categories.indexOf(category) + 1, total))
    .join('');
  return (
    '<section class="stage-group" data-stage-group="' + esc(group.id) + '"' +
      (group.name ? ' aria-label="' + esc(group.name) + '"' : '') + '>' +
      rail + '<div class="stage-body">' + body + '</div>' +
    '</section>'
  );
}

export function renderChainView(container, ctx) {
  view = {
    container, ctx, chain: ctx.chain, root: container,
    inner: null, svg: null, scroll: null,
    zoom: 1, filter: 'all', query: '',
    selectedId: null, relatedIds: new Set(), expanded: new Set(),
    frame: 0, ro: null, onResize: null
  };
  // A selection made in the previous chain must not dim the nodes of this one.
  container.classList.remove('has-selection');

  const chain = view.chain;
  const stats = chain.stats;
  const kindLabel = chain.kind === 'optimisation' ? 'Optimisation bridge' : 'Research chain';

  // Branches start expanded so the map shows the whole structure on first paint.
  chain.categories.forEach((category) => {
    category.flatNodes.forEach((node) => {
      if ((node.children || []).length) view.expanded.add(node.id);
    });
  });

  container.innerHTML =
    '<header class="chain-head">' +
      '<div class="chain-head-main">' +
        '<h1>' + esc(chain.name) + '</h1>' +
        '<p class="chain-tagline">' + esc(chain.tagline || '') + '</p>' +
        '<div class="chain-meta">' +
          '<span class="chip">' + esc(kindLabel) + '</span>' +
          '<span class="chip">' + chain.categories.length + ' categories</span>' +
          ((chain.stages || []).length ? '<span class="chip">' + chain.stages.length + ' stages</span>' : '') +
          '<span class="chip">Evidence reviewed ' + esc(chain.updated || 'not recorded') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="chain-progress" aria-label="Classification progress">' +
        '<div class="progress-item"><span class="progress-value">' + stats.total + '</span><span class="progress-label">Nodes</span></div>' +
        '<div class="progress-item"><span class="progress-value is-confirmed">' + stats.confirmed + '</span><span class="progress-label">Confirmed</span></div>' +
        '<div class="progress-item"><span class="progress-value is-suspected">' + stats.suspected + '</span><span class="progress-label">Suspected</span></div>' +
      '</div>' +
    '</header>' +
    '<div class="toolbar" role="toolbar" aria-label="Chain controls">' +
      '<div class="search-wrap">' +
        '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" stroke-width="2"></circle><path d="M16 16l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg>' +
        '<input class="search-input" type="search" data-search placeholder="Search names, claims and actions" aria-label="Search this chain">' +
      '</div>' +
      '<div class="seg" role="group" aria-label="Evidence filter">' +
        '<button class="seg-btn" type="button" data-filter="all" aria-pressed="true">All</button>' +
        '<button class="seg-btn" type="button" data-filter="confirmed" aria-pressed="false">Confirmed</button>' +
        '<button class="seg-btn" type="button" data-filter="suspected" aria-pressed="false">Suspected</button>' +
      '</div>' +
      '<div class="zoom" role="group" aria-label="Zoom">' +
        '<button class="zoom-btn" type="button" data-zoom="out" aria-label="Zoom out">&minus;</button>' +
        '<span class="zoom-value" data-zoom-value aria-live="polite">100%</span>' +
        '<button class="zoom-btn" type="button" data-zoom="in" aria-label="Zoom in">+</button>' +
        '<button class="zoom-btn" type="button" data-zoom="reset">Reset</button>' +
      '</div>' +
      '<button class="btn" type="button" data-action="expand"><span class="btn-long">Expand all</span><span class="btn-short">Expand</span></button>' +
      '<button class="btn" type="button" data-action="collapse"><span class="btn-long">Collapse all</span><span class="btn-short">Collapse</span></button>' +
      '<span class="filter-note" data-note role="status"></span>' +
    '</div>' +
    '<div class="stage-scroll" data-stage>' +
      '<div class="stage-inner">' +
        '<svg class="connectors" data-connectors aria-hidden="true" focusable="false"></svg>' +
        groupsFor(chain).map((group) => stageMarkup(group, chain)).join('') +
        '<div class="stage-empty" data-empty hidden><strong>No nodes match this filter</strong>Clear the search or switch the evidence filter to see nodes again.</div>' +
      '</div>' +
    '</div>';

  view.inner = container.querySelector('.stage-inner');
  view.svg = container.querySelector('[data-connectors]');
  view.scroll = container.querySelector('[data-stage]');

  container.addEventListener('click', onClick);
  container.addEventListener('input', onInput);
  container.addEventListener('keydown', onKeyDown);

  if (typeof ResizeObserver === 'function') {
    view.ro = new ResizeObserver(scheduleConnectors);
    view.ro.observe(view.inner);
  }
  view.onResize = () => scheduleConnectors();
  window.addEventListener('resize', view.onResize);

  applyFilter();

  if (ctx.selectedNodeId) api.select(ctx.selectedNodeId, { silent: true, scroll: true });
  return api;
}

/* ---------- Element lookups ---------- */

function branchEl(id) {
  return view ? view.root.querySelector('.branch[data-branch="' + id + '"]') : null;
}

function nodeEl(id) {
  return view ? view.root.querySelector('.node[data-node="' + id + '"]') : null;
}

function groupOf(id) {
  const branch = branchEl(id);
  return branch ? branch.querySelector(':scope > .node-children') : null;
}

function toggleButtonOf(branch) {
  return branch ? branch.querySelector(':scope > .branch-head > .node-toggle') : null;
}

/* ---------- Event handlers ---------- */

function onClick(event) {
  if (!view) return;

  const toggle = event.target.closest('[data-toggle]');
  if (toggle) {
    event.stopPropagation();
    toggleNode(toggle.getAttribute('data-toggle'));
    return;
  }

  const filterButton = event.target.closest('[data-filter]');
  if (filterButton) {
    setFilter(filterButton.getAttribute('data-filter'));
    return;
  }

  const zoomButton = event.target.closest('[data-zoom]');
  if (zoomButton) {
    const action = zoomButton.getAttribute('data-zoom');
    const index = ZOOMS.indexOf(view.zoom);
    if (action === 'in') setZoom(ZOOMS[Math.min(ZOOMS.length - 1, index + 1)]);
    else if (action === 'out') setZoom(ZOOMS[Math.max(0, index - 1)]);
    else setZoom(1);
    return;
  }

  const actionButton = event.target.closest('[data-action]');
  if (actionButton) {
    const expand = actionButton.getAttribute('data-action') === 'expand';
    view.root.querySelectorAll('.node-toggle').forEach((button) => {
      toggleNode(button.getAttribute('data-toggle'), expand);
    });
    return;
  }

  const node = event.target.closest('.node');
  if (node) {
    const nodeId = node.getAttribute('data-node');
    if (nodeId && view.selectedId === nodeId) clearSelection();
    else selectNode(nodeId);
  }
}

function onInput(event) {
  if (!view) return;
  if (!event.target.matches('[data-search]')) return;
  view.query = event.target.value;
  applyFilter();
}

function onKeyDown(event) {
  if (!view) return;
  if (event.key === 'Escape' && view.selectedId) clearSelection();
}

/* ---------- Filtering ---------- */

function setFilter(value) {
  if (!view) return;
  view.filter = value === 'confirmed' || value === 'suspected' ? value : 'all';
  view.root.querySelectorAll('[data-filter]').forEach((button) => {
    button.setAttribute('aria-pressed', button.getAttribute('data-filter') === view.filter ? 'true' : 'false');
  });
  applyFilter();
}

function nodeMatches(node, filter, query) {
  if (filter !== 'all' && statusOf(node) !== filter) return false;
  if (!query) return true;
  const haystack = [node.id, node.name, node.claim, node.explanation]
    .concat(node.recommendations || [], node.questions || [], node.limitations || [])
    .join(' ')
    .toLowerCase();
  return query.split(/\s+/).every((term) => haystack.indexOf(term) !== -1);
}

function updateSubtree(node, filter, query) {
  const el = nodeEl(node.id);
  const self = nodeMatches(node, filter, query);
  let matched = self ? 1 : 0;
  let total = 1;
  let descendantVisible = false;

  (node.children || []).forEach((child) => {
    const result = updateSubtree(child, filter, query);
    matched += result.matched;
    total += result.total;
    if (result.visible) descendantVisible = true;
  });

  const visible = self || descendantVisible;
  if (el) el.classList.toggle('is-filtered', !visible);
  const branch = el && el.parentElement ? el.parentElement.parentElement : null;
  if (branch && branch.classList.contains('branch')) branch.classList.toggle('is-filtered', !visible);
  return { self, matched, total, visible };
}

function applyFilter() {
  if (!view) return;
  const query = view.query.trim().toLowerCase();
  const filter = view.filter;
  const active = query.length > 0 || filter !== 'all';
  let matched = 0;
  let total = 0;

  view.chain.categories.forEach((category) => {
    const categoryEl = view.root.querySelector('.category[data-category="' + category.id + '"]');
    if (!categoryEl) return;
    let categoryVisible = false;
    category.roots.forEach((root) => {
      const result = updateSubtree(root, filter, query);
      matched += result.matched;
      total += result.total;
      if (result.visible) categoryVisible = true;
    });
    categoryEl.classList.toggle('is-empty', !categoryVisible);
  });

  view.root.querySelectorAll('.stage-group').forEach((group) => {
    const visible = !!group.querySelector('.category:not(.is-empty)');
    group.classList.toggle('is-empty', !visible);
  });

  view.root.querySelectorAll('.node-toggle').forEach((button) => {
    const id = button.getAttribute('data-toggle');
    const group = groupOf(id);
    if (!group) return;
    const open = active ? !!group.querySelector('.node:not(.is-filtered)') : view.expanded.has(id);
    group.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  const note = view.root.querySelector('[data-note]');
  if (note) {
    note.textContent = active
      ? 'Showing ' + matched + ' of ' + total + ' nodes'
      : total + ' nodes \u00b7 ' + view.chain.stats.confirmed + ' confirmed';
    // Phones only show the note while a search or filter is active; otherwise it repeats the progress stats.
    note.classList.toggle('is-active', active);
  }
  const empty = view.root.querySelector('[data-empty]');
  if (empty) empty.hidden = !(active && matched === 0);

  scheduleConnectors();
}

/* ---------- Selection, branches and related nodes ---------- */

function relatedIdsOf(node) {
  const ids = new Set();
  const add = (value) => { if (typeof value === 'string' && value) ids.add(value); };
  (node.related || []).forEach((ref) => add(typeof ref === 'string' ? ref : ref && (ref.id || ref.to)));
  (node.relations || []).forEach((rel) => add(rel && (rel.to || rel.id)));
  (node.links || []).forEach((link) => add(link && link.node));
  view.chain.nodesById.forEach((entry) => {
    const other = entry.node;
    const refs = [].concat(
      other.related || [],
      (other.relations || []).map((rel) => rel && (rel.to || rel.id)),
      (other.links || []).map((link) => link && link.node)
    );
    if (refs.indexOf(node.id) !== -1) ids.add(other.id);
  });
  ids.delete(node.id);
  return ids;
}

function setExpanded(branch, open) {
  const group = branch ? branch.querySelector(':scope > .node-children') : null;
  const node = branch ? branch.querySelector(':scope > .branch-head > .node') : null;
  if (!group || !node) return;
  group.classList.toggle('is-open', open);
  const button = toggleButtonOf(branch);
  if (button) button.setAttribute('aria-expanded', open ? 'true' : 'false');
  const id = node.getAttribute('data-node');
  if (open) view.expanded.add(id);
  else view.expanded.delete(id);
}

function revealNode(el) {
  if (!el) return;
  const owningBranch = el.parentElement ? el.parentElement.parentElement : null;
  let group = owningBranch ? owningBranch.closest('.node-children') : null;
  while (group) {
    const ownerBranch = group.parentElement;
    if (!ownerBranch) break;
    const owner = ownerBranch.querySelector(':scope > .branch-head > .node');
    if (!owner) break;
    group.classList.add('is-open');
    const button = toggleButtonOf(ownerBranch);
    if (button) button.setAttribute('aria-expanded', 'true');
    view.expanded.add(owner.getAttribute('data-node'));
    const up = ownerBranch.parentElement;
    group = up && up.classList.contains('node-children') ? up : null;
  }
}

function toggleNode(id, force) {
  if (!view) return;
  const branch = branchEl(id);
  if (!branch) return;
  const group = branch.querySelector(':scope > .node-children');
  if (!group) return;
  const open = typeof force === 'boolean' ? force : !group.classList.contains('is-open');
  setExpanded(branch, open);
  scheduleConnectors();
}

function selectNode(id, options) {
  if (!view) return;
  const opts = options || {};
  const entry = view.chain.nodesById.get(id);
  if (!entry) return;

  view.selectedId = id;
  view.relatedIds = relatedIdsOf(entry.node);
  view.root.classList.add('has-selection');

  view.root.querySelectorAll('.node').forEach((el) => {
    const nodeId = el.getAttribute('data-node');
    const selected = nodeId === id;
    el.setAttribute('aria-pressed', selected ? 'true' : 'false');
    el.classList.toggle('is-related', !selected && view.relatedIds.has(nodeId));
  });

  const el = nodeEl(id);
  revealNode(el);
  scheduleConnectors();

  if (opts.scroll && el && view.scroll) {
    const scroller = view.scroll;
    const rect = el.getBoundingClientRect();
    const frame = scroller.getBoundingClientRect();
    const top = scroller.scrollTop + (rect.top - frame.top) - scroller.clientHeight / 2 + rect.height / 2;
    scroller.scrollTo({ top: Math.max(0, top), behavior: opts.instant ? 'auto' : 'smooth' });
  }

  if (!opts.silent && typeof view.ctx.onSelect === 'function') {
    view.ctx.onSelect({ node: entry.node, category: entry.category, chainId: view.chain.id });
  }
}

// Clicking the selected node again (or pressing Escape) returns the panel to its empty state.
function clearSelection() {
  if (!view || !view.selectedId) return;
  view.selectedId = null;
  view.relatedIds = new Set();
  view.root.classList.remove('has-selection');
  view.root.querySelectorAll('.node').forEach((el) => {
    el.setAttribute('aria-pressed', 'false');
    el.classList.remove('is-related');
  });
  scheduleConnectors();
  if (typeof view.ctx.onSelect === 'function') view.ctx.onSelect(null);
}

/* ---------- Zoom and connectors ---------- */

function setZoom(value) {
  if (!view) return;
  const zoom = Math.min(ZOOMS[ZOOMS.length - 1], Math.max(ZOOMS[0], value));
  view.zoom = zoom;
  const inner = view.inner;
  inner.style.transform = 'scale(' + zoom + ')';
  inner.style.width = (100 / zoom) + '%';
  inner.style.marginBottom = ((zoom - 1) * inner.offsetHeight).toFixed(0) + 'px';
  const label = view.root.querySelector('[data-zoom-value]');
  if (label) label.textContent = Math.round(zoom * 100) + '%';
  scheduleConnectors();
}

function scheduleConnectors() {
  if (!view) return;
  if (view.frame) cancelAnimationFrame(view.frame);
  view.frame = requestAnimationFrame(drawConnectors);
}

// Synchronous redraw for callers that cannot wait a frame (tests, print, layout hand-offs).
function refreshConnectors() {
  if (!view) return;
  if (view.frame) cancelAnimationFrame(view.frame);
  view.frame = 0;
  drawConnectors();
}

function drawConnectors() {
  if (!view || !view.svg || !view.inner) return;
  view.frame = 0;
  const inner = view.inner;
  const svg = view.svg;
  const zoom = view.zoom || 1;
  const width = inner.offsetWidth;
  const height = inner.offsetHeight;
  svg.style.width = width + 'px';
  svg.style.height = height + 'px';
  svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);

  const base = inner.getBoundingClientRect();
  const box = (el) => {
    const rect = el.getBoundingClientRect();
    return {
      left: (rect.left - base.left) / zoom,
      top: (rect.top - base.top) / zoom,
      width: rect.width / zoom,
      height: rect.height / zoom,
      right: (rect.right - base.left) / zoom,
      bottom: (rect.bottom - base.top) / zoom
    };
  };

  // Extrusion depth is read from the CSS tokens so geometry follows the styling.
  const styles = getComputedStyle(inner);
  const token = (name, fallback) => parseFloat(styles.getPropertyValue(name)) || fallback;
  const depth1 = token('--depth-1', 13);
  const depth2 = token('--depth-2', 8);
  const depth3 = token('--depth-3', 5);
  const depthOf = (el) => (el.classList.contains('primary') ? depth1 : el.classList.contains('node-l2') ? depth2 : depth3);

  const round = (value) => value.toFixed(1);
  const selected = view.selectedId;
  const related = view.relatedIds;
  const parts = [];
  let sequence = 0;

  const push = (spec) => {
    const active = !!selected && (spec.a === selected || spec.b === selected);
    const near = !active && !!selected && (related.has(spec.a) || related.has(spec.b));
    const extra = active ? ' is-active' : near ? ' is-related' : selected ? ' is-dim' : '';
    const kind = spec.kind ? ' is-' + spec.kind : '';
    const cls = 'is-' + spec.status + kind + extra;
    const delay = '-' + ((sequence % 9) * 0.45).toFixed(2) + 's';
    sequence += 1;
    parts.push('<path class="conn-halo ' + cls + '" d="' + spec.d + '"></path>');
    parts.push('<path class="conn ' + cls + '" d="' + spec.d + '"></path>');
    parts.push('<path class="conn-flow ' + cls + '" d="' + spec.d + '" style="animation-delay:' + delay + '"></path>');
    parts.push('<circle class="conn-dot ' + cls + '" cx="' + round(spec.x1) + '" cy="' + round(spec.y1) + '" r="3.4"></circle>');
    parts.push('<circle class="conn-dot is-head ' + cls + '" cx="' + round(spec.x2) + '" cy="' + round(spec.y2) + '" r="4.4"></circle>');
    if (spec.arrow) parts.push('<path class="conn-arrow ' + cls + '" d="' + spec.arrow + '"></path>');
  };

  // Horizontal fan when there is room beside the block, vertical waterfall when stacked.
  const link = (x1, y1, x2, y2) => {
    const gap = x2 - x1;
    if (gap > 26) {
      const bend = Math.max(20, gap * 0.6);
      return 'M ' + round(x1) + ' ' + round(y1) +
        ' C ' + round(x1 + bend) + ' ' + round(y1) + ' ' + round(x2 - bend) + ' ' + round(y2) +
        ' ' + round(x2) + ' ' + round(y2);
    }
    const bend = Math.max(20, Math.abs(y2 - y1) * 0.5);
    return 'M ' + round(x1) + ' ' + round(y1) +
      ' C ' + round(x1) + ' ' + round(y1 + bend) + ' ' + round(x2) + ' ' + round(y2 - bend) +
      ' ' + round(x2) + ' ' + round(y2);
  };

  const toneOf = (el) => (el.getAttribute('data-status') === 'confirmed' ? 'ok' : 'susp');

  // Nearest visible ancestor to anchor a revealed child to when its parent is filtered out.
  const anchorOf = (node) => {
    let branch = node.parentElement ? node.parentElement.parentElement : null;
    while (branch) {
      const up = branch.parentElement;
      if (!up || up.classList.contains('branches')) break;
      const ownerBranch = up.parentElement;
      const owner = ownerBranch && ownerBranch.classList.contains('branch')
        ? ownerBranch.querySelector(':scope > .branch-head > .node')
        : null;
      if (!owner || owner.classList.contains('is-filtered')) {
        branch = ownerBranch;
        continue;
      }
      return owner;
    }
    return null;
  };

  let previous = null;
  view.root.querySelectorAll('.category:not(.is-empty)').forEach((categoryEl) => {
    const primary = categoryEl.querySelector('.primary');
    if (!primary) return;
    const p = box(primary);
    const depth = depthOf(primary);
    const categoryId = categoryEl.getAttribute('data-category');
    const tone = categoryEl.getAttribute('data-status') === 'confirmed' ? 'ok' : 'susp';
    const centreX = p.left + p.width / 2;
    const topY = p.top - depth;

    if (previous) {
      const x1 = previous.centreX;
      const y1 = previous.bottom + 2;
      const x2 = centreX;
      const y2 = topY - 2;
      const bend = Math.max(18, Math.abs(y2 - y1) * 0.6);
      push({
        d: 'M ' + round(x1) + ' ' + round(y1) +
          ' C ' + round(x1) + ' ' + round(y1 + bend) + ' ' + round(x2) + ' ' + round(y2 - bend) +
          ' ' + round(x2) + ' ' + round(y2),
        x1, y1: y1 - 1, x2, y2, status: tone, kind: 'step', a: previous.id, b: categoryId,
        arrow: 'M ' + round(x2 - 7) + ' ' + round(y2 - 11) + ' L ' + round(x2 + 7) + ' ' + round(y2 - 11) +
          ' L ' + round(x2) + ' ' + round(y2 + 3) + ' Z'
      });
    }

    const fanX = p.right + depth;
    const fanY = p.top + p.height / 2;
    categoryEl.querySelectorAll('.branches > .branch > .branch-head > .node:not(.is-filtered)').forEach((node) => {
      const b = box(node);
      const x2 = b.left - 4;
      const y2 = b.top + b.height / 2;
      push({
        d: link(fanX + 1, fanY, x2, y2), x1: fanX + 1, y1: fanY, x2, y2,
        status: toneOf(node), a: categoryId, b: node.getAttribute('data-node')
      });
    });

    previous = { id: categoryId, centreX, bottom: p.bottom };
  });

  view.root.querySelectorAll('.node-children.is-open').forEach((group) => {
    const ownerBranch = group.parentElement;
    const owner = ownerBranch ? ownerBranch.querySelector(':scope > .branch-head > .node') : null;
    if (!owner) return;
    let source = owner;
    if (owner.classList.contains('is-filtered')) {
      source = anchorOf(owner);
      if (!source) {
        const categoryEl = owner.closest('.category');
        source = categoryEl ? categoryEl.querySelector('.primary') : null;
      }
    }
    if (!source) return;
    const s = box(source);
    const x1 = s.left + 16;
    const y1 = s.bottom + depthOf(source) - 1;
    const sourceId = source.classList.contains('primary')
      ? source.closest('.category').getAttribute('data-category')
      : source.getAttribute('data-node');

    group.querySelectorAll(':scope > .branch > .branch-head > .node:not(.is-filtered)').forEach((child) => {
      const c = box(child);
      const x2 = c.left - 6;
      const y2 = c.top + c.height / 2;
      push({
        d: link(x1, y1, x2, y2), x1, y1, x2, y2,
        status: toneOf(child), a: sourceId, b: child.getAttribute('data-node')
      });
    });
  });

  svg.innerHTML = parts.join('');
}

/* ---------- Public API ---------- */

const api = {
  select(id, options) { selectNode(id, options); },
  clear() { clearSelection(); },
  refresh() { refreshConnectors(); },
  setZoom(value) { setZoom(value); },
  destroy() {
    if (!view) return;
    view.container.removeEventListener('click', onClick);
    view.container.removeEventListener('input', onInput);
    view.container.removeEventListener('keydown', onKeyDown);
    if (view.ro) view.ro.disconnect();
    if (view.onResize) window.removeEventListener('resize', view.onResize);
    if (view.frame) cancelAnimationFrame(view.frame);
    view = null;
  }
};
