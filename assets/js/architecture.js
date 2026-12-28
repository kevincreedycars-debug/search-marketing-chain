// architecture.js — M7: the platform architecture overview.
//
// One map of the Search Marketing Engine: the research inputs, the private intake, the local
// Knowledge Base, evidence validation, the Search Marketing Chain (the priority-ordered
// optimisation logic), the optimisation modules, the website portfolio, the experiment register
// and the SEO / AEO / PPC performance feedback that will close the loop.
//
// Everything is derived at render time from data the shell has already loaded: the source registry,
// the repository documents, the chains, the evidence store, the intake queue, the experiment
// register and the derived research ledger. Nothing is hardcoded and nothing here writes data: no
// node status changes, no evidence record is added and research-register.json is untouched.
//
// A module is marked Live, Local only, Paused or Planned from what actually backs it. A planned or
// paused module carries no counts and no animated connection, so the map can never imply that an
// unimplemented part of the platform is running.

import { state, totals } from './data.js';
import { esc } from './chain-view.js';
import { SOURCE_TYPES, OUTCOMES, STATUSES, intakeCounts } from './intake-rules.js';
import * as intakeStore from './intake-store.js';
import { healthDigest, sourceHealth } from './research-health.js';
import * as websiteStore from './website-store.js';
import { registrySummary, CONNECTOR_TEST_LABELS, PERSISTENCE_TIER_LABELS } from './website-rules.js';
import { planModules } from './module-rules.js';
import { checkCoverage, findingSummary, taskSummary } from './audit-rules.js';
import { proposalSummary } from './change-rules.js';

const MATURITY = {
  live: { label: 'Live', badge: 'badge-confirmed' },
  local: { label: 'Local only', badge: 'badge-evidence' },
  paused: { label: 'Paused', badge: 'badge-suspected' },
  planned: { label: 'Planned', badge: 'badge-suspected' }
};
const OPERATIONAL = new Set(['live', 'local']);

// Measured source states, spelled out so a status never relies on colour alone.
const SOURCE_STATE_TEXT = {
  connected: 'Connected',
  blocked: 'Blocked',
  manual: 'Manual entry',
  'not-configured': 'Not configured',
  error: 'Error',
  disconnected: 'Disconnected'
};

let controller = null;
let frame = 0;
let resizeObserver = null;
const openModules = new Set();

function chip(text, extraClass) {
  return '<span class="chip' + (extraClass ? ' ' + extraClass : '') + '">' + esc(String(text)) + '</span>';
}

function badge(text, extraClass) {
  return '<span class="badge' + (extraClass ? ' ' + extraClass : '') + '">' + esc(String(text)) + '</span>';
}

function plural(count, singular, pluralWord) {
  return count === 1 ? singular : (pluralWord || singular + 's');
}

function recordsOf(repo) {
  const doc = state.repositories.get(repo.id);
  if (!doc) return null;
  if (doc.counts && Number.isInteger(doc.counts.total)) return doc.counts.total;
  return Array.isArray(doc.records) ? doc.records.length : null;
}

function sourcesOf(repoId) {
  return (state.registry.sources || []).filter((source) => source.repository === repoId);
}

function submissions() {
  try {
    return intakeStore.loadSubmissions() || [];
  } catch {
    return [];
  }
}

function evidenceSummary() {
  const records = Array.from(state.evidence.values());
  return {
    total: records.length,
    primary: records.filter((record) => record && record.primaryChecked === true).length
  };
}

// ---- the nine layers, each built from the data that exists right now -------------------------

function inputsStage(now) {
  const modules = (state.registry.repositories || []).map((repo) => {
    const total = recordsOf(repo);
    const sources = sourcesOf(repo.id);
    const connected = sources.filter((source) => source.connectionStatus === 'connected').length;
    const browserLocal = !repo.recordsFile;
    const chips = [];
    if (browserLocal) {
      const queue = intakeCounts(submissions());
      chips.push(chip(queue.total + ' private ' + plural(queue.total, 'submission') + ' in this browser'));
    } else {
      chips.push(chip(total === null ? 'no committed records file yet' : total + ' ' + plural(total, 'record')));
      chips.push(chip(sources.length + ' ' + plural(sources.length, 'source') + (sources.length ? ' · ' + connected + ' connected' : '')));
    }
    const facts = [];
    if (repo.recordPrefix) facts.push('Record prefix ' + repo.recordPrefix + ': ids are permanent and never re-used.');
    if (Array.isArray(repo.kinds) && repo.kinds.length) {
      facts.push('Record kind' + (repo.kinds.length === 1 ? '' : 's') + ': ' + repo.kinds.join(', ') + '.');
    }
    if (repo.recordsFile) facts.push('Committed file: ' + repo.recordsFile + '.');
    facts.push('Storage: ' + (repo.storage || 'repository') + ' · submission: ' + (repo.submission || 'collector') + '.');
    facts.push('A record is a read-only pointer: it never changes a node status and stays unreviewed until adjudication links it to a claim.');
    const rows = sources.map((source) => {
      const health = sourceHealth(source, now);
      return { main: source.name, meta: SOURCE_STATE_TEXT[health.status] || 'Not configured' };
    });
    return {
      id: 'input-' + repo.id,
      name: repo.name,
      maturity: browserLocal ? 'local' : 'live',
      summary: repo.description || repo.tagline || '',
      chips,
      facts,
      rows,
      links: [{ label: 'Open ' + repo.name, href: '#/' + repo.dest }]
    };
  });
  if (!modules.length) {
    modules.push({
      id: 'input-registry-missing',
      name: 'Source registry unavailable',
      maturity: 'paused',
      summary: 'The source registry (data/research/sources.json) could not be loaded, so no research input can be named here.',
      chips: [],
      facts: ['Nothing is shown in its place: this map reads the registry and never invents a repository, a source or a record.']
    });
  }
  return {
    id: 'inputs',
    label: 'Research inputs',
    note: 'The registered research inputs. Each one collects records from its own sources into a committed file; ' +
      'a record is a pointer and never evidence.',
    modules
  };
}

