// validate-data.mjs — offline integrity validator for the research data files.
// Checks structure, ID conventions, evidence discipline and cross-references.
// Run with: npm run validate
//
// This script never edits data. It reports problems and exits non-zero so a data
// change that breaks the contract cannot be committed unnoticed.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MODULE_SCHEMA,
  MODULE_ID,
  INTEGRATION_ID,
  MODULE_MATURITY,
  OPERATIONAL_MATURITY,
  INTEGRATION_STATES,
  INTEGRATION_GROUPS,
  IMPLEMENTATION_MODES,
  MODULE_IDENTITY_FIELDS,
  FORBIDDEN_FIELDS,
  dependencyProblems,
  planModules
} from '../assets/js/module-rules.js';
// M11: the change vocabulary lives once in assets/js/change-rules.js; the adapter registry is held to it.
import {
  CHANGE_KINDS as IMPLEMENTATION_KINDS,
  RISK_LEVELS as IMPLEMENTATION_RISKS
} from '../assets/js/change-rules.js';
import {
  WEBSITE_SCHEMA,
  CONNECTOR_SCHEMA,
  WEBSITE_ID,
  PORTFOLIO_ID,
  CONNECTOR_ID,
  DOMAIN,
  CREDENTIAL_KEY,
  CMS_PLATFORMS,
  COMMERCE_PLATFORMS,
  WEBSITE_TYPES,
  OBJECTIVES,
  ENGINES,
  PORTFOLIO_KINDS,
  CONNECTION_STATES,
  FAILED_CONNECTION_STATES,
  CREDENTIAL_STATES,
  CONNECTOR_KINDS,
  CONNECTOR_TEST_STATUS,
  ACCESS_MODES,
  PERSISTENCE_TIERS,
  CONNECTOR_PLATFORMS,
  WEBSITE_IDENTITY_FIELDS,
  CONNECTION_KEYS,
  HISTORY_KEYS,
  HISTORY_KINDS,
  normaliseDomain,
  isSyntheticDomain,
  connectorsForWebsite
} from '../assets/js/website-rules.js';
import { validateAuditDemo, auditDemoStats } from './validate-audit-demo.mjs';
import {
  AUDIT_DEMO_SCHEMA,
  ENGINE_VERSION,
  CHECKS,
  FINDING_STATUSES,
  TASK_STATUSES,
  SEVERITIES,
  TASK_ID,
  checkCoverage,
  checkIndex,
  findingSummary,
  priorityOf,
  taskSummary
} from '../assets/js/audit-rules.js';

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
// SMC Research Papers (M5.3): the template file every paper record is written against.
const PAPER_TEMPLATES = 'data/research/smc-paper-templates.json';
const TEMPLATE_SCHEMA = 'smc.paper-templates.v1';
const paperTemplates = new Map();
// Section ids are snake_case (question, open_questions) and are used as the answer key and the
// form field name, so they are lowercase letters, digits and single underscores.
const SECTION_ID = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;
const words = (value) => String(value || '').trim().split(/\s+/).filter(Boolean).length;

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

// --------------------------------------------------------- source registry

const SOURCE_STATUS = ['connected', 'blocked', 'not-configured', 'manual', 'disconnected', 'error'];
const ROBOTS_POLICY = ['allowed', 'disallowed', 'unknown', 'not-applicable'];
const COLLECTION_METHOD = ['http-json', 'http-rss', 'http-html', 'http-xml', 'document-page', 'owner-submitted', 'none'];
const COLLECTION_FREQUENCY = ['continuous', 'daily', 'weekly', 'manual', 'none'];
const SOURCE_ACCESS = ['public', 'registration-required'];
const SUBMISSION = ['collector', 'watchlist', 'owner'];
const STORAGE = ['repository', 'browser-local'];
const MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const RUN_OUTCOME = ['connected', 'blocked', 'disconnected', 'error', 'check-only'];

const isMoment = (value) => typeof value === 'string' && MOMENT.test(value) && !Number.isNaN(Date.parse(value));
const isUrl = (value) => typeof value === 'string' && /^https:\/\/\S+$/.test(value);

const registryDoc = readJson('data/research/sources.json');
const sourceIndex = new Map();
const repoIndex = new Map();
const registryStats = { sources: 0, byStatus: {}, repositories: 0, records: 0, unreviewed: 0 };

if (registryDoc) {
  const regLabel = 'data/research/sources.json';
  if (!Number.isInteger(registryDoc.version)) err(regLabel + ': "version" must be an integer');
  if (!isoDate(registryDoc.updated)) err(regLabel + ': "updated" must be YYYY-MM-DD');
  if (!text(registryDoc.description)) err(regLabel + ': "description" must be a non-empty string');

  const repositories = Array.isArray(registryDoc.repositories) ? registryDoc.repositories : [];
  if (!repositories.length) err(regLabel + ': "repositories" must be a non-empty array');

  repositories.forEach((repo, index) => {
    const at = regLabel + ' repositories[' + index + '] (' + ((repo && repo.id) || 'no id') + ')';
    if (!text(repo.id) || !SLUG.test(repo.id)) err(at + ': id must be a lowercase slug');
    else if (repoIndex.has(repo.id)) err(at + ': duplicate repository id');
    else repoIndex.set(repo.id, repo);

    ['name', 'tagline', 'description'].forEach((key) => {
      if (!text(repo[key])) err(at + ': "' + key + '" must be a non-empty string');
    });
    if (!text(repo.dest) || !SLUG.test(repo.dest)) err(at + ': dest must be a lowercase slug');
    if (!STORAGE.includes(repo.storage)) err(at + ': storage must be one of ' + STORAGE.join(', '));
    if (!SUBMISSION.includes(repo.submission)) err(at + ': submission must be one of ' + SUBMISSION.join(', '));

    const kindsList = Array.isArray(repo.kinds) ? repo.kinds : [];
    if (repo.kinds !== undefined && !Array.isArray(repo.kinds)) err(at + ': "kinds" must be an array when present');
    if (repo.storage === 'repository' && kindsList.length === 0) {
      err(at + ': a repository-stored chain needs at least one record kind');
    }
    kindsList.forEach((kind) => {
      if (!text(kind) || !SLUG.test(kind)) err(at + ': kind "' + kind + '" must be a lowercase slug');
    });

    if (repo.storage === 'repository') {
      if (!text(repo.recordPrefix)) err(at + ': a repository-stored chain needs a recordPrefix');
      if (!text(repo.recordsFile)) err(at + ': a repository-stored chain needs a recordsFile');
      else if (!repo.recordsFile.startsWith('data/research/')) err(at + ': recordsFile must live in data/research/');
    } else if (repo.recordsFile !== null && repo.recordsFile !== undefined) {
      err(at + ': a browser-local chain must not declare a recordsFile');
    }
    if (repo.submission === 'collector' && !text(repo.recordsFile)) {
      err(at + ': submission "collector" needs a recordsFile');
    }
    // A repository that ships paper templates is the SMC Research Papers repository: the
    // template file is validated below and every paper record is checked against it.
    if (repo.templatesFile !== undefined && repo.templatesFile !== null) {
      if (!text(repo.templatesFile) || repo.templatesFile !== PAPER_TEMPLATES) {
        err(at + ': templatesFile must be "' + PAPER_TEMPLATES + '"');
      }
      if (!kindsList.includes('paper')) err(at + ': only a repository holding "paper" records may declare templatesFile');
    }
  });

  const sources = Array.isArray(registryDoc.sources) ? registryDoc.sources : [];
  if (!sources.length) err(regLabel + ': "sources" must be a non-empty array');

  registryStats.repositories = repoIndex.size;

  sources.forEach((source, index) => {
    const at = regLabel + ' sources[' + index + '] (' + ((source && source.id) || 'no id') + ')';
    if (!text(source.id) || !/^src-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(source.id)) err(at + ': id must match src-<slug>');
    else if (sourceIndex.has(source.id)) err(at + ': duplicate source id');
    else sourceIndex.set(source.id, source);

    ['name', 'publisher', 'notes'].forEach((key) => {
      if (!text(source[key])) err(at + ': "' + key + '" must be a non-empty string');
    });
    if (!repoIndex.has(source.repository)) err(at + ': repository "' + source.repository + '" is not registered');
    if (!isUrl(source.url)) err(at + ': url must be an absolute https URL');
    if (source.homepage !== undefined && !isUrl(source.homepage)) err(at + ': homepage must be an absolute https URL');
    if (!COLLECTION_METHOD.includes(source.collectionMethod)) {
      err(at + ': collectionMethod must be one of ' + COLLECTION_METHOD.join(', '));
    }
    if (!COLLECTION_FREQUENCY.includes(source.collectionFrequency)) {
      err(at + ': collectionFrequency must be one of ' + COLLECTION_FREQUENCY.join(', '));
    }
    if (!SOURCE_ACCESS.includes(source.access)) err(at + ': access must be one of ' + SOURCE_ACCESS.join(', '));
    if (!ROBOTS_POLICY.includes(source.robotsPolicy)) {
      err(at + ': robotsPolicy must be one of ' + ROBOTS_POLICY.join(', '));
    }
    if (!SOURCE_STATUS.includes(source.connectionStatus)) {
      err(at + ': connectionStatus must be one of ' + SOURCE_STATUS.join(', '));
    }
    if (typeof source.automated !== 'boolean') err(at + ': automated must be true or false');
    if (source.automated === true && !text(source.parser)) err(at + ': an automated source must name its parser');
    if (!Number.isInteger(source.discoveredRecords) || source.discoveredRecords < 0) {
      err(at + ': discoveredRecords must be a non-negative integer');
    }
    ['lastAttemptedCheck', 'lastSuccessfulCheck'].forEach((key) => {
      const value = source[key];
      if (value !== null && value !== undefined && !isMoment(value)) {
        err(at + ': ' + key + ' must be an ISO UTC timestamp or null');
      }
    });
    const reasons = stringList(at, source, 'errors');
    stringList(at, source, 'limitations');

    // Connection status is a measured claim, so it must match what the record says was measured.
    if (source.connectionStatus === 'connected') {
      if (!isMoment(source.lastSuccessfulCheck)) err(at + ': "connected" requires a lastSuccessfulCheck timestamp');
      if (source.robotsPolicy === 'disallowed') err(at + ': "connected" cannot be claimed while robotsPolicy is disallowed');
      if (source.discoveredRecords === 0) err(at + ': "connected" requires at least one discovered record');
    }
    if ((source.connectionStatus === 'blocked' || source.connectionStatus === 'not-configured') && reasons.length === 0) {
      err(at + ': "' + source.connectionStatus + '" must record the reason in "errors"');
    }
    // A failed run (M5.2): the collector writes "error" when a source that used to answer
    // stops answering and "disconnected" when it never has. Both are measured failures, so
    // they need their recorded reason just as a blocked source does, and neither may claim a
    // currently successful check.
    if ((source.connectionStatus === 'error' || source.connectionStatus === 'disconnected') && reasons.length === 0) {
      err(at + ': "' + source.connectionStatus + '" must record the failure in "errors"');
    }
    if (source.connectionStatus === 'error' || source.connectionStatus === 'disconnected') {
      if (source.lastSuccessfulCheck && !isMoment(source.lastSuccessfulCheck)) {
        err(at + ': lastSuccessfulCheck must be the last successful check before the failure');
      }
      if (Number(source.consecutiveFailures) === 0) {
        err(at + ': "' + source.connectionStatus + '" requires consecutiveFailures of at least 1');
      }
      if (source.lastRunOutcome !== undefined && source.lastRunOutcome === 'connected') {
        err(at + ': lastRunOutcome "connected" contradicts connectionStatus "' + source.connectionStatus + '"');
      }
    }
    // "error" (a source that worked before) needs a past successful check to point back to.
    if (source.connectionStatus === 'error' && !isMoment(source.lastSuccessfulCheck)) {
      err(at + ': "error" requires the lastSuccessfulCheck it failed after');
    }
    if (source.connectionStatus !== 'connected' && source.lastSuccessfulCheck) {
      const failedAfterSuccess = source.connectionStatus === 'error' || source.connectionStatus === 'disconnected';
      if (!failedAfterSuccess) {
        err(at + ': lastSuccessfulCheck is set but connectionStatus is "' + source.connectionStatus + '"');
      }
    }

    // Collector health (M5.1): what the last attempted run did, written by
    // scripts/collect-sources.mjs. It never replaces the measured connectionStatus.
    if (source.lastRunOutcome !== undefined && !RUN_OUTCOME.includes(source.lastRunOutcome)) {
      err(at + ': lastRunOutcome must be one of ' + RUN_OUTCOME.join(', '));
    }
    if (source.lastRunRecords !== undefined && (!Number.isInteger(source.lastRunRecords) || source.lastRunRecords < 0)) {
      err(at + ': lastRunRecords must be a non-negative integer');
    }
    if (
      source.consecutiveFailures !== undefined &&
      (!Number.isInteger(source.consecutiveFailures) || source.consecutiveFailures < 0)
    ) {
      err(at + ': consecutiveFailures must be a non-negative integer');
    }
    if (source.lastRunOutcome !== undefined && source.lastRunOutcome !== 'check-only' && source.automated !== true) {
      err(at + ': only an automated source records lastRunOutcome "' + source.lastRunOutcome + '"');
    }
    if (source.connectionStatus === 'connected' && Number(source.consecutiveFailures) > 0) {
      err(at + ': consecutiveFailures must be 0 while connectionStatus is "connected"');
    }
    if (source.lastRunOutcome === 'connected' && source.connectionStatus !== 'connected') {
      err(at + ': lastRunOutcome "connected" contradicts connectionStatus "' + source.connectionStatus + '"');
    }

    // Watch list and discovery (M5.2): a document-page source lists the publication numbers it
    // watches and may declare an assignee-filtered discovery rule over the forward references
    // printed on those pages. The collector grows the watch list, up to maxWatch, from those rows.
    if (source.watch !== undefined) {
      if (
        !Array.isArray(source.watch) ||
        source.watch.some((number) => !text(number) || !/^[A-Z]{2}[A-Z0-9]+$/.test(number))
      ) {
        err(at + ': "watch" must be an array of publication numbers such as US8024326B2');
      } else if (new Set(source.watch).size !== source.watch.length) {
        err(at + ': "watch" contains a duplicate publication number');
      }
    }
    if (source.discovery !== undefined) {
      const discovery = source.discovery;
      if (!discovery || typeof discovery !== 'object' || Array.isArray(discovery)) {
        err(at + ': "discovery" must be an object');
      } else {
        if (discovery.relation !== 'forwardReferences') {
          err(at + ': discovery.relation must be "forwardReferences", the only relation the collector reads');
        }
        if (!text(discovery.assigneeFilter)) err(at + ': discovery.assigneeFilter must be a non-empty string');
        if (source.parser !== 'patentDocuments') {
          err(at + ': discovery is only read by the patentDocuments parser');
        }
        if (!Number.isInteger(discovery.maxWatch) || discovery.maxWatch < 1) {
          err(at + ': discovery.maxWatch must be a positive integer');
        } else if (Array.isArray(source.watch) && discovery.maxWatch < source.watch.length) {
          err(at + ': discovery.maxWatch is below the watch list (' + source.watch.length + ' numbers)');
        }
      }
    }
    if (source.idPrefix !== undefined && (!text(source.idPrefix) || !SLUG.test(source.idPrefix))) {
      err(at + ': idPrefix must be a lowercase slug');
    }

    registryStats.sources += 1;
    registryStats.byStatus[source.connectionStatus] = (registryStats.byStatus[source.connectionStatus] || 0) + 1;
  });
}

