// test-change-rules.mjs — M11: unit checks for the change-proposal rules, the approval gate, the
// audit-rule review and the static-files adapter's rewrites.
// Run with: npm run test:changes
//
// Everything here is pure: no website is fetched or written. The end-to-end lifecycle (a real edit,
// a real re-crawl, a real rollback) is scripts/test-change-lifecycle.mjs.

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import * as rules from '../assets/js/change-rules.js';
import * as audit from '../assets/js/audit-rules.js';
import {
  adapterFor,
  createStaticFilesAdapter,
  pathForUrl,
  rewriteHtml,
  STATIC_FILES_ADAPTER
} from './exec-adapters.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
let checks = 0;

function ok(name, condition, detail) {
  checks += 1;
  if (!condition) {
    failures += 1;
    console.log('FAIL  ' + name + (detail ? ' — ' + detail : ''));
  } else {
    console.log('pass  ' + name);
  }
}

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const adaptersDoc = readJson('data/execution-adapters.json');
const modulesDoc = readJson('data/optimisation-modules.json');

// ---- 1. the vocabulary ----------------------------------------------------------------------------

ok('there are twelve proposal statuses', rules.PROPOSAL_STATUSES.length === 12 &&
  ['draft', 'awaiting-review', 'approved', 'rejected', 'scheduled', 'executing', 'implemented',
    'verification-pending', 'verified', 'verification-failed', 'rolled-back', 'blocked']
    .every((status) => rules.PROPOSAL_STATUSES.includes(status)));
ok('every status has a label and a badge', rules.PROPOSAL_STATUSES.every((status) =>
  rules.PROPOSAL_STATUS_LABELS[status] && rules.PROPOSAL_STATUS_BADGES[status]));
ok('there are four risk levels and only low and medium are executable',
  rules.RISK_LEVELS.length === 4 && rules.executableRisk('low') === true && rules.executableRisk('medium') === true &&
  rules.executableRisk('high') === false && rules.executableRisk('critical') === false);
ok('every kind of change states its risk, permission, outcome and rollback',
  rules.CHANGE_KINDS.length === 8 && rules.CHANGE_KINDS.every((kind) => {
    const spec = rules.KIND_SPECS[kind];
    return spec && rules.RISK_LEVELS.includes(spec.risk) && Array.isArray(spec.permissions) && spec.permissions.length &&
      spec.summary && spec.expectedOutcome && spec.rollback;
  }));
ok('canonical, robots, noindex and redirect changes are high risk and manual only',
  ['canonical', 'robots', 'noindex', 'redirect'].every((kind) =>
    rules.KIND_SPECS[kind].risk === 'high' && rules.KIND_SPECS[kind].manualOnly === true));
ok('a proposal id is chg-<website-id>-<0000> and a sequence never re-uses an id',
  rules.proposalIdFor('web-shop', 7) === 'chg-web-shop-0007' && rules.CHANGE_ID.test(rules.proposalIdFor('web-shop', 7)) === true &&
  rules.nextSequence(['chg-web-shop-0001', 'chg-web-shop-0004']) === 5);
ok('the proposal contract names every field the brief requires',
  ['id', 'websiteId', 'taskId', 'moduleId', 'nodeIds', 'affectedUrls', 'currentState', 'proposedState', 'modification',
    'reason', 'evidence', 'expectedOutcome', 'risk', 'dependencies', 'permissions', 'verification', 'rollback',
    'approval', 'status', 'history'].every((field) => rules.PROPOSAL_FIELDS.includes(field)));
ok('the change rules never execute or write anything themselves',
  Object.keys(rules).every((name) => !/execute|apply|write|perform/i.test(name)) &&
  !Object.keys(rules).some((name) => /^rollback/i.test(name) && !/AVAILABLE|rollbackAvailable/.test(name)));

// ---- 2. the approval gate ---------------------------------------------------------------------------

