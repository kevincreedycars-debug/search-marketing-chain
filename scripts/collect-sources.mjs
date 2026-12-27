#!/usr/bin/env node
// scripts/collect-sources.mjs
//
// Collects the automated sources declared in data/research/sources.json into the
// repository files named by each repository's recordsFile, then writes the measured
// connection status back to the registry.
//
// Rules enforced here rather than only documented:
//   * robots.txt is fetched and obeyed for every host before any path is requested;
//   * nothing is requested from a path robots.txt disallows (patents.google.com/xhr/query);
//   * a source is marked "connected" only after a successful fetch that produced records;
//   * reviewStatus, nodeIds and firstSeen of an existing record are never overwritten;
//   * only plain HTTPS GET is used: no credentials, no paid service, no dependency;
//   * a source is only requested when its own collectionFrequency says it is due, unless
//     --force or --only names it (M5.1);
//   * every run appends one entry to data/research/collection-status.json, so the
//     dashboard can show the latest collection, its failures and its per-source health.
//
// Usage: node scripts/collect-sources.mjs [--dry] [--force] [--only=<sourceId>]
//
// Environment (set by .github/workflows/collect-sources.yml, optional locally):
//   SMC_TRIGGER    schedule | workflow_dispatch | local (default)
//   SMC_RUN_URL    link to the workflow run that produced the collection

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The due-gate and the frequency table live in assets/js/research-health.js so the collector and
// the dashboard cannot disagree about when a source is due (M5.5). One definition, imported here.
const health = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'js', 'research-health.js')).href);
const { FREQUENCY_HOURS, isDue } = health;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const REGISTRY = 'data/research/sources.json';
const STATUS_FILE = 'data/research/collection-status.json';

const ARGS = process.argv.slice(2);
const ONLY_ARG = ARGS.find((a) => a.startsWith('--only='));
const ONLY = ONLY_ARG ? ONLY_ARG.slice('--only='.length) : null;
const DRY = ARGS.includes('--dry');
const FORCE = ARGS.includes('--force');
const TRIGGER = collapseEnv('SMC_TRIGGER') || 'local';
const WORKFLOW_RUN_URL = collapseEnv('SMC_RUN_URL') || null;

function collapseEnv(name) {
  const value = process.env[name];
  return typeof value === 'string' && value.trim() ? value.trim() : '';
}

const NOW = new Date();
const TODAY = NOW.toISOString().slice(0, 10);
const ISO_NOW = NOW.toISOString().replace(/\.\d+Z$/, 'Z');
const RUN_ID = 'run-' + ISO_NOW.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

const USER_AGENT =
  'SearchMarketingChainBot/1.0 (+https://github.com/kevincreedycars-debug/search-marketing-chain)';
const FETCH_TIMEOUT_MS = 30000;
// The 94-page Google Patents batch on 2026-12-27 answered only 52 pages at 900 ms and kept four
// HTTP 429 samples, so the wait between requests is longer by default and can be raised for a
// single run with SMC_POLITE_DELAY_MS without editing the code.
const POLITE_DELAY_OVERRIDE = Number(collapseEnv('SMC_POLITE_DELAY_MS'));
const POLITE_DELAY_MS = POLITE_DELAY_OVERRIDE > 0 ? POLITE_DELAY_OVERRIDE : 2500;
const MAX_ERRORS = 4;
const MAX_RUNS = 30;
const MAX_REVISIONS = 3;

// How long a source waits between attempts is declared once in assets/js/research-health.js
// (FREQUENCY_HOURS, imported above): "continuous" is floored at six hours so a scheduled run
// cannot hammer a feed.

// Limitation stated once per record kind in the repository file, so a claim is never
// stored without the sentence that says what it cannot prove.
const KIND_LIMITS = {
  incident:
    'The dashboard names the affected product and states that an incident occurred. It does not name the ranking system involved, the cause or the size of the effect.',
  'documentation-update':
    "Google reports that its documentation changed, in Google's own words. The linked page is the primary source to read; the feed summary does not say which ranking system is affected.",
  'blog-post':
    "A Google blog post announces a change and Google's rationale. It is the company's own account, not an independent test of the effect.",
  'leak-report':
    "Secondary reporting about leaked internal documentation. Every field name or attribute quoted is the reporter's account and stays a scoped, suspected claim until a primary document is available.",
  patent:
    'A patent describes a mechanism its applicant chose to claim. It does not show that the mechanism was deployed, that it still exists or how much weight it would carry.',
  'court-filing':
    "A filing is a party's position and an opinion is a court's finding. The record states that the document exists, what it is called and when it was filed; it does not interpret it.",
  'trial-exhibit':
    'An exhibit is a party submission listed by the Department of Justice. Its presence in the index says nothing about whether the court accepted its contents, and the exhibit itself is not read.',
  paper:
    "A paper reports its authors' method and result on their data. It is not a description of any production search or answer system.",
  'industry-post':
    "An industry publication reports what it, or its sources, observed or were told. It is commentary and second-hand reporting, not a primary source for how a search system works, and the article itself has to be read before any claim in it is trusted.",
  task: 'A research task records what is not yet known. It carries no evidential weight on its own.',
};

// ---------------------------------------------------------------- utilities

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/^\uFEFF/, ''));
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

function writeJson(rel, data) {
  const abs = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const collapse = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

function truncate(value, max) {
  const text = collapse(value);
  if (text.length <= max) return text;
  return text.slice(0, max - 1).replace(/[\s,;:.\-–—]+$/, '') + '…';
}

function slugify(value, max = 60) {
  const slug = String(value ?? '')
    .toLowerCase()
    .replace(/&[a-z]+;|&#\d+;/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (slug.length <= max) return slug;
  const cut = slug.slice(0, max);
  // Do not leave half a word at the end of an identifier.
  const whole = slug[max] === '-' ? cut : cut.replace(/-[^-]*$/, '');
  return (whole || cut).replace(/-+$/g, '');
}

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', colon: ':',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', mdash: '—', ndash: '–',
  middot: '·', bull: '•', copy: '©', reg: '®', trade: '™', deg: '°', eacute: 'é',
};

function decodeEntities(value) {
  return String(value ?? '').replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]*);/gi, (match, body) => {
    if (body[0] === '#') {
      const code =
        body[1].toLowerCase() === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    const named = NAMED_ENTITIES[body.toLowerCase()];
    return named === undefined ? match : named;
  });
}

function stripHtml(html) {
  const text = String(html ?? '')
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|td|th|section|blockquote)>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '');
  return collapse(decodeEntities(text));
}

function xmlBlocks(xml, tag) {
  const out = [];
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi');
  let match;
  while ((match = re.exec(xml))) out.push(match[1]);
  return out;
}

function xmlText(block, tag) {
  const match = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i').exec(block);
  return match ? match[1] : '';
}

// A feed field is either a CDATA block carrying HTML or entity-escaped HTML.
function fieldToHtml(raw) {
  const text = String(raw ?? '').trim();
  const cdata = /^<!\[CDATA\[([\s\S]*?)\]\]>$/.exec(text);
  return cdata ? cdata[1] : decodeEntities(text);
}

const MONTHS = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
};

