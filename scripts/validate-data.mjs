// validate-data.mjs — offline integrity validator for the research data files.
// Checks structure, ID conventions, evidence discipline and cross-references.
// Run with: npm run validate
//
// This script never edits data. It reports problems and exits non-zero so a data
// change that breaks the contract cannot be committed unnoticed.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const CHAINS = [
  { id: 'google-seo', prefix: 'gseo', engine: 'google', kind: 'seo' },
  { id: 'bing-seo', prefix: 'bseo', engine: 'bing', kind: 'seo' },
  { id: 'google-aeo', prefix: 'gaeo', engine: 'google', kind: 'aeo' },
  { id: 'chatgpt-aeo', prefix: 'caeo', engine: 'openai', kind: 'aeo' },
  { id: 'claude-aeo', prefix: 'claeo', engine: 'anthropic', kind: 'aeo' },
  {
    id: 'master-optimisation',
    prefix: 'moc',
    engine: 'all',
    kind: 'optimisation',
    file: 'data/master-optimisation.json'
  }
];

const EVIDENCE_TYPES = [
  'official-documentation',
  'leak',
  'court-document',
  'research-paper',
  'patent',
  'controlled-experiment',
  'industry-observation'
];
const RELATION_TYPES = ['sequential', 'parallel', 'conditional', 'feedback'];
const NODE_STATUS = ['confirmed', 'suspected'];
const RESEARCH_STATUS = ['pending', 'under-review', 'ingested'];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const errors = [];
const warnings = [];
const err = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

function readJson(relPath) {
  const file = path.join(ROOT, relPath);
  if (!fs.existsSync(file)) {
    err(relPath + ': file is missing');
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    err(relPath + ': invalid JSON (' + error.message + ')');
    return null;
  }
}

const text = (value) => typeof value === 'string' && value.trim().length > 0;
const isoDate = (value) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

// Validates an array-of-strings field and returns the usable entries.
function stringList(label, owner, key, { min = 0 } = {}) {
  const value = owner[key];
  if (!Array.isArray(value)) {
    err(label + ': "' + key + '" must be an array of strings');
    return [];
  }
  const entries = [];
  value.forEach((entry, index) => {
    if (!text(entry)) err(label + ': ' + key + '[' + index + '] must be a non-empty string');
    else entries.push(entry);
  });
  if (entries.length < min) {
    err(label + ': "' + key + '" needs at least ' + min + ' entr' + (min === 1 ? 'y' : 'ies'));
  }
  return entries;
}

// ---------------------------------------------------------------- evidence

const evidenceDoc = readJson('data/evidence.json');
const evidence = new Map();
const usedEvidence = new Map();

if (evidenceDoc) {
  if (!Array.isArray(evidenceDoc.records)) {
    err('data/evidence.json: "records" must be an array');
  } else {
    evidenceDoc.records.forEach((record, index) => {
      const label = 'data/evidence.json records[' + index + '] (' + (record.id || 'no id') + ')';
      if (!text(record.id) || !/^ev-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(record.id)) {
        err(label + ': id must match ev-<slug>');
      } else if (evidence.has(record.id)) {
        err(label + ': duplicate evidence id');
      } else {
        evidence.set(record.id, record);
      }
      if (!EVIDENCE_TYPES.includes(record.type)) {
        err(label + ': type must be one of ' + EVIDENCE_TYPES.join(', '));
      }
      ['title', 'publisher', 'scope', 'notes'].forEach((key) => {
        if (!text(record[key])) err(label + ': "' + key + '" must be a non-empty string');
      });
      if (typeof record.url !== 'string' || !/^https:\/\/\S+$/.test(record.url)) {
        err(label + ': url must be an absolute https URL');
      }
      if (!isoDate(record.date)) err(label + ': date must be YYYY-MM-DD');
      if (typeof record.primaryChecked !== 'boolean') {
        err(label + ': primaryChecked must be true or false');
      }
    });
  }
  if (!isoDate(evidenceDoc.updated)) err('data/evidence.json: "updated" must be YYYY-MM-DD');
}