const staticAdapter = adaptersDoc.adapters.find((entry) => entry.id === STATIC_FILES_ADAPTER);
const plannedAdapter = adaptersDoc.adapters.find((entry) => entry.id === 'adp-wordpress');

function proposal(overrides) {
  return {
    id: 'chg-web-shop-0001',
    version: 1,
    websiteId: 'web-shop',
    kind: 'page-title',
    risk: 'low',
    permissions: ['read-files', 'write-files'],
    verification: { checkId: 'chk-title-missing-or-duplicate', method: 're-crawl and re-audit' },
    rollback: { method: 'restore the captured snapshot', snapshotRequired: true },
    dependencies: [],
    stateAtCreation: { 'http://127.0.0.1:8099/a/': 'hash-a' },
    approval: { status: 'approved', version: 1 },
    status: 'approved',
    ...overrides
  };
}

const gateContext = {
  adapter: staticAdapter,
  currentHashes: { 'http://127.0.0.1:8099/a/': 'hash-a' },
  proposals: [],
  executions: []
};

ok('an approved, unchanged, low-risk proposal passes the gate', rules.approvalGate(proposal(), gateContext).ok === true);
const codes = (overrides, context) => rules.approvalGate(proposal(overrides), { ...gateContext, ...(context || {}) }).blockers.map((entry) => entry.code);
ok('an unapproved proposal is refused', codes({ status: 'awaiting-review', approval: { status: 'none' } }).includes('not-approved'));
ok('a rejected proposal is refused', codes({ status: 'rejected' }).includes('rejected'));
ok('an approval recorded against another version is refused', codes({ version: 2 }).includes('approval-version-mismatch'));
ok('a high-risk proposal is refused even when approved', codes({ kind: 'canonical', risk: 'high' }).includes('risk-manual-only'));
ok('a planned adapter cannot run a change', codes({}, { adapter: plannedAdapter }).includes('no-adapter'));
ok('an adapter the website has not registered is refused', codes({}, { adapter: null }).includes('no-adapter'));
ok('an adapter that cannot make this kind of change is refused',
  codes({ kind: 'internal-link' }, { adapter: { ...staticAdapter, kinds: ['page-title'] } }).includes('adapter-cannot-change'));
ok('a missing permission is refused', codes({ permissions: ['read-files', 'write-files', 'deploy'] }).includes('missing-permission'));
ok('an adapter that cannot capture a pre-change state is refused',
  codes({}, { adapter: { ...staticAdapter, capabilities: ['apply'] } }).includes('missing-backup'));
ok('a proposal with no verification requirement is refused', codes({ verification: null }).includes('missing-verification'));
ok('a proposal with no rollback method is refused', codes({ rollback: null }).includes('missing-rollback'));
ok('a page that changed since the proposal was written is refused as stale',
  codes({}, { currentHashes: { 'http://127.0.0.1:8099/a/': 'hash-b' } }).includes('stale-state'));
ok('a page that is no longer in the newest crawl is refused as stale', codes({}, { currentHashes: {} }).includes('stale-state'));
ok('a proposal version that already ran cannot run again',
  codes({}, { executions: [{ id: 'exe-1', version: 1, status: 'implemented' }] }).includes('already-executed'));
ok('a refused earlier attempt does not block a later one',
  codes({}, { executions: [{ id: 'exe-1', version: 1, status: 'refused' }] }).length === 0);
ok('an open blocking dependency is refused',
  codes({ dependencies: [{ type: 'proposal', proposalId: 'chg-web-shop-0002', blocking: true }] }, {
    proposals: [{ id: 'chg-web-shop-0002', status: 'awaiting-review' }]
  }).includes('dependency-open'));
ok('a verified dependency does not block', codes({ dependencies: [{ type: 'proposal', proposalId: 'chg-web-shop-0002', blocking: true }] }, {
  proposals: [{ id: 'chg-web-shop-0002', status: 'verified' }]
}).length === 0);

