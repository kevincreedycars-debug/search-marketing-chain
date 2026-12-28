// test-audit-rules.mjs — unit checks for the M10 audit rules, the finding vocabulary and the
// optimisation task engine.
// Run with: npm run test:audit
//
// Read-only over the committed registries and the demonstration record, plus synthetic
// observations: a check must never pass without data, a blocked check must never pass or fail, a
// priority must be the documented formula, and a recurring finding must update one task instead of
// creating a second one.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as rules from '../assets/js/audit-rules.js';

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
const modules = readJson('data/optimisation-modules.json');
const demo = readJson('data/website-audit-demo.json');
const moduleById = new Map(modules.modules.map((module) => [module.id, module]));

// 1. The check registry is well formed against the module registry.
ok('check ids are unique and chk-<slug>',
  new Set(rules.CHECKS.map((check) => check.id)).size === rules.CHECKS.length &&
  rules.CHECKS.every((check) => rules.CHECK_ID.test(check.id)));
ok('every check names a registered module',
  rules.CHECKS.every((check) => moduleById.has(check.moduleId)),
  rules.CHECKS.filter((check) => !moduleById.has(check.moduleId)).map((check) => check.id).join(','));
ok('every check names only nodes its module names',
  rules.CHECKS.every((check) => {
    const module = moduleById.get(check.moduleId);
    return module && check.nodeIds.length > 0 && check.nodeIds.every((id) => module.nodeIds.includes(id));
  }),
  rules.CHECKS.filter((check) => {
    const module = moduleById.get(check.moduleId);
    return !module || !check.nodeIds.every((id) => module.nodeIds.includes(id));
  }).map((check) => check.id).join(','));
ok('every module has at least one declared check',
  modules.modules.every((module) => rules.CHECKS.some((check) => check.moduleId === module.id)));
ok('every check states what it observes, cannot see and recommends',
  rules.CHECKS.every((check) => check.explanation && check.limitation && check.action && check.evidenceNote && check.name));
ok('a blocked check states its reason and carries no evaluate function',
  rules.CHECKS.filter((check) => check.capability !== 'implemented')
    .every((check) => Boolean(check.blockedReason) && typeof check.evaluate === 'undefined'));
ok('every severity is one of the declared levels',
  rules.CHECKS.every((check) => rules.SEVERITIES.includes(check.severity)));
ok('no check carries a weight, a threshold or an evidence id',
  rules.CHECKS.every((check) => !('weight' in check) && !('evidenceId' in check) && !('promoted' in check)));

// 2. An empty observation produces no pass and no failure: a check without data cannot clear a site.
const empty = rules.evaluateChecks({});
ok('no check passes on an empty observation', empty.findings.every((finding) => finding.status !== 'passed'),
  empty.findings.filter((finding) => finding.status === 'passed').map((finding) => finding.checkId).join(','));
ok('no implemented check fails on an empty observation',
  empty.findings.filter((finding) => finding.capability === 'implemented').every((finding) => finding.status === 'insufficient-data'));
ok('every blocked check reports blocked on an empty observation',
  empty.findings.filter((finding) => finding.capability !== 'implemented').every((finding) => finding.status === 'blocked') &&
  empty.summary.blocked === rules.CHECKS.filter((check) => check.capability !== 'implemented').length);
ok('a check whose observation cannot be read reports insufficient data, not a pass',
  (() => {
    const hostile = {
      pages: [{
        url: 'http://127.0.0.1/x',
        status: 200,
        contentType: 'text/html',
        html: { get metaRobots() { throw new Error('unreadable'); } }
      }],
      links: [],
      errors: []
    };
    const result = rules.evaluateChecks(hostile);
    const noindex = result.findings.find((finding) => finding.checkId === 'chk-noindex-on-linked-pages');
    return noindex.status === 'insufficient-data' && /could not read/.test(noindex.explanation);
  })());

// 3. Coverage is a reading, not a promotion: it never changes a module maturity or a plan state.
const coverage = rules.checkCoverage(modules);
ok('coverage counts every module and every check',
  coverage.counts.modules === modules.modules.length && coverage.counts.checks === rules.CHECKS.length &&
  coverage.counts.implemented + coverage.counts.blocked === rules.CHECKS.length);