function intakeStage() {
  const queue = submissions();
  const counts = intakeCounts(queue);
  const proposals = queue.filter((record) => record.sourceType === 'experiment').length;
  const modules = [
    {
      id: 'intake-add',
      name: '+ Add Research',
      maturity: 'live',
      summary: 'One dialog in the top bar of every screen. A link, a pasted article, an upload, a note or a proposed ' +
        'experiment becomes a permanent submission with its date, its source type and the status Submitted.',
      chips: [
        chip(SOURCE_TYPES.length + ' source types'),
        chip(counts.total + ' ' + plural(counts.total, 'submission') + ' in this browser'),
        chip(OUTCOMES.length + ' outcome classifications')
      ],
      facts: [
        'The source type is assigned, never typed: the host for a link (X thread, Substack article, URL), the file type for an upload, the form otherwise.',
        STATUSES.length + ' statuses: ' + STATUSES.join(', ') + '.',
        'Submission ids (sub-YYYYMMDD-xxxx) are permanent and never re-used.',
        'Nothing private is committed here or served by GitHub Pages: the record lives in this browser only.'
      ],
      links: [{ label: 'Open the intake queue', href: '#/research-intake' }]
    },
    {
      id: 'intake-bridge',
      name: 'Loopback bridge',
      maturity: 'local',
      summary: 'A local server in the Knowledge Base takes each submission straight off the page. On the public site ' +
        'it is not running, and the queue exports the same bundle as a download instead.',
      chips: [chip('loopback 127.0.0.1:8788 · local only'), chip('bundles into intake/incoming/')],
      facts: [
        'The record stays in localStorage smc.intake.v1 and the uploaded bytes in IndexedDB smc-intake/files until the bridge or a bundle hands them over.',
        'The bridge writes the bundle and never ingests it: the Knowledge Base does the processing.'
      ]
    },
    {
      id: 'intake-ingest',
      name: 'Ingest and index',
      maturity: 'local',
      summary: 'The Knowledge Base validates each submission, stores the bytes, extracts the text, dedupes it against ' +
        'the ledger and the indexed records, indexes it and reports the status back.',
      chips: [chip(proposals + ' experiment ' + plural(proposals, 'proposal') + ' in this browser')],
      facts: [
        'PDF text via MuPDF, DOCX text via node:zlib, pasted text as it stands, an image stored without OCR.',
        'No Astra call, no paid model and no fetch of a submitted URL: a link is a pointer.'
      ]
    }
  ];
  return {
    id: 'intake',
    label: 'Research Intake',
    note: 'The private front door: the dialog on every screen, the local bridge that carries a submission off the page ' +
      'and the ingest that turns it into an indexed lead. A submission is never evidence.',
    modules
  };
}

function knowledgeBaseStage() {
  const ledger = state.researchProgress;
  const entries = ledger && Array.isArray(ledger.categories) ? ledger.categories : [];
  const packetReady = entries.filter((entry) => ((entry.artefacts || {}).packet || {}).ready === true).length;
  const gseo = state.chains['google-seo'] || null;
  const modules = [
    {
      id: 'kb-index',
      name: 'Local index',
      maturity: 'local',
      summary: 'Every collected record, paper, task and submission is indexed on the owner\'s machine, so a question can ' +
        'be answered from the whole corpus instead of one repository at a time.',
      chips: [chip('local workspace'), chip('no git remote')],
      facts: [
        'The Knowledge Base is a separate local workspace; its database, coverage matrices and packets are never committed here.',
        'This repository is read-only to it, apart from two guarded imports that are rolled back on failure.'
      ]
    },
    {
      id: 'kb-matrix',
      name: 'Coverage matrix',
      maturity: 'local',
      summary: 'Which parts of the research a category can already answer from a primary source, and which are still ' +
        'only questions.',
      chips: [gseo ? chip(gseo.categories.length + ' Google SEO categories') : chip('no chain loaded')],
      facts: ['The matrix is a reading aid: it holds no claim of its own and promotes nothing.']
    },
    {
      id: 'kb-packets',
      name: 'Research packets',
      maturity: 'local',
      summary: 'A packet is a lead document assembled for one category: the exact queries, what matched and the standing ' +
        'prohibitions on how a match may be used.',
      chips: [ledger ? chip(packetReady + ' of ' + entries.length + ' categories at packet ready') : chip('no ledger loaded')],
      facts: [
        'A leaked identifier is a lead, not proof of weighting, deployment or current behaviour.',
        'A packet never changes a node status, adds an evidence record or edits the research register.'
      ]
    },
    {
      id: 'kb-ledger',
      name: 'Progress ledger',
      maturity: 'local',
      summary: 'The stage every Google SEO category has reached, derived by the Knowledge Base from its own artefacts ' +
        'and read here as data.',
      chips: ledger
        ? [chip('derived ' + ledger.updated), chip(entries.length + ' ' + plural(entries.length, 'category', 'categories'))]
        : [chip('no ledger loaded')],
      facts: ['A hand-edited stage fails the validator: the ledger is re-derived, never typed.'],
      links: [{ label: 'Open research progress', href: '#/research-progress' }]
    }
  ];
  return {
    id: 'knowledge-base',
    label: 'Knowledge Base',
    note: 'The local workspace on the owner\'s machine: one index over every input, a coverage matrix, research packets ' +
      'and the derived progress ledger. Nothing in it is published and nothing in it confirms a claim.',
    modules
  };
}