function isoDay(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

// Dates printed by a publisher ("October 19, 2023") are read as calendar dates at noon UTC
// so no timezone shift can move the day.
function dayFromTextDate(text) {
  const match = /\b([A-Z][a-z]+)\s+(\d{1,2}),\s*(\d{4})\b/.exec(String(text ?? ''));
  if (!match) return null;
  const month = MONTHS[match[1].toLowerCase()];
  if (month === undefined) return null;
  const day = new Date(Date.UTC(Number(match[3]), month, Number(match[2]), 12));
  return Number.isNaN(day.getTime()) ? null : day.toISOString().slice(0, 10);
}

function uniqueId(base, taken) {
  if (!taken.has(base)) {
    taken.add(base);
    return base;
  }
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  taken.add(`${base}-${n}`);
  return `${base}-${n}`;
}

function makeRecord(parts) {
  return {
    id: parts.id,
    repository: parts.repository,
    kind: parts.kind,
    sourceId: parts.sourceId,
    title: parts.title,
    summary: parts.summary || '',
    url: parts.url,
    publishedAt: parts.publishedAt || null,
    provenance: parts.provenance || 'auto-collected',
    reviewStatus: 'unreviewed',
    nodeIds: [],
    details: parts.details || {},
    firstSeen: TODAY,
    lastSeen: TODAY,
  };
}

// ---------------------------------------------------------------- schedule

// isDue() and FREQUENCY_HOURS come from assets/js/research-health.js (imported at the top), so
// the collector and the dashboard apply the same due-gate. Sources declared "manual" or "none"
// are never fetched on a schedule.

// ---------------------------------------------------------------- http + robots

async function getText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'User-Agent': USER_AGENT, Accept: '*/*' },
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, url: res.url || url, text };
  } catch (error) {
    const message =
      error && error.name === 'AbortError'
        ? `timed out after ${FETCH_TIMEOUT_MS} ms`
        : String((error && error.message) || error);
    return { ok: false, status: 0, url, text: '', error: message };
  } finally {
    clearTimeout(timer);
  }
}