// ------------------------------------------------------ paper templates (M5.3)

// data/research/smc-paper-templates.json holds the section templates an SMC paper is written
// against: the questions a paper has to answer and, for the ones marked required, how many
// words the answer needs. The shape is checked here and the paper records below are checked
// against it, so a paper that does not answer what its template requires cannot be committed.
// The constants it needs are declared with the other shared rules at the top of this file.
const templatesDoc = readJson(PAPER_TEMPLATES);
if (templatesDoc) {
  const label = PAPER_TEMPLATES;
  if (templatesDoc.version !== 1) err(label + ': "version" must be 1');
  if (templatesDoc.schema !== TEMPLATE_SCHEMA) err(label + ': schema must be "' + TEMPLATE_SCHEMA + '"');
  if (!text(templatesDoc.description)) err(label + ': description is required');
  if (!isoDate(templatesDoc.updated)) err(label + ': "updated" must be YYYY-MM-DD');
  stringList(label, templatesDoc, 'principles', { min: 1 });

  const templates = Array.isArray(templatesDoc.templates) ? templatesDoc.templates : null;
  if (!templates || templates.length < 1) {
    err(label + ': "templates" must hold at least one template');
  } else {
    templates.forEach((template, index) => {
      const at = label + ' templates[' + index + '] (' + ((template && template.id) || 'no id') + ')';
      if (!template || typeof template !== 'object' || Array.isArray(template)) {
        err(at + ': a template must be an object');
        return;
      }
      if (!text(template.id) || !SLUG.test(template.id) || !template.id.startsWith('tpl-')) {
        err(at + ': id must be a lowercase slug starting "tpl-"');
      } else if (paperTemplates.has(template.id)) {
        err(at + ': duplicate template id');
      }
      if (!text(template.name)) err(at + ': name is required');
      if (!text(template.purpose)) err(at + ': purpose is required');

      const sections = Array.isArray(template.sections) ? template.sections : null;
      if (!sections || sections.length < 2) {
        err(at + ': sections must hold at least two sections');
        return;
      }
      const sectionIds = new Set();
      let checkedSections = 0;
      sections.forEach((section, sectionIndex) => {
        const sectionAt = at + ' sections[' + sectionIndex + '] (' + ((section && section.id) || 'no id') + ')';
        if (!section || typeof section !== 'object' || Array.isArray(section)) {
          err(sectionAt + ': a section must be an object');
          return;
        }
        if (!text(section.id) || !SECTION_ID.test(section.id)) err(sectionAt + ': id must be a snake_case key');
        else if (sectionIds.has(section.id)) err(sectionAt + ': duplicate section id in this template');
        else sectionIds.add(section.id);
        if (!text(section.label)) err(sectionAt + ': label is required');
        if (!text(section.prompt)) err(sectionAt + ': prompt is required');
        if (section.required !== undefined && typeof section.required !== 'boolean') {
          err(sectionAt + ': required must be true or false');
        }
        if (section.minWords !== undefined && (!Number.isInteger(section.minWords) || section.minWords < 1)) {
          err(sectionAt + ': minWords must be a positive whole number');
        } else if (section.required === true) {
          // A required section without a length rule could be answered with one word, so the
          // template has to say how long its answer has to be.
          if (section.minWords === undefined) err(sectionAt + ': a required section needs a minWords count');
          else checkedSections += 1;
        }
      });
      if (sectionIds.size && !checkedSections) err(at + ': at least one section must be required with a minWords count');
      if (text(template.id) && !paperTemplates.has(template.id)) paperTemplates.set(template.id, template);
    });
  }
}

// ------------------------------------------------------ repository records

const PROVENANCE = ['auto-collected', 'owner-authored'];
const REVIEW_STATUS = ['unreviewed', 'reviewed', 'promoted', 'excluded'];
const recordIds = new Set();
// A research task (M5.4) records a question that is still open. Its state is the only progress it
// carries, and details.paperId is resolved against every records file once they have all been
// read, so the order of the repositories in the registry cannot change the answer.
const TASK_STATES = ['open', 'in-progress', 'answered', 'blocked'];
const taskPaperLinks = [];
const taskIds = new Set();
const taskStats = { total: 0, open: 0, 'in-progress': 0, answered: 0, blocked: 0 };

function countRecords(records) {
  return {
    total: records.length,
    unreviewed: records.filter((record) => record.reviewStatus === 'unreviewed').length,
    reviewed: records.filter((record) => record.reviewStatus === 'reviewed').length,
    promoted: records.filter((record) => record.reviewStatus === 'promoted').length,
    excluded: records.filter((record) => record.reviewStatus === 'excluded').length
  };
}

