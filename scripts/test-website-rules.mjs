// test-website-rules.mjs — unit checks for the M9 website registry rules, the browser store and the
// module eligibility bridge.
// Run with: npm run test:websites
//
// Synthetic fixtures only, plus read-only checks over the committed registry and connector
// contracts: registration, duplicate prevention, portfolio assignment, unsupported platforms,
// missing credentials, connection failures, data availability and module eligibility must be
// provable without a credential, a live website or a private backend.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as rules from '../assets/js/website-rules.js';
import * as store from '../assets/js/website-store.js';

// A tiny localStorage stand-in, so the browser store can be exercised in Node. The store only
// touches window inside its functions, never at import time.
const memory = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => { memory.set(key, String(value)); },
    removeItem: (key) => { memory.delete(key); }
  }
};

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
const connectors = readJson('data/website-connectors.json');
const modules = readJson('data/optimisation-modules.json');
const registry = readJson('data/website-registry.json');

const validInput = (over) => ({
  name: 'Test Store',
  domain: 'test-store.example',
  portfolioId: 'pf-ecommerce',
  stack: { cms: 'wordpress', commerce: 'woocommerce' },
  type: 'ecommerce-store',
  objectives: ['organic-revenue'],
  markets: 'United Kingdom',
  languages: 'en-GB',
  engines: ['google-seo'],
  notes: '',
  ...(over || {})
});

// 1. Domains, ids and duplicates.
ok('a domain is normalised to the bare host',
  rules.normaliseDomain('https://www.Shop.Example:443/a?b=1') === 'shop.example',
  rules.normaliseDomain('https://www.Shop.Example:443/a?b=1'));
ok('an unsupported domain shape is refused', !rules.DOMAIN.test('shop') && !rules.DOMAIN.test('https://shop.example'));
ok('a reserved domain is recognised', rules.isSyntheticDomain('shop.example') && rules.isSyntheticDomain('example.com'));
ok('a real domain is not synthetic', !rules.isSyntheticDomain('shop.co.uk'));
ok('an id is web-<slug>', rules.nextWebsiteId([], 'northwind-gear.example') === 'web-northwind-gear');
ok('a taken slug gets the next number',
  rules.nextWebsiteId([{ id: 'web-shop' }], 'shop.example') === 'web-shop-2');
ok('a duplicate domain is found across spellings',
  !!rules.findDuplicateWebsite([{ id: 'web-shop', domain: 'shop.example' }], 'https://www.SHOP.example/'));

// 2. Registration: the same rules the validator runs.
const registered = rules.validateWebsiteInput(validInput(), { websites: [], portfolios: registry.portfolios, record: 'browser-local' });
ok('a valid website registers', registered.ok && registered.website.id === 'web-test-store', JSON.stringify(registered.errors));
ok('a new website starts with no connections and no history',
  registered.ok && registered.website.connections.length === 0 && registered.website.history.length === 0);
ok('a new website carries the record type it was registered as', registered.ok && registered.website.record === 'browser-local');
const duplicate = rules.validateWebsiteInput(validInput({ domain: 'shop.example' }), {
  websites: [{ id: 'web-shop', domain: 'shop.example' }], portfolios: registry.portfolios
});
ok('a duplicate domain is refused', !duplicate.ok && /already registered/.test(duplicate.errors.join(' ')), duplicate.errors.join(' '));
const badPortfolio = rules.validateWebsiteInput(validInput({ portfolioId: 'pf-nowhere' }), { websites: [], portfolios: registry.portfolios });
ok('an unknown portfolio is refused', !badPortfolio.ok && /not a registered portfolio/.test(badPortfolio.errors.join(' ')));
const badPlatform = rules.validateWebsiteInput(validInput({ stack: { cms: 'joomla', commerce: 'woocommerce' } }), { websites: [], portfolios: registry.portfolios });
ok('an unsupported platform is refused',
  !badPlatform.ok && /Unsupported CMS platform/.test(badPlatform.errors.join(' ')), badPlatform.errors.join(' '));
