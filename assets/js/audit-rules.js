// audit-rules.js — M10/M11: the operational audit checks, the finding vocabulary and the task rules.
//
// This file holds the rules once, so the crawler and the audit runner (scripts/audit.mjs), the unit
// checks (scripts/test-audit-rules.mjs), the validator (scripts/validate-data.mjs) and the
// dashboard (assets/js/website-audits.js) cannot disagree about what a check observes, when a
// finding is a failure and how an optimisation task is prioritised.
//
// Four things are deliberately separate here and never conflated:
//   - the finding status (passed, failed, observed, not applicable, insufficient data, blocked, not
//     implemented) describes what the audit saw, not how important it is;
//   - the finding judgement (defect, observation, recommendation) says what KIND of thing the check
//     detects. Only a `defect` is a confirmed issue: the site contradicts itself or breaks access.
//     An `observation` is a condition that a person has to judge (missing structured data is not
//     universally an SEO defect; a missing sitemap lastmod is not a ranking problem; a title, a
//     description or a heading structure needs a human decision). A `recommendation` is advisory.
//     A failed observation or recommendation is reported as `observed`, never as `failed`;
//   - the operational severity (critical, high, medium, low) describes how a defect affects access
//     to or the structure of the site; it is NOT evidence confidence and NOT a ranking weight;
//   - the evidence discipline of the research chain (confirmed / suspected) is untouched: a check
//     names the research nodes its module rests on and never promotes one of them.
//
// Two coverage rules keep an incomplete reading from becoming a finding of record:
//   - a restriction the website has DECLARED intentional (obs.intent.restrictions) is counted as
//     intended and never reported as a defect;
//   - on a truncated crawl a `passed` result becomes `insufficient-data`, because a pass over a
//     partial crawl cannot clear a site, and it never resolves an existing task.
//
// Nothing in this file fetches a page, writes a store, changes a node status, adds an evidence
// record or edits research-register.json. The checks read an observation (a crawl snapshot) and
// return findings; the task rules turn a failed or observed finding into a persistent task.

// The orchestration plan (M8) is read for two things and nothing else: the declared priority of a
// module and the dependencies it declares. A task never changes a plan state or a module maturity.
import { planModules } from './module-rules.js';

export const AUDIT_SCHEMA = 'smc.website-audits.v1';
export const AUDIT_DEMO_SCHEMA = 'smc.website-audit-demo.v1';
export const ENGINE_VERSION = 'smc-audit/1.1';

// A finding says what the audit saw. `failed` is a confirmed defect: the site contradicts itself
// or breaks access. `observed` is a condition that needs a human judgement before anything is
// changed (an observation or a recommendation, never a defect). `passed` is a clean observation on
// the same data; `not-applicable` means the data cannot carry the check at all;
// `insufficient-data` means the crawl did not collect what the check needs — or that the crawl was
// incomplete, in which case a pass is not a pass; `blocked` means the capability does not exist in
// this build; `not-implemented` means no check code is written.
export const FINDING_STATUSES = ['passed', 'failed', 'observed', 'not-applicable', 'insufficient-data', 'blocked', 'not-implemented'];

// What a check detects. `defect` is a mechanical contradiction or breakage the site inflicts on
// itself; `observation` is a condition a person has to weigh; `recommendation` is advisory
// practice. Only a defect can ever be reported as `failed`.
export const FINDING_JUDGEMENTS = ['defect', 'observation', 'recommendation'];

// What a check is in this build. A blocked check is declared, never faked: it carries the reason
// it cannot run, and it never returns a pass or a fail.
export const CHECK_CAPABILITIES = ['implemented', 'blocked', 'not-implemented'];

// What a check's pass covers. A `crawl` check reads the crawl's whole page and link set, so a
// truncated crawl cannot carry its pass. A `source` check reads one source document (robots.txt,
// a sitemap) that the crawl read in full before any page limit applied.
export const CHECK_SCOPES = ['crawl', 'source'];

// Operational severity: what a defect does to access and structure. It is not evidence confidence
// and not a ranking-factor weight, and nothing in this file predicts traffic or position.
export const SEVERITIES = ['critical', 'high', 'medium', 'low'];
export const SEVERITY_WEIGHT = { critical: 4, high: 3, medium: 2, low: 1 };

// A task is a piece of work for a person on one website. The engine generates it and never
// performs it: nothing here changes a website.
export const TASK_STATUSES = ['open', 'in-progress', 'resolved', 'dismissed'];

// Ids are permanent. A check id is chk-<slug>; a task id is task-<website-id>-<check-id>, so a
// recurring finding updates the same task instead of creating a second one.
export const CHECK_ID = /^chk-[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const TASK_ID = /^task-web-[a-z0-9]+(?:-[a-z0-9]+)*-chk-[a-z0-9]+(?:-[a-z0-9]+)*$/;

// How the audit data reached the dashboard: a committed synthetic demonstration record, or the
// owner's local SQLite store through the loopback bridge. The two read the same snapshot shape.
export const AUDIT_SOURCES = ['synthetic-demo', 'local-audit-store'];

// ---- labels and badges ------------------------------------------------------------------------

export const FINDING_STATUS_LABELS = {
  passed: 'Passed',
  failed: 'Failed',
  observed: 'Observed — needs judgement',
  'not-applicable': 'Not applicable',
  'insufficient-data': 'Insufficient data',
  blocked: 'Blocked',
  'not-implemented': 'Not implemented'
};
// A badge pairs colour with the word: green only for a clean observation, amber for a confirmed
// defect or a capability that is missing, grey for everything in between — including an observed
// condition, which is neither a pass nor a defect.
export const FINDING_STATUS_BADGES = {
  passed: 'badge-confirmed',
  failed: 'badge-suspected',
  observed: 'badge-evidence',
  'not-applicable': 'badge-evidence',
  'insufficient-data': 'badge-evidence',
  blocked: 'badge-suspected',
  'not-implemented': 'badge-evidence'
};

export const JUDGEMENT_LABELS = {
  defect: 'Confirmed defect',
  observation: 'Observed condition',
  recommendation: 'Recommendation'
};
export const JUDGEMENT_BADGES = {
  defect: 'badge-suspected',
  observation: 'badge-evidence',
  recommendation: 'badge-evidence'
};

export const CAPABILITY_LABELS = {
  implemented: 'Check implemented',
  blocked: 'Blocked — capability missing',
  'not-implemented': 'Not implemented'
};
export const CAPABILITY_BADGES = {
  implemented: 'badge-confirmed',
  blocked: 'badge-suspected',
  'not-implemented': 'badge-evidence'
};

export const SEVERITY_LABELS = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };
export const SEVERITY_BADGES = {
  critical: 'badge-suspected',
  high: 'badge-suspected',
  medium: 'badge-evidence',
  low: 'badge-evidence'
};

export const TASK_STATUS_LABELS = {
  open: 'Open',
  'in-progress': 'In progress',
  resolved: 'Resolved',
  dismissed: 'Dismissed'
};
export const TASK_STATUS_BADGES = {
  open: 'badge-suspected',
  'in-progress': 'badge-evidence',
  resolved: 'badge-confirmed',
  dismissed: 'badge-evidence'
};

export const SOURCE_LABELS = {
  'synthetic-demo': 'Synthetic demonstration record',
  'local-audit-store': 'Local audit store on this machine'
};
export const SOURCE_BADGES = {
  'synthetic-demo': 'badge-evidence',
  'local-audit-store': 'badge-confirmed'
};

export const PRIORITY_BAND_LABELS = {
  P1: 'P1 — fix first',
  P2: 'P2 — high',
  P3: 'P3 — medium',
  P4: 'P4 — low'
};

// ---- reading an observation --------------------------------------------------------------------
//
// An observation is the snapshot a crawl produced: the crawl configuration, what robots.txt and
// the sitemaps said, one row per URL that was fetched (or refused) and one row per link that was
// found. It is plain JSON, so the crawler, the Screaming Frog import, the store, the bridge and
// the dashboard all read the same shape. Every helper below tolerates a missing field: an import
// that carries no robots.txt or no link graph reads as missing data, never as a pass.

const unique = (values) => [...new Set(values)];
const str = (value) => (typeof value === 'string' ? value.trim() : '');

export function pagesOf(obs) {
  return obs && Array.isArray(obs.pages) ? obs.pages.filter((page) => page && page.url) : [];
}

export function linksOf(obs) {
  return obs && Array.isArray(obs.links) ? obs.links.filter((link) => link && link.to) : [];
}

export function sitemapEntries(obs) {
  const sitemap = obs && obs.sitemap;
  if (!sitemap || !Array.isArray(sitemap.entries)) return [];
  return sitemap.entries.filter((entry) => entry && entry.loc);
}

export function pageIsHtml(page) {
  return !!(page && page.html && typeof page.html === 'object' && /html/i.test(String(page.contentType || '')));
}

export function pageIsOk(page) {
  return !!page && page.status === 200;
}

// The robots directives a page declares, from both places they can appear: the meta robots tags
// in the head and the X-Robots-Tag response header.
export function pageRobotsDirectives(page) {
  const out = [];
  const meta = page && page.html && Array.isArray(page.html.metaRobots) ? page.html.metaRobots : [];
  const header = page && Array.isArray(page.xRobotsTag) ? page.xRobotsTag : [];
  [...meta, ...header].forEach((value) => {
    String(value || '').toLowerCase().split(/[,\s]+/).forEach((token) => {
      const word = token.trim();
      if (word) out.push(word);
    });
  });
  return unique(out);
}

export function pageIsNoindex(page) {
  return pageRobotsDirectives(page).includes('noindex');
}

// Indexable here means only "this crawl observed a 200 HTML response with no noindex directive".
// It is a statement about the directive and the response, never about whether an engine has
// indexed the URL: that needs Search Console, which is a placeholder interface.
export function pageIsIndexable(page) {
  return pageIsOk(page) && pageIsHtml(page) && !pageIsNoindex(page);
}

export function pageCanonicals(page) {
  const list = page && page.html && Array.isArray(page.html.canonical) ? page.html.canonical : [];
  return list.map((value) => str(value)).filter(Boolean);
}

export function canonicalTarget(page) {
  const canonicals = pageCanonicals(page);
  return canonicals.length === 1 ? canonicals[0] : '';
}

export function pageIsAbsoluteCanonical(value) {
  return /^https?:\/\//i.test(str(value));
}