for (const repo of repoIndex.values()) {
  if (!text(repo.recordsFile)) continue;
  const doc = readJson(repo.recordsFile);
  if (!doc) continue;
  const label = repo.recordsFile;

  if (doc.version !== 1) err(label + ': "version" must be 1');
  if (doc.repository !== repo.id) err(label + ': repository is "' + doc.repository + '", expected "' + repo.id + '"');
  if (doc.name !== repo.name) err(label + ': name is "' + doc.name + '", expected "' + repo.name + '"');
  if (doc.prefix !== repo.recordPrefix) err(label + ': prefix is "' + doc.prefix + '", expected "' + repo.recordPrefix + '"');
  if (!isoDate(doc.updated)) err(label + ': "updated" must be YYYY-MM-DD');
  if (doc.collectedAt !== undefined && !isMoment(doc.collectedAt)) {
    err(label + ': collectedAt must be an ISO UTC timestamp');
  }
  // A repository that ships templates has to say so in its own records file as well, so the
  // file and the registry cannot disagree about which templates its records are written to.
  if (repo.templatesFile || doc.templatesFile !== undefined) {
    if (doc.templatesFile !== repo.templatesFile) {
      err(label + ': templatesFile is "' + (doc.templatesFile || 'none') + '", the registry says "' +
        (repo.templatesFile || 'none') + '"');
    }
  }

  const kinds = Array.isArray(doc.recordKinds) ? doc.recordKinds : [];
  if (kinds.join(',') !== (repo.kinds || []).join(',')) {
    err(label + ': recordKinds must match the registry kinds (' + (repo.kinds || []).join(', ') + ')');
  }
  const declaredSources = stringList(label, doc, 'sourceIds');
  declaredSources.forEach((id) => {
    const source = sourceIndex.get(id);
    if (!source) err(label + ': sourceIds entry "' + id + '" is not a registered source');
    else if (source.repository !== repo.id) err(label + ': sourceIds entry "' + id + '" belongs to repository "' + source.repository + '"');
  });
  (repo.kinds || []).forEach((kind) => {
    if (!text((doc.kindLimitations || {})[kind])) {
      err(label + ': kindLimitations must state what a "' + kind + '" record cannot prove');
    }
  });

  if (!Array.isArray(doc.records)) {
    err(label + ': "records" must be an array');
    continue;
  }

  const kindCounts = {};
  doc.records.forEach((record, index) => {
    const at = label + ' records[' + index + '] (' + (record.id || 'no id') + ')';
    if (!text(record.id) || !SLUG.test(record.id)) err(at + ': id must be a lowercase slug');
    else {
      if (!record.id.startsWith(repo.recordPrefix + '-')) err(at + ': id must start with "' + repo.recordPrefix + '-"');
      if (recordIds.has(record.id)) err(at + ': duplicate record id');
      recordIds.add(record.id);
    }
    if (record.repository !== repo.id) err(at + ': repository must be "' + repo.id + '"');
    if (!kinds.includes(record.kind)) err(at + ': kind must be one of ' + kinds.join(', '));
    else kindCounts[record.kind] = (kindCounts[record.kind] || 0) + 1;
    if (!text(record.title)) err(at + ': title is required');
    if (!text(record.summary)) err(at + ': summary is required');
    // An SMC paper (the repository that ships templates) is written inside this repository, so
    // it has no external URL to point at; every other record, including an arXiv paper, is a
    // pointer to something published and needs an https URL.
    if (repo.templatesFile && record.kind === 'paper') {
      if (record.url !== null && record.url !== undefined && !isUrl(record.url)) {
        err(at + ': url must be null or an absolute https URL');
      }
    } else if (!isUrl(record.url)) err(at + ': url must be an absolute https URL');
    if (record.publishedAt !== undefined && record.publishedAt !== null && !isoDate(record.publishedAt)) {
      err(at + ': publishedAt must be YYYY-MM-DD or null');
    }
    if (!PROVENANCE.includes(record.provenance)) err(at + ': provenance must be one of ' + PROVENANCE.join(', '));
    if (!REVIEW_STATUS.includes(record.reviewStatus)) err(at + ': reviewStatus must be one of ' + REVIEW_STATUS.join(', '));
    if (!isoDate(record.firstSeen)) err(at + ': firstSeen must be YYYY-MM-DD');
    if (!isoDate(record.lastSeen)) err(at + ': lastSeen must be YYYY-MM-DD');
    if (record.details === null || typeof record.details !== 'object' || Array.isArray(record.details)) {
      err(at + ': "details" must be an object');
    }
    stringList(at, record, 'nodeIds').forEach((id) => {
      if (!globalNodes.has(id)) err(at + ': nodeIds entry "' + id + '" is not a known node');
    });

    // ---- SMC paper (M5.3): a paper in the repository that ships templates answers the template
    // it names, version by version. Each version is kept, so an earlier version is still checked
    // by the rules it was written to.
    if (repo.templatesFile && record.kind === 'paper') {
      if (record.reviewStatus === 'promoted') {
        err(at + ': a paper cannot be "promoted": it reports evidence, it is not an evidence record');
      }
      const details = record.details && typeof record.details === 'object' ? record.details : {};
      const template = paperTemplates.get(details.templateId);
      if (!template) {
        err(at + ': details.templateId "' + (details.templateId || '') + '" is not in ' + PAPER_TEMPLATES);
      }
      const revisions = Array.isArray(details.revisions) ? details.revisions : null;
      if (!revisions || !revisions.length) {
        err(at + ': details.revisions must hold at least one version');
      } else {
        let expected = 1;
        revisions.forEach((revision, revisionIndex) => {
          const revAt = at + ' details.revisions[' + revisionIndex + ']';
          if (!revision || typeof revision !== 'object' || Array.isArray(revision)) {
            err(revAt + ': a revision must be an object');
            expected += 1;
            return;
          }
          if (revision.version !== expected) err(revAt + ': version must be ' + expected);
          expected += 1;
          if (!isoDate(revision.importedAt)) err(revAt + ': importedAt must be YYYY-MM-DD');

          const sections = Array.isArray(revision.sections) ? revision.sections : null;
          if (!sections) {
            err(revAt + ': sections must be an array');
            return;
          }
          const answers = new Map();
          sections.forEach((section, sectionIndex) => {
            const sectionAt = revAt + ' sections[' + sectionIndex + ']';
            if (!section || typeof section !== 'object' || Array.isArray(section)) {
              err(sectionAt + ': a section must be an object');
              return;
            }
            if (!text(section.id)) {
              err(sectionAt + ': id is required');
              return;
            }
            if (template && !(template.sections || []).some((known) => known.id === section.id)) {
              err(revAt + ': section "' + section.id + '" is not part of template "' + template.id + '"');
            }
            if (section.answer !== undefined && section.answer !== null && typeof section.answer !== 'string') {
              err(sectionAt + ': answer must be a string');
            }
            answers.set(section.id, section.answer);
          });
          if (!template) return;
          (template.sections || []).forEach((section) => {
            if (!section.required) return;
            const answer = answers.get(section.id);
            if (!text(answer)) {
              err(revAt + ': required section "' + section.id + '" has no answer');
            } else if (words(answer) < Number(section.minWords || 0)) {
              err(revAt + ': section "' + section.id + '" has ' + words(answer) + ' words, the template asks for ' +
                section.minWords);
            }
          });
        });
      }
    }

    // ---- Research task (M5.4): the queue behind a paper. A task records a question that is still
    // open, so details.state is the only progress it carries. It is never evidence, it is never
    // promoted, and the sources it names as blocking must be registered.
    if (record.kind === 'task') {
      if (record.reviewStatus === 'promoted') {
        err(at + ': a task cannot be "promoted": it records an open question, it is not an evidence record');
      }
      if (record.provenance !== 'owner-authored') {
        err(at + ': a task is written by the owner: provenance must be "owner-authored"');
      }
      const details = record.details && typeof record.details === 'object' ? record.details : {};
      if (!TASK_STATES.includes(details.state)) {
        err(at + ': details.state must be one of ' + TASK_STATES.join(', '));
      }
      taskStats.total += 1;
      if (text(record.id)) taskIds.add(record.id);
      if (TASK_STATES.includes(details.state)) taskStats[details.state] += 1;
      if (details.nextStep !== undefined && !text(details.nextStep)) {
        err(at + ': details.nextStep must be a non-empty string when present');
      }
      if (details.dueReview !== undefined && !isoDate(details.dueReview)) {
        err(at + ': details.dueReview must be YYYY-MM-DD');
      }
      if (details.paperId !== undefined) {
        if (!text(details.paperId) || !SLUG.test(details.paperId)) {
          err(at + ': details.paperId must be a record id');
        } else {
          taskPaperLinks.push({ at: at, paperId: details.paperId });
        }
      }
      if (details.blockedBy !== undefined) {
        if (!Array.isArray(details.blockedBy)) {
          err(at + ': details.blockedBy must be an array of source ids');
        } else {
          details.blockedBy.forEach((id) => {
            if (!text(id) || !/^src-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
              err(at + ': details.blockedBy entry "' + id + '" must be a source id');
            } else if (!sourceIndex.has(id)) {
              err(at + ': details.blockedBy entry "' + id + '" is not a registered source');
            }
          });
        }
      }
    }

    if (record.provenance === 'auto-collected') {
      const source = sourceIndex.get(record.sourceId);
      if (!declaredSources.includes(record.sourceId)) err(at + ': sourceId "' + record.sourceId + '" is not declared in sourceIds');
      if (!source) err(at + ': an auto-collected record needs a registered source');
      // An "error" source is one that used to answer and stopped (M5.2), so the records it
      // gathered while it answered stay its own and stay in the repository; only a source with
      // no successful check behind it, or one that is blocked / manual / not configured, can
      // never own an auto-collected record.
      else if (
        source.connectionStatus !== 'connected' &&
        !(source.connectionStatus === 'error' && isMoment(source.lastSuccessfulCheck))
      ) {
        err(at + ': auto-collected records cannot come from a "' + source.connectionStatus + '" source (' + source.id + ')');
      }
    } else if (record.sourceId !== undefined && !declaredSources.includes(record.sourceId)) {
      err(at + ': sourceId "' + record.sourceId + '" is not declared in sourceIds');
    }
  });

  if (doc.counts && typeof doc.counts === 'object') {
    const actual = countRecords(doc.records);
    Object.keys(actual).forEach((key) => {
      if (doc.counts[key] !== actual[key]) {
        err(label + ': counts.' + key + ' is ' + doc.counts[key] + ', the records give ' + actual[key]);
      }
    });
    const recordedKinds = doc.counts.kinds || {};
    const allKinds = new Set([...Object.keys(recordedKinds), ...Object.keys(kindCounts)]);
    allKinds.forEach((kind) => {
      if ((recordedKinds[kind] || 0) !== (kindCounts[kind] || 0)) {
        err(label + ': counts.kinds.' + kind + ' does not match the records');
      }
    });
  } else {
    err(label + ': "counts" is required');
  }

  if (repo.submission === 'collector' && doc.records.length === 0) {
    warn(label + ': a collected repository has no records yet');
  }
  registryStats.records += doc.records.length;
  registryStats.unreviewed += doc.records.filter((record) => record.reviewStatus === 'unreviewed').length;
}

// A task may name the paper it is behind, and the paper may live in another records file, so the
// link is only resolvable once every records file has been read.
taskPaperLinks.forEach((link) => {
  if (!recordIds.has(link.paperId)) {
    err(link.at + ': details.paperId "' + link.paperId + '" is not a committed record');
  }
});

// ------------------------------------------------- research progress ledger (M5.5)

// data/research/gseo-research-progress.json records, per Google SEO category, which research
// stage its completed artefacts support. It is a progress ledger, never evidence: it changes no
// node status and adds no evidence record. It is written so narrowly — allow-listed keys at every
// level, bounded strings and no filesystem paths — that research content cannot ride along from
// the private workspace that derives it.
const PROGRESS_STAGES = [
  { id: 'packet-ready', artefact: 'packet' },
  { id: 'frontier-analysis', artefact: 'analysis' },
  { id: 'critical-review', artefact: 'review' },
  { id: 'adjudication', artefact: 'adjudication' },
  { id: 'integrated', artefact: 'integrated' }
];
const PROGRESS_TOP_KEYS = ['version', 'schema', 'description', 'chain', 'updated', 'derivedBy', 'note', 'stages', 'categories'];
const PROGRESS_STAGE_KEYS = ['id', 'label', 'artefact', 'description'];
const PROGRESS_CATEGORY_KEYS = ['categoryId', 'categoryName', 'stage', 'nodes', 'confirmed', 'artefacts', 'tasks', 'papers', 'updated'];
const PROGRESS_ARTEFACT_KEYS = {
  packet: ['ready', 'at', 'words'],
  analysis: ['completed', 'at'],
  review: ['completed', 'at'],
  adjudication: ['completed', 'at', 'proposals'],
  integrated: ['completed', 'at', 'applied']
};
const progressStats = { categories: 0, byStage: {}, tasks: 0, papers: 0 };

function strictKeys(object, allowed, at) {
  Object.keys(object || {}).forEach((key) => {
    if (!allowed.includes(key)) err(at + ': key "' + key + '" is not allowed in the progress ledger');
  });
}