const badObjective = rules.validateWebsiteInput(validInput({ objectives: ['world-domination'] }), { websites: [], portfolios: registry.portfolios });
ok('an unknown objective is refused', !badObjective.ok && /not a business objective/.test(badObjective.errors.join(' ')));
const noEngines = rules.validateWebsiteInput(validInput({ engines: [] }), { websites: [], portfolios: registry.portfolios });
ok('a website with no engine in scope is refused', !noEngines.ok && /at least one engine/.test(noEngines.errors.join(' ')));
const credential = rules.validateWebsiteInput({ ...validInput(), apiKey: 'not-a-real-key' }, { websites: [], portfolios: registry.portfolios });
ok('a credential is never an input', !credential.ok && /credential/i.test(credential.errors.join(' ')), credential.errors.join(' '));
const syntheticReal = rules.validateWebsiteInput(validInput({ domain: 'a-real-shop.com' }), {
  websites: [], portfolios: registry.portfolios, record: 'synthetic'
});
ok('a committed record on a real domain is refused',
  !syntheticReal.ok && /reserved domain/.test(syntheticReal.errors.join(' ')), syntheticReal.errors.join(' '));
const withConnections = rules.validateWebsiteInput({ ...validInput(), connections: [{ connector: 'conn-gsc' }] }, {
  websites: [], portfolios: registry.portfolios
});
ok('connections are managed after registration', !withConnections.ok && /Connections are managed/.test(withConnections.errors.join(' ')));


// 3. The browser store: persistence, duplicate prevention, removal and the connection rule.
const added = store.addWebsite(validInput({ name: 'Local Store', domain: 'local-store.example' }), { committedDoc: registry });
ok('the browser store adds a website', added.ok && added.website.id === 'web-local-store', JSON.stringify(added.errors));
ok('the website is persisted in localStorage', memory.has(store.STORE_KEY) && store.loadLocalWebsites().length === 1);
const again = store.addWebsite(validInput({ name: 'Local Store again', domain: 'https://www.local-store.example/' }), { committedDoc: registry });
ok('the browser store refuses a duplicate domain', !again.ok && /already registered/.test(again.errors.join(' ')));
const committedClash = store.addWebsite(validInput({ name: 'Northwind copy', domain: 'northwind-gear.example' }), { committedDoc: registry });
ok('the browser store refuses a domain already in the committed registry', !committedClash.ok);
ok('the dashboard list is the committed registry plus this browser',
  store.allWebsites(registry).length === registry.websites.length + 1);
const connected = store.updateConnection('web-local-store', 'conn-gsc', { status: 'connected' }, { committedDoc: registry });
ok('the dashboard cannot mark a connector connected', !connected.ok && /read test/.test(connected.errors.join(' ')));
const failedNoMessage = store.updateConnection('web-local-store', 'conn-gsc', { status: 'blocked' }, { committedDoc: registry });
ok('a failed connection needs its message', !failedNoMessage.ok && /message/.test(failedNoMessage.errors.join(' ')));
const blocked = store.updateConnection('web-local-store', 'conn-gsc', { status: 'blocked', note: 'Fixture: property access was not granted.' }, { committedDoc: registry });
ok('a failure is recorded with its message', blocked.ok && rules.connectionStatusOf(blocked.website, 'conn-gsc') === 'blocked');
const syntheticEdit = store.updateConnection('web-northwind-gear', 'conn-gsc', { status: 'blocked', note: 'x' }, { committedDoc: registry });
ok('a committed synthetic record is edited in the file, not here',
  !syntheticEdit.ok && /committed synthetic record/.test(syntheticEdit.errors.join(' ')));
const missing = store.updateConnection('web-local-store', 'conn-gsc', { status: 'missing-credentials', requirement: 'Read-only property access.' }, { committedDoc: registry });
ok('missing credentials is a state the owner can record',
  missing.ok && rules.connectionStatusOf(missing.website, 'conn-gsc') === 'missing-credentials');
const exported = JSON.parse(store.exportLocal());
ok('the export carries the browser records only',
  exported.websites.length === 1 && exported.websites[0].record === 'browser-local');
const imported = store.importLocal(JSON.stringify({ websites: [validInput({ name: 'Copy', domain: 'copy.example' })] }), { committedDoc: registry });
ok('an import is re-checked and added', imported.ok && imported.added.length === 1);
const removed = store.removeWebsite('web-local-store');
ok('a browser website can be removed', removed.ok && store.loadLocalWebsites().length === 1);

