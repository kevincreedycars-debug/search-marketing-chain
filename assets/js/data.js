// data.js — loads the research data files and derives statistics.
// Presentation code must never hardcode chain content or progress numbers.

const CHAIN_FILES = [
  ['google-seo', 'data/chains/google-seo.json'],
  ['bing-seo', 'data/chains/bing-seo.json'],
  ['google-aeo', 'data/chains/google-aeo.json'],
  ['chatgpt-aeo', 'data/chains/chatgpt-aeo.json'],
  ['claude-aeo', 'data/chains/claude-aeo.json'],
  ['master-optimisation', 'data/master-optimisation.json']
];

async function fetchJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error('Failed to load ' + path + ' (' + res.status + ')');
  return res.json();
}

export function walkNode(node, out = []) {
  out.push(node);
  (node.children || []).forEach((child) => walkNode(child, out));
  return out;
}

export function indexChain(chain) {
  const nodesById = new Map();
  const categories = (chain.categories || []).map((category) => {
    const roots = category.nodes || [];
    const flatNodes = roots.flatMap((node) => walkNode(node));
    flatNodes.forEach((node) => nodesById.set(node.id, { node, category, chainId: chain.id }));
    return { ...category, roots, flatNodes };
  });
  const all = [...nodesById.values()].map((entry) => entry.node);
  const confirmed = all.filter((node) => node.status === 'confirmed').length;
  return {
    ...chain,
    categories,
    nodesById,
    stats: { total: all.length, confirmed, suspected: all.length - confirmed }
  };
}

export const state = {
  order: CHAIN_FILES.map(([id]) => id),
  chains: {},
  evidence: new Map(),
  evidenceOrder: [],
  register: [],
  registerUpdated: null,
  registry: { updated: null, repositories: [], sources: [] },
  collectionStatus: null,
  researchProgress: null,
  experiments: null,
  modules: null,
  websites: null,
  connectors: null,
  adapters: null,
  auditDemo: null,
  repositories: new Map(),
  templates: new Map()
};

// Loads the source registry (data/research/sources.json) and then every committed
// repository records file it lists. A missing registry or records file is logged and
// skipped: it must never stop the chain views from rendering.
async function loadRepositories() {
  let registryDoc = null;
  try {
    registryDoc = await fetchJson('data/research/sources.json');
  } catch (error) {
    console.warn('Source registry unavailable:', error);
    return;
  }

  state.registry = {
    updated: registryDoc.updated || null,
    repositories: Array.isArray(registryDoc.repositories) ? registryDoc.repositories : [],
    sources: Array.isArray(registryDoc.sources) ? registryDoc.sources : []
  };

  const withRecords = state.registry.repositories.filter(
    (repo) => typeof repo.recordsFile === 'string' && repo.recordsFile
  );
  const loaded = await Promise.all(withRecords.map((repo) => fetchJson(repo.recordsFile).catch((error) => {
    console.warn('Research repository unavailable:', repo.recordsFile, error);
    return null;
  })));

  state.repositories = new Map();
  withRecords.forEach((repo, index) => {
    if (loaded[index]) state.repositories.set(repo.id, loaded[index]);
  });

  // A repository whose records document names a templatesFile (SMC Research Papers) also loads
  // its section templates. Both are plain data: the templates describe the questions a paper
  // answers and never contribute a claim, a status or an evidence record.
  const templatesFiles = [...new Set(
    withRecords
      .map((repo) => state.repositories.get(repo.id))
      .filter((doc) => doc && typeof doc.templatesFile === 'string' && doc.templatesFile)
      .map((doc) => doc.templatesFile)
  )];
  const templateDocs = await Promise.all(templatesFiles.map((path) => fetchJson(path).catch((error) => {
    console.warn('Paper templates unavailable:', path, error);
    return null;
  })));
  state.templates = new Map();
  templatesFiles.forEach((path, index) => {
    if (templateDocs[index]) state.templates.set(path, templateDocs[index]);
  });

  // The collection run log (M5.1) is optional: without it the repository views still render,
  // they just cannot say when a source was last collected.
  try {
    state.collectionStatus = await fetchJson('data/research/collection-status.json');
  } catch (error) {
    state.collectionStatus = null;
    console.warn('Collection status unavailable:', error);
  }

  // The research progress ledger (M5.5) is optional too: it is derived by the local Knowledge
  // Base from completed artefacts, and the dashboard renders without it.
  try {
    state.researchProgress = await fetchJson('data/research/gseo-research-progress.json');
  } catch (error) {
    state.researchProgress = null;
    console.warn('Research progress ledger unavailable:', error);
  }

  // The SEO Experiment Register (M6) is a committed data file the owner writes. It ships empty
  // and the register view renders without it.
  try {
    state.experiments = await fetchJson('data/research/seo-experiments.json');
  } catch (error) {
    state.experiments = null;
    console.warn('SEO experiment register unavailable:', error);
  }
}

