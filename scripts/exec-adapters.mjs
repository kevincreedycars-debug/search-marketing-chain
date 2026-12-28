// exec-adapters.mjs — M11: the execution adapter contract and its one implemented adapter.
//
// An adapter is the only thing that writes a website. It obeys the contract in
// data/execution-adapters.json and the rules in assets/js/change-rules.js:
//   readCurrentState → validatePrerequisites → dryRun → capturePreState → apply → readResultState →
//   verify → rollback.
// The change engine records the history in the private store.
//
// One adapter is implemented: `adp-static-files` edits HTML files in a directory on this machine —
// the controlled test website's working copy, which lives under the gitignored audit/ directory.
// It never touches the committed fixture files, never talks to a CMS and holds no credential.
// WordPress, WooCommerce, Shopify and Magento are declared boundaries in the registry and have no
// code here: a proposal for them becomes a manual implementation task.
//
// Every edit is one exact element rewrite, refused unless the element is found exactly once, and
// every file is captured before it is changed so the change can be rolled back and re-verified.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseHtml, normaliseUrl } from './crawl.mjs';

export const ADAPTER_INTERFACE = [
  'readCurrentState(proposal)',
  'validatePrerequisites(proposal)',
  'dryRun(proposal)',
  'capturePreState(proposal)',
  'apply(proposal)',
  'readResultState(proposal)',
  'verify(proposal)',
  'rollback(proposal, snapshot)'
];

export const STATIC_FILES_ADAPTER = 'adp-static-files';
const SUPPORTED_KINDS = ['page-title', 'meta-description', 'h1-heading', 'internal-link'];
const HERE = path.dirname(fileURLToPath(import.meta.url));
const COMMITTED_FIXTURE = path.join(HERE, 'fixtures', 'test-site');

