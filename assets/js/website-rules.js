// website-rules.js — M9: the website registry rules, the connector contract rules and the bridge
// between a registered website and the optimisation modules.
//
// data/website-registry.json declares the portfolios and the registered websites;
// data/website-connectors.json declares every connector a website can use (auth, permissions,
// available data, validation and error handling). This file holds the rules for both so the
// validator (scripts/validate-data.mjs), the unit checks (scripts/test-website-rules.mjs), the
// browser store (assets/js/website-store.js) and the dashboard (assets/js/websites.js) cannot
// disagree about what a website is, what a connector needs or what stands between a website and a
// future audit.
//
// Nothing here connects to a website, calls an API, stores a credential, runs an audit or writes
// data. The private-inventory rules are structural: a committed record must use a reserved domain,
// a credential value is refused anywhere, and only a recorded read test — never the dashboard —
// can mark a connector connected. No module becomes executable because a website was registered:
// eligibility here means "its data is in place for this site", never "it runs".

import { planModules, integrationIndex } from './module-rules.js';

export const WEBSITE_SCHEMA = 'smc.website-registry.v1';
export const CONNECTOR_SCHEMA = 'smc.website-connectors.v1';

export const WEBSITE_ID = /^web-[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const PORTFOLIO_ID = /^pf-[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const CONNECTOR_ID = /^conn-[a-z0-9]+(?:-[a-z0-9]+)*$/;

// A host name only: at least one dot, no scheme, no path, lower case.
export const DOMAIN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;

// RFC 2606 reserves these names for documentation and testing. A committed website record must
// use one, so the public registry can never publish a real website inventory by accident.
const RESERVED_SUFFIXES = ['.example', '.test', '.invalid', '.localhost'];
const RESERVED_EXACT = ['example.com', 'example.net', 'example.org'];

// A key that looks like a credential value is refused anywhere in the registry or the connector
// contract. The owner's credentials live in the owner's own store and are never sent here.
export const CREDENTIAL_KEY = /(pass(word|phrase)?|secret|token|api[-_]?key|private[-_]?key|credential[-_]?value|access[-_]?key|bearer|session[-_]?id)/i;

// ---- vocabularies ------------------------------------------------------------------------------

export const CMS_PLATFORMS = ['wordpress', 'shopify', 'magento', 'woocommerce', 'custom', 'unknown'];
export const COMMERCE_PLATFORMS = ['woocommerce', 'shopify', 'magento', 'none', 'unknown'];

export const PLATFORM_LABELS = {
  wordpress: 'WordPress',
  woocommerce: 'WooCommerce',
  shopify: 'Shopify',
  magento: 'Magento',
  custom: 'Custom build',
  none: 'None',
  unknown: 'Unknown'
};

export const WEBSITE_TYPES = ['ecommerce-store', 'content-site', 'lead-generation', 'affiliate-site', 'local-business', 'other'];
export const WEBSITE_TYPE_LABELS = {
  'ecommerce-store': 'E-commerce store',
  'content-site': 'Content site',
  'lead-generation': 'Lead generation site',
  'affiliate-site': 'Affiliate site',
  'local-business': 'Local business site',
  other: 'Other'
};

export const OBJECTIVES = ['organic-revenue', 'qualified-leads', 'ai-citations', 'brand-authority', 'content-reach'];
export const OBJECTIVE_LABELS = {
  'organic-revenue': 'Organic revenue',
  'qualified-leads': 'Qualified leads',
  'ai-citations': 'AI answer citations',
  'brand-authority': 'Brand authority',
  'content-reach': 'Content reach'
};

// The five independent engine chains a website can be in scope for (the master-optimisation chain
// is the action list, not an engine).
export const ENGINES = ['google-seo', 'bing-seo', 'google-aeo', 'chatgpt-aeo', 'claude-aeo'];

// A module's research nodes carry the chain prefix in their id, so the engines a module rests on
// are derived from the ids it names — never typed on the module.
const NODE_ENGINE = { gseo: 'google-seo', bseo: 'bing-seo', gaeo: 'google-aeo', caeo: 'chatgpt-aeo', claeo: 'claude-aeo' };

export const PORTFOLIO_KINDS = ['ecommerce', 'content', 'mixed'];
export const PORTFOLIO_KIND_LABELS = { ecommerce: 'E-commerce', content: 'Backlink and content', mixed: 'Mixed' };

export const RECORD_STATES = ['synthetic', 'browser-local'];
export const RECORD_LABELS = { synthetic: 'Synthetic record', 'browser-local': 'This browser only' };
export const RECORD_BADGES = { synthetic: 'badge-evidence', 'browser-local': 'badge-evidence' };

// The fields every website record carries. A record may carry no key the registry's declared
// interface omits, and the interface must declare each of these.
export const WEBSITE_IDENTITY_FIELDS = [
  'id',
  'name',
  'domain',
  'record',
  'portfolioId',
  'stack',
  'type',
  'objectives',
  'markets',
  'languages',
  'engines',
  'connections',
  'history',
  'addedAt',
  'lastReviewed'
];

// The platforms a connector can be scoped to. A connector with an empty list applies to every
// website; a platform connector names the CMS or commerce platform it serves.
export const CONNECTOR_PLATFORMS = ['wordpress', 'woocommerce', 'shopify', 'magento', 'custom'];

// Keys a connection entry may carry. A credential value is never one of them: `credentialState`
// records whether the owner holds one, never what it is.
export const CONNECTION_KEYS = [
  'connector',
  'status',
  'credentialState',
  'requirement',
  'error',
  'lastAttemptedAt',
  'lastSuccessAt',
  'validatedAt',
  'testRef',
  'failures',
  'note'
];

export const HISTORY_KEYS = ['at', 'kind', 'ref', 'note'];


// The measured vocabulary of a website connection. Only `connected` is operational and it needs a
// recorded read test (`validatedAt` and `testRef`); the dashboard can never set it.
export const CONNECTION_STATES = ['connected', 'blocked', 'missing-credentials', 'not-configured', 'error', 'disconnected', 'manual'];
export const CONNECTION_STATE_LABELS = {
  connected: 'Connected',
  blocked: 'Blocked',
  'missing-credentials': 'Missing credentials',
  'not-configured': 'Not configured',
  error: 'Error',
  disconnected: 'Disconnected',
  manual: 'Manual entry'
};
export const CONNECTION_STATE_BADGES = {
  connected: 'badge-confirmed',
  blocked: 'badge-suspected',
  'missing-credentials': 'badge-suspected',
  'not-configured': 'badge-evidence',
  error: 'badge-suspected',
  disconnected: 'badge-suspected',
  manual: 'badge-evidence'
};
// A failed state needs the message that explains it.
export const FAILED_CONNECTION_STATES = ['blocked', 'error', 'disconnected'];
// The states the owner may set in this browser. `connected` is not among them: only a recorded
// read test can mark a connector connected.
export const SETTABLE_CONNECTION_STATES = ['not-configured', 'missing-credentials', 'blocked', 'error', 'disconnected'];

export const CREDENTIAL_STATES = ['none', 'owner-held'];
export const CREDENTIAL_STATE_LABELS = { none: 'No credential held', 'owner-held': 'Credential held by the owner' };

export const CONNECTOR_KINDS = ['cms', 'commerce', 'crawl', 'search-console', 'analytics', 'ads', 'platform'];
export const CONNECTOR_KIND_LABELS = {
  cms: 'CMS',
  commerce: 'E-commerce',
  crawl: 'Site crawl',
  'search-console': 'Search Console',
  analytics: 'Analytics',
  ads: 'Ads',
  platform: 'Platform'
};

// How far a connector has actually been tested. `read-verified` needs `testedAt` and a `testRef`
// that says what was read; nothing in this repository is read-verified today.
export const CONNECTOR_TEST_STATUS = ['untested', 'fixture-tested', 'read-verified', 'failed'];
export const CONNECTOR_TEST_LABELS = {
  untested: 'Untested',
  'fixture-tested': 'Fixture tested',
  'read-verified': 'Read verified',
  failed: 'Failed'
};
export const CONNECTOR_TEST_BADGES = {
  untested: 'badge-evidence',
  'fixture-tested': 'badge-evidence',
  'read-verified': 'badge-confirmed',
  failed: 'badge-suspected'
};

export const ACCESS_MODES = ['read-only'];


// ---- domains, ids and duplicates ---------------------------------------------------------------

// A domain is stored as the bare host: lower case, no scheme, no www, no port, no path. Two
// spellings of the same host are the same website, so `https://www.Shop.Example/x` and
// `shop.example` cannot both be registered.
export function normaliseDomain(value) {
  let raw = String(value || '').trim().toLowerCase();
  if (!raw) return '';
  raw = raw.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  raw = raw.replace(/^\/\//, '');
  raw = raw.replace(/^[^@/]*@/, '');
  raw = raw.replace(/[/?#].*$/, '');
  raw = raw.replace(/:\d+$/, '');
  raw = raw.replace(/^www\./, '');
  raw = raw.replace(/\.+$/, '');
  return raw;
}

export function isSyntheticDomain(domain) {
  const key = normaliseDomain(domain);
  if (!key) return false;
  if (RESERVED_SUFFIXES.some((suffix) => key.endsWith(suffix))) return true;
  return RESERVED_EXACT.some((exact) => key === exact || key.endsWith('.' + exact));
}

export function websiteSlug(domain) {
  const key = normaliseDomain(domain);
  const label = key.split('.')[0] || 'site';
  const slug = label.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug || 'site';
}

// A permanent id: web-<slug>, then -2, -3 … if that slug is already taken. An id is never re-used.
export function nextWebsiteId(websites, domain) {
  const base = 'web-' + websiteSlug(domain);
  const taken = new Set((websites || []).map((site) => site && site.id));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(base + '-' + n)) n += 1;
  return base + '-' + n;
}

// Duplicate prevention is by normalised domain: the same site cannot be registered twice.
export function findDuplicateWebsite(websites, domain, ignoreId) {
  const key = normaliseDomain(domain);
  if (!key) return null;
  return (websites || []).find((site) => site && site.id !== ignoreId && normaliseDomain(site.domain) === key) || null;
}

export function portfolioIndex(doc) {
  const list = doc && Array.isArray(doc.portfolios) ? doc.portfolios : Array.isArray(doc) ? doc : [];
  return new Map(list.map((portfolio) => [portfolio.id, portfolio]));
}

export function connectorIndex(doc) {
  const list = doc && Array.isArray(doc.connectors) ? doc.connectors : Array.isArray(doc) ? doc : [];
  return new Map(list.map((connector) => [connector.id, connector]));
}

// ---- connections -------------------------------------------------------------------------------

export function connectionOf(website, connectorId) {
  return (website && Array.isArray(website.connections) ? website.connections : [])
    .find((connection) => connection && connection.connector === connectorId) || null;
}

// No entry for a connector reads as not-configured: a website that never mentioned a source has
// not set it up, whatever the connector could do.
export function connectionStatusOf(website, connectorId) {
  const found = connectionOf(website, connectorId);
  return found ? found.status : 'not-configured';
}

// A connector with no `platforms` list applies to every website (crawl, Search Console, GA4, Ads,
// Supabase, n8n). A platform connector (WordPress, WooCommerce, Shopify, Magento) applies only to
// a website whose CMS or commerce platform it is.
export function connectorsForWebsite(connectorsDoc, website) {
  const list = connectorsDoc && Array.isArray(connectorsDoc.connectors) ? connectorsDoc.connectors : [];
  const stack = (website && website.stack) || {};
  const own = [stack.cms, stack.commerce].filter((platform) => platform && platform !== 'none' && platform !== 'unknown');
  return list.filter((connector) => {
    const platforms = Array.isArray(connector.platforms) ? connector.platforms : [];
    if (!platforms.length) return true;
    return platforms.some((platform) => own.includes(platform));
  });
}

export function applicableConnectorIds(connectorsDoc, website) {
  return connectorsForWebsite(connectorsDoc, website).map((connector) => connector.id);
}

// ---- registering a website ---------------------------------------------------------------------
//
// One rule set for the Add Website form (assets/js/website-store.js) and the validator
// (scripts/validate-data.mjs): a name, a domain, a portfolio, a supported platform, a type, at
// least one objective, market, language and engine. A duplicate domain is refused; a committed
// record must be synthetic; a credential is never an input.

function listOf(value) {
  if (Array.isArray(value)) return value.map((entry) => String(entry == null ? '' : entry).trim()).filter(Boolean);
  return String(value == null ? '' : value).split(/[,\n]/).map((entry) => entry.trim()).filter(Boolean);
}

export function validateWebsiteInput(input, context) {
  const ctx = context || {};
  const websites = Array.isArray(ctx.websites) ? ctx.websites : [];
  const portfolios = ctx.portfolios || [];
  const record = ctx.record === 'synthetic' ? 'synthetic' : 'browser-local';
  const today = ctx.today || new Date().toISOString().slice(0, 10);
  const source = input || {};
  const errors = [];

  const name = String(source.name || '').trim();
  if (!name) errors.push('A website needs a name.');
  else if (name.length > 120) errors.push('The name is longer than 120 characters.');

  const domain = normaliseDomain(source.domain || '');
  if (!domain) errors.push('A website needs a domain, for example shop.example.');
  else if (!DOMAIN.test(domain)) errors.push('"' + String(source.domain || '').trim() + '" is not a domain. Use the host only, for example shop.example.');
  else {
    const duplicate = findDuplicateWebsite(websites, domain);
    if (duplicate) errors.push('This domain is already registered as ' + duplicate.id + '. A website is registered once.');
    if (record === 'synthetic' && !isSyntheticDomain(domain)) {
      errors.push('A committed record must be synthetic: use a reserved domain (.example, .test or .invalid), so no real website is published here.');
    }
  }

  const portfolioId = String(source.portfolioId || '').trim();
  const portfolioList = Array.isArray(portfolios) && portfolios.length && typeof portfolios[0] === 'string'
    ? portfolios
    : (portfolioIndex(portfolios).size ? [...portfolioIndex(portfolios).keys()] : []);
  if (!portfolioId) errors.push('A website belongs to one portfolio.');
  else if (!portfolioList.includes(portfolioId)) errors.push('"' + portfolioId + '" is not a registered portfolio' + (portfolioList.length ? ' (' + portfolioList.join(', ') + ')' : '') + '.');

  const stack = source.stack || { cms: source.cms, commerce: source.commerce };
  const cms = String((stack && stack.cms) || '').trim();
  const commerce = String((stack && stack.commerce) || '').trim();
  if (!CMS_PLATFORMS.includes(cms)) {
    errors.push('Unsupported CMS platform "' + cms + '". Supported: ' + CMS_PLATFORMS.join(', ') + '.');
  }
  if (!COMMERCE_PLATFORMS.includes(commerce)) {
    errors.push('Unsupported e-commerce platform "' + commerce + '". Supported: ' + COMMERCE_PLATFORMS.join(', ') + '.');
  }

  const type = String(source.type || '').trim();
  if (!WEBSITE_TYPES.includes(type)) errors.push('Website type must be one of ' + WEBSITE_TYPES.join(', ') + '.');

  const objectives = listOf(source.objectives);
  if (!objectives.length) errors.push('Choose at least one business objective.');
  objectives.forEach((objective) => {
    if (!OBJECTIVES.includes(objective)) errors.push('"' + objective + '" is not a business objective (' + OBJECTIVES.join(', ') + ').');
  });

  const markets = listOf(source.markets);
  if (!markets.length) errors.push('Name at least one target market.');
  const languages = listOf(source.languages);
  if (!languages.length) errors.push('Name at least one language.');

  const engines = listOf(source.engines);
  if (!engines.length) errors.push('Choose at least one engine the website is in scope for.');
  engines.forEach((engine) => {
    if (!ENGINES.includes(engine)) errors.push('"' + engine + '" is not one of the engine chains (' + ENGINES.join(', ') + ').');
  });

  const notes = String(source.notes || '').trim();
  if (notes.length > 600) errors.push('The notes are longer than 600 characters.');
  if (Object.keys(source).some((key) => CREDENTIAL_KEY.test(key))) {
    errors.push('A credential is never entered here: the registry records a credential state, not a value.');
  }
  if (Array.isArray(source.connections) && source.connections.length) {
    errors.push('Connections are managed on the website after it is registered.');
  }

  if (errors.length) return { ok: false, errors, website: null };

  const existing = Array.isArray(ctx.existing) ? ctx.existing : websites;
  return {
    ok: true,
    errors: [],
    website: {
      id: String(source.id || '').trim() || nextWebsiteId(existing, domain),
      name,
      domain,
      record,
      portfolioId,
      stack: { cms, commerce },
      type,
      objectives: [...new Set(objectives)],
      markets,
      languages,
      engines: [...new Set(engines)],
      connections: [],
      history: [],
      notes,
      addedAt: today,
      lastReviewed: today
    }
  };
}


// ---- connection management ---------------------------------------------------------------------
//
// A connection is the owner's record of a source for one website. The state the owner may set is
// limited to the non-operational ones: `connected` needs a recorded read test (`validatedAt` and
// `testRef`), so the dashboard can never claim a connection works. A failed state needs the message
// that explains it — nothing is inferred and nothing is retried.

export function applyConnectionChange(website, connectorId, patch, context) {
  const ctx = context || {};
  const today = ctx.today || new Date().toISOString().slice(0, 10);
  const source = patch || {};
  const errors = [];
  if (!website) return { ok: false, errors: ['The website could not be found.'], website: null };
  if (!connectorId) errors.push('Which connector is being changed?');
  const status = String(source.status || '').trim();
  if (!CONNECTION_STATES.includes(status)) {
    errors.push('Unknown connection state "' + status + '".');
  } else if (status === 'connected') {
    errors.push('A connection is marked connected only by a recorded read test; the dashboard cannot set it.');
  } else if (!SETTABLE_CONNECTION_STATES.includes(status)) {
    errors.push('"' + status + '" is not a state the owner sets here.');
  }
  const note = String(source.note || '').trim();
  const failure = String(source.error || '').trim();
  if (status === 'error' || status === 'disconnected' || status === 'blocked') {
    if (!failure && !note) errors.push('A failed connection needs the message that explains it.');
  }
  if (note.length > 400) errors.push('The note is longer than 400 characters.');
  if (Object.keys(source).some((key) => CREDENTIAL_KEY.test(key))) {
    errors.push('A credential is never recorded here: record a credential state, not a value.');
  }
  if (errors.length) return { ok: false, errors, website: null };

  const existing = connectionOf(website, connectorId) || {};
  const failureMessage = failure || (FAILED_CONNECTION_STATES.includes(status) ? note : '');
  const next = {
    connector: connectorId,
    status,
    credentialState: CREDENTIAL_STATES.includes(source.credentialState)
      ? source.credentialState
      : (existing.credentialState || 'none'),
    requirement: String(source.requirement == null ? (existing.requirement || '') : source.requirement).trim(),
    error: FAILED_CONNECTION_STATES.includes(status) ? failureMessage : '',
    lastAttemptedAt: source.lastAttemptedAt === undefined ? (existing.lastAttemptedAt || null) : (source.lastAttemptedAt || null),
    lastSuccessAt: status === 'connected' ? (existing.lastSuccessAt || null) : null,
    validatedAt: status === 'connected' ? (existing.validatedAt || null) : null,
    testRef: status === 'connected' ? (existing.testRef || '') : '',
    note
  };
  const others = (website.connections || []).filter((connection) => connection.connector !== connectorId);
  return {
    ok: true,
    errors: [],
    website: { ...website, connections: [...others, next], lastReviewed: today }
  };
}

// ---- data availability -------------------------------------------------------------------------

// One row per connector that applies to this website, with the state of its connection. A source
// the website never mentioned reads not-configured; the matrix is derived, never stored.
export function dataAvailability(connectorsDoc, website) {
  return connectorsForWebsite(connectorsDoc, website).map((connector) => {
    const connection = connectionOf(website, connector.id);
    const status = connection ? connection.status : 'not-configured';
    return {
      connectorId: connector.id,
      name: connector.name || connector.id,
      kind: connector.kind || '',
      kindLabel: CONNECTOR_KIND_LABELS[connector.kind] || connector.kind || '',
      interfaceId: connector.interface || '',
      testStatus: connector.testStatus || 'untested',
      status,
      label: CONNECTION_STATE_LABELS[status] || status,
      badge: CONNECTION_STATE_BADGES[status] || 'badge-evidence',
      connected: status === 'connected',
      error: connection && connection.error ? connection.error : '',
      requirement: connection && connection.requirement ? connection.requirement : ''
    };
  });
}

export function connectionCounts(connectorsDoc, website) {
  const rows = dataAvailability(connectorsDoc, website);
  const counts = { total: rows.length, connected: 0, failed: 0, missingCredentials: 0, notConfigured: 0 };
  rows.forEach((row) => {
    if (row.connected) counts.connected += 1;
    if (FAILED_CONNECTION_STATES.includes(row.status)) counts.failed += 1;
    if (row.status === 'missing-credentials') counts.missingCredentials += 1;
    if (row.status === 'not-configured') counts.notConfigured += 1;
  });
  return counts;
}

export const AUDIT_STATES = ['not-ready', 'ready-for-first-audit', 'audited'];
export const AUDIT_STATE_LABELS = {
  'not-ready': 'Not ready to audit',
  'ready-for-first-audit': 'Ready for a first audit',
  audited: 'Audited'
};
export const AUDIT_STATE_BADGES = {
  'not-ready': 'badge-suspected',
  'ready-for-first-audit': 'badge-evidence',
  audited: 'badge-confirmed'
};

export const PERSISTENCE_TIERS = ['synthetic-committed', 'browser-local', 'private-backend'];
export const PERSISTENCE_TIER_LABELS = {
  'synthetic-committed': 'Synthetic committed registry',
  'browser-local': 'Browser-local registry',
  'private-backend': 'Private backend'
};

export const HISTORY_KINDS = ['audit', 'change'];


// ---- the bridge: a registered website and the optimisation modules -----------------------------
//
// This is the operational bridge M9 was asked for. For one website it answers, module by module:
// is the module relevant to this site, which of the interfaces it needs are covered, which are
// missing (and which connector on this site would cover each one), and which dependency prevents
// it. A module is eligible when every interface it needs is covered for this site and every
// dependency is eligible too — that is "its data is in place for a future audit", never "it runs":
// the module's own maturity and the M8 plan decide whether anything is executable, and nothing
// here sets that.

// The engines a module rests on, read from the chain prefix of the research nodes it names.
export function moduleEngines(module) {
  const ids = module && Array.isArray(module.nodeIds) ? module.nodeIds : [];
  const engines = new Set();
  ids.forEach((id) => {
    const prefix = String(id).split('-')[0];
    if (NODE_ENGINE[prefix]) engines.add(NODE_ENGINE[prefix]);
  });
  // A master-optimisation node is a cross-engine action, so it puts the module in scope for every
  // engine a website is registered for.
  if (ids.some((id) => String(id).startsWith('moc-'))) ENGINES.forEach((engine) => engines.add(engine));
  return [...engines];
}

export function moduleEligibility(modulesDoc, connectorsDoc, website) {
  const doc = modulesDoc && Array.isArray(modulesDoc.modules) ? modulesDoc : { integrations: [], modules: [] };
  const modules = doc.modules;
  const plan = planModules(doc);
  const integrations = integrationIndex(doc);
  const connectors = connectorsForWebsite(connectorsDoc, website);

  // What this website covers today: an interface the M8 registry marks implemented (the website
  // registry itself is the portfolio interface) or one a connected connector on this site serves.
  const covered = new Map();
  integrations.forEach((integration, id) => {
    if (integration.state === 'implemented') covered.set(id, { via: 'registry' });
  });
  connectors.forEach((connector) => {
    if (connector.interface && connectionStatusOf(website, connector.id) === 'connected' && !covered.has(connector.interface)) {
      covered.set(connector.interface, { via: connector.id });
    }
  });

  const siteEngines = new Set(Array.isArray(website && website.engines) ? website.engines : []);
  const byId = new Map(modules.map((module) => [module.id, module]));
  const results = new Map();

  plan.entries.forEach((entry, position) => {
    const id = plan.order[position];
    const module = byId.get(id) || { id, name: entry.name, dataRequirements: [], dependsOn: [], nodeIds: [] };
    const engines = moduleEngines(module);
    const relevant = engines.length === 0 ? true : engines.some((engine) => siteEngines.has(engine));

    const available = [];
    const missing = [];
    (module.dataRequirements || []).forEach((requirement) => {
      const integration = integrations.get(requirement);
      const name = integration ? integration.name : requirement;
      if (covered.has(requirement)) {
        available.push({ id: requirement, name, via: covered.get(requirement).via });
        return;
      }
      missing.push({
        id: requirement,
        name,
        state: integration ? integration.state : 'missing',
        connectors: connectors
          .filter((connector) => connector.interface === requirement)
          .map((connector) => {
            const state = connectionStatusOf(website, connector.id);
            return {
              id: connector.id,
              name: connector.name || connector.id,
              state,
              label: CONNECTION_STATE_LABELS[state] || state
            };
          })
      });
    });

    const blockedBy = (module.dependsOn || [])
      .filter((dependency) => {
        const result = results.get(dependency);
        return !result || !result.eligible;
      })
      .map((dependency) => ({ id: dependency, name: (byId.get(dependency) || {}).name || dependency }));

    const broken = entry.state === 'broken';
    results.set(id, {
      moduleId: id,
      name: module.name || entry.name || id,
      priority: entry.priority,
      maturity: entry.maturity,
      planState: entry.state,
      engines,
      relevant,
      eligible: relevant && !broken && missing.length === 0 && blockedBy.length === 0,
      broken,
      available,
      missing,
      blockedBy
    });
  });

  const entries = [...results.values()];
  const counts = { total: entries.length, relevant: 0, eligible: 0, missingData: 0, blockedByDependency: 0, broken: 0 };
  entries.forEach((entry) => {
    if (entry.relevant) counts.relevant += 1;
    if (entry.eligible) counts.eligible += 1;
    else if (entry.broken) counts.broken += 1;
    else if (entry.missing.length) counts.missingData += 1;
    else if (entry.blockedBy.length) counts.blockedByDependency += 1;
  });

  return { entries, counts };
}

// The data a website still owes the modules: one row per interface that is missing here, with the
// connectors on this site that would serve it and the modules that are waiting for it.
export function outstandingRequirements(modulesDoc, connectorsDoc, website) {
  const { entries } = moduleEligibility(modulesDoc, connectorsDoc, website);
  const rows = new Map();
  entries.forEach((entry) => {
    if (!entry.relevant) return;
    entry.missing.forEach((missing) => {
      const row = rows.get(missing.id) || {
        interfaceId: missing.id,
        interfaceName: missing.name,
        connectors: missing.connectors,
        neededBy: []
      };
      row.neededBy.push({ id: entry.moduleId, name: entry.name });
      rows.set(missing.id, row);
    });
  });
  return [...rows.values()];
}

// Audit readiness is derived: audited only when the record carries an audit entry, ready for a
// first audit only when at least one relevant module has every interface it needs covered for
// this site, and not-ready otherwise. Nothing here runs an audit or records a result.
export function auditReadiness(modulesDoc, connectorsDoc, website) {
  const eligibility = moduleEligibility(modulesDoc, connectorsDoc, website);
  const connections = connectionCounts(connectorsDoc, website);
  const history = Array.isArray(website && website.history) ? website.history : [];
  const audited = history.some((entry) => entry && entry.kind === 'audit');
  const state = audited ? 'audited' : eligibility.counts.eligible > 0 ? 'ready-for-first-audit' : 'not-ready';
  const reasons = [];
  if (!audited) reasons.push('No audit has been recorded for this website.');
  if (!connections.connected) {
    reasons.push('No data source is connected: ' + connections.total + ' ' +
      (connections.total === 1 ? 'connector applies' : 'connectors apply') + ', ' + connections.notConfigured + ' not configured' +
      (connections.missingCredentials ? ', ' + connections.missingCredentials + ' missing credentials' : '') + '.');
  }
  eligibility.entries
    .filter((entry) => entry.relevant && !entry.eligible)
    .slice(0, 3)
    .forEach((entry) => {
      const missing = entry.missing.map((item) => item.name).join(', ');
      const blocked = entry.blockedBy.map((item) => item.name).join(', ');
      reasons.push(entry.name + ' is not eligible yet' + (missing
        ? ' — missing ' + missing
        : blocked ? ' — waiting on ' + blocked : '') + '.');
    });
  return {
    state,
    label: AUDIT_STATE_LABELS[state],
    badge: AUDIT_STATE_BADGES[state],
    eligible: eligibility.counts.eligible,
    relevant: eligibility.counts.relevant,
    connections,
    reasons
  };
}

// The counts the digest, the sidebar and the architecture map share. Everything is derived from
// the loaded registry, connector contract and module registry at render time.
export function registrySummary(websites, connectorsDoc, modulesDoc) {
  const list = Array.isArray(websites) ? websites : [];
  const connectorList = connectorsDoc && Array.isArray(connectorsDoc.connectors) ? connectorsDoc.connectors : [];
  let connected = 0;
  let eligiblePairs = 0;
  let relevantPairs = 0;
  list.forEach((website) => {
    connected += connectionCounts(connectorsDoc, website).connected;
    const eligibility = moduleEligibility(modulesDoc, connectorsDoc, website);
    eligiblePairs += eligibility.counts.eligible;
    relevantPairs += eligibility.counts.relevant;
  });
  return {
    websites: list.length,
    synthetic: list.filter((site) => site.record === 'synthetic').length,
    local: list.filter((site) => site.record !== 'synthetic').length,
    connectors: connectorList.length,
    tested: connectorList.filter((connector) => connector.testStatus && connector.testStatus !== 'untested').length,
    readVerified: connectorList.filter((connector) => connector.testStatus === 'read-verified').length,
    connected,
    eligiblePairs,
    relevantPairs
  };
}