// ---- 3. approval records and transitions -------------------------------------------------------------

const base = proposal({ status: 'awaiting-review', approval: { status: 'none', version: null }, history: [] });
const record = rules.approvalRecord(base, { actor: 'owner', note: 'looks right', at: '2026-12-28T12:00:00.000Z' });
const approved = rules.approvedProposal(base, record);
ok('an approval names the actor, the version and the state hashes',
  record.actor === 'owner' && record.version === 1 && record.stateHashes['http://127.0.0.1:8099/a/'] === 'hash-a');
ok('approving moves the proposal to approved and keeps its history',
  approved.status === 'approved' && approved.approval.version === 1 && approved.history.length === 1);
const rejected = rules.rejectedProposal(approved, { actor: 'owner', note: 'no', at: '2026-12-28T12:05:00.000Z' });
ok('rejecting sets the status and the note', rejected.status === 'rejected' && /Rejected by owner/.test(rejected.statusNote));
ok('a rejected proposal cannot be rolled back or executed', rules.rollbackAvailable(rejected) === false &&
  rules.approvalGate(rejected, gateContext).blockers.some((entry) => entry.code === 'rejected'));


// ---- 4. verification results ------------------------------------------------------------------------

const linkProposal = {
  resolves: { checkId: 'chk-redirecting-internal-links', urls: ['http://127.0.0.1/old/'], resource: 'http://127.0.0.1/home/', how: 'link' },
  modification: { to: 'http://127.0.0.1/new/' }
};
const beforeFindings = [{ checkId: 'chk-redirecting-internal-links', status: 'failed', affectedUrls: ['http://127.0.0.1/old/'], observed: {} }];
const afterLink = (links, affected) => ({
  complete: true,
  findings: [{
    checkId: 'chk-redirecting-internal-links',
    status: affected.length ? 'failed' : 'passed',
    affectedUrls: affected,
    observed: { links }
  }]
});
ok('a link change is verified when the source page no longer links at the target',
  rules.verificationResult(linkProposal, { findings: beforeFindings },
    afterLink([{ from: 'http://127.0.0.1/other/', to: 'http://127.0.0.1/old/' }], ['http://127.0.0.1/old/'])).outcome === 'verified');
ok('a link change is not verified when the new destination is itself broken',
  rules.verificationResult({ ...linkProposal, modification: { to: 'http://127.0.0.1/broken/' } }, { findings: beforeFindings },
    afterLink([{ from: 'http://127.0.0.1/home/', to: 'http://127.0.0.1/broken/' }], ['http://127.0.0.1/broken/'])).outcome === 'failed');
const pageProposal = {
  resolves: { checkId: 'chk-heading-structure', urls: ['http://127.0.0.1/a/'], resource: 'http://127.0.0.1/a/', how: 'page' },
  modification: { to: 'Heading' }
};
const beforePage = { findings: [{ checkId: 'chk-heading-structure', status: 'observed', affectedUrls: ['http://127.0.0.1/a/'] }] };
ok('a page change is verified when the page leaves the finding',
  rules.verificationResult(pageProposal, beforePage,
    { complete: true, findings: [{ checkId: 'chk-heading-structure', status: 'observed', affectedUrls: ['http://127.0.0.1/b/'], observed: {} }] }).outcome === 'verified');
ok('a page change is not verified while the page is still named',
  rules.verificationResult(pageProposal, beforePage,
    { complete: true, findings: [{ checkId: 'chk-heading-structure', status: 'observed', affectedUrls: ['http://127.0.0.1/a/'], observed: {} }] }).outcome === 'failed');
ok('an incomplete crawl is never a verified outcome',
  rules.verificationResult(pageProposal, beforePage,
    { complete: false, findings: [{ checkId: 'chk-heading-structure', status: 'passed', affectedUrls: [], observed: {} }] }).outcome === 'incomplete');
