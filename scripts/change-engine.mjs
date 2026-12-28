// change-engine.mjs — M11: the controlled change lifecycle, orchestrated against the private store.
//
// The lifecycle is: plan a proposal from an audit task → approve the exact version → capture the
// pre-change state → apply through an execution adapter → re-crawl and re-audit → verify the
// specific issue is resolved and nothing else broke → roll back to the captured state if asked,
// and verify the rollback. Every step is recorded in audit/smc-audit.sqlite (gitignored).
//
// Nothing here is a dashboard action and nothing here is a claim about rankings: a verified change
// means the technical issue the check observed is resolved on the next crawl. Whether traffic or
// revenue followed is measurement (Milestone 12) and is never asserted here.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { auditObservation, crawlWebsite } from './audit.mjs';
import { openStore, ROOT, snapshotFor, proposalView } from './audit-store.mjs';
import { adapterFor } from './exec-adapters.mjs';
import { copyFixtureSite, startFixtureSite } from './fixture-site.mjs';
import { pagesOf } from '../assets/js/audit-rules.js';
import * as rules from '../assets/js/change-rules.js';

const MODULES_FILE = path.join(ROOT, 'data', 'optimisation-modules.json');
const ADAPTERS_FILE = path.join(ROOT, 'data', 'execution-adapters.json');

export function loadModulesDoc() {
  return JSON.parse(fs.readFileSync(MODULES_FILE, 'utf8'));
}

export function loadAdaptersDoc() {
  return JSON.parse(fs.readFileSync(ADAPTERS_FILE, 'utf8'));
}

export function requireWebsite(store, websiteId) {
  const website = store.getWebsite(websiteId);
  if (!website) throw new Error('No website "' + websiteId + '" in the private store. Register it first: npm run audit -- add --id ' + (websiteId || 'web-x') + ' --domain … --base https://…');
  return website;
}

export function requireProposal(store, proposalId) {
  const proposal = store.getProposal(proposalId);
  if (!proposal) throw new Error('No proposal "' + proposalId + '" in the private store. List them: npm run change -- list --website <id>');
  return proposal;
}

// The newest stored crawl of a website, in the shape the checks read, with the website's declared
// intent attached.
export function observationOf(store, websiteId) {
  const crawl = store.latestCrawl(websiteId);
  if (!crawl) return null;
  const website = store.getWebsite(websiteId);
  const observation = { ...crawl, crawlId: crawl.crawlId, intent: (website && website.intent) || null };
  delete observation.websiteId;
  return observation;
}

export function currentHashes(store, websiteId) {
  const observation = observationOf(store, websiteId);
  return observation ? rules.stateHashesOf(observation) : {};
}

export function adapterContext(store, websiteId, options) {
  const opts = options || {};
  const website = requireWebsite(store, websiteId);
  const adaptersDoc = loadAdaptersDoc();
  const adapterId = website.execution && website.execution.adapterId ? website.execution.adapterId : '';
  const root = opts.root || (website.execution && website.execution.root) || '';
  const found = adapterFor(adaptersDoc, adapterId, { root });
  return { website, adaptersDoc, adapterId, record: found.record, adapter: found.adapter, root };
}

// ---- planning ---------------------------------------------------------------------------------------

// Turn the open tasks of a website into proposals (and manual tasks where no reliable change can be
// derived), store them, and submit the new drafts for review. Nothing is approved or executed here.
export function planForWebsite(store, websiteId, options) {
  const opts = options || {};
  const at = opts.at || new Date().toISOString();
  const website = requireWebsite(store, websiteId);
  const observation = observationOf(store, websiteId);
  if (!observation) throw new Error('No crawl is stored for ' + websiteId + ': run the audit first (npm run audit -- run --website ' + websiteId + ').');
  const tasks = store.tasksFor(websiteId);
  const existing = store.listProposals(websiteId);
  const adaptersDoc = loadAdaptersDoc();
  const planned = rules.planProposals(tasks, {
    websiteId,
    observation,
    website,
    modulesDoc: loadModulesDoc(),
    adaptersDoc,
    existingProposals: existing,
    at
  });
  const saved = [];
  planned.proposals.forEach((proposal) => {
    const submitted = opts.submit === false ? proposal : {
      ...proposal,
      status: 'awaiting-review',
      statusNote: 'Submitted for review. Nothing is written until it is approved and executed.',
      updatedAt: at,
      history: [...(proposal.history || []), { at, event: 'submitted', note: 'Awaiting review: an explicit approval is required before any write.' }]
    };
    const record = store.saveProposal(submitted);
    store.addEvent({
      websiteId,
      proposalId: record.id,
      at,
      type: existing.some((prior) => prior.id === record.id) ? 'revised' : 'proposed',
      note: record.modification.summary
    });
    saved.push(record);
  });
  return {
    websiteId,
    created: saved.filter((proposal) => !existing.some((prior) => prior.id === proposal.id)),
    revised: saved.filter((proposal) => existing.some((prior) => prior.id === proposal.id)),
    manualTasks: planned.manualTasks,
    skipped: planned.skipped,
    proposals: store.listProposals(websiteId)
  };
}

