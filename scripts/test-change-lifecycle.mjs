// test-change-lifecycle.mjs — M11: the controlled optimisation lifecycle, end to end.
// Run with: npm run test:lifecycle
//
// This is the real thing on a controlled local website, not a mock: the bundled fixture site is
// copied to a temporary working directory, served on loopback, crawled by the real crawler, audited
// by the real checks, and then really edited by the static-files execution adapter. Every change is
// approved, executed, re-crawled and verified; one is rolled back and the rollback is verified.
//
// It also proves the refusals: an unapproved, a rejected, a stale and a duplicated execution cannot
// run, a failed verification is recorded as failed, and an incomplete crawl is never a success.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { copyFixtureSite, startFixtureSite } from './fixture-site.mjs';
import { openStore } from './audit-store.mjs';
import { auditObservation, crawlWebsite } from './audit.mjs';
import {
  approveProposal,
  changesFor,
  executeProposal,
  planForWebsite,
  rejectProposal,
  rollbackProposal,
  verifyProposal
} from './change-engine.mjs';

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

const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file, 'utf8'), 'utf8').digest('hex');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'smc-lifecycle-'));
const siteRoot = path.join(tmp, 'site');
await copyFixtureSite(siteRoot);
const site = await startFixtureSite({ root: siteRoot, port: 0 });
const store = openStore(path.join(tmp, 'lifecycle.sqlite'));
const websiteId = 'web-lifecycle-site';
const fileOf = (urlPath) => path.join(siteRoot, urlPath.replace(/^\//, '') + 'index.html');

const intent = {
  restrictions: [
    { path: '/x-robots-page/', kind: 'noindex', reason: 'Kept out of the index on purpose: an internal example page.' }
  ],
  headings: { '/products/widget/': 'The widget' },
  titles: {
    '/blog/post-a/': 'How a widget is made — Fixtures Test Site',
    '/blog/post-b/': 'Widget care guide, blog — Fixtures Test Site',
    '/deep/one/two/three/': 'Deep section, level three — Fixtures Test Site'
  },
  descriptions: { '/products/widget/': 'What the widget is and what ships with it.' },
  linkTargets: { '/missing-page/': '/gone-category/' }
};

const website = store.upsertWebsite({
  id: websiteId,
  name: 'Lifecycle controlled test site',
  domain: '127.0.0.1',
  record: 'synthetic-control',
  portfolioId: 'pf-content',
  baseUrl: site.url,
  execution: { adapterId: 'adp-static-files', root: siteRoot, baseUrl: site.url },
  intent,
  note: 'Controlled local test website: a working copy of the bundled fixture site. Nothing here is a real site.'
});
ok('a website is registered with a declared execution target and intent',
  website.execution.adapterId === 'adp-static-files' && website.intent.headings['/products/widget/'] === 'The widget');

// ---- 1. register → crawl → audit → finding → task ------------------------------------------------

const first = await crawlWebsite(store, website, { delayMs: 0, maxPages: 60, maxDepth: 6, crawlId: 'crawl-lifecycle-0001' });
const firstAudit = auditObservation(store, websiteId, { ...first.observation, crawlId: first.id }, 'crawl', { runId: 'run-lifecycle-0001' });
const findingOf = (id) => firstAudit.findings.find((finding) => finding.checkId === id);
ok('the crawl read the controlled site and the audit produced findings',
  first.observation.pages.length === 22 && firstAudit.findings.length === 30);
ok('a confirmed defect is reported as failed and a judgement call as observed',
  findingOf('chk-broken-internal-links').status === 'failed' && findingOf('chk-heading-structure').status === 'observed' &&
  findingOf('chk-structured-data-missing').status === 'observed');
ok('a declared intentional noindex is not reported as a defect',
  !findingOf('chk-noindex-on-linked-pages').affectedUrls.some((url) => url.includes('/x-robots-page/')) &&
  findingOf('chk-noindex-on-linked-pages').affectedUrls.some((url) => url.includes('/noindex-page/')) &&
  findingOf('chk-noindex-on-linked-pages').observed.intendedNoindex === 1);
ok('the audit generated tasks for failed and observed findings',
  firstAudit.summary.failed === 8 && firstAudit.summary.observed === 8 && firstAudit.tasks.length === 16 &&
  firstAudit.tasks.every((task) => task.status === 'open'));
ok('an observed finding carries the judgement flag, a confirmed defect does not',
  firstAudit.tasks.find((task) => task.checkId === 'chk-heading-structure').judgementRequired === true &&
  firstAudit.tasks.find((task) => task.checkId === 'chk-broken-internal-links').judgementRequired === false);

// ---- 2. plan: proposals where a reliable change exists, manual tasks where it does not ------------

const planned = planForWebsite(store, websiteId, { at: '2026-12-28T10:00:00.000Z' });
const byKey = (checkId, needle) => planned.proposals.find((proposal) =>
  proposal.checkId === checkId && (proposal.resources[0].url.includes(needle) || proposal.affectedUrls[0].includes(needle)));
const proposalHeading = byKey('chk-heading-structure', '/products/widget/');
const proposalDescription = byKey('chk-meta-description-missing-or-duplicate', '/products/widget/');
const proposalTitleA = byKey('chk-title-missing-or-duplicate', '/blog/post-a/');
const proposalTitleB = byKey('chk-title-missing-or-duplicate', '/blog/post-b/');
const proposalTitleDeep = byKey('chk-title-missing-or-duplicate', '/deep/one/two/three/');
const proposalLinkIndex = byKey('chk-redirecting-internal-links', '/');
const proposalLinkBad = byKey('chk-redirecting-internal-links', '/bad-anchor/');
const proposalBroken = byKey('chk-broken-internal-links', '/');

ok('planning produced a proposal per reliable change', planned.created.length === 8,
  planned.created.map((proposal) => proposal.id + ':' + proposal.kind + ':' + proposal.resources[0].url).join(' | '));
ok('every proposal has a stable id, a version and the declared fields',
  planned.proposals.every((proposal) => /^chg-web-lifecycle-site-\d{4}$/.test(proposal.id)) &&
  planned.proposals.every((proposal) => proposal.version === 1 && proposal.status === 'awaiting-review') &&
  planned.proposals.every((proposal) => proposal.modification && proposal.modification.summary && proposal.expectedOutcome &&
    proposal.verification.checkId && proposal.rollback.snapshotRequired === true && Array.isArray(proposal.permissions)));
ok('nothing is approved or executed by planning',
  planned.proposals.every((proposal) => proposal.approval.status === 'none') &&
  store.executionsFor(proposalHeading.id).length === 0);
ok('a low-risk proposal is raised for a heading, a description, a title and a link',
  proposalHeading.kind === 'h1-heading' && proposalDescription.kind === 'meta-description' &&
  proposalTitleA.kind === 'page-title' && proposalLinkIndex.kind === 'internal-link' &&
  [proposalHeading, proposalDescription, proposalTitleA, proposalLinkIndex].every((proposal) => proposal.risk === 'low'));
ok('the heading proposal names the exact modification and where it came from',
  /The widget/.test(proposalHeading.modification.summary) && proposalHeading.modification.mode === 'replace-h2' &&
  /owner-declared intent/.test(proposalHeading.evidence.intent));
ok('a high-risk change is a manual task, not a proposal',
  !planned.proposals.some((proposal) => ['canonical', 'robots', 'noindex', 'redirect'].includes(proposal.kind)) &&
  planned.manualTasks.some((task) => task.checkId === 'chk-canonical-target' && task.risk === 'high'));
ok('a change with no declared intent becomes a manual task and no wording is generated',
  planned.manualTasks.some((task) => task.checkId === 'chk-meta-description-missing-or-duplicate' && /No intended description/.test(task.reason)));


// ---- 3. unapproved and rejected proposals cannot execute -------------------------------------------

const widgetFile = fileOf('/products/widget/');
const widgetBefore = sha(widgetFile);
const unapproved = await executeProposal(store, proposalHeading.id, { at: '2026-12-28T10:01:00.000Z' });
ok('an unapproved proposal cannot execute',
  unapproved.ok === false && unapproved.blockers.some((blocker) => blocker.code === 'not-approved') && sha(widgetFile) === widgetBefore);

const rejected = rejectProposal(store, proposalDescription.id, { actor: 'owner', note: 'Not wanted on this page.' });
ok('a proposal can be rejected', rejected.ok === true && rejected.proposal.status === 'rejected');
const rejectedRun = await executeProposal(store, proposalDescription.id, { at: '2026-12-28T10:02:00.000Z' });
ok('a rejected proposal cannot execute',
  rejectedRun.ok === false && rejectedRun.blockers.some((blocker) => blocker.code === 'rejected') && sha(widgetFile) === widgetBefore);

// ---- 4. approve → apply → re-crawl → verify → task resolved ---------------------------------------

const approveHeading = approveProposal(store, proposalHeading.id, { actor: 'owner', note: 'Reviewed the wording.', at: '2026-12-28T10:03:00.000Z' });
ok('an approval is recorded against the exact proposal version',
  approveHeading.ok === true && approveHeading.proposal.status === 'approved' && approveHeading.approval.version === 1 &&
  store.approvalsFor(proposalHeading.id).length === 1);
const runHeading = await executeProposal(store, proposalHeading.id, { crawlOptions: { delayMs: 0, maxPages: 60, maxDepth: 6 } });
const widgetAfter = fs.readFileSync(widgetFile, 'utf8');
ok('the approved change was applied to the real file',
  runHeading.ok === true && /<h1>The widget<\/h1>/.test(widgetAfter) && !/<h2>The widget<\/h2>/.test(widgetAfter));
ok('the execution captured the pre-change state before writing',
  store.snapshotsFor(proposalHeading.id).length === 1 &&
  store.snapshotsFor(proposalHeading.id)[0].files[0].content.includes('<h2>The widget</h2>'));
ok('the adapter read the change back from the file',
  runHeading.adapterVerify.ok === true && /h1 count 1/.test(runHeading.adapterVerify.detail));
ok('the change verified on a re-crawl and the proposal is verified',
  runHeading.verification.outcome === 'verified' && runHeading.proposal.status === 'verified' &&
  runHeading.verification.checkResolved === true);
ok('the task is resolved by the re-audit, not by hand',
  store.getTask('task-' + websiteId + '-chk-heading-structure').status === 'resolved' &&
  store.getTask('task-' + websiteId + '-chk-heading-structure').resolution.runId === runHeading.verification.runId);
ok('the verification kept the before-and-after observations',
  store.observationsFor(proposalHeading.id).length === 1 && store.verificationsFor(proposalHeading.id).length === 1 &&
  store.verificationsFor(proposalHeading.id)[0].beforeStatus === 'observed' &&
  store.verificationsFor(proposalHeading.id)[0].afterStatus === 'passed');
const duplicate = await executeProposal(store, proposalHeading.id);
ok('a proposal cannot be executed twice',
  duplicate.ok === false && duplicate.blockers.some((blocker) => blocker.code === 'already-executed'));


// ---- 5. a stale proposal cannot execute -----------------------------------------------------------

const postBFile = fileOf('/blog/post-b/');
const approveB = approveProposal(store, proposalTitleB.id, { actor: 'owner', at: '2026-12-28T10:04:00.000Z' });
ok('a second proposal is approved', approveB.ok === true);
// Somebody edits the page outside the workflow, and the site is crawled again.
fs.writeFileSync(postBFile, fs.readFileSync(postBFile, 'utf8').replace('</main>', '<p>Edited outside the workflow.</p>\n</main>'), 'utf8');
const recrawl = await crawlWebsite(store, website, { delayMs: 0, maxPages: 60, maxDepth: 6 });
auditObservation(store, websiteId, { ...recrawl.observation, crawlId: recrawl.id }, 'crawl', {});
const staleRun = await executeProposal(store, proposalTitleB.id);
ok('a proposal whose page changed since it was written cannot execute',
  staleRun.ok === false && staleRun.blockers.some((blocker) => blocker.code === 'stale-state') &&
  fs.readFileSync(postBFile, 'utf8').includes('Blog post — Fixtures Test Site'));
const approveA = await approveProposal(store, proposalTitleA.id, { actor: 'owner', at: '2026-12-28T10:04:30.000Z' });
const runTitleA = await executeProposal(store, proposalTitleA.id, { crawlOptions: { delayMs: 0, maxPages: 60, maxDepth: 6 } });
ok('a proposal on a page that did not change is still approved and executes',
  approveA.ok === true && runTitleA.ok === true && runTitleA.proposal.status === 'verified' &&
  /<title>How a widget is made — Fixtures Test Site<\/title>/.test(fs.readFileSync(fileOf('/blog/post-a/'), 'utf8')));

// ---- 6. a failed verification is recorded as failed, and the rollback is verified -----------------

const indexFile = fileOf('/');
const indexBefore = sha(indexFile);
const approveBroken = approveProposal(store, proposalBroken.id, { actor: 'owner', at: '2026-12-28T10:05:00.000Z' });
ok('the broken-link proposal is approved', approveBroken.ok === true);
const brokenRun = await executeProposal(store, proposalBroken.id, { crawlOptions: { delayMs: 0, maxPages: 60, maxDepth: 6 } });
ok('the change was applied but the link now points at another broken URL',
  brokenRun.ok === true && fs.readFileSync(indexFile, 'utf8').includes('href="' + site.url + 'gone-category/"'));
ok('a change that does not resolve the issue is recorded as verification failed, never as a success',
  brokenRun.verification.outcome === 'failed' && brokenRun.proposal.status === 'verification-failed' &&
  brokenRun.verification.issueResolved === false);
ok('the failed change did not resolve the task',
  store.getTask('task-' + websiteId + '-chk-broken-internal-links').status === 'open');
const rollback = await rollbackProposal(store, proposalBroken.id, { crawlOptions: { delayMs: 0, maxPages: 60, maxDepth: 6 } });
ok('the rollback restored the previous file byte for byte',
  rollback.verified === true && sha(indexFile) === indexBefore && rollback.restored.restored.length === 1);
ok('the rollback was verified independently on a fresh crawl',
  rollback.rollbackId && rollback.findingBack === true && rollback.proposal.status === 'rolled-back' &&
  store.rollbacksFor(proposalBroken.id)[0].status === 'verified');
ok('the rollback is recorded with the crawl and run that confirmed it',
  store.rollbacksFor(proposalBroken.id)[0].crawlId === rollback.crawlId &&
  store.observationsFor(proposalBroken.id).some((observation) => observation.kind === 'rollback'));


// ---- 7. the rest of the link changes: per-URL resolution, honestly reported -----------------------

const badAnchorFile = fileOf('/bad-anchor/');
const approveIndexLink = approveProposal(store, proposalLinkIndex.id, { actor: 'owner', at: '2026-12-28T10:06:00.000Z' });
ok('the index link proposal is approved after the rollback restored the page', approveIndexLink.ok === true);
const runIndexLink = await executeProposal(store, proposalLinkIndex.id, { crawlOptions: { delayMs: 0, maxPages: 60, maxDepth: 6 } });
ok('the link in the home page now points at the redirect\'s final URL',
  runIndexLink.ok === true && fs.readFileSync(indexFile, 'utf8').includes('href="' + site.url + 'category/"') &&
  !/<a href="\/old-category\/">Legacy/.test(fs.readFileSync(indexFile, 'utf8')));
ok('the specific link is resolved and verified even though the check is still open for another page',
  runIndexLink.verification.outcome === 'verified' && runIndexLink.verification.checkResolved === false &&
  runIndexLink.proposal.status === 'verified' &&
  store.getTask('task-' + websiteId + '-chk-redirecting-internal-links').status === 'open');
const approveBadLink = approveProposal(store, proposalLinkBad.id, { actor: 'owner', at: '2026-12-28T10:07:00.000Z' });
const runBadLink = await executeProposal(store, proposalLinkBad.id, { crawlOptions: { delayMs: 0, maxPages: 60, maxDepth: 6 } });
ok('the second page\'s link change is applied and verified too',
  approveBadLink.ok === true && runBadLink.ok === true && runBadLink.proposal.status === 'verified' &&
  fs.readFileSync(badAnchorFile, 'utf8').includes('href="' + site.url + 'category/"'));

// ---- 8. a second title change, and an incomplete verification that is not a success ---------------

const approveDeep = approveProposal(store, proposalTitleDeep.id, { actor: 'owner', at: '2026-12-28T10:08:00.000Z' });
ok('the third title proposal is approved', approveDeep.ok === true);
const runDeep = await executeProposal(store, proposalTitleDeep.id, { crawlOptions: { delayMs: 0, maxPages: 2, maxDepth: 1 } });
const deepFile = fileOf('/deep/one/two/three/');
ok('the title change was applied to the page that had none',
  runDeep.ok === true && /<title>Deep section, level three — Fixtures Test Site<\/title>/.test(fs.readFileSync(deepFile, 'utf8')));
ok('a verification crawl that did not finish is recorded as incomplete, never as a success',
  runDeep.verification.outcome === 'incomplete' && runDeep.verification.complete === false &&
  runDeep.proposal.status === 'verification-pending' &&
  /not a success/.test(runDeep.proposal.statusNote));
const revisit = await verifyProposal(store, proposalTitleDeep.id, { crawlOptions: { delayMs: 0, maxPages: 60, maxDepth: 6 } });
ok('the second verification, on a complete crawl, verifies the change',
  revisit.ok === true && revisit.outcome === 'verified' && revisit.proposal.status === 'verified');
ok('the title task resolves only once every missing and duplicated title is fixed',
  store.getTask('task-' + websiteId + '-chk-title-missing-or-duplicate').status === 'resolved' &&
  revisit.checkResolved === true);

// ---- 9. the history holds the whole trace ---------------------------------------------------------

const changes = changesFor(store, websiteId);
ok('the change history holds every proposal with its execution and verification records',
  changes.proposals.length === 8 &&
  changes.proposals.every((proposal) => Array.isArray(proposal.executions) && Array.isArray(proposal.verifications)) &&
  changes.summary.verified >= 4 && changes.summary.rolledBack === 1 && changes.summary.rejected === 1 &&
  changes.proposals.some((proposal) => proposal.verifications.some((entry) => entry.outcome === 'incomplete')) &&
  changes.proposals.some((proposal) => proposal.verifications.some((entry) => entry.outcome === 'failed')));
ok('every write was recorded as an event in the trace',
  changes.events.some((event) => event.type === 'execution-refused') &&
  changes.events.some((event) => event.type === 'implemented') &&
  changes.events.some((event) => event.type === 'rolled-back') &&
  changes.events.some((event) => event.type === 'verification-failed'));
ok('a captured snapshot is offered by hash only, never by content',
  changes.proposals.every((proposal) => proposal.snapshots.every((snapshot) =>
    snapshot.files.every((file) => file.sha256 && file.content === undefined))));
ok('no credential-looking key is stored with the change history',
  !/"(password|secret|token|apiKey|api_key|bearer)"/i.test(JSON.stringify(changes)));

store.close();
await site.close();
fs.rmSync(tmp, { recursive: true, force: true });

console.log('');
if (failures) {
  console.log('FAILURES: ' + failures + ' (' + checks + ' checks)');
  process.exit(1);
}
console.log('ALL CHECKS PASSED (' + checks + ' checks)');

