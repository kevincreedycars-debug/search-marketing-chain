// change-rules.js — M11: the change-proposal vocabulary, the approval gate and the status machine.
//
// A proposal is a described change to one website, written from what the crawl observed and from
// the intended state the owner declared. It is never executed by this file: this file decides what
// a proposal may contain, what risk it carries, whether it may be approved and whether it may run.
// The execution itself happens in scripts/exec-adapters.mjs, the orchestration in
// scripts/change-engine.mjs, and both obey the rules here.
//
// The rules live once here so the CLI (scripts/change.mjs), the lifecycle test
// (scripts/test-change-lifecycle.mjs), the unit checks (scripts/test-change-rules.mjs), the
// validator (scripts/validate-audit-demo.mjs) and the dashboard (assets/js/website-audits.js)
// cannot disagree about a status, a risk, a permission or a blocker.
//
// Nothing here writes a website, a store, a chain, a node status, an evidence record or
// research-register.json. A proposal is a plan for a person to approve.

import {
  pagePath,
  intendedValue,
  intendedLinkTarget,
  pageIndex,
  pagesOf,
  htmlPages,
  linksOf,
  sitemapEntries
} from './audit-rules.js';

export const CHANGE_SCHEMA = 'smc.change-proposals.v1';
export const CHANGE_DEMO_SCHEMA = 'smc.change-demo.v1';
export const CHANGE_ENGINE_VERSION = 'smc-change/1.0';

// The twelve states a proposal can be in. A proposal moves forward only through these: nothing
// jumps from draft to verified, and a rejected proposal never runs.
export const PROPOSAL_STATUSES = [
  'draft',
  'awaiting-review',
  'approved',
  'rejected',
  'scheduled',
  'executing',
  'implemented',
  'verification-pending',
  'verified',
  'verification-failed',
  'rolled-back',
  'blocked'
];

// The states a proposal may be executed from, the states it can no longer leave, and the states
// in which a captured pre-change snapshot is still there to roll back to.
export const EXECUTABLE_STATUSES = ['approved', 'scheduled'];
export const TERMINAL_STATUSES = ['rejected', 'verified', 'rolled-back'];
export const ROLLBACK_AVAILABLE_STATUSES = ['implemented', 'verification-pending', 'verified', 'verification-failed'];

export const PROPOSAL_STATUS_LABELS = {
  draft: 'Draft',
  'awaiting-review': 'Awaiting review',
  approved: 'Approved',
  rejected: 'Rejected',
  scheduled: 'Scheduled',
  executing: 'Executing',
  implemented: 'Implemented',
  'verification-pending': 'Verification pending',
  verified: 'Verified',
  'verification-failed': 'Verification failed',
  'rolled-back': 'Rolled back',
  blocked: 'Blocked'
};

// Colour is always paired with the word. Only a verified change and a verified rollback are green;
// a rejected or blocked proposal is grey (it is not a defect); a failed verification is amber.
export const PROPOSAL_STATUS_BADGES = {
  draft: 'badge-evidence',
  'awaiting-review': 'badge-evidence',
  approved: 'badge-evidence',
  rejected: 'badge-evidence',
  scheduled: 'badge-evidence',
  executing: 'badge-evidence',
  implemented: 'badge-evidence',
  'verification-pending': 'badge-evidence',
  verified: 'badge-confirmed',
  'verification-failed': 'badge-suspected',
  'rolled-back': 'badge-evidence',
  blocked: 'badge-suspected'
};


// Risk is about the change, not about the finding. Low-risk changes are reversible text edits that
// the audit can re-read; canonical, robots, noindex and redirect changes are high risk because they
// change what an engine may do with a URL, so they stay manual until a dedicated execution
// capability exists and has been validated.
export const RISK_LEVELS = ['low', 'medium', 'high', 'critical'];
export const RISK_LABELS = { low: 'Low risk', medium: 'Medium risk', high: 'High risk', critical: 'Critical risk' };
export const RISK_BADGES = {
  low: 'badge-confirmed',
  medium: 'badge-evidence',
  high: 'badge-suspected',
  critical: 'badge-suspected'
};
export const EXECUTABLE_RISKS = ['low', 'medium'];

export const CHANGE_KINDS = [
  'page-title',
  'meta-description',
  'h1-heading',
  'internal-link',
  'canonical',
  'robots',
  'noindex',
  'redirect'
];