export function submitProposal(store, proposalId, context) {
  const ctx = context || {};
  const at = ctx.at || new Date().toISOString();
  const proposal = requireProposal(store, proposalId);
  if (proposal.status !== 'draft') return { ok: false, error: 'Only a draft can be submitted; this proposal is "' + proposal.status + '".' };
  const next = store.saveProposal({
    ...proposal,
    status: 'awaiting-review',
    statusNote: 'Submitted for review. Nothing is written until it is approved and executed.',
    updatedAt: at,
    history: [...(proposal.history || []), { at, event: 'submitted', note: 'Awaiting review.' }]
  });
  store.addEvent({ websiteId: next.websiteId, proposalId: next.id, at, type: 'submitted', note: next.modification.summary });
  return { ok: true, proposal: next };
}


// ---- approval --------------------------------------------------------------------------------------

// Approval applies to the exact proposal version and to the website state it was written from: it
// is refused when the newest crawl shows a different page, and a later revision needs a new approval.
export function approveProposal(store, proposalId, context) {
  const ctx = context || {};
  const at = ctx.at || new Date().toISOString();
  const proposal = requireProposal(store, proposalId);
  if (proposal.status !== 'awaiting-review') {
    return { ok: false, error: 'A proposal in state "' + proposal.status + '" cannot be approved: only one awaiting review can.' };
  }
  const hashes = currentHashes(store, proposal.websiteId);
  const stale = Object.keys(proposal.stateAtCreation || {}).filter((url) => hashes[url] !== proposal.stateAtCreation[url]);
  if (stale.length) {
    store.addEvent({
      websiteId: proposal.websiteId, proposalId: proposal.id, at, type: 'approval-refused',
      note: 'The website state has moved on since the proposal was written: ' + stale.join(', ')
    });
    return { ok: false, error: 'stale', stale };
  }
  const record = rules.approvalRecord(proposal, { actor: ctx.actor, note: ctx.note, at });
  store.addApproval(record);
  const next = store.saveProposal(rules.approvedProposal(proposal, record));
  store.addEvent({ websiteId: next.websiteId, proposalId: next.id, at, type: 'approved', note: 'Approved by ' + record.actor + ' against version ' + record.version + '.' });
  return { ok: true, proposal: next, approval: record };
}

export function rejectProposal(store, proposalId, context) {
  const ctx = context || {};
  const at = ctx.at || new Date().toISOString();
  const proposal = requireProposal(store, proposalId);
  if (['verified', 'rolled-back'].includes(proposal.status)) {
    return { ok: false, error: 'A proposal that has already run cannot be rejected: roll it back instead.' };
  }
  const next = store.saveProposal(rules.rejectedProposal(proposal, { actor: ctx.actor, note: ctx.note, at }));
  store.addApproval({ ...rules.approvalRecord(proposal, { actor: ctx.actor, note: ctx.note, at }), status: 'rejected' });
  store.addEvent({ websiteId: next.websiteId, proposalId: next.id, at, type: 'rejected', note: next.statusNote });
  return { ok: true, proposal: next };
}

export function scheduleProposal(store, proposalId, context) {
  const ctx = context || {};
  const at = ctx.at || new Date().toISOString();
  const proposal = requireProposal(store, proposalId);
  if (proposal.status !== 'approved') {
    return { ok: false, error: 'Only an approved proposal can be scheduled; this one is "' + proposal.status + '".' };
  }
  const next = store.saveProposal({
    ...proposal,
    status: 'scheduled',
    statusNote: 'Scheduled for ' + (ctx.scheduledFor || 'the next execution run') + '.',
    updatedAt: at,
    history: [...(proposal.history || []), { at, event: 'scheduled', note: 'Scheduled for ' + (ctx.scheduledFor || 'the next execution run') + '.' }]
  });
  store.addEvent({ websiteId: next.websiteId, proposalId: next.id, at, type: 'scheduled', note: next.statusNote });
  return { ok: true, proposal: next };
}