function evidenceStage() {
  const evidence = evidenceSummary();
  const nodeTotals = totals();
  const modules = [
    {
      id: 'ev-records',
      name: 'Evidence records',
      maturity: 'live',
      summary: 'A record is a source, a URL and a quote. It only supports a claim when it has been primary-checked and ' +
        'is scoped to what the source actually states.',
      chips: [
        chip(evidence.total + ' ' + plural(evidence.total, 'record')),
        chip(evidence.primary + ' primary checked')
      ],
      facts: [
        'Never invent a URL, a quote, a date, a patent or a test result: an unanswered point becomes an open question instead.',
        'A patent, a leak or an industry article is a pointer, and a correlation is not a causation.'
      ]
    },
    {
      id: 'ev-status',
      name: 'Node status',
      maturity: 'live',
      summary: 'Every research node carries the claim, the evidence behind it, its limits, its open questions and the ' +
        'recommended action. The status says how well the claim is supported, nothing more.',
      chips: [
        badge(nodeTotals.confirmed + ' confirmed', 'badge-confirmed'),
        badge(nodeTotals.suspected + ' suspected', 'badge-suspected'),
        chip(nodeTotals.total + ' ' + plural(nodeTotals.total, 'node'))
      ],
      facts: [
        'Confirmed is earned: a primary-checked record has to support the exact claim as worded.',
        'Suspected is the default, and absence of green is not evidence of absence.'
      ]
    },
    {
      id: 'ev-adjudication',
      name: 'Adjudication pass',
      maturity: 'paused',
      summary: 'The pass that re-checks a claim against new evidence and promotes it when the record supports the wording. ' +
        'It is paused, and nothing in this dashboard promotes a node on its own.',
      facts: [
        'An adjudication proposal is staged for the owner; it never writes evidence.json, a chain file or the research register.',
        'A submission, a packet and a collection run are all pointers: none of them can change a status.'
      ]
    }
  ];
  return {
    id: 'evidence',
    label: 'Evidence validation',
    note: 'The gate between research and a claim: the evidence records, the status a node earns and the paused pass that ' +
      'would re-open an existing claim.',
    modules
  };
}

// The Search Marketing Chain is a component of the platform, not the platform: the six independent
// chains are the priority-ordered logic through which a site is evaluated and optimised.
function chainStage() {
  const nodeTotals = totals();
  const modules = state.order.map((chainId) => {
    const chain = state.chains[chainId];
    if (!chain) return null;
    return {
      id: 'chain-' + chainId,
      name: chain.name,
      maturity: 'live',
      summary: chain.tagline || '',
      chips: [
        chip(chain.stats.total + ' ' + plural(chain.stats.total, 'node')),
        badge(chain.stats.confirmed + ' confirmed', 'badge-confirmed'),
        badge(chain.stats.suspected + ' suspected', 'badge-suspected')
      ],
      facts: [
        chain.categories.length + ' ' + plural(chain.categories.length, 'category', 'categories') + ' in priority order.',
        'A conceptual research map, not a verified representation of proprietary algorithm execution order.',
        chain.updated ? 'Last reviewed across the chain: ' + chain.updated + '.' : ''
      ].filter(Boolean),
      rows: chain.categories.map((category) => ({
        main: category.name,
        meta: category.flatNodes.length + ' ' + plural(category.flatNodes.length, 'node')
      })),
      links: [{ label: 'Open ' + chain.name, href: '#/' + chainId }]
    };
  }).filter(Boolean);
  return {
    id: 'chain',
    label: 'Search Marketing Chain',
    note: 'The priority-ordered logic the platform optimises through, kept as a component of its own: ' +
      modules.length + ' independent chains, ' + nodeTotals.total + ' research nodes, ' + nodeTotals.confirmed +
      ' of them confirmed. Priority order is a reading order, not an execution order.',
    modules
  };
}

// One optimisation module per Master Optimisation category: the actions an owner can take, in the
// order the chain puts them. Each action keeps the engine nodes it draws on.
function modulesStage() {
  const chain = state.chains['master-optimisation'] || null;
  const categories = chain ? chain.categories : [];
  const modules = categories.map((category) => {
    const confirmed = category.flatNodes.filter((node) => node.status === 'confirmed').length;
    const chips = [chip(category.flatNodes.length + ' ' + plural(category.flatNodes.length, 'action'))];
    if (confirmed) chips.push(badge(confirmed + ' confirmed', 'badge-confirmed'));
    return {
      id: 'module-' + category.id,
      name: category.name,
      maturity: 'live',
      summary: category.summary || '',
      chips,
      facts: ['Every action names the engine nodes it draws on, with links straight into those chains.'],
      rows: category.roots.map((node) => ({
        main: node.name,
        meta: node.status === 'confirmed' ? 'Confirmed' : 'Suspected',
        href: '#/master-optimisation/' + node.id
      })),
      links: [{ label: 'Open Master Optimisation', href: '#/master-optimisation' }]
    };
  });
  return {
    id: 'modules',
    label: 'Optimisation modules',
    note: 'The Master Optimisation chain opened up: ' + modules.length + ' modules of concrete actions, each naming the ' +
      'engine nodes it draws on. An action is a control to apply and check, not a guaranteed ranking effect.',
    modules
  };
}

