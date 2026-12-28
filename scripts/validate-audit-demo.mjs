// validate-audit-demo.mjs — M10: the rules for data/website-audit-demo.json, the one committed
// audit record the public dashboard shows.
//
// The file is a synthetic demonstration produced by the real engine against the bundled fixture
// site, so the validator holds it to the rules the engine itself follows: a synthetic website only,
// a loopback target only, check ids and module ids that exist, a blocked check that never passes or
// fails, a priority the documented formula reproduces, and no credential-looking key anywhere.
//
// scripts/validate-data.mjs calls validateAuditDemo and reports its stats in the summary line.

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
import {
  CHANGE_ID,
  CHANGE_KINDS,
  CHANGE_DEMO_SCHEMA,
  PROPOSAL_STATUSES,
  PROPOSAL_FIELDS,
  RISK_LEVELS,
  proposalSummary
} from '../assets/js/change-rules.js';
import { WEBSITE_ID, CREDENTIAL_KEY, isSyntheticDomain } from '../assets/js/website-rules.js';

export const AUDIT_DEMO_FILE = 'data/website-audit-demo.json';
export const auditDemoStats = { websites: 0, findings: 0, failed: 0, observed: 0, tasks: 0, openTasks: 0, proposals: 0, verified: 0 };

const AUDIT_DEMO_KEYS = ['schema', 'source', 'generatedAt', 'engineVersion', 'websites', 'demo', 'generatedBy', 'note', 'changes'];
const CHANGE_DEMO_KEYS = ['schema', 'source', 'demo', 'websiteId', 'generatedAt', 'note', 'proposals', 'summary', 'events'];
const CHANGE_EVENT_KEYS = ['seq', 'websiteId', 'proposalId', 'at', 'type', 'note'];
const LOOPBACK_HOST = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i;
const text = (value) => typeof value === 'string' && value.trim().length > 0;

function isLoopbackUrl(value) {
  try {
    return LOOPBACK_HOST.test(new URL(String(value)).host);
  } catch (error) {
    return false;
  }
}

function strictKeys(object, allowed, at, err) {
  Object.keys(object || {}).forEach((key) => {
    if (!allowed.includes(key)) err(at + ': unexpected key "' + key + '"');
  });
}

// A key that looks like a credential value is refused anywhere in the file: an audit record holds
// observations, never a secret. `passed` is the one key the shared credential pattern would
// misread (it matches "pass"): it is the count of checks that passed, and it is allowed by name.
const CREDENTIAL_SAFE_KEYS = ['passed'];

function scanKeys(value, at, err) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((entry, index) => scanKeys(entry, at + '[' + index + ']', err));
    return;
  }
  Object.keys(value).forEach((key) => {
    if (!CREDENTIAL_SAFE_KEYS.includes(key) && CREDENTIAL_KEY.test(key)) {
      err(at + ': key "' + key + '" looks like a credential value; no credential may be stored in a data file');
    }
    scanKeys(value[key], at + '.' + key, err);
  });
}