ok('insufficient data in the check is never a verified outcome',
  rules.verificationResult(pageProposal, beforePage,
    { complete: true, findings: [{ checkId: 'chk-heading-structure', status: 'insufficient-data', affectedUrls: [], observed: {} }] }).outcome === 'incomplete');
const newFailure = rules.verificationResult(pageProposal, beforePage, {
  complete: true,
  findings: [
    { checkId: 'chk-heading-structure', status: 'passed', affectedUrls: [], observed: {} },
    { checkId: 'chk-broken-internal-links', status: 'failed', affectedUrls: [], observed: {} }
  ]
});
ok('a newly failed check fails the verification and is named',
  newFailure.outcome === 'failed' && newFailure.newFailures.includes('chk-broken-internal-links'));
const summary = rules.proposalSummary([
  { status: 'awaiting-review', risk: 'low' }, { status: 'approved', risk: 'low' }, { status: 'verified', risk: 'low' },
  { status: 'verification-failed', risk: 'low' }, { status: 'rolled-back', risk: 'low' }, { status: 'rejected', risk: 'low' },
  { status: 'blocked', risk: 'high' }
]);
ok('the summary counts every status and what can still be rolled back',
  summary.total === 7 && summary.awaitingReview === 1 && summary.verified === 1 && summary.verificationFailed === 1 &&
  summary.rolledBack === 1 && summary.rejected === 1 && summary.blocked === 1 && summary.rollbackAvailable === 2);


// ---- 5. planning: a proposal where the change is reliable, a manual task where it is not -----------

const page = (url, overrides) => ({
  url,
  status: 200,
  contentType: 'text/html',
  bodyHash: 'hash-' + url.split('/').filter(Boolean).pop(),
  xRobotsTag: [],
  renderStatus: 'not-rendered',
  html: {
    title: 'Same title',
    metaDescription: '',
    metaRobots: [],
    canonical: [url],
    headings: { h1: ['A heading'], h2: [], counts: { h1: 1, h2: 0 } },
    links: [],
    jsonLd: [],
    images: { total: 0, missingAlt: 0 },
    microdataItems: 0,
    rdfaItems: 0,
    ...(overrides || {})
  }
});
const observation = {
  summary: { truncated: false, maxPages: 50, maxDepth: 5 },
  robots: { status: 200, found: true, disallowCount: 0 },
  sitemap: { entries: [] },
  pages: [
    page('http://127.0.0.1:8099/', {}),
    page('http://127.0.0.1:8099/a/', {}),
    page('http://127.0.0.1:8099/b/', {}),
    page('http://127.0.0.1:8099/c/', { title: 'A title of its own', headings: { h1: [], h2: ['Only', 'Two'], counts: { h1: 0, h2: 2 } } })
  ],
  links: [{ from: 'http://127.0.0.1:8099/', to: 'http://127.0.0.1:8099/old/', anchor: 'Old page', rel: '', nofollow: false, imageOnly: false, internal: true }],
  errors: [],
  intent: {
    titles: { '/a/': 'A proper title' },
    headings: { '/c/': 'Should not be proposed' }
  }
};
const websiteRecord = { id: 'web-shop', execution: { adapterId: STATIC_FILES_ADAPTER, root: 'audit/x' } };
const task = (checkId, urls, extra) => ({
  id: 'task-web-shop-' + checkId,
  websiteId: 'web-shop',
  checkId,
  moduleId: checkId === 'chk-title-missing-or-duplicate' ? 'mod-content-relevance' : 'mod-indexing-canonicalisation',
  nodeIds: [],
  status: 'open',
  findingStatus: 'observed',
  judgement: 'observation',
  severity: 'medium',
  title: 'A task',
  issue: 'Observed on the page.',
  action: 'Decide it.',
  affectedUrls: urls,
  ...(extra || {})
});
const planContext = { websiteId: 'web-shop', observation, website: websiteRecord, modulesDoc, adaptersDoc, existingProposals: [] };
const titlePlan = rules.planProposals([task('chk-title-missing-or-duplicate', ['http://127.0.0.1:8099/a/', 'http://127.0.0.1:8099/b/'])], planContext);
ok('one proposal is planned from the declared intent and one manual task from the page with none',
  titlePlan.created.length === 1 && titlePlan.manualTasks.length === 1 &&
  titlePlan.created[0].resources[0].url === 'http://127.0.0.1:8099/a/' &&
  titlePlan.manualTasks[0].urls[0] === 'http://127.0.0.1:8099/b/');