function portfolioStage() {
  const doc = state.websites;
  const connectors = state.connectors;
  const modules = state.modules;
  const list = websiteStore.allWebsites(doc);
  const summary = registrySummary(list, connectors, modules);
  const persistence = doc && doc.persistence ? doc.persistence : null;
  const backend = persistence && persistence.privateBackend ? persistence.privateBackend : null;
  const tier = persistence && persistence.tier ? persistence.tier : 'synthetic-committed';
  const plan = modules ? planModules(modules) : null;
  const modulesInPlan = modules && Array.isArray(modules.modules) ? modules.modules.length : 0;
  const stageModules = [];

  if (!doc) {
    stageModules.push({
      id: 'portfolio-registry',
      name: 'Website registry',
      maturity: 'paused',
      summary: 'The website registry (data/website-registry.json) could not be loaded, so no website, portfolio or stack ' +
        'can be named here.',
      chips: [],
      facts: ['Nothing is shown in its place: this map reads the registry and never invents a website.']
    });
  } else {
    stageModules.push({
      id: 'portfolio-registry',
      name: 'Website registry',
      maturity: 'live',
      summary: 'Every registered website once: portfolio, domain, CMS and e-commerce platform, type, objectives, markets, ' +
        'languages and the engines it is in scope for. The committed records are synthetic; the owner adds real websites ' +
        'in this browser.',
      chips: [
        chip(doc.portfolios.length + ' ' + plural(doc.portfolios.length, 'portfolio')),
        chip(summary.websites + ' ' + plural(summary.websites, 'website') + ' · ' + summary.synthetic + ' synthetic' +
          (summary.local ? ' · ' + summary.local + ' in this browser' : '')),
        chip(PERSISTENCE_TIER_LABELS[tier] || tier)
      ],
      facts: [
        'A committed record must use a reserved domain (.example, .test or .invalid), so the public registry can never publish the owner\'s real inventory.',
        'No credential is stored in the registry or in the browser: a connection records a credential state, never a value.'
      ],
      rows: list.map((site) => ({ main: site.name, meta: site.domain, href: '#/websites/' + site.id })),
      links: [{ label: 'Open the website registry', href: '#/websites' }]
    });
  }

  if (!connectors) {
    stageModules.push({
      id: 'portfolio-connections',
      name: 'Website connections',
      maturity: 'paused',
      summary: 'The connector contracts (data/website-connectors.json) could not be loaded, so no connector can be named here.',
      chips: [],
      facts: ['Nothing is shown in its place: this map reads the contracts and never invents a connector.']
    });
  } else {
    const connectorList = Array.isArray(connectors.connectors) ? connectors.connectors : [];
    stageModules.push({
      id: 'portfolio-connections',
      name: 'Website connections',
      maturity: 'local',
      summary: 'The contracts for WordPress, WooCommerce, Shopify, Magento, a generic crawl, Search Console, GA4, Google ' +
        'Ads, Supabase and n8n: what each needs to authenticate, what it may read, how a connection is validated and what ' +
        'happens when it fails.',
      chips: [
        chip(connectorList.length + ' ' + plural(connectorList.length, 'connector') + ' declared · ' + summary.tested + ' tested'),
        chip(summary.connected + ' connected ' + plural(summary.connected, 'source')),
        chip(summary.readVerified + ' read verified')
      ],
      facts: [
        'No credential exists in this repository and no request has been made to a live site or property.',
        'Only a recorded read test can mark a connector connected: the dashboard cannot set that state.'
      ],
      rows: connectorList.map((connector) => ({
        main: connector.name,
        meta: (CONNECTOR_TEST_LABELS[connector.testStatus] || connector.testStatus) + ' · ' + connector.interface
      })),
      links: [{ label: 'Open the connector contracts', href: '#/websites' }]
    });
  }

  stageModules.push({
    id: 'portfolio-storage',
    name: 'Private website storage',
    maturity: 'local',
    summary: 'The persistence contract: synthetic records in the repository and the owner\'s real websites in this ' +
      'browser, with no private backend yet.',
    chips: [
      chip('browser store ' + (persistence && persistence.browserKey ? persistence.browserKey : 'smc.websites.v1')),
      chip('private backend: ' + (backend && backend.available ? 'available' : 'not available'))
    ],
    facts: [
      backend && backend.note ? backend.note : 'No Supabase project, key or table exists.',
      'What this browser holds is never committed to the repository and never served by GitHub Pages.'
    ]
  });

  if (!doc || !modules) {
    stageModules.push({
      id: 'portfolio-eligibility',
      name: 'Module eligibility',
      maturity: 'paused',
      summary: 'The bridge needs both the website registry and the module registry, and one of them could not be loaded.',
      chips: [],
      facts: ['Nothing is shown in its place.']
    });
  } else {
    stageModules.push({
      id: 'portfolio-eligibility',
      name: 'Module eligibility',
      maturity: 'live',
      summary: 'The bridge from a registered website to the ' + modulesInPlan + ' optimisation modules: which interfaces ' +
        'it needs are covered, which connectors would cover the rest, and which dependency blocks it.',
      chips: [
        chip(summary.eligiblePairs + ' of ' + summary.relevantPairs + ' module-site pairs eligible'),
        chip(modulesInPlan + ' ' + plural(modulesInPlan, 'module') + ' in the plan'),
        chip((plan ? plan.counts.executable : 0) + ' executable')
      ],
      facts: [
        'Eligible means the data a module needs is in place for this site: it never makes a planned module executable.',
        'Registering a website connects nothing and proves nothing.'
      ],
      links: [{ label: 'Open the websites view', href: '#/websites' }]
    });
  }

  return {
    id: 'portfolio',
    label: 'Website portfolio',
    note: 'The sites the work applies to: the website registry and its portfolios, the connector contracts for the ' +
      'platforms and data sources, the persistence contract and the bridge that decides which optimisation module a ' +
      'site is eligible for. ' + summary.connected + ' sources are connected and ' +
      (plan ? plan.counts.executable : 0) + ' modules are executable: nothing here crawls, connects or changes a website.',
    modules: stageModules
  };
}

function experimentsStage() {
  const records = state.experiments && Array.isArray(state.experiments.records) ? state.experiments.records : [];
  const proposals = submissions().filter((record) => record.sourceType === 'experiment').length;
  return {
    id: 'experiments',
    label: 'SEO experiments',
    note: 'One site, one change, one measurement. The register is owner-committed data: the dashboard never creates, ' +
      'schedules or launches a test.',
    modules: [
      {
        id: 'exp-register',
        name: 'Experiment register',
        maturity: 'live',
        summary: 'Each committed experiment carries its name, test site, hypothesis, methodology, control, treatment, ' +
          'baseline, dates, results, conclusions and status.',
        chips: [
          chip(records.length + ' committed ' + plural(records.length, 'experiment')),
          chip('data/research/seo-experiments.json')
        ],
        facts: [
          'A result is an observation on one site, never evidence for a research node: an experiment may not carry promoted or an evidence id.',
          'A completed experiment has to state its conclusions.'
        ],
        links: [{ label: 'Open the experiment register', href: '#/seo-experiments' }]
      },
      {
        id: 'exp-proposals',
        name: 'Intake proposals',
        maturity: 'live',
        summary: 'An experiment proposed with + Add Research stays in the private intake, listed as a proposal, until the ' +
          'owner writes and commits a record.',
        chips: [chip(proposals + ' ' + plural(proposals, 'proposal') + ' in this browser')],
        facts: ['A proposal is a lead for a test, not a test: nothing is created, scheduled or launched from here.']
      }
    ]
  };
}