// What each kind of change is, how risky it is, what it needs and how it is reversed. A
// `manualOnly` kind can never be proposed for execution: the engine emits a manual implementation
// task for it instead.
export const KIND_SPECS = {
  'page-title': {
    label: 'Page title',
    risk: 'low',
    modification: 'set-title',
    permissions: ['read-files', 'write-files'],
    summary: 'Replace the text of the page\'s single <title> element with the title the owner declared.',
    expectedOutcome: 'The page serves the intended title and the title check reads it on the next crawl. No ranking, traffic or revenue outcome is claimed.',
    rollback: 'Restore the captured pre-change file snapshot.'
  },
  'meta-description': {
    label: 'Meta description',
    risk: 'low',
    modification: 'set-meta-description',
    permissions: ['read-files', 'write-files'],
    summary: 'Set the page\'s meta description to the description the owner declared (replacing the existing one, or adding one when there is none).',
    expectedOutcome: 'The page head carries the intended description and the description check reads it on the next crawl. No ranking, traffic or revenue outcome is claimed.',
    rollback: 'Restore the captured pre-change file snapshot.'
  },
  'h1-heading': {
    label: 'First-level heading',
    risk: 'low',
    modification: 'set-h1',
    permissions: ['read-files', 'write-files'],
    summary: 'Set the page\'s single first-level heading to the heading the owner declared, promoting the page\'s only h2 when it has no h1.',
    expectedOutcome: 'The page carries exactly one h1 with the intended wording and the heading check reads it on the next crawl. No ranking, traffic or revenue outcome is claimed.',
    rollback: 'Restore the captured pre-change file snapshot.'
  },
  'internal-link': {
    label: 'Internal link target',
    risk: 'low',
    modification: 'replace-link-href',
    permissions: ['read-files', 'write-files'],
    summary: 'Point the internal link at the live URL it should reach (the redirect\'s final URL, or the target the owner declared).',
    expectedOutcome: 'The link resolves to a live URL on the next crawl and no longer reaches a redirect or an error. No ranking, traffic or revenue outcome is claimed.',
    rollback: 'Restore the captured pre-change file snapshot.'
  },
  canonical: {
    label: 'Canonical declaration',
    risk: 'high',
    manualOnly: true,
    modification: 'set-canonical',
    permissions: ['read-files', 'write-files'],
    summary: 'Change the canonical link element.',
    expectedOutcome: 'Not executed by this build: a canonical change needs its own capability and its own validation.',
    rollback: 'Manual: restore the previous canonical by hand.'
  },
  robots: {
    label: 'robots.txt rule',
    risk: 'high',
    manualOnly: true,
    modification: 'set-robots-rule',
    permissions: ['read-files', 'write-files'],
    summary: 'Change a robots.txt rule.',
    expectedOutcome: 'Not executed by this build: a robots.txt change can remove a whole section from crawling.',
    rollback: 'Manual: restore the previous robots.txt by hand.'
  },
  noindex: {
    label: 'Noindex directive',
    risk: 'high',
    manualOnly: true,
    modification: 'set-noindex',
    permissions: ['read-files', 'write-files'],
    summary: 'Add or remove a noindex directive.',
    expectedOutcome: 'Not executed by this build: removing noindex can expose a page, adding it can remove one.',
    rollback: 'Manual: restore the previous directive by hand.'
  },
  redirect: {
    label: 'Redirect',
    risk: 'high',
    manualOnly: true,
    modification: 'set-redirect',
    permissions: ['read-files', 'write-files'],
    summary: 'Add or change a redirect.',
    expectedOutcome: 'Not executed by this build: a redirect changes where a URL resolves for every visitor and every crawler.',
    rollback: 'Manual: restore the previous redirect by hand.'
  }
};

// The finding a check produces maps to at most one kind of change. A check with no entry here has
// no reliable modification: the work becomes a manual implementation task.
export const CHECK_TO_KIND = {
  'chk-title-missing-or-duplicate': 'page-title',
  'chk-meta-description-missing-or-duplicate': 'meta-description',
  'chk-heading-structure': 'h1-heading',
  'chk-redirecting-internal-links': 'internal-link',
  'chk-broken-internal-links': 'internal-link',
  'chk-canonical-missing': 'canonical',
  'chk-canonical-absolute': 'canonical',
  'chk-canonical-target': 'canonical',
  'chk-robots-disallowed': 'robots',
  'chk-noindex-on-linked-pages': 'noindex',
  'chk-sitemap-consistency': 'noindex',
  'chk-redirect-chains': 'redirect'
};

export function kindSpec(kind) {
  return KIND_SPECS[kind] || null;
}

export function riskFor(kind) {
  const spec = kindSpec(kind);
  return spec ? spec.risk : 'critical';
}

export function executableRisk(risk) {
  return EXECUTABLE_RISKS.includes(risk);
}

// Ids are permanent: chg-<website-id>-<0000>, allocated per website and never re-used.
export const CHANGE_ID = /^chg-web-[a-z0-9]+(?:-[a-z0-9]+)*-\d{4}$/;

export function proposalIdFor(websiteId, sequence) {
  const n = Math.max(1, Number(sequence) || 1);
  return 'chg-' + String(websiteId || '') + '-' + String(n).padStart(4, '0');
}

export function nextSequence(existingIds) {
  const used = (Array.isArray(existingIds) ? existingIds : [])
    .map((id) => Number(String(id).split('-').pop()))
    .filter((value) => Number.isFinite(value));
  return (used.length ? Math.max(...used) : 0) + 1;
}

// The fields every proposal carries. A proposal may carry no key this list omits, and the
// validator holds the demonstration record to the same list.
export const PROPOSAL_FIELDS = [
  'id', 'version', 'websiteId', 'taskId', 'checkId', 'moduleId', 'nodeIds', 'categoryId', 'kind', 'title',
  'risk', 'riskReason', 'affectedUrls', 'resources', 'resolves', 'currentState', 'proposedState',
  'modification', 'reason', 'evidence', 'expectedOutcome', 'dependencies', 'permissions', 'verification',
  'rollback', 'approval', 'status', 'statusNote', 'blockedBy', 'stateAtCreation', 'createdAt', 'updatedAt',
  'history'
];