// ------------------------------------------------------------------ chains

const chains = new Map();
const globalNodes = new Map(); // node id -> chain id; node ids are globally unique

function collectNodes(spec, label, parentId, nodes, nodeIndex, pendingRelated) {
  if (!Array.isArray(nodes) || nodes.length === 0) {
    err(label + ': nodes must be a non-empty array');
    return;
  }
  nodes.forEach((node, index) => {
    const at = label + ' > ' + (text(node.id) ? node.id : 'node[' + index + ']');

    if (!text(node.id) || !SLUG.test(node.id)) {
      err(at + ': id must be a lowercase slug');
    } else {
      if (!node.id.startsWith(parentId + '-')) err(at + ': id must start with "' + parentId + '-"');
      if (nodeIndex.has(node.id)) err(at + ': duplicate node id in this chain');
      else if (globalNodes.has(node.id)) err(at + ': node id already used in ' + globalNodes.get(node.id));
      else {
        nodeIndex.set(node.id, node);
        globalNodes.set(node.id, spec.id);
      }
    }

    if (!text(node.name)) err(at + ': name is required');
    if (!NODE_STATUS.includes(node.status)) err(at + ': status must be confirmed or suspected');
    if (!text(node.claim)) err(at + ': claim is required');
    if (!text(node.explanation)) err(at + ': explanation is required');
    if (!isoDate(node.lastReviewed)) err(at + ': lastReviewed must be YYYY-MM-DD');

    const evidenceIds = stringList(at, node, 'evidence');
    evidenceIds.forEach((id) => {
      if (!evidence.has(id)) err(at + ': unknown evidence id "' + id + '"');
      else usedEvidence.set(id, (usedEvidence.get(id) || 0) + 1);
    });
    if (node.status === 'confirmed') {
      const checked = evidenceIds.filter((id) => evidence.get(id)?.primaryChecked === true);
      if (checked.length === 0) {
        err(at + ': confirmed node must cite at least one primaryChecked evidence record');
      }
    }

    const limitations = stringList(at, node, 'limitations');
    stringList(at, node, 'questions');
    stringList(at, node, 'recommendations');
    const related = stringList(at, node, 'related');
    if (node.status === 'confirmed' && limitations.length === 0) {
      warn(at + ': confirmed node states no limitations');
    }
    related.forEach((ref) => pendingRelated.push({ at, ref }));

    if (node.relations !== undefined) {
      if (!Array.isArray(node.relations)) {
        err(at + ': "relations" must be an array');
      } else {
        node.relations.forEach((relation, r) => {
          const where = at + ' relations[' + r + ']';
          if (!text(relation.to)) err(where + ': "to" is required');
          if (!RELATION_TYPES.includes(relation.type)) {
            err(where + ': type must be one of ' + RELATION_TYPES.join(', '));
          }
          if (relation.to === node.id) err(where + ': relation cannot point at its own node');
        });
      }
    }

    if (node.children !== undefined) {
      if (!Array.isArray(node.children)) err(at + ': "children" must be an array');
      else if (node.children.length) collectNodes(spec, at, node.id, node.children, nodeIndex, pendingRelated);
    }
  });
}

