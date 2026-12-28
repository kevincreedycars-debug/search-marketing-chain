// crawl.mjs — M10: the local, read-only website crawler.
//
// This is the reader behind the int-crawl integration interface. It fetches public URLs over
// HTTP(S) with a declared user agent, obeys robots.txt, waits between requests, stays inside one
// host and stops at a page and depth limit. It reads the SERVER HTML: there is no JavaScript
// renderer here, so a page record carries `renderStatus: "not-rendered"` and every observation is
// labelled as raw HTML. Nothing is written to a website, no form is submitted, nothing behind a
// login is requested and no credential exists anywhere in this file.
//
// What one crawl produces is one plain-JSON observation (see `crawlSite`): the configuration it
// ran with, what robots.txt and the sitemaps said, one row per URL (status, redirect chain,
// response timing, parsed HTML observations) and one row per link found. The audit rules in
// assets/js/audit-rules.js read that shape; so does the Screaming Frog import.
//
// Limitations that are structural, not bugs:
//   - no JavaScript rendering: a link or a canonical the script builds is invisible here;
//   - HTML is parsed with pattern matching over the server response, not a full DOM parser;
//   - one user agent, one host, no cookies, no sessions, no sitemap recursion past one level;
//   - response time is a single request's wall time, not a Core Web Vitals measurement.

import { createHash } from 'node:crypto';

export const CRAWL_VERSION = 'smc-crawler/1.1';

export const DEFAULT_CONFIG = {
  userAgent: 'SMC-Audit-Bot/1.0 (read-only website audit; obeys robots.txt)',
  maxPages: 50,
  maxDepth: 5,
  delayMs: 250,
  timeoutMs: 15000,
  maxRedirects: 5,
  maxSitemaps: 5,
  maxChildSitemaps: 10,
  maxBodyBytes: 2000000,
  respectRobots: true,
  sameHostOnly: true,
  pathPrefix: '',
  // URLs to read even when nothing links to them (M11: a verification crawl must always read the
  // resources a change touched). Still one host, still inside the scope, still robots-obeyed.
  includeUrls: []
};

// A short, stable fingerprint of a response body. It is what a change proposal compares against
// to decide whether the page it was written for is still the page that was observed.
export function hashBody(body) {
  if (!body) return '';
  return createHash('sha256').update(String(body), 'utf8').digest('hex').slice(0, 24);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms > 0 ? ms : 0));

// ---- URLs ----------------------------------------------------------------------------------------