const first = titlePlan.created[0];
ok('the proposal starts as a draft with no approval and a low risk',
  first.status === 'draft' && first.approval.status === 'none' && first.risk === 'low' && first.version === 1);
ok('the proposal records the exact modification, the current and the proposed state',
  first.modification.type === 'set-title' && first.modification.to === 'A proper title' &&
  first.modification.from === 'Same title' && first.currentState.title === 'Same title' &&
  first.proposedState.title === 'A proper title');
ok('the proposal carries every field the contract declares',
  Object.keys(first).every((key) => rules.PROPOSAL_FIELDS.includes(key)) && rules.PROPOSAL_FIELDS.every((key) => key in first));
ok('only the URLs the change reads are fingerprinted for staleness',
  Object.keys(first.stateAtCreation).length === 1 && first.stateAtCreation['http://127.0.0.1:8099/a/'] === 'hash-a');
ok('the reason says the wording came from intent and not from the audit',
  /owner-declared intent/.test(first.reason) && /did not generate any wording/.test(first.reason));
ok('the proposal names the module, the chain category, the permission, the verification and the rollback',
  first.moduleId === 'mod-content-relevance' && first.categoryId === 'moc-content-relevance' &&
  first.permissions.includes('write-files') && first.verification.checkId === first.checkId &&
  first.rollback.snapshotRequired === true && first.expectedOutcome && first.riskReason);


const again = rules.planProposals([task('chk-title-missing-or-duplicate', ['http://127.0.0.1:8099/a/'])],
  { ...planContext, existingProposals: titlePlan.created });
ok('the same change is not proposed twice', again.created.length === 0 && again.skipped.length === 1);
const moved = { ...observation, intent: { ...observation.intent, titles: { '/a/': 'A changed title' } } };
const approvedFirst = rules.approvedProposal(first, rules.approvalRecord(first, { actor: 'owner' }));
const revised = rules.planProposals([task('chk-title-missing-or-duplicate', ['http://127.0.0.1:8099/a/'])],
  { ...planContext, observation: moved, existingProposals: [approvedFirst] });
ok('a changed intended state revises the proposal to a new version and drops the old approval',
  revised.revised.length === 1 && revised.revised[0].version === 2 && revised.revised[0].approval.status === 'none' &&
  revised.revised[0].modification.to === 'A changed title' &&
  rules.approvalGate(revised.revised[0], gateContext).blockers.some((entry) => entry.code === 'not-approved'));
const headingPlan = rules.planProposals([task('chk-heading-structure', ['http://127.0.0.1:8099/c/'])], planContext);
ok('a page whose heading structure cannot be changed reliably becomes a manual task',
  headingPlan.created.length === 0 && headingPlan.manualTasks.length === 1 &&
  /cannot be changed reliably/.test(headingPlan.manualTasks[0].reason));
const highRisk = rules.planProposals([task('chk-canonical-target', ['http://127.0.0.1:8099/c/'])], planContext);
ok('a high-risk change is never planned as a proposal',
  highRisk.created.length === 0 && highRisk.manualTasks[0].risk === 'high' && /high-risk/.test(highRisk.manualTasks[0].reason));
const noAdapter = rules.planProposals([task('chk-title-missing-or-duplicate', ['http://127.0.0.1:8099/a/'])],
  { ...planContext, website: { id: 'web-shop', execution: { adapterId: 'adp-wordpress' } } });