for (const spec of CHAINS) {
  const relPath = spec.file || 'data/chains/' + spec.id + '.json';
  const chain = readJson(relPath);
  if (!chain) continue;

  if (chain.id !== spec.id) err(relPath + ': id is "' + chain.id + '", expected "' + spec.id + '"');
  if (chain.prefix !== spec.prefix) err(relPath + ': prefix is "' + chain.prefix + '", expected "' + spec.prefix + '"');
  if (chain.engine !== spec.engine) err(relPath + ': engine is "' + chain.engine + '", expected "' + spec.engine + '"');
  if (chain.kind !== spec.kind) err(relPath + ': kind is "' + chain.kind + '", expected "' + spec.kind + '"');
  if (!text(chain.name)) err(relPath + ': name is required');
  if (!isoDate(chain.updated)) err(relPath + ': "updated" must be YYYY-MM-DD');

  const ctx = {
    spec,
    relPath,
    chain,
    nodeIndex: new Map(),
    pendingRelated: [],
    stats: { total: 0, confirmed: 0, categories: 0 }
  };
  chains.set(spec.id, ctx);

  if (!Array.isArray(chain.categories) || chain.categories.length === 0) {
    err(relPath + ': "categories" must be a non-empty array');
    continue;
  }

  const categoryIds = new Set();
  chain.categories.forEach((category, index) => {
    const label = relPath + ' ' + (text(category.id) ? category.id : 'categories[' + index + ']');
    if (!text(category.id) || !SLUG.test(category.id)) {
      err(label + ': category id must be a lowercase slug');
    } else {
      if (!category.id.startsWith(spec.prefix + '-')) {
        err(label + ': category id must start with "' + spec.prefix + '-"');
      }
      if (categoryIds.has(category.id)) err(label + ': duplicate category id');
      categoryIds.add(category.id);
    }
    if (!text(category.name)) err(label + ': category name is required');
    if (!text(category.summary)) err(label + ': category summary is required');
    ctx.stats.categories += 1;
    collectNodes(spec, label, category.id, category.nodes, ctx.nodeIndex, ctx.pendingRelated);
  });

  // "stages" is optional presentation metadata: it groups existing categories into
  // conceptual stages for the chain diagram. It never changes the research hierarchy.
  if (chain.stages !== undefined) {
    if (!Array.isArray(chain.stages)) {
      err(relPath + ': "stages" must be an array when present');
    } else {
      const stageIds = new Set();
      const stagedCategories = new Map();
      chain.stages.forEach((stage, index) => {
        const label = relPath + ' stages[' + index + '] (' + ((stage && stage.id) || 'no id') + ')';
        if (!text(stage && stage.id) || !SLUG.test(stage.id)) {
          err(label + ': stage id must be a lowercase slug');
        } else if (stageIds.has(stage.id)) {
          err(label + ': duplicate stage id');
        } else {
          stageIds.add(stage.id);
        }
        if (!text(stage.name)) err(label + ': stage name is required');
        if (!Array.isArray(stage.categories) || stage.categories.length === 0) {
          err(label + ': "categories" must be a non-empty array of category ids');
          return;
        }
        stage.categories.forEach((id) => {
          if (!categoryIds.has(id)) err(label + ': "' + id + '" is not a category in this chain');
          else if (stagedCategories.has(id)) err(label + ': "' + id + '" is already grouped in stage "' + stagedCategories.get(id) + '"');
          else stagedCategories.set(id, stage.id);
        });
      });
      ctx.stats.stages = stageIds.size;
    }
  }
}

// -------------------------------------------------------- cross references

let totalNodes = 0;
let totalConfirmed = 0;
let totalCategories = 0;

for (const ctx of chains.values()) {
  const { spec, relPath, nodeIndex } = ctx;

  for (const { at, ref } of ctx.pendingRelated) {
    if (!nodeIndex.has(ref)) err(at + ': related node "' + ref + '" is not in ' + spec.id);
  }

  for (const node of nodeIndex.values()) {
    const at = relPath + ' ' + node.id;
    totalNodes += 1;
    if (node.status === 'confirmed') {
      totalConfirmed += 1;
      ctx.stats.confirmed += 1;
    }
    ctx.stats.total += 1;

    (node.relations || []).forEach((relation, r) => {
      if (text(relation.to) && !nodeIndex.has(relation.to)) {
        err(at + ' relations[' + r + ']: "' + relation.to + '" is not a node in ' + spec.id);
      }
    });

    if (spec.kind !== 'optimisation') {
      if (node.links !== undefined) err(at + ': "links" belongs to the optimisation chain only');
      continue;
    }
    if (!Array.isArray(node.links)) {
      err(at + ': optimisation action needs a "links" array of engine nodes');
      continue;
    }
    if (node.links.length === 0) warn(at + ': optimisation action links to no engine node');
    node.links.forEach((link, l) => {
      const where = at + ' links[' + l + ']';
      if (!text(link.chain) || !text(link.node)) {
        err(where + ': needs "chain" and "node"');
        return;
      }
      if (link.chain === spec.id) {
        err(where + ': links must point at engine chains, not ' + spec.id);
        return;
      }
      const target = chains.get(link.chain);
      if (!target) err(where + ': unknown chain "' + link.chain + '"');
      else if (!target.nodeIndex.has(link.node)) err(where + ': "' + link.node + '" is not a node in ' + link.chain);
    });
  }
  totalCategories += ctx.stats.categories;
}