export function validateAuditDemo(doc, context) {
  const ctx = context || {};
  const err = ctx.err || (() => {});
  const registryDoc = ctx.registryDoc || null;
  const modulesDoc = ctx.modulesDoc || null;
  const at = AUDIT_DEMO_FILE + ': ';
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    err(at + 'must be a JSON object');
    return;
  }
  strictKeys(doc, AUDIT_DEMO_KEYS, AUDIT_DEMO_FILE, err);
  scanKeys(doc, AUDIT_DEMO_FILE, err);
  if (doc.schema !== AUDIT_DEMO_SCHEMA) err(at + 'schema must be "' + AUDIT_DEMO_SCHEMA + '"');
  if (doc.source !== 'synthetic-demo') err(at + 'source must be "synthetic-demo": this file is a demonstration, never a private audit');
  if (doc.demo !== true) err(at + 'demo must be true: the committed audit record is a synthetic demonstration');
  if (doc.engineVersion !== ENGINE_VERSION) err(at + 'engineVersion must be "' + ENGINE_VERSION + '"');
  if (!text(doc.generatedBy)) err(at + 'generatedBy is required (the command that regenerates it)');
  if (!text(doc.note)) err(at + 'note is required: the file has to say what it is and what it is not');

  const registryWebsites = registryDoc && Array.isArray(registryDoc.websites) ? registryDoc.websites : [];
  const syntheticIds = new Set(registryWebsites.filter((site) => site.record === 'synthetic').map((site) => site.id));
  const modules = modulesDoc && Array.isArray(modulesDoc.modules) ? modulesDoc.modules : [];
  const moduleIds = new Set(modules.map((module) => module.id));
  const modulePriority = new Map(modules.map((module) => [module.id, Number(module.priority) || 0]));
  const checks = checkIndex();
  const coverage = checkCoverage(modulesDoc);

  if (!doc.websites || typeof doc.websites !== 'object' || Array.isArray(doc.websites)) {
    err(at + 'websites must be an object keyed by website id');
    return;
  }
  const ids = Object.keys(doc.websites);
  if (!ids.length) err(at + 'websites is empty: the demonstration record carries one synthetic website');

  ids.forEach((id) => validateSnapshot(id, doc.websites[id], {
    err,
    at,
    syntheticIds,
    moduleIds,
    modulePriority,
    checks,
    coverage
  }));
  if (doc.changes !== undefined && doc.changes !== null) validateChangeDemo(doc.changes, { err, at, syntheticIds });
}