ok('a website whose adapter is only planned gets manual tasks, not proposals',
  noAdapter.created.length === 0 && /manual task/.test(noAdapter.manualTasks[0].reason));
const linkPlan = rules.planProposals([task('chk-redirecting-internal-links', ['http://127.0.0.1:8099/old/'], { findingStatus: 'failed', judgement: 'defect' })],
  {
    ...planContext,
    observation: {
      ...observation,
      pages: observation.pages.concat([{
        url: 'http://127.0.0.1:8099/old/',
        status: 200,
        finalUrl: 'http://127.0.0.1:8099/new/',
        redirectChain: [{ url: 'http://127.0.0.1:8099/old/', status: 301, location: 'http://127.0.0.1:8099/new/' }],
        contentType: 'text/html',
        html: null
      }])
    }
  });
ok('a link that redirects is proposed a change to the redirect\'s final URL, with the source page as the resource',
  linkPlan.created.length === 1 && linkPlan.created[0].kind === 'internal-link' &&
  linkPlan.created[0].modification.to === 'http://127.0.0.1:8099/new/' &&
  linkPlan.created[0].resolves.how === 'link' && linkPlan.created[0].resources[0].url === 'http://127.0.0.1:8099/');


// ---- 6. the audit-rule review: observed conditions, intent, incomplete crawls -------------------------

const htmlPage = (url, extra) => ({
  url,
  status: 200,
  contentType: 'text/html',
  bodyHash: url,
  xRobotsTag: [],
  html: {
    title: 'Same title',
    metaDescription: 'A description.',
    metaRobots: [],
    canonical: [url],
    headings: { h1: ['A heading'], h2: [], counts: { h1: 1, h2: 0 } },
    links: [],
    jsonLd: [{ valid: true, types: ['WebPage'], error: '' }],
    images: { total: 0, missingAlt: 0 },
    microdataItems: 0,
    rdfaItems: 0,
    ...(extra || {})
  }
});

ok('every check declares a judgement and a scope',
  audit.CHECKS.every((check) => audit.FINDING_JUDGEMENTS.includes(check.judgement)) &&
  audit.CHECKS.every((check) => audit.CHECK_SCOPES.includes(check.scope)));
ok('missing structured data, missing lastmod, titles, descriptions and headings are observations, not defects',
  ['chk-structured-data-missing', 'chk-sitemap-lastmod', 'chk-title-missing-or-duplicate',
    'chk-meta-description-missing-or-duplicate', 'chk-heading-structure']
    .every((id) => audit.checkIndex().get(id).judgement === 'observation'));
ok('only a declared defect can be reported as failed',
  (() => {
    const result = audit.evaluateChecks({
      summary: { truncated: false },
      robots: { status: 200, found: true, disallowCount: 0 },
      sitemap: { entries: [] },
      pages: [
        htmlPage('http://127.0.0.1:8099/a/', { headings: { h1: [], h2: [], counts: { h1: 0, h2: 0 } }, jsonLd: [] }),
        htmlPage('http://127.0.0.1:8099/b/', { headings: { h1: [], h2: [], counts: { h1: 0, h2: 0 } }, jsonLd: [] })
      ],
      links: [{ from: 'http://127.0.0.1:8099/a/', to: 'http://127.0.0.1:8099/b/', anchor: 'B', internal: true }],
      errors: []
    });
    return result.findings.filter((finding) => finding.judgement !== 'defect').every((finding) => finding.status !== 'failed') &&
      result.findings.find((finding) => finding.checkId === 'chk-title-missing-or-duplicate').status === 'observed' &&
      result.findings.find((finding) => finding.checkId === 'chk-structured-data-missing').status === 'observed' &&
      result.findings.find((finding) => finding.checkId === 'chk-heading-structure').status === 'observed';
  })());