// ---- execution -------------------------------------------------------------------------------------

function adapterContextFor(store, proposal, rootOverride) {
  const website = requireWebsite(store, proposal.websiteId);
  const adaptersDoc = loadAdaptersDoc();
  const adapterId = website.execution && website.execution.adapterId ? website.execution.adapterId : '';
  const root = rootOverride || (website.execution && website.execution.root) || '';
  const found = adapterFor(adaptersDoc, adapterId, { root });
  return { website, adapterId, record: found.record, adapter: found.adapter, root };
}

// Every write goes through here: the gate is consulted first, a refusal is recorded as a refused
// attempt (never a success), the pre-change state is captured, the change is applied, and the
// verification runs straight away on a fresh crawl.
export async function executeProposal(store, proposalId, options) {
  const opts = options || {};
  const at = opts.at || new Date().toISOString();
  const proposal = requireProposal(store, proposalId);
  const ctx = adapterContextFor(store, proposal, opts.root);
  const gate = rules.approvalGate(proposal, {
    adapter: ctx.record,
    currentHashes: currentHashes(store, proposal.websiteId),
    proposals: store.listProposals(proposal.websiteId),
    executions: store.executionsFor(proposal.id)
  });
  const refuse = (blockers, status) => {
    const execution = store.beginExecution({ proposalId: proposal.id, version: proposal.version, adapterId: ctx.adapterId, status: 'refused', startedAt: at });
    store.finishExecution(execution.id, { status: status || 'refused', blockers, finishedAt: at });
    store.addEvent({ websiteId: proposal.websiteId, proposalId: proposal.id, at, type: 'execution-refused', note: blockers.map((entry) => entry.message).join(' ') });
    return { ok: false, blockers, executionId: execution.id };
  };
  if (!gate.ok || !ctx.adapter) {
    const blockers = gate.blockers.length ? gate.blockers : [{ code: 'no-adapter', message: 'No execution adapter is available for this website.' }];
    return refuse(blockers);
  }
  const prereq = ctx.adapter.validatePrerequisites(proposal);
  if (!prereq.ok) return refuse(prereq.problems.map((problem) => ({ code: 'prerequisite', message: problem })));
  const dry = ctx.adapter.dryRun(proposal);
  if (!dry.ok) return refuse([{ code: 'dry-run', message: dry.problem || 'the dry run failed' }]);
  if (!dry.willChange) return refuse([{ code: 'no-change', message: 'the change would leave the page exactly as it is' }]);

  const before = ctx.adapter.readCurrentState(proposal);
  const execution = store.beginExecution({
    proposalId: proposal.id, version: proposal.version, adapterId: ctx.adapterId, status: 'executing', startedAt: at,
    dryRun: { file: dry.file, beforeHash: dry.beforeHash, afterHash: dry.afterHash, observedBefore: dry.observedBefore, observedAfter: dry.observedAfter, summary: dry.summary },
    before
  });
  let working = store.saveProposal({
    ...proposal,
    status: 'executing',
    statusNote: 'Executing through ' + ctx.adapterId + '.',
    updatedAt: at,
    history: [...(proposal.history || []), { at, event: 'executing', note: 'Dry run: ' + dry.summary }]
  });
  const snapshot = ctx.adapter.capturePreState(proposal);
  store.addSnapshot({ proposalId: proposal.id, executionId: execution.id, capturedAt: snapshot.capturedAt, files: snapshot.files });
  if (!snapshot.files.length) {
    const blockedAt = new Date().toISOString();
    store.finishExecution(execution.id, { status: 'failed', error: 'no pre-change state was captured', finishedAt: blockedAt });
    working = store.saveProposal({
      ...working, status: 'blocked', statusNote: 'No pre-change snapshot could be captured: the change was not written.',
      blockedBy: [{ code: 'missing-backup', message: 'No pre-change snapshot could be captured.' }], updatedAt: blockedAt,
      history: [...(working.history || []), { at: blockedAt, event: 'blocked', note: 'A backup is required before any write.' }]
    });
    return { ok: false, error: 'no pre-change state was captured', executionId: execution.id };
  }
  const applied = ctx.adapter.apply(proposal);
  if (!applied.ok) {
    const failedAt = new Date().toISOString();
    store.finishExecution(execution.id, { status: 'failed', error: applied.problem, finishedAt: failedAt });
    working = store.saveProposal({
      ...working, status: 'blocked', statusNote: 'The adapter could not apply the change: ' + applied.problem,
      blockedBy: [{ code: 'apply-failed', message: applied.problem }], updatedAt: failedAt,
      history: [...(working.history || []), { at: failedAt, event: 'apply-failed', note: applied.problem }]
    });
    store.addEvent({ websiteId: proposal.websiteId, proposalId: proposal.id, at: failedAt, type: 'execution-failed', note: applied.problem });
    return { ok: false, error: applied.problem, executionId: execution.id };
  }
  return finishExecution(store, working, { execution, applied, dry, snapshot, ctx, opts });
}