function bounded(value, max, at, what) {
  if (typeof value !== 'string' || !value.trim()) {
    err(at + ': ' + what + ' must be a non-empty string');
    return;
  }
  if (value.length > max) err(at + ': ' + what + ' is ' + value.length + ' characters, the ledger caps it at ' + max);
  if (/[\\]|^[A-Za-z]:\//.test(value)) err(at + ': ' + what + ' must not carry a filesystem path');
}

function flattenCategoryNodes(category) {
  const out = [];
  const walk = (list) => (list || []).forEach((node) => { out.push(node); walk(node.children); });
  walk(category.nodes);
  return out;
}

const progressDoc = readJson('data/research/gseo-research-progress.json');
if (!progressDoc) {
  err('data/research/gseo-research-progress.json is required: the research progress view reads it');
} else {
  const at = 'data/research/gseo-research-progress.json';
  strictKeys(progressDoc, PROGRESS_TOP_KEYS, at);
  if (progressDoc.version !== 1) err(at + ': "version" must be 1');
  if (progressDoc.schema !== 'smc.research-progress.v1') err(at + ': "schema" must be smc.research-progress.v1');
  bounded(progressDoc.description, 400, at, 'description');
  bounded(progressDoc.derivedBy, 120, at, 'derivedBy');
  bounded(progressDoc.note, 400, at, 'note');
  if (!isoDate(progressDoc.updated)) err(at + ': "updated" must be YYYY-MM-DD');
  if (progressDoc.chain !== 'google-seo') err(at + ': "chain" must be google-seo');

  const chainCtx = chains.get('google-seo');
  if (!chainCtx) {
    err(at + ': the google-seo chain must load before the progress ledger can be checked');
  } else {
    const stages = Array.isArray(progressDoc.stages) ? progressDoc.stages : null;
    if (!stages) err(at + ': "stages" must be an array');
    else {
      if (stages.length !== PROGRESS_STAGES.length) {
        err(at + ': "stages" must list the ' + PROGRESS_STAGES.length + ' research stages');
      }
      stages.forEach((stage, index) => {
        const stageAt = at + ' stages[' + index + ']';
        if (!stage || typeof stage !== 'object' || Array.isArray(stage)) { err(stageAt + ': a stage must be an object'); return; }
        strictKeys(stage, PROGRESS_STAGE_KEYS, stageAt);
        const expected = PROGRESS_STAGES[index];
        if (expected && stage.id !== expected.id) err(stageAt + ': stage ' + index + ' must be "' + expected.id + '"');
        if (expected && stage.artefact !== expected.artefact) err(stageAt + ': artefact must be "' + expected.artefact + '"');
        bounded(stage.label, 60, stageAt, 'label');
        bounded(stage.description, 200, stageAt, 'description');
      });
    }
    validateProgressCategories(progressDoc, at, chainCtx);
  }
}

function validateProgressCategories(progressDoc, at, chainCtx) {
  const categories = Array.isArray(progressDoc.categories) ? progressDoc.categories : null;
  const chainCategories = chainCtx.chain.categories || [];
  if (!categories) {
    err(at + ': "categories" must be an array');
    return;
  }
  if (categories.length !== chainCategories.length) {
    err(at + ': "categories" holds ' + categories.length + ' entries, the google-seo chain has ' + chainCategories.length);
    return;
  }
  categories.forEach((entry, index) => validateProgressCategory(entry, index, at, chainCategories[index]));
}

function validateProgressCategory(entry, index, at, chainCategory) {
  const catAt = at + ' categories[' + index + '] (' + ((entry && entry.categoryId) || 'no categoryId') + ')';
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) { err(catAt + ': a category must be an object'); return; }
  strictKeys(entry, PROGRESS_CATEGORY_KEYS, catAt);
  if (entry.categoryId !== chainCategory.id) {
    err(catAt + ': category ' + index + ' must be "' + chainCategory.id + '" (the ledger follows the chain order)');
    return;
  }
  if (entry.categoryName !== chainCategory.name) err(catAt + ': categoryName must be "' + chainCategory.name + '"');
  const flat = flattenCategoryNodes(chainCategory);
  if (entry.nodes !== flat.length) err(catAt + ': nodes is ' + entry.nodes + ', the chain has ' + flat.length);
  const confirmed = flat.filter((node) => node.status === 'confirmed').length;
  if (entry.confirmed !== confirmed) err(catAt + ': confirmed is ' + entry.confirmed + ', the chain has ' + confirmed);
  if (!isoDate(entry.updated)) err(catAt + ': "updated" must be YYYY-MM-DD');

  const artefacts = entry.artefacts;
  if (!artefacts || typeof artefacts !== 'object' || Array.isArray(artefacts)) {
    err(catAt + ': "artefacts" must be an object');
    return;
  }
  strictKeys(artefacts, PROGRESS_STAGES.map((stage) => stage.artefact), catAt + ' artefacts');

  // The declared stage must be the stage the artefacts support — no more, no less. This is what
  // makes the view derived: a stage cannot be claimed ahead of the artefact it names.
  let derived = null;
  let gap = null;
  PROGRESS_STAGES.forEach((definition) => {
    const artefact = artefacts[definition.artefact];
    const artefactAt = catAt + ' artefacts.' + definition.artefact;
    if (!artefact || typeof artefact !== 'object' || Array.isArray(artefact)) {
      err(artefactAt + ': must be an object');
      gap = gap || definition.artefact;
      return;
    }
    strictKeys(artefact, PROGRESS_ARTEFACT_KEYS[definition.artefact], artefactAt);
    const flagKey = definition.artefact === 'packet' ? 'ready' : 'completed';
    if (typeof artefact[flagKey] !== 'boolean') err(artefactAt + ': "' + flagKey + '" must be true or false');
    if (artefact.at !== null && !isoDate(artefact.at)) err(artefactAt + ': "at" must be YYYY-MM-DD or null');
    if (artefact[flagKey] === true && !isoDate(artefact.at)) err(artefactAt + ': a completed artefact must carry its date in "at"');
    if (artefact[flagKey] === true) {
      if (gap) err(artefactAt + ': this artefact exists without "' + gap + '", so the stage order is broken');
      derived = definition.id;
    } else if (!gap) {
      gap = definition.artefact;
    }
    if (definition.artefact === 'packet' && !Number.isInteger(artefact.words)) err(artefactAt + ': "words" must be an integer');
    if (definition.artefact === 'adjudication') {
      if (!Number.isInteger(artefact.proposals) || artefact.proposals < 0) err(artefactAt + ': "proposals" must be a non-negative integer');
      if (artefact[flagKey] === true && !(artefact.proposals >= 1)) err(artefactAt + ': a completed adjudication must record at least one proposal');
    }
    if (definition.artefact === 'integrated' && (!Number.isInteger(artefact.applied) || artefact.applied < 0)) {
      err(artefactAt + ': "applied" must be a non-negative integer');
    }
  });

  if (entry.stage !== derived) {
    err(catAt + ': stage is "' + entry.stage + '" but the artefacts support "' + (derived || 'nothing yet') + '"');
  }
  progressStats.categories += 1;
  progressStats.byStage[derived || 'none'] = (progressStats.byStage[derived || 'none'] || 0) + 1;

  const tasks = Array.isArray(entry.tasks) ? entry.tasks : null;
  if (!tasks) err(catAt + ': "tasks" must be an array of committed task ids');
  else tasks.forEach((id) => {
    if (!taskIds.has(id)) err(catAt + ': task "' + id + '" is not a committed research task');
    else progressStats.tasks += 1;
  });

  const papers = Array.isArray(entry.papers) ? entry.papers : null;
  if (!papers) err(catAt + ': "papers" must be an array of committed record ids');
  else papers.forEach((id) => {
    if (!recordIds.has(id)) err(catAt + ': paper "' + id + '" is not a committed record');
    else progressStats.papers += 1;
  });

  if (entry.stage === 'integrated') {
    const backed = (papers && papers.length > 0) || Number(artefacts.integrated && artefacts.integrated.applied) > 0;
    if (!backed) {
      err(catAt + ': "integrated" needs a committed paper or a recorded applied change; the ledger is not a promise');
    }
  }
}


// ------------------------------------------------------ SEO experiment register (M6)

// data/research/seo-experiments.json is the owner-committed register of tests on the owner's own
// sites. The dashboard reads it and never writes it, and it never creates or launches a test. An
// experiment result is an observation on one site: it is not evidence for a node, so nothing here
// changes a node status, adds an evidence record or promotes anything.
const EXPERIMENT_FILE = 'data/research/seo-experiments.json';
const EXPERIMENT_SCHEMA = 'smc.seo-experiments.v1';
const EXPERIMENT_STATUSES = ['proposed', 'approved', 'active', 'paused', 'completed', 'abandoned'];
const EXPERIMENT_ID = /^exp-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const experimentStats = { total: 0, byStatus: {} };

function validateExperiments(doc) {
  const at = EXPERIMENT_FILE + ': ';
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    err(at + 'must be a JSON object');
    return;
  }
  if (doc.schema !== EXPERIMENT_SCHEMA) err(at + 'schema must be "' + EXPERIMENT_SCHEMA + '"');
  if (!isoDate(doc.updated)) err(at + 'updated must be a date');
  if (!Array.isArray(doc.records)) {
    err(at + 'records must be an array');
    return;
  }
  const seen = new Set();
  doc.records.forEach((record, index) => {
    const recAt = at + 'records[' + index + ']: ';
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      err(recAt + 'must be an object');
      return;
    }
    experimentStats.total += 1;
    if (typeof record.id !== 'string' || !EXPERIMENT_ID.test(record.id)) err(recAt + 'id must be exp-<slug>');
    else if (seen.has(record.id)) err(recAt + 'duplicate id "' + record.id + '"');
    else seen.add(record.id);
    if (!text(record.name)) err(recAt + 'name is required');
    if (!EXPERIMENT_STATUSES.includes(record.status)) err(recAt + 'status must be one of ' + EXPERIMENT_STATUSES.join(', '));
    else experimentStats.byStatus[record.status] = (experimentStats.byStatus[record.status] || 0) + 1;
    if (!isUrl(record.testSite)) err(recAt + 'testSite must be an absolute https URL');
    ['hypothesis', 'methodology', 'control', 'treatment'].forEach((key) => {
      if (!text(record[key])) err(recAt + key + ' is required');
    });
    if (!Array.isArray(record.baseline)) err(recAt + 'baseline must be an array of measurements');
    if (record.startDate !== undefined && !isoDate(record.startDate)) err(recAt + 'startDate must be YYYY-MM-DD');
    if (record.endDate !== undefined && !isoDate(record.endDate)) err(recAt + 'endDate must be YYYY-MM-DD');
    if (record.status === 'completed' && !text(record.conclusions)) {
      err(recAt + 'a completed experiment records its conclusions');
    }
    ['results', 'conclusions'].forEach((key) => {
      if (record[key] !== undefined && typeof record[key] !== 'string') err(recAt + key + ' must be text');
    });
    if (record.nodeIds !== undefined) {
      if (!Array.isArray(record.nodeIds)) err(recAt + 'nodeIds must be an array');
      else record.nodeIds.forEach((id) => {
        if (!globalNodes.has(id)) err(recAt + 'nodeIds entry "' + id + '" is not a known node');
      });
    }
    // An experiment is a test, not proof: the register may not carry an evidence record or a
    // promotion of any kind.
    ['promoted', 'evidenceId', 'evidenceIds'].forEach((key) => {
      if (record[key] !== undefined) err(recAt + key + ' is not allowed: an experiment never carries evidence or a promotion');
    });
  });
}

validateExperiments(readJson(EXPERIMENT_FILE));

// ------------------------------------------------------ collection status (M5.1)

// data/research/collection-status.json is the run log written by scripts/collect-sources.mjs:
// one entry per collection run, newest first, capped at 30. It describes collection only. A
// collected record is an unreviewed pointer, so nothing here can mark a claim as evidenced.
const RUN_ID_PATTERN = /^run-\d{8}T\d{6}Z$/;
const MAX_RUNS = 30;
const statusDoc = readJson('data/research/collection-status.json');
const statusStats = { runs: 0, lastRunId: 'none', lastFinishedAt: 'none', recordsAtRun: null };