export async function loadAll() {
  const [evidenceDoc, registerDoc, ...chainDocs] = await Promise.all([
    fetchJson('data/evidence.json'),
    fetchJson('data/research/research-register.json'),
    ...CHAIN_FILES.map(([, path]) => fetchJson(path))
  ]);

  CHAIN_FILES.forEach(([id], index) => {
    state.chains[id] = indexChain(chainDocs[index]);
  });

  state.evidence = new Map();
  state.evidenceOrder = [];
  (evidenceDoc.records || []).forEach((record) => {
    state.evidence.set(record.id, record);
    state.evidenceOrder.push(record.id);
  });

  state.register = Array.isArray(registerDoc.records) ? registerDoc.records : [];
  state.registerUpdated = registerDoc.updated || null;

  // The optimisation-module registry (M8) is a committed data file the owner writes. It is optional:
  // without it every other view still renders, and the modules view says the registry is missing
  // rather than inventing a module.
  try {
    state.modules = await fetchJson('data/optimisation-modules.json');
  } catch (error) {
    state.modules = null;
    console.warn('Optimisation module registry unavailable:', error);
  }

  // The website registry and the connector contracts (M9) are committed data files that the owner
  // writes. The committed registry holds synthetic records only; the owner's own websites live in
  // localStorage smc.websites.v1 (assets/js/website-store.js). Both loads are optional: without them
  // the websites view says the registry is missing rather than inventing a site or a connector.
  try {
    state.websites = await fetchJson('data/website-registry.json');
  } catch (error) {
    state.websites = null;
    console.warn('Website registry unavailable:', error);
  }
  try {
    state.connectors = await fetchJson('data/website-connectors.json');
  } catch (error) {
    state.connectors = null;
    console.warn('Website connector contracts unavailable:', error);
  }
  // The execution adapter registry (M11) is committed data: which adapter may change a website and
  // what it cannot do. The change workflow reads it on the server; the dashboard reads it to say
  // which adapter a proposal would run through and what is missing. Optional.
  try {
    state.adapters = await fetchJson('data/execution-adapters.json');
  } catch (error) {
    state.adapters = null;
    console.warn('Execution adapter registry unavailable:', error);
  }

  // The synthetic demonstration audit (M10) is the one committed audit record: the output of the
  // real engine run against the bundled fixture site. The owner's own audits never come from a
  // file: they live in the private local store and reach this page only through the loopback
  // bridge (assets/js/website-audits.js). The load is optional — without it the view says so.
  try {
    state.auditDemo = await fetchJson('data/website-audit-demo.json');
  } catch (error) {
    state.auditDemo = null;
    console.warn('Website audit demonstration record unavailable:', error);
  }

  await loadRepositories();
  return state;
}

export function getChain(chainId) {
  return state.chains[chainId] || null;
}

export function getNode(chainId, nodeId) {
  const chain = state.chains[chainId];
  if (!chain) return null;
  return chain.nodesById.get(nodeId) || null;
}

export function chainLabel(chainId) {
  const chain = state.chains[chainId];
  return chain ? chain.name : chainId;
}

// Finds a node in any chain. Used for cross-chain related references and links.
export function locateNode(nodeId) {
  for (const chainId of state.order) {
    const chain = state.chains[chainId];
    if (!chain) continue;
    const entry = chain.nodesById.get(nodeId);
    if (entry) return { ...entry, chain };
  }
  return null;
}

export function totals() {
  return state.order.reduce((acc, id) => {
    const stats = state.chains[id].stats;
    acc.total += stats.total;
    acc.confirmed += stats.confirmed;
    acc.suspected += stats.suspected;
    return acc;
  }, { total: 0, confirmed: 0, suspected: 0 });
}