function parseRobots(text) {
  const groups = [];
  let current = null;
  let previousWasAgent = false;
  for (const rawLine of String(text).split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    const sep = line.indexOf(':');
    if (sep < 0) continue;
    const key = line.slice(0, sep).trim().toLowerCase();
    const value = line.slice(sep + 1).trim();
    if (key === 'user-agent') {
      if (!current || !previousWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      previousWasAgent = true;
      continue;
    }
    previousWasAgent = false;
    if (key === 'allow' || key === 'disallow') {
      if (!current) {
        current = { agents: ['*'], rules: [] };
        groups.push(current);
      }
      current.rules.push({ allow: key === 'allow', path: value });
    }
  }
  return groups;
}

function robotsPatternToRegex(pattern) {
  const anchored = pattern.endsWith('$');
  const body = pattern
    .replace(/\$$/, '')
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp('^' + body + (anchored ? '$' : ''));
}

// Longest matching rule wins; a tie between allow and disallow resolves to allow.
function robotsVerdict(groups, url) {
  const target = new URL(url).pathname + new URL(url).search;
  let best = null;
  for (const group of groups) {
    const applies = group.agents.some((agent) => agent === '*' || agent.includes('searchmarketingchainbot'));
    if (!applies) continue;
    for (const rule of group.rules) {
      if (!rule.path) continue; // "Disallow:" with no path allows everything
      if (!robotsPatternToRegex(rule.path).test(target)) continue;
      const length = rule.path.replace(/[*$]/g, '').length;
      if (!best || length > best.length || (length === best.length && rule.allow)) {
        best = { allow: rule.allow, path: rule.path, length };
      }
    }
  }
  return best ? { allowed: best.allow, rule: best.path } : { allowed: true, rule: null };
}

const robotsCache = new Map();

async function robotsFor(origin) {
  if (robotsCache.has(origin)) return robotsCache.get(origin);
  const res = await getText(origin + '/robots.txt');
  const parsed = res.ok
    ? { unavailable: false, groups: parseRobots(res.text), status: res.status }
    : { unavailable: true, groups: [], status: res.status, error: res.error || `HTTP ${res.status}` };
  robotsCache.set(origin, parsed);
  return parsed;
}

// Every request the collector makes goes through here, so robots.txt is never optional.
async function guardedGet(url) {
  const origin = new URL(url).origin;
  const robots = await robotsFor(origin);
  if (!robots.unavailable) {
    const verdict = robotsVerdict(robots.groups, url);
    if (!verdict.allowed) return { blocked: true, rule: verdict.rule, robots };
  }
  const res = await getText(url);
  return { blocked: false, robots, res };
}

const httpProblem = (res) =>
  res.status ? `HTTP ${res.status}${res.error ? ` (${res.error})` : ''}` : `request failed (${res.error || 'no detail'})`;

// ---------------------------------------------------------------- parsers

const blockedResult = (url, rule) => ({
  blocked: true,
  robotsPolicy: 'disallowed',
  errors: [`robots.txt disallows ${url} (rule: ${rule})`],
});

// Google Search Status Dashboard: the published incident feed.
async function googleStatusIncidents(source) {
  const gate = await guardedGet(source.url);
  if (gate.blocked) return blockedResult(source.url, gate.rule);
  if (!gate.res.ok) return { errors: [`${httpProblem(gate.res)} fetching the incident feed`] };

  let feed;
  try {
    feed = JSON.parse(gate.res.text);
  } catch {
    return { errors: ['the incident feed did not return valid JSON'] };
  }
  const list = Array.isArray(feed) ? feed : Array.isArray(feed.incidents) ? feed.incidents : [];
  const taken = new Set();

  const records = list
    .filter((incident) => incident && incident.id)
    .map((incident) => {
      const updates = Array.isArray(incident.updates) ? incident.updates : [];
      const timeline = updates
        .map((update) => ({
          when: update.when || null,
          status: update.status || null,
          text: collapse(update.text || ''),
        }))
        .filter((update) => update.text)
        .sort((a, b) => String(a.when || '').localeCompare(String(b.when || '')));
      const latest = incident.most_recent_update || timeline[timeline.length - 1] || {};
      const products = (Array.isArray(incident.affected_products) ? incident.affected_products : [])
        .map((product) => collapse(product && product.title))
        .filter(Boolean);

      return makeRecord({
        id: uniqueId('alu-' + String(incident.id).toLowerCase(), taken),
        repository: source.repository,
        kind: 'incident',
        sourceId: source.id,
        title: collapse(incident.external_desc) || `${incident.service_name || 'Search'} incident ${incident.number || incident.id}`,
        summary: truncate(latest.text || timeline[0]?.text || '', 600),
        url: incident.uri ? `https://status.search.google.com/${String(incident.uri).replace(/^\//, '')}` : source.homepage,
        publishedAt: isoDay(incident.created) || isoDay(incident.begin),
        details: {
          incidentId: incident.id,
          incidentNumber: incident.number ?? null,
          serviceName: incident.service_name ?? null,
          serviceKey: incident.service_key ?? null,
          statusImpact: incident.status_impact ?? null,
          severity: incident.severity ?? null,
          affectedProducts: products,
          beganAt: incident.begin ?? null,
          createdAt: incident.created ?? null,
          modifiedAt: incident.modified ?? null,
          latestStatus: latest.status ?? null,
          timeline,
        },
      });
    });

  return {
    ok: records.length > 0,
    records,
    robotsPolicy: 'allowed',
    errors: records.length ? [] : ['the feed parsed but contained no incidents'],
  };
}

function feedChannelTitle(xml) {
  const channel = /<channel\b[^>]*>([\s\S]*?)<\/channel>/i.exec(xml);
  return collapse(stripHtml(fieldToHtml(xmlText(channel ? channel[1] : xml, 'title'))));
}

function feedLink(block) {
  return collapse(decodeEntities(fieldToHtml(xmlText(block, 'link'))))
    .replace(/^<!\[CDATA\[|\]\]>$/g, '')
    .trim();
}

// Google Search Central documentation updates feed (RSS, one item per documented change).
async function googleDocsUpdatesRss(source) {
  const gate = await guardedGet(source.url);
  if (gate.blocked) return blockedResult(source.url, gate.rule);
  if (!gate.res.ok) return { errors: [`${httpProblem(gate.res)} fetching the documentation updates feed`] };

  const xml = gate.res.text;
  const channelTitle = feedChannelTitle(xml);
  const taken = new Set();

  const records = xmlBlocks(xml, 'item')
    .map((block) => {
      const title = collapse(stripHtml(fieldToHtml(xmlText(block, 'title'))));
      const link = feedLink(block);
      if (!title || !link) return null;
      const anchor = link.includes('#') ? link.slice(link.indexOf('#') + 1) : '';
      const publishedRaw = collapse(xmlText(block, 'pubDate'));
      const idBody = [slugify(anchor, 20), slugify(title, 44)].filter(Boolean).join('-');
      return makeRecord({
        id: uniqueId('gdoc-' + (idBody || slugify(link, 52)), taken),
        repository: source.repository,
        kind: 'documentation-update',
        sourceId: source.id,
        title,
        summary: truncate(stripHtml(fieldToHtml(xmlText(block, 'description'))), 600),
        url: link,
        publishedAt: isoDay(publishedRaw),
        details: { anchor: anchor || null, feedTitle: channelTitle || null, publishedRaw: publishedRaw || null },
      });
    })
    .filter(Boolean);

  return {
    ok: records.length > 0,
    records,
    robotsPolicy: 'allowed',
    errors: records.length ? [] : ['the documentation feed parsed but contained no items'],
  };
}

// Google Search Central blog feed (RSS 2.0: description and content:encoded).
async function googleSearchBlogFeed(source) {
  const gate = await guardedGet(source.url);
  if (gate.blocked) return blockedResult(source.url, gate.rule);
  if (!gate.res.ok) return { errors: [`${httpProblem(gate.res)} fetching the blog feed`] };

  const xml = gate.res.text;
  const channelTitle = feedChannelTitle(xml);
  const taken = new Set();

  const records = xmlBlocks(xml, 'item')
    .map((block) => {
      const title = collapse(stripHtml(fieldToHtml(xmlText(block, 'title'))));
      const link = feedLink(block);
      if (!title || !link) return null;
      const body = xmlText(block, 'description') || xmlText(block, 'content:encoded');
      const publishedRaw = collapse(xmlText(block, 'pubDate'));
      const pathMatch = /\/blog\/(.+?)\/?$/.exec(new URL(link).pathname);
      const pathSlug = pathMatch ? slugify(pathMatch[1], 64) : '';
      return makeRecord({
        id: uniqueId('gdoc-' + (pathSlug || slugify(title, 56)), taken),
        repository: source.repository,
        kind: 'blog-post',
        sourceId: source.id,
        title,
        summary: truncate(stripHtml(fieldToHtml(body)), 600),
        url: link,
        publishedAt: isoDay(publishedRaw),
        details: {
          path: pathMatch ? pathMatch[1] : null,
          feedTitle: channelTitle || null,
          publishedRaw: publishedRaw || null,
        },
      });
    })
    .filter(Boolean);

  return {
    ok: records.length > 0,
    records,
    robotsPolicy: 'allowed',
    errors: records.length ? [] : ['the blog feed parsed but contained no items'],
  };
}

// Industry publications and vendor blogs (M5.2): each publication's own feed is read as RSS
// (item elements, including RSS 1.0 / RDF feeds that use plain link and dc:date fields) and
// every item is stored as a pointer to read: the publisher's headline, its own summary, the
// author and the date. A source may set `idPrefix` so ids stay unique across publishers.
async function industryFeed(source) {
  const gate = await guardedGet(source.url);
  if (gate.blocked) return blockedResult(source.url, gate.rule);
  if (!gate.res.ok) return { errors: [`${httpProblem(gate.res)} fetching the publication feed`] };

  const xml = gate.res.text;
  const channelTitle = feedChannelTitle(xml);
  const prefix = collapse(source.idPrefix) && slugify(source.idPrefix, 24) === collapse(source.idPrefix)
    ? source.idPrefix
    : 'ind';
  const taken = new Set();

  const records = xmlBlocks(xml, 'item')
    .map((block) => {
      const title = collapse(stripHtml(fieldToHtml(xmlText(block, 'title'))));
      const link = feedLink(block);
      if (!title || !/^https:\/\//i.test(link)) return null;
      const body = xmlText(block, 'description') || xmlText(block, 'content:encoded');
      const summary = truncate(stripHtml(fieldToHtml(body)), 600);
      const publishedRaw = collapse(xmlText(block, 'pubDate')) || collapse(xmlText(block, 'dc:date'));
      const author = collapse(
        stripHtml(fieldToHtml(xmlText(block, 'dc:creator') || xmlText(block, 'author')))
      );
      const categories = xmlBlocks(block, 'category')
        .map((category) => collapse(stripHtml(fieldToHtml(category))))
        .filter(Boolean);
      let path = link;
      try {
        path = new URL(link).pathname;
      } catch {
        /* keep the printed link */
      }
      return makeRecord({
        id: uniqueId(`${prefix}-${(slugify(path, 56) || slugify(title, 56))}`, taken),
        repository: source.repository,
        kind: source.recordKind || 'industry-post',
        sourceId: source.id,
        title: truncate(title, 240),
        summary:
          summary ||
          `${source.publisher || 'The publisher'} published this item and its feed carries no summary, so the article itself is the only text to read.`,
        url: link,
        publishedAt: isoDay(publishedRaw),
        details: {
          publisher: source.publisher || null,
          feedTitle: channelTitle || null,
          author: author || null,
          categories: [...new Set(categories)].slice(0, 4),
          publishedRaw: publishedRaw || null,
        },
      });
    })
    .filter(Boolean);

  return {
    ok: records.length > 0,
    records,
    robotsPolicy: 'allowed',
    errors: records.length ? [] : ['the publication feed parsed but contained no items'],
  };
}

function metaContents(html, scheme) {
  const out = [];
  const re = /<meta\b[^>]*>/gi;
  let match;
  while ((match = re.exec(html))) {
    const tag = match[0];
    if (!new RegExp(`scheme="${scheme}"`, 'i').test(tag)) continue;
    const content = /content="([^"]*)"/i.exec(tag);
    if (content) {
      const value = collapse(decodeEntities(content[1]));
      if (value && !out.includes(value)) out.push(value);
    }
  }
  return out;
}