// A URL is stored without its fragment: the fragment never reaches a server, so two URLs that
// differ only after `#` are one URL for a crawl.
export function normaliseUrl(value, base) {
  try {
    const url = new URL(String(value || ''), base || undefined);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    url.hash = '';
    if ((url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443')) url.port = '';
    return url.toString();
  } catch (error) {
    return '';
  }
}

export function hostOf(value) {
  try {
    return new URL(String(value)).host.toLowerCase();
  } catch (error) {
    return '';
  }
}

export function isHttpUrl(value) {
  return /^https?:\/\//i.test(String(value || ''));
}

// ---- robots.txt ------------------------------------------------------------------------------------

// The parser keeps every group, so the rule set for one user agent can be resolved exactly.
export function parseRobotsTxt(text) {
  const groups = [];
  const sitemaps = [];
  let current = null;
  String(text || '').split(/\r?\n/).forEach((rawLine) => {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) return;
    const at = line.indexOf(':');
    if (at === -1) return;
    const field = line.slice(0, at).trim().toLowerCase();
    const value = line.slice(at + 1).trim();
    if (field === 'sitemap') {
      if (value) sitemaps.push(value);
      return;
    }
    if (field === 'user-agent') {
      if (!current || current.rules.length) {
        current = { agents: [], rules: [], crawlDelay: null };
        groups.push(current);
      }
      if (value) current.agents.push(value.toLowerCase());
      return;
    }
    if (!current) return;
    if (field === 'disallow' || field === 'allow') {
      // An empty Disallow means "allow everything" and is not a rule.
      if (value) current.rules.push({ allow: field === 'allow', path: value });
      return;
    }
    if (field === 'crawl-delay') {
      const seconds = Number(value);
      if (Number.isFinite(seconds) && seconds >= 0) current.crawlDelay = seconds;
    }
  });
  return { groups, sitemaps: [...new Set(sitemaps)] };
}

function agentToken(userAgent) {
  return String(userAgent || '').toLowerCase().split(/[\s/]/)[0] || '';
}

// The rules that apply to one user agent: a group naming that agent wins over the `*` group.
export function applicableRules(robots, userAgent) {
  const token = agentToken(userAgent);
  const specific = robots.groups.filter((group) => group.agents.some((agent) => agent !== '*' && token && agent.split('/')[0] === token));
  const chosen = specific.length ? specific : robots.groups.filter((group) => group.agents.includes('*'));
  const rules = chosen.flatMap((group) => group.rules);
  const crawlDelay = chosen.map((group) => group.crawlDelay).find((value) => value !== null && value !== undefined);
  return { rules, crawlDelay: crawlDelay === undefined ? null : crawlDelay };
}

function robotsPatternMatches(pattern, path) {
  if (!pattern) return false;
  if (pattern === '/') return true;
  const anchored = pattern.endsWith('$');
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const escaped = body.split('*').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  const regex = new RegExp('^' + escaped + (anchored ? '$' : ''));
  return regex.test(path);
}

// Longest matching rule wins; on a tie the allow rule wins (the behaviour Google documents).
export function robotsAllows(robots, value, userAgent) {
  if (!robots || !Array.isArray(robots.groups)) return { allowed: true, rule: null, source: 'no-robots' };
  let path = '/';
  try {
    const url = new URL(String(value));
    path = url.pathname + url.search;
  } catch (error) {
    path = String(value || '/');
  }
  const { rules } = applicableRules(robots, userAgent);
  let best = null;
  rules.forEach((rule) => {
    if (!robotsPatternMatches(rule.path, path)) return;
    const length = rule.path.replace(/[?$*]/g, '').length;
    if (!best || length > best.length || (length === best.length && rule.allow && !best.rule.allow)) {
      best = { length, rule };
    }
  });
  if (!best) return { allowed: true, rule: null, source: 'robots' };
  return { allowed: best.rule.allow, rule: best.rule.path, source: 'robots' };
}

// ---- XML sitemaps ------------------------------------------------------------------------------------

function decodeXml(value) {
  return String(value || '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&amp;/g, '&').trim();
}

function tags(xml, name) {
  const out = [];
  const re = new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + name + '>', 'gi');
  let match = re.exec(xml);
  while (match) {
    out.push(match[1]);
    match = re.exec(xml);
  }
  return out;
}

export function parseSitemap(xml) {
  const source = String(xml || '');
  if (/<sitemapindex\b/i.test(source)) {
    const children = tags(source, 'sitemap').map((block) => ({
      loc: decodeXml(tags(block, 'loc')[0] || ''),
      lastmod: decodeXml(tags(block, 'lastmod')[0] || '')
    })).filter((entry) => entry.loc);
    return { type: 'sitemapindex', urls: [], sitemaps: children };
  }
  const urls = tags(source, 'url').map((block) => ({
    loc: decodeXml(tags(block, 'loc')[0] || ''),
    lastmod: decodeXml(tags(block, 'lastmod')[0] || '')
  })).filter((entry) => entry.loc);
  return { type: 'urlset', urls, sitemaps: [] };
}

// ---- HTML observation ------------------------------------------------------------------------------
//
// A pattern-matching reader over the server HTML. It reads the elements an audit check needs and
// nothing else: the title, the meta tags, the canonical and hreflang link elements, the headings,
// the images and their alt attributes, the anchor elements and their text, and the JSON-LD blocks.

function parseAttributes(tag) {
  const attrs = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let match = re.exec(tag);
  while (match) {
    const name = match[1].toLowerCase();
    const value = match[2] !== undefined ? match[2] : match[3] !== undefined ? match[3] : match[4] !== undefined ? match[4] : '';
    if (!(name in attrs)) attrs[name] = value;
    match = re.exec(tag);
  }
  return attrs;
}

function decodeEntities(value) {
  return String(value || '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (whole, code) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<[^>]*>/g, ' '));
}

function elements(source, name) {
  const out = [];
  const re = new RegExp('<' + name + '\\b([^>]*)>', 'gi');
  let match = re.exec(source);
  while (match) {
    out.push(match[1] || '');
    match = re.exec(source);
  }
  return out;
}

export function parseHtml(html, pageUrl) {
  const source = String(html || '');
  const headMatch = source.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  const head = headMatch ? headMatch[1] : source;

  const titleMatch = head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || source.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : '';

  const meta = {};
  const metaRobots = [];
  elements(head, 'meta').forEach((raw) => {
    const attrs = parseAttributes(raw);
    const name = String(attrs.name || attrs.property || '').toLowerCase();
    const content = decodeEntities(attrs.content || '');
    if (name && content && meta[name] === undefined) meta[name] = content;
    if (name === 'robots' && content) metaRobots.push(content);
  });

  const canonical = [];
  const hreflangs = [];
  elements(head, 'link').forEach((raw) => {
    const attrs = parseAttributes(raw);
    const rel = String(attrs.rel || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (rel.includes('canonical') && attrs.href) canonical.push(decodeEntities(attrs.href));
    if (rel.includes('alternate') && attrs.hreflang) {
      hreflangs.push({ hreflang: String(attrs.hreflang).toLowerCase(), href: decodeEntities(attrs.href || '') });
    }
  });

  const headings = { h1: [], h2: [], h3: [], h4: [], counts: {} };
  ['h1', 'h2', 'h3', 'h4'].forEach((name) => {
    const matches = [];
    const re = new RegExp('<' + name + '\\b[^>]*>([\\s\\S]*?)<\\/' + name + '>', 'gi');
    let match = re.exec(source);
    while (match) {
      matches.push(stripTags(match[1]));
      match = re.exec(source);
    }
    headings[name] = matches;
    headings.counts[name] = matches.length;
  });

  const images = [];
  elements(source, 'img').forEach((raw) => {
    const attrs = parseAttributes(raw);
    images.push({ src: decodeEntities(attrs.src || ''), alt: attrs.alt === undefined ? null : decodeEntities(attrs.alt) });
  });
  const imagesMissingAlt = images.filter((image) => image.alt === null || image.alt === '').length;

  const links = [];
  const linkRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let linkMatch = linkRe.exec(source);
  while (linkMatch) {
    const attrs = parseAttributes(linkMatch[1] || '');
    const inner = linkMatch[2] || '';
    const hasImage = /<img\b/i.test(inner);
    const text = stripTags(inner);
    links.push({
      href: decodeEntities(attrs.href || ''),
      rel: String(attrs.rel || '').toLowerCase(),
      anchor: text,
      imageOnly: hasImage && !text
    });
    linkMatch = linkRe.exec(source);
  }

  const jsonLd = [];
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let scriptMatch = scriptRe.exec(source);
  while (scriptMatch) {
    const attrs = parseAttributes(scriptMatch[1] || '');
    if (String(attrs.type || '').toLowerCase() === 'application/ld+json') {
      const block = scriptMatch[2] || '';
      try {
        const parsed = JSON.parse(block);
        const types = [];
        const collect = (node) => {
          if (!node || typeof node !== 'object') return;
          if (Array.isArray(node)) { node.forEach(collect); return; }
          if (node['@type']) types.push(...[].concat(node['@type']).map(String));
          if (node['@graph']) collect(node['@graph']);
        };
        collect(parsed);
        jsonLd.push({ valid: true, types: [...new Set(types)], error: '' });
      } catch (error) {
        jsonLd.push({ valid: false, types: [], error: String(error && error.message ? error.message : error).slice(0, 160) });
      }
    }
    scriptMatch = scriptRe.exec(source);
  }

  const htmlAttrs = parseAttributes((source.match(/<html\b([^>]*)>/i) || [])[1] || '');
  const body = (source.match(/<body\b[^>]*>([\s\S]*)<\/body>/i) || [])[1] || source;
  const text = stripTags(
    body.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
  );
  const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0;

  return {
    lang: decodeEntities(htmlAttrs.lang || ''),
    title,
    titleLength: title.length,
    metaDescription: meta.description || '',
    metaDescriptionLength: (meta.description || '').length,
    metaRobots,
    canonical,
    hreflangs,
    headings,
    images: { total: images.length, missingAlt: imagesMissingAlt, items: images.slice(0, 50) },
    links,
    jsonLd,
    microdataItems: (source.match(/\bitemscope\b/gi) || []).length,
    rdfaItems: (source.match(/\btypeof\s*=/gi) || []).length,
    viewport: meta.viewport || '',
    wordCount,
    textLength: text.length
  };
}

// ---- fetching ---------------------------------------------------------------------------------------

async function fetchOnce(url, config, accept) {
  const started = Date.now();
  try {
    const response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(config.timeoutMs),
      headers: {
        'user-agent': config.userAgent,
        accept: accept || 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.5',
        'accept-language': 'en'
      }
    });
    const responseTimeMs = Date.now() - started;
    let body = '';
    let sizeBytes = 0;
    if (response.status >= 200 && response.status < 300 && response.body) {
      const buffer = Buffer.from(await response.arrayBuffer());
      sizeBytes = buffer.length;
      body = buffer.subarray(0, config.maxBodyBytes).toString('utf8');
    }
    return { ok: true, status: response.status, headers: response.headers, body, sizeBytes, responseTimeMs, error: '' };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      headers: new Headers(),
      body: '',
      sizeBytes: 0,
      responseTimeMs: Date.now() - started,
      error: String(error && error.message ? error.message : error).slice(0, 200)
    };
  }
}