function feedbackStage() {
  const lanes = [
    {
      id: 'feedback-seo',
      name: 'SEO performance',
      summary: 'What moved in organic search after an optimisation: impressions, clicks, positions and which pages. ' +
        'Planned: no analytics or search console account is connected to this platform.'
    },
    {
      id: 'feedback-aeo',
      name: 'AEO performance',
      summary: 'Whether an answer engine cites or extracts from a page, and what it quotes. Planned: no answer-engine ' +
        'reporting is connected.'
    },
    {
      id: 'feedback-ppc',
      name: 'PPC performance',
      summary: 'What the paid side paid for the same terms: cost, conversion and where the ads and organic results differ. ' +
        'Planned: no ads account is connected.'
    }
  ];
  return {
    id: 'feedback',
    label: 'Performance feedback',
    note: 'The measurement that will close the loop. Not built yet: this platform holds research and evidence, and no ' +
      'performance data of any kind is connected to it today.',
    modules: lanes.map((lane) => ({
      id: lane.id,
      name: lane.name,
      maturity: 'planned',
      summary: lane.summary,
      chips: [],
      facts: ['A planned module carries no counts and no moving connection until it is built.']
    }))
  };
}

function auditEngineModules(snapshots, coverage, summary) {
  const crawl = (snapshots[0] && snapshots[0].crawl) || {};
  const crawlSummary = crawl.summary || {};
  return [
    {
      id: 'audit-crawl',
      name: 'Site crawler',
      maturity: 'local',
      summary: 'A local, read-only crawler (scripts/crawl.mjs): one host, robots.txt obeyed, a page and depth limit, a ' +
        'delay between requests. It reads the server HTML only and records statuses, redirect chains, directives, ' +
        'canonicals, headings, metadata, JSON-LD, links, depth and response timing.',
      chips: [
        chip(crawlSummary.pages + ' ' + plural(crawlSummary.pages, 'URL') + ' in the demonstration crawl'),
        chip(crawlSummary.links + ' internal ' + plural(crawlSummary.links, 'link')),
        chip('server HTML only')
      ],
      facts: [
        'Nothing behind a login, no form submission, no write request and no credential.',
        'A crawl is a reading of public output: it proves nothing about ranking or deployment.'
      ]
    },
    {
      id: 'audit-checks',
      name: 'Audit checks',
      maturity: 'local',
      summary: 'The operational checks (assets/js/audit-rules.js), each naming its module, its research nodes, its ' +
        'severity and what it cannot tell you. A missing capability is declared and blocked; missing data reports ' +
        'insufficient data.',
      chips: [
        chip(coverage.counts.implemented + ' of ' + coverage.counts.checks + ' checks implemented'),
        chip(coverage.counts.blocked + ' blocked'),
        chip(summary.failed + ' failed on the demonstration crawl')
      ],
      facts: [
        'Severity is not evidence confidence and not a ranking weight: no check predicts traffic or position.',
        'Indexation is never inferred from a robots directive: the check that would read index status is blocked.'
      ],
      rows: coverage.rows.map((row) => ({ main: row.name, meta: row.implemented + ' of ' + row.checks + ' checks implemented' }))
    },
    {
      id: 'audit-store',
      name: 'Private audit store',
      maturity: 'local',
      summary: 'One SQLite database in the gitignored audit/ directory (scripts/audit-store.mjs): websites, crawl ' +
        'snapshots, audit runs, findings and tasks. The dashboard reads it only through the loopback bridge.',
      chips: [
        chip('audit/smc-audit.sqlite · gitignored'),
        chip('bridge 127.0.0.1:8789')
      ],
      facts: [
        'Nothing in the store is committed or served: the only committed audit record is the synthetic demonstration.',
        'The store is the interface a private Supabase backend would implement later; no project exists today.'
      ]
    }
  ];
}

function auditOutputModules(snapshots, summary, taskCounts) {
  return [
    {
      id: 'audit-tasks',
      name: 'Optimisation task engine',
      maturity: 'local',
      summary: 'One persistent task per failed check: a stable id, the module and node it belongs to, the URLs affected, ' +
        'the corrective action, a documented priority and the verification it needs.',
      chips: [
        chip(taskCounts.open + ' open ' + plural(taskCounts.open, 'task')),
        chip(taskCounts.byBand.P1 + ' P1 · ' + taskCounts.byBand.P2 + ' P2 · ' + taskCounts.byBand.P3 + ' P3'),
        chip(taskCounts.openUrls + ' affected ' + plural(taskCounts.openUrls, 'URL'))
      ],
      facts: [
        'A recurring finding updates its own task; a check that passes on a re-crawl resolves it.',
        'The engine never makes a change: it proposes work, a person decides.'
      ]
    },
    {
      id: 'audit-screaming-frog',
      name: 'Screaming Frog import',
      maturity: 'local',
      summary: 'A documented CSV import (scripts/sf-import.mjs) mapping an Internal: All export, with an optional All ' +
        'Inlinks export, into the same observation the crawler produces.',
      chips: [chip('Internal: All · All Inlinks'), chip('one observation shape')],
      facts: ['An import carries no robots.txt and no sitemap: the checks that need them report insufficient data.']
    },
    {
      id: 'audit-dashboard',
      name: 'Website Audits view',
      maturity: 'live',
      summary: 'The read-only home of the audit output: overview, crawl history, data coverage, module check coverage, ' +
        'findings by module, blocked checks and the prioritised task queue.',
      chips: [
        chip(summary.total + ' ' + plural(summary.total, 'finding') + ' · ' + summary.failed + ' failed'),
        chip(summary.blocked + ' blocked'),
        chip('synthetic demonstration record')
      ],
      facts: [
        'Public GitHub Pages shows the committed demonstration record only: a real audit stays in the private store.',
        'The view writes nothing: it never changes a task, a website, a chain, an evidence record or the register.'
      ],
      rows: snapshots.map((snapshot) => ({
        main: (snapshot.website && snapshot.website.name) || snapshot.websiteId,
        meta: (snapshot.website && snapshot.website.domain) || '',
        href: '#/website-audits/' + snapshot.websiteId
      })),
      links: [{ label: 'Open the Website Audits view', href: '#/website-audits' }]
    }
  ];
}