if (statusDoc) {
  const label = 'data/research/collection-status.json';
  const at = label;
  if (statusDoc.version !== 1) err(at + ': "version" must be 1');
  if (statusDoc.schema !== 'smc.collection-status.v1') err(at + ': "schema" must be smc.collection-status.v1');
  if (!text(statusDoc.description)) err(at + ': "description" must be a non-empty string');
  if (!isoDate(statusDoc.updated)) err(at + ': "updated" must be YYYY-MM-DD');
  if (!isMoment(statusDoc.collectedAt)) err(at + ': "collectedAt" must be an ISO UTC timestamp');
  if (statusDoc.lastSuccessAt !== null && !isMoment(statusDoc.lastSuccessAt)) {
    err(at + ': "lastSuccessAt" must be an ISO UTC timestamp or null');
  }
  if (statusDoc.workflowRunUrl !== null && statusDoc.workflowRunUrl !== undefined && !isUrl(statusDoc.workflowRunUrl)) {
    err(at + ': "workflowRunUrl" must be an absolute https URL or null');
  }

  const runs = Array.isArray(statusDoc.runs) ? statusDoc.runs : null;
  if (!runs || runs.length === 0) {
    err(at + ': "runs" must be a non-empty array');
    statusStats.runs = 0;
  } else {
    if (runs.length > MAX_RUNS) err(at + ': "runs" holds ' + runs.length + ' entries, the cap is ' + MAX_RUNS);
    const seenRuns = new Set();
    let previousFinished = null;

    runs.forEach((run, index) => {
      const runAt = at + ' runs[' + index + '] (' + ((run && run.runId) || 'no runId') + ')';
      if (!text(run.runId) || !RUN_ID_PATTERN.test(run.runId)) err(runAt + ': runId must match run-YYYYMMDDTHHMMSSZ');
      else if (seenRuns.has(run.runId)) err(runAt + ': duplicate runId');
      else seenRuns.add(run.runId);
      if (!text(run.trigger)) err(runAt + ': "trigger" must be a non-empty string');
      if (!isMoment(run.startedAt)) err(runAt + ': "startedAt" must be an ISO UTC timestamp');
      if (!isMoment(run.finishedAt)) err(runAt + ': "finishedAt" must be an ISO UTC timestamp');
      if (isMoment(run.startedAt) && isMoment(run.finishedAt) && Date.parse(run.finishedAt) < Date.parse(run.startedAt)) {
        err(runAt + ': finishedAt is earlier than startedAt');
      }
      if (previousFinished !== null && isMoment(run.finishedAt) && Date.parse(run.finishedAt) > previousFinished) {
        err(runAt + ': runs must be ordered newest first');
      }
      if (isMoment(run.finishedAt)) previousFinished = Date.parse(run.finishedAt);
      if (run.workflowRunUrl !== null && run.workflowRunUrl !== undefined && !isUrl(run.workflowRunUrl)) {
        err(runAt + ': "workflowRunUrl" must be an absolute https URL or null');
      }
      if (typeof run.partial !== 'boolean') err(runAt + ': "partial" must be true or false');
      if (run.partial === true && !text(run.only)) err(runAt + ': a partial run must name the source in "only"');
      if (run.partial === false && run.only !== null && run.only !== undefined) {
        err(runAt + ': "only" must be null unless the run was partial');
      }
      ['attempted', 'checkOnly', 'skippedNotDue', 'succeeded', 'failed', 'added', 'revised'].forEach((key) => {
        if (!Number.isInteger(run[key]) || run[key] < 0) err(runAt + ': ' + key + ' must be a non-negative integer');
      });
      if (
        Number.isInteger(run.attempted) &&
        Number.isInteger(run.succeeded) &&
        Number.isInteger(run.failed) &&
        Number.isInteger(run.checkOnly) &&
        run.attempted !== run.succeeded + run.failed + run.checkOnly
      ) {
        err(runAt + ': attempted must equal succeeded + failed + checkOnly');
      }

      const runRepos = Array.isArray(run.repositories) ? run.repositories : null;
      if (!runRepos) err(runAt + ': "repositories" must be an array');
      else {
        let repoAdded = 0;
        let repoRevised = 0;
        runRepos.forEach((entry, entryIndex) => {
          const entryAt = runAt + ' repositories[' + entryIndex + ']';
          if (!repoIndex.has(entry.repository)) err(entryAt + ': repository "' + entry.repository + '" is not registered');
          ['total', 'added', 'revised'].forEach((key) => {
            if (!Number.isInteger(entry[key]) || entry[key] < 0) err(entryAt + ': ' + key + ' must be a non-negative integer');
          });
          if (typeof entry.written !== 'boolean') err(entryAt + ': "written" must be true or false');
          repoAdded += Number(entry.added) || 0;
          repoRevised += Number(entry.revised) || 0;
        });
        if (Number.isInteger(run.added) && run.added !== repoAdded) {
          err(runAt + ': added is ' + run.added + ', the repository entries give ' + repoAdded);
        }
        if (Number.isInteger(run.revised) && run.revised !== repoRevised) {
          err(runAt + ': revised is ' + run.revised + ', the repository entries give ' + repoRevised);
        }
      }

      const runFailures = Array.isArray(run.failures) ? run.failures : null;
      if (!runFailures) err(runAt + ': "failures" must be an array');
      else {
        runFailures.forEach((failure, failIndex) => {
          const failAt = runAt + ' failures[' + failIndex + ']';
          if (!sourceIndex.has(failure.sourceId)) err(failAt + ': source "' + failure.sourceId + '" is not registered');
          if (!RUN_OUTCOME.includes(failure.outcome)) err(failAt + ': outcome must be one of ' + RUN_OUTCOME.join(', '));
          if (failure.outcome === 'connected' || failure.outcome === 'check-only') {
            err(failAt + ': a failure cannot have outcome "' + failure.outcome + '"');
          }
          if (!text(failure.message)) err(failAt + ': a failure must record the message it failed with');
        });
        if (Number.isInteger(run.failed) && run.failed < runFailures.length) {
          err(runAt + ': failed is ' + run.failed + ' but ' + runFailures.length + ' failures are listed');
        }
      }
    });

    const newest = runs[0];
    if (statusDoc.runId !== newest.runId) err(at + ': "runId" must be the newest run (' + newest.runId + ')');
    if (statusDoc.startedAt !== undefined && !isMoment(statusDoc.startedAt)) {
      err(at + ': "startedAt" must be an ISO UTC timestamp');
    }
    if (statusDoc.finishedAt !== undefined && !isMoment(statusDoc.finishedAt)) {
      err(at + ': "finishedAt" must be an ISO UTC timestamp');
    }
    if (statusDoc.trigger !== undefined && statusDoc.trigger !== newest.trigger) {
      err(at + ': "trigger" must match the newest run');
    }

    const totals = statusDoc.totals;
    if (!totals || typeof totals !== 'object' || Array.isArray(totals)) {
      err(at + ': "totals" must be an object');
    } else {
      // `totals` is a snapshot of the newest run, never the current repository totals (D-019).
      // `scope` and `runId` say so in the file itself, so a reader cannot mistake the two.
      if (totals.scope !== 'newest-run') {
        err(at + ': totals.scope must be "newest-run": the counts describe the newest run, not the current repositories');
      }
      if (totals.runId !== newest.runId) err(at + ': totals.runId must name the newest run (' + newest.runId + ')');
      if (totals.note !== undefined && !text(totals.note)) err(at + ': totals.note must be a non-empty string when present');
      ['sources', 'automated', 'attempted', 'checkOnly', 'skippedNotDue', 'uncollectable', 'succeeded', 'failed', 'added', 'revised'].forEach((key) => {
        if (!Number.isInteger(totals[key]) || totals[key] < 0) err(at + ': totals.' + key + ' must be a non-negative integer');
      });
      ['attempted', 'checkOnly', 'skippedNotDue', 'succeeded', 'failed', 'added', 'revised'].forEach((key) => {
        if (totals[key] !== newest[key]) err(at + ': totals.' + key + ' does not match the newest run');
      });
      // totals.sources is the registry size at the time of the newest run, so registering a new source
      // makes it smaller than the registry until the next collect (drift, warned). A total larger than the
      // registry would mean sources were removed after the run, which the log can no longer describe.
      if (totals.sources > sourceIndex.size) {
        err(at + ': totals.sources is ' + totals.sources + ', the registry has ' + sourceIndex.size + ' sources');
      } else if (totals.sources !== sourceIndex.size) {
        warn(
          at + ': totals.sources is ' + totals.sources + ' (at the newest run) and the registry now holds ' +
            sourceIndex.size + ' sources (run the collector to refresh it)'
        );
      }
      // The record count at the run is `recordsAtRun`. `records` is the pre-D-019 name: still read
      // so an older log validates, warned so it is migrated.
      let recordsAtRun = totals.recordsAtRun;
      if (recordsAtRun === undefined && totals.records !== undefined) {
        recordsAtRun = totals.records;
        warn(at + ': totals.records was renamed to totals.recordsAtRun (D-019); the value is the total at the newest run');
      }
      if (recordsAtRun === undefined) {
        err(at + ': totals.recordsAtRun is required (the record total at the newest run)');
      } else if (!Number.isInteger(recordsAtRun) || recordsAtRun < 0) {
        err(at + ': totals.recordsAtRun must be a non-negative integer');
      } else {
        statusStats.recordsAtRun = recordsAtRun;
        // Historical against current: a record the owner commits by hand after the run (a paper, a
        // task import) raises the repository total without touching this log, which is not an
        // inconsistency. Only a repository that now holds FEWER records than the run recorded is
        // warned about, because the log can no longer describe what was removed.
        if (recordsAtRun > registryStats.records) {
          warn(
            at + ': totals.recordsAtRun is ' + recordsAtRun + ' but the repository files now hold ' +
              registryStats.records + ' records (records were removed after the newest run)'
          );
        }
      }
    }

    statusStats.runs = runs.length;
    statusStats.lastRunId = newest.runId;
    statusStats.lastFinishedAt = newest.finishedAt;
  }
}

// -------------------------------------------------- optimisation modules (M8)

// data/optimisation-modules.json declares every optimisation module once, against the standard
// interface held in assets/js/module-rules.js, plus every integration interface a module can ask
// for. A module is a definition, not a finding: it may not carry a status, a promotion, a review
// status or an evidence id, it changes no node status and it adds no evidence record. Its evidence
// confidence is derived from the nodes it names at render time, never stored here.
const MODULES_FILE = 'data/optimisation-modules.json';
const MODULE_TOP_KEYS = ['schema', 'updated', 'name', 'purpose', 'note', 'interface', 'integrations', 'modules'];
const INTERFACE_FIELD_KEYS = ['key', 'label', 'kind', 'required', 'note'];
const INTEGRATION_KEYS = ['id', 'name', 'group', 'state', 'mode', 'purpose', 'note', 'implementedBy'];
const FIELD_KEY = /^[a-z][A-Za-z0-9]*$/;
const moduleStats = { modules: 0, integrations: 0, implemented: 0, placeholders: 0, byMaturity: {}, executable: 0 };
// The registered integration ids, kept so the website connector contracts (M9) can be checked
// against them: a connector serves one of these interfaces or it is not a connector.
let moduleIntegrationIds = new Map();

function moduleKeys(object, allowed, at) {
  Object.keys(object || {}).forEach((key) => {
    if (!allowed.includes(key)) err(at + ': key "' + key + '" is not part of the module interface');
  });
}

function validateIntegrations(doc, at, integrationIds) {
  if (!Array.isArray(doc.integrations)) {
    err(at + 'integrations must be an array');
    return;
  }
  doc.integrations.forEach((integration, index) => {
    const label = at + 'integrations[' + index + '] (' + ((integration && integration.id) || 'no id') + ')';
    if (!integration || typeof integration !== 'object' || Array.isArray(integration)) {
      err(label + ': must be an object');
      return;
    }
    moduleKeys(integration, INTEGRATION_KEYS, label);
    if (typeof integration.id !== 'string' || !INTEGRATION_ID.test(integration.id)) err(label + ': id must be int-<slug>');
    else if (integrationIds.has(integration.id)) err(label + ': duplicate integration id');
    else integrationIds.set(integration.id, integration);
    if (!text(integration.name)) err(label + ': name is required');
    if (!INTEGRATION_GROUPS.includes(integration.group)) err(label + ': group must be one of ' + INTEGRATION_GROUPS.join(', '));
    if (!IMPLEMENTATION_MODES.includes(integration.mode)) err(label + ': mode must be one of ' + IMPLEMENTATION_MODES.join(', '));
    ['purpose', 'note'].forEach((key) => { if (!text(integration[key])) err(label + ': ' + key + ' is required'); });
    if (!INTEGRATION_STATES.includes(integration.state)) {
      err(label + ': state must be one of ' + INTEGRATION_STATES.join(', '));
      return;
    }
    moduleStats.integrations += 1;
    if (integration.state === 'implemented') {
      moduleStats.implemented += 1;
      // An interface is implemented only when something in this repository already reads or writes
      // through it, and the record names what. A listed URL or a plan is not an implementation.
      if (!text(integration.implementedBy)) {
        err(label + ': an implemented interface must name what reads or writes through it in "implementedBy"');
      } else if (!fs.existsSync(path.join(ROOT, integration.implementedBy))) {
        err(label + ': implementedBy "' + integration.implementedBy + '" is not a file in this repository');
      }
    } else {
      moduleStats.placeholders += 1;
      if (integration.implementedBy !== undefined) {
        err(label + ': a placeholder interface cannot name an implementation');
      }
    }
  });
}