async function readRobots(config, origin) {
  const url = origin + '/robots.txt';
  const result = await fetchOnce(url, config, 'text/plain,*/*;q=0.5');
  if (!result.ok) {
    return { url, fetched: true, found: false, status: result.status, parse: null, rules: [], disallowCount: 0, crawlDelay: null, sitemaps: [], error: result.error };
  }
  if (result.status !== 200) {
    return { url, fetched: true, found: false, status: result.status, parse: null, rules: [], disallowCount: 0, crawlDelay: null, sitemaps: [], error: '' };
  }
  const parse = parseRobotsTxt(result.body);
  const { rules, crawlDelay } = applicableRules(parse, config.userAgent);
  return {
    url,
    fetched: true,
    found: true,
    status: 200,
    parse,
    rules,
    disallowCount: rules.filter((rule) => !rule.allow).length,
    crawlDelay,
    sitemaps: parse.sitemaps,
    error: ''
  };
}

async function readSitemaps(config, robots, origin) {
  const seeds = robots && robots.sitemaps && robots.sitemaps.length ? robots.sitemaps : [origin + '/sitemap.xml'];
  const files = [];
  const entries = [];
  const seen = new Set();
  let fetched = 0;

  const readOne = async (url, depth) => {
    if (fetched >= config.maxSitemaps + config.maxChildSitemaps) return;
    const clean = normaliseUrl(url);
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    fetched += 1;
    const result = await fetchOnce(clean, config, 'application/xml,text/xml,*/*;q=0.5');
    if (!result.ok || result.status !== 200) {
      files.push({ url: clean, status: result.ok ? result.status : 0, type: 'error', urls: 0, error: result.error });
      return;
    }
    const parsed = parseSitemap(result.body);
    files.push({ url: clean, status: 200, type: parsed.type, urls: parsed.urls.length, error: '' });
    parsed.urls.forEach((entry) => entries.push({ loc: entry.loc, lastmod: entry.lastmod, sitemap: clean }));
    if (parsed.type === 'sitemapindex' && depth === 0) {
      for (const child of parsed.sitemaps.slice(0, config.maxChildSitemaps)) {
        // eslint-disable-next-line no-await-in-loop
        await readOne(child.loc, 1);
      }
    }
  };

  for (const seed of seeds.slice(0, config.maxSitemaps)) {
    // eslint-disable-next-line no-await-in-loop
    await readOne(seed, 0);
  }
  return { fetched: true, found: entries.length > 0, files, entries };
}