// M10: the audit engine. The crawler, the checks, the private store, the task engine and the
// Screaming Frog import run on the owner's machine; the Website Audits view is the one part the
// public site serves, and it serves the synthetic demonstration record only.
function auditStage() {
  const demo = state.auditDemo && state.auditDemo.websites ? state.auditDemo : null;
  const snapshots = demo ? Object.values(demo.websites) : [];
  const coverage = checkCoverage(state.modules);
  const findings = snapshots.flatMap((snapshot) => snapshot.findings || []);
  const tasks = snapshots.flatMap((snapshot) => snapshot.tasks || []);
  const summary = findingSummary(findings);
  const taskCounts = taskSummary(tasks);
  const modules = snapshots.length
    ? [...auditEngineModules(snapshots, coverage, summary), ...auditOutputModules(snapshots, summary, taskCounts)]
    : [{
      id: 'audit-checks',
      name: 'Website audit engine',
      maturity: 'paused',
      summary: 'The checks are declared in assets/js/audit-rules.js, but the demonstration record ' +
        '(data/website-audit-demo.json) could not be loaded, so nothing is counted here.',
      chips: [],
      facts: ['Nothing is shown in its place: the map reads the record and never invents a finding.']
    }];
  return {
    id: 'audit',
    label: 'Website audits',
    note: 'The operational audit engine: crawl a registered website from your own machine, run the checks that exist, ' +
      'store the findings privately and generate the optimisation tasks — ' + coverage.counts.implemented + ' of ' +
      coverage.counts.checks + ' declared checks run and ' + coverage.counts.blocked + ' are blocked. The public ' +
      'dashboard shows the synthetic demonstration record only.',
    modules
  };
}

// M11: the controlled change layer. Proposals, approvals, the one implemented execution adapter,
// verification with rollback and the persistent change history all run on the owner's machine; the
// Website Audits view is the one part the public site serves, and it shows the synthetic
// demonstration record only. The platform adapters are planned boundaries and carry no count.
function implementationStage() {
  const demo = state.auditDemo && state.auditDemo.changes ? state.auditDemo.changes : null;
  const proposals = demo && Array.isArray(demo.proposals) ? demo.proposals : [];
  const summary = proposalSummary(proposals);
  const adaptersDoc = state.adapters;
  const adapters = adaptersDoc && Array.isArray(adaptersDoc.adapters) ? adaptersDoc.adapters : [];
  const implemented = adapters.filter((entry) => entry.state === 'implemented');
  const planned = adapters.filter((entry) => entry.state === 'planned');
  if (!proposals.length) {
    return {
      id: 'implementation',
      label: 'Controlled implementation',
      note: 'The change workflow: proposals, approval, execution, verification and rollback.',
      modules: [{
        id: 'impl-missing',
        name: 'Change lifecycle',
        maturity: 'paused',
        summary: 'The change rules are in assets/js/change-rules.js, but the record carries no change lifecycle.',
        chips: [],
        facts: ['Nothing is shown in its place: the map reads the record and never invents a proposal.']
      }]
    };
  }
  return {
    id: 'implementation',
    label: 'Controlled implementation',
    note: 'One approved change at a time: a proposal written from an audit task and the declared intent, an explicit ' +
      'approval of the exact version, a pre-change snapshot, one exact modification, a fresh crawl and audit to verify ' +
      'it, and a rollback that is itself verified. High-risk changes (canonical, robots, noindex, redirect) stay manual.',
    modules: [
      {
        id: 'impl-proposals',
        name: 'Change proposal engine',
        maturity: 'local',
        summary: 'Assets/js/change-rules.js turns an open task into a proposal only where the modification is reliable: a ' +
          'title, description or heading from the intent the owner declared, or a link to the redirect\'s final URL. ' +
          'Everything else becomes a manual implementation task.',
        chips: [
          chip(proposals.length + ' ' + plural(proposals.length, 'proposal') + ' in the demonstration'),
          chip(summary.awaitingReview + ' awaiting review'),
          chip(summary.rejected + ' rejected')
        ],
        facts: [
          'No wording is generated: a title, description or heading comes from the owner\'s declared intent.',
          'A canonical, robots, noindex or redirect change is high risk and is never proposed for execution.'
        ],
        rows: proposals.map((proposal) => ({
          main: proposal.title || proposal.id,
          meta: proposal.id + ' · ' + (proposal.status || '') + ' · ' + (proposal.risk || '') + ' risk'
        }))
      },
      {
        id: 'impl-approval',
        name: 'Approval and risk gate',
        maturity: 'local',
        summary: 'One gate for every write: the proposal must be approved at its exact version, the page unchanged since it ' +
          'was written, the adapter must hold the permission and a rollback path, and the change must not have run before.',
        chips: [
          chip(summary.verified + ' verified'),
          chip(summary.verificationFailed + ' verification failed'),
          chip(summary.rolledBack + ' rolled back')
        ],
        facts: [
          'Approval expires when the page changes: the state hashes are compared with the newest crawl before the write.',
          'The same gate is used by the command line and by the loopback control bridge.'
        ]
      },
      {
        id: 'impl-adapter',
        name: 'Execution adapter (static files)',
        maturity: 'local',
        summary: 'scripts/exec-adapters.mjs is the one implemented adapter: read, validate, dry-run, capture the file, apply ' +
          'one exact element rewrite, read it back, verify and roll back — a controlled working copy on this machine only.',
        chips: [
          chip(implemented.length + ' implemented adapter'),
          chip(planned.length + ' planned boundary'),
          chip('4 change kinds')
        ],
        facts: [
          'No CMS write connector exists: WordPress, WooCommerce, Shopify and Magento are declared boundaries with no code.',
          'No credential is held anywhere: the adapter edits files in a local directory it checks for containment.'
        ]
      },
      {
        id: 'impl-verification',
        name: 'Verification and rollback',
        maturity: 'local',
        summary: 'After a change the site is crawled again and every check runs again: the issue must be resolved, no other ' +
          'URL may have changed and no new check may fail. A rollback restores the captured file and is verified by the ' +
          'finding coming back.',
        chips: [
          chip(summary.verified + ' verified change'),
          chip(summary.rolledBack + ' verified rollback'),
          chip('an incomplete crawl is not a success')
        ],
        facts: [
          'A verification that could not run, or ran on a truncated crawl, is recorded as incomplete, never as a success.',
          'Resolving the technical issue is not a claim about ranking, traffic or revenue: measurement is Milestone 12.'
        ]
      },
      {
        id: 'impl-history',
        name: 'Persistent change history',
        maturity: 'local',
        summary: 'The private SQLite store holds proposals, every version, approvals, execution attempts, pre-change ' +
          'snapshots, post-change observations, verifications, rollbacks and the event trace.',
        chips: [
          chip('audit/smc-audit.sqlite · gitignored'),
          chip('control bridge 127.0.0.1:8790')
        ],
        facts: [
          'A captured snapshot is shown by file and hash only; its content stays in the private store.',
          'The public Pages dashboard shows the synthetic demonstration record and never calls the control bridge.'
        ],
        links: [{ label: 'Open the Website Audits view', href: '#/website-audits' }]
      }
    ]
  };
}