// A manual implementation task: the work cannot be turned into a reliable, reversible modification,
// so the engine records what a person has to do instead of proposing a change.
export const MANUAL_TASK_FIELDS = ['taskId', 'websiteId', 'checkId', 'moduleId', 'kind', 'risk', 'reason', 'action', 'urls'];

// The state of one URL as a crawl observed it: the response fingerprint plus the values a change
// would alter. A proposal stores the state it was written from; the approval gate compares it with
// the newest crawl and refuses to run when the page has moved on.
export function pageState(page) {
  if (!page) return null;
  const html = page.html || {};
  const counts = html.headings && html.headings.counts ? html.headings.counts : {};
  return {
    url: page.url,
    status: page.status,
    bodyHash: page.bodyHash || '',
    title: html.title || '',
    metaDescription: html.metaDescription || '',
    h1Count: Number(counts.h1) || 0,
    h1: Array.isArray(html.headings && html.headings.h1) ? html.headings.h1 : [],
    h2: Array.isArray(html.headings && html.headings.h2) ? html.headings.h2 : [],
    canonical: Array.isArray(html.canonical) ? html.canonical : []
  };
}

export function stateHashesOf(observation) {
  const map = {};
  pagesOf(observation).forEach((page) => {
    if (page && page.url && page.bodyHash) map[page.url] = page.bodyHash;
  });
  return map;
}

// ---- planning: from a task to a proposal, or to a manual task ------------------------------------

// A candidate modification is only produced when the exact change can be derived from the crawl
// observation and the intent the owner declared. Nothing is written by guesswork and no wording is
// generated: a page title, a description or a heading comes from intent, and a link target comes
// from the redirect chain the crawl followed or from intent.
export function candidatesFor(task, observation) {
  const kind = CHECK_TO_KIND[task.checkId] || '';
  const spec = kindSpec(kind);
  if (!kind || !spec || spec.manualOnly) {
    return {
      kind,
      spec,
      candidates: [],
      manual: spec && spec.manualOnly
        ? 'A ' + spec.label.toLowerCase() + ' change is a high-risk operation: it stays manual until a dedicated execution capability exists and has been validated.'
        : 'No reliable modification can be derived from the observation for this check.'
    };
  }
  const index = pageIndex(observation);
  const out = [];
  const unresolved = [];
  const urls = Array.isArray(task.affectedUrls) ? task.affectedUrls : [];

  if (kind === 'page-title' || kind === 'meta-description') {
    const field = kind === 'page-title' ? 'titles' : 'descriptions';
    const element = kind === 'page-title' ? 'title' : 'meta-description';
    urls.forEach((url) => {
      const state = pageState(index.get(url));
      if (!state) return;
      const to = intendedValue(observation, field, url);
      const from = kind === 'page-title' ? state.title : state.metaDescription;
      if (!to) {
        unresolved.push({ url, reason: 'No intended ' + (kind === 'page-title' ? 'title' : 'description') + ' is declared for ' + pagePath(url) + ': a person has to write it.' });
        return;
      }
      if (to === from) return;
      out.push({
        url,
        resourceUrl: url,
        how: 'page',
        currentState: { [element]: from || '' },
        proposedState: { [element]: to },
        modification: {
          type: spec.modification,
          element,
          pageUrl: url,
          from: from || '',
          to,
          summary: (kind === 'page-title' ? 'Title' : 'Meta description') + ': "' + (from || '(none)') + '" → "' + to + '"'
        },
        origin: 'owner-declared intent (' + field + '[' + pagePath(url) + '])'
      });
    });
    return {
      kind,
      spec,
      candidates: out,
      unresolved,
      manual: out.length ? '' : 'No intended ' + (kind === 'page-title' ? 'title' : 'description') +
        ' is declared for the affected page(s), so no reliable replacement can be proposed: a person has to write it.'
    };
  }

  if (kind === 'h1-heading') {
    urls.forEach((url) => {
      const state = pageState(index.get(url));
      if (!state) return;
      const to = intendedValue(observation, 'headings', url);
      if (!to) {
        unresolved.push({ url, reason: 'No intended heading is declared for ' + pagePath(url) + ': a person has to decide it.' });
        return;
      }
      let mode = '';
      if (state.h1Count === 0 && state.h2.length === 1) mode = 'replace-h2';
      else if (state.h1Count === 1 && state.h1.length === 1) mode = 'replace-h1';
      if (!mode) {
        unresolved.push({ url, reason: 'The heading structure of ' + pagePath(url) + ' cannot be changed reliably (no h1 with more than one h2, or several h1): a person has to decide it.' });
        return;
      }
      const from = mode === 'replace-h2' ? state.h2[0] : state.h1[0];
      // Promoting an h2 is a structural change even when the wording stays the same; rewriting an
      // existing h1 with the wording it already has would change nothing, so that is skipped.
      if (mode === 'replace-h1' && to === from) return;
      out.push({
        url,
        resourceUrl: url,
        how: 'page',
        currentState: { h1Count: state.h1Count, h1: state.h1[0] || '', h2: state.h2.slice(0, 3) },
        proposedState: { h1Count: 1, h1: to },
        modification: {
          type: spec.modification,
          element: 'h1',
          mode,
          pageUrl: url,
          from,
          to,
          summary: 'First-level heading: "' + from + '" → "' + to + '" (' +
            (mode === 'replace-h2' ? 'the page\'s only h2 is promoted to h1' : 'the existing h1 is rewritten') + ')'
        },
        origin: 'owner-declared intent (headings[' + pagePath(url) + '])'
      });
    });
    return {
      kind,
      spec,
      candidates: out,
      manual: out.length ? '' : 'No intended heading is declared, or the page structure cannot be changed reliably (no h1 with more than one h2, or several h1): a person has to decide it.'
    };
  }

  return candidatesForLinks(kind, spec, observation, index, urls, out, unresolved);
}


