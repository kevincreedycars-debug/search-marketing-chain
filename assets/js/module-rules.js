// module-rules.js — M8: the optimisation-module interface and the orchestration rules.
//
// data/optimisation-modules.json declares every optimisation module once, against one standard
// interface, and every integration interface a module can ask for. This file holds the rules for
// that contract so the validator (scripts/validate-data.mjs), the unit checks
// (scripts/test-module-rules.mjs) and the dashboard (assets/js/optimisation-modules.js) cannot
// disagree about what a module is or what stands between it and running.
//
// Nothing here executes an audit, calls an interface, schedules a job or writes anything. The
// orchestration plan is a reading of the declared registry, rebuilt at render time: it never edits
// a chain, a node status, an evidence record or research-register.json.

export const MODULE_SCHEMA = 'smc.optimisation-modules.v1';

export const MODULE_ID = /^mod-[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const INTEGRATION_ID = /^int-[a-z0-9]+(?:-[a-z0-9]+)*$/;

// The development maturity of a module: what actually backs it in this build. It is never the same
// thing as the evidence confidence of the research nodes the module rests on (see
// evidenceReading below), and a planned module can never be presented as running.
export const MODULE_MATURITY = ['live', 'local', 'paused', 'planned'];
export const OPERATIONAL_MATURITY = ['live', 'local'];

// An integration interface is either implemented (something in this repository already reads or
// writes through it, and names what) or a placeholder (nothing is connected).
export const INTEGRATION_STATES = ['implemented', 'placeholder'];
export const INTEGRATION_GROUPS = ['planning', 'analytics', 'execution', 'platform'];
export const IMPLEMENTATION_MODES = ['manual', 'assisted', 'automated'];

// What the orchestration plan can say about a module, in the order it is decided:
//   broken                the definition itself is wrong (unknown or circular dependency, missing interface)
//   waiting-on-dependency a module it depends on is not ready
//   awaiting-data         an interface it needs is a placeholder or missing
//   ready                 every dependency is ready and every interface it needs is implemented
export const PLAN_STATES = ['ready', 'awaiting-data', 'waiting-on-dependency', 'broken'];

// Keys every module record carries besides the interface fields declared in the registry file.
export const MODULE_IDENTITY_FIELDS = [
  'id',
  'name',
  'stage',
  'categoryId',
  'priority',
  'dependsOn',
  'dataRequirements',
  'nodeIds',
  'maturity',
  'lastReviewed'
];

// A registry may never carry these: a module is a definition, not a finding. It changes no node
// status and adds no evidence record, so it cannot hold a promotion or an evidence id.
export const FORBIDDEN_FIELDS = ['promoted', 'status', 'evidenceId', 'evidenceIds', 'reviewStatus'];

export function priorityOrder(modules) {
  return [...(modules || [])].sort((a, b) => {
    const byPriority = (Number(a.priority) || 0) - (Number(b.priority) || 0);
    return byPriority !== 0 ? byPriority : String(a.id).localeCompare(String(b.id));
  });
}

export function integrationIndex(doc) {
  const list = doc && Array.isArray(doc.integrations) ? doc.integrations : [];
  return new Map(list.map((integration) => [integration.id, integration]));
}

// Every simple dependency cycle, each reported once with its ids rotated to a stable start so the
// same cycle cannot be listed twice from a different entry point.
function findCycles(modules) {
  const byId = new Map(modules.map((module) => [module.id, module]));
  const cycles = [];
  const seen = new Set();
  const walk = (id, path) => {
    const at = path.indexOf(id);
    if (at !== -1) {
      const cycle = path.slice(at);
      const first = [...cycle].sort()[0];
      const start = cycle.indexOf(first);
      const rotated = cycle.slice(start).concat(cycle.slice(0, start));
      const key = rotated.join('>');
      if (!seen.has(key)) {
        seen.add(key);
        cycles.push(rotated);
      }
      return;
    }
    const module = byId.get(id);
    if (!module) return;
    const next = path.concat(id);
    (module.dependsOn || []).forEach((dep) => walk(dep, next));
  };
  modules.forEach((module) => walk(module.id, []));
  return cycles;
}

export function dependencyProblems(modules) {
  const list = Array.isArray(modules) ? modules : [];
  const ids = new Set(list.map((module) => module.id));
  const unknown = [];
  const self = [];
  list.forEach((module) => {
    (module.dependsOn || []).forEach((dep) => {
      if (dep === module.id) self.push({ module: module.id, dependency: dep });
      else if (!ids.has(dep)) unknown.push({ module: module.id, dependency: dep });
    });
  });
  return { unknown, self, cycles: findCycles(list) };
}

function entryFor(module, emitted, integrations, broken) {
  const reasons = [];
  const missing = [];
  const waitingOn = [];

  if (broken.has(module.id) && broken.reasons.has(module.id)) reasons.push(broken.reasons.get(module.id));
  (module.dependsOn || []).forEach((dep) => {
    if (dep === module.id) return;
    const target = emitted.get(dep);
    if (!target) {
      // A dependency the registry names but cannot place (a cycle member) is still a real block:
      // report it as broken rather than as a missing id.
      if (broken.has(dep)) waitingOn.push({ id: dep, name: dep, state: 'broken' });
      else reasons.push('its dependency ' + dep + ' is not named in the module registry');
      return;
    }
    if (target.state !== 'ready') waitingOn.push({ id: target.id, name: target.name, state: target.state });
  });
  (module.dataRequirements || []).forEach((required) => {
    const integration = integrations.get(required);
    if (!integration) {
      reasons.push('its data requirement ' + required + ' is not a registered interface');
      return;
    }
    if (integration.state !== 'implemented') {
      missing.push({ id: integration.id, name: integration.name, state: integration.state });
    }
  });

  let state = 'ready';
  if (reasons.length) state = 'broken';
  else if (waitingOn.length) state = 'waiting-on-dependency';
  else if (missing.length) state = 'awaiting-data';

  const maturity = MODULE_MATURITY.includes(module.maturity) ? module.maturity : 'planned';
  return {
    id: module.id,
    name: module.name || module.id,
    priority: Number(module.priority) || 0,
    maturity,
    state,
    // Executable means the registry says every interface is real and the module itself is built: a
    // planned definition with all its interfaces implemented is ready to build on, not something
    // that runs. Nothing in this repository runs a module either way.
    executable: state === 'ready' && OPERATIONAL_MATURITY.includes(maturity),
    missing,
    waitingOn,
    reasons
  };
}

// The orchestration plan: every module in an order that respects its dependencies and, between
// modules that are otherwise equal, its declared priority. The plan is a reading, not a runner.
export function planModules(doc) {
  const modules = doc && Array.isArray(doc.modules) ? doc.modules : [];
  const integrations = integrationIndex(doc);
  const problems = dependencyProblems(modules);
  const broken = new Set();
  const reasons = new Map();
  problems.self.forEach((problem) => {
    broken.add(problem.module);
    reasons.set(problem.module, 'it lists itself as a dependency');
  });
  problems.unknown.forEach((problem) => {
    broken.add(problem.module);
    reasons.set(problem.module, 'its dependency ' + problem.dependency + ' is not named in the module registry');
  });
  problems.cycles.forEach((cycle) => {
    cycle.forEach((id) => {
      broken.add(id);
      reasons.set(id, 'dependency cycle: ' + cycle.join(' \u2192 '));
    });
  });
  broken.reasons = reasons;

  const byId = new Map(modules.map((module) => [module.id, module]));
  const remaining = new Set(modules.map((module) => module.id));
  const emitted = new Map();
  const order = [];

  while (remaining.size) {
    const candidates = [...remaining].filter((id) => {
      const module = byId.get(id);
      if (broken.has(id)) return false;
      return (module.dependsOn || []).every(
        (dep) => dep === id || emitted.has(dep) || !byId.has(dep) || broken.has(dep)
      );
    });
    if (!candidates.length) break;
    candidates.sort((a, b) => {
      const byPriority = (Number(byId.get(a).priority) || 0) - (Number(byId.get(b).priority) || 0);
      return byPriority !== 0 ? byPriority : a.localeCompare(b);
    });
    const id = candidates[0];
    remaining.delete(id);
    const entry = entryFor(byId.get(id), emitted, integrations, broken);
    emitted.set(id, entry);
    order.push(id);
  }

  // Anything the loop could not place sits in a cycle (or behind one): it is reported, in priority
  // order and with its reason, rather than silently dropped from the plan.
  priorityOrder([...remaining].map((id) => byId.get(id))).forEach((module) => {
    const entry = entryFor(module, emitted, integrations, broken);
    if (!entry.reasons.length) entry.reasons.push('it sits behind a dependency cycle');
    if (entry.state !== 'broken') {
      entry.state = 'broken';
      entry.executable = false;
    }
    emitted.set(module.id, entry);
    order.push(module.id);
    remaining.delete(module.id);
  });

  const entries = order.map((id) => emitted.get(id));
  const counts = {
    total: entries.length,
    ready: 0,
    executable: 0,
    awaitingData: 0,
    waitingOnDependency: 0,
    broken: 0
  };
  entries.forEach((entry) => {
    if (entry.state === 'ready') counts.ready += 1;
    if (entry.executable) counts.executable += 1;
    if (entry.state === 'awaiting-data') counts.awaitingData += 1;
    if (entry.state === 'waiting-on-dependency') counts.waitingOnDependency += 1;
    if (entry.state === 'broken') counts.broken += 1;
  });

  return {
    order,
    entries,
    counts,
    problems: { unknown: problems.unknown, self: problems.self, cycles: problems.cycles }
  };
}

// The evidence confidence of a module is derived from the research nodes it names, never typed:
// confirmed only when every node it names is confirmed. `nodesById` is a Map (or Map-like) of node
// id to either the node or the { node, chainId } entry data.js keeps.
export function evidenceReading(module, nodesById) {
  const ids = Array.isArray(module && module.nodeIds) ? module.nodeIds : [];
  const missing = [];
  let confirmed = 0;
  ids.forEach((id) => {
    const entry = nodesById && typeof nodesById.get === 'function' ? nodesById.get(id) : null;
    const node = entry && entry.node ? entry.node : entry;
    if (!node) {
      missing.push(id);
      return;
    }
    if (node.status === 'confirmed') confirmed += 1;
  });
  return {
    total: ids.length,
    known: ids.length - missing.length,
    confirmed,
    missing,
    state: ids.length > 0 && confirmed === ids.length ? 'confirmed' : 'suspected'
  };
}

// ---- labels ------------------------------------------------------------------------------------
//
// The words and the shared badge classes, declared once so the dashboard, the validator output
// and the unit checks name a state the same way. Like intake-rules.js, a badge reuses the existing
// evidence vocabulary and never relies on colour alone: green only for what is actually in place,
// amber for something that is not built or is stuck, grey for the states in between.

export const MODULE_MATURITY_LABELS = {
  live: 'Live',
  local: 'Local only',
  paused: 'Paused',
  planned: 'Planned'
};

// The same mapping the platform map (assets/js/architecture.js) uses, so one maturity reads the
// same on both surfaces.
export const MODULE_MATURITY_BADGES = {
  live: 'badge-confirmed',
  local: 'badge-evidence',
  paused: 'badge-suspected',
  planned: 'badge-suspected'
};

export const PLAN_STATE_LABELS = {
  ready: 'Interfaces in place',
  'awaiting-data': 'Awaiting data',
  'waiting-on-dependency': 'Waiting on a dependency',
  broken: 'Broken definition'
};

export const PLAN_STATE_BADGES = {
  ready: 'badge-confirmed',
  'awaiting-data': 'badge-suspected',
  'waiting-on-dependency': 'badge-evidence',
  broken: 'badge-suspected'
};

export const INTEGRATION_STATE_LABELS = {
  implemented: 'Implemented',
  placeholder: 'Placeholder',
  missing: 'Not registered'
};

export const INTEGRATION_STATE_BADGES = {
  implemented: 'badge-confirmed',
  placeholder: 'badge-evidence',
  missing: 'badge-suspected'
};

export const INTEGRATION_GROUP_LABELS = {
  planning: 'Planning',
  analytics: 'Analytics',
  execution: 'Execution',
  platform: 'Platform'
};

export const IMPLEMENTATION_MODE_LABELS = {
  manual: 'Manual',
  assisted: 'Assisted',
  automated: 'Automated'
};

// The interfaces one module asks for, in the order it declares them, with the registry state of
// each. An id the registry does not know reads as `missing`, never as implemented.
export function moduleIntegrationStates(doc, module) {
  const integrations = integrationIndex(doc);
  return (module && Array.isArray(module.dataRequirements) ? module.dataRequirements : []).map((id) => {
    const integration = integrations.get(id);
    return integration
      ? { id: integration.id, name: integration.name, group: integration.group, state: integration.state }
      : { id, name: id, group: 'unknown', state: 'missing' };
  });
}
