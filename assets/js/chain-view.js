// chain-view.js — renders one interactive chain: waterfall stage, 3D platforms,
// extruded node cards, animated SVG connectors, filtering, zoom and selection.

import { state } from './data.js';

const ZOOMS = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3];
const STATUS_TEXT = { confirmed: 'Confirmed', suspected: 'Suspected' };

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

function primaryCount(node) {
  return (node.evidence || []).filter((id) => {
    const record = state.evidence.get(id);
    return record && record.primaryChecked;
  }).length;
}

function nodeMarkup(node, depth) {
  const children = node.children || [];
  const hasChildren = children.length > 0;
  const status = statusOf(node);
  const sources = (node.evidence || []).length;
  const primary = primaryCount(node);
  const links = (node.links || []).length;
  return (
    '<div class="node' + (depth ? ' node-child' : '') + '" data-node="' + esc(node.id) + '" data-status="' + status + '"' +
    ' role="button" tabindex="0" aria-pressed="false"' + (hasChildren ? ' aria-expanded="false"' : '') + '>' +
      '<div class="node-top">' +
        '<span class="badge badge-' + status + '">' + STATUS_TEXT[status] + '</span>' +
        '<span class="node-name">' + esc(node.name) + '</span>' +
      '</div>' +
      '<p class="node-claim">' + esc(node.claim) + '</p>' +
      '<div class="node-foot">' +
        '<span class="badge badge-evidence">' + (sources ? sources + ' source' + (sources === 1 ? '' : 's') : 'No source recorded') + '</span>' +
        (primary ? '<span class="badge badge-evidence">' + primary + ' primary checked</span>' : '') +
        (links ? '<span class="badge badge-evidence">' + links + ' linked node' + (links === 1 ? '' : 's') + '</span>' : '') +
      '</div>' +
      (hasChildren
        ? '<button class="node-toggle" type="button" data-toggle="' + esc(node.id) + '" aria-expanded="false">' +
            '<span class="node-chevron" aria-hidden="true">&#9656;</span>' + children.length + ' branch' + (children.length === 1 ? '' : 'es') +
          '</button>' +
          '<div class="node-children" data-children="' + esc(node.id) + '">' +
            children.map((child) => nodeMarkup(child, depth + 1)).join('') +
          '</div>'
        : '') +
    '</div>'
  );
}

function categoryMarkup(category, index) {
  const flat = category.flatNodes;
  const confirmed = flat.filter((node) => statusOf(node) === 'confirmed').length;
  const categories = view.chain.categories;
  const position = String(index + 1).padStart(2, '0') + ' / ' + String(categories.length).padStart(2, '0');
  return (
    '<section class="category" data-category="' + esc(category.id) + '" aria-labelledby="cat-' + esc(category.id) + '">' +
      '<header class="platform">' +
        '<span class="platform-index">' + position + '</span>' +
        '<div class="platform-body">' +
          '<h2 id="cat-' + esc(category.id) + '">' + esc(category.name) + '</h2>' +
          '<p class="platform-summary">' + esc(category.summary || '') + '</p>' +
        '</div>' +
        '<div class="platform-stats">' +
          '<span class="platform-stat">' + flat.length + ' node' + (flat.length === 1 ? '' : 's') + '</span>' +
          (confirmed ? '<span class="platform-stat is-confirmed">' + confirmed + ' confirmed</span>' : '') +
        '</div>' +
      '</header>' +
      '<div class="deck" data-deck="' + esc(category.id) + '">' +
        '<div class="nodes">' + category.roots.map((node) => nodeMarkup(node, 0)).join('') + '</div>' +
      '</div>' +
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

  const chain = view.chain;
  const stats = chain.stats;
  const kindLabel = chain.kind === 'optimisation' ? 'Optimisation bridge' : 'Research chain';

  container.innerHTML =
    '<header class="chain-head">' +
      '<div class="chain-head-main">' +
        '<h1>' + esc(chain.name) + '</h1>' +
        '<p class="chain-tagline">' + esc(chain.tagline || '') + '</p>' +
        '<div class="chain-meta">' +
          '<span class="chip">' + esc(kindLabel) + '</span>' +
          '<span class="chip">' + chain.categories.length + ' categories</span>' +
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
      '<button class="btn" type="button" data-action="expand">Expand all</button>' +
      '<button class="btn" type="button" data-action="collapse">Collapse all</button>' +
      '<span class="filter-note" data-note role="status"></span>' +
    '</div>' +
    '<div class="stage-scroll" data-stage>' +
      '<div class="stage-inner">' +
        '<svg class="connectors" data-connectors aria-hidden="true" focusable="false"></svg>' +
        chain.categories.map(categoryMarkup).join('') +
        '<div class="stage-empty" data-empty hidden><strong>No nodes match this filter</strong>Clear the search or switch the evidence filter to see nodes again.</div>' +
      '</div>' +
    '</div>';

  view.inner = container.querySelector('.stage-inner');
  view.svg = container.querySelector('[data-connectors]');
  view.scroll = container.querySelector('[data-stage]');

  container.addEventListener('click', onClick);
  container.addEventListener('keydown', onKeydown);
  container.addEventListener('input', onInput);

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

/* ---------- Event handlers ---------- */

function nodeEl(id) {
  return view ? view.root.querySelector('.node[data-node="' + id + '"]') : null;
}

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
    view.root.querySelectorAll('.node[aria-expanded]').forEach((el) => {
      toggleNode(el.getAttribute('data-node'), expand);
    });
    return;
  }

  const node = event.target.closest('.node');
  if (node) selectNode(node.getAttribute('data-node'));
}