// 4. Connectors and data availability.
const woocommerceSite = registry.websites[0];
const applicable = rules.connectorsForWebsite(connectors, woocommerceSite).map((connector) => connector.id);
ok('the WooCommerce site gets its platform connectors and the shared ones',
  applicable.includes('conn-woocommerce') && applicable.includes('conn-wordpress') && applicable.includes('conn-generic-crawl') &&
  applicable.includes('conn-gsc') && applicable.includes('conn-n8n'), applicable.join(', '));
ok('a Shopify connector does not apply to a WooCommerce site', !applicable.includes('conn-shopify'));
const availability = rules.dataAvailability(connectors, woocommerceSite);
ok('every applicable connector has a derived state',
  availability.length === applicable.length && availability.every((row) => row.status && row.label));
ok('a connector the website never mentioned reads not-configured',
  availability.find((row) => row.connectorId === 'conn-ga4').status === 'not-configured');
ok('a declared state is reported with its words',
  availability.find((row) => row.connectorId === 'conn-gsc').status === 'missing-credentials' &&
  availability.find((row) => row.connectorId === 'conn-gsc').label === 'Missing credentials');
ok('the second synthetic site carries its blocked and failed sources',
  rules.connectionCounts(connectors, registry.websites[1]).failed === 2);


// 5. The bridge: module eligibility against fixtures.
const moduleFixture = {
  integrations: [
    { id: 'int-live', name: 'Live interface', group: 'platform', state: 'implemented' },
    { id: 'int-open', name: 'Open interface', group: 'platform', state: 'placeholder' }
  ],
  modules: [
    { id: 'mod-a', name: 'First', priority: 1, dependsOn: [], dataRequirements: ['int-live'], maturity: 'planned', nodeIds: ['gseo-node'] },
    { id: 'mod-b', name: 'Second', priority: 2, dependsOn: ['mod-a'], dataRequirements: ['int-live', 'int-open'], maturity: 'planned', nodeIds: ['gseo-node'] },
    { id: 'mod-c', name: 'Third', priority: 3, dependsOn: ['mod-b'], dataRequirements: ['int-live'], maturity: 'planned', nodeIds: ['moc-node'] }
  ]
};
const connectorFixture = {
  connectors: [{ id: 'conn-open', name: 'Open connector', kind: 'platform', interface: 'int-open', platforms: [], testStatus: 'untested' }]
};
const googleSite = { id: 'web-fixture', engines: ['google-seo'], stack: { cms: 'unknown', commerce: 'none' }, connections: [], history: [] };
const plain = rules.moduleEligibility(moduleFixture, connectorFixture, googleSite);
const entryA = plain.entries.find((entry) => entry.moduleId === 'mod-a');
const entryB = plain.entries.find((entry) => entry.moduleId === 'mod-b');
const entryC = plain.entries.find((entry) => entry.moduleId === 'mod-c');
ok('a module whose interfaces are all covered is eligible for a future audit', entryA.eligible === true);
ok('an interface left on a placeholder connector keeps a module ineligible',
  entryB.eligible === false && entryB.missing.length === 1 && entryB.missing[0].id === 'int-open');
ok('the missing interface names the connector that would serve it',
  entryB.missing[0].connectors.length === 1 && entryB.missing[0].connectors[0].id === 'conn-open');
ok('a module behind an ineligible dependency says which one', entryC.blockedBy.length === 1 && entryC.blockedBy[0].id === 'mod-b');
ok('eligibility never claims a module is executable', plain.entries.every((entry) => entry.executable === undefined));
const connectedSite = { ...googleSite, connections: [{ connector: 'conn-open', status: 'connected' }] };
const withConnection = rules.moduleEligibility(moduleFixture, connectorFixture, connectedSite);
ok('a connected connector covers its interface for that site only',
  withConnection.entries.find((entry) => entry.moduleId === 'mod-b').eligible === true &&
  plain.entries.find((entry) => entry.moduleId === 'mod-b').eligible === false);
ok('a module out of the site\'s engine scope is not eligible',
  rules.moduleEligibility(moduleFixture, connectorFixture, { ...googleSite, engines: ['bing-seo'] })
    .entries.find((entry) => entry.moduleId === 'mod-a').relevant === false);