function validateModules(doc) {
  const at = MODULES_FILE + ': ';
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    err(at + 'must be a JSON object');
    return;
  }
  moduleKeys(doc, MODULE_TOP_KEYS, MODULES_FILE);
  FORBIDDEN_FIELDS.forEach((key) => {
    if (doc[key] !== undefined) err(at + '"' + key + '" is not allowed: a module registry is a definition, not a finding');
  });
  if (doc.schema !== MODULE_SCHEMA) err(at + 'schema must be "' + MODULE_SCHEMA + '"');
  if (!isoDate(doc.updated)) err(at + 'updated must be YYYY-MM-DD');
  ['name', 'purpose', 'note'].forEach((key) => { if (!text(doc[key])) err(at + key + ' is required'); });

  // The interface array is the contract every module is declared against: it must name each
  // identity field module-rules.js requires, and a module may carry no key the contract omits.
  const interfaceKeys = [];
  if (!Array.isArray(doc.interface) || doc.interface.length === 0) {
    err(at + 'interface must be a non-empty array of field definitions');
  } else {
    doc.interface.forEach((field, index) => {
      const fieldAt = at + 'interface[' + index + ']: ';
      if (!field || typeof field !== 'object' || Array.isArray(field)) {
        err(fieldAt + 'must be an object');
        return;
      }
      moduleKeys(field, INTERFACE_FIELD_KEYS, at + 'interface[' + index + ']');
      if (!text(field.key) || !FIELD_KEY.test(field.key)) err(fieldAt + 'key must be a camelCase field name');
      else if (interfaceKeys.includes(field.key)) err(fieldAt + 'duplicate key "' + field.key + '"');
      else interfaceKeys.push(field.key);
      ['label', 'kind', 'note'].forEach((key) => { if (!text(field[key])) err(fieldAt + key + ' is required'); });
      if (typeof field.required !== 'boolean') err(fieldAt + 'required must be true or false');
    });
    MODULE_IDENTITY_FIELDS.forEach((key) => {
      if (!interfaceKeys.includes(key)) err(at + 'interface must declare the identity field "' + key + '"');
    });
  }

  const integrationIds = new Map();
  validateIntegrations(doc, at, integrationIds);
  moduleIntegrationIds = integrationIds;

  const allowedModuleKeys = [...MODULE_IDENTITY_FIELDS];
  interfaceKeys.forEach((key) => { if (!allowedModuleKeys.includes(key)) allowedModuleKeys.push(key); });

  const mocCtx = chains.get('master-optimisation');
  const stageIds = new Set(((mocCtx && mocCtx.chain.stages) || []).map((stage) => stage.id));
  const stageCategories = new Map(((mocCtx && mocCtx.chain.stages) || []).map((stage) => [stage.id, stage.categories || []]));
  const categoryIds = new Set(((mocCtx && mocCtx.chain.categories) || []).map((category) => category.id));

  if (!Array.isArray(doc.modules)) {
    err(at + 'modules must be an array');
    return;
  }
  const moduleIds = new Set();
  doc.modules.forEach((module, index) => {
    const label = at + 'modules[' + index + '] (' + ((module && module.id) || 'no id') + ')';
    if (!module || typeof module !== 'object' || Array.isArray(module)) {
      err(label + ': must be an object');
      return;
    }
    moduleKeys(module, allowedModuleKeys, label);
    FORBIDDEN_FIELDS.forEach((key) => {
      if (module[key] !== undefined) {
        err(label + ': "' + key + '" is not allowed: a module never changes a node status, adds an evidence record or carries a promotion');
      }
    });
    if (typeof module.id !== 'string' || !MODULE_ID.test(module.id)) err(label + ': id must be mod-<slug>');
    else if (moduleIds.has(module.id)) err(label + ': duplicate module id');
    else moduleIds.add(module.id);
    if (!text(module.name)) err(label + ': name is required');
    if (!stageIds.has(module.stage)) err(label + ': stage "' + module.stage + '" is not a master-optimisation stage');
    if (!categoryIds.has(module.categoryId)) {
      err(label + ': categoryId "' + module.categoryId + '" is not a master-optimisation category');
    } else if (stageIds.has(module.stage) && !(stageCategories.get(module.stage) || []).includes(module.categoryId)) {
      err(label + ': categoryId "' + module.categoryId + '" is not grouped in stage "' + module.stage + '"');
    }
    if (!Number.isInteger(module.priority) || module.priority < 0) err(label + ': priority must be a non-negative integer');
    if (!Array.isArray(module.dependsOn)) err(label + ': dependsOn must be an array of module ids');
    if (!Array.isArray(module.dataRequirements)) {
      err(label + ': dataRequirements must be an array of integration ids');
    } else {
      module.dataRequirements.forEach((id) => {
        if (!integrationIds.has(id)) err(label + ': data requirement "' + id + '" is not a registered integration interface');
      });
    }
    stringList(label, module, 'nodeIds', { min: 1 }).forEach((id) => {
      if (!globalNodes.has(id)) err(label + ': nodeIds entry "' + id + '" is not a known node');
    });
    stringList(label, module, 'auditLogic', { min: 1 });
    stringList(label, module, 'recommendations', { min: 1 });
    stringList(label, module, 'verification', { min: 1 });

    const implementation = module.implementation;
    if (!implementation || typeof implementation !== 'object' || Array.isArray(implementation)) {
      err(label + ': implementation must be an object');
    } else {
      moduleKeys(implementation, ['mode', 'steps'], label + ' implementation');
      if (!IMPLEMENTATION_MODES.includes(implementation.mode)) {
        err(label + ': implementation.mode must be one of ' + IMPLEMENTATION_MODES.join(', '));
      }
      stringList(label + ' implementation', implementation, 'steps', { min: 1 });
    }

    const performance = module.performance;
    if (!performance || typeof performance !== 'object' || Array.isArray(performance)) {
      err(label + ': performance must be an object');
    } else {
      moduleKeys(performance, ['metrics', 'baseline', 'cadence'], label + ' performance');
      stringList(label + ' performance', performance, 'metrics', { min: 1 });
      ['baseline', 'cadence'].forEach((key) => {
        if (!text(performance[key])) err(label + ': performance.' + key + ' is required');
      });
    }

    if (!MODULE_MATURITY.includes(module.maturity)) {
      err(label + ': maturity must be one of ' + MODULE_MATURITY.join(', '));
    } else {
      moduleStats.byMaturity[module.maturity] = (moduleStats.byMaturity[module.maturity] || 0) + 1;
      // An operational maturity is a claim that the module is built. While an interface it needs is
      // a placeholder, that claim is not supported, so it is an error rather than a warning.
      const held = (Array.isArray(module.dataRequirements) ? module.dataRequirements : [])
        .filter((id) => (integrationIds.get(id) || {}).state !== 'implemented');
      if (OPERATIONAL_MATURITY.includes(module.maturity) && held.length) {
        err(label + ': maturity "' + module.maturity + '" is not supported while ' + held.join(', ') +
          (held.length === 1 ? ' is a placeholder' : ' are placeholders'));
      }
    }
    if (!isoDate(module.lastReviewed)) err(label + ': lastReviewed must be YYYY-MM-DD');
    moduleStats.modules += 1;
  });

  const problems = dependencyProblems(doc.modules);
  problems.unknown.forEach((problem) => {
    err(at + problem.module + ': dependsOn "' + problem.dependency + '" is not a module in this registry');
  });
  problems.self.forEach((problem) => err(at + problem.module + ': a module cannot depend on itself'));
  problems.cycles.forEach((cycle) => err(at + 'dependency cycle: ' + cycle.join(' -> ')));

  // The plan is a reading of the registry, and it must stay honest: nothing is executable while
  // the interfaces it needs are placeholders, and every declared module must appear in the plan.
  const plan = planModules(doc);
  moduleStats.executable = plan.counts.executable;
  if (plan.counts.executable > 0 && moduleStats.implemented === 0) {
    err(at + 'the plan counts ' + plan.counts.executable + ' module(s) executable while every integration interface is a placeholder');
  }
  if (plan.counts.total !== doc.modules.length) {
    err(at + 'the plan places ' + plan.counts.total + ' module(s) but the registry declares ' + doc.modules.length);
  }
}

const modulesDoc = readJson(MODULES_FILE);
if (!modulesDoc) {
  err(MODULES_FILE + ' is required: the optimisation modules view reads it');
} else {
  validateModules(modulesDoc);
}

// -------------------------------------------------- website registry (M9)

// data/website-registry.json is the portfolio the optimisation modules are scoped to (the first
// implemented integration interface, int-portfolio) and data/website-connectors.json is the contract
// for every connector a website can use. The private-inventory rules are structural: a committed
// website must use a reserved domain, a credential-looking key is refused anywhere in either file,
// and only a recorded read test can mark a connection connected.
const WEBSITES_FILE = 'data/website-registry.json';
const CONNECTORS_FILE = 'data/website-connectors.json';
const WEBSITE_TOP_KEYS = ['schema', 'version', 'updated', 'name', 'purpose', 'note', 'persistence', 'interface', 'portfolios', 'websites'];
const PERSISTENCE_KEYS = ['tier', 'backend', 'privateBackend', 'committedFile', 'browserKey', 'rules'];
const PRIVATE_BACKEND_KEYS = ['available', 'provider', 'status', 'note'];
const PORTFOLIO_KEYS = ['id', 'name', 'kind', 'description', 'note'];
const CONNECTOR_TOP_KEYS = ['schema', 'version', 'updated', 'name', 'purpose', 'note', 'connectorInterface', 'connectors'];
const CONNECTOR_KEYS = ['id', 'name', 'kind', 'interface', 'platforms', 'access', 'auth', 'data', 'notCovered', 'validation', 'errorHandling', 'testStatus', 'testedAt', 'testRef', 'testNotes', 'limitations'];
const CONNECTOR_AUTH_KEYS = ['method', 'requirements', 'permissions', 'credentialStorage'];
const CONNECTOR_VALIDATION_KEYS = ['check', 'success', 'failure'];
const websiteStats = { portfolios: 0, websites: 0, synthetic: 0, connectors: 0, tested: 0, readVerified: 0, connected: 0 };

// A key that looks like a credential value is refused anywhere in the two files: the registry
// records a credential state, never a credential.
function scanCredentialKeys(value, at) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((entry, index) => scanCredentialKeys(entry, at + '[' + index + ']'));
    return;
  }
  Object.keys(value).forEach((key) => {
    if (CREDENTIAL_KEY.test(key)) {
      err(at + ': key "' + key + '" looks like a credential value; no credential may be stored in a data file');
    }
    scanCredentialKeys(value[key], at + '.' + key);
  });
}

function validateConnectors(doc) {
  const at = CONNECTORS_FILE + ': ';
  const ids = new Map();
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    err(at + 'must be a JSON object');
    return ids;
  }
  moduleKeys(doc, CONNECTOR_TOP_KEYS, CONNECTORS_FILE);
  scanCredentialKeys(doc, CONNECTORS_FILE);
  if (doc.schema !== CONNECTOR_SCHEMA) err(at + 'schema must be "' + CONNECTOR_SCHEMA + '"');
  if (!isoDate(doc.updated)) err(at + 'updated must be YYYY-MM-DD');
  ['name', 'purpose', 'note'].forEach((key) => { if (!text(doc[key])) err(at + key + ' is required'); });

  if (!Array.isArray(doc.connectorInterface) || doc.connectorInterface.length === 0) {
    err(at + 'connectorInterface must be a non-empty array of field definitions');
  } else {
    const declared = [];
    doc.connectorInterface.forEach((field, index) => {
      const fieldAt = at + 'connectorInterface[' + index + ']: ';
      if (!field || typeof field !== 'object' || Array.isArray(field)) {
        err(fieldAt + 'must be an object');
        return;
      }
      moduleKeys(field, INTERFACE_FIELD_KEYS, at + 'connectorInterface[' + index + ']');
      if (!text(field.key) || !FIELD_KEY.test(field.key)) err(fieldAt + 'key must be a camelCase field name');
      else if (declared.includes(field.key)) err(fieldAt + 'duplicate key "' + field.key + '"');
      else declared.push(field.key);
      ['label', 'kind', 'note'].forEach((key) => { if (!text(field[key])) err(fieldAt + key + ' is required'); });
      if (typeof field.required !== 'boolean') err(fieldAt + 'required must be true or false');
    });
    CONNECTOR_KEYS.forEach((key) => {
      if (!declared.includes(key)) err(at + 'connectorInterface must declare the connector field "' + key + '"');
    });
  }

  if (!Array.isArray(doc.connectors)) {
    err(at + 'connectors must be an array');
    return ids;
  }
  doc.connectors.forEach((connector, index) => {
    const label = at + 'connectors[' + index + '] (' + ((connector && connector.id) || 'no id') + ')';
    if (!connector || typeof connector !== 'object' || Array.isArray(connector)) {
      err(label + ': must be an object');
      return;
    }
    moduleKeys(connector, CONNECTOR_KEYS, label);
    if (typeof connector.id !== 'string' || !CONNECTOR_ID.test(connector.id)) err(label + ': id must be conn-<slug>');
    else if (ids.has(connector.id)) err(label + ': duplicate connector id');
    else ids.set(connector.id, connector);
    if (!text(connector.name)) err(label + ': name is required');
    if (!CONNECTOR_KINDS.includes(connector.kind)) err(label + ': kind must be one of ' + CONNECTOR_KINDS.join(', '));
    if (!moduleIntegrationIds.has(connector.interface)) {
      err(label + ': interface "' + connector.interface + '" is not an integration interface in ' + MODULES_FILE);
    }
    if (!Array.isArray(connector.platforms)) {
      err(label + ': platforms must be an array (empty means every website)');
    } else {
      connector.platforms.forEach((platform) => {
        if (!CONNECTOR_PLATFORMS.includes(platform)) {
          err(label + ': platform "' + platform + '" must be one of ' + CONNECTOR_PLATFORMS.join(', '));
        }
      });
    }
    if (!ACCESS_MODES.includes(connector.access)) err(label + ': access must be ' + ACCESS_MODES.join(', ') + ' (read-only today)');

    const auth = connector.auth;
    if (!auth || typeof auth !== 'object' || Array.isArray(auth)) {
      err(label + ': auth must be an object');
    } else {
      moduleKeys(auth, CONNECTOR_AUTH_KEYS, label + ' auth');
      ['method', 'credentialStorage'].forEach((key) => { if (!text(auth[key])) err(label + ': auth.' + key + ' is required'); });
      stringList(label + ' auth', auth, 'requirements', { min: 1 });
      stringList(label + ' auth', auth, 'permissions', { min: 1 });
    }

    stringList(label, connector, 'data', { min: 1 });
    stringList(label, connector, 'notCovered', { min: 1 });
    stringList(label, connector, 'errorHandling', { min: 1 });
    stringList(label, connector, 'limitations', { min: 1 });

    const validation = connector.validation;
    if (!validation || typeof validation !== 'object' || Array.isArray(validation)) {
      err(label + ': validation must be an object');
    } else {
      moduleKeys(validation, CONNECTOR_VALIDATION_KEYS, label + ' validation');
      ['check', 'success', 'failure'].forEach((key) => {
        if (!text(validation[key])) err(label + ': validation.' + key + ' is required');
      });
    }

    if (!CONNECTOR_TEST_STATUS.includes(connector.testStatus)) {
      err(label + ': testStatus must be one of ' + CONNECTOR_TEST_STATUS.join(', '));
    } else {
      websiteStats.connectors += 1;
      if (connector.testStatus !== 'untested') websiteStats.tested += 1;
      if (connector.testStatus === 'read-verified') {
        websiteStats.readVerified += 1;
        // A read-verified connector has to say when it read and what it read. Nothing in this
        // repository is read-verified today, and there is no other way to earn the state.
        if (!isoDate(connector.testedAt)) err(label + ': a read-verified connector needs testedAt (YYYY-MM-DD)');
        if (!text(connector.testRef)) err(label + ': a read-verified connector needs testRef naming what was read');
      } else {
        if (connector.testedAt !== undefined) err(label + ': only a read-verified connector may carry testedAt');
        if (connector.testRef !== undefined) err(label + ': only a read-verified connector may carry testRef');
      }
    }
    if (!text(connector.testNotes)) err(label + ': testNotes is required (what was tested, and how far it went)');
  });
  return ids;
}