// M11: the demonstration record may carry a synthetic change lifecycle. It is held to the same
// rules the engine follows: a synthetic website, loopback URLs, known kinds, statuses and risks, the
// declared proposal fields, a summary that matches the proposals, and no credential-looking key.
function validateChangeDemo(changes, context) {
  const { err, at: root, syntheticIds } = context;
  const at = root + 'changes: ';
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
    err(at + 'must be an object when present');
    return;
  }
  strictKeys(changes, CHANGE_DEMO_KEYS, root + 'changes', err);
  scanKeys(changes, root + 'changes', err);
  if (changes.schema !== CHANGE_DEMO_SCHEMA) err(at + 'schema must be "' + CHANGE_DEMO_SCHEMA + '"');
  if (changes.source !== 'synthetic-demo') err(at + 'source must be "synthetic-demo": a committed change record is a demonstration');
  if (changes.demo !== true) err(at + 'demo must be true');
  if (!text(changes.note)) err(at + 'note is required: the record has to say what it is and what it is not');
  if (!syntheticIds.has(changes.websiteId)) err(at + 'websiteId must name a synthetic website in data/website-registry.json');
  if (!Array.isArray(changes.proposals) || !changes.proposals.length) {
    err(at + 'proposals must be a non-empty array');
    return;
  }
  const ids = new Set();
  changes.proposals.forEach((proposal, index) => {
    const pAt = at + 'proposals[' + index + '] (' + ((proposal && proposal.id) || 'no id') + ')';
    if (!engineShape(proposal)) {
      err(pAt + ': must be an object');
      return;
    }
    if (!CHANGE_ID.test(String(proposal.id))) err(pAt + ': id must be chg-<website-id>-<0000>');
    else if (ids.has(proposal.id)) err(pAt + ': duplicate proposal id');
    else ids.add(proposal.id);
    if (proposal.websiteId !== changes.websiteId) err(pAt + ': websiteId must be ' + changes.websiteId);
    if (!CHANGE_KINDS.includes(proposal.kind)) err(pAt + ': kind must be one of ' + CHANGE_KINDS.join(', '));
    if (!PROPOSAL_STATUSES.includes(proposal.status)) err(pAt + ': status must be one of ' + PROPOSAL_STATUSES.join(', '));
    if (!RISK_LEVELS.includes(proposal.risk)) err(pAt + ': risk must be one of ' + RISK_LEVELS.join(', '));
    Object.keys(proposal).forEach((key) => {
      if (!PROPOSAL_FIELDS.includes(key) && !['executions', 'verifications', 'rollbacks', 'snapshots', 'observations'].includes(key)) {
        err(pAt + ': key "' + key + '" is not part of the proposal contract');
      }
    });
    if (proposal.risk === 'high' || proposal.risk === 'critical') err(pAt + ': a synthetic demonstration may only carry a low-risk change');
    ['affectedUrls', 'resources'].forEach((key) => {
      (Array.isArray(proposal[key]) ? proposal[key] : []).forEach((entry, entryIndex) => {
        const url = typeof entry === 'string' ? entry : (entry && entry.url);
        if (!isLoopbackUrl(url)) err(pAt + ': ' + key + '[' + entryIndex + '] is not a loopback URL');
      });
    });
    (Array.isArray(proposal.snapshots) ? proposal.snapshots : []).forEach((snapshot) => {
      (Array.isArray(snapshot.files) ? snapshot.files : []).forEach((file) => {
        if (file.content !== undefined) err(pAt + ': a snapshot in the demonstration record must not carry file content');
      });
    });
    if (!text(proposal.modification && proposal.modification.summary)) err(pAt + ': the exact modification is required');
    if (!text(proposal.expectedOutcome) || !text(proposal.reason)) err(pAt + ': reason and expectedOutcome are required');
    if (!Array.isArray(proposal.history) || !proposal.history.length) err(pAt + ': history is required');
    ['promoted', 'evidenceId', 'evidenceIds', 'reviewStatus'].forEach((key) => {
      if (proposal[key] !== undefined) err(pAt + ': a proposal may not carry "' + key + '"');
    });
  });
  const summary = proposalSummary(changes.proposals);
  if (!changes.summary || changes.summary.total !== summary.total || changes.summary.verified !== summary.verified) {
    err(at + 'summary must match the proposals it describes');
  }
  if (!changes.proposals.some((proposal) => proposal.status === 'verified')) err(at + 'the demonstration must show at least one verified change');
  if (!changes.proposals.some((proposal) => proposal.status === 'rolled-back')) err(at + 'the demonstration must show one verified rollback');
  if (!Array.isArray(changes.events) || !changes.events.length) err(at + 'events must record the trace');
  else changes.events.forEach((event, index) => {
    if (!engineShape(event)) err(at + 'events[' + index + ']: must be an object');
    else Object.keys(event).forEach((key) => {
      if (!CHANGE_EVENT_KEYS.includes(key)) err(at + 'events[' + index + ']: unexpected key "' + key + '"');
    });
  });
  auditDemoStats.proposals += changes.proposals.length;
  auditDemoStats.verified += summary.verified;
}

function engineShape(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function validateSnapshot(id, snapshot, context) {
  const { err, at: root, syntheticIds, moduleIds, modulePriority, checks, coverage } = context;
  const label = root + 'websites.' + id;
  if (!WEBSITE_ID.test(id)) err(label + ': key must be a web-<slug> website id');
  else if (!syntheticIds.has(id)) {
    err(label + ': "' + id + '" is not a synthetic website in data/website-registry.json — a committed audit belongs to a synthetic record only');
  }
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
    err(label + ': must be an object');
    return;
  }
  if (snapshot.websiteId !== id) err(label + ': websiteId must equal the key');
  const website = snapshot.website || {};
  if (!isSyntheticDomain(website.domain || '')) err(label + ': website.domain must be a reserved domain (.example, .test or .invalid)');
  validateCrawl(label, snapshot, err);
  validateFindings(label, snapshot, { err, checks, moduleIds, coverage });
  validateTasks(label, id, snapshot, { err, moduleIds, modulePriority });
  auditDemoStats.websites += 1;
}