function patentDay(html, prop) {
  const match = new RegExp(`itemprop="${prop}"[^>]*>([^<]*)<`, 'i').exec(html);
  return match ? (isoDay(collapse(decodeEntities(match[1]))) || dayFromTextDate(match[1])) : null;
}

function parsePatentPage(html, publicationNumber, url, source) {
  const titleMatch = /<meta\b[^>]*name="DC\.title"[^>]*content="([^"]*)"/i.exec(html);
  const title = titleMatch ? collapse(decodeEntities(titleMatch[1])) : '';
  if (!title) return null;

  const abstractMatch = /<section\b[^>]*itemprop="abstract"[^>]*>([\s\S]*?)<\/section>/i.exec(html);
  const abstractText = stripHtml(abstractMatch ? abstractMatch[1] : '').replace(/^Abstract\s+/i, '');

  // The claims section carries the printed heading ("Claims (20)"), the boilerplate line
  // ("What is claimed is:") and then the numbered claims.
  const claimsMatch = /<section\b[^>]*itemprop="claims"[^>]*>([\s\S]*?)<\/section>/i.exec(html);
  const claimsHtml = claimsMatch ? claimsMatch[1] : '';
  const claimsText = stripHtml(claimsHtml);
  const printedCount = /Claims\s*\((\d+)\)/i.exec(claimsText);
  const claimsBody = claimsText
    .replace(/^Claims\s*\(\d+\)\s*/i, '')
    .replace(/^(What is claimed(?: is)?:?|That which is claimed:?|We claim:?|I claim:?)\s*/i, '');
  const claimDivCount = (claimsHtml.match(/<div\b[^>]*>/gi) || []).filter((tag) =>
    (/\bclass="([^"]*)"/i.exec(tag)?.[1] || '').split(/\s+/).includes('claim')
  ).length;

  return makeRecord({
    id: 'gpat-' + slugify(publicationNumber, 32),
    repository: source.repository,
    kind: 'patent',
    sourceId: source.id,
    title: truncate(title, 240),
    summary: truncate(abstractText, 700),
    url,
    publishedAt: patentDay(html, 'publicationDate') || patentDay(html, 'priorityDate'),
    details: {
      publicationNumber,
      assignees: metaContents(html, 'assignee').slice(0, 6),
      inventors: metaContents(html, 'inventor').slice(0, 12),
      priorityDate: patentDay(html, 'priorityDate'),
      filingDate: patentDay(html, 'filingDate'),
      publicationDate: patentDay(html, 'publicationDate'),
      claimsCount: printedCount ? Number(printedCount[1]) : claimDivCount || null,
      firstClaim: truncate(claimsBody, 700),
      office: /^([A-Z]{2})/.exec(publicationNumber)?.[1] || null,
    },
  });
}

// The "Cited By" table on a patent document page lists every document that cites it, with
// the publication number, the date and the assignee as published. This is the only discovery
// route used: the site's own search endpoint is disallowed by robots.txt.
function patentForwardReferences(html) {
  const rows = [];
  const re = /<tr\b[^>]*itemprop="forwardReferences"[^>]*>([\s\S]*?)<\/tr>/gi;
  let match;
  while ((match = re.exec(html))) {
    const row = match[1];
    const publicationNumber = collapse(/itemprop="publicationNumber"[^>]*>([^<]*)</i.exec(row)?.[1] || '');
    if (!publicationNumber) continue;
    rows.push({
      publicationNumber,
      assignee: collapse(decodeEntities(/itemprop="assigneeOriginal"[^>]*>([^<]*)</i.exec(row)?.[1] || '')),
    });
  }
  return rows;
}

// Google Patents: the watch list is read one document page at a time, never through the
// site's disallowed search endpoint. Document pages are fetched with a polite delay.
//
// Discovery (M5.2): when the source declares a `discovery` block, the forward-reference rows
// that name the configured assignee are read as new watch entries, bounded by `maxWatch`, so
// the watch list grows from a citation trail inside a robots-permitted page.
async function patentDocuments(source) {
  const watch = Array.isArray(source.watch) ? source.watch : [];
  const pattern = source.documentUrlPattern || 'https://patents.google.com/patent/{publicationNumber}/en';
  const records = [];
  const errors = [];
  const pages = [];

  for (const publicationNumber of watch) {
    const url = pattern.replace('{publicationNumber}', encodeURIComponent(publicationNumber));
    const gate = await guardedGet(url);
    if (gate.blocked) return blockedResult(url, gate.rule);
    if (!gate.res.ok) {
      errors.push(`${httpProblem(gate.res)} for ${publicationNumber}`);
    } else {
      const record = parsePatentPage(gate.res.text, publicationNumber, url, source);
      if (record) {
        records.push(record);
        pages.push({ publicationNumber, html: gate.res.text });
      } else errors.push(`the document page for ${publicationNumber} did not carry a DC.title`);
    }
    await sleep(POLITE_DELAY_MS);
  }

  const discovery =
    source.discovery && typeof source.discovery === 'object' && source.discovery.relation === 'forwardReferences'
      ? source.discovery
      : null;
  if (discovery) {
    const filter = collapse(discovery.assigneeFilter).toLowerCase();
    const maxWatch = Number(discovery.maxWatch) > 0 ? Number(discovery.maxWatch) : watch.length;
    const known = new Set(watch);
    const candidates = [];
    for (const page of pages) {
      for (const row of patentForwardReferences(page.html)) {
        if (filter && !row.assignee.toLowerCase().includes(filter)) continue;
        if (known.has(row.publicationNumber)) continue;
        known.add(row.publicationNumber);
        candidates.push({ ...row, citedBy: page.publicationNumber });
      }
    }

    const added = [];
    for (const candidate of candidates) {
      if (watch.length >= maxWatch) break;
      const url = pattern.replace('{publicationNumber}', encodeURIComponent(candidate.publicationNumber));
      const gate = await guardedGet(url);
      if (gate.blocked) {
        errors.push(`robots.txt disallowed the discovered document ${candidate.publicationNumber}; it was not added to the watch list`);
        continue;
      }
      if (!gate.res.ok) {
        errors.push(`${httpProblem(gate.res)} for discovered patent ${candidate.publicationNumber}`);
        await sleep(POLITE_DELAY_MS);
        continue;
      }
      const record = parsePatentPage(gate.res.text, candidate.publicationNumber, url, source);
      if (!record) {
        errors.push(`the page for discovered patent ${candidate.publicationNumber} did not carry a DC.title`);
        await sleep(POLITE_DELAY_MS);
        continue;
      }
      // Provenance of the discovery: which watched document cites it and which assignee the
      // row printed. The watch entry keeps its publication number only, so the same id is
      // produced whether a number was watched by hand or discovered here.
      record.details.discoveredFrom = {
        publicationNumber: candidate.citedBy,
        relation: 'forwardReferences',
        citedByAssignee: candidate.assignee || null,
      };
      records.push(record);
      watch.push(candidate.publicationNumber);
      added.push(candidate.publicationNumber);
      await sleep(POLITE_DELAY_MS);
    }
    if (added.length) source.watch = watch;
  }

  return {
    ok: records.length > 0,
    records,
    robotsPolicy: 'allowed',
    errors,
  };
}