function onKeydown(event) {
  if (!view) return;
  if (event.key !== 'Enter' && event.key !== ' ') return;
  if (event.target.closest('button, input, textarea, select, a')) return;
  const node = event.target.closest('.node');
  if (!node) return;
  event.preventDefault();
  selectNode(node.getAttribute('data-node'));
}

function onInput(event) {
  if (!view) return;
  if (!event.target.matches('[data-search]')) return;
  view.query = event.target.value;
  applyFilter();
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

  view.root.querySelectorAll('.node[aria-expanded]').forEach((el) => {
    const id = el.getAttribute('data-node');
    const group = el.querySelector(':scope > .node-children');
    if (!group) return;
    const open = active ? !!group.querySelector('.node:not(.is-filtered)') : view.expanded.has(id);
    group.classList.toggle('is-open', open);
    el.setAttribute('aria-expanded', open ? 'true' : 'false');
    const button = el.querySelector(':scope > .node-toggle');
    if (button) button.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  const note = view.root.querySelector('[data-note]');
  if (note) {
    note.textContent = active
      ? 'Showing ' + matched + ' of ' + total + ' nodes'
      : total + ' nodes · ' + view.chain.stats.confirmed + ' confirmed';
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

function revealNode(el) {
  if (!el) return;
  let group = el.closest('.node-children');
  while (group) {
    group.classList.add('is-open');
    const owner = group.parentElement.closest('.node');
    if (!owner) break;
    owner.setAttribute('aria-expanded', 'true');
    view.expanded.add(owner.getAttribute('data-node'));
    const button = owner.querySelector(':scope > .node-toggle');
    if (button) button.setAttribute('aria-expanded', 'true');
    group = owner.parentElement.closest('.node-children');
  }
}

function toggleNode(id, force) {
  if (!view) return;
  const el = nodeEl(id);
  if (!el) return;
  const group = el.querySelector(':scope > .node-children');
  if (!group) return;
  const open = typeof force === 'boolean' ? force : !group.classList.contains('is-open');
  group.classList.toggle('is-open', open);
  el.setAttribute('aria-expanded', open ? 'true' : 'false');
  const button = el.querySelector(':scope > .node-toggle');
  if (button) button.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) view.expanded.add(id);
  else view.expanded.delete(id);
  scheduleConnectors();
}

function selectNode(id, options) {
  if (!view) return;
  const opts = options || {};
  const entry = view.chain.nodesById.get(id);
  if (!entry) return;

  view.selectedId = id;
  view.relatedIds = relatedIdsOf(entry.node);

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
      height: rect.height / zoom
    };
  };

  const paths = [];
  let index = 0;
  const push = (d, related) => {
    const cls = related ? ' is-related' : '';
    paths.push('<path class="conn' + cls + '" d="' + d + '"></path>');
    paths.push('<path class="conn-flow' + cls + '" d="' + d + '" style="animation-delay:-' + ((index % 7) * 0.5).toFixed(1) + 's"></path>');
    index += 1;
  };
  const waterfall = (x1, y1, x2, y2) => {
    const bend = Math.max(18, Math.abs(y2 - y1) * 0.5);
    return 'M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
      ' C ' + x1.toFixed(1) + ' ' + (y1 + bend).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + (y2 - bend).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
  };
  const stub = (x1, x2, y) => {
    const mid = Math.max(8, (x2 - x1) / 2);
    return 'M ' + x1.toFixed(1) + ' ' + y.toFixed(1) + ' C ' + (x1 + mid).toFixed(1) + ' ' + y.toFixed(1) + ' ' + (x2 - mid * 0.4).toFixed(1) + ' ' + y.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y.toFixed(1);
  };

  let previousDeck = null;
  Array.from(view.root.querySelectorAll('.category:not(.is-empty)')).forEach((categoryEl) => {
    const platform = categoryEl.querySelector('.platform');
    if (previousDeck && platform) {
      const from = box(previousDeck);
      const to = box(platform);
      push(waterfall(from.left + from.width / 2, from.top + from.height, to.left + to.width / 2, to.top), false);
    }
    previousDeck = categoryEl.querySelector('.deck');
  });

  view.root.querySelectorAll('.node-children.is-open').forEach((group) => {
    const children = Array.from(group.children).filter((child) => child.classList.contains('node') && !child.classList.contains('is-filtered'));
    if (!children.length) return;
    const groupBox = box(group);
    children.forEach((child) => {
      const childBox = box(child);
      const related = view.relatedIds.has(child.getAttribute('data-node'));
      push(stub(groupBox.left, childBox.left - 2, childBox.top + Math.min(childBox.height / 2, 26)), related);
    });
  });

  svg.innerHTML = paths.join('');
}

/* ---------- Public API ---------- */

const api = {
  select(id, options) { selectNode(id, options); },
  setZoom(value) { setZoom(value); },
  destroy() {
    if (!view) return;
    view.container.removeEventListener('click', onClick);
    view.container.removeEventListener('keydown', onKeydown);
    view.container.removeEventListener('input', onInput);
    if (view.ro) view.ro.disconnect();
    if (view.onResize) window.removeEventListener('resize', view.onResize);
    if (view.frame) cancelAnimationFrame(view.frame);
    view = null;
  }
};




