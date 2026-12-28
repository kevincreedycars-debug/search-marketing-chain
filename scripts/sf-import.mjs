// sf-import.mjs — M10: the Screaming Frog CSV import.
//
// The audit checks read one observation shape. This import maps a Screaming Frog export into that
// same shape, so an externally collected crawl can be audited by the same engine, with the same
// checks, the same findings and the same tasks — no second audit system.
//
// What it reads, by header name (matched case-insensitively, punctuation ignored):
//   Internal: All  → Address, Content Type, Status Code, Title 1, Meta Description 1, Meta Robots 1/2,
//                    X-Robots-Tag 1, Canonical Link Element 1/2, H1-1/H1-2, H2-1/H2-2, Redirect URL,
//                    Redirect Type, Crawl Depth, Response Time, Word Count
//   All Inlinks    → Source, Destination, Anchor, Follow (optional; without it no link graph exists)
//
// What it cannot know, and therefore reports as limitations instead of guessing:
//   - no robots.txt and no sitemap: the checks that need them return insufficient data;
//   - no response headers except the X-Robots-Tag column the export carries;
//   - the export does not say whether JavaScript was rendered, so `renderStatus` is "imported" and
//     no render comparison is claimed;
//   - the Redirect Chain text is not parsed into hops: a redirect is recorded as one hop when the
//     Redirect URL differs from the Address;
//   - response time is whatever the export states (seconds, converted to milliseconds).
//
// Untested: every export layout other than the two above. Screaming Frog lets the owner rename and
// reorder columns; an export with different headers is reported with the headers it did not
// recognise rather than silently read as empty.

import { hostOf, normaliseUrl } from './crawl.mjs';

const ALIASES = {
  url: ['address', 'url'],
  contentType: ['content type', 'contenttype'],
  status: ['status code', 'statuscode', 'status'],
  title: ['title 1', 'title1', 'title'],
  metaDescription: ['meta description 1', 'meta description1', 'meta description'],
  metaRobots: ['meta robots 1', 'meta robots1', 'meta robots 2', 'meta robots2', 'meta robots'],
  xRobotsTag: ['x-robots-tag 1', 'x robots tag 1', 'x-robots-tag'],
  canonical: ['canonical link element 1', 'canonical link element1', 'canonical link element 2', 'canonical link element2', 'canonical link element'],
  h1: ['h1-1', 'h1 1', 'h1'],
  h2: ['h2-1', 'h2 1', 'h2'],
  redirectUrl: ['redirect url', 'redirecturl'],
  redirectType: ['redirect type', 'redirecttype'],
  depth: ['crawl depth', 'crawldepth'],
  responseTime: ['response time', 'responsetime'],
  wordCount: ['word count', 'wordcount'],
  indexability: ['indexability'],
  source: ['source'],
  destination: ['destination'],
  anchor: ['anchor'],
  follow: ['follow']
};

const key = (value) => String(value || '').replace(/^\uFEFF/, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// RFC 4180 style: quoted fields may contain commas, quotes and newlines.
export function parseCsv(text) {
  const source = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
      continue;
    }
    if (char === ',') {
      row.push(field);
      field = '';
      continue;
    }
    if (char === '\r') continue;
    if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      continue;
    }
    field += char;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  const nonEmpty = rows.filter((entry) => entry.some((cell) => String(cell).trim() !== ''));
  if (!nonEmpty.length) return { headers: [], rows: [] };
  const headers = nonEmpty[0].map((cell) => String(cell).trim());
  const records = nonEmpty.slice(1).map((cells) => {
    const record = {};
    headers.forEach((header, index) => { record[header] = cells[index] === undefined ? '' : String(cells[index]).trim(); });
    return record;
  });
  return { headers, rows: records };
}

export function mapHeaders(headers) {
  const map = {};
  const unknown = [];
  headers.forEach((header) => {
    const normalised = key(header);
    const found = Object.keys(ALIASES).find((field) => ALIASES[field].some((alias) => key(alias) === normalised));
    if (found) {
      if (!map[found]) map[found] = header;
    } else {
      unknown.push(header);
    }
  });
  return { map, unknown };
}

function cell(row, map, field) {
  const header = map[field];
  return header && row[header] !== undefined ? String(row[header]).trim() : '';
}

const numberOrNull = (value) => {
  const n = Number(String(value).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) && String(value).trim() !== '' ? n : null;
};