ok('the module engines are derived from the node prefixes',
  rules.moduleEngines({ nodeIds: ['gseo-a', 'bseo-b'] }).join(',') === 'google-seo,bing-seo' &&
  rules.moduleEngines({ nodeIds: ['moc-a'] }).length === rules.ENGINES.length);
const outstanding = rules.outstandingRequirements(moduleFixture, connectorFixture, googleSite);
ok('the outstanding requirements name the interface and the waiting modules',
  outstanding.length === 1 && outstanding[0].interfaceId === 'int-open' && outstanding[0].neededBy[0].id === 'mod-b');
const closedFixture = {
  integrations: [{ id: 'int-live', name: 'Live interface', group: 'platform', state: 'placeholder' }],
  modules: [{ id: 'mod-a', name: 'First', priority: 1, dependsOn: [], dataRequirements: ['int-live'], maturity: 'planned', nodeIds: ['gseo-node'] }]
};
ok('audit readiness is not-ready when no module is eligible',
  rules.auditReadiness(closedFixture, connectorFixture, googleSite).state === 'not-ready');
ok('the not-ready reasons say no data source is connected',
  rules.auditReadiness(closedFixture, connectorFixture, googleSite).reasons.some((reason) => /No data source is connected/.test(reason)));
ok('audit readiness reads ready when a module is eligible',
  rules.auditReadiness(moduleFixture, connectorFixture, connectedSite).state === 'ready-for-first-audit');
ok('a recorded audit makes the website audited',
  rules.auditReadiness(moduleFixture, connectorFixture, {
    ...connectedSite, history: [{ at: '2026-12-28', kind: 'audit', ref: 'fixture', note: 'Fixture audit' }]
  }).state === 'audited');


// 6. The committed data stays honest.
function keysLikeCredentials(value, found) {
  if (!value || typeof value !== 'object') return found;
  if (Array.isArray(value)) {
    value.forEach((entry) => keysLikeCredentials(entry, found));
    return found;
  }
  Object.keys(value).forEach((key) => {
    if (rules.CREDENTIAL_KEY.test(key)) found.push(key);
    keysLikeCredentials(value[key], found);
  });
  return found;
}
ok('no committed website uses a real domain',
  registry.websites.every((site) => rules.isSyntheticDomain(site.domain) && site.record === 'synthetic'));
ok('only a connector with a recorded read test is presented as tested',
  connectors.connectors.every((connector) => connector.testStatus === 'untested' ||
    (Boolean(connector.testedAt) && Boolean(connector.testRef))),
  connectors.connectors.map((connector) => connector.testStatus).join(','));
ok('the crawl connector is the one read-verified connector and it names what it read',
  connectors.connectors.filter((connector) => connector.testStatus === 'read-verified')
    .map((connector) => connector.id).join(',') === 'conn-generic-crawl' &&
    /example\.com|127\.0\.0\.1/.test(connectors.connectors.find((connector) => connector.id === 'conn-generic-crawl').testRef) &&
  connectors.connectors.filter((connector) => connector.kind !== 'crawl')
    .every((connector) => connector.testStatus === 'untested'),
  connectors.connectors.filter((connector) => connector.testStatus === 'read-verified').map((connector) => connector.id).join(','));
ok('no committed website claims a connected source',
  registry.websites.every((site) => (site.connections || []).every((connection) => connection.status !== 'connected')));
ok('no credential-looking key exists in the registry or the connectors',
  keysLikeCredentials(registry, []).length === 0 && keysLikeCredentials(connectors, []).length === 0,
  keysLikeCredentials(registry, []).concat(keysLikeCredentials(connectors, [])).join(','));
const summary = rules.registrySummary(registry.websites, connectors, modules);
ok('the committed summary reports nothing connected and nothing eligible',
  summary.connected === 0 && summary.eligiblePairs === 0 && summary.relevantPairs > 0, JSON.stringify(summary));
ok('the committed connectors each serve a registered module interface',
  summary.connectors === 10 && connectors.connectors.every((connector) =>
    modules.integrations.some((integration) => integration.id === connector.interface)));
ok('the browser store key is the one the registry declares', registry.persistence.browserKey === store.STORE_KEY);

console.log('\n' + (failures ? 'FAILURES: ' + failures : 'ALL CHECKS PASSED') + ' (' + checks + ' checks)');
process.exit(failures ? 1 : 0);