function absoluteUrl(href, base) {
  try {
    return new URL(decodeEntities(href), base).toString();
  } catch {
    return null;
  }
}

const isDocumentLink = (url) =>
  /\/atr\/media\/\d+\/(dl|download)/i.test(url) || /\.pdf($|\?)/i.test(url) || /\/sites\/default\/files\//i.test(url);

const DATE_TEXT = /\b([A-Z][a-z]+ \d{1,2}, \d{4})\b/;

// Department of Justice antitrust case page: every document link in the filing table,
// with the heading it appears under, its printed title and the date printed beside it.
async function dojCaseDocuments(source) {
  const gate = await guardedGet(source.url);
  if (gate.blocked) return blockedResult(source.url, gate.rule);
  if (!gate.res.ok) return { errors: [`${httpProblem(gate.res)} fetching the case page`] };

  const html = gate.res.text;
  // The same document is linked twice on the page: once in the filing table with its date
  // and section, once in a download widget without either. Identity is the URL without its
  // query string, so the listing that carries the date wins.
  const byUrl = new Map();
  let section = '';

  const re = /<h[2-6]\b[^>]*>([\s\S]*?)<\/h[2-6]>|<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = re.exec(html))) {
    if (match[1] !== undefined) {
      const heading = collapse(stripHtml(match[1]));
      if (heading) section = heading;
      continue;
    }
    const url = absoluteUrl(match[2], source.url);
    const rawText = collapse(stripHtml(match[3]));
    if (!url || !rawText || !isDocumentLink(url)) continue;

    const after = stripHtml(html.slice(re.lastIndex, re.lastIndex + 200));
    const dateMatch = DATE_TEXT.exec(rawText) || DATE_TEXT.exec(after);
    const dateText = dateMatch ? dateMatch[1] : null;
    const title = rawText
      .replace(/\s*\(\s*$/, '')
      .replace(new RegExp(`\\s*\\(?${dateText ? dateText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '@@'}\\)?\\s*$`), '')
      .trim();
    if (!title) continue;

    const mediaId = /\/atr\/media\/(\d+)\//.exec(url)?.[1] || null;
    const fileName = /\.pdf($|\?)/i.test(url) ? (url.split('/').pop() || '').split('?')[0] : null;
    const key = url.split('#')[0].split('?')[0];
    const candidate = {
      baseId: 'gcourt-doc-' + slugify(mediaId || fileName || title, 44),
      repository: source.repository,
      kind: 'court-filing',
      sourceId: source.id,
      title: truncate(title, 220),
      summary: section
        ? `Listed under "${section}" on the Antitrust Division case page.`
        : 'Listed on the Antitrust Division case page.',
      url,
      publishedAt: dateText ? dayFromTextDate(dateText) : null,
      details: { section: section || null, mediaId, fileName, dateText, linkText: rawText },
    };

    const previous = byUrl.get(key);
    if (!previous) {
      byUrl.set(key, candidate);
      continue;
    }
    const previousHasDate = Boolean(previous.publishedAt);
    const candidateHasDate = Boolean(candidate.publishedAt);
    const richer =
      (!previousHasDate && candidateHasDate) ||
      (previousHasDate === candidateHasDate && !previous.details.section && candidate.details.section);
    if (richer) byUrl.set(key, candidate);
  }

  const taken = new Set();
  const records = [...byUrl.values()].map((candidate) => {
    const { baseId, ...parts } = candidate;
    return makeRecord({ ...parts, id: uniqueId(baseId, taken) });
  });

  return {
    ok: records.length > 0,
    records,
    robotsPolicy: 'allowed',
    errors: records.length ? [] : ['the case page was fetched but no document links were found'],
  };
}

// Department of Justice trial exhibit index: one row per exhibit (identifier, description, date).
async function dojTrialExhibits(source) {
  const gate = await guardedGet(source.url);
  if (gate.blocked) return blockedResult(source.url, gate.rule);
  if (!gate.res.ok) return { errors: [`${httpProblem(gate.res)} fetching the exhibit index`] };

  const html = gate.res.text;
  const taken = new Set();
  const records = [];

  for (const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => cell[1]);
    if (cells.length < 3) continue;
    const link = /<a\b[^>]*href="([^"]+)"/i.exec(cells[0]) || /<a\b[^>]*href="([^"]+)"/i.exec(cells[1]);
    const url = link ? absoluteUrl(link[1], source.url) : null;
    const exhibitId = collapse(stripHtml(cells[0]));
    const description = collapse(stripHtml(cells[1]));
    const dateText = collapse(stripHtml(cells[2]));
    if (!url || !/^https?:/i.test(url)) continue;
    if (!exhibitId && !description) continue;

    records.push(
      makeRecord({
        id: uniqueId('gcourt-' + slugify(exhibitId || description, 40), taken),
        repository: source.repository,
        kind: 'trial-exhibit',
        sourceId: source.id,
        title: truncate(exhibitId && description ? `${exhibitId} — ${description}` : exhibitId || description, 220),
        summary: description
          ? `Listed in the Department of Justice exhibit index as "${description}". The index gives the exhibit number, that description and a link to the document; it does not summarise what the document says.`
          : 'Listed in the Department of Justice exhibit index without a description: the row carries the exhibit number, a listing date and a link to the document. The index does not summarise what the document says.',
        url,
        publishedAt: dayFromTextDate(dateText),
        details: {
          exhibitId: exhibitId || null,
          description: description || null,
          listedDate: dateText || null,
          linkKind: /\/atr\/media\/\d+\//i.test(url) ? 'media-download' : 'pdf',
        },
      })
    );
  }

  return {
    ok: records.length > 0,
    records,
    robotsPolicy: 'allowed',
    errors: records.length ? [] : ['the exhibit index was fetched but no exhibit rows were found'],
  };
}

function abstractFromInvertedIndex(index) {
  if (!index || typeof index !== 'object') return '';
  const pairs = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const position of positions || []) pairs.push([position, word]);
  }
  pairs.sort((a, b) => a[0] - b[0]);
  return pairs.map((pair) => pair[1]).join(' ');
}

const OPENALEX_SELECT = [
  'id', 'doi', 'display_name', 'publication_year', 'publication_date', 'type',
  'primary_location', 'authorships', 'cited_by_count', 'abstract_inverted_index', 'open_access',
].join(',');