// After the adapter has written: record what it read back, move the proposal to verification
// pending, and verify against a fresh crawl. The verification result decides the status; nothing
// here can mark a change verified without the re-crawl and the re-audit.
async function finishExecution(store, working, input) {
  const { execution, applied, dry, snapshot, ctx, opts } = input;
  const appliedAt = applied.appliedAt || new Date().toISOString();
  const afterState = ctx.adapter.readResultState(working);
  const adapterVerify = ctx.adapter.verify(working);
  store.finishExecution(execution.id, { status: 'implemented', appliedAt, files: applied.files, after: afterState, adapterVerify });
  const pending = store.saveProposal({
    ...working,
    status: 'verification-pending',
    statusNote: 'Applied; verification pending.',
    updatedAt: appliedAt,
    history: [...(working.history || []), {
      at: appliedAt,
      event: 'implemented',
      note: (applied.files || []).map((file) => file.file + ' changed').join(', ') + ' · adapter read-back: ' + adapterVerify.detail
    }]
  });
  store.addEvent({ websiteId: pending.websiteId, proposalId: pending.id, at: appliedAt, type: 'implemented', note: pending.statusNote });
  const verification = await runVerification(store, pending, { executionId: execution.id, crawlOptions: opts.crawlOptions, at: opts.verifyAt });
  return {
    ok: true,
    executionId: execution.id,
    dryRun: dry,
    adapterVerify,
    snapshot: { id: execution.id, files: snapshot.files.map((file) => ({ file: file.file, url: file.url, sha256: file.sha256 })) },
    verification,
    proposal: store.getProposal(working.id)
  };
}

// ---- verification ----------------------------------------------------------------------------------

function changedUrlsBetween(previousHashes, afterObservation) {
  const before = previousHashes || {};
  const changed = [];
  pagesOf(afterObservation).forEach((page) => {
    if (!page || !page.url) return;
    const prior = before[page.url];
    if (prior === undefined) return;
    if ((page.bodyHash || '') !== prior) changed.push(page.url);
  });
  return changed;
}