ok('no check names a module that does not exist', coverage.counts.orphaned === 0);
ok('coverage never raises a module maturity',
  coverage.rows.every((row) => row.maturity === 'planned'),
  coverage.rows.filter((row) => row.maturity !== 'planned').map((row) => row.moduleId).join(','));
ok('a partly implemented module is reported as partial, not as running',
  coverage.rows.filter((row) => row.state === 'partial').length >= 3 &&
  coverage.rows.every((row) => row.state !== 'checks-implemented' || row.blocked === 0));

// 4. The priority is a formula, not an opinion.
const finding = (severity, urls) => ({ checkId: 'chk-x', severity, affectedUrls: new Array(urls).fill('http://127.0.0.1/x') });
ok('severity outweighs scope', rules.priorityOf(finding('critical', 1), 10).score > rules.priorityOf(finding('high', 10), 10).score);
ok('scope breaks ties inside a severity', rules.priorityOf(finding('high', 10), 10).score > rules.priorityOf(finding('high', 1), 10).score);
ok('the scope buckets are 1, 4 and 10 URLs',
  rules.scopeBucket(0) === 0 && rules.scopeBucket(1) === 1 && rules.scopeBucket(3) === 1 &&
  rules.scopeBucket(4) === 2 && rules.scopeBucket(9) === 2 && rules.scopeBucket(10) === 3);
ok('the module priority term rewards the module that runs first',
  rules.priorityOf(finding('medium', 1), 10).score > rules.priorityOf(finding('medium', 1), 110).score);
ok('the same finding and module always give the same score and band',
  rules.priorityOf(finding('high', 5), 30).score === rules.priorityOf(finding('high', 5), 30).score &&
  rules.priorityOf(finding('high', 5), 30).band === 'P2');
ok('the rationale spells the formula out', /1000/.test(rules.priorityOf(finding('low', 2), 40).rationale));
ok('a critical finding is P1 and a low finding is P4',
  rules.priorityOf(finding('critical', 1), 10).band === 'P1' && rules.priorityOf(finding('low', 1), 10).band === 'P4');

// 5. The task engine: stable ids, dedupe, history, resolution.
const failedFinding = {
  checkId: 'chk-orphan-pages',
  checkVersion: 1,
  moduleId: 'mod-internal-linking',
  nodeIds: ['gseo-links-internal'],
  status: 'failed',
  severity: 'medium',
  title: 'Indexable page with no internal link pointing at it',
  explanation: '1 indexable page has no internal link.',
  action: 'Link to the page.',
  affectedUrls: ['http://127.0.0.1/orphan/']
};
ok('a task id is task-<website-id>-<check-id>',
  rules.TASK_ID.test(rules.taskIdFor('web-smc-test-site', 'chk-orphan-pages')) &&
  rules.taskIdFor('web-x', 'chk-orphan-pages') === 'task-web-x-chk-orphan-pages');
const first = rules.buildTasks([failedFinding], { websiteId: 'web-x', runId: 'run-1', at: '2026-12-28T10:00:00.000Z', modulesDoc: modules });
ok('a failed finding creates one open task', first.created.length === 1 && first.tasks[0].status === 'open' && first.tasks[0].timesSeen === 1);
ok('the task carries the module dependencies it waits on',
  first.tasks[0].dependencies.length === 1 && first.tasks[0].dependencies[0].moduleId === 'mod-indexing-canonicalisation');
ok('the task carries its verification requirement',
  Boolean(first.tasks[0].verification.how) && first.tasks[0].verification.checkId === 'chk-orphan-pages');
ok('a task carries no evidence id and no promotion',
  ['promoted', 'evidenceId', 'evidenceIds', 'reviewStatus'].every((key) => first.tasks[0][key] === undefined));
const second = rules.buildTasks([failedFinding], {
  websiteId: 'web-x', runId: 'run-2', at: '2026-12-29T10:00:00.000Z', modulesDoc: modules, existingTasks: first.tasks
});
ok('a recurring finding updates the same task and creates no second one',
  second.created.length === 0 && second.tasks.length === 1 && second.tasks[0].id === first.tasks[0].id);
