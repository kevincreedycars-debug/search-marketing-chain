// audit.mjs — M10: the website audit and task engine, as one command.
//
//   node scripts/audit.mjs add --id web-shop --name "Shop" --domain shop.co.uk --base https://shop.co.uk/
//   node scripts/audit.mjs run --website web-shop
//   node scripts/audit.mjs audit --website web-shop --crawl <crawl-id>
//   node scripts/audit.mjs import-sf --website web-shop --internal internal-all.csv [--links all-inlinks.csv]
//   node scripts/audit.mjs tasks --website web-shop
//   node scripts/audit.mjs report --website web-shop
//   node scripts/audit.mjs websites
//   node scripts/audit.mjs demo [--write-demo]
//   node scripts/audit.mjs serve [--port 8789]
//
// Everything it writes goes into the gitignored local store (audit/smc-audit.sqlite) — except
// `demo --write-demo`, which regenerates the committed synthetic demonstration record
// (data/website-audit-demo.json) from a real crawl of the bundled fixture site.
//
// It never changes a website, a chain, a node status, an evidence record, research-register.json
// or anything in data/ except that one demonstration file. It never asks for a credential: a crawl
// uses none, and no other connector is implemented.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { crawlSite, CRAWL_VERSION } from './crawl.mjs';
import { observationFromScreamingFrog } from './sf-import.mjs';
import { startFixtureSite } from './fixture-site.mjs';
import {
  openStore,
  snapshotFor,
  auditDoc,
  storeStats,
  DEFAULT_STORE_FILE,
  ROOT
} from './audit-store.mjs';
import {
  AUDIT_DEMO_SCHEMA,
  ENGINE_VERSION,
  CHECKS,
  checkCoverage,
  evaluateChecks,
  findingSummary,
  buildTasks,
  taskSummary,
  orderTasks,
  FINDING_STATUS_LABELS,
  SEVERITY_LABELS,
  TASK_STATUS_LABELS
} from '../assets/js/audit-rules.js';

const DEMO_FILE = path.join(ROOT, 'data', 'website-audit-demo.json');
const MODULES_FILE = path.join(ROOT, 'data', 'optimisation-modules.json');
export const DEMO_WEBSITE_ID = 'web-smc-test-site';
export const DEMO_DOMAIN = 'smc-test-site.example';
export const DEMO_PORT = 8099;

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i += 1;
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const suffix = () => crypto.randomBytes(2).toString('hex');

export function crawlId() {
  return 'crawl-' + stamp() + '-' + suffix();
}

export function runId() {
  return 'run-' + stamp() + '-' + suffix();
}

function loadModulesDoc() {
  return JSON.parse(fs.readFileSync(MODULES_FILE, 'utf8'));
}

function storeOf(args) {
  return openStore(args.store || process.env.SMC_AUDIT_STORE || DEFAULT_STORE_FILE);
}

function requireWebsite(store, id) {
  const website = store.getWebsite(id);
  if (!website) {
    throw new Error('No website "' + id + '" in the local audit store. Register it first: node scripts/audit.mjs add --id ' + (id || 'web-x') + ' --name "…" --domain … --base https://…');
  }
  return website;
}

// ---- audit one stored crawl ------------------------------------------------------------------------

export function auditObservation(store, websiteId, observation, source, options) {
  const opts = options || {};
  const modulesDoc = loadModulesDoc();
  const cid = observation.crawlId || observation.storedCrawlId || crawlId();
  const startedAt = new Date().toISOString();
  // M11: the website's declared intent (which restrictions are deliberate) is part of what the
  // checks compare the site against. It is read from the private store, never from a committed file.
  const website = store.getWebsite(websiteId);
  const withIntent = { ...observation, intent: (website && website.intent) || null };
  const result = evaluateChecks(withIntent);
  const rid = opts.runId || runId();
  const findings = result.findings.map((finding) => ({
    ...finding,
    id: 'find-' + rid + '-' + finding.checkId,
    runId: rid,
    websiteId
  }));
  const existingTasks = store.tasksFor(websiteId);
  const built = buildTasks(findings, {
    websiteId,
    runId: rid,
    at: startedAt,
    modulesDoc,
    existingTasks
  });
  const coverage = checkCoverage(modulesDoc).counts;
  const summary = {
    ...findingSummary(findings),
    pages: observation.pages ? observation.pages.length : 0,
    links: observation.links ? observation.links.length : 0,
    tasksOpen: taskSummary(built.tasks).open,
    tasksCreated: built.created.length,
    tasksResolved: built.resolved.length
  };
  const run = {
    id: rid,
    websiteId,
    crawlId: cid,
    startedAt,
    finishedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION,
    source: source || 'crawl',
    summary,
    coverage
  };
  store.saveRun(run, findings, built.tasks);
  return { run, findings, tasks: orderTasks(built.tasks), created: built.created, resolved: built.resolved, summary, coverage };
}