// Re-crawl the website, re-run the audit and compare. `options.crawlOptions` lets a caller scope the
// verification crawl (the lifecycle demonstration uses a tiny page limit to prove that an
// incomplete crawl is never recorded as a success).
export async function runVerification(store, proposal, options) {
  const opts = options || {};
  const at = opts.at || new Date().toISOString();
  const website = requireWebsite(store, proposal.websiteId);
  const executionId = opts.executionId || '';
  const beforeRunId = (proposal.evidence && proposal.evidence.runId) || '';
  const beforeFindings = beforeRunId ? store.findingsForRun(beforeRunId) : [];
  // What the site looked like immediately before this change: the newest stored crawl. A page that
  // changed in an earlier, verified change is not an unintended change of this one.
  const previousHashes = currentHashes(store, proposal.websiteId);
  const urls = (proposal.resolves && Array.isArray(proposal.resolves.urls) ? proposal.resolves.urls : proposal.affectedUrls) || [];
  const crawl = await crawlWebsite(store, website, { ...(opts.crawlOptions || {}), includeUrls: urls });
  const observation = { ...crawl.observation, crawlId: crawl.id };
  const audit = auditObservation(store, proposal.websiteId, observation, 'verification', {});
  const afterFindings = audit.findings;
  const truncated = Boolean(crawl.observation.summary && crawl.observation.summary.truncated === true);
  const complete = !truncated && afterFindings.every((finding) => finding.complete !== false);
  const result = rules.verificationResult(proposal, { findings: beforeFindings }, { findings: afterFindings, complete });
  const changed = changedUrlsBetween(previousHashes, crawl.observation);
  const resources = new Set((proposal.resources || []).map((resource) => resource.url));
  const unintended = changed.filter((url) => !resources.has(url));
  if (result.outcome === 'verified' && unintended.length) {
    result.outcome = 'failed';
    result.issueResolved = false;
    result.reasoning = result.reasoning + ' Unintended change(s) on ' + unintended.length + ' other URL(s): ' + unintended.join(', ') + '.';
  }
  const checkFinding = afterFindings.find((finding) => finding.checkId === (proposal.resolves && proposal.resolves.checkId));
  const observationRecord = store.addObservation({
    proposalId: proposal.id,
    executionId,
    kind: opts.kind || 'post-change',
    capturedAt: at,
    crawlId: crawl.id,
    runId: audit.run.id,
    complete,
    changedUrls: changed,
    unintendedUrls: unintended,
    check: checkFinding ? {
      checkId: checkFinding.checkId,
      status: checkFinding.status,
      affectedUrls: Array.isArray(checkFinding.affectedUrls) ? checkFinding.affectedUrls.slice(0, 20) : [],
      explanation: checkFinding.explanation
    } : null
  });
  const verification = store.addVerification({
    proposalId: proposal.id,
    executionId,
    outcome: result.outcome,
    verifiedAt: at,
    ...result,
    unintendedChanges: unintended,
    changedUrls: changed,
    crawlId: crawl.id,
    runId: audit.run.id,
    observationId: observationRecord.id
  });
  const current = store.getProposal(proposal.id) || proposal;
  const nextStatus = result.outcome === 'verified' ? 'verified'
    : result.outcome === 'failed' ? 'verification-failed' : 'verification-pending';
  const nextNote = result.outcome === 'verified'
    ? 'Verified on re-crawl ' + crawl.id + ': ' + result.reasoning
    : result.outcome === 'failed'
      ? 'Verification failed on re-crawl ' + crawl.id + ': ' + result.reasoning
      : 'Verification incomplete on re-crawl ' + crawl.id + ': ' + result.reasoning + ' This is not a success.';
  const next = store.saveProposal({
    ...current,
    status: nextStatus,
    statusNote: nextNote,
    updatedAt: at,
    history: [...(current.history || []), { at, event: nextStatus, note: nextNote }]
  });
  store.addEvent({ websiteId: next.websiteId, proposalId: next.id, at, type: nextStatus, note: result.reasoning });
  return {
    ...result,
    complete,
    verificationId: verification.id,
    observationId: observationRecord.id,
    crawlId: crawl.id,
    runId: audit.run.id,
    unintendedChanges: unintended,
    changedUrls: changed,
    proposal: next
  };
}

// Verify an executed proposal again, on demand (a fresh crawl and a fresh audit).
export async function verifyProposal(store, proposalId, options) {
  const opts = options || {};
  const proposal = requireProposal(store, proposalId);
  const executions = store.executionsFor(proposal.id);
  const implemented = executions.filter((entry) => entry && entry.status === 'implemented');
  if (!implemented.length) {
    return { ok: false, error: 'The proposal has not been executed, so there is nothing to verify.' };
  }
  const executionId = implemented[implemented.length - 1].id;
  const result = await runVerification(store, proposal, { executionId, crawlOptions: opts.crawlOptions, at: opts.at });
  return { ok: true, ...result };
}


// ---- rollback --------------------------------------------------------------------------------------