function validateCrawl(label, snapshot, err) {
  const crawl = snapshot.crawl || {};
  const config = crawl.config || {};
  if (!text(crawl.crawlId)) err(label + ': crawl.crawlId is required');
  if (!text(crawl.startedAt) || !text(crawl.finishedAt)) err(label + ': crawl times are required');
  if (config.respectRobots !== true) err(label + ': crawl.config.respectRobots must be true — a demonstration crawl obeys robots.txt');
  if (!isLoopbackUrl(config.startUrl)) {
    err(label + ': crawl.config.startUrl must be a loopback URL: the committed demonstration may only carry the local fixture site');
  }
  (snapshot.pages || []).forEach((page, index) => {
    if (!isLoopbackUrl(page && page.url)) err(label + ': pages[' + index + '] is not a loopback URL');
  });
  const run = snapshot.run || {};
  if (!text(run.id)) err(label + ': run.id is required');
  if (!text(run.engineVersion)) err(label + ': run.engineVersion is required');
  if (run.engineVersion && run.engineVersion !== ENGINE_VERSION) err(label + ': run.engineVersion must be ' + ENGINE_VERSION);
  if (run.crawlId !== crawl.crawlId) err(label + ': run.crawlId must match crawl.crawlId');
}

function validateFindings(label, snapshot, context) {
  const { err, checks, moduleIds, coverage } = context;
  const findings = Array.isArray(snapshot.findings) ? snapshot.findings : [];
  if (!findings.length) err(label + ': findings must be a non-empty array');
  const seen = new Set();
  findings.forEach((finding, index) => {
    const fAt = label + ' findings[' + index + '] (' + ((finding && finding.checkId) || 'no check') + ')';
    const check = checks.get(finding && finding.checkId);
    if (!check) {
      err(fAt + ': "' + (finding && finding.checkId) + '" is not a declared check in assets/js/audit-rules.js');
      return;
    }
    if (seen.has(finding.checkId)) err(fAt + ': the check is reported twice in one run');
    seen.add(finding.checkId);
    if (finding.checkVersion !== check.version) err(fAt + ': checkVersion must be ' + check.version);
    if (finding.moduleId !== check.moduleId) err(fAt + ': moduleId must be ' + check.moduleId);
    if (!moduleIds.has(finding.moduleId)) err(fAt + ': module "' + finding.moduleId + '" is not a registered optimisation module');
    if (!FINDING_STATUSES.includes(finding.status)) err(fAt + ': status must be one of ' + FINDING_STATUSES.join(', '));
    if (!SEVERITIES.includes(finding.severity)) err(fAt + ': severity must be one of ' + SEVERITIES.join(', '));
    if (finding.severity !== check.severity) err(fAt + ': severity must match the check (' + check.severity + ')');
    // A blocked check observes nothing: it can never be reported as a pass or a fail.
    if (check.capability !== 'implemented' && ['passed', 'failed'].includes(finding.status)) {
      err(fAt + ': a ' + check.capability + ' check cannot report "' + finding.status + '"');
    }
    if (check.capability === 'implemented' && ['blocked', 'not-implemented'].includes(finding.status)) {
      err(fAt + ': an implemented check must observe something, not report "' + finding.status + '"');
    }
    if (!text(finding.explanation)) err(fAt + ': explanation is required');
    if (!Array.isArray(finding.affectedUrls)) err(fAt + ': affectedUrls must be an array');
    else finding.affectedUrls.forEach((url) => {
      if (!isLoopbackUrl(url)) err(fAt + ': affectedUrls carries a URL that is not on loopback (' + url + ')');
    });
  });
  const missing = CHECKS.filter((check) => !seen.has(check.id)).map((check) => check.id);
  if (missing.length) err(label + ': findings omits ' + missing.length + ' declared check(s): ' + missing.slice(0, 5).join(', '));
  const run = snapshot.run || {};
  const summary = run.summary || {};
  const recomputed = findingSummary(findings);
  ['failed', 'observed', 'passed', 'blocked'].forEach((key) => {
    if (summary[key] !== recomputed[key]) {
      err(label + ': run.summary.' + key + ' says ' + summary[key] + ' but the findings carry ' + recomputed[key]);
    }
  });
  const runCoverage = run.coverage || {};
  ['checks', 'implemented', 'blocked'].forEach((key) => {
    if (runCoverage[key] !== coverage.counts[key]) {
      err(label + ': run.coverage.' + key + ' must be ' + coverage.counts[key]);
    }
  });
}