function buildStages(now) {
  return [
    inputsStage(now),
    intakeStage(),
    knowledgeBaseStage(),
    evidenceStage(),
    chainStage(),
    modulesStage(),
    portfolioStage(),
    auditStage(),
    implementationStage(),
    experimentsStage(),
    feedbackStage()
  ];
}

// ---- markup -----------------------------------------------------------------------------------

function safeNodeTotals() {
  try {
    return totals();
  } catch {
    return { total: 0, confirmed: 0, suspected: 0 };
  }
}

function maturityCounts(modules) {
  const counts = { live: 0, local: 0, paused: 0, planned: 0 };
  modules.forEach((module) => { counts[module.maturity] = (counts[module.maturity] || 0) + 1; });
  return counts;
}

function moduleMarkup(module) {
  const maturity = MATURITY[module.maturity] || MATURITY.planned;
  const open = openModules.has(module.id);
  const bodyId = 'arch-body-' + module.id;
  const chips = (module.chips || []).join('');
  const facts = (module.facts || []).length
    ? '<ul class="arch-facts">' + module.facts.map((fact) => '<li>' + esc(fact) + '</li>').join('') + '</ul>'
    : '';
  const rows = (module.rows || []).length
    ? '<ul class="arch-rows">' + module.rows.map((row) => {
      const main = '<span class="arch-row-main">' + esc(row.main) + '</span>';
      const meta = row.meta ? '<span class="arch-row-meta">' + esc(row.meta) + '</span>' : '';
      return '<li class="arch-row">' + (row.href
        ? '<a class="arch-row-link" href="' + esc(row.href) + '">' + main + meta + '</a>'
        : '<span class="arch-row-plain">' + main + meta + '</span>') + '</li>';
    }).join('') + '</ul>'
    : '';
  const links = (module.links || []).length
    ? '<div class="arch-module-links">' + module.links.map((link) =>
      '<a class="arch-link" href="' + esc(link.href) + '">' + esc(link.label) + '</a>').join('') + '</div>'
    : '';
  const detail = facts + rows + links;
  return '<article class="arch-module is-' + esc(module.maturity) + '" data-module-id="' + esc(module.id) +
    '" data-maturity="' + esc(module.maturity) + '">' +
    '<button class="arch-module-head" type="button" data-arch-toggle aria-expanded="' + (open ? 'true' : 'false') +
      '" aria-controls="' + esc(bodyId) + '">' +
      '<span class="arch-dot" aria-hidden="true"></span>' +
      '<span class="arch-module-name">' + esc(module.name) + '</span>' +
      '<span class="badge ' + maturity.badge + ' arch-maturity">' + esc(maturity.label) + '</span>' +
      '<span class="arch-caret" aria-hidden="true"></span>' +
    '</button>' +
    (module.summary ? '<p class="arch-module-summary">' + esc(module.summary) + '</p>' : '') +
    (chips ? '<div class="arch-module-chips">' + chips + '</div>' : '') +
    '<div class="arch-module-body" id="' + esc(bodyId) + '"' + (open ? '' : ' hidden') + '>' +
      (detail || '<p class="arch-module-empty">Nothing further is recorded for this module yet.</p>') +
    '</div>' +
  '</article>';
}

function stageMarkup(stage, index) {
  const modules = stage.modules || [];
  const operational = modules.filter((module) => OPERATIONAL.has(module.maturity)).length;
  const idle = modules.length - operational;
  const meta = modules.length + ' ' + plural(modules.length, 'module') + ' · ' + operational + ' running' +
    (idle ? ' · ' + idle + ' not running' : '');
  return '<section class="arch-stage" data-stage="' + esc(stage.id) + '" data-operational="' +
    (operational > 0 ? '1' : '0') + '">' +
    '<header class="arch-stage-head">' +
      '<span class="arch-stage-index" aria-hidden="true">' + String(index + 1).padStart(2, '0') + '</span>' +
      '<div class="arch-stage-title">' +
        '<h3>' + esc(stage.label) + '</h3>' +
        '<p class="arch-stage-note">' + esc(stage.note) + '</p>' +
      '</div>' +
      '<span class="arch-stage-meta">' + esc(meta) + '</span>' +
    '</header>' +
    '<div class="arch-modules">' +
      '<svg class="arch-links" aria-hidden="true" focusable="false"></svg>' +
      '<div class="arch-module-list">' + modules.map(moduleMarkup).join('') + '</div>' +
    '</div>' +
  '</section>';
}

const LEGEND_TEXT = {
  live: 'runs in this dashboard from committed data',
  local: 'runs on the owner\'s machine; the public site cannot reach it',
  paused: 'built and deliberately not running',
  planned: 'not built yet'
};