// Restore the captured pre-change state, then verify the rollback by itself: the file hash has to
// match the snapshot again, and a fresh crawl has to show the finding back. A rollback that cannot
// be confirmed is recorded as failed, never as a restore.
export async function rollbackProposal(store, proposalId, options) {
  const opts = options || {};
  const startedAt = opts.at || new Date().toISOString();
  const proposal = requireProposal(store, proposalId);
  if (!rules.rollbackAvailable(proposal)) {
    return { ok: false, error: 'A proposal in state "' + proposal.status + '" cannot be rolled back.' };
  }
  const snapshot = store.latestSnapshot(proposal.id);
  if (!snapshot) return { ok: false, error: 'No captured pre-change snapshot is stored for this proposal: there is nothing to restore to.' };
  const ctx = adapterContextFor(store, proposal, opts.root);
  if (!ctx.adapter) return { ok: false, error: 'No execution adapter is available to restore the files.' };
  const implemented = store.executionsFor(proposal.id).filter((entry) => entry && entry.status === 'implemented');
  const executionId = implemented.length ? implemented[implemented.length - 1].id : '';
  const restored = ctx.adapter.rollback(proposal, snapshot);
  const website = requireWebsite(store, proposal.websiteId);
  const urls = (proposal.resolves && Array.isArray(proposal.resolves.urls) ? proposal.resolves.urls : proposal.affectedUrls) || [];
  const crawl = await crawlWebsite(store, website, { ...(opts.crawlOptions || {}), includeUrls: urls });
  const observation = { ...crawl.observation, crawlId: crawl.id };
  const audit = auditObservation(store, proposal.websiteId, observation, 'rollback-verification', {});
  const checkId = proposal.resolves && proposal.resolves.checkId ? proposal.resolves.checkId : proposal.checkId;
  const finding = audit.findings.find((entry) => entry.checkId === checkId) || null;
  const findingBack = Boolean(finding) && ['failed', 'observed'].includes(finding.status) &&
    urls.some((url) => (finding.affectedUrls || []).includes(url));
  const truncated = Boolean(crawl.observation.summary && crawl.observation.summary.truncated === true);
  const verified = restored.ok && findingBack && !truncated;
  const finishedAt = opts.finishedAt || new Date().toISOString();
  store.addObservation({
    proposalId: proposal.id, executionId, kind: 'rollback', capturedAt: finishedAt, crawlId: crawl.id, runId: audit.run.id,
    complete: !truncated,
    check: finding ? { checkId: finding.checkId, status: finding.status, affectedUrls: (finding.affectedUrls || []).slice(0, 20), explanation: finding.explanation } : null
  });
  const record = store.addRollback({
    proposalId: proposal.id, executionId, status: verified ? 'verified' : 'failed', startedAt, finishedAt,
    restoredFiles: restored.restored || [], problems: restored.problems || [], findingBack, truncated,
    crawlId: crawl.id, runId: audit.run.id, checkId, findingStatus: finding ? finding.status : '',
    note: verified
      ? 'The captured pre-change file is restored and the finding is back on re-crawl ' + crawl.id + '.'
      : (restored.ok ? 'The file was restored but the finding did not come back on re-crawl ' + crawl.id + '.'
        : 'The restore did not confirm: ' + (restored.problems || []).join('; '))
  });
  const next = store.saveProposal({
    ...proposal,
    status: verified ? 'rolled-back' : proposal.status,
    statusNote: verified ? 'Rolled back and verified on re-crawl ' + crawl.id + '.' : 'Rollback attempted but not confirmed: ' + record.note,
    updatedAt: finishedAt,
    history: [...(proposal.history || []), {
      at: finishedAt,
      event: verified ? 'rolled-back' : 'rollback-failed',
      note: record.note + ((restored.restored || []).length ? ' Restored: ' + (restored.restored || []).map((file) => file.file).join(', ') + '.' : '')
    }]
  });
  store.addEvent({ websiteId: next.websiteId, proposalId: next.id, at: finishedAt, type: verified ? 'rolled-back' : 'rollback-failed', note: record.note });
  return { ok: verified, rollbackId: record.id, verified, findingBack, truncated, restored, crawlId: crawl.id, runId: audit.run.id, proposal: next };
}


// ---- what the CLI and the bridge report ---------------------------------------------------------

// The whole change history of one website, as the store holds it: proposals with their executions,
// verifications, rollbacks and captured snapshots (by hash, never by content), plus the event log.
export function changesFor(store, websiteId) {
  const website = requireWebsite(store, websiteId);
  const snapshot = snapshotFor(store, websiteId);
  const proposals = store.listProposals(websiteId).map((proposal) => proposalView(store, proposal));
  return {
    websiteId,
    website: { id: website.id, name: website.name || website.id, domain: website.domain || '', execution: website.execution || null },
    intent: website.intent || null,
    proposals,
    events: store.eventsFor(websiteId),
    summary: rules.proposalSummary(proposals),
    stateHashes: currentHashes(store, websiteId),
    hasCrawl: Boolean(snapshot)
  };
}