function absoluteFor(value, base) {
  try {
    return new URL(String(value), base).toString();
  } catch (error) {
    return '';
  }
}

// An internal-link change: the destination is the redirect's final URL when the crawl followed one
// to a 200 response, or the target the owner declared in intent. Each source page that links to
// the target becomes one candidate, so a page with two links to the same URL is one proposal.
function candidatesForLinks(kind, spec, observation, index, urls, out, unresolved) {
  const skipped = unresolved || [];
  if (kind !== 'internal-link') {
    return { kind, spec, candidates: out, unresolved: skipped, manual: 'No modification is implemented for this kind in this build.' };
  }
  const links = linksOf(observation).filter((link) => link.internal !== false);
  const byTarget = new Map();
  links.forEach((link) => {
    const list = byTarget.get(link.to) || [];
    list.push(link);
    byTarget.set(link.to, list);
  });
  urls.forEach((targetUrl) => {
    const row = index.get(targetUrl);
    if (!row) return;
    const redirects = Array.isArray(row.redirectChain) && row.redirectChain.length > 0;
    let destination = '';
    let origin = '';
    if (redirects && row.finalUrl && Number(row.status) === 200) {
      destination = row.finalUrl;
      origin = 'the redirect chain this crawl followed (' +
        row.redirectChain.map((hop) => hop.status + ' → ' + hop.location).join(', ') + ')';
    } else {
      const declared = intendedLinkTarget(observation, targetUrl);
      if (declared) {
        destination = /^https?:\/\//i.test(declared) ? declared : absoluteFor(declared, row.url);
        origin = 'owner-declared intent (linkTargets[' + pagePath(targetUrl) + '])';
      }
    }
    if (!destination) {
      skipped.push({ url: targetUrl, reason: 'No live destination could be determined for ' + pagePath(targetUrl) + ' and none is declared in intent: a person has to choose it.' });
      return;
    }
    const sources = new Map();
    (byTarget.get(targetUrl) || []).forEach((link) => {
      if (!sources.has(link.from)) sources.set(link.from, link.anchor || '');
    });
    sources.forEach((anchor, sourceUrl) => {
      const sourcePage = index.get(sourceUrl);
      if (!sourcePage || !htmlPages({ pages: [sourcePage] }).length) {
        skipped.push({ url: sourceUrl, reason: 'The page that carries the link to ' + pagePath(targetUrl) + ' is not an HTML page this audit can edit.' });
        return;
      }
      out.push({
        url: targetUrl,
        resourceUrl: sourceUrl,
        how: 'link',
        currentState: { linkTarget: targetUrl, anchor },
        proposedState: { linkTarget: destination },
        modification: {
          type: spec.modification,
          element: 'a[href]',
          pageUrl: sourceUrl,
          targetUrl,
          to: destination,
          summary: 'Link in ' + pagePath(sourceUrl) + ': ' + targetUrl + ' → ' + destination
        },
        origin
      });
    });
  });
  return {
    kind,
    spec,
    candidates: out,
    unresolved: skipped,
    manual: out.length ? '' : 'No live destination could be determined for the link target and none is declared in intent: a person has to choose it.'
  };
}


// ---- building the proposals for one website --------------------------------------------------------