// --------------------------------------------------------- research register

const registerDoc = readJson('data/research/research-register.json');
let registerCount = 0;

if (registerDoc) {
  const label = 'data/research/research-register.json';
  if (!Number.isInteger(registerDoc.version)) err(label + ': "version" must be an integer');
  if (!isoDate(registerDoc.updated)) err(label + ': "updated" must be YYYY-MM-DD');
  if (!text(registerDoc.description)) err(label + ': "description" must be a non-empty string');
  if (!Array.isArray(registerDoc.records)) {
    err(label + ': "records" must be an array');
  } else {
    registerCount = registerDoc.records.length;
    const seen = new Set();
    registerDoc.records.forEach((record, index) => {
      const at = label + ' records[' + index + '] (' + (record.id || 'no id') + ')';
      if (!text(record.id) || !/^RES-\d{4}$/.test(record.id)) err(at + ': id must match RES-0001');
      else if (seen.has(record.id)) err(at + ': duplicate research id');
      else seen.add(record.id);
      if (!text(record.title)) err(at + ': title is required');
      if (typeof record.url !== 'string' || !/^https?:\/\/\S+$/.test(record.url)) {
        err(at + ': url must be an absolute http(s) URL');
      }
      if (!RESEARCH_STATUS.includes(record.status)) {
        err(at + ': status must be one of ' + RESEARCH_STATUS.join(', '));
      }
      if (!isoDate(record.addedAt)) err(at + ': addedAt must be YYYY-MM-DD');
      if (!Array.isArray(record.engines)) err(at + ': "engines" must be an array');
      stringList(at, record, 'nodeIds').forEach((id) => {
        if (!globalNodes.has(id)) err(at + ': nodeIds entry "' + id + '" is not a known node');
      });
    });
    if (registerCount === 0) warn(label + ': no repository-backed research ingested yet');
  }
}

for (const id of evidence.keys()) {
  if (!usedEvidence.has(id)) warn('data/evidence.json: "' + id + '" is not cited by any node');
}

// -------------------------------------------------------------------- report

const primaryChecked = [...evidence.values()].filter((record) => record.primaryChecked === true).length;

console.log('Search Marketing Chain - data validation');
console.log('');
for (const [chainId, ctx] of chains) {
  console.log(
    '  ' + chainId.padEnd(20) +
    String(ctx.stats.total).padStart(4) + ' nodes' +
    String(ctx.stats.confirmed).padStart(4) + ' confirmed' +
    String(ctx.stats.categories).padStart(4) + ' categories'
  );
}
console.log('');
console.log(
  '  ' + chains.size + ' chains, ' + totalCategories + ' categories, ' + totalNodes + ' nodes (' +
  totalConfirmed + ' confirmed, ' + (totalNodes - totalConfirmed) + ' suspected)'
);
console.log('  ' + evidence.size + ' evidence records (' + primaryChecked + ' primary-checked)');
console.log('  ' + registerCount + ' ingested research record(s) in the repository register');
console.log('');

if (warnings.length) {
  console.log(warnings.length + ' warning(s):');
  warnings.forEach((warning) => console.log('  - ' + warning));
  console.log('');
}

if (errors.length) {
  console.log(errors.length + ' error(s):');
  errors.forEach((error) => console.log('  - ' + error));
  console.log('');
  console.log('FAIL - the data files do not satisfy the contract.');
  process.exit(1);
}

console.log('PASS - ' + totalNodes + ' nodes across ' + chains.size + ' chains, 0 errors.');