ok('an incomplete crawl turns a pass into insufficient data and marks the finding incomplete',
  (() => {
    const result = audit.evaluateChecks({
      summary: { truncated: true, stopReason: 'page-limit', maxPages: 2, maxDepth: 5 },
      robots: { status: 200, found: true, disallowCount: 0 },
      sitemap: { entries: [] },
      pages: [htmlPage('http://127.0.0.1:8099/a/')],
      links: [{ from: 'http://127.0.0.1:8099/a/', to: 'http://127.0.0.1:8099/a/', anchor: 'A', internal: true }],
      errors: []
    });
    const canonical = result.findings.find((finding) => finding.checkId === 'chk-canonical-missing');
    return result.complete === false && canonical.status === 'insufficient-data' && canonical.complete === false &&
      /not a pass/.test(canonical.explanation);
  })());
ok('an incomplete crawl reports no orphan pages',
  (() => {
    const result = audit.evaluateChecks({
      summary: { truncated: true, stopReason: 'page-limit' },
      robots: { status: 200, found: true, disallowCount: 0 },
      sitemap: { entries: [] },
      pages: [htmlPage('http://127.0.0.1:8099/a/')],
      links: [{ from: 'http://127.0.0.1:8099/a/', to: 'http://127.0.0.1:8099/elsewhere/', anchor: 'x', internal: true }],
      errors: []
    });
    return result.findings.find((finding) => finding.checkId === 'chk-orphan-pages').status === 'insufficient-data';
  })());


ok('a pass on an incomplete crawl does not resolve an existing task',
  (() => {
    const failed = {
      checkId: 'chk-heading-structure', checkVersion: 2, moduleId: 'mod-content-relevance', nodeIds: [], status: 'observed',
      judgement: 'observation', severity: 'low', title: 'H1', explanation: 'no h1', action: 'decide',
      affectedUrls: ['http://127.0.0.1:8099/a/']
    };
    const opened = audit.buildTasks([failed], { websiteId: 'web-x', runId: 'run-1', modulesDoc });
    const partial = audit.buildTasks([{ ...failed, status: 'passed', affectedUrls: [], complete: false }],
      { websiteId: 'web-x', runId: 'run-2', modulesDoc, existingTasks: opened.tasks });
    return opened.created.length === 1 && opened.tasks[0].judgementRequired === true &&
      partial.resolved.length === 0 && partial.tasks[0].status === 'open';
  })());
ok('a restriction the website declared intentional is not a defect; the same restriction is a defect without that intent',
  (() => {
    const observation = {
      summary: { truncated: false },
      robots: { status: 200, found: true, disallowCount: 0 },
      sitemap: { entries: [{ loc: 'http://127.0.0.1:8099/private/' }] },
      pages: [htmlPage('http://127.0.0.1:8099/private/', { title: 'Private', metaRobots: ['noindex'] })],
      links: [{ from: 'http://127.0.0.1:8099/a/', to: 'http://127.0.0.1:8099/private/', anchor: 'Private', internal: true }],
      errors: []
    };
    const without = audit.evaluateChecks(observation).findings.find((finding) => finding.checkId === 'chk-noindex-on-linked-pages');
    const withIntent = audit.evaluateChecks({
      ...observation,
      intent: { restrictions: [{ path: '/private/', kind: 'noindex', reason: 'deliberate' }] }
    }).findings.find((finding) => finding.checkId === 'chk-noindex-on-linked-pages');
    return without.status === 'failed' && withIntent.status === 'passed' && withIntent.observed.intendedNoindex === 1;
  })());
ok('the sitemap lastmod check is source-scoped so a truncated crawl does not hide it',
  audit.checkIndex().get('chk-sitemap-lastmod').scope === 'source');

// ---- 7. the static-files adapter: exact rewrites, path containment, no committed fixture ---------------

const root = path.join(os.tmpdir(), 'smc-adapter-test');
ok('a URL maps to one file inside the adapter root',
  pathForUrl(root, 'http://127.0.0.1:8099/products/widget/').relative === 'products/widget/index.html' &&
  pathForUrl(root, 'http://127.0.0.1:8099/robots.txt').relative === 'robots.txt');