// Turn the open tasks of a website into proposals where the change is reliable, and into manual
// implementation tasks where it is not. `context` carries the website, the observation the tasks
// came from, the module registry (for the chain reference), the adapter registry, the proposals
// already recorded for this website and the time. Nothing is executed here.
export function planProposals(tasks, context) {
  const ctx = context || {};
  const websiteId = String(ctx.websiteId || '');
  const observation = ctx.observation || {};
  const at = ctx.at || new Date().toISOString();
  const existing = Array.isArray(ctx.existingProposals) ? [...ctx.existingProposals] : [];
  const adapters = ctx.adaptersDoc && Array.isArray(ctx.adaptersDoc.adapters) ? ctx.adaptersDoc.adapters : [];
  const website = ctx.website || {};
  const adapterId = website.execution && website.execution.adapterId ? website.execution.adapterId : '';
  const adapter = adapters.find((entry) => entry.id === adapterId) || null;
  const modules = ctx.modulesDoc && Array.isArray(ctx.modulesDoc.modules) ? ctx.modulesDoc.modules : [];
  const moduleById = new Map(modules.map((module) => [module.id, module]));
  const hashes = stateHashesOf(observation);
  const proposals = [];
  const revised = [];
  const created = [];
  const manualTasks = [];
  const skipped = [];
  let sequence = nextSequence(existing.map((proposal) => proposal.id));

  const list = Array.isArray(tasks) ? tasks : [];
  list.forEach((task) => {
    if (!task || (task.status !== 'open' && task.status !== 'in-progress')) return;
    if (task.findingStatus !== 'failed' && task.findingStatus !== 'observed') return;
    const planned = candidatesFor(task, observation);
    const spec = planned.spec;
    const risk = planned.kind ? riskFor(planned.kind) : 'critical';
    const manual = (reason, url) => manualTasks.push({
      taskId: task.id,
      websiteId,
      checkId: task.checkId,
      moduleId: task.moduleId,
      kind: planned.kind || '',
      risk,
      reason,
      action: task.action || '',
      urls: url ? [url] : (Array.isArray(task.affectedUrls) ? [...task.affectedUrls] : [])
    });
    const remaining = () => (Array.isArray(planned.unresolved) ? planned.unresolved : [])
      .forEach((entry) => manual(entry.reason, entry.url));

    if (!planned.kind) return manual(planned.manual);
    if (!spec || spec.manualOnly) return manual(planned.manual);
    if (!planned.candidates.length) return manual(planned.manual);
    if (!adapter || adapter.state !== 'implemented') {
      return manual('No execution adapter is registered and implemented for this website' + (adapterId ? ' (declared: ' + adapterId + ')' : '') + ', so the change stays a manual task.');
    }
    if (!Array.isArray(adapter.kinds) || !adapter.kinds.includes(planned.kind)) {
      return manual('The adapter ' + adapter.id + ' cannot make a ' + spec.label.toLowerCase() + ' change: it supports ' + (adapter.kinds || []).join(', ') + '.');
    }
    const missingPermissions = spec.permissions.filter((permission) => !(adapter.permissions || []).includes(permission));
    if (missingPermissions.length) {
      return manual('The adapter ' + adapter.id + ' does not declare the permission this change needs: ' + missingPermissions.join(', ') + '.');
    }
    // Any URL the engine could not derive a reliable change for is still work: it becomes a manual
    // implementation task of its own rather than being dropped.
    remaining();

    planned.candidates.forEach((candidate) => {
      const prior = existing.find((proposal) =>
        proposal && proposal.taskId === task.id && proposal.kind === planned.kind &&
        proposal.resources && proposal.resources[0] && proposal.resources[0].url === candidate.resourceUrl &&
        proposal.status !== 'rolled-back' && proposal.status !== 'rejected');
      const modificationKey = candidate.modification.to + '|' + (candidate.modification.from || '') + '|' + (candidate.modification.mode || '');
      if (prior && prior.modification) {
        const priorKey = prior.modification.to + '|' + (prior.modification.from || '') + '|' + (prior.modification.mode || '');
        if (priorKey === modificationKey) {
          skipped.push({ proposalId: prior.id, reason: 'the same change is already proposed' });
          return;
        }
        // The intended state moved on: a new version of the same proposal. The old approval no
        // longer applies to it, and the gate refuses an approval recorded against an earlier version.
        const next = {
          ...prior,
          version: (Number(prior.version) || 1) + 1,
          modification: candidate.modification,
          currentState: candidate.currentState,
          proposedState: candidate.proposedState,
          stateAtCreation: stateFor(candidate, hashes),
          status: 'awaiting-review',
          statusNote: 'Revised: the intended state changed since version ' + (Number(prior.version) || 1) + '.',
          blockedBy: [],
          approval: { status: 'none', version: null, actor: '', note: '', decidedAt: null, stateHashes: null },
          updatedAt: at,
          history: [...(prior.history || []), { at, event: 'revised', note: 'Version ' + ((Number(prior.version) || 1) + 1) + ' proposed: ' + candidate.modification.summary }]
        };
        proposals.push(next);
        revised.push(next);
        return;
      }
      const id = proposalIdFor(websiteId, sequence);
      sequence += 1;
      const record = newProposal({
        id, websiteId, at, task, planned, spec, risk, candidate, hashes, module: moduleById.get(task.moduleId) || {}
      });
      proposals.push(record);
      created.push(record);
    });
  });

  return { proposals, created, revised, manualTasks, skipped };
}