export function absoluteUrl(value, base) {
  try {
    return new URL(String(value), base).toString();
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

// Internal links that point at a URL the crawl has a row for, keyed by the target URL.
export function pageIndex(obs) {
  const map = new Map();
  pagesOf(obs).forEach((page) => {
    map.set(page.url, page);
    if (page.finalUrl && !map.has(page.finalUrl)) map.set(page.finalUrl, page);
  });
  return map;
}

// How many internal links from other pages point at each URL. The start URL is excluded as a
// source of an inlink count only where the caller asks: a page nothing links to is the finding.
export function inlinkCounts(obs) {
  const counts = new Map();
  linksOf(obs).forEach((link) => {
    if (link.internal === false) return;
    counts.set(link.to, (counts.get(link.to) || 0) + 1);
  });
  return counts;
}

export function firstPage(obs) {
  return pagesOf(obs)[0] || null;
}

export function htmlPages(obs) {
  return pagesOf(obs).filter((page) => pageIsOk(page) && pageIsHtml(page));
}

export function indexablePages(obs) {
  return pagesOf(obs).filter((page) => pageIsIndexable(page));
}

export function crawlNotTruncated(obs) {
  const summary = obs && obs.summary ? obs.summary : {};
  return !summary.truncated;
}

// ---- the website's declared intent for a restriction ---------------------------------------------
//
// A site can restrict a URL on purpose. The owner records that intent in the private audit store
// (website.intent.restrictions: [{ path, kind: 'noindex' | 'robots', reason }]) and the audit
// runner attaches it to the observation. A restriction the site declared intentional is counted as
// intended and never reported as a defect — the check compares the site against its own stated
// intent instead of against an assumption about what every site should want.

export function pagePath(value) {
  try {
    const url = new URL(String(value));
    return url.pathname + url.search;
  } catch (error) {
    return String(value || '');
  }
}

export function siteIntent(obs) {
  const intent = obs && obs.intent;
  if (!intent || typeof intent !== 'object') return null;
  return intent;
}

export function intendedRestrictions(obs, kind) {
  const intent = siteIntent(obs);
  const list = intent && Array.isArray(intent.restrictions) ? intent.restrictions : [];
  return list.filter((entry) => entry && entry.kind === kind && str(entry.path));
}

// The restriction record that declares `url` intentional, or null. A path matches exactly, or as a
// prefix when it ends with `/` (the way robots.txt rules are usually written).
export function intentRestriction(obs, url, kind) {
  const path = pagePath(url);
  return intendedRestrictions(obs, kind).find((entry) => {
    const target = str(entry.path);
    if (target === path) return true;
    return target.endsWith('/') && path.startsWith(target);
  }) || null;
}

export function intentAllows(obs, url, kind) {
  return Boolean(intentRestriction(obs, url, kind));
}

// The intended value the owner declared for a page's title, description or first-level heading,
// keyed by path. A change proposal uses it as the proposed state; without it no reliable
// replacement can be derived and the work becomes a manual implementation task.
export function intendedValue(obs, field, url) {
  const intent = siteIntent(obs);
  const map = intent && intent[field] && typeof intent[field] === 'object' ? intent[field] : null;
  if (!map) return '';
  const path = pagePath(url);
  const direct = map[path] !== undefined ? map[path] : map[path.replace(/\/$/, '')];
  return typeof direct === 'string' ? direct.trim() : '';
}

export function intendedLinkTarget(obs, targetUrl) {
  const intent = siteIntent(obs);
  const map = intent && intent.linkTargets && typeof intent.linkTargets === 'object' ? intent.linkTargets : null;
  if (!map) return '';
  const path = pagePath(targetUrl);
  return typeof map[path] === 'string' ? map[path].trim() : '';
}

export const GENERIC_ANCHORS = [
  'click here', 'here', 'read more', 'more', 'learn more', 'this', 'this page', 'link', 'go',
  'see more', 'find out more', 'more info', 'details'
];

export function anchorIsWeak(anchor, target) {
  const text = str(anchor).toLowerCase().replace(/\s+/g, ' ');
  if (!text) return 'empty';
  if (GENERIC_ANCHORS.includes(text)) return 'generic';
  if (target && text === String(target).toLowerCase()) return 'url';
  return '';
}

// ---- the check registry ------------------------------------------------------------------------
//
// Every check is declared once: what it observes, which optimisation module and which research
// nodes it belongs to, its operational severity, what it cannot tell you, and the corrective
// action a failed finding proposes. `capability` says whether the check runs in this build: a
// blocked check states why it cannot, and it never returns a pass or a fail.
//
// `evidenceNote` records the footing of the check: it is a mechanical observation of what the
// site served. It rests on the module's research nodes as the reason the observation matters, and
// it claims no ranking weight, no threshold and no outcome.

const MISSING_PAGE_DATA = 'The crawl collected no 200 HTML page in scope, so there is nothing to observe.';

export const CHECKS = [
  // ---- mod-technical-accessibility ------------------------------------------------------------
  {
    id: 'chk-robots-disallowed',
    version: 2,
    moduleId: 'mod-technical-accessibility',
    nodeIds: ['gseo-crawl-robots-txt', 'bseo-crawl-robots-txt'],
    name: 'URLs blocked by robots.txt',
    severity: 'high',
    capability: 'implemented',
    judgement: 'defect',
    scope: 'crawl',
    requires: ['robots.txt', 'crawl results'],
    explanation: 'A URL the site links to, or lists in a sitemap, is disallowed for crawling by robots.txt, so a crawler that obeys the file cannot fetch it, while the site still points at it. A disallow the site has declared intentional is counted as intended, not as a defect.',
    limitation: 'The check reads the robots.txt file served during this crawl for the declared user agent. It says nothing about other user agents, and it never says whether a URL is indexed.',
    action: 'Decide what the URL is for: remove the disallow rule, or stop linking to it and remove it from the sitemap and record the restriction as intended.',
    evidenceNote: 'Rests on the module\'s robots nodes (Google and Bing robots.txt documentation). It records what the file said on this crawl.',
    evaluate(obs) {
      const robots = obs && obs.robots;
      if (!robots || robots.status === null || robots.status === undefined) {
        return { status: 'insufficient-data', observed: { robotsFetched: false }, affectedUrls: [], explanation: 'No robots.txt was fetched in this crawl.' };
      }
      const blocked = pagesOf(obs).filter((page) => page.robotsDisallowed === true || page.status === 'disallowed-by-robots');
      const intended = blocked.filter((page) => intentAllows(obs, page.url, 'robots'));
      const real = blocked.filter((page) => !intentAllows(obs, page.url, 'robots'));
      const observed = {
        robotsStatus: robots.status,
        robotsFound: robots.found !== false,
        disallowRules: Number(robots.disallowCount || 0),
        blockedUrls: blocked.length,
        intendedBlocks: intended.length
      };
      if (robots.found === false && robots.status !== 200) {
        if (robots.status === 404) {
          return { status: 'passed', observed, affectedUrls: [], explanation: 'No robots.txt is served (404), so the file disallows nothing.' };
        }
        return { status: 'insufficient-data', observed, affectedUrls: [], explanation: 'robots.txt answered ' + robots.status + ', so its rules could not be read.' };
      }
      if (!real.length) {
        return {
          status: 'passed',
          observed,
          affectedUrls: [],
          explanation: blocked.length
            ? 'Every URL in scope that robots.txt disallows is declared intentional for this website (' + intended.length + ' URL(s)).'
            : 'Every URL in the crawl scope was allowed by robots.txt.'
        };
      }
      return {
        status: 'failed',
        observed,
        affectedUrls: unique(real.map((page) => page.url)),
        explanation: real.length + ' URL(s) in scope are disallowed by robots.txt for the crawler user agent used for this crawl' +
          (intended.length ? ' (' + intended.length + ' more are declared intentional and are not reported)' : '') + '.'
      };
    }
  },
  {
    id: 'chk-noindex-on-linked-pages',
    version: 2,
    moduleId: 'mod-technical-accessibility',
    nodeIds: ['gseo-crawl-noindex-behaviour', 'bseo-index-noindex'],
    name: 'Noindex directive on a page the site still submits',
    severity: 'medium',
    capability: 'implemented',
    judgement: 'defect',
    scope: 'crawl',
    requires: ['crawl results'],
    explanation: 'A page answers 200 with a noindex directive in the HTML head or in the X-Robots-Tag header while the site still links to it or lists it in a sitemap. The signals disagree about whether the page should be available to search — unless the site has declared that restriction intentional for that URL.',
    limitation: 'The directive is what the server HTML and response headers declare. Whether an engine has indexed the URL is not observed here and is never inferred from the directive.',
    action: 'Decide the intended state for each URL: remove the noindex directive, or remove the URL from the sitemap and stop linking to it, and record the restriction as intended.',
    evidenceNote: 'Rests on the module\'s noindex nodes. It reports a contradiction between two directives the site itself publishes.',
    evaluate(obs) {
      const pages = htmlPages(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      const sitemap = new Set(sitemapEntries(obs).map((entry) => entry.loc));
      const linked = new Set(linksOf(obs).filter((link) => link.internal !== false).map((link) => link.to));
      const flagged = pages.filter((page) => pageIsNoindex(page) && (sitemap.has(page.url) || linked.has(page.url)));
      const intended = flagged.filter((page) => intentAllows(obs, page.url, 'noindex'));
      const real = flagged.filter((page) => !intentAllows(obs, page.url, 'noindex'));
      const observed = {
        htmlPages: pages.length,
        noindexPages: pages.filter((page) => pageIsNoindex(page)).length,
        submittedOrLinked: flagged.length,
        intendedNoindex: intended.length
      };
      if (!real.length) {
        return {
          status: 'passed',
          observed,
          affectedUrls: [],
          explanation: flagged.length
            ? 'Every noindex page the site still submits or links to is declared intentional for this website (' + intended.length + ' URL(s)).'
            : 'No 200 HTML page combines a noindex directive with a sitemap entry or an internal link.'
        };
      }
      return {
        status: 'failed',
        observed: { ...observed, directives: real.map((page) => ({ url: page.url, directives: pageRobotsDirectives(page) })) },
        affectedUrls: unique(real.map((page) => page.url)),
        explanation: real.length + ' page(s) declare noindex while the site still links to them or lists them in a sitemap' +
          (intended.length ? ' (' + intended.length + ' more are declared intentional and are not reported)' : '') +
          '. This is what the directives say, not a statement about indexation.'
      };
    }
  },
  {
    id: 'chk-crawl-http-errors',
    version: 1,
    moduleId: 'mod-technical-accessibility',
    nodeIds: ['moc-technical-accessibility-robots-audit'],
    name: 'Entry URL or crawl request failed',
    severity: 'critical',
    capability: 'implemented',
    judgement: 'defect',
    scope: 'crawl',
    requires: ['crawl results'],
    explanation: 'The URL the crawl started from answered an error status, or a request in the crawl failed with a network or timeout error.',
    limitation: 'A single failed request can be a transient server or network fault; the finding records what happened on this crawl and nothing is retried automatically.',
    action: 'Make the entry URL answer 200 and check the server log for the failed requests; re-run the crawl once the fault is fixed.',
    evidenceNote: 'Rests on the module\'s crawl access action (moc-technical-accessibility-robots-audit): a URL a crawler cannot fetch cannot be assessed.',
    evaluate(obs) {
      const pages = pagesOf(obs);
      const errors = obs && Array.isArray(obs.errors) ? obs.errors : [];
      if (!pages.length && !errors.length) {
        return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: 'The crawl produced no page and no error, so there is nothing to read.' };
      }
      const entry = pages[0] || null;
      const entryFailed = !!entry && Number(entry.status) >= 400;
      const observed = {
        entryUrl: entry ? entry.url : '',
        entryStatus: entry ? entry.status : null,
        fetchErrors: errors.length
      };
      if (!entryFailed && !errors.length) {
        return { status: 'passed', observed, affectedUrls: [], explanation: 'The entry URL answered ' + (entry ? entry.status : 'and every request completed') + ' and no crawl request failed.' };
      }
      const affected = unique([...(entryFailed ? [entry.url] : []), ...errors.map((error) => error.url).filter(Boolean)]);
      const parts = [];
      if (entryFailed) parts.push('the entry URL answered ' + entry.status);
      if (errors.length) parts.push(errors.length + ' request(s) failed (' + unique(errors.map((error) => error.stage || 'fetch')).join(', ') + ')');
      return {
        status: 'failed',
        observed: { ...observed, errors: errors.slice(0, 10) },
        affectedUrls: affected.slice(0, 50),
        explanation: 'The crawl could not read part of the site: ' + parts.join('; ') + '.'
      };
    }
  },
  {
    id: 'chk-redirect-chains',
    version: 1,
    moduleId: 'mod-technical-accessibility',
    nodeIds: ['moc-technical-accessibility-robots-audit'],
    name: 'Redirect chain or redirect loop',
    severity: 'medium',
    capability: 'implemented',
    judgement: 'defect',
    scope: 'crawl',
    requires: ['crawl results'],
    explanation: 'A crawled URL redirected through more than one hop, or a redirect ended in an error status. Every extra hop is another request for a crawler and another place a signal can be lost.',
    limitation: 'Redirects are read from the responses the crawl followed. Caching, cookies and user-agent specific redirects are not modelled.',
    action: 'Point the original URL directly at the final destination with one 301, and fix or remove whatever still redirects to a URL that errors.',
    evidenceNote: 'Rests on the module\'s crawl access action. It records the chains observed, not their ranking effect.',
    evaluate(obs) {
      const pages = pagesOf(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      const chains = pages
        .filter((page) => Array.isArray(page.redirectChain) && page.redirectChain.length > 0)
        .map((page) => ({ url: page.url, hops: page.redirectChain.length, finalUrl: page.finalUrl || '', finalStatus: page.status, chain: page.redirectChain }));
      const long = chains.filter((chain) => chain.hops >= 2);
      const broken = chains.filter((chain) => Number(chain.finalStatus) >= 400);
      const observed = { redirectingUrls: chains.length, chainsWithTwoOrMoreHops: long.length, chainsEndingInAnError: broken.length };
      if (!long.length && !broken.length) {
        return {
          status: 'passed',
          observed,
          affectedUrls: [],
          explanation: chains.length ? 'Every redirect resolved in one hop to a 200 URL.' : 'No crawled URL redirected.'
        };
      }
      const affected = unique([...long, ...broken].map((chain) => chain.url));
      return {
        status: 'failed',
        observed: { ...observed, chains: [...long, ...broken].slice(0, 10) },
        affectedUrls: affected.slice(0, 50),
        explanation: long.length + ' URL(s) redirect through two or more hops and ' + broken.length + ' redirect(s) end in an error status.'
      };
    }
  },
  {
    id: 'chk-broken-internal-links',
    version: 1,
    moduleId: 'mod-technical-accessibility',
    nodeIds: ['moc-technical-accessibility-robots-audit'],
    name: 'Broken internal links',
    severity: 'critical',
    capability: 'implemented',
    judgement: 'defect',
    scope: 'crawl',
    requires: ['crawl results', 'internal links'],
    explanation: 'An internal link points at a URL that answered 4xx or 5xx during this crawl. A crawler that follows the link spends a request on an error and a visitor sees one.',
    limitation: 'Only links present in the server HTML of crawled pages are read; a link rendered by JavaScript is invisible to this crawl. A target outside the crawl scope has no observed status and is not reported.',
    action: 'Fix the link to point at the live URL, or add a 301 redirect from the dead URL to the page that replaced it.',
    evidenceNote: 'Rests on the module\'s crawl access action. The finding is the status the target answered.',
    evaluate(obs) {
      const links = linksOf(obs).filter((link) => link.internal !== false);
      if (!links.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: 'The observation carries no internal links, so link targets cannot be checked.' };
      const index = pageIndex(obs);
      const broken = [];
      links.forEach((link) => {
        const target = index.get(link.to);
        if (target && Number(target.status) >= 400) broken.push({ from: link.from, to: link.to, status: target.status, anchor: link.anchor || '' });
      });
      const targets = unique(broken.map((entry) => entry.to));
      const observed = { internalLinks: links.length, brokenTargets: targets.length, brokenLinks: broken.length };
      if (!targets.length) {
        return { status: 'passed', observed, affectedUrls: [], explanation: 'Every internal link target the crawl has a status for answered below 400.' };
      }
      return {
        status: 'failed',
        observed: { ...observed, links: broken.slice(0, 20) },
        affectedUrls: targets.slice(0, 50),
        explanation: targets.length + ' linked URL(s) answered 4xx or 5xx, reached by ' + broken.length + ' internal link(s).'
      };
    }
  },
  {
    id: 'chk-render-parity',
    version: 1,
    moduleId: 'mod-technical-accessibility',
    nodeIds: ['moc-technical-accessibility-render-parity', 'gseo-render-js-pipeline', 'gseo-render-rendered-html', 'bseo-render-js', 'bseo-render-static'],
    name: 'Server HTML against rendered DOM',
    severity: 'medium',
    capability: 'blocked',
    judgement: 'observation',
    scope: 'crawl',
    blockedReason: 'No JavaScript renderer is implemented in this build. The crawl reads the server HTML only, so the rendered DOM cannot be compared with it and nothing is claimed about it.',
    requires: ['renderer'],
    explanation: 'Whether primary content is present in the server HTML or only after JavaScript runs.',
    limitation: 'A blocked check observes nothing: it states that the capability is missing.',
    action: 'Add a renderer to the crawl (a headless browser step) before this check can run.',
    evidenceNote: 'Rests on the module\'s rendering nodes. Nothing is inferred from the absence of a renderer.'
  },

  // ---- mod-indexing-canonicalisation ----------------------------------------------------------
  {
    id: 'chk-canonical-missing',
    version: 1,
    moduleId: 'mod-indexing-canonicalisation',
    nodeIds: ['moc-indexing-canonicalisation-canonical-audit', 'gseo-canonical-rel', 'bseo-canonical-rel'],
    name: 'Missing or repeated canonical declaration',
    severity: 'medium',
    capability: 'implemented',
    judgement: 'defect',
    scope: 'crawl',
    requires: ['crawl results'],
    explanation: 'An indexable HTML page declares no canonical link element, or declares more than one. A missing declaration leaves the preferred URL unsaid; two declarations contradict each other.',
    limitation: 'Uniqueness and preference are not verified: no variant URL is requested with tracking parameters, so a duplicate that declares the same canonical is not detected here.',
    action: 'Add one canonical link element to every indexable page, pointing at the absolute URL of the preferred version.',
    evidenceNote: 'Rests on the module\'s canonical nodes. It reports what the HTML declares.',
    evaluate(obs) {
      const pages = indexablePages(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      const missing = pages.filter((page) => pageCanonicals(page).length === 0);
      const repeated = pages.filter((page) => pageCanonicals(page).length > 1);
      const observed = { indexablePages: pages.length, missingCanonical: missing.length, repeatedCanonical: repeated.length };
      if (!missing.length && !repeated.length) return { status: 'passed', observed, affectedUrls: [], explanation: 'Every indexable page declares exactly one canonical URL.' };
      return {
        status: 'failed',
        observed: { ...observed, missing: missing.map((page) => page.url), repeated: repeated.map((page) => ({ url: page.url, canonicals: pageCanonicals(page) })) },
        affectedUrls: unique([...missing, ...repeated].map((page) => page.url)),
        explanation: missing.length + ' indexable page(s) declare no canonical and ' + repeated.length + ' declare more than one.'
      };
    }
  },
  {
    id: 'chk-canonical-absolute',
    version: 1,
    moduleId: 'mod-indexing-canonicalisation',
    nodeIds: ['gseo-canonical-rel', 'gseo-canonical-https', 'bseo-canonical-rel'],
    name: 'Canonical URL is not absolute',
    severity: 'medium',
    capability: 'implemented',
    judgement: 'defect',
    scope: 'crawl',
    requires: ['crawl results'],
    explanation: 'A canonical link element carries a relative URL or a different host from the page that declares it. A relative declaration says less than it needs to, and a canonical on another host claims that host is preferred.',
    limitation: 'The check reads the declared value as printed in the HTML. It does not model what an engine would do with it.',
    action: 'Write the canonical as the full absolute URL of the preferred page on the host the site wants indexed.',
    evidenceNote: 'Rests on the module\'s canonical nodes, including the https variant (gseo-canonical-https).',
    evaluate(obs) {
      const pages = indexablePages(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      const relative = [];
      const crossHost = [];
      pages.forEach((page) => {
        pageCanonicals(page).forEach((value) => {
          if (!pageIsAbsoluteCanonical(value)) relative.push({ url: page.url, canonical: value });
          else if (hostOf(value) && hostOf(page.url) && hostOf(value) !== hostOf(page.url)) {
            crossHost.push({ url: page.url, canonical: value, pageHost: hostOf(page.url), canonicalHost: hostOf(value) });
          }
        });
      });
      const observed = { indexablePages: pages.length, relativeCanonicals: relative.length, crossHostCanonicals: crossHost.length };
      if (!relative.length && !crossHost.length) return { status: 'passed', observed, affectedUrls: [], explanation: 'Every declared canonical is an absolute URL on the page\'s own host.' };
      return {
        status: 'failed',
        observed: { ...observed, relative: relative.slice(0, 20), crossHost: crossHost.slice(0, 20) },
        affectedUrls: unique([...relative, ...crossHost].map((entry) => entry.url)),
        explanation: relative.length + ' canonical(s) are relative and ' + crossHost.length + ' point at another host.'
      };
    }
  },
  {
    id: 'chk-canonical-target',
    version: 1,
    moduleId: 'mod-indexing-canonicalisation',
    nodeIds: ['moc-indexing-canonicalisation-canonical-audit', 'bseo-canonical-params'],
    name: 'Canonical target is broken, redirecting or contradicting',
    severity: 'high',
    capability: 'implemented',
    judgement: 'defect',
    scope: 'crawl',
    requires: ['crawl results'],
    explanation: 'A declared canonical points at a URL that answered an error status, redirected, is itself marked noindex, or declares a different canonical of its own.',
    limitation: 'Only targets the crawl has a row for are judged; a target outside the crawl scope is counted as unverified and is not reported as a failure.',
    action: 'Point the canonical at a live 200 URL that is indexable, self-canonical, and reachable without a redirect.',
    evidenceNote: 'Rests on the module\'s canonical audit action. It compares two observations from the same crawl.',
    evaluate(obs) {
      const pages = indexablePages(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      const index = pageIndex(obs);
      const problems = [];
      let unverified = 0;
      pages.forEach((page) => {
        const target = canonicalTarget(page);
        if (!target) return;
        const resolved = pageIsAbsoluteCanonical(target) ? target : absoluteUrl(target, page.url);
        if (!resolved || resolved === page.url) return;
        const row = index.get(resolved);
        if (!row) {
          unverified += 1;
          return;
        }
        if (Number(row.status) >= 400) {
          problems.push({ url: page.url, canonical: resolved, reason: 'the canonical target answered ' + row.status });
          return;
        }
        if (Array.isArray(row.redirectChain) && row.redirectChain.length) {
          problems.push({ url: page.url, canonical: resolved, reason: 'the canonical target redirected' });
          return;
        }
        if (pageIsNoindex(row)) {
          problems.push({ url: page.url, canonical: resolved, reason: 'the canonical target is marked noindex' });
          return;
        }
        const own = canonicalTarget(row);
        if (own && absoluteUrl(own, row.url) !== resolved) {
          problems.push({ url: page.url, canonical: resolved, reason: 'the canonical target declares a different canonical' });
        }
      });
      const observed = { indexablePages: pages.length, canonicalProblems: problems.length, unverifiedTargets: unverified };
      if (!problems.length) {
        return { status: 'passed', observed, affectedUrls: [], explanation: 'Every canonical target the crawl could see answered 200, was not noindex and confirmed the same URL.' };
      }
      return {
        status: 'failed',
        observed: { ...observed, problems: problems.slice(0, 20) },
        affectedUrls: unique(problems.map((problem) => problem.url)),
        explanation: problems.length + ' page(s) declare a canonical that cannot be honoured: ' + unique(problems.map((problem) => problem.reason)).join('; ') + '.'
      };
    }
  },
  {
    id: 'chk-sitemap-consistency',
    version: 1,
    moduleId: 'mod-indexing-canonicalisation',
    nodeIds: ['moc-indexing-canonicalisation-sitemap-hygiene', 'gseo-discovery-sitemaps', 'bseo-discovery-sitemaps'],
    name: 'Sitemap lists a URL that cannot be submitted as canonical',
    severity: 'high',
    capability: 'implemented',
    judgement: 'defect',
    scope: 'crawl',
    requires: ['xml sitemap', 'crawl results'],
    explanation: 'A URL in the sitemap answered an error status, redirected, is marked noindex, or declares a canonical pointing at another URL. A sitemap is a statement about which URLs the site wants crawled and indexed, so each entry has to be a live, indexable, self-canonical URL.',
    limitation: 'Only the sitemaps the crawl discovered (robots.txt Sitemap lines, or /sitemap.xml when none is declared) and only entries inside the crawl scope were checked. Sitemap index files are read one level deep.',
    action: 'Remove the URL from the sitemap, or make the URL itself answer 200 without a redirect, without noindex and with a self-referencing canonical.',
    evidenceNote: 'Rests on the module\'s sitemap hygiene action and the Google and Bing sitemap documentation.',
    evaluate(obs) {
      const entries = sitemapEntries(obs);
      const sitemap = obs && obs.sitemap;
      if (!entries.length) {
        const status = sitemap && sitemap.files && sitemap.files.length ? sitemap.files.map((file) => file.status).join(', ') : 'none found';
        return { status: 'insufficient-data', observed: { sitemapEntries: 0, sitemapStatus: status }, affectedUrls: [], explanation: 'No sitemap entry was collected in this crawl (' + status + ').' };
      }
      const index = pageIndex(obs);
      const problems = [];
      let unverified = 0;
      entries.forEach((entry) => {
        const row = index.get(entry.loc);
        if (!row) {
          unverified += 1;
          return;
        }
        if (Number(row.status) >= 400) {
          problems.push({ url: entry.loc, reason: 'answered ' + row.status });
          return;
        }
        if (Array.isArray(row.redirectChain) && row.redirectChain.length) {
          problems.push({ url: entry.loc, reason: 'redirected' });
          return;
        }
        if (pageIsNoindex(row)) {
          problems.push({ url: entry.loc, reason: 'is marked noindex' });
          return;
        }
        const own = canonicalTarget(row);
        if (own && pageIsAbsoluteCanonical(own) && own !== entry.loc) {
          problems.push({ url: entry.loc, reason: 'declares a canonical to ' + own });
        }
      });
      const observed = { sitemapEntries: entries.length, entriesWithProblems: problems.length, unverifiedEntries: unverified };
      if (!problems.length) {
        return { status: 'passed', observed, affectedUrls: [], explanation: 'Every sitemap entry the crawl could see answered 200, was indexable and was self-canonical.' };
      }
      return {
        status: 'failed',
        observed: { ...observed, problems: problems.slice(0, 30) },
        affectedUrls: unique(problems.map((problem) => problem.url)),
        explanation: problems.length + ' sitemap entr' + (problems.length === 1 ? 'y cannot' : 'ies cannot') + ' be submitted as canonical: ' + unique(problems.map((problem) => problem.reason)).join('; ') + '.'
      };
    }
  },
  {
    id: 'chk-sitemap-lastmod',
    version: 2,
    moduleId: 'mod-indexing-canonicalisation',
    nodeIds: ['gseo-discovery-sitemaps-lastmod'],
    name: 'Sitemap entry without a lastmod value',
    severity: 'low',
    capability: 'implemented',
    judgement: 'observation',
    scope: 'source',
    requires: ['xml sitemap'],
    explanation: 'A URL in the sitemap carries no lastmod element. lastmod is optional: its absence is a fact about the sitemap, not a defect and not a ranking problem. It is reported so the owner can decide whether a truthful date is worth stating.',
    limitation: 'Only the presence of lastmod is checked. Whether a stated date is truthful cannot be read from the sitemap alone, and no engine behaviour is inferred from a missing or present date.',
    action: 'Leave the date out, or add a truthful lastmod for each entry: a missing date is safer than a wrong one.',
    evidenceNote: 'Rests on the module\'s lastmod node (gseo-discovery-sitemaps-lastmod).',
    evaluate(obs) {
      const entries = sitemapEntries(obs);
      if (!entries.length) return { status: 'insufficient-data', observed: { sitemapEntries: 0 }, affectedUrls: [], explanation: 'No sitemap entry was collected in this crawl.' };
      const missing = entries.filter((entry) => !str(entry.lastmod));
      const observed = { sitemapEntries: entries.length, withoutLastmod: missing.length };
      if (!missing.length) return { status: 'passed', observed, affectedUrls: [], explanation: 'Every sitemap entry carries a lastmod value.' };
      return {
        status: 'failed',
        observed,
        affectedUrls: unique(missing.map((entry) => entry.loc)).slice(0, 50),
        explanation: missing.length + ' of ' + entries.length + ' sitemap entr' + (entries.length === 1 ? 'y carries' : 'ies carry') + ' no lastmod value.'
      };
    }
  },

  // ---- mod-internal-linking -------------------------------------------------------------------
  {
    id: 'chk-redirecting-internal-links',
    version: 1,
    moduleId: 'mod-internal-linking',
    nodeIds: ['gseo-links-internal', 'moc-internal-linking-descriptive-anchors'],
    name: 'Internal links that point at a redirect',
    severity: 'low',
    capability: 'implemented',
    judgement: 'defect',
    scope: 'crawl',
    requires: ['internal links', 'crawl results'],
    explanation: 'An internal link points at a URL that answered a redirect instead of the final URL, so every follow costs a crawler another request.',
    limitation: 'Only links present in the server HTML of crawled pages are read. A JavaScript-only link is invisible to this crawl.',
    action: 'Change the link to point at the final URL the redirect leads to, and keep the redirect in place for external links.',
    evidenceNote: 'Rests on the module\'s internal link nodes. It reports the link target, not the anchor text.',
    evaluate(obs) {
      const links = linksOf(obs).filter((link) => link.internal !== false);
      if (!links.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: 'The observation carries no internal links.' };
      const index = pageIndex(obs);
      const redirecting = links.filter((link) => {
        const row = index.get(link.to);
        return row && Array.isArray(row.redirectChain) && row.redirectChain.length > 0;
      });
      const targets = unique(redirecting.map((link) => link.to));
      const observed = { internalLinks: links.length, linksToRedirects: redirecting.length };
      if (!targets.length) return { status: 'passed', observed, affectedUrls: [], explanation: 'No internal link points at a redirecting URL.' };
      return {
        status: 'failed',
        observed: { ...observed, links: redirecting.slice(0, 20) },
        affectedUrls: targets.slice(0, 50),
        explanation: redirecting.length + ' internal link(s) point at ' + targets.length + ' URL(s) that redirect.'
      };
    }
  },
  {
    id: 'chk-anchor-quality',
    version: 2,
    moduleId: 'mod-internal-linking',
    nodeIds: ['moc-internal-linking-descriptive-anchors', 'gseo-links-anchor-text', 'bseo-links-anchor'],
    name: 'Internal links with empty or generic anchor text',
    severity: 'low',
    capability: 'implemented',
    judgement: 'recommendation',
    scope: 'crawl',
    requires: ['internal links'],
    explanation: 'An internal link carries no anchor text, a generic phrase such as "click here", or the URL itself, so the link says little about the page it points to. This is advisory: anchor wording is a judgement about the reader, not a mechanical defect, and no ranking effect is claimed here.',
    limitation: 'Anchor text is read from the server HTML as plain text: an image-only link is reported as empty even when its image carries descriptive alt text.',
    action: 'Review each anchor and, where it reads poorly for a person, name the topic of the target page in the words a reader would use.',
    evidenceNote: 'Rests on the module\'s anchor nodes (Google and Bing anchor text documentation). It reports the recorded anchor, not a ranking effect.',
    evaluate(obs) {
      const links = linksOf(obs).filter((link) => link.internal !== false);
      if (!links.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: 'The observation carries no internal links.' };
      const weak = [];
      links.forEach((link) => {
        if (link.imageOnly === true) return;
        const kind = anchorIsWeak(link.anchor, link.to);
        if (kind) weak.push({ from: link.from, to: link.to, anchor: link.anchor || '', kind });
      });
      const observed = { internalLinks: links.length, weakAnchors: weak.length };
      if (!weak.length) return { status: 'passed', observed, affectedUrls: [], explanation: 'Every internal link carries anchor text that names its target.' };
      return {
        status: 'failed',
        observed: { ...observed, examples: weak.slice(0, 20) },
        affectedUrls: unique(weak.map((entry) => entry.from)).slice(0, 50),
        explanation: weak.length + ' internal link(s) carry empty, generic or URL anchor text.'
      };
    }
  },
  {
    id: 'chk-orphan-pages',
    version: 2,
    moduleId: 'mod-internal-linking',
    nodeIds: ['gseo-links-internal', 'moc-internal-linking-descriptive-anchors'],
    name: 'Indexable page with no internal link pointing at it',
    severity: 'medium',
    capability: 'implemented',
    judgement: 'observation',
    scope: 'crawl',
    requires: ['internal links', 'crawl results'],
    explanation: 'An indexable page that the crawl reached, or that the site submits in a sitemap, has no internal link from any other crawled page. Whether that is right is a judgement: a page can be deliberately unlinked.',
    limitation: 'Only links in the server HTML of the pages this crawl fetched are counted. A link from a page outside the crawl scope, or from a page the crawl never reached, is invisible here — so this is reported only when the crawl was complete. The start URL is excluded because nothing links to it.',
    action: 'Decide what the page is for: link to it from relevant content, or remove it from the sitemap and record that it is not meant to be found.',
    evidenceNote: 'Rests on the module\'s internal link nodes. The count is of links this crawl observed, over a complete crawl only.',
    evaluate(obs) {
      const pages = indexablePages(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      if (!linksOf(obs).length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: 'The observation carries no internal links, so inlinks cannot be counted.' };
      const summary = obs && obs.summary ? obs.summary : {};
      if (summary.truncated === true) {
        return {
          status: 'insufficient-data',
          observed: { truncated: true, stopReason: summary.stopReason || '', maxPages: summary.maxPages || null },
          affectedUrls: [],
          explanation: 'The crawl stopped before it finished (' + (summary.stopReason || 'limit') + '), so a page with no link found here may simply have been outside the crawl: no orphan is reported.'
        };
      }
      const counts = inlinkCounts(obs);
      const sitemap = new Set(sitemapEntries(obs).map((entry) => entry.loc));
      const entryUrl = (pagesOf(obs)[0] || {}).url;
      const orphans = pages.filter((page) => page.url !== entryUrl && (counts.get(page.url) || 0) === 0);
      const inSitemap = orphans.filter((page) => sitemap.has(page.url));
      const observed = {
        indexablePages: pages.length,
        linksCounted: linksOf(obs).length,
        orphanPages: orphans.length,
        orphansInSitemap: inSitemap.length
      };
      if (!orphans.length) return { status: 'passed', observed, affectedUrls: [], explanation: 'Every indexable page except the start URL has at least one internal link pointing at it.' };
      return {
        status: 'failed',
        observed,
        affectedUrls: unique(orphans.map((page) => page.url)).slice(0, 50),
        explanation: orphans.length + ' indexable page(s) have no internal link pointing at them' + (inSitemap.length ? ', ' + inSitemap.length + ' of them listed in the sitemap' : '') + '.'
      };
    }
  },
  {
    id: 'chk-crawl-depth',
    version: 2,
    moduleId: 'mod-internal-linking',
    nodeIds: ['gseo-links-internal'],
    name: 'Indexable page buried deep in the link graph',
    severity: 'low',
    capability: 'implemented',
    judgement: 'recommendation',
    scope: 'crawl',
    requires: ['crawl results', 'internal links'],
    explanation: 'An indexable page is first reached at four or more clicks from the start URL, so every path to it runs through other pages. This is advisory: how deep a page should sit is a judgement about the site, not a defect, and no crawl-budget or ranking effect is claimed here.',
    limitation: 'Depth is the shortest path this crawl found inside its own boundaries. A link the crawl did not follow (outside the scope, or past the page limit) could shorten it, so the check reports insufficient data on a truncated crawl.',
    action: 'Consider a shorter internal path to the page — a link from a hub or category page closer to the home page — if the page matters.',
    evidenceNote: 'Rests on the module\'s internal link nodes. The depth recorded is this crawl\'s own discovery depth.',
    evaluate(obs) {
      const pages = indexablePages(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      const summary = obs && obs.summary ? obs.summary : {};
      if (summary.truncated === true) {
        return { status: 'insufficient-data', observed: { truncated: true, maxPages: summary.maxPages || null, maxDepth: summary.maxDepth || null }, affectedUrls: [], explanation: 'The crawl stopped before it finished (page or depth limit), so the shortest path to a page is not known.' };
      }
      const deep = pages.filter((page) => Number(page.depth) >= 4);
      const observed = { indexablePages: pages.length, pagesAtDepthFourOrMore: deep.length };
      if (!deep.length) return { status: 'passed', observed, affectedUrls: [], explanation: 'Every indexable page was reached within three clicks of the start URL.' };
      return {
        status: 'failed',
        observed: { ...observed, depths: deep.map((page) => ({ url: page.url, depth: page.depth })).slice(0, 20) },
        affectedUrls: unique(deep.map((page) => page.url)).slice(0, 50),
        explanation: deep.length + ' indexable page(s) were first reached at four or more clicks from the start URL.'
      };
    }
  },

  // ---- mod-structured-data --------------------------------------------------------------------
  {
    id: 'chk-structured-data-invalid',
    version: 1,
    moduleId: 'mod-structured-data',
    nodeIds: ['moc-structured-data-schema-coverage', 'gaeo-entity-structured-data'],
    name: 'Structured data block that does not parse',
    severity: 'high',
    capability: 'implemented',
    judgement: 'defect',
    scope: 'crawl',
    requires: ['crawl results'],
    explanation: 'A JSON-LD block in the page does not parse as JSON, so the markup cannot be read by anything that consumes it.',
    limitation: 'Only JSON-LD blocks are parsed. Microdata and RDFa are not read, and a block that parses is not validated against a schema.',
    action: 'Correct the JSON-LD so it parses, then validate the block before publishing it.',
    evidenceNote: 'Rests on the module\'s structured data coverage action. A parse failure is a fact about the document.',
    evaluate(obs) {
      const pages = htmlPages(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      const invalid = [];
      let blocks = 0;
      pages.forEach((page) => {
        const list = page.html && Array.isArray(page.html.jsonLd) ? page.html.jsonLd : [];
        blocks += list.length;
        list.forEach((block) => {
          if (block && block.valid === false) invalid.push({ url: page.url, error: block.error || 'does not parse as JSON' });
        });
      });
      const observed = { jsonLdBlocks: blocks, invalidBlocks: invalid.length };
      if (!invalid.length) return { status: 'passed', observed, affectedUrls: [], explanation: blocks ? 'Every JSON-LD block on the crawled pages parses as JSON.' : 'No JSON-LD block was found, so none can fail to parse.' };
      return {
        status: 'failed',
        observed: { ...observed, blocks: invalid.slice(0, 20) },
        affectedUrls: unique(invalid.map((entry) => entry.url)),
        explanation: invalid.length + ' JSON-LD block(s) do not parse as JSON.'
      };
    }
  },
  {
    id: 'chk-structured-data-missing',
    version: 2,
    moduleId: 'mod-structured-data',
    nodeIds: ['gaeo-entity-structured-data', 'bseo-presentation-snippets'],
    name: 'Indexable page with no structured data at all',
    severity: 'medium',
    capability: 'implemented',
    judgement: 'observation',
    scope: 'crawl',
    requires: ['crawl results'],
    explanation: 'An indexable page carries no JSON-LD, microdata or RDFa markup. Missing structured data is not universally an SEO defect: plenty of pages need none, so this is an observation to weigh, not a finding of failure.',
    limitation: 'The check reports presence only. It says nothing about whether a type is appropriate for the page, whether its values match the visible content, or whether an enhanced presentation follows — the check that would validate a schema is blocked.',
    action: 'Decide whether this page needs structured data. If it does, add the type that describes what the page actually shows, with facts identical to the visible text; if not, record that it does not.',
    evidenceNote: 'Rests on the module\'s entity and snippet nodes. It is an inventory observation, not a claim about rich results.',
    evaluate(obs) {
      const pages = indexablePages(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      const missing = pages.filter((page) => {
        const html = page.html || {};
        const jsonLd = Array.isArray(html.jsonLd) ? html.jsonLd.length : 0;
        return jsonLd === 0 && Number(html.microdataItems || 0) === 0 && Number(html.rdfaItems || 0) === 0;
      });
      const observed = { indexablePages: pages.length, withoutStructuredData: missing.length };
      if (!missing.length) return { status: 'passed', observed, affectedUrls: [], explanation: 'Every indexable page carries at least one structured-data block.' };
      return {
        status: 'failed',
        observed,
        affectedUrls: unique(missing.map((page) => page.url)).slice(0, 50),
        explanation: missing.length + ' of ' + pages.length + ' indexable page(s) carry no structured data at all.'
      };
    }
  },
  {
    id: 'chk-structured-data-validation',
    version: 1,
    moduleId: 'mod-structured-data',
    nodeIds: ['moc-structured-data-schema-coverage', 'bseo-relevance-entities'],
    name: 'Structured data required properties and visible agreement',
    severity: 'medium',
    capability: 'blocked',
    judgement: 'observation',
    scope: 'crawl',
    blockedReason: 'No structured-data validator is implemented: required properties per type, values matching the visible content and one name per entity are not checked in this build.',
    requires: ['schema validator'],
    explanation: 'Whether each structured-data block carries the properties its type requires and whether its values match what the page shows.',
    limitation: 'A blocked check observes nothing.',
    action: 'Add a schema validator step to the audit before this check can run.',
    evidenceNote: 'Rests on the module\'s schema coverage action and its entity nodes.'
  },

  // ---- mod-content-relevance: the page's own statement of its topic ---------------------------
  // These read what the page says about itself in the head and the heading structure. They do not
  // judge relevance: there is no target query and no relevance review behind them.
  {
    id: 'chk-title-missing-or-duplicate',
    version: 2,
    moduleId: 'mod-content-relevance',
    nodeIds: ['gseo-relevance-text-match', 'bseo-relevance-entities'],
    name: 'Missing or duplicate page title',
    severity: 'medium',
    capability: 'implemented',
    judgement: 'observation',
    scope: 'crawl',
    requires: ['crawl results'],
    explanation: 'An indexable page has no title element, or two indexable pages carry the same title. The title is the page\'s own statement of its topic. This is an observation that needs a person: the wording is the site owner\'s to decide, and two pages sharing a title can be deliberate.',
    limitation: 'The check reads the title text only: length, wording, keyword placement and whether it matches a query are not judged here, and no title length limit is asserted.',
    action: 'Decide the intended title for each page and write it — distinct from every other page on the site. The audit never generates replacement wording.',
    evidenceNote: 'Rests on the module\'s text-match and entity nodes. A presence and duplication observation, not a relevance verdict.',
    evaluate(obs) {
      const pages = indexablePages(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      const missing = pages.filter((page) => !(page.html && page.html.title));
      const byTitle = new Map();
      pages.forEach((page) => {
        const title = String((page.html && page.html.title) || '').trim().toLowerCase();
        if (!title) return;
        const list = byTitle.get(title) || [];
        list.push(page.url);
        byTitle.set(title, list);
      });
      const duplicated = [...byTitle.entries()].filter(([, urls]) => urls.length > 1);
      const observed = {
        indexablePages: pages.length,
        missingTitle: missing.length,
        duplicateTitles: duplicated.length,
        pagesSharingATitle: duplicated.reduce((total, [, urls]) => total + urls.length, 0)
      };
      if (!missing.length && !duplicated.length) {
        return { status: 'passed', observed, affectedUrls: [], explanation: 'Every indexable page carries a title and no two pages share one.' };
      }
      const affected = unique([...missing.map((page) => page.url), ...duplicated.flatMap(([, urls]) => urls)]);
      return {
        status: 'failed',
        observed: { ...observed, missing: missing.map((page) => page.url), duplicated: duplicated.map(([title, urls]) => ({ title, urls })).slice(0, 20) },
        affectedUrls: affected.slice(0, 50),
        explanation: missing.length + ' indexable page(s) carry no title and ' + duplicated.length + ' title(s) are shared by more than one page.'
      };
    }
  },
  {
    id: 'chk-meta-description-missing-or-duplicate',
    version: 2,
    moduleId: 'mod-content-relevance',
    nodeIds: ['gseo-relevance-text-match', 'gseo-quality-helpful-core'],
    name: 'Missing or duplicate meta description',
    severity: 'low',
    capability: 'implemented',
    judgement: 'observation',
    scope: 'crawl',
    requires: ['crawl results'],
    explanation: 'An indexable page carries no meta description, or several pages share the same one. A description is optional: its absence is a fact about the head, and whether a change is worth making is a judgement for the site owner.',
    limitation: 'Presence and duplication only. Whether an engine uses the description it was given is not observed here, and no length limit is asserted.',
    action: 'Decide the intended description for each page and write it, keeping the descriptions distinct. The audit never generates replacement wording.',
    evidenceNote: 'Rests on the module\'s text-match node. It reports what the head declares.',
    evaluate(obs) {
      const pages = indexablePages(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      const missing = pages.filter((page) => !(page.html && page.html.metaDescription));
      const byText = new Map();
      pages.forEach((page) => {
        const value = String((page.html && page.html.metaDescription) || '').trim().toLowerCase();
        if (!value) return;
        const list = byText.get(value) || [];
        list.push(page.url);
        byText.set(value, list);
      });
      const duplicated = [...byText.entries()].filter(([, urls]) => urls.length > 1);
      const observed = { indexablePages: pages.length, missingDescription: missing.length, duplicateDescriptions: duplicated.length };
      if (!missing.length && !duplicated.length) {
        return { status: 'passed', observed, affectedUrls: [], explanation: 'Every indexable page carries a meta description and no two pages share one.' };
      }
      const affected = unique([...missing.map((page) => page.url), ...duplicated.flatMap(([, urls]) => urls)]);
      return {
        status: 'failed',
        observed: { ...observed, missing: missing.map((page) => page.url), duplicated: duplicated.map(([text, urls]) => ({ text, urls })).slice(0, 20) },
        affectedUrls: affected.slice(0, 50),
        explanation: missing.length + ' indexable page(s) carry no meta description and ' + duplicated.length + ' description(s) are shared by more than one page.'
      };
    }
  },

  {
    id: 'chk-heading-structure',
    version: 2,
    moduleId: 'mod-content-relevance',
    nodeIds: ['moc-content-relevance-answer-first', 'gseo-quality-helpful-core'],
    name: 'Missing or repeated first-level heading',
    severity: 'low',
    capability: 'implemented',
    judgement: 'observation',
    scope: 'crawl',
    requires: ['crawl results'],
    explanation: 'An indexable page carries no h1 element, or more than one h1, so the page does not state one main topic in its heading structure. Heading use is a presentation judgement: a missing h1 is not by itself a defect.',
    limitation: 'The check reads the h1 count from the server HTML only. Heading wording, heading order and the content under each heading are not judged.',
    action: 'Decide the heading structure for each page: one h1 that names its topic, with h2 and below for the sections under it. The audit never writes the wording.',
    evidenceNote: 'Rests on the module\'s answer-first node. A structure observation, not a relevance verdict.',
    evaluate(obs) {
      const pages = indexablePages(obs);
      if (!pages.length) return { status: 'insufficient-data', observed: {}, affectedUrls: [], explanation: MISSING_PAGE_DATA };
      const count = (page) => Number((page.html && page.html.headings && page.html.headings.counts && page.html.headings.counts.h1) || 0);
      const none = pages.filter((page) => count(page) === 0);
      const several = pages.filter((page) => count(page) > 1);
      const observed = { indexablePages: pages.length, withoutH1: none.length, withSeveralH1: several.length };
      if (!none.length && !several.length) return { status: 'passed', observed, affectedUrls: [], explanation: 'Every indexable page carries exactly one h1.' };
      return {
        status: 'failed',
        observed: { ...observed, withoutH1Urls: none.map((page) => page.url).slice(0, 20), withSeveralH1Urls: several.map((page) => page.url).slice(0, 20) },
        affectedUrls: unique([...none, ...several].map((page) => page.url)).slice(0, 50),
        explanation: none.length + ' indexable page(s) carry no h1 and ' + several.length + ' carry more than one.'
      };
    }
  },

  // ---- checks whose capability is missing in this build ------------------------------------------
  // Each one names the module and nodes it belongs to and states, in words, what is missing. None
  // of them returns a pass or a fail, and none of them is quietly dropped from the plan.
  {
    id: 'chk-index-coverage',
    version: 1,
    moduleId: 'mod-monitoring',
    nodeIds: ['moc-monitoring-per-engine-visibility', 'gseo-index-selection', 'gseo-discovery-sitemaps', 'bseo-index-url-inspection'],
    name: 'Index coverage and URL inspection per engine',
    severity: 'high',
    capability: 'blocked',
    judgement: 'observation',
    scope: 'crawl',
    blockedReason: 'Search Console is a placeholder interface (int-gsc): no index status has been read. Indexation is never inferred from a robots directive or from a crawl.',
    requires: ['Search Console'],
    explanation: 'Whether an engine has indexed a URL, which canonical it selected and what its crawl reported.',
    limitation: 'A blocked check observes nothing.',
    action: 'Connect Search Console read-only and record a read test before this check can run.',
    evidenceNote: 'Rests on the module\'s indexing nodes. A directive observed by a crawl is not an index state.'
  },
  {
    id: 'chk-core-web-vitals',
    version: 1,
    moduleId: 'mod-page-experience',
    nodeIds: ['moc-page-experience-core-web-vitals', 'gseo-experience-cwv', 'bseo-experience-cwv'],
    name: 'Core Web Vitals by template',
    severity: 'medium',
    capability: 'blocked',
    judgement: 'observation',
    scope: 'crawl',
    blockedReason: 'No field or lab data is available: Search Console and GA4 are placeholder interfaces and the crawl measures response time only, not LCP, INP or CLS.',
    requires: ['field data', 'lab data', 'renderer'],
    explanation: 'Whether LCP, INP or CLS fails on a template and which resource is responsible.',
    limitation: 'A blocked check observes nothing: response time is recorded as a crawl characteristic, not as a Core Web Vitals metric.',
    action: 'Connect Search Console or GA4 read-only, or add a lab measurement step, before this check can run.',
    evidenceNote: 'Rests on the module\'s Core Web Vitals nodes.'
  },
  {
    id: 'chk-mobile-parity',
    version: 1,
    moduleId: 'mod-page-experience',
    nodeIds: ['gseo-experience-mobile', 'bseo-experience-mobile'],
    name: 'Mobile and desktop templates carry the same content',
    severity: 'medium',
    capability: 'blocked',
    judgement: 'observation',
    scope: 'crawl',
    blockedReason: 'No mobile render is implemented: the crawl reads one server response with one user agent and compares nothing across devices.',
    requires: ['renderer', 'device emulation'],
    explanation: 'Whether the mobile template shows the same primary content as the desktop one.',
    limitation: 'A blocked check observes nothing.',
    action: 'Add a mobile user-agent and a rendered comparison to the crawl before this check can run.',
    evidenceNote: 'Rests on the module\'s mobile nodes.'
  },
  {
    id: 'chk-content-relevance',
    version: 1,
    moduleId: 'mod-content-relevance',
    nodeIds: ['moc-content-relevance-answer-first', 'gseo-relevance-text-match'],
    name: 'Page content against the query it targets',
    severity: 'medium',
    capability: 'blocked',
    judgement: 'observation',
    scope: 'crawl',
    blockedReason: 'Needs a target query and a relevance judgement: the engine compares no content with a query and judges no passage, and word count alone is not a finding.',
    requires: ['target queries', 'relevance review'],
    explanation: 'Whether the page answers the query it targets in its opening section, with the entities the topic needs.',
    limitation: 'A blocked check observes nothing. Word count and heading count are recorded as page characteristics only.',
    action: 'Bring a target query per URL and a human or model review step before this check can run.',
    evidenceNote: 'Rests on the module\'s relevance nodes.'
  },
  {
    id: 'chk-ai-extractability',
    version: 1,
    moduleId: 'mod-ai-extractability',
    nodeIds: ['moc-ai-extractability-self-contained-passages', 'gaeo-extraction-passage'],
    name: 'Answer passage extraction',
    severity: 'medium',
    capability: 'blocked',
    judgement: 'observation',
    scope: 'crawl',
    blockedReason: 'No extraction test is implemented: the engine does not extract a passage, test it in isolation or compare it with a question.',
    requires: ['extraction step'],
    explanation: 'Whether an answer sits in one self-contained passage under a heading that states the question.',
    limitation: 'A blocked check observes nothing.',
    action: 'Add a passage extraction step to the audit before this check can run.',
    evidenceNote: 'Rests on the module\'s extraction nodes.'
  },
  {
    id: 'chk-authority-signals',
    version: 1,
    moduleId: 'mod-authority-entity',
    nodeIds: ['moc-authority-entity-ownership-signals', 'gseo-authority-expertise', 'bseo-authority-verification'],
    name: 'Authorship, ownership and identity signals',
    severity: 'medium',
    capability: 'blocked',
    judgement: 'observation',
    scope: 'crawl',
    blockedReason: 'Needs a human review: whether an authorship or ownership claim is verifiable and consistent across the site and the engine surfaces is not decided by a crawl.',
    requires: ['human review', 'entity comparison'],
    explanation: 'Whether authorship, ownership and identity claims are verifiable, consistent and linked from the pages that carry them.',
    limitation: 'A blocked check observes nothing.',
    action: 'Review the authority pages by hand against a recorded checklist before automating any of it.',
    evidenceNote: 'Rests on the module\'s authority nodes.'
  },
  {
    id: 'chk-date-consistency',
    version: 1,
    moduleId: 'mod-freshness',
    nodeIds: ['moc-freshness-update-policy', 'gseo-freshness-recrawl', 'bseo-freshness-recrawl'],
    name: 'Visible date, structured-data date and sitemap lastmod agree',
    severity: 'low',
    capability: 'blocked',
    judgement: 'observation',
    scope: 'crawl',
    blockedReason: 'The crawl records sitemap lastmod only: a visible update date and a structured-data date are not extracted, so the three cannot be compared.',
    requires: ['date extraction', 'structured-data dates'],
    explanation: 'Whether the date a page shows, the date its structured data states and its sitemap lastmod are the same date.',
    limitation: 'A blocked check observes nothing.',
    action: 'Add visible-date and datePublished/dateModified extraction before this check can run.',
    evidenceNote: 'Rests on the module\'s freshness nodes.'
  },
  {
    id: 'chk-citation-corroboration',
    version: 1,
    moduleId: 'mod-ai-citability',
    nodeIds: ['moc-ai-citability-first-party-evidence', 'gaeo-corroboration-primary'],
    name: 'Claims with a named first-party source',
    severity: 'medium',
    capability: 'blocked',
    judgement: 'observation',
    scope: 'crawl',
    blockedReason: 'Needs an external corroboration search and a claim inventory: this build runs neither, and no citation is assumed from the presence of a page.',
    requires: ['claim inventory', 'corroboration search'],
    explanation: 'Which claims a page makes, whether each carries a named source, and how other sources state the same claim.',
    limitation: 'A blocked check observes nothing.',
    action: 'Add a claim inventory step and a corroboration read before this check can run.',
    evidenceNote: 'Rests on the module\'s citability nodes.'
  },
  {
    id: 'chk-governance-evidence-log',
    version: 1,
    moduleId: 'mod-governance',
    nodeIds: ['moc-governance-evidence-log', 'gseo-retrieval-systems'],
    name: 'Change record with a before and after measurement',
    severity: 'low',
    capability: 'blocked',
    judgement: 'observation',
    scope: 'crawl',
    blockedReason: 'A change record needs the private backend (int-supabase) and a change that was made: this run makes no change and stores no measurement snapshot.',
    requires: ['private backend', 'a recorded change'],
    explanation: 'Which change was made, on which page, on which date, and the measurement that followed it.',
    limitation: 'A blocked check observes nothing. The audit never changes a website.',
    action: 'Authorise the private store and a change log before this check can run.',
    evidenceNote: 'Rests on the module\'s evidence log node.'
  }
];

// ---- running the checks -------------------------------------------------------------------------

export function checkIndex() {
  return new Map(CHECKS.map((check) => [check.id, check]));
}

// The metadata a snapshot, a bridge response or a test can carry without the evaluate functions.
export function checkMeta(check) {
  return {
    id: check.id,
    version: check.version,
    moduleId: check.moduleId,
    nodeIds: [...check.nodeIds],
    name: check.name,
    severity: check.severity,
    capability: check.capability,
    judgement: judgementOf(check),
    scope: check.scope || 'crawl',
    requires: [...check.requires],
    explanation: check.explanation,
    limitation: check.limitation,
    action: check.action,
    evidenceNote: check.evidenceNote,
    blockedReason: check.blockedReason || ''
  };
}

export function judgementOf(check) {
  return check && FINDING_JUDGEMENTS.includes(check.judgement) ? check.judgement : 'observation';
}

// Evaluate every declared check against one observation. A blocked check returns `blocked` with
// its reason and observes nothing; an implemented check that throws returns `insufficient-data`,
// never a pass: a check that could not read the data cannot clear a site.
//
// Two M11 rules are applied here, once, for every check:
//   - a `failed` result from an observation or a recommendation is reported as `observed`: only a
//     declared defect can be reported as a failure;
//   - on a truncated crawl a `passed` result is reported as `insufficient-data`: a pass over a
//     partial crawl is not a pass and it resolves no task. A source-scoped check (robots.txt, a
//     sitemap) is read in full before any page limit applies, so it is unaffected.
export function evaluateChecks(obs, options) {
  const opts = options || {};
  const observation = obs || {};
  const complete = crawlNotTruncated(observation);
  const truncated = observation && observation.summary ? observation.summary : {};
  const findings = CHECKS.map((check) => {
    const judgement = judgementOf(check);
    const scope = CHECK_SCOPES.includes(check.scope) ? check.scope : 'crawl';
    const base = {
      checkId: check.id,
      checkVersion: check.version,
      moduleId: check.moduleId,
      nodeIds: [...check.nodeIds],
      capability: check.capability,
      judgement,
      scope,
      complete,
      severity: check.severity,
      title: check.name,
      action: check.action,
      evidenceNote: check.evidenceNote,
      requires: [...check.requires],
      limitation: check.limitation
    };
    if (check.capability !== 'implemented') {
      return {
        ...base,
        status: check.capability === 'blocked' ? 'blocked' : 'not-implemented',
        observed: {},
        affectedUrls: [],
        explanation: check.blockedReason || check.explanation,
        blockedReason: check.blockedReason || ''
      };
    }
    let result;
    try {
      result = typeof check.evaluate === 'function' ? check.evaluate(observation) : null;
    } catch (error) {
      result = {
        status: 'insufficient-data',
        observed: {},
        affectedUrls: [],
        explanation: 'The check could not read the observation (' + String(error && error.message ? error.message : error) + ').'
      };
    }
    let status = result && FINDING_STATUSES.includes(result.status) ? result.status : 'insufficient-data';
    let explanation = (result && result.explanation) || check.explanation;
    if (status === 'failed' && judgement !== 'defect') status = 'observed';
    if (status === 'passed' && !complete && scope === 'crawl') {
      status = 'insufficient-data';
      explanation = explanation + ' The crawl was incomplete (' + (truncated.stopReason || 'limit') +
        '), so this reading is not a pass and it resolves no task.';
    }
    return {
      ...base,
      status,
      observed: (result && result.observed) || {},
      affectedUrls: (result && Array.isArray(result.affectedUrls)) ? result.affectedUrls : [],
      explanation
    };
  });
  return { findings, summary: findingSummary(findings), engineVersion: opts.engineVersion || ENGINE_VERSION, complete };
}

export function findingSummary(findings) {
  const list = Array.isArray(findings) ? findings : [];
  const byStatus = {};
  FINDING_STATUSES.forEach((status) => { byStatus[status] = 0; });
  const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
  const byJudgement = {};
  FINDING_JUDGEMENTS.forEach((judgement) => { byJudgement[judgement] = 0; });
  const affected = new Set();
  list.forEach((finding) => {
    if (byStatus[finding.status] === undefined) byStatus[finding.status] = 0;
    byStatus[finding.status] += 1;
    if (finding.judgement && byJudgement[finding.judgement] !== undefined) byJudgement[finding.judgement] += 1;
    if (finding.status === 'failed' || finding.status === 'observed') {
      (finding.affectedUrls || []).forEach((url) => affected.add(url));
    }
    if (finding.status === 'failed') {
      bySeverity[finding.severity] = (bySeverity[finding.severity] || 0) + 1;
    }
  });
  return {
    total: list.length,
    byStatus,
    bySeverity,
    byJudgement,
    failed: byStatus.failed || 0,
    observed: byStatus.observed || 0,
    passed: byStatus.passed || 0,
    blocked: (byStatus.blocked || 0) + (byStatus['not-implemented'] || 0),
    insufficientData: byStatus['insufficient-data'] || 0,
    affectedUrls: affected.size
  };
}

// ---- what the audit covers, module by module ---------------------------------------------------
//
// A module is never promoted to operational because one of its checks runs: this reading says how
// many of the checks declared for a module are implemented in this build and how many are blocked.
// The module's own maturity stays with the M8 registry and the orchestration plan.

export function checkCoverage(modulesDoc) {
  const modules = modulesDoc && Array.isArray(modulesDoc.modules) ? modulesDoc.modules : [];
  const known = new Set(modules.map((module) => module.id));
  const rows = modules.map((module) => {
    const own = CHECKS.filter((check) => check.moduleId === module.id);
    const implemented = own.filter((check) => check.capability === 'implemented');
    const blocked = own.filter((check) => check.capability !== 'implemented');
    let state = 'no-checks';
    if (implemented.length && !blocked.length) state = 'checks-implemented';
    else if (implemented.length && blocked.length) state = 'partial';
    else if (blocked.length) state = 'blocked';
    return {
      moduleId: module.id,
      name: module.name || module.id,
      priority: Number(module.priority) || 0,
      maturity: module.maturity || 'planned',
      checks: own.length,
      implemented: implemented.length,
      blocked: blocked.length,
      state,
      implementedCheckIds: implemented.map((check) => check.id),
      blockedCheckIds: blocked.map((check) => check.id)
    };
  });
  // A check that names a module the registry does not know is a definition fault: it is reported
  // here and the validator fails on it, rather than the check silently disappearing.
  const orphaned = CHECKS.filter((check) => !known.has(check.moduleId));
  const counts = {
    modules: rows.length,
    modulesWithChecks: rows.filter((row) => row.checks > 0).length,
    fullyImplemented: rows.filter((row) => row.state === 'checks-implemented').length,
    partial: rows.filter((row) => row.state === 'partial').length,
    blockedOnly: rows.filter((row) => row.state === 'blocked').length,
    noChecks: rows.filter((row) => row.state === 'no-checks').length,
    checks: CHECKS.length,
    implemented: CHECKS.filter((check) => check.capability === 'implemented').length,
    blocked: CHECKS.filter((check) => check.capability !== 'implemented').length,
    orphaned: orphaned.length
  };
  return { rows, counts, orphaned };
}

export const COVERAGE_STATE_LABELS = {
  'checks-implemented': 'Every declared check runs',
  partial: 'Partly implemented',
  blocked: 'Blocked — no check runs',
  'no-checks': 'No check declared'
};
export const COVERAGE_STATE_BADGES = {
  'checks-implemented': 'badge-confirmed',
  partial: 'badge-evidence',
  blocked: 'badge-suspected',
  'no-checks': 'badge-evidence'
};

// ---- the optimisation task engine ----------------------------------------------------------------
//
// A failed finding becomes one persistent task for one website. The task id is derived from the
// website and the check, so a defect that recurs on the next crawl updates the same task and a
// defect that clears on a re-crawl resolves it. Nothing here performs the work: the engine writes
// a task, and a person or a later module does the change.
//
// Priority is deterministic and documented: severity first, then how many URLs the issue touches,
// then the module's declared execution priority from the M8 registry. Ties break on the check id,
// so the same findings always produce the same order.

export function taskIdFor(websiteId, checkId) {
  return 'task-' + String(websiteId || '') + '-' + String(checkId || '');
}

export function scopeBucket(count) {
  const n = Number(count) || 0;
  if (n >= 10) return 3;
  if (n >= 4) return 2;
  if (n >= 1) return 1;
  return 0;
}

const BUCKET_LABELS = { 3: '10 or more URLs', 2: '4 to 9 URLs', 1: '1 to 3 URLs', 0: 'no URL listed' };

export function priorityOf(finding, modulePriority) {
  const severity = SEVERITIES.includes(finding && finding.severity) ? finding.severity : 'low';
  const severityWeight = SEVERITY_WEIGHT[severity];
  const urls = finding && Array.isArray(finding.affectedUrls) ? finding.affectedUrls.length : 0;
  const bucket = scopeBucket(urls);
  const priority = Number(modulePriority) || 0;
  const moduleTerm = Math.max(0, 120 - priority);
  const score = severityWeight * 1000 + bucket * 100 + moduleTerm;
  let band = 'P4';
  if (severity === 'critical' || (severity === 'high' && bucket === 3)) band = 'P1';
  else if (severity === 'high' || (severity === 'medium' && bucket === 3)) band = 'P2';
  else if (severity === 'medium') band = 'P3';
  return {
    score,
    band,
    severity,
    severityWeight,
    affectedUrls: urls,
    scopeBucket: bucket,
    modulePriority: priority,
    rationale: severity + ' severity (weight ' + severityWeight + ') × 1000 + ' + urls + ' affected URL(s) (' +
      BUCKET_LABELS[bucket] + ', bucket ' + bucket + ') × 100 + module priority ' + priority + ' (120 − ' + priority +
      ') = ' + score + '. Band ' + band + ' (' + PRIORITY_BAND_LABELS[band] + ').'
  };
}

function moduleContext(modulesDoc) {
  const priorities = new Map();
  const dependencies = new Map();
  const names = new Map();
  const maturities = new Map();
  if (!modulesDoc || !Array.isArray(modulesDoc.modules)) return { priorities, dependencies, names, maturities };
  planModules(modulesDoc);
  modulesDoc.modules.forEach((module) => {
    priorities.set(module.id, Number(module.priority) || 0);
    names.set(module.id, module.name || module.id);
    maturities.set(module.id, module.maturity || 'planned');
    dependencies.set(module.id, Array.isArray(module.dependsOn) ? [...module.dependsOn] : []);
  });
  return { priorities, dependencies, names, maturities };
}

export function verificationFor(checkId, affectedUrls) {
  const urls = Array.isArray(affectedUrls) ? affectedUrls : [];
  return {
    checkId,
    how: 'Re-run the crawl and the audit for this website (npm run audit -- run --website <id>). The task resolves when ' +
      checkId + ' passes on the re-crawl: the URLs listed answer as the check requires.',
    urls: urls.slice(0, 10),
    urlCount: urls.length
  };
}

// Build the task list for one audit run. `context` carries the website, the run, the module
// registry (for priority and dependencies) and the tasks already recorded for that website.
export function buildTasks(findings, context) {
  const ctx = context || {};
  const websiteId = String(ctx.websiteId || '');
  const runId = String(ctx.runId || '');
  const at = ctx.at || new Date().toISOString();
  const modules = moduleContext(ctx.modulesDoc);
  const existing = Array.isArray(ctx.existingTasks) ? ctx.existingTasks : [];
  const tasks = new Map(existing.map((task) => [task.id, task]));
  const created = [];
  const updated = [];
  const resolved = [];

  (Array.isArray(findings) ? findings : []).forEach((finding) => {
    const id = taskIdFor(websiteId, finding.checkId);
    const prior = tasks.get(id);
    const judgement = finding.judgement === 'defect' ? 'defect' : (finding.judgement || 'observation');
    // A confirmed defect and an observed condition both create a task, because both are work for a
    // person. They are not the same thing: only a defect is a failure, and an observed condition
    // carries the judgement flag so nothing downstream treats it as one.
    const actionable = finding.status === 'failed' || finding.status === 'observed';

    if (actionable) {
      const priority = priorityOf(finding, modules.priorities.get(finding.moduleId));
      const dependencyIds = modules.dependencies.get(finding.moduleId) || [];
      const dependencies = dependencyIds.map((moduleId) => ({
        moduleId,
        name: modules.names.get(moduleId) || moduleId,
        maturity: modules.maturities.get(moduleId) || 'planned',
        reason: 'Declared dependency of this module: it runs first in the orchestration plan.'
      }));
      const verification = verificationFor(finding.checkId, finding.affectedUrls);
      const judgementFlag = judgement !== 'defect';

      if (!prior) {
        const task = {
          id,
          websiteId,
          checkId: finding.checkId,
          checkVersion: finding.checkVersion,
          moduleId: finding.moduleId,
          nodeIds: [...(finding.nodeIds || [])],
          title: finding.title,
          issue: finding.explanation,
          action: finding.action,
          severity: finding.severity,
          judgement,
          judgementRequired: judgementFlag,
          findingStatus: finding.status,
          priority,
          affectedUrls: [...(finding.affectedUrls || [])],
          status: 'open',
          firstRunId: runId,
          lastRunId: runId,
          runIds: runId ? [runId] : [],
          timesSeen: 1,
          findingId: runId ? 'find-' + runId + '-' + finding.checkId : '',
          createdAt: at,
          updatedAt: at,
          dependencies,
          verification,
          resolution: null,
          history: [{ at, runId, event: 'created', note: finding.explanation }]
        };
        tasks.set(id, task);
        created.push(task);
        return;
      }

      const runIds = Array.isArray(prior.runIds) ? [...prior.runIds] : [];
      const fresh = Boolean(runId) && !runIds.includes(runId);
      if (fresh) runIds.push(runId);
      let status = prior.status;
      let event = fresh ? 'recurred' : 'rechecked';
      let note = finding.explanation;
      if (prior.status === 'resolved') {
        status = 'open';
        event = 'reopened';
        note = (judgementFlag ? 'The condition was observed again after the task was resolved: ' : 'The defect was observed again after the task was resolved: ') + finding.explanation;
      } else if (prior.status === 'dismissed') {
        event = 'recurred-after-dismissal';
        note = (judgementFlag ? 'The condition was observed again after the task was dismissed: ' : 'The defect was observed again after the task was dismissed: ') + finding.explanation;
      }
      const history = Array.isArray(prior.history) ? [...prior.history] : [];
      if (fresh || status !== prior.status) history.push({ at, runId, event, note });
      const task = {
        ...prior,
        checkVersion: finding.checkVersion,
        nodeIds: [...(finding.nodeIds || [])],
        title: finding.title,
        issue: finding.explanation,
        action: finding.action,
        severity: finding.severity,
        judgement,
        judgementRequired: judgementFlag,
        findingStatus: finding.status,
        priority,
        affectedUrls: [...(finding.affectedUrls || [])],
        status,
        lastRunId: runId || prior.lastRunId,
        runIds,
        timesSeen: fresh ? (Number(prior.timesSeen) || 0) + 1 : (Number(prior.timesSeen) || 1),
        findingId: runId ? 'find-' + runId + '-' + finding.checkId : prior.findingId,
        updatedAt: fresh ? at : prior.updatedAt,
        dependencies,
        verification,
        resolution: status === 'open' || status === 'in-progress' ? null : (prior.resolution || null),
        history
      };
      tasks.set(id, task);
      updated.push(task);
      return;
    }

    // A check that passed on this run resolves a task that was still open — but only when the run
    // actually covered the site. Nothing else closes a task: insufficient data, an incomplete crawl
    // and a blocked capability leave it exactly as it was.
    if (finding.status === 'passed' && finding.complete !== false && prior && (prior.status === 'open' || prior.status === 'in-progress')) {
      const runIds = Array.isArray(prior.runIds) ? [...prior.runIds] : [];
      if (runId && !runIds.includes(runId)) runIds.push(runId);
      const history = Array.isArray(prior.history) ? [...prior.history] : [];
      history.push({ at, runId, event: 'resolved', note: 'The check passed on a re-crawl: ' + finding.explanation });
      const task = {
        ...prior,
        checkVersion: finding.checkVersion,
        affectedUrls: [],
        status: 'resolved',
        lastRunId: runId || prior.lastRunId,
        runIds,
        findingId: runId ? 'find-' + runId + '-' + finding.checkId : prior.findingId,
        updatedAt: at,
        resolution: { runId, at, checkId: finding.checkId, note: 'Resolved by a re-crawl: ' + finding.explanation },
        history
      };
      tasks.set(id, task);
      resolved.push(task);
    }
  });

  const all = [...tasks.values()];
  return { tasks: all, created, updated, resolved, ordered: orderTasks(all) };
}

// Highest score first; ties break on the check id so the order is the same on every machine.
export function orderTasks(tasks) {
  return [...(Array.isArray(tasks) ? tasks : [])].sort((a, b) => {
    const byScore = (Number(b.priority && b.priority.score) || 0) - (Number(a.priority && a.priority.score) || 0);
    if (byScore !== 0) return byScore;
    return String(a.id).localeCompare(String(b.id));
  });
}

export function taskSummary(tasks) {
  const list = Array.isArray(tasks) ? tasks : [];
  const byStatus = {};
  TASK_STATUSES.forEach((status) => { byStatus[status] = 0; });
  const byBand = { P1: 0, P2: 0, P3: 0, P4: 0 };
  list.forEach((task) => {
    byStatus[task.status] = (byStatus[task.status] || 0) + 1;
    const band = task.priority && task.priority.band;
    if (band && byBand[band] !== undefined) byBand[band] += 1;
  });
  const open = list.filter((task) => task.status === 'open' || task.status === 'in-progress');
  const urls = new Set();
  open.forEach((task) => (task.affectedUrls || []).forEach((url) => urls.add(url)));
  return {
    total: list.length,
    byStatus,
    byBand,
    open: open.length,
    resolved: byStatus.resolved || 0,
    dismissed: byStatus.dismissed || 0,
    openUrls: urls.size
  };
}