// The gate's current reading for one proposal, without executing anything: what would block it.
export function gateFor(store, proposalId, options) {
  const opts = options || {};
  const proposal = requireProposal(store, proposalId);
  const ctx = adapterContextFor(store, proposal, opts.root);
  return {
    proposalId,
    gate: rules.approvalGate(proposal, {
      adapter: ctx.record,
      currentHashes: currentHashes(store, proposal.websiteId),
      proposals: store.listProposals(proposal.websiteId),
      executions: store.executionsFor(proposal.id)
    }),
    adapter: ctx.record ? { id: ctx.record.id, state: ctx.record.state } : null,
    root: ctx.root
  };
}


// A compact, synthetic change lifecycle for the committed demonstration record: the same engine
// against a throwaway working copy of the bundled fixture site, in an in-memory store. It proves one
// change end to end (approved, applied, re-crawled, verified) and one that fails and is rolled back,
// so the public dashboard can show what a proposal, a verification and a rollback look like without
// any real website being touched. Nothing here is a real site and nothing is written to data/ by
// this function: `npm run audit:demo -- --write-demo` embeds the result in the demonstration record.
export async function syntheticChangeDemo(options) {
  const opts = options || {};
  const websiteId = opts.websiteId || 'web-smc-test-site';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'smc-change-demo-'));
  const root = path.join(tmp, 'site');
  await copyFixtureSite(root);
  const site = await startFixtureSite({ root, port: 0 });
  const store = openStore(':memory:');
  const crawlOptions = { delayMs: 0, maxPages: 60, maxDepth: 6 };
  try {
    const website = store.upsertWebsite({
      id: websiteId,
      name: 'Fixtures Test Site',
      domain: 'smc-test-site.example',
      record: 'synthetic',
      portfolioId: 'pf-content',
      baseUrl: site.url,
      execution: { adapterId: 'adp-static-files', root, baseUrl: site.url },
      intent: {
        headings: { '/products/widget/': 'The widget' },
        descriptions: { '/products/widget/': 'What the widget is and what ships with it.' },
        linkTargets: { '/missing-page/': '/gone-category/' }
      },
      note: 'Synthetic demonstration website: the bundled fixture site served on loopback by scripts/fixture-site.mjs.'
    });
    const crawl = await crawlWebsite(store, website, crawlOptions);
    auditObservation(store, websiteId, { ...crawl.observation, crawlId: crawl.id }, 'crawl', {});
    const planned = planForWebsite(store, websiteId, {});
    const find = (kind, needle) => planned.proposals.find((proposal) => proposal.kind === kind && proposal.resources[0].url.includes(needle));
    const heading = find('h1-heading', '/products/widget/');
    const description = find('meta-description', '/products/widget/');
    const brokenLink = find('internal-link', '/');
    if (description) rejectProposal(store, description.id, { actor: 'demonstration', note: 'Not wanted on this page: the choice is the owner\'s.' });
    if (heading) {
      approveProposal(store, heading.id, { actor: 'demonstration', note: 'Reviewed: the page has one h2 and no h1.' });
      await executeProposal(store, heading.id, { crawlOptions });
    }
    if (brokenLink) {
      approveProposal(store, brokenLink.id, { actor: 'demonstration', note: 'Approved to show a verification that fails.' });
      await executeProposal(store, brokenLink.id, { crawlOptions });
      const failed = store.getProposal(brokenLink.id);
      if (failed && rules.rollbackAvailable(failed)) await rollbackProposal(store, brokenLink.id, { crawlOptions });
    }
    const changes = changesFor(store, websiteId);
    return {
      schema: rules.CHANGE_DEMO_SCHEMA,
      source: 'synthetic-demo',
      demo: true,
      websiteId,
      generatedAt: new Date().toISOString(),
      note: 'Synthetic demonstration of the controlled change lifecycle, produced by the real engine against a ' +
        'throwaway working copy of the bundled fixture site: one heading change approved, applied, re-crawled and ' +
        'verified, one description proposal rejected, and one broken-link change that failed verification and was ' +
        'rolled back. No real website was changed.',
      proposals: changes.proposals,
      summary: changes.summary,
      events: changes.events
    };
  } finally {
    store.close();
    await site.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