ok('the recurring task counts the runs it was seen in',
  second.tasks[0].timesSeen === 2 && second.tasks[0].runIds.join(',') === 'run-1,run-2' &&
  second.tasks[0].createdAt === '2026-12-28T10:00:00.000Z' && second.tasks[0].updatedAt === '2026-12-29T10:00:00.000Z');
ok('the task keeps its history', second.tasks[0].history.map((entry) => entry.event).join(',') === 'created,recurred');
const recheck = rules.buildTasks([failedFinding], {
  websiteId: 'web-x', runId: 'run-2', at: '2026-12-29T10:05:00.000Z', modulesDoc: modules, existingTasks: second.tasks
});
ok('re-running one run id does not count the finding twice', recheck.tasks[0].timesSeen === 2 && recheck.created.length === 0);
const passedRun = rules.buildTasks([{ ...failedFinding, status: 'passed', affectedUrls: [] }], {
  websiteId: 'web-x', runId: 'run-3', at: '2026-12-30T10:00:00.000Z', modulesDoc: modules, existingTasks: recheck.tasks
});
ok('a check that passes on a re-crawl resolves the task',
  passedRun.resolved.length === 1 && passedRun.tasks[0].status === 'resolved' &&
  passedRun.tasks[0].resolution.runId === 'run-3' && passedRun.tasks[0].affectedUrls.length === 0);
const reopened = rules.buildTasks([failedFinding], {
  websiteId: 'web-x', runId: 'run-4', at: '2026-12-31T10:00:00.000Z', modulesDoc: modules, existingTasks: passedRun.tasks
});
ok('a defect seen again after a resolution reopens the task',
  reopened.tasks[0].status === 'open' && reopened.tasks[0].history.slice(-1)[0].event === 'reopened');
const insufficientRun = rules.buildTasks([{ ...failedFinding, status: 'insufficient-data', affectedUrls: [] }], {
  websiteId: 'web-x', runId: 'run-5', at: '2027-01-01T10:00:00.000Z', modulesDoc: modules, existingTasks: reopened.tasks
});
ok('insufficient data neither resolves nor closes a task',
  insufficientRun.tasks[0].status === 'open' && insufficientRun.resolved.length === 0 && insufficientRun.created.length === 0);
ok('tasks are ordered by score, then id',
  rules.orderTasks([
    { id: 'task-b', priority: { score: 10 } },
    { id: 'task-a', priority: { score: 10 } },
    { id: 'task-c', priority: { score: 20 } }
  ]).map((task) => task.id).join(',') === 'task-c,task-a,task-b');
ok('the task summary counts open work and the URLs it touches',
  (() => {
    const summary = rules.taskSummary(reopened.tasks);
    summary.byBand.P3 = summary.byBand.P3 || 0;
    return summary.open === 1 && summary.openUrls === 1 && summary.byBand.P3 === 1;
  })());

// 6. The committed demonstration record agrees with the rules.
const snapshot = demo.websites['web-smc-test-site'];
const summary = rules.findingSummary(snapshot.findings);
ok('the demonstration is labelled synthetic and says so',
  demo.demo === true && demo.source === 'synthetic-demo' && /not an audit of a real website/.test(demo.note));
ok('the demonstration carries every declared check', snapshot.findings.length === rules.CHECKS.length);
ok('the demonstration summary counts match the findings',
  snapshot.run.summary.failed === summary.failed && snapshot.run.summary.passed === summary.passed &&
  snapshot.run.summary.blocked === summary.blocked);
ok('every failed finding in the demonstration has a task',
  snapshot.findings.filter((entry) => entry.status === 'failed')
    .every((entry) => snapshot.tasks.some((task) => task.checkId === entry.checkId)));
ok('the demonstration tasks are stored in priority order',
  snapshot.tasks.every((task, index) => index === 0 || snapshot.tasks[index - 1].priority.score >= task.priority.score));
ok('a blocked check in the demonstration observed nothing',
  snapshot.findings.filter((entry) => entry.status === 'blocked').every((entry) => entry.affectedUrls.length === 0));

console.log('');
if (failures) {
  console.log('FAILURES: ' + failures + ' (' + checks + ' checks)');
  process.exit(1);
}
console.log('ALL CHECKS PASSED (' + checks + ' checks)');