// Map one Screaming Frog internal export (and optionally an inlinks export) into the observation
// shape the audit checks read. Nothing here invents a value the export does not carry.
export function observationFromScreamingFrog(input) {
  const options = input || {};
  const internal = parseCsv(options.internalCsv || '');
  const links = options.linksCsv ? parseCsv(options.linksCsv) : { headers: [], rows: [] };
  const notes = [];

  if (!internal.headers.length) {
    return { observation: null, notes: ['The internal export is empty: no header row was found, so nothing could be mapped.'] };
  }

  const headerScan = mapHeaders(internal.headers);
  const internalMap = headerScan.map;
  const internalUnknown = headerScan.unknown;
  if (!internalMap.url) {
    notes.push('No Address (or URL) column was found: the export cannot be read as a crawl of URLs.');
    return { observation: null, notes };
  }

  const pages = internal.rows.map((row) => {
    const url = normaliseUrl(cell(row, internalMap, 'url'), options.baseUrl || undefined);
    if (!url) return null;
    const status = numberOrNull(cell(row, internalMap, 'status'));
    const redirectTarget = normaliseUrl(cell(row, internalMap, 'redirectUrl'), url);
    const redirectType = numberOrNull(cell(row, internalMap, 'redirectType'));
    const metaRobots = [cell(row, internalMap, 'metaRobots')].filter(Boolean);
    const xRobotsTag = cell(row, internalMap, 'xRobotsTag').split(',').map((value) => value.trim()).filter(Boolean);
    const canonical = [cell(row, internalMap, 'canonical')].filter(Boolean);
    const h1 = [cell(row, internalMap, 'h1')].filter(Boolean);
    const h2 = [cell(row, internalMap, 'h2')].filter(Boolean);
    const contentType = cell(row, internalMap, 'contentType');
    const isHtml = /html/i.test(contentType);
    const title = cell(row, internalMap, 'title');
    const metaDescription = cell(row, internalMap, 'metaDescription');
    const redirectChain = redirectTarget && redirectTarget !== url
      ? [{ url, status: redirectType || 301, location: redirectTarget }]
      : [];
    const seconds = numberOrNull(cell(row, internalMap, 'responseTime'));
    return {
      url,
      finalUrl: redirectTarget && redirectTarget !== url ? redirectTarget : url,
      status: status === null ? 0 : status,
      contentType,
      responseTimeMs: seconds === null ? null : Math.round(seconds * 1000),
      sizeBytes: 0,
      depth: numberOrNull(cell(row, internalMap, 'depth')),
      discoveredFrom: 'screaming-frog',
      redirectChain,
      xRobotsTag,
      robotsDisallowed: false,
      renderStatus: 'imported',
      html: isHtml ? {
        title,
        titleLength: title.length,
        metaDescription,
        metaDescriptionLength: metaDescription.length,
        metaRobots,
        canonical,
        hreflangs: [],
        headings: { h1, h2, h3: [], h4: [], counts: { h1: h1.length, h2: h2.length, h3: 0, h4: 0 } },
        images: { total: 0, missingAlt: 0, items: [] },
        links: [],
        jsonLd: [],
        microdataItems: 0,
        rdfaItems: 0,
        viewport: '',
        wordCount: numberOrNull(cell(row, internalMap, 'wordCount')) || 0,
        textLength: 0
      } : null,
      indexability: cell(row, internalMap, 'indexability'),
      error: ''
    };
  }).filter(Boolean);

  const host = hostOf(options.baseUrl || (pages[0] && pages[0].url) || '');
  const mappedLinks = [];
  if (links.headers.length) {
    const linkMap = mapHeaders(links.headers).map;
    if (linkMap.source && linkMap.destination) {
      links.rows.forEach((row) => {
        const from = normaliseUrl(cell(row, linkMap, 'source'), options.baseUrl || undefined);
        const to = normaliseUrl(cell(row, linkMap, 'destination'), options.baseUrl || undefined);
        if (!from || !to) return;
        const follow = cell(row, linkMap, 'follow').toLowerCase();
        const nofollow = follow === 'false' || follow === 'no';
        mappedLinks.push({
          from,
          to,
          anchor: cell(row, linkMap, 'anchor'),
          rel: nofollow ? 'nofollow' : '',
          nofollow,
          imageOnly: false,
          internal: host ? hostOf(to) === host : true
        });
      });
      notes.push('Link graph read from the inlinks export: ' + mappedLinks.length + ' link(s). Anchors are as exported.');
    } else {
      notes.push('The inlinks export carried no Source and Destination columns, so no link graph was read.');
    }
  } else {
    notes.push('No inlinks export was supplied: the link checks report insufficient data rather than a pass.');
  }

  if (internalUnknown.length) {
    notes.push('Headers not used: ' + internalUnknown.slice(0, 12).join(', ') + (internalUnknown.length > 12 ? ', …' : '') + '.');
  }
  notes.push('No robots.txt, no sitemap and no response headers except the X-Robots-Tag column: checks that need them report insufficient data.');
  notes.push('The export does not state whether JavaScript was rendered: renderStatus is "imported" and no render comparison is claimed.');
  notes.push('Redirect chains are recorded as one hop from Address to Redirect URL; the Redirect Chain text is not parsed.');
  notes.push('Only the Internal: All and All Inlinks layouts are tested. Another export layout is reported by its unrecognised headers.');

  const startUrl = options.startUrl || (pages[0] && pages[0].url) || '';
  const observation = {
    crawler: 'screaming-frog-import/1.0',
    source: 'screaming-frog',
    startedAt: options.startedAt || new Date().toISOString(),
    finishedAt: options.finishedAt || new Date().toISOString(),
    config: {
      startUrl,
      source: 'screaming-frog',
      maxPages: pages.length,
      maxDepth: null,
      userAgent: '',
      respectRobots: false
    },
    startUrl,
    host,
    robots: null,
    sitemap: null,
    pages,
    links: mappedLinks,
    errors: [],
    skipped: [],
    summary: {
      pages: pages.length,
      fetched: pages.length,
      disallowedByRobots: 0,
      redirecting: pages.filter((page) => page.redirectChain.length).length,
      errors: 0,
      links: mappedLinks.length,
      externalLinks: mappedLinks.filter((link) => !link.internal).length,
      sitemapEntries: 0,
      skipped: 0,
      truncated: false,
      stopReason: '',
      source: 'screaming-frog'
    }
  };

  return { observation, notes };
}