ok('a path that would leave the adapter root is refused',
  pathForUrl(root, 'http://x/a%2f..%2f..%2fsecret.txt') === null &&
  pathForUrl(root, 'http://x/../../etc/passwd').absolute.startsWith(path.resolve(root)));
const doc = '<!doctype html><html><head><title>Old</title></head><body><h2>Only heading</h2><a href="/old/">Old</a></body></html>';
ok('a title is replaced exactly once', /<title>New<\/title>/.test(rewriteHtml('page-title', { to: 'New' }, doc, 'http://x/').content));
ok('a title is inserted when the page has none',
  /<title>New<\/title>\n<\/head>/.test(rewriteHtml('page-title', { to: 'New' }, '<html><head></head><body></body></html>', 'http://x/').content));
ok('a title rewrite is refused when the page has two title elements',
  rewriteHtml('page-title', { to: 'New' }, '<html><head><title>A</title><title>B</title></head></html>', 'http://x/').ok === false);
ok('a meta description is inserted before </head> when there is none',
  rewriteHtml('meta-description', { to: 'Desc' }, doc, 'http://x/').content.includes('<meta name="description" content="Desc">'));
ok('a meta description is replaced when one exists',
  rewriteHtml('meta-description', { to: 'Desc' }, '<html><head><meta name="description" content="Old"></head></html>', 'http://x/')
    .content.includes('content="Desc"'));
ok('an h2 is promoted to h1 and an existing h1 is rewritten',
  /<h1>Only heading<\/h1>/.test(rewriteHtml('h1-heading', { mode: 'replace-h2', to: 'Only heading' }, doc, 'http://x/').content) &&
  /<h1>Changed<\/h1>/.test(rewriteHtml('h1-heading', { mode: 'replace-h1', to: 'Changed' }, doc.replace('<h2>Only heading</h2>', '<h1>Old h1</h1>'), 'http://x/').content));
ok('a heading rewrite is refused when the page has more than one h2 to promote',
  rewriteHtml('h1-heading', { mode: 'replace-h2', to: 'X' }, '<html><body><h2>A</h2><h2>B</h2></body></html>', 'http://x/').ok === false);
ok('a link href that resolves to the target is replaced with the destination',
  rewriteHtml('internal-link', { targetUrl: 'http://x/old/', to: 'http://x/new/' }, doc, 'http://x/').content.includes('href="http://x/new/"'));
ok('a link rewrite is refused when no href resolves to the target',
  rewriteHtml('internal-link', { targetUrl: 'http://x/missing/', to: 'http://x/new/' }, doc, 'http://x/').ok === false);
ok('the adapter refuses the committed fixture site as a root',
  createStaticFilesAdapter(path.join(ROOT, 'scripts', 'fixtures', 'test-site'))
    .validatePrerequisites({ kind: 'page-title', resources: [{ url: 'http://x/a/' }], modification: { to: 'T' } })
    .problems.some((problem) => /working copy/.test(problem)));
ok('a planned adapter has no code behind it', adapterFor(adaptersDoc, 'adp-wordpress', { root }).adapter === null &&
  adapterFor(adaptersDoc, STATIC_FILES_ADAPTER, { root }).adapter !== null);
ok('the adapter registry declares one implemented adapter and four planned boundaries',
  adaptersDoc.adapters.filter((entry) => entry.state === 'implemented').length === 1 &&
  adaptersDoc.adapters.filter((entry) => entry.state === 'planned').length === 4 &&
  adaptersDoc.adapters.filter((entry) => entry.state === 'planned').every((entry) => entry.capabilityMissing && !entry.implementedBy));

console.log('');
if (failures) {
  console.log('FAILURES: ' + failures + ' (' + checks + ' checks)');
  process.exit(1);
}
console.log('ALL CHECKS PASSED (' + checks + ' checks)');