// ---- the crawl ---------------------------------------------------------------------------------------

// Crawl one website from `startUrl` inside the configured boundaries and return one observation.
// The crawl is breadth-first: the entry URL at depth 0, then every URL a sitemap submits (recorded
// with no link depth until a link reaches it), then the links found on each page. It never leaves
// the registered host for a link, never fetches an asset (only anchors and sitemap entries), and
// never retries: a failed request is recorded as an error and the crawl moves on.
export async function crawlSite(options) {
  const config = { ...DEFAULT_CONFIG, ...(options || {}) };
  const startUrl = normaliseUrl(config.startUrl);
  if (!startUrl) throw new Error('crawlSite needs an absolute http(s) startUrl');
  const start = new URL(startUrl);
  const origin = start.origin;
  const registeredHost = hostOf(startUrl);
  const startedAt = new Date().toISOString();
  const startedMs = Date.now();

  const robots = await readRobots(config, origin);
  const sitemap = await readSitemaps(config, robots, origin);

  const rows = [];
  const index = new Map();
  const links = [];
  const errors = [];
  const skipped = [];
  const pending = new Map();
  const pendingOrder = [];
  let fetched = 0;
  let stopReason = '';

  const inHost = (url) => hostOf(url) === registeredHost;
  const inScope = (url) => {
    if (!inHost(url)) return false;
    if (!config.pathPrefix) return true;
    try {
      return new URL(url).pathname.startsWith(config.pathPrefix);
    } catch (error) {
      return false;
    }
  };

  const addPending = (url, depth, from) => {
    const row = index.get(url);
    if (row) {
      if (row.depth === null || row.depth === undefined) row.depth = depth;
      else if (depth !== null && depth < row.depth) row.depth = depth;
      return;
    }
    const queued = pending.get(url);
    if (queued) {
      if (depth !== null && (queued.depth === null || depth < queued.depth)) queued.depth = depth;
      return;
    }
    pending.set(url, { url, depth, from });
    pendingOrder.push(url);
  };

  addPending(startUrl, 0, 'start');
  sitemap.entries.forEach((entry) => {
    const loc = normaliseUrl(entry.loc);
    if (loc && inScope(loc)) addPending(loc, null, 'sitemap');
  });
  (Array.isArray(config.includeUrls) ? config.includeUrls : []).forEach((value) => {
    const loc = normaliseUrl(value, startUrl);
    if (loc && inScope(loc)) addPending(loc, null, 'include');
  });

  while (pendingOrder.length) {
    const url = pendingOrder.shift();
    const item = pending.get(url);
    pending.delete(url);
    if (!item) continue;

    if (config.respectRobots) {
      const verdict = robotsAllows(robots.parse, url, config.userAgent);
      if (!verdict.allowed) {
        const row = {
          url,
          finalUrl: url,
          status: 'disallowed-by-robots',
          contentType: '',
          responseTimeMs: null,
          sizeBytes: 0,
          depth: item.depth,
          discoveredFrom: item.from,
          redirectChain: [],
          xRobotsTag: [],
          robotsDisallowed: true,
          renderStatus: 'not-rendered',
          fetchedAt: '',
          bodyHash: '',
          etag: '',
          lastModified: '',
          html: null,
          error: ''
        };
        rows.push(row);
        index.set(url, row);
        continue;
      }
    }

    if (fetched >= config.maxPages) {
      skipped.push({ url, reason: 'page-limit', from: item.from });
      stopReason = stopReason || 'page-limit';
      continue;
    }

    const chain = [];
    const visited = new Set([url]);
    let current = url;
    let response = null;
    let failure = '';
    for (let hop = 0; hop <= config.maxRedirects; hop += 1) {
      if (fetched > 0 && config.delayMs > 0) await sleep(config.delayMs);
      // eslint-disable-next-line no-await-in-loop
      const result = await fetchOnce(current, config);
      if (!result.ok) {
        failure = result.error || 'request failed';
        break;
      }
      const location = result.headers.get('location');
      if (result.status >= 300 && result.status < 400 && location) {
        const next = normaliseUrl(location, current);
        chain.push({ url: current, status: result.status, location: next || location });
        if (!next) {
          failure = 'the redirect carried no usable location';
          break;
        }
        if (visited.has(next)) {
          failure = 'redirect loop';
          break;
        }
        visited.add(next);
        current = next;
        continue;
      }
      response = result;
      break;
    }

    if (!response) {
      errors.push({ url, stage: chain.length ? 'redirect' : 'fetch', message: failure || 'request failed' });
      const row = {
        url,
        finalUrl: current,
        status: 0,
        contentType: '',
        responseTimeMs: null,
        sizeBytes: 0,
        depth: item.depth,
        discoveredFrom: item.from,
        redirectChain: chain,
        xRobotsTag: [],
        robotsDisallowed: false,
        renderStatus: 'not-rendered',
        fetchedAt: '',
        bodyHash: '',
        etag: '',
        lastModified: '',
        html: null,
        error: failure || 'request failed'
      };
      rows.push(row);
      index.set(url, row);
      fetched += 1;
      continue;
    }

    fetched += 1;
    const contentType = String(response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const xRobotsTag = String(response.headers.get('x-robots-tag') || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    const looksHtml = /html/i.test(contentType) || (!contentType && /<html\b/i.test(response.body.slice(0, 2000)));
    const html = looksHtml && response.body ? parseHtml(response.body, current) : null;
    const row = {
      url,
      finalUrl: current,
      status: response.status,
      contentType,
      responseTimeMs: response.responseTimeMs,
      sizeBytes: response.sizeBytes,
      depth: item.depth,
      discoveredFrom: item.from,
      redirectChain: chain,
      xRobotsTag,
      robotsDisallowed: false,
      renderStatus: 'not-rendered',
      fetchedAt: new Date().toISOString(),
      bodyHash: hashBody(response.body),
      etag: String(response.headers.get('etag') || ''),
      lastModified: String(response.headers.get('last-modified') || ''),
      html,
      error: ''
    };
    rows.push(row);
    index.set(url, row);

    if (!html) continue;
    const baseDepth = item.depth === null || item.depth === undefined ? 0 : item.depth;
    const nextDepth = baseDepth + 1;
    html.links.forEach((link) => {
      const target = normaliseUrl(link.href, current);
      if (!target) return;
      const internal = inHost(target);
      links.push({
        from: url,
        to: target,
        anchor: link.anchor,
        rel: link.rel,
        nofollow: /nofollow/.test(link.rel),
        imageOnly: link.imageOnly === true,
        internal
      });
      if (!internal || !inScope(target)) return;
      if (nextDepth > config.maxDepth) {
        skipped.push({ url: target, reason: 'depth-limit', from: url });
        return;
      }
      addPending(target, nextDepth, 'link');
    });
  }

  const finishedAt = new Date().toISOString();
  const summary = {
    pages: rows.length,
    fetched,
    disallowedByRobots: rows.filter((row) => row.robotsDisallowed).length,
    redirecting: rows.filter((row) => row.redirectChain && row.redirectChain.length).length,
    errors: errors.length,
    links: links.length,
    externalLinks: links.filter((link) => !link.internal).length,
    sitemapEntries: sitemap.entries.length,
    skipped: skipped.length,
    truncated: skipped.length > 0,
    stopReason,
    maxPages: config.maxPages,
    maxDepth: config.maxDepth,
    durationMs: Date.now() - startedMs
  };

  return {
    crawler: CRAWL_VERSION,
    startedAt,
    finishedAt,
    config: { ...config, startUrl },
    startUrl,
    host: registeredHost,
    origin,
    port: start.port || '',
    robots: {
      url: robots.url,
      fetched: robots.fetched,
      found: robots.found,
      status: robots.status,
      rules: robots.rules,
      disallowCount: robots.disallowCount,
      crawlDelay: robots.crawlDelay,
      sitemaps: robots.sitemaps,
      groups: robots.parse ? robots.parse.groups.length : 0,
      error: robots.error || ''
    },
    sitemap,
    pages: rows,
    links,
    errors,
    skipped,
    summary
  };
}