// One new proposal record, with every field the contract declares.
function newProposal(input) {
  const { id, websiteId, at, task, planned, spec, risk, candidate, module, hashes } = input;
  return {
    id,
    version: 1,
    websiteId,
    taskId: task.id,
    checkId: task.checkId,
    moduleId: task.moduleId,
    nodeIds: [...(task.nodeIds || [])],
    categoryId: module.categoryId || '',
    kind: planned.kind,
    title: (task.title || task.checkId) + ' — ' + spec.label.toLowerCase(),
    risk,
    riskReason: risk === 'low'
      ? 'A reversible text edit to one page that the audit re-reads on the next crawl. ' + spec.summary
      : 'A ' + spec.label.toLowerCase() + ' change alters what an engine may do with a URL: ' + spec.summary,
    affectedUrls: [candidate.url],
    resources: [{ url: candidate.resourceUrl, role: candidate.resourceUrl === candidate.url ? 'page' : 'source page' }],
    resolves: {
      checkId: task.checkId,
      urls: [candidate.url],
      resource: candidate.resourceUrl,
      how: candidate.how || 'page'
    },
    currentState: candidate.currentState,
    proposedState: candidate.proposedState,
    modification: candidate.modification,
    reason: (task.issue || '') + ' The change is derived from ' + candidate.origin + '. The audit did not generate any wording.',
    evidence: {
      findingId: task.findingId || '',
      runId: task.lastRunId || '',
      checkId: task.checkId,
      findingStatus: task.findingStatus,
      judgement: task.judgement || 'observation',
      intent: candidate.origin
    },
    expectedOutcome: spec.expectedOutcome,
    dependencies: moduleDependencies(task),
    permissions: [...spec.permissions],
    verification: {
      checkId: task.checkId,
      method: 'Re-crawl the website, re-run the audit checks against the new crawl, and compare the finding for ' +
        task.checkId + ' before and after. The task resolves when the check passes on a complete crawl.',
      urls: [candidate.url],
      detects: ['whether the specific issue is resolved for ' + pagePath(candidate.url), 'unintended changes to other URLs', 'new failed checks']
    },
    rollback: { method: spec.rollback, snapshotRequired: true },
    approval: { status: 'none', version: null, actor: '', note: '', decidedAt: null, stateHashes: null },
    status: 'draft',
    statusNote: '',
    blockedBy: [],
    stateAtCreation: stateFor(candidate, hashes),
    createdAt: at,
    updatedAt: at,
    history: [{ at, event: 'proposed', note: 'Draft proposal from ' + task.id + ': ' + candidate.modification.summary }]
  };
}

function moduleDependencies(task) {
  return (Array.isArray(task.dependencies) ? task.dependencies : []).map((dependency) => ({
    type: 'module',
    moduleId: dependency.moduleId,
    name: dependency.name || dependency.moduleId,
    blocking: false,
    reason: 'Declared dependency of the module in the orchestration plan; recorded for the trace, not a gate.'
  }));
}

// State hashes for the URLs a change reads: the resource it edits, and the URL the finding names.
// A proposal is stale when either has moved since it was written.
export function stateFor(candidate, hashes) {
  const out = {};
  [candidate.resourceUrl, candidate.url].forEach((url) => {
    if (url && hashes && hashes[url]) out[url] = hashes[url];
  });
  return out;
}


// ---- approval and the gate -------------------------------------------------------------------------

// Record an approval against the exact proposal version and the website state it was written for.
// The approval is a separate record: the proposal keeps its history and the gate reads both.
export function approvalRecord(proposal, context) {
  const ctx = context || {};
  return {
    proposalId: proposal.id,
    version: Number(proposal.version) || 1,
    status: 'approved',
    actor: String(ctx.actor || '').trim() || 'owner',
    note: String(ctx.note || '').trim(),
    decidedAt: ctx.at || new Date().toISOString(),
    stateHashes: { ...(proposal.stateAtCreation || {}) }
  };
}

export function approvedProposal(proposal, record) {
  return {
    ...proposal,
    status: 'approved',
    statusNote: 'Approved by ' + record.actor + ' against version ' + record.version + '.',
    blockedBy: [],
    approval: {
      status: 'approved',
      version: record.version,
      actor: record.actor,
      note: record.note,
      decidedAt: record.decidedAt,
      stateHashes: { ...(record.stateHashes || {}) }
    },
    updatedAt: record.decidedAt,
    history: [...(proposal.history || []), { at: record.decidedAt, event: 'approved', note: 'Approved by ' + record.actor + ' against version ' + record.version + '.' }]
  };
}

export function rejectedProposal(proposal, context) {
  const ctx = context || {};
  const at = ctx.at || new Date().toISOString();
  const actor = String(ctx.actor || '').trim() || 'owner';
  const note = String(ctx.note || '').trim();
  return {
    ...proposal,
    status: 'rejected',
    statusNote: 'Rejected by ' + actor + (note ? ': ' + note : '.'),
    approval: {
      status: 'rejected',
      version: Number(proposal.version) || 1,
      actor,
      note,
      decidedAt: at,
      stateHashes: null
    },
    updatedAt: at,
    history: [...(proposal.history || []), { at, event: 'rejected', note: 'Rejected by ' + actor + (note ? ': ' + note : '.') + ' A rejected proposal cannot be executed.' }]
  };
}


