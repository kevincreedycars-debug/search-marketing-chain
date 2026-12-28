// test-module-rules.mjs — unit checks for the M8 optimisation-module rules.
// Run with: npm run test:modules
//
// Synthetic fixtures only: the orchestration rules must be provable without touching the real
// registry, so a placeholder interface, a dependency cycle or a self-dependency is exercised here
// rather than in data/optimisation-modules.json.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  priorityOrder,
  dependencyProblems,
  planModules,
  evidenceReading,
  moduleIntegrationStates,
  integrationIndex
} from '../assets/js/module-rules.js';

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

function module(id, priority, dependsOn, dataRequirements, maturity) {
  return {
    id,
    name: id,
    priority,
    dependsOn: dependsOn || [],
    dataRequirements: dataRequirements || [],
    maturity: maturity || 'planned',
    nodeIds: []
  };
}

const fixture = {
  schema: 'smc.optimisation-modules.v1',
  integrations: [
    { id: 'int-live', name: 'Live interface', group: 'platform', state: 'implemented' },
    { id: 'int-stub', name: 'Placeholder interface', group: 'platform', state: 'placeholder' }
  ],
  modules: [
    module('mod-c', 3, ['mod-b'], ['int-live'], 'live'),
    module('mod-a', 1, [], ['int-live'], 'live'),
    module('mod-b', 2, ['mod-a'], ['int-live', 'int-stub'], 'live'),
    module('mod-tie', 1, [], ['int-live'], 'planned')
  ]
};

// 1. Priority ordering is priority first, id second.
const ordered = priorityOrder(fixture.modules).map((entry) => entry.id);
ok('priorityOrder sorts by priority then id', ordered.join(',') === 'mod-a,mod-tie,mod-b,mod-c', ordered.join(','));

// 2. The plan respects dependencies over raw priority: mod-b (priority 2) cannot come before mod-a
//    (priority 1), and mod-c waits for mod-b.
const plan = planModules(fixture);
ok('plan order respects dependencies', plan.order.join(',') === 'mod-a,mod-tie,mod-b,mod-c', plan.order.join(','));
ok('an implemented interface and no dependency is ready', plan.entries[0].state === 'ready');
ok('a live module with every interface implemented is executable', plan.entries[0].executable === true);
ok('the same state on a planned module is not executable', plan.entries[1].state === 'ready' && plan.entries[1].executable === false);
ok('a placeholder interface holds a module at awaiting-data', plan.entries[2].state === 'awaiting-data');
ok('the placeholder is named', plan.entries[2].missing.length === 1 && plan.entries[2].missing[0].id === 'int-stub');
ok('a module behind an unready dependency says so', plan.entries[3].state === 'waiting-on-dependency');
ok('the unready dependency is named', plan.entries[3].waitingOn[0].id === 'mod-b');
ok('plan counts add up', plan.counts.total === 4 && plan.counts.ready === 2 && plan.counts.executable === 1
  && plan.counts.awaitingData === 1 && plan.counts.waitingOnDependency === 1 && plan.counts.broken === 0);
ok('a clean registry reports no dependency problems',
  plan.problems.unknown.length === 0 && plan.problems.self.length === 0 && plan.problems.cycles.length === 0);

// 3. A cycle is detected once, both members are broken and nothing is silently dropped.
const cyclic = { integrations: [], modules: [
  module('mod-x', 1, ['mod-y']),
  module('mod-y', 2, ['mod-x']),
  module('mod-z', 3, ['mod-x'])
] };
const cyclePlan = planModules(cyclic);
ok('a two-module cycle is found', dependencyProblems(cyclic.modules).cycles.length === 1);
ok('every member of the cycle is broken',
  cyclePlan.entries.filter((entry) => entry.id !== 'mod-z').every((entry) => entry.state === 'broken'));
const cycleMember = cyclePlan.entries.find((entry) => entry.id === 'mod-x');
ok('the cycle reason names the loop',
  cycleMember.reasons.some((reason) => reason.includes('dependency cycle')), JSON.stringify(cycleMember.reasons));
ok('a module behind the cycle is still reported',
  cyclePlan.entries.length === 3 && cyclePlan.entries.some((entry) => entry.id === 'mod-z' && entry.state !== 'ready'));
ok('every module appears in the plan exactly once', new Set(cyclePlan.order).size === 3);

// 4. An unknown dependency and a self-dependency are problems, not silent passes.
const bad = { integrations: [], modules: [module('mod-self', 1, ['mod-self']), module('mod-orphan', 2, ['mod-missing'])] };
const badPlan = planModules(bad);
ok('a self dependency is reported', dependencyProblems(bad.modules).self.length === 1);
ok('an unknown dependency is reported', dependencyProblems(bad.modules).unknown.length === 1);
ok('both bad modules are broken and not executable',
  badPlan.counts.broken === 2 && badPlan.counts.executable === 0);
ok('an unregistered data requirement is broken, never awaiting-data',
  planModules({ integrations: [], modules: [module('mod-needs', 1, [], ['int-nowhere'])] }).entries[0].state === 'broken');

// 5. Evidence reading is derived from node status, never typed.
const nodes = new Map([
  ['n-one', { node: { id: 'n-one', status: 'confirmed' }, chainId: 'google-seo' }],
  ['n-two', { node: { id: 'n-two', status: 'suspected' }, chainId: 'bing-seo' }]
]);
const mixed = evidenceReading({ nodeIds: ['n-one', 'n-two', 'n-gone'] }, nodes);
ok('evidence reading counts confirmed nodes', mixed.confirmed === 1 && mixed.known === 2 && mixed.total === 3);
ok('a missing node is named', mixed.missing.length === 1 && mixed.missing[0] === 'n-gone');
ok('one suspected node keeps the module suspected', mixed.state === 'suspected');
ok('every node confirmed reads confirmed',
  evidenceReading({ nodeIds: ['n-one'] }, nodes).state === 'confirmed');
ok('no node ids reads suspected, never confirmed', evidenceReading({ nodeIds: [] }, nodes).state === 'suspected');

// 6. Integration reading keeps an unknown id as missing.
const states = moduleIntegrationStates(fixture, fixture.modules[2]);
ok('integration states follow the registry',
  states.length === 2 && states[0].state === 'implemented' && states[1].state === 'placeholder');
ok('an unregistered interface reads missing',
  moduleIntegrationStates(fixture, { dataRequirements: ['int-ghost'] })[0].state === 'missing');
ok('the index is keyed by id', integrationIndex(fixture).get('int-stub').state === 'placeholder');

// 7. The committed registry is itself well formed.
const registryPath = path.join(ROOT, 'data', 'optimisation-modules.json');
if (fs.existsSync(registryPath)) {
  const doc = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
  const committed = planModules(doc);
  ok('the committed registry has no dependency problems',
    committed.problems.unknown.length === 0 && committed.problems.self.length === 0
    && committed.problems.cycles.length === 0, JSON.stringify(committed.problems));
  ok('the committed registry plans every module', committed.order.length === doc.modules.length);
  ok('no committed module is executable while its interfaces are placeholders',
    committed.counts.executable === 0, String(committed.counts.executable));
  ok('every committed module at least declares one data requirement',
    doc.modules.every((entry) => (entry.dataRequirements || []).length > 0));
} else {
  console.log('skip  committed registry checks (data/optimisation-modules.json not present)');
}

console.log('\n' + (failures ? 'FAILURES: ' + failures : 'ALL CHECKS PASSED') + ' (' + checks + ' checks)');
process.exit(failures ? 1 : 0);