function validateWebsites(doc, connectorIds, connectorsDoc) {
  const at = WEBSITES_FILE + ': ';
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    err(at + 'must be a JSON object');
    return;
  }
  moduleKeys(doc, WEBSITE_TOP_KEYS, WEBSITES_FILE);
  scanCredentialKeys(doc, WEBSITES_FILE);
  if (doc.schema !== WEBSITE_SCHEMA) err(at + 'schema must be "' + WEBSITE_SCHEMA + '"');
  if (!isoDate(doc.updated)) err(at + 'updated must be YYYY-MM-DD');
  ['name', 'purpose', 'note'].forEach((key) => { if (!text(doc[key])) err(at + key + ' is required'); });

  // The persistence contract: where the registry lives, and what a private backend would have to
  // be before the tier could claim one.
  const persistence = doc.persistence;
  if (!persistence || typeof persistence !== 'object' || Array.isArray(persistence)) {
    err(at + 'persistence must be an object: the registry has to say where it lives');
  } else {
    moduleKeys(persistence, PERSISTENCE_KEYS, at + 'persistence');
    if (!PERSISTENCE_TIERS.includes(persistence.tier)) {
      err(at + 'persistence.tier must be one of ' + PERSISTENCE_TIERS.join(', '));
    }
    if (persistence.committedFile !== WEBSITES_FILE) err(at + 'persistence.committedFile must be ' + WEBSITES_FILE);
    if (!text(persistence.browserKey) || !/^smc\.[a-z0-9.]+$/.test(persistence.browserKey)) {
      err(at + 'persistence.browserKey must be an smc.* storage key');
    }
    stringList(at + 'persistence', persistence, 'rules', { min: 1 });
    const backend = persistence.privateBackend;
    if (!backend || typeof backend !== 'object' || Array.isArray(backend)) {
      err(at + 'persistence.privateBackend must be an object');
    } else {
      moduleKeys(backend, PRIVATE_BACKEND_KEYS, at + 'persistence.privateBackend');
      if (typeof backend.available !== 'boolean') err(at + 'persistence.privateBackend.available must be true or false');
      ['provider', 'status', 'note'].forEach((key) => {
        if (!text(backend[key])) err(at + 'persistence.privateBackend.' + key + ' is required');
      });
      // A private backend cannot be claimed: this file is public. An available flag and a tier of
      // private-backend have to agree with each other, and neither is true today.
      if (backend.available === true && persistence.tier !== 'private-backend') {
        err(at + 'persistence.privateBackend.available is true but the tier is "' + persistence.tier + '": name the tier or mark it unavailable');
      }
      if (backend.available === true && persistence.backend === 'none') {
        err(at + 'persistence.backend cannot be "none" while a private backend is marked available');
      }
      if (persistence.tier === 'private-backend' && backend.available !== true) {
        err(at + 'persistence.tier "private-backend" needs a private backend marked available');
      }
    }
  }

  // The website interface: the fields every record is declared against.
  const interfaceKeys = [];
  if (!Array.isArray(doc.interface) || doc.interface.length === 0) {
    err(at + 'interface must be a non-empty array of field definitions');
  } else {
    doc.interface.forEach((field, index) => {
      const fieldAt = at + 'interface[' + index + ']: ';
      if (!field || typeof field !== 'object' || Array.isArray(field)) {
        err(fieldAt + 'must be an object');
        return;
      }
      moduleKeys(field, INTERFACE_FIELD_KEYS, at + 'interface[' + index + ']');
      if (!text(field.key) || !FIELD_KEY.test(field.key)) err(fieldAt + 'key must be a camelCase field name');
      else if (interfaceKeys.includes(field.key)) err(fieldAt + 'duplicate key "' + field.key + '"');
      else interfaceKeys.push(field.key);
      ['label', 'kind', 'note'].forEach((key) => { if (!text(field[key])) err(fieldAt + key + ' is required'); });
      if (typeof field.required !== 'boolean') err(fieldAt + 'required must be true or false');
    });
    WEBSITE_IDENTITY_FIELDS.forEach((key) => {
      if (!interfaceKeys.includes(key)) err(at + 'interface must declare the field "' + key + '"');
    });
  }

  // Portfolios.
  const portfolioIds = new Map();
  if (!Array.isArray(doc.portfolios) || doc.portfolios.length === 0) {
    err(at + 'portfolios must be a non-empty array');
  } else {
    doc.portfolios.forEach((portfolio, index) => {
      const label = at + 'portfolios[' + index + '] (' + ((portfolio && portfolio.id) || 'no id') + ')';
      if (!portfolio || typeof portfolio !== 'object' || Array.isArray(portfolio)) {
        err(label + ': must be an object');
        return;
      }
      moduleKeys(portfolio, PORTFOLIO_KEYS, label);
      if (typeof portfolio.id !== 'string' || !PORTFOLIO_ID.test(portfolio.id)) err(label + ': id must be pf-<slug>');
      else if (portfolioIds.has(portfolio.id)) err(label + ': duplicate portfolio id');
      else portfolioIds.set(portfolio.id, portfolio);
      if (!text(portfolio.name)) err(label + ': name is required');
      if (!PORTFOLIO_KINDS.includes(portfolio.kind)) err(label + ': kind must be one of ' + PORTFOLIO_KINDS.join(', '));
      if (!text(portfolio.description)) err(label + ': description is required');
      if (portfolio.note !== undefined && !text(portfolio.note)) err(label + ': note must be a string when it is present');
      websiteStats.portfolios += 1;
    });
  }

  if (!Array.isArray(doc.websites)) {
    err(at + 'websites must be an array');
    return;
  }
  const allowedWebsiteKeys = [...WEBSITE_IDENTITY_FIELDS];
  interfaceKeys.forEach((key) => { if (!allowedWebsiteKeys.includes(key)) allowedWebsiteKeys.push(key); });
  const websiteIds = new Set();
  const seenDomains = new Map();
  doc.websites.forEach((website, index) => {
    const label = at + 'websites[' + index + '] (' + ((website && website.id) || 'no id') + ')';
    if (!website || typeof website !== 'object' || Array.isArray(website)) {
      err(label + ': must be an object');
      return;
    }
    moduleKeys(website, allowedWebsiteKeys, label);
    if (typeof website.id !== 'string' || !WEBSITE_ID.test(website.id)) err(label + ': id must be web-<slug>');
    else if (websiteIds.has(website.id)) err(label + ': duplicate website id');
    else websiteIds.add(website.id);
    if (!text(website.name)) err(label + ': name is required');

    const domain = String(website.domain || '');
    if (!DOMAIN.test(domain) || normaliseDomain(domain) !== domain) {
      err(label + ': domain must be the bare host, lower case, no scheme and no www ("' + domain + '")');
    } else {
      if (seenDomains.has(domain)) err(label + ': domain "' + domain + '" is already registered as ' + seenDomains.get(domain));
      else seenDomains.set(domain, website.id);
      // The committed registry is public: a real website inventory may never be published here.
      if (!isSyntheticDomain(domain)) {
        err(label + ': a committed record must be synthetic — use a reserved domain (.example, .test or .invalid); the owner\'s real inventory stays in the browser store');
      }
    }
    if (website.record !== 'synthetic') {
      err(label + ': record must be "synthetic" in the committed registry; browser records live in localStorage, not here');
    } else {
      websiteStats.synthetic += 1;
    }
    if (!portfolioIds.has(website.portfolioId)) err(label + ': portfolioId "' + website.portfolioId + '" is not a registered portfolio');

    const stack = website.stack;
    if (!stack || typeof stack !== 'object' || Array.isArray(stack)) {
      err(label + ': stack must be an object with cms and commerce');
    } else {
      moduleKeys(stack, ['cms', 'commerce'], label + ' stack');
      if (!CMS_PLATFORMS.includes(stack.cms)) {
        err(label + ': unsupported CMS platform "' + stack.cms + '" (one of ' + CMS_PLATFORMS.join(', ') + ')');
      }
      if (!COMMERCE_PLATFORMS.includes(stack.commerce)) {
        err(label + ': unsupported e-commerce platform "' + stack.commerce + '" (one of ' + COMMERCE_PLATFORMS.join(', ') + ')');
      }
    }
    if (!WEBSITE_TYPES.includes(website.type)) err(label + ': type must be one of ' + WEBSITE_TYPES.join(', '));
    stringList(label, website, 'objectives', { min: 1 }).forEach((objective) => {
      if (!OBJECTIVES.includes(objective)) err(label + ': objectives entry "' + objective + '" is not a business objective');
    });
    stringList(label, website, 'markets', { min: 1 });
    stringList(label, website, 'languages', { min: 1 });
    stringList(label, website, 'engines', { min: 1 }).forEach((engine) => {
      if (!ENGINES.includes(engine)) err(label + ': engines entry "' + engine + '" is not one of the engine chains');
    });
    if (website.notes !== undefined && (!text(website.notes) || website.notes.length > 600)) {
      err(label + ': notes must be a string of at most 600 characters when it is present');
    }
    if (!isoDate(website.addedAt)) err(label + ': addedAt must be YYYY-MM-DD');
    if (!isoDate(website.lastReviewed)) err(label + ': lastReviewed must be YYYY-MM-DD');
    // Connections: a connector that applies to this website, a measured state, and no credential.
    const applicable = connectorsForWebsite(connectorsDoc, website).map((connector) => connector.id);
    const seenConnectors = new Set();
    if (!Array.isArray(website.connections)) {
      err(label + ': connections must be an array');
    } else {
      website.connections.forEach((connection, position) => {
        const connAt = label + ' connections[' + position + '] (' + ((connection && connection.connector) || 'no connector') + ')';
        if (!connection || typeof connection !== 'object' || Array.isArray(connection)) {
          err(connAt + ': must be an object');
          return;
        }
        moduleKeys(connection, CONNECTION_KEYS, connAt);
        if (!connectorIds.has(connection.connector)) {
          err(connAt + ': "' + connection.connector + '" is not a registered connector in ' + CONNECTORS_FILE);
        } else if (seenConnectors.has(connection.connector)) {
          err(connAt + ': the connector is listed twice on this website');
        } else {
          seenConnectors.add(connection.connector);
          if (!applicable.includes(connection.connector)) {
            err(connAt + ': this connector does not serve this website\'s platform');
          }
        }
        if (!CONNECTION_STATES.includes(connection.status)) {
          err(connAt + ': status must be one of ' + CONNECTION_STATES.join(', '));
          return;
        }
        if (!CREDENTIAL_STATES.includes(connection.credentialState)) {
          err(connAt + ': credentialState must be one of ' + CREDENTIAL_STATES.join(', ') + ' (a state, never a value)');
        }
        if (connection.status === 'connected') {
          websiteStats.connected += 1;
          // A committed synthetic record can never claim a connected source, and even a real one
          // would have to name the read test that proved it.
          if (website.record === 'synthetic') {
            err(connAt + ': a synthetic website cannot claim a connected source — no read test has been run');
          }
          if (!isoDate(connection.validatedAt)) err(connAt + ': a connected source needs validatedAt (YYYY-MM-DD)');
          if (!text(connection.testRef)) err(connAt + ': a connected source needs testRef naming what was read');
          if (!isoDate(connection.lastSuccessAt)) err(connAt + ': a connected source needs lastSuccessAt (YYYY-MM-DD)');
        } else {
          if (connection.lastSuccessAt) err(connAt + ': a connection that is not connected cannot carry lastSuccessAt');
          if (connection.validatedAt) err(connAt + ': a connection that is not connected cannot carry validatedAt');
          if (connection.testRef) err(connAt + ': a connection that is not connected cannot carry testRef');
        }
        if (FAILED_CONNECTION_STATES.includes(connection.status) && !text(connection.error) && !text(connection.requirement)) {
          err(connAt + ': a failed connection needs the message that explains it in "error"');
        }
        if (connection.status === 'missing-credentials' && !text(connection.requirement)) {
          err(connAt + ': a missing-credentials connection needs "requirement" naming what is missing');
        }
        if (connection.lastAttemptedAt !== null && connection.lastAttemptedAt !== undefined && !isoDate(connection.lastAttemptedAt)) {
          err(connAt + ': lastAttemptedAt must be YYYY-MM-DD or null');
        }
        if (connection.failures !== undefined && (!Number.isInteger(connection.failures) || connection.failures < 1)) {
          err(connAt + ': failures must be a positive integer when it is present');
        }
        if (connection.note !== undefined && !text(connection.note)) err(connAt + ': note must be a string when it is present');
      });
    }

    // Audit and change history: references only, and none exist yet.
    if (!Array.isArray(website.history)) {
      err(label + ': history must be an array');
    } else {
      website.history.forEach((entry, position) => {
        const histAt = label + ' history[' + position + ']';
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
          err(histAt + ': must be an object');
          return;
        }
        moduleKeys(entry, HISTORY_KEYS, histAt);
        if (!isoDate(entry.at)) err(histAt + ': at must be YYYY-MM-DD');
        if (!HISTORY_KINDS.includes(entry.kind)) err(histAt + ': kind must be one of ' + HISTORY_KINDS.join(', '));
        if (!text(entry.ref)) err(histAt + ': ref must name where the record is kept');
        if (!text(entry.note)) err(histAt + ': note is required');
      });
    }
    websiteStats.websites += 1;
  });
}