// The one gate every write goes through. `context` carries the adapter record, the state hashes
// from the newest crawl, the other proposals and the executions recorded for this proposal.
// A blocker is a reason the change must not run now; it is reported, never swallowed.
export function approvalGate(proposal, context) {
  const ctx = context || {};
  const blockers = [];
  const add = (code, message) => blockers.push({ code, message });
  if (!proposal) {
    add('missing-proposal', 'No proposal was found.');
    return { ok: false, blockers, stale: [] };
  }
  const status = proposal.status;
  if (status === 'rejected') {
    add('rejected', 'The proposal was rejected: a rejected change cannot be executed.');
  } else if (status === 'blocked') {
    add('blocked', 'The proposal is blocked: ' + (proposal.statusNote || 'a requirement is missing') + '.');
  } else if (!EXECUTABLE_STATUSES.includes(status)) {
    add('not-approved', 'The proposal is "' + (PROPOSAL_STATUS_LABELS[status] || status) + '": it needs an explicit approval before any write.');
  }
  const approval = proposal.approval || {};
  if (approval.status !== 'approved') {
    if (status !== 'rejected') add('not-approved', 'No approval is recorded for this proposal.');
  } else if (Number(approval.version) !== Number(proposal.version)) {
    add('approval-version-mismatch', 'The approval was recorded against version ' + approval.version + ' but the proposal is now version ' +
      proposal.version + ': it has to be approved again.');
  }
  if (!executableRisk(proposal.risk)) {
    add('risk-manual-only', 'A ' + (RISK_LABELS[proposal.risk] || proposal.risk).toLowerCase() +
      ' change stays manual: no execution capability for it has been implemented and validated.');
  }
  const spec = kindSpec(proposal.kind);
  const adapter = ctx.adapter || null;
  if (!adapter) {
    add('no-adapter', 'No execution adapter is registered for this website.');
  } else if (adapter.state !== 'implemented') {
    add('no-adapter', 'The adapter ' + adapter.id + ' is ' + adapter.state + ': ' + (adapter.capabilityMissing || 'it cannot write.'));
  } else {
    if (!Array.isArray(adapter.kinds) || !adapter.kinds.includes(proposal.kind)) {
      add('adapter-cannot-change', 'The adapter ' + adapter.id + ' cannot make a ' + proposal.kind + ' change.');
    }
    const required = Array.isArray(proposal.permissions) && proposal.permissions.length ? proposal.permissions : (spec ? spec.permissions : []);
    const missing = required.filter((permission) => !(adapter.permissions || []).includes(permission));
    if (missing.length) {
      add('missing-permission', 'The adapter ' + adapter.id + ' does not declare the permission(s) this change needs: ' + missing.join(', ') + '.');
    }
    const capabilities = Array.isArray(adapter.capabilities) ? adapter.capabilities : [];
    ['capture-pre-state', 'rollback'].forEach((needed) => {
      if (!capabilities.includes(needed)) {
        add('missing-backup', 'The adapter ' + adapter.id + ' cannot ' + (needed === 'rollback' ? 'roll back' : 'capture the pre-change state') +
          ' this change: a backup and a rollback path are required before any write.');
      }
    });
  }
  if (!proposal.verification || !proposal.verification.checkId || !proposal.verification.method) {
    add('missing-verification', 'The proposal states no verification requirement: a change that cannot be verified is not executed.');
  }
  if (!proposal.rollback || !proposal.rollback.method) {
    add('missing-rollback', 'The proposal states no rollback method: a change that cannot be reversed is not executed.');
  }
  (Array.isArray(proposal.dependencies) ? proposal.dependencies : []).forEach((dependency) => {
    if (dependency && dependency.type === 'proposal' && dependency.blocking) {
      const other = (Array.isArray(ctx.proposals) ? ctx.proposals : []).find((entry) => entry && entry.id === dependency.proposalId);
      const state = other ? other.status : 'missing';
      if (!['verified', 'rolled-back', 'rejected'].includes(state)) {
        add('dependency-open', 'It waits for ' + dependency.proposalId + ', which is ' + (PROPOSAL_STATUS_LABELS[state] || state) + '.');
      }
    }
  });
  const hashes = ctx.currentHashes || {};
  const stale = [];
  const created = proposal.stateAtCreation || {};
  Object.keys(created).forEach((url) => {
    if (!hashes[url]) stale.push({ url, reason: 'the URL is not in the newest crawl' });
    else if (hashes[url] !== created[url]) stale.push({ url, reason: 'the page has changed since the proposal was written' });
  });
  if (stale.length) {
    add('stale-state', 'The website state has moved on: ' + stale.map((entry) => pagePath(entry.url) + ' (' + entry.reason + ')').join('; ') +
      '. The proposal has to be re-planned before it runs.');
  }
  const executions = Array.isArray(ctx.executions) ? ctx.executions : [];
  const ran = executions.find((entry) => entry && entry.status !== 'refused' && entry.status !== 'failed' &&
    Number(entry.version) === Number(proposal.version));
  if (ran) {
    add('already-executed', 'This proposal version was already executed (' + ran.id + ', ' + (ran.status || 'executed') + '): a change runs once.');
  }
  return { ok: blockers.length === 0, blockers, stale };
}


// ---- verification and summary ------------------------------------------------------------------------