// Crawl one registered website and store the snapshot. Returns the observation and its crawl id.
export async function crawlWebsite(store, website, options) {
  const opts = options || {};
  const startUrl = opts.startUrl || website.baseUrl || ('https://' + website.domain + '/');
  const observation = await crawlSite({
    startUrl,
    maxPages: opts.maxPages === undefined ? undefined : Number(opts.maxPages),
    maxDepth: opts.maxDepth === undefined ? undefined : Number(opts.maxDepth),
    delayMs: opts.delayMs === undefined ? undefined : Number(opts.delayMs),
    respectRobots: opts.respectRobots === undefined ? true : opts.respectRobots !== false && opts.respectRobots !== 'false',
    pathPrefix: opts.pathPrefix || '',
    userAgent: opts.userAgent || undefined,
    includeUrls: Array.isArray(opts.includeUrls) ? opts.includeUrls : undefined
  });
  const id = opts.crawlId || crawlId();
  store.saveCrawl(id, website.id, observation, 'crawl');
  return { id, observation };
}

// ---- commands ----------------------------------------------------------------------------------------

function cmdWebsites(store, args) {
  const websites = store.listWebsites();
  if (args.json) {
    console.log(JSON.stringify(websites, null, 2));
    return;
  }
  if (!websites.length) {
    console.log('The local audit store holds no websites yet (' + store.file + ').');
    console.log('Register one: node scripts/audit.mjs add --id web-x --name "Name" --domain example.co.uk --base https://example.co.uk/');
    return;
  }
  console.log(websites.length + ' website(s) in ' + store.file);
  websites.forEach((website) => {
    const run = store.latestRun(website.id);
    console.log('  ' + website.id.padEnd(28) + (website.name || '').padEnd(24) + (website.baseUrl || '').padEnd(34) +
      (run ? 'last audit ' + run.finishedAt : 'never audited'));
  });
}