const connectorsDoc = readJson(CONNECTORS_FILE);
const connectorIds = connectorsDoc ? validateConnectors(connectorsDoc) : new Map();
const websitesDoc = readJson(WEBSITES_FILE);
if (!websitesDoc) {
  err(WEBSITES_FILE + ' is required: the Websites view reads it');
} else {
  validateWebsites(websitesDoc, connectorIds, connectorsDoc);
}

// ------------------------------------------------------ website audit demo (M10)

// data/website-audit-demo.json is the one committed audit record the public dashboard shows: a
// synthetic demonstration produced by the real engine against the bundled fixture site. Its rules
// live in scripts/validate-audit-demo.mjs so this file stays a list of sections.
const auditDemoDoc = readJson('data/website-audit-demo.json');
if (!auditDemoDoc) {
  err('data/website-audit-demo.json is required: the Website Audits view reads it');
} else {
  validateAuditDemo(auditDemoDoc, { err, registryDoc: websitesDoc, modulesDoc });
}


// ------------------------------------------------------ execution adapters (M11)

// data/execution-adapters.json is the write side of the platform, declared as data: which adapter may
// change a website, which kinds of change it may make, what it needs and what it cannot do. One
// adapter is implemented (a controlled local static site); the platform adapters are boundaries and
// must say what they lack. No adapter file may carry a credential, and an implemented adapter has to
// name the file that implements it.
const ADAPTERS_FILE = 'data/execution-adapters.json';
const ADAPTER_SCHEMA = 'smc.execution-adapters.v1';
const ADAPTER_TOP_KEYS = ['schema', 'version', 'updated', 'name', 'purpose', 'note', 'adapterInterface', 'permissions', 'capabilities', 'adapters'];
const ADAPTER_KEYS = ['id', 'name', 'platforms', 'state', 'implementedBy', 'capabilityMissing', 'kinds', 'riskCeiling', 'permissions', 'capabilities', 'scope', 'testStatus', 'testedAt', 'testRef', 'limitations', 'note'];
const ADAPTER_ID = /^adp-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ADAPTER_STATES = ['implemented', 'planned'];
const adapterStats = { adapters: 0, implemented: 0, planned: 0 };

function validateAdapters(doc) {
  const at = ADAPTERS_FILE + ': ';
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    err(at + 'must be a JSON object');
    return;
  }
  moduleKeys(doc, ADAPTER_TOP_KEYS, ADAPTERS_FILE);
  scanCredentialKeys(doc, ADAPTERS_FILE);
  if (doc.schema !== ADAPTER_SCHEMA) err(at + 'schema must be "' + ADAPTER_SCHEMA + '"');
  if (!isoDate(doc.updated)) err(at + 'updated must be YYYY-MM-DD');
  ['name', 'purpose', 'note'].forEach((key) => { if (!text(doc[key])) err(at + key + ' is required'); });
  if (!Array.isArray(doc.adapterInterface) || doc.adapterInterface.length < 8 ||
    !doc.adapterInterface.every((entry) => text(entry))) {
    err(at + 'adapterInterface must list the adapter contract methods');
  }
  const permissions = Array.isArray(doc.permissions) ? doc.permissions : [];
  const capabilities = Array.isArray(doc.capabilities) ? doc.capabilities : [];
  if (!permissions.length || !capabilities.length) err(at + 'permissions and capabilities must be declared');
  if (!Array.isArray(doc.adapters) || !doc.adapters.length) {
    err(at + 'adapters must be a non-empty array');
    return;
  }
  const ids = new Set();
  doc.adapters.forEach((adapter, index) => {
    const label = at + 'adapters[' + index + '] (' + ((adapter && adapter.id) || 'no id') + ')';
    if (!adapter || typeof adapter !== 'object' || Array.isArray(adapter)) {
      err(label + ': must be an object');
      return;
    }
    moduleKeys(adapter, ADAPTER_KEYS, label);
    if (typeof adapter.id !== 'string' || !ADAPTER_ID.test(adapter.id)) err(label + ': id must be adp-<slug>');
    else if (ids.has(adapter.id)) err(label + ': duplicate adapter id');
    else ids.add(adapter.id);
    ['name', 'scope', 'note'].forEach((key) => { if (!text(adapter[key])) err(label + ': ' + key + ' is required'); });
    if (!Array.isArray(adapter.platforms) || !adapter.platforms.length) err(label + ': platforms must be a non-empty array');
    if (!Array.isArray(adapter.limitations) || !adapter.limitations.length) err(label + ': limitations must say what it cannot do');
    if (!ADAPTER_STATES.includes(adapter.state)) {
      err(label + ': state must be one of ' + ADAPTER_STATES.join(', '));
      return;
    }
    adapterStats.adapters += 1;
    if (adapter.state === 'planned') {
      adapterStats.planned += 1;
      if (!text(adapter.capabilityMissing)) err(label + ': a planned adapter must say what is missing');
      if (adapter.implementedBy !== undefined) err(label + ': a planned adapter cannot name an implementation');
      if (adapter.testStatus !== 'untested') err(label + ': a planned adapter has never been tested');
      ['kinds', 'permissions', 'capabilities'].forEach((key) => {
        if (Array.isArray(adapter[key]) && adapter[key].length) err(label + ': a planned adapter declares no ' + key);
      });
      return;
    }
    adapterStats.implemented += 1;
    if (!text(adapter.implementedBy) || !fs.existsSync(path.join(ROOT, adapter.implementedBy))) {
      err(label + ': an implemented adapter must name the file that implements it in "implementedBy"');
    }
    if (adapter.capabilityMissing !== undefined) err(label + ': an implemented adapter carries no capabilityMissing');
    if (!Array.isArray(adapter.kinds) || !adapter.kinds.length) err(label + ': an implemented adapter must declare the kinds it can change');
    else adapter.kinds.forEach((kind) => {
      if (!IMPLEMENTATION_KINDS.includes(kind)) err(label + ': kind "' + kind + '" is not a declared change kind');
    });
    if (!IMPLEMENTATION_RISKS.includes(adapter.riskCeiling)) err(label + ': riskCeiling must be one of ' + IMPLEMENTATION_RISKS.join(', '));
    (Array.isArray(adapter.permissions) ? adapter.permissions : []).forEach((permission) => {
      if (!permissions.includes(permission)) err(label + ': permission "' + permission + '" is not in the declared permission set');
    });
    (Array.isArray(adapter.capabilities) ? adapter.capabilities : []).forEach((capability) => {
      if (!capabilities.includes(capability)) err(label + ': capability "' + capability + '" is not in the declared capability set');
    });
    if (adapter.testStatus === 'tested') {
      if (!isoDate(adapter.testedAt)) err(label + ': a tested adapter needs testedAt (YYYY-MM-DD)');
      if (!text(adapter.testRef)) err(label + ': a tested adapter needs testRef naming what was read and written');
    } else if (adapter.testStatus !== 'untested') {
      err(label + ': testStatus must be tested or untested');
    }
  });
}

const adaptersDoc = readJson(ADAPTERS_FILE);
if (!adaptersDoc) {
  err(ADAPTERS_FILE + ' is required: the change workflow reads the adapter registry');
} else {
  validateAdapters(adaptersDoc);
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
console.log(
  '  ' + registryStats.sources + ' registered source(s) across ' + registryStats.repositories + ' repositories (' +
  Object.keys(registryStats.byStatus).map((key) => registryStats.byStatus[key] + ' ' + key).join(', ') + ')'
);
console.log(
  '  ' + registryStats.records + ' collector record(s) now, ' + registryStats.unreviewed + ' unreviewed' +
    (statusStats.recordsAtRun === null
      ? ''
      : ' (' + statusStats.recordsAtRun + ' at the newest collection run, ' + statusStats.lastRunId + ')')
);
console.log(
  '  ' + taskStats.total + ' research task(s): ' + taskStats.open + ' open, ' + taskStats['in-progress'] + ' in progress, ' +
    taskStats.answered + ' answered, ' + taskStats.blocked + ' blocked'
);
console.log(
  '  collection status: ' + statusStats.runs + ' run(s) logged, newest ' + statusStats.lastRunId +
    ' finished ' + statusStats.lastFinishedAt
);
console.log(
  '  research progress: ' + progressStats.categories + ' categor' + (progressStats.categories === 1 ? 'y' : 'ies') + ' (' +
    Object.keys(progressStats.byStage).sort().map((key) => progressStats.byStage[key] + ' ' + key).join(', ') +
    '), ' + progressStats.tasks + ' task link(s), ' + progressStats.papers + ' paper link(s)'
);
console.log(
  '  seo experiments: ' + experimentStats.total + ' committed record(s)' +
    (experimentStats.total
      ? ' (' + Object.keys(experimentStats.byStatus).sort().map((key) => experimentStats.byStatus[key] + ' ' + key).join(', ') + ')'
      : ' (the register is empty until the owner commits one)')
);
console.log(
  '  optimisation modules: ' + moduleStats.modules + ' module(s) (' +
    MODULE_MATURITY.map((key) => moduleStats.byMaturity[key] || 0).join(' / ') + ' live / local / paused / planned), ' +
    moduleStats.integrations + ' integration interface(s) (' + moduleStats.implemented + ' implemented, ' +
    moduleStats.placeholders + ' placeholder), ' + moduleStats.executable + ' executable'
);
console.log(
  '  website registry: ' + websiteStats.portfolios + ' portfolio(s), ' + websiteStats.websites + ' website(s) (' +
    websiteStats.synthetic + ' synthetic), ' + websiteStats.connectors + ' connector(s) (' +
    websiteStats.tested + ' tested, ' + websiteStats.readVerified + ' read verified), ' +
    websiteStats.connected + ' connected source(s)'
);
console.log(
  '  website audit demo: ' + auditDemoStats.websites + ' synthetic demonstration website, ' +
    auditDemoStats.findings + ' finding(s) (' + auditDemoStats.failed + ' failed, ' + auditDemoStats.observed + ' observed), ' +
    auditDemoStats.tasks + ' task(s) (' + auditDemoStats.openTasks + ' open), ' +
    auditDemoStats.proposals + ' change proposal(s) (' + auditDemoStats.verified + ' verified)'
);
console.log(
  '  execution adapters: ' + adapterStats.adapters + ' adapter(s) (' + adapterStats.implemented + ' implemented, ' +
    adapterStats.planned + ' planned boundary)'
);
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