// OpenAlex: a small standing list of queries against the public works search API.
async function openAlexWorks(source) {
  const queries = Array.isArray(source.queries) ? source.queries : [];
  const perQuery = Number(source.perQuery) > 0 ? Math.min(Number(source.perQuery), 25) : 8;
  const mailto = process.env.OPENALEX_MAILTO ? `&mailto=${encodeURIComponent(process.env.OPENALEX_MAILTO)}` : '';
  const taken = new Set();
  const records = [];
  const errors = [];

  for (const query of queries) {
    const url = `${source.url}?search=${encodeURIComponent(query)}&per_page=${perQuery}&select=${OPENALEX_SELECT}${mailto}`;
    const gate = await guardedGet(url);
    if (gate.blocked) return blockedResult(source.url, gate.rule);
    if (!gate.res.ok) {
      errors.push(`${httpProblem(gate.res)} for query "${query}"`);
      await sleep(POLITE_DELAY_MS);
      continue;
    }
    let payload;
    try {
      payload = JSON.parse(gate.res.text);
    } catch {
      errors.push(`query "${query}" did not return valid JSON`);
      continue;
    }
    for (const work of Array.isArray(payload.results) ? payload.results : []) {
      if (!work || !work.id) continue;
      const openAlexId = String(work.id).split('/').pop();
      const id = 'rpap-' + slugify(openAlexId, 32);
      if (taken.has(id)) continue;
      taken.add(id);
      const doi = work.doi ? String(work.doi).replace(/^https?:\/\/doi\.org\//i, '') : null;
      const authors = (Array.isArray(work.authorships) ? work.authorships : [])
        .map((authorship) => collapse(authorship && authorship.author && authorship.author.display_name))
        .filter(Boolean);
      const abstract = abstractFromInvertedIndex(work.abstract_inverted_index);
      records.push(
        makeRecord({
          id,
          repository: source.repository,
          kind: 'paper',
          sourceId: source.id,
          title: truncate(work.display_name || openAlexId, 240),
          summary: abstract
            ? truncate(abstract, 700)
            : 'OpenAlex indexes no abstract for this work. Its title, venue, authors and identifiers are recorded as returned; read the paper itself for the method and the result.',
          url:
            (doi && `https://doi.org/${doi}`) ||
            (work.open_access && work.open_access.oa_url) ||
            (work.primary_location && work.primary_location.landing_page_url) ||
            work.id,
          publishedAt: isoDay(work.publication_date),
          details: {
            openAlexId: work.id,
            doi,
            year: work.publication_year ?? null,
            venue: (work.primary_location && work.primary_location.source && work.primary_location.source.display_name) || null,
            authors: authors.slice(0, 8),
            authorCount: authors.length,
            type: work.type || null,
            citedByCount: work.cited_by_count ?? null,
            abstractAvailable: Boolean(abstract),
            query,
          },
        })
      );
    }
    await sleep(POLITE_DELAY_MS);
  }

  return {
    ok: records.length > 0,
    records,
    robotsPolicy: 'allowed',
    errors: records.length ? errors : errors.concat('no papers were returned for the configured queries'),
  };
}

// Access check for an endpoint that is declared but not collectable: reads robots.txt for
// the host and records the verdict without ever requesting the disallowed path.
async function robotsCheck(source) {
  const origin = new URL(source.url).origin;
  const robots = await robotsFor(origin);
  if (robots.unavailable) {
    return { checkOnly: true, robotsPolicy: 'unknown', errors: [`robots.txt on ${origin} could not be read (${robots.error})`] };
  }
  const verdict = robotsVerdict(robots.groups, source.url);
  const targetPath = new URL(source.url).pathname;
  if (verdict.allowed) {
    return {
      checkOnly: true,
      robotsPolicy: 'allowed',
      errors: [],
      note: `robots.txt now allows ${targetPath}: the registry needs an owner decision before this endpoint is collected`,
    };
  }
  return {
    checkOnly: true,
    blocked: true,
    robotsPolicy: 'disallowed',
    errors: [`robots.txt still disallows ${targetPath} (rule: ${verdict.rule}); the endpoint was not requested`],
  };
}

const PARSERS = {
  googleStatusIncidents,
  googleDocsUpdatesRss,
  googleSearchBlogFeed,
  industryFeed,
  patentDocuments,
  dojCaseDocuments,
  dojTrialExhibits,
  openAlexWorks,
  robotsCheck,
};

// ---------------------------------------------------------------- merge + write

function pushError(source, message) {
  const entry = `${TODAY}: ${collapse(message)}`;
  source.errors = Array.isArray(source.errors) ? source.errors : [];
  if (source.errors.includes(entry)) return;
  source.errors.unshift(entry);
  if (source.errors.length > MAX_ERRORS) source.errors.length = MAX_ERRORS;
}

// A record's identity is its id. Re-collection refreshes the collected facts but never
// overwrites what a person decided (reviewStatus, nodeIds) or when it was first seen.
//
// Revision detection (M5.1): when a collected fact differs from the stored one, the
// difference is appended to the record's "revisions" history (oldest dropped after
// MAX_REVISIONS), lastChanged is stamped and revisionCount is bumped. Nothing is
// deleted: an unpublished or corrected item keeps its id, its firstSeen and its history.
const COLLECTED_FACT_FIELDS = ['title', 'summary', 'url', 'publishedAt', 'kind', 'sourceId'];

function recordChanges(previous, record) {
  const changes = {};
  for (const key of COLLECTED_FACT_FIELDS) {
    const before = previous[key] === undefined ? null : previous[key];
    const after = record[key] === undefined ? null : record[key];
    if (JSON.stringify(before) === JSON.stringify(after)) continue;
    changes[key] = { from: shorten(before), to: shorten(after) };
  }
  const before = previous.details || {};
  const after = record.details || {};
  // Only keys the source reported this time are compared: a key that is simply absent from
  // the new record keeps its stored value, so it is not a revision.
  for (const key of Object.keys(after)) {
    if (JSON.stringify(before[key] ?? null) === JSON.stringify(after[key] ?? null)) continue;
    changes['details.' + key] = { from: shorten(before[key] ?? null), to: shorten(after[key] ?? null) };
  }
  return changes;
}

function shorten(value) {
  if (value === null || value === undefined) return null;
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return truncate(text, 160);
}

function mergeRecords(existing, incoming, today) {
  const stamp = today || TODAY;
  const byId = new Map((existing || []).map((record) => [record.id, record]));
  const addedIds = [];
  const revisedIds = [];
  let updated = 0;
  for (const record of incoming) {
    const previous = byId.get(record.id);
    if (!previous) {
      byId.set(record.id, record);
      addedIds.push(record.id);
      continue;
    }
    const changes = recordChanges(previous, record);
    const revised = Object.keys(changes).length > 0;
    const next = {
      ...previous,
      ...record,
      firstSeen: previous.firstSeen || record.firstSeen,
      lastSeen: stamp,
      reviewStatus: previous.reviewStatus || record.reviewStatus || 'unreviewed',
      nodeIds: Array.isArray(previous.nodeIds) && previous.nodeIds.length ? previous.nodeIds : record.nodeIds || [],
      details: { ...(previous.details || {}), ...(record.details || {}) },
    };
    if (revised) {
      const history = Array.isArray(previous.revisions) ? previous.revisions.slice() : [];
      history.push({ at: stamp, changes });
      next.revisions = history.slice(-MAX_REVISIONS);
      next.revisionCount = (Number(previous.revisionCount) || 0) + 1;
      next.lastChanged = stamp;
      revisedIds.push(record.id);
    } else if (previous.revisions) {
      next.revisions = previous.revisions;
    }
    if (JSON.stringify(next) !== JSON.stringify(previous)) updated += 1;
    byId.set(record.id, next);
  }
  return { records: [...byId.values()], added: addedIds.length, updated, addedIds, revisedIds };
}

const REVIEW_STATUSES = ['unreviewed', 'reviewed', 'promoted', 'excluded'];

function countRecords(records) {
  const counts = { total: records.length, unreviewed: 0, reviewed: 0, promoted: 0, excluded: 0, kinds: {} };
  for (const record of records) {
    const status = REVIEW_STATUSES.includes(record.reviewStatus) ? record.reviewStatus : 'unreviewed';
    counts[status] += 1;
    counts.kinds[record.kind] = (counts.kinds[record.kind] || 0) + 1;
  }
  return counts;
}

function writeRepository(repo, registry, collected) {
  if (!repo.recordsFile || repo.submission === 'owner') return null;
  const incoming = collected.filter((record) => record.repository === repo.id);
  const before = exists(repo.recordsFile) ? readJson(repo.recordsFile) : null;
  if (!incoming.length && before) {
    return {
      repo: repo.id,
      total: (before.records || []).length,
      added: 0,
      updated: 0,
      revised: 0,
      written: false,
      addedBySource: {},
      revisedBySource: {},
    };
  }

  const { records: merged, added, updated, addedIds, revisedIds } = mergeRecords(before ? before.records : [], incoming);
  // Which source produced each new or revised record, so the run summary can report
  // added and revised counts per source rather than only per repository.
  const sourceOf = new Map(incoming.map((record) => [record.id, record.sourceId]));
  const tally = (ids) => {
    const out = {};
    for (const id of ids) {
      const sourceId = sourceOf.get(id) || 'unknown';
      out[sourceId] = (out[sourceId] || 0) + 1;
    }
    return out;
  };
  const addedBySource = tally(addedIds);
  const revisedBySource = tally(revisedIds);
  const records = merged.sort(
    (a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')) || a.id.localeCompare(b.id)
  );
  const kinds = [...new Set(records.map((record) => record.kind))].sort();
  const kindLimitations = {};
  for (const kind of kinds) if (KIND_LIMITS[kind]) kindLimitations[kind] = KIND_LIMITS[kind];

  const doc = {
    version: 1,
    repository: repo.id,
    name: repo.name,
    prefix: repo.recordPrefix,
    recordKinds: repo.kinds,
    sourceIds: registry.sources.filter((source) => source.repository === repo.id).map((source) => source.id),
    updated: TODAY,
    collectedAt: ISO_NOW,
    counts: countRecords(records),
    kindLimitations,
    records,
  };

  const unchanged =
    before &&
    added === 0 &&
    updated === 0 &&
    JSON.stringify(before.sourceIds) === JSON.stringify(doc.sourceIds) &&
    JSON.stringify(before.recordKinds) === JSON.stringify(doc.recordKinds) &&
    JSON.stringify(before.kindLimitations) === JSON.stringify(doc.kindLimitations) &&
    JSON.stringify(before.counts) === JSON.stringify(doc.counts);

  if (unchanged) {
    return {
      repo: repo.id,
      total: records.length,
      added,
      updated,
      revised: revisedIds.length,
      written: false,
      addedBySource,
      revisedBySource,
    };
  }
  if (DRY) {
    return {
      repo: repo.id,
      total: records.length,
      added,
      updated,
      revised: revisedIds.length,
      written: false,
      dry: true,
      addedBySource,
      revisedBySource,
    };
  }
  writeJson(repo.recordsFile, doc);
  return {
    repo: repo.id,
    total: records.length,
    added,
    updated,
    revised: revisedIds.length,
    written: true,
    addedBySource,
    revisedBySource,
  };
}

// ---------------------------------------------------------------- main

async function main() {
  const registry = readJson(REGISTRY);
  const log = [];
  const collected = [];
  const sourceRuns = [];
  let attempted = 0;
  let checkOnlyCount = 0;
  let skippedNotDue = 0;
  let uncollectable = 0;

  if (ONLY && !registry.sources.some((source) => source.id === ONLY)) {
    console.error(`unknown source id: ${ONLY}`);
    process.exitCode = 1;
    return;
  }

  for (const source of registry.sources) {
    if (ONLY && source.id !== ONLY) continue;
    if (!source.parser) {
      uncollectable += 1;
      log.push(`skip    ${source.id} — ${source.connectionStatus}, no parser declared`);
      continue;
    }
    const parser = PARSERS[source.parser];
    if (!parser) {
      pushError(source, `no parser named "${source.parser}" exists in scripts/collect-sources.mjs`);
      log.push(`error   ${source.id} — unknown parser "${source.parser}"`);
      sourceRuns.push({ sourceId: source.id, outcome: 'error', message: `unknown parser "${source.parser}"` });
      continue;
    }
    if (!ONLY && !isDue(source, NOW, FORCE)) {
      skippedNotDue += 1;
      log.push(
        `skip    ${source.id} — not due (${source.collectionFrequency}, last attempted ${source.lastAttemptedCheck || 'never'})`
      );
      continue;
    }

    attempted += 1;
    const previouslyConnected = Boolean(source.lastSuccessfulCheck);
    source.lastAttemptedCheck = ISO_NOW;

    let result = {};
    try {
      result = (await parser(source)) || {};
    } catch (error) {
      result = { errors: [`collector error: ${(error && error.message) || error}`] };
    }
    const freshErrors = result.errors || [];
    for (const message of freshErrors) pushError(source, message);
    if (result.robotsPolicy) source.robotsPolicy = result.robotsPolicy;

    if (result.blocked) {
      source.connectionStatus = 'blocked';
    } else if (result.checkOnly) {
      // Access check only: the registry keeps describing why nothing is collected here.
    } else if ((result.records || []).length > 0) {
      source.connectionStatus = 'connected';
      source.lastSuccessfulCheck = ISO_NOW;
      source.discoveredRecords = result.records.length;
      if (!freshErrors.length) source.errors = (source.errors || []).filter((entry) => !entry.startsWith(`${TODAY}:`));
      collected.push(...result.records);
    } else {
      if (result.ok) pushError(source, 'the fetch succeeded but the parser produced no records');
      source.connectionStatus = previouslyConnected ? 'error' : 'disconnected';
    }

    // Per-source health written back to the registry: what the last run did, how many
    // records it produced and how many attempts in a row have now failed.
    if (result.checkOnly) {
      checkOnlyCount += 1;
      source.lastRunOutcome = 'check-only';
      sourceRuns.push({ sourceId: source.id, outcome: 'check-only', checkOnly: true, records: 0, message: result.note || null });
    } else {
      const connected = source.connectionStatus === 'connected';
      source.lastRunOutcome = source.connectionStatus;
      source.lastRunRecords = (result.records || []).length;
      source.consecutiveFailures = connected ? 0 : (Number(source.consecutiveFailures) || 0) + 1;
      sourceRuns.push({
        sourceId: source.id,
        outcome: source.connectionStatus,
        records: (result.records || []).length,
        message: connected ? null : (source.errors && source.errors[0]) || `connection status ${source.connectionStatus}`,
      });
    }

    if (result.note) log.push(`note    ${source.id} — ${result.note}`);
    log.push(
      `${(source.connectionStatus || 'unknown').padEnd(14)} ${source.id} — robots ${source.robotsPolicy}, ${(result.records || []).length} records`
    );
  }

  const writes = registry.repositories.map((repo) => writeRepository(repo, registry, collected)).filter(Boolean);
  const addedBySource = {};
  const revisedBySource = {};
  for (const write of writes) {
    for (const [sourceId, count] of Object.entries(write.addedBySource || {})) {
      addedBySource[sourceId] = (addedBySource[sourceId] || 0) + count;
    }
    for (const [sourceId, count] of Object.entries(write.revisedBySource || {})) {
      revisedBySource[sourceId] = (revisedBySource[sourceId] || 0) + count;
    }
  }
  for (const run of sourceRuns) {
    run.added = addedBySource[run.sourceId] || 0;
    run.revised = revisedBySource[run.sourceId] || 0;
  }

  const finishedAt = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const succeeded = sourceRuns.filter((run) => run.outcome === 'connected').length;
  const failures = sourceRuns
    .filter((run) => !run.checkOnly && run.outcome !== 'connected')
    .map((run) => ({ sourceId: run.sourceId, outcome: run.outcome, message: run.message || null }));
  const added = writes.reduce((sum, write) => sum + write.added, 0);
  const revised = writes.reduce((sum, write) => sum + write.revised, 0);

  const runEntry = {
    runId: RUN_ID,
    trigger: TRIGGER,
    partial: Boolean(ONLY),
    only: ONLY || null,
    startedAt: ISO_NOW,
    finishedAt,
    workflowRunUrl: WORKFLOW_RUN_URL,
    attempted,
    checkOnly: checkOnlyCount,
    skippedNotDue,
    succeeded,
    failed: attempted - succeeded - checkOnlyCount,
    added,
    revised,
    repositories: writes.map((write) => ({
      repository: write.repo,
      total: write.total,
      added: write.added,
      revised: write.revised,
      written: Boolean(write.written),
    })),
    failures,
  };

  const previousStatus = safeReadJson(STATUS_FILE);
  const previousRuns = previousStatus && Array.isArray(previousStatus.runs) ? previousStatus.runs : [];
  const storedRecords = registry.repositories.reduce((sum, repo) => {
    if (!repo.recordsFile || !exists(repo.recordsFile)) return sum;
    const doc = safeReadJson(repo.recordsFile);
    const total = doc && doc.counts && Number.isInteger(doc.counts.total) ? doc.counts.total : null;
    return sum + (total === null ? 0 : total);
  }, 0);

  const statusDoc = {
    version: 1,
    schema: 'smc.collection-status.v1',
    description:
      'One entry per collection run written by scripts/collect-sources.mjs. It records what was attempted, ' +
      'what was added or revised and what failed. Counts describe collection, not evidence: a collected ' +
      'record is an unreviewed pointer and changes no node status. `totals` is a snapshot of the newest run ' +
      'only (scope: newest-run); the current repository totals are computed from the records files.',
    updated: TODAY,
    collectedAt: ISO_NOW,
    runId: RUN_ID,
    trigger: TRIGGER,
    workflowRunUrl: WORKFLOW_RUN_URL,
    startedAt: ISO_NOW,
    finishedAt,
    lastSuccessAt: !ONLY && succeeded > 0 ? finishedAt : (previousStatus && previousStatus.lastSuccessAt) || null,
    // `totals` describes the newest run only. It is a historical snapshot (D-019): a record the
    // owner commits by hand afterwards (a paper, a task import) changes the repository totals
    // without changing this log, so the count is named `recordsAtRun` rather than `records`.
    totals: {
      scope: 'newest-run',
      runId: RUN_ID,
      note:
        'Counts describe the newest collection run only. They are a historical snapshot: a record committed by hand ' +
        'afterwards (an owner-authored paper, a task import) changes the repository totals without changing this log. ' +
        'Current repository totals are computed from the records files by scripts/validate-data.mjs and shown beside ' +
        'this log in the dashboard.',
      sources: registry.sources.length,
      automated: registry.sources.filter((source) => source.automated === true).length,
      attempted,
      checkOnly: checkOnlyCount,
      skippedNotDue,
      uncollectable,
      succeeded,
      failed: attempted - succeeded - checkOnlyCount,
      added,
      revised,
      recordsAtRun: storedRecords,
    },
    runs: [runEntry, ...previousRuns].slice(0, MAX_RUNS),
  };

  if (!DRY) {
    if (!ONLY && attempted > 0) registry.updated = TODAY;
    writeJson(REGISTRY, registry);
    writeJson(STATUS_FILE, statusDoc);
  }

  console.log(log.join('\n'));
  for (const write of writes) {
    const state = write.written ? 'wrote    ' : write.dry ? 'dry-run  ' : 'unchanged';
    console.log(
      `${state} ${write.repo}: ${write.total} records (+${write.added} new, ${write.revised} revised, ${write.updated} touched)`
    );
  }
  console.log(
    `run     ${RUN_ID} (${TRIGGER}): ${succeeded}/${attempted} sources connected, ${added} new, ${revised} revised, ` +
      `${failures.length} failed, ${skippedNotDue} not due`
  );
  for (const failure of failures) console.log(`failure ${failure.sourceId} — ${failure.message}`);
  if (DRY) console.log('dry run: the registry and the repository files were not written');
  console.log(`collect finished ${finishedAt}`);
  writeStepSummary(statusDoc, runEntry, log);
}

function safeReadJson(rel) {
  try {
    return exists(rel) ? readJson(rel) : null;
  } catch (error) {
    console.error(`${rel}: ${(error && error.message) || error}`);
    return null;
  }
}

// A short Markdown summary for the GitHub Actions job page, so a scheduled or manual run
// can be read without opening the data files.
function writeStepSummary(statusDoc, run, log) {
  if (!process.env.GITHUB_STEP_SUMMARY) return;
  const lines = [
    '## Search Marketing Chain collection ' + run.runId,
    '',
    `- trigger: ${run.trigger}${run.partial ? ' (single source: ' + run.only + ')' : ''}`,
    `- sources connected: ${run.succeeded} of ${run.attempted} attempted`,
    `- skipped (not due): ${run.skippedNotDue}`,
    `- new records: ${run.added}, revised records: ${run.revised}`,
    `- failed sources: ${run.failed}`,
    `- committed records in all repositories at this run: ${statusDoc.totals.recordsAtRun}`,
    '',
  ];
  if (run.failures.length) {
    lines.push('### Failures', '');
    for (const failure of run.failures) lines.push(`- \`${failure.sourceId}\` (${failure.outcome}) — ${failure.message}`);
    lines.push('');
  }
  lines.push('### Log', '', '```', ...log, '```', '');
  try {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n', 'utf8');
  } catch {
    /* the step summary is optional */
  }
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

// Exported so a test or a one-off check can call a single parser without running a collection.
export { PARSERS, main, isDue, mergeRecords, recordChanges, countRecords, FREQUENCY_HOURS };