// Compare the finding for the check before and after a change. Nothing is called a success unless
// the specific issue is resolved on a complete crawl and nothing new broke.
export function verificationResult(proposal, before, after) {
  const checkId = proposal.resolves && proposal.resolves.checkId ? proposal.resolves.checkId : proposal.checkId;
  const targets = (proposal.resolves && Array.isArray(proposal.resolves.urls) ? proposal.resolves.urls : proposal.affectedUrls) || [];
  const beforeFindings = Array.isArray(before && before.findings) ? before.findings : [];
  const afterFindings = Array.isArray(after && after.findings) ? after.findings : [];
  const beforeFinding = beforeFindings.find((finding) => finding.checkId === checkId) || null;
  const afterFinding = afterFindings.find((finding) => finding.checkId === checkId) || null;
  const beforeOpen = beforeFindings
    .filter((finding) => finding.status === 'failed' || finding.status === 'observed')
    .map((finding) => finding.checkId);
  const afterFailed = afterFindings.filter((finding) => finding.status === 'failed').map((finding) => finding.checkId);
  const newFailures = afterFailed.filter((id) => !beforeOpen.includes(id));
  const afterStatus = afterFinding ? afterFinding.status : 'insufficient-data';
  const afterUrls = afterFinding && Array.isArray(afterFinding.affectedUrls) ? afterFinding.affectedUrls : [];
  // A page change is resolved when the page is no longer named by the finding. A link change is
  // resolved when the source page no longer carries an offending link: the finding's own observed
  // link list is the evidence, so pointing the link at another broken URL is not a resolution.
  const how = proposal.resolves && proposal.resolves.how === 'link' ? 'link' : 'page';
  const resource = proposal.resolves && proposal.resolves.resource ? proposal.resolves.resource : '';
  const linkEvidence = afterFinding && afterFinding.observed && Array.isArray(afterFinding.observed.links)
    ? afterFinding.observed.links
    : null;
  const offendingFromResource = linkEvidence && resource
    ? linkEvidence.filter((link) => link && link.from === resource)
    : [];
  const destination = proposal.modification && proposal.modification.to ? proposal.modification.to : '';
  const targetStillLinked = offendingFromResource.some((link) => targets.includes(link.to)) ||
    (!linkEvidence && targets.some((url) => afterUrls.includes(url)));
  const destinationOffending = Boolean(destination) &&
    (offendingFromResource.some((link) => link.to === destination) || afterUrls.includes(destination));
  const stillAffected = targets.filter((url) => afterUrls.includes(url));
  const resolved = targets.filter((url) => !stillAffected.includes(url));
  const incomplete = (after && after.complete === false) ||
    ['insufficient-data', 'blocked', 'not-implemented', 'not-applicable'].includes(afterStatus);
  const checkResolved = afterStatus === 'passed';
  const issueResolved = checkResolved ||
    (how === 'link' ? (!targetStillLinked && !destinationOffending) : (targets.length > 0 && resolved.length === targets.length));
  let outcome = 'verified';
  if (incomplete) outcome = 'incomplete';
  else if (!issueResolved || newFailures.length) outcome = 'failed';
  let reasoning;
  if (incomplete) {
    reasoning = 'The verification crawl was incomplete or the check could not run (' + afterStatus + '): this is not recorded as a success.';
  } else if (outcome === 'verified') {
    reasoning = (checkResolved ? 'The check passes on the re-crawl.' : 'The specific issue is resolved for ' + resolved.length + ' of ' +
      targets.length + ' URL(s); the check stays open for the others.') + ' No new failed check.';
  } else {
    reasoning = (issueResolved ? '' : 'The check still reports the issue for ' + stillAffected.length + ' of ' + targets.length + ' URL(s). ') +
      (newFailures.length ? 'New failed check(s): ' + newFailures.join(', ') + '.' : '');
  }
  return {
    outcome,
    checkId,
    checkResolved,
    issueResolved,
    targets,
    resolvedUrls: resolved,
    stillAffectedUrls: stillAffected,
    beforeStatus: beforeFinding ? beforeFinding.status : '',
    afterStatus,
    newFailures,
    reasoning: reasoning.trim()
  };
}

export function proposalSummary(proposals) {
  const list = Array.isArray(proposals) ? proposals : [];
  const byStatus = {};
  PROPOSAL_STATUSES.forEach((status) => { byStatus[status] = 0; });
  const byRisk = {};
  RISK_LEVELS.forEach((risk) => { byRisk[risk] = 0; });
  list.forEach((proposal) => {
    if (!proposal) return;
    byStatus[proposal.status] = (byStatus[proposal.status] || 0) + 1;
    if (proposal.risk) byRisk[proposal.risk] = (byRisk[proposal.risk] || 0) + 1;
  });
  const rollbackReady = list.filter((proposal) => rollbackAvailable(proposal)).length;
  return {
    total: list.length,
    byStatus,
    byRisk,
    awaitingReview: (byStatus['awaiting-review'] || 0) + (byStatus.draft || 0),
    approved: (byStatus.approved || 0) + (byStatus.scheduled || 0),
    executed: (byStatus.implemented || 0) + (byStatus['verification-pending'] || 0) + (byStatus.verified || 0) +
      (byStatus['verification-failed'] || 0) + (byStatus['rolled-back'] || 0),
    verified: byStatus.verified || 0,
    verificationFailed: byStatus['verification-failed'] || 0,
    rolledBack: byStatus['rolled-back'] || 0,
    blocked: byStatus.blocked || 0,
    rejected: byStatus.rejected || 0,
    rollbackAvailable: rollbackReady
  };
}

export function rollbackAvailable(proposal) {
  return Boolean(proposal && ROLLBACK_AVAILABLE_STATUSES.includes(proposal.status));
}