function headerMarkup(stages) {
  const now = new Date();
  const digest = healthDigest(state.registry.sources || [], now);
  const evidence = evidenceSummary();
  const nodes = safeNodeTotals();
  const modules = stages.reduce((acc, stage) => acc.concat(stage.modules || []), []);
  const counts = maturityCounts(modules);
  const legend = ['live', 'local', 'paused', 'planned'].map((key) =>
    '<li class="arch-legend-item is-' + key + '">' +
      badge(counts[key] + ' ' + MATURITY[key].label, MATURITY[key].badge) +
      '<span class="arch-legend-text">' + esc(LEGEND_TEXT[key]) + '</span>' +
    '</li>').join('');
  const digestChips = [
    chip(digest.total + ' registered ' + plural(digest.total, 'source') + ' · ' + digest.connected + ' connected'),
    chip(evidence.total + ' evidence ' + plural(evidence.total, 'record') + ' · ' + evidence.primary + ' primary checked'),
    chip(nodes.total + ' research ' + plural(nodes.total, 'node') + ' · ' + nodes.confirmed + ' confirmed'),
    state.researchProgress && state.researchProgress.updated
      ? chip('progress ledger derived ' + state.researchProgress.updated)
      : chip('no progress ledger loaded')
  ].join('');
  return '<section class="panel arch-intro">' +
    '<p class="arch-eyebrow">Platform architecture</p>' +
    '<h2 class="arch-title">Search Marketing Engine</h2>' +
    '<p class="arch-lede">What the platform is made of, in the order a signal travels through it: the research inputs, the ' +
      'private intake, the local Knowledge Base, evidence validation, the Search Marketing Chain that holds the ' +
      'priority-ordered optimisation logic, the optimisation modules, the website portfolio, the experiment register and ' +
      'the performance feedback that will close the loop.</p>' +
    '<p class="arch-lede arch-lede-quiet">Every layer is labelled from what actually backs it in this build. A planned or ' +
      'paused layer shows no counts and no moving connection, so nothing on this map can suggest that an unimplemented ' +
      'part of the platform is running.</p>' +
    '<ul class="arch-legend">' + legend + '</ul>' +
    '<div class="arch-digest">' + digestChips + '</div>' +
    '<div class="arch-tools">' +
      '<button class="btn arch-tool" type="button" data-arch-all="expand">Expand all</button>' +
      '<button class="btn arch-tool" type="button" data-arch-all="collapse">Collapse all</button>' +
      '<span class="arch-tool-note">' + modules.length + ' ' + plural(modules.length, 'module') + ' across ' +
        stages.length + ' ' + plural(stages.length, 'layer') + '</span>' +
    '</div>' +
  '</section>';
}

// ---- illuminated connectors -------------------------------------------------------------------
//
// Each layer has one rail in the left gutter. A module taps off the rail at its own heading, and the
// travelling light is drawn only where a module is actually running: the flow enters a live module
// and continues down the rail to the next running one, so a planned or paused module has a plain
// static branch and no moving light. Geometry is measured after layout and on resize, the way
// chain-view.js anchors its connectors.

const RAIL_X = 12;
const GUTTER = 46;

function drawLinks(root) {
  if (!root || !root.isConnected) return;
  root.querySelectorAll('.arch-stage').forEach((stageEl) => {
    const svg = stageEl.querySelector('.arch-links');
    const body = stageEl.querySelector('.arch-modules');
    if (!svg || !body) return;
    const cards = Array.from(body.querySelectorAll('.arch-module'));
    const base = body.getBoundingClientRect();
    const height = Math.max(1, Math.round(base.height));
    svg.setAttribute('width', String(GUTTER));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', '0 0 ' + GUTTER + ' ' + height);
    if (!cards.length) {
      svg.innerHTML = '';
      return;
    }
    const tips = cards.map((card) => {
      const rect = card.getBoundingClientRect();
      return {
        y: Math.max(6, Math.round(rect.top - base.top + Math.min(21, rect.height / 2))),
        running: OPERATIONAL.has(card.getAttribute('data-maturity'))
      };
    });
    const parts = [];
    parts.push('<path class="arch-rail" d="M' + RAIL_X + ' ' + tips[0].y + ' L' + RAIL_X + ' ' +
      tips[tips.length - 1].y + '"/>');
    tips.forEach((tip, index) => {
      if (!tip.running) return;
      const next = tips[index + 1];
      parts.push('<circle class="arch-node" cx="' + RAIL_X + '" cy="' + tip.y + '" r="3.2"/>');
      parts.push('<path class="arch-stub" d="M' + RAIL_X + ' ' + tip.y + ' H' + (GUTTER - 2) + '"/>');
      parts.push('<path class="arch-flow arch-stub-flow" d="M' + RAIL_X + ' ' + tip.y + ' H' + (GUTTER - 2) + '"/>');
      if (next && next.running) {
        parts.push('<path class="arch-flow arch-rail-flow" d="M' + RAIL_X + ' ' + (tip.y + 5) + ' L' + RAIL_X + ' ' +
          (next.y - 5) + '"/>');
      }
    });
    svg.innerHTML = parts.join('');
  });
}

function scheduleLinks(root) {
  if (frame) window.cancelAnimationFrame(frame);
  frame = window.requestAnimationFrame(() => {
    frame = 0;
    drawLinks(root);
  });
}

// ---- view ------------------------------------------------------------------------------------

export function renderArchitectureView(container) {
  destroyArchitectureView();
  if (!container) return null;
  const stages = buildStages(new Date());
  container.innerHTML = '<div class="arch-view">' + headerMarkup(stages) +
    '<div class="arch-stages">' + stages.map(stageMarkup).join('') + '</div>' +
    '</div>';
  const root = container.querySelector('.arch-view');
  const onClick = (event) => {
    const toggle = event.target.closest('[data-arch-toggle]');
    if (toggle) {
      const card = toggle.closest('.arch-module');
      const body = card ? card.querySelector('.arch-module-body') : null;
      if (!card || !body) return;
      const id = card.getAttribute('data-module-id');
      const next = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', next ? 'true' : 'false');
      body.hidden = !next;
      if (next) openModules.add(id);
      else openModules.delete(id);
      scheduleLinks(root);
      return;
    }
    const all = event.target.closest('[data-arch-all]');
    if (!all) return;
    const expand = all.getAttribute('data-arch-all') === 'expand';
    root.querySelectorAll('.arch-module').forEach((card) => {
      const id = card.getAttribute('data-module-id');
      const toggle = card.querySelector('[data-arch-toggle]');
      const body = card.querySelector('.arch-module-body');
      if (toggle) toggle.setAttribute('aria-expanded', expand ? 'true' : 'false');
      if (body) body.hidden = !expand;
      if (expand) openModules.add(id);
      else openModules.delete(id);
    });
    scheduleLinks(root);
  };
  root.addEventListener('click', onClick);
  controller = { root, onClick };
  scheduleLinks(root);
  if (typeof window.ResizeObserver === 'function') {
    resizeObserver = new window.ResizeObserver(() => scheduleLinks(root));
    resizeObserver.observe(root);
  }
  return root;
}

export function destroyArchitectureView() {
  if (controller) {
    controller.root.removeEventListener('click', controller.onClick);
    controller = null;
  }
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (frame) {
    window.cancelAnimationFrame(frame);
    frame = 0;
  }
}