function cmdAdd(store, args) {
  const id = args.id || ('web-' + String(args.domain || 'site').replace(/[^a-z0-9]+/gi, '-').toLowerCase().replace(/^-+|-+$/g, ''));
  const domain = String(args.domain || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
  if (!domain) throw new Error('add needs --domain');
  const baseUrl = args.base || ('https://' + domain + '/');
  const existing = store.getWebsite(id) || {};
  // M11: a website may name the execution target it is allowed to change (an adapter id and the
  // directory that adapter writes) and the intent the owner declared for it. Both stay private.
  const execution = args.adapter
    ? { adapterId: String(args.adapter), root: args.root ? path.resolve(String(args.root)) : '', baseUrl }
    : (existing.execution || null);
  const intent = args.intent ? JSON.parse(fs.readFileSync(path.resolve(String(args.intent)), 'utf8')) : (existing.intent || null);
  const website = store.upsertWebsite({
    id,
    name: args.name || domain,
    domain,
    record: args.record || 'private-local',
    portfolioId: args.portfolio || 'pf-content',
    baseUrl,
    execution,
    intent,
    note: args.note || 'Registered in the private local audit store. Nothing here is committed.'
  });
  console.log('Registered ' + website.id + ' (' + website.domain + ') in ' + store.file);
  if (website.execution) {
    console.log('  execution target: ' + website.execution.adapterId + ' · ' + (website.execution.root || '(no directory declared)'));
  }
  if (website.intent) {
    const intentKeys = Object.keys(website.intent || {});
    console.log('  declared intent: ' + (intentKeys.length ? intentKeys.join(', ') : 'empty'));
  }
  console.log('It is private: nothing in the local store is committed or served.');
}

async function cmdCrawl(store, args) {
  const website = requireWebsite(store, args.website);
  const crawl = await crawlWebsite(store, website, {
    startUrl: args.start,
    maxPages: args['max-pages'],
    maxDepth: args['max-depth'],
    delayMs: args.delay,
    pathPrefix: args['path-prefix'],
    respectRobots: args['ignore-robots'] ? false : true
  });
  const summary = crawl.observation.summary;
  console.log('Crawled ' + website.id + ' from ' + crawl.observation.startUrl + ' → ' + crawl.id);
  console.log('  pages ' + summary.pages + ' (fetched ' + summary.fetched + ', disallowed ' + summary.disallowedByRobots +
    '), links ' + summary.links + ', errors ' + summary.errors + ', redirecting ' + summary.redirecting +
    ', sitemap entries ' + summary.sitemapEntries + (summary.truncated ? ', truncated (' + summary.stopReason + ')' : ''));
}

function cmdAudit(store, args) {
  const website = requireWebsite(store, args.website);
  const crawl = args.crawl ? store.getCrawl(args.crawl) : store.latestCrawl(website.id);
  if (!crawl) throw new Error('No crawl is stored for ' + website.id + '. Run: node scripts/audit.mjs run --website ' + website.id);
  const observation = { ...crawl, crawlId: crawl.crawlId };
  delete observation.websiteId;
  const result = auditObservation(store, website.id, observation, crawl.source || 'crawl');
  console.log('Audited ' + website.id + ' from ' + crawl.crawlId + ' → ' + result.run.id);
  console.log('  ' + result.summary.total + ' checks: ' + result.summary.failed + ' failed, ' + result.summary.passed +
    ' passed, ' + result.summary.blocked + ' blocked, ' + result.summary.insufficientData + ' insufficient data');
  console.log('  tasks: ' + result.tasks.length + ' (' + result.created.length + ' created, ' + result.resolved.length + ' resolved)');
}

function cmdImportSf(store, args) {
  const website = requireWebsite(store, args.website);
  if (!args.internal) throw new Error('import-sf needs --internal <csv>');
  const internalCsv = fs.readFileSync(path.resolve(args.internal), 'utf8');
  const linksCsv = args.links ? fs.readFileSync(path.resolve(args.links), 'utf8') : '';
  const mapped = observationFromScreamingFrog({
    internalCsv,
    linksCsv,
    startUrl: args.start || website.baseUrl,
    baseUrl: website.baseUrl || args.start
  });
  if (!mapped.observation) {
    mapped.notes.forEach((note) => console.log('  note: ' + note));
    throw new Error('The Screaming Frog export could not be mapped.');
  }
  const id = crawlId();
  store.saveCrawl(id, website.id, mapped.observation, 'screaming-frog');
  console.log('Imported ' + mapped.observation.pages.length + ' internal URL(s) from ' + path.basename(args.internal) +
    ' for ' + website.id + ' → ' + id);
  mapped.notes.forEach((note) => console.log('  note: ' + note));
}

function cmdTasks(store, args) {
  const website = requireWebsite(store, args.website);
  const tasks = orderTasks(store.tasksFor(website.id));
  if (args.json) {
    console.log(JSON.stringify(tasks, null, 2));
    return;
  }
  const summary = taskSummary(tasks);
  console.log(tasks.length + ' task(s) for ' + website.id + ': ' + summary.open + ' open, ' + summary.resolved + ' resolved, ' +
    summary.dismissed + ' dismissed');
  tasks.forEach((task) => {
    console.log('  [' + task.priority.band + ' ' + task.priority.score + '] ' + task.status.padEnd(10) + ' ' + task.id);
    console.log('      ' + task.title + ' — ' + task.issue);
  });
}

function cmdReport(store, args) {
  const website = requireWebsite(store, args.website);
  const snapshot = snapshotFor(store, website.id);
  if (!snapshot) throw new Error('No crawl or audit is stored for ' + website.id + '. Run: node scripts/audit.mjs run --website ' + website.id);
  console.log('Website:  ' + ((snapshot.website && snapshot.website.name) || website.id) + ' (' + website.id + ')');
  console.log('Store:    ' + store.file);
  if (snapshot.crawl) {
    console.log('Crawl:    ' + snapshot.crawl.crawlId + ' · ' + snapshot.crawl.summary.pages + ' pages · ' +
      snapshot.crawl.summary.links + ' links · ' + snapshot.crawl.summary.errors + ' errors · ' +
      (snapshot.crawl.summary.truncated ? 'truncated' : 'complete'));
  }
  if (snapshot.run) {
    console.log('Run:      ' + snapshot.run.id + ' · ' + snapshot.run.engineVersion + ' · ' + snapshot.run.finishedAt);
    console.log('Findings: ' + snapshot.run.summary.failed + ' failed, ' + snapshot.run.summary.passed + ' passed, ' +
      snapshot.run.summary.blocked + ' blocked, ' + snapshot.run.summary.insufficientData + ' insufficient data');
    snapshot.findings.filter((finding) => finding.status === 'failed').forEach((finding) => {
      console.log('  FAILED  ' + finding.checkId + ' [' + (SEVERITY_LABELS[finding.severity] || finding.severity) + '] ' + finding.explanation);
      (finding.affectedUrls || []).slice(0, 6).forEach((url) => console.log('          - ' + url));
      if ((finding.affectedUrls || []).length > 6) console.log('          … and ' + (finding.affectedUrls.length - 6) + ' more');
    });
    snapshot.findings.filter((finding) => finding.status === 'blocked').forEach((finding) => {
      console.log('  BLOCKED ' + finding.checkId + ' — ' + finding.explanation);
    });
  }
  const tasks = orderTasks(snapshot.tasks);
  console.log('Tasks:    ' + tasks.length + ' (' + taskSummary(tasks).open + ' open)');
  tasks.filter((task) => task.status === 'open').forEach((task) => {
    console.log('  [' + task.priority.band + ' ' + task.priority.score + '] ' + task.id + ' — ' + task.title);
    console.log('      action: ' + task.action);
    console.log('      verify: ' + task.verification.how);
  });
}

// The demonstration: crawl the bundled fixture site with the real crawler, run the real checks and
// the real task engine against it, in a throwaway in-memory store. With --write-demo the result is
// written to data/website-audit-demo.json, the one committed record the public dashboard shows —
// labelled as a synthetic demonstration and tied to a synthetic website record.
export async function runDemo(options) {
  const opts = options || {};
  const port = opts.port ? Number(opts.port) : DEMO_PORT;
  const site = await startFixtureSite({ port });
  const store = openStore(':memory:');
  try {
    const website = store.upsertWebsite({
      id: DEMO_WEBSITE_ID,
      name: 'Fixtures Test Site',
      domain: DEMO_DOMAIN,
      record: 'synthetic',
      portfolioId: 'pf-content',
      baseUrl: site.url,
      // The adapter the demonstration change lifecycle runs through. The directory is deliberately
      // absent: a committed record names no path on this machine.
      execution: { adapterId: 'adp-static-files' },
      note: 'Synthetic demonstration website: the bundled fixture site served on loopback by scripts/fixture-site.mjs.'
    });
    const crawl = await crawlWebsite(store, website, {
      delayMs: 0,
      maxPages: 60,
      maxDepth: 6,
      crawlId: 'crawl-smc-test-site-0001'
    });
    const observation = { ...crawl.observation, crawlId: crawl.id };
    const audit = auditObservation(store, website.id, observation, 'crawl', { runId: 'run-smc-test-site-0001' });
    const doc = auditDoc(store, 'synthetic-demo');
    doc.schema = AUDIT_DEMO_SCHEMA;
    doc.demo = true;
    doc.generatedBy = 'node scripts/audit.mjs demo --write-demo';
    doc.note = 'Synthetic demonstration record, not an audit of a real website. It is the output of the real crawl, ' +
      'audit checks and task engine run against the bundled fixture site (scripts/fixtures/test-site, served on ' +
      '127.0.0.1 by scripts/fixture-site.mjs). Every finding and task below was produced by that run; nothing ' +
      'here is hand-written, and no real website was crawled. The owner\'s real audits stay in the private local ' +
      'store (audit/smc-audit.sqlite, gitignored) and reach the dashboard only through the loopback bridge.';
    // The demonstration store holds no proposals of its own: the change lifecycle is carried at the top
    // of the record (doc.changes) so the snapshot keeps exactly the audit the crawl produced.
    Object.keys(doc.websites || {}).forEach((id) => {
      const entry = doc.websites[id];
      if (entry && entry.changes && (!entry.changes.proposals || !entry.changes.proposals.length)) delete entry.changes;
    });
    // M11: the demonstration also carries a compact change lifecycle (one verified change, one rejected
    // proposal, one failed verification rolled back), produced by the same engine against a throwaway
    // working copy of the fixture site. It is synthetic and labelled as such.
    try {
      const { syntheticChangeDemo } = await import('./change-engine.mjs');
      doc.changes = await syntheticChangeDemo({ websiteId: website.id });
    } catch (error) {
      doc.changes = null;
      console.warn('The synthetic change demonstration could not be produced: ' + (error && error.message ? error.message : error));
    }
    if (opts.writeDemo) {
      fs.writeFileSync(DEMO_FILE, JSON.stringify(doc, null, 2) + '\n', 'utf8');
    }
    return { doc, audit, crawl, file: opts.writeDemo ? DEMO_FILE : null };
  } finally {
    store.close();
    await site.close();
  }
}

async function cmdDemo(args) {
  const result = await runDemo({ writeDemo: args['write-demo'] === true || args['write-demo'] === 'true' });
  const summary = result.audit.summary;
  console.log('Demonstration run against the bundled fixture site:');
  console.log('  crawl ' + result.crawl.id + ' · ' + result.crawl.observation.pages.length + ' pages · ' +
    result.crawl.observation.links.length + ' links');
  console.log('  run ' + result.audit.run.id + ' · ' + summary.failed + ' failed, ' + summary.passed + ' passed, ' +
    summary.blocked + ' blocked, ' + summary.insufficientData + ' insufficient data');
  console.log('  tasks ' + result.audit.tasks.length + ' (' + result.audit.created.length + ' created)');
  result.audit.findings.filter((finding) => finding.status === 'failed').forEach((finding) => {
    console.log('    FAILED ' + finding.checkId + ' — ' + finding.explanation);
  });
  if (result.file) console.log('  written to ' + result.file);
  else console.log('  (nothing written: add --write-demo to regenerate data/website-audit-demo.json)');
}

function usage() {
  console.log('Usage: node scripts/audit.mjs <command> [options]');
  console.log('  add --id <web-x> --name "…" --domain <host> [--base <url>]   register a private website');
  console.log('  websites [--json]                                            list the private websites');
  console.log('  crawl --website <id> [--start url] [--max-pages n] [--max-depth n] [--delay ms]');
  console.log('  audit --website <id> [--crawl <crawl-id>]                    run the checks on a stored crawl');
  console.log('  run --website <id> [crawl options]                           crawl, then audit, then tasks');
  console.log('  import-sf --website <id> --internal <csv> [--links <csv>]    import a Screaming Frog export');
  console.log('  tasks --website <id> [--json]                                the optimisation task queue');
  console.log('  report --website <id>                                        findings, blocked checks and tasks');
  console.log('  demo [--write-demo]                                          run the fixture demonstration');
  console.log('  serve [--port 8789]                                          read-only bridge for the dashboard');
  console.log('Store: ' + (process.env.SMC_AUDIT_STORE || DEFAULT_STORE_FILE) + ' (gitignored, never committed)');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0] || '';
  if (!command || command === 'help' || args.help) {
    usage();
    return;
  }
  if (command === 'demo') {
    await cmdDemo(args);
    return;
  }
  if (command === 'serve') {
    const { startAuditServer } = await import('./audit-server.mjs');
    await startAuditServer({ port: args.port ? Number(args.port) : undefined, store: args.store });
    return;
  }
  const store = storeOf(args);
  try {
    if (command === 'websites') cmdWebsites(store, args);
    else if (command === 'add') cmdAdd(store, args);
    else if (command === 'crawl') await cmdCrawl(store, args);
    else if (command === 'audit') cmdAudit(store, args);
    else if (command === 'run') {
      await cmdCrawl(store, args);
      cmdAudit(store, { ...args, crawl: undefined });
    } else if (command === 'import-sf') cmdImportSf(store, args);
    else if (command === 'tasks') cmdTasks(store, args);
    else if (command === 'report') cmdReport(store, args);
    else {
      usage();
      process.exitCode = 1;
    }
  } finally {
    store.close();
  }
}

const scriptPath = path.resolve(fileURLToPath(import.meta.url));
const invokedDirectly = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === scriptPath;

if (invokedDirectly) {
  main().catch((error) => {
    console.error('audit failed: ' + (error && error.message ? error.message : error));
    process.exitCode = 1;
  });
}

export { CHECKS, CRAWL_VERSION, findingSummary, storeStats, FINDING_STATUS_LABELS, TASK_STATUS_LABELS };