function validateTasks(label, id, snapshot, context) {
  const { err, moduleIds, modulePriority } = context;
  const findings = Array.isArray(snapshot.findings) ? snapshot.findings : [];
  const findingsByCheck = new Map(findings.map((finding) => [finding.checkId, finding]));
  const tasks = Array.isArray(snapshot.tasks) ? snapshot.tasks : [];
  const taskIds = new Set();
  tasks.forEach((task, index) => {
    const tAt = label + ' tasks[' + index + '] (' + ((task && task.id) || 'no id') + ')';
    if (!TASK_ID.test(String(task && task.id))) err(tAt + ': id must be task-<website-id>-<check-id>');
    else if (taskIds.has(task.id)) err(tAt + ': duplicate task id');
    else taskIds.add(task.id);
    if (task.websiteId !== id) err(tAt + ': websiteId must be ' + id);
    if (task.id !== 'task-' + id + '-' + task.checkId) {
      err(tAt + ': a task id is task-<website-id>-<check-id>, so a recurring finding updates one task');
    }
    if (!moduleIds.has(task.moduleId)) err(tAt + ': module "' + task.moduleId + '" is not a registered optimisation module');
    const finding = findingsByCheck.get(task.checkId);
    if (!finding) {
      err(tAt + ': check "' + task.checkId + '" is not in this run');
      return;
    }
    if (!TASK_STATUSES.includes(task.status)) err(tAt + ': status must be one of ' + TASK_STATUSES.join(', '));
    // The priority is a formula, not an opinion: recompute it from the documented inputs.
    const expected = priorityOf(finding, modulePriority.get(task.moduleId));
    const priority = task.priority || {};
    if (priority.score !== expected.score) err(tAt + ': priority.score says ' + priority.score + ' but the documented formula gives ' + expected.score);
    if (priority.band !== expected.band) err(tAt + ': priority.band says ' + priority.band + ' but the documented formula gives ' + expected.band);
    if (!text(priority.rationale)) err(tAt + ': priority.rationale is required (the formula spelled out)');
    if (!text(task.title) || !text(task.issue) || !text(task.action)) err(tAt + ': title, issue and action are required');
    if (!task.verification || !text(task.verification.how)) err(tAt + ': verification.how is required');
    if (!Array.isArray(task.dependencies)) err(tAt + ': dependencies must be an array (empty when the module depends on nothing)');
    if (!Array.isArray(task.history) || !task.history.length) err(tAt + ': history is required (the task records how it got here)');
    if (task.status === 'open' && !['failed', 'observed'].includes(finding.status)) {
      err(tAt + ': an open task needs a failed or observed finding on this run');
    }
    if (!text(task.createdAt) || !text(task.updatedAt)) err(tAt + ': createdAt and updatedAt are required');
    if (!Array.isArray(task.runIds) || !task.runIds.length) err(tAt + ': runIds is required (which runs saw the finding)');
    // A task is work, not a finding about an engine: no evidence id, no promotion.
    ['promoted', 'evidenceId', 'evidenceIds', 'reviewStatus'].forEach((key) => {
      if (task[key] !== undefined) err(tAt + ': a task may not carry "' + key + '"');
    });
  });
  findings.filter((finding) => finding.status === 'failed').forEach((finding) => {
    const expectedId = 'task-' + id + '-' + finding.checkId;
    if (!taskIds.has(expectedId)) err(label + ': failed check ' + finding.checkId + ' has no task (' + expectedId + ')');
  });
  const counts = taskSummary(tasks);
  auditDemoStats.findings += findings.length;
  auditDemoStats.failed += findings.filter((finding) => finding.status === 'failed').length;
  auditDemoStats.observed += findings.filter((finding) => finding.status === 'observed').length;
  auditDemoStats.tasks += tasks.length;
  auditDemoStats.openTasks += counts.open;
}