const sha256 = (value) => crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');
const escapeHtml = (value) => String(value || '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (value) => escapeHtml(value).replace(/"/g, '&quot;');

// A URL maps to one file inside the adapter root: /products/widget/ → products/widget/index.html.
// Anything that would leave the root is refused.
export function pathForUrl(root, url) {
  const base = path.resolve(root);
  let pathname = '';
  try {
    pathname = new URL(String(url)).pathname;
  } catch (error) {
    return null;
  }
  const clean = decodeURIComponent(pathname).replace(/^\/+/, '');
  const relative = /\/$/.test(pathname) || clean === ''
    ? path.posix.join(clean, 'index.html')
    : (/\.[a-z0-9]+$/i.test(clean) ? clean : path.posix.join(clean, 'index.html'));
  const absolute = path.resolve(base, relative);
  if (absolute !== base && !absolute.startsWith(base + path.sep)) return null;
  return { relative, absolute };
}

function countMatches(source, regex) {
  const matches = [];
  const re = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g');
  let match = re.exec(source);
  while (match) {
    matches.push({ index: match.index, text: match[0] });
    match = re.exec(source);
  }
  return matches;
}

// Apply one exact modification to one HTML document. Returns { ok, content } or { ok: false, problem }.
export function rewriteHtml(kind, modification, html, pageUrl) {
  const source = String(html || '');
  const mod = modification || {};
  if (kind === 'page-title') {
    const found = countMatches(source, /<title\b[^>]*>[\s\S]*?<\/title>/gi);
    const element = '<title>' + escapeHtml(mod.to) + '</title>';
    if (found.length === 1) return { ok: true, content: source.replace(found[0].text, element) };
    if (found.length > 1) return { ok: false, problem: 'the page carries ' + found.length + ' <title> elements: exactly one is required to replace it' };
    if (!/<\/head>/i.test(source)) return { ok: false, problem: 'the page carries no <title> element and no </head> to add one to' };
    return { ok: true, content: source.replace(/<\/head>/i, element + '\n</head>') };
  }
  if (kind === 'meta-description') {
    const found = countMatches(source, /<meta\b[^>]*\bname\s*=\s*["']description["'][^>]*>/gi);
    const element = '<meta name="description" content="' + escapeAttr(mod.to) + '">';
    if (found.length > 1) return { ok: false, problem: 'the page carries ' + found.length + ' meta description elements' };
    if (found.length === 1) return { ok: true, content: source.replace(found[0].text, element) };
    if (!/<\/head>/i.test(source)) return { ok: false, problem: 'the page has no </head> element to add a meta description to' };
    return { ok: true, content: source.replace(/<\/head>/i, element + '\n</head>') };
  }
  if (kind === 'h1-heading') {
    const h1 = countMatches(source, /<h1\b[^>]*>[\s\S]*?<\/h1>/gi);
    const h2 = countMatches(source, /<h2\b[^>]*>[\s\S]*?<\/h2>/gi);
    if (mod.mode === 'replace-h2') {
      if (h1.length !== 0) return { ok: false, problem: 'the page already carries ' + h1.length + ' h1 element(s): promoting an h2 would make a second one' };
      if (h2.length !== 1) return { ok: false, problem: 'the page carries ' + h2.length + ' h2 elements: exactly one is required to promote it' };
      return { ok: true, content: source.replace(h2[0].text, '<h1>' + escapeHtml(mod.to) + '</h1>') };
    }
    if (h1.length !== 1) return { ok: false, problem: 'the page carries ' + h1.length + ' h1 elements: exactly one is required to rewrite it' };
    return { ok: true, content: source.replace(h1[0].text, '<h1>' + escapeHtml(mod.to) + '</h1>') };
  }
  if (kind === 'internal-link') {
    const target = normaliseUrl(mod.targetUrl || '');
    let replaced = 0;
    const content = source.replace(/<a\b[^>]*>/gi, (tag) => {
      const attr = tag.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i);
      if (!attr) return tag;
      const raw = attr[1] !== undefined ? attr[1] : attr[2] !== undefined ? attr[2] : attr[3];
      const resolved = normaliseUrl(raw, pageUrl || undefined);
      if (!resolved || resolved !== target) return tag;
      replaced += 1;
      return tag.replace(attr[0], 'href="' + escapeAttr(mod.to) + '"');
    });
    if (!replaced) return { ok: false, problem: 'no href in this page resolves to ' + target };
    return { ok: true, content, replaced };
  }
  return { ok: false, problem: 'the static files adapter does not implement a "' + kind + '" change' };
}


// The implemented adapter. `root` is a directory on this machine; nothing outside it is ever read
// or written, and the committed fixture site is refused as a root.
export function createStaticFilesAdapter(root, options) {
  const opts = options || {};
  const base = path.resolve(root);
  const refuseCommitted = base === COMMITTED_FIXTURE || base.startsWith(COMMITTED_FIXTURE + path.sep);

  const fileOf = (url) => (refuseCommitted ? null : pathForUrl(base, url));
  const readFile = (file) => {
    try {
      return { exists: true, content: fs.readFileSync(file, 'utf8') };
    } catch (error) {
      return { exists: false, content: '', error: String(error && error.message ? error.message : error) };
    }
  };
  const resourceOf = (proposal) => {
    const resources = Array.isArray(proposal && proposal.resources) ? proposal.resources : [];
    return resources[0] || null;
  };

  return {
    id: STATIC_FILES_ADAPTER,
    root: base,
    interface: ADAPTER_INTERFACE,

    readCurrentState(proposal) {
      const resource = resourceOf(proposal);
      const target = resource ? fileOf(resource.url) : null;
      if (!target) {
        return {
          exists: false, file: '', pageUrl: resource ? resource.url : '', hash: '', bytes: 0,
          problem: refuseCommitted ? 'the adapter refuses the committed fixture site as a root' : 'the resource has no file inside the adapter root'
        };
      }
      const read = readFile(target.absolute);
      return {
        exists: read.exists,
        file: target.relative,
        pageUrl: resource.url,
        hash: read.exists ? sha256(read.content) : '',
        bytes: read.exists ? Buffer.byteLength(read.content, 'utf8') : 0
      };
    },

    validatePrerequisites(proposal) {
      const problems = [];
      if (refuseCommitted) problems.push('the adapter refuses the committed fixture site as a root: point it at a working copy');
      if (!fs.existsSync(base)) problems.push('the adapter root ' + base + ' does not exist');
      if (!SUPPORTED_KINDS.includes(proposal.kind)) problems.push('the adapter cannot make a "' + proposal.kind + '" change');
      const resource = resourceOf(proposal);
      if (!resource) problems.push('the proposal names no resource to change');
      const target = resource ? fileOf(resource.url) : null;
      if (resource && !target && !refuseCommitted) problems.push('the resource URL does not map to a file inside the adapter root');
      if (target) {
        const read = readFile(target.absolute);
        if (!read.exists) problems.push('the file ' + target.relative + ' does not exist');
        else {
          const rewrite = rewriteHtml(proposal.kind, proposal.modification || {}, read.content, resource.url);
          if (!rewrite.ok) problems.push(rewrite.problem);
          else if (rewrite.content === read.content) problems.push('the change would leave the file exactly as it is');
        }
      }
      return { ok: problems.length === 0, problems };
    },

    dryRun(proposal) {
      const resource = resourceOf(proposal);
      const target = resource ? fileOf(resource.url) : null;
      if (!target) return { ok: false, problem: 'the resource has no file inside the adapter root' };
      const read = readFile(target.absolute);
      if (!read.exists) return { ok: false, problem: 'the file ' + target.relative + ' does not exist' };
      const rewrite = rewriteHtml(proposal.kind, proposal.modification || {}, read.content, resource.url);
      if (!rewrite.ok) return { ok: false, problem: rewrite.problem };
      const before = parseHtml(read.content, resource.url);
      const after = parseHtml(rewrite.content, resource.url);
      return {
        ok: true,
        file: target.relative,
        beforeHash: sha256(read.content),
        afterHash: sha256(rewrite.content),
        willChange: rewrite.content !== read.content,
        summary: (proposal.modification && proposal.modification.summary) || '',
        observedBefore: { title: before.title, metaDescription: before.metaDescription, h1: before.headings.h1, h1Count: before.headings.counts.h1 },
        observedAfter: { title: after.title, metaDescription: after.metaDescription, h1: after.headings.h1, h1Count: after.headings.counts.h1 }
      };
    },

    capturePreState(proposal) {
      const resources = Array.isArray(proposal.resources) ? proposal.resources : [];
      const files = resources.map((resource) => {
        const target = fileOf(resource.url);
        if (!target) return null;
        const read = readFile(target.absolute);
        return read.exists ? { url: resource.url, file: target.relative, sha256: sha256(read.content), content: read.content } : null;
      }).filter(Boolean);
      return { capturedAt: new Date().toISOString(), files };
    },


    apply(proposal) {
      const resource = resourceOf(proposal);
      const target = resource ? fileOf(resource.url) : null;
      if (!target) return { ok: false, problem: 'the resource has no file inside the adapter root' };
      const read = readFile(target.absolute);
      if (!read.exists) return { ok: false, problem: 'the file ' + target.relative + ' does not exist' };
      const rewrite = rewriteHtml(proposal.kind, proposal.modification || {}, read.content, resource.url);
      if (!rewrite.ok) return { ok: false, problem: rewrite.problem };
      fs.writeFileSync(target.absolute, rewrite.content, 'utf8');
      return {
        ok: true,
        appliedAt: new Date().toISOString(),
        files: [{ file: target.relative, url: resource.url, beforeSha256: sha256(read.content), afterSha256: sha256(rewrite.content) }]
      };
    },

    readResultState(proposal) {
      const resource = resourceOf(proposal);
      const target = resource ? fileOf(resource.url) : null;
      if (!target) return { exists: false, file: '', hash: '', bytes: 0 };
      const read = readFile(target.absolute);
      return {
        exists: read.exists,
        file: target.relative,
        pageUrl: resource.url,
        hash: read.exists ? sha256(read.content) : '',
        bytes: read.exists ? Buffer.byteLength(read.content, 'utf8') : 0
      };
    },

    verify(proposal) {
      const resource = resourceOf(proposal);
      const target = resource ? fileOf(resource.url) : null;
      if (!target) return { ok: false, detail: 'the resource has no file inside the adapter root' };
      const read = readFile(target.absolute);
      if (!read.exists) return { ok: false, detail: 'the file ' + target.relative + ' does not exist after the change' };
      const html = parseHtml(read.content, resource.url);
      const to = proposal.modification && proposal.modification.to;
      let ok = false;
      let detail = '';
      if (proposal.kind === 'page-title') {
        ok = html.title === to;
        detail = 'title reads "' + html.title + '"';
      } else if (proposal.kind === 'meta-description') {
        ok = html.metaDescription === to;
        detail = 'meta description reads "' + html.metaDescription + '"';
      } else if (proposal.kind === 'h1-heading') {
        ok = html.headings.counts.h1 === 1 && html.headings.h1[0] === to;
        detail = 'h1 count ' + html.headings.counts.h1 + ', reads "' + (html.headings.h1[0] || '') + '"';
      } else if (proposal.kind === 'internal-link') {
        const targetUrl = normaliseUrl(proposal.modification.targetUrl || '');
        const resolved = html.links.map((link) => normaliseUrl(link.href, resource.url));
        const stillThere = resolved.filter((url) => url === targetUrl).length;
        const nowThere = resolved.filter((url) => url === to).length;
        ok = stillThere === 0 && nowThere > 0;
        detail = stillThere + ' link(s) still point at ' + targetUrl + ', ' + nowThere + ' point at ' + to;
      } else {
        detail = 'no verification is implemented for a "' + proposal.kind + '" change';
      }
      return { ok, detail, file: target.relative, hash: sha256(read.content) };
    },

    rollback(proposal, snapshot) {
      const files = snapshot && Array.isArray(snapshot.files) ? snapshot.files : [];
      if (!files.length) {
        return { ok: false, problem: 'no captured pre-change snapshot is available to restore', restored: [], problems: ['no snapshot'] };
      }
      const restored = [];
      const problems = [];
      files.forEach((entry) => {
        const target = fileOf(entry.url);
        if (!target) {
          problems.push('no file inside the adapter root for ' + entry.url);
          return;
        }
        fs.writeFileSync(target.absolute, entry.content, 'utf8');
        const read = readFile(target.absolute);
        if (!read.exists || sha256(read.content) !== entry.sha256) {
          problems.push('the restored file ' + target.relative + ' does not match the captured snapshot');
        } else {
          restored.push({ file: target.relative, url: entry.url, sha256: entry.sha256 });
        }
      });
      return { ok: problems.length === 0, restored, problems, at: new Date().toISOString() };
    }
  };
}

// The adapter for a registry record. A planned adapter has no code: the caller gets null and the
// engine turns the work into a manual task rather than pretending a write path exists.
export function adapterFor(adaptersDoc, adapterId, options) {
  const list = adaptersDoc && Array.isArray(adaptersDoc.adapters) ? adaptersDoc.adapters : [];
  const record = list.find((entry) => entry && entry.id === adapterId) || null;
  if (!record) return { record: null, adapter: null };
  if (record.id !== STATIC_FILES_ADAPTER || record.state !== 'implemented') return { record, adapter: null };
  const opts = options || {};
  if (!opts.root) return { record, adapter: null };
  return { record, adapter: createStaticFilesAdapter(opts.root, opts) };
}

