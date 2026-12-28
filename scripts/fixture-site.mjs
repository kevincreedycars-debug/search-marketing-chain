// fixture-site.mjs — the controlled local test website the audit engine is demonstrated against.
//
// It serves the HTML files in scripts/fixtures/test-site/ from a loopback HTTP server on an
// ephemeral port (or the port asked for) and adds what a static file server cannot: two redirect
// chains, a redirect that ends in a 404, an X-Robots-Tag response header, a robots.txt that blocks
// one path and a sitemap that names one page nothing links to. Every issue the fixture carries is
// deliberate and is listed in scripts/fixtures/test-site/README.md.
//
// Nothing here is a real website and nothing leaves the machine: the server binds 127.0.0.1 only.

import { createServer } from 'node:http';
import { readFile, cp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FIXTURE_ROOT = path.join(HERE, 'fixtures', 'test-site');

// Copy the committed fixture site into a writable working directory (M11). The destination has to
// be outside the committed fixture tree: the committed files are never the target of a change.
export async function copyFixtureSite(destination) {
  const target = path.resolve(destination);
  if (target === FIXTURE_ROOT || target.startsWith(FIXTURE_ROOT + path.sep)) {
    throw new Error('copyFixtureSite refuses to copy the fixture site onto itself');
  }
  await cp(FIXTURE_ROOT, target, { recursive: true, force: true });
  return target;
}

// Every HTML page the fixture serves, keyed by the path a browser would request.
export const FIXTURE_PAGES = [
  { path: '/', file: 'index.html' },
  { path: '/products/', file: 'products/index.html' },
  { path: '/products/widget/', file: 'products/widget/index.html', delayMs: 45 },
  { path: '/category/', file: 'category/index.html' },
  { path: '/blog/', file: 'blog/index.html' },
  { path: '/blog/post-a/', file: 'blog/post-a/index.html' },
  { path: '/blog/post-b/', file: 'blog/post-b/index.html' },
  { path: '/blog/post-c/', file: 'blog/post-c/index.html' },
  { path: '/noindex-page/', file: 'noindex-page/index.html' },
  { path: '/x-robots-page/', file: 'x-robots-page/index.html', headers: { 'x-robots-tag': 'noindex' } },
  { path: '/robots-blocked/', file: 'robots-blocked/index.html' },
  { path: '/bad-anchor/', file: 'bad-anchor/index.html' },
  { path: '/invalid-jsonld/', file: 'invalid-jsonld/index.html' },
  { path: '/orphan/', file: 'orphan/index.html' },
  { path: '/deep/', file: 'deep/index.html' },
  { path: '/deep/one/', file: 'deep/one/index.html' },
  { path: '/deep/one/two/', file: 'deep/one/two/index.html' },
  { path: '/deep/one/two/three/', file: 'deep/one/two/three/index.html' }
];

// The redirects the fixture answers, in chain order. /gone-category/ ends in a 404 on purpose.
export const FIXTURE_REDIRECTS = {
  '/old-category/': { status: 301, location: '/older-category/' },
  '/older-category/': { status: 301, location: '/category/' },
  '/gone-category/': { status: 301, location: '/missing-category/' }
};

// The sitemap the fixture publishes: every indexable page, plus one noindex page, one page
// nothing links to, one entry with no lastmod and one URL that does not exist. The seeded faults
// are the point.
export const FIXTURE_SITEMAP = [
  { loc: '/', lastmod: '2026-12-01' },
  { loc: '/products/', lastmod: '2026-12-02' },
  { loc: '/products/widget/', lastmod: '2026-12-03' },
  { loc: '/category/', lastmod: '2026-12-04' },
  { loc: '/blog/', lastmod: '2026-12-05' },
  { loc: '/blog/post-a/', lastmod: '2026-12-06' },
  { loc: '/blog/post-b/', lastmod: '2026-12-07' },
  { loc: '/blog/post-c/', lastmod: '2026-12-08' },
  { loc: '/noindex-page/', lastmod: '2026-12-09' },
  { loc: '/x-robots-page/', lastmod: '2026-12-10' },
  { loc: '/orphan/', lastmod: '2026-12-11' },
  { loc: '/bad-anchor/' },
  { loc: '/invalid-jsonld/', lastmod: '2026-12-12' },
  { loc: '/missing-sitemap-page/', lastmod: '2026-12-13' }
];

export const FIXTURE_ROBOTS = [
  'User-agent: *',
  'Disallow: /robots-blocked/',
  'Sitemap: {{origin}}/sitemap.xml'
].join('\n');

function sitemapXml(origin) {
  const entries = FIXTURE_SITEMAP.map((entry) =>
    '  <url><loc>' + origin + entry.loc + '</loc>' + (entry.lastmod ? '<lastmod>' + entry.lastmod + '</lastmod>' : '') + '</url>'
  ).join('\n');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries + '\n</urlset>\n';
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function startFixtureSite(options) {
  const opts = options || {};
  const host = opts.host || '127.0.0.1';
  const requestedPort = Number.isInteger(opts.port) ? opts.port : 0;
  // M11: the controlled change demonstration serves a WRITABLE working copy of the fixture site
  // (a copy under the gitignored audit/ directory), so a change can really be applied and rolled
  // back. The committed fixture files are never modified.
  const root = opts.root ? path.resolve(opts.root) : FIXTURE_ROOT;
  const requests = [];

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://' + host);
    const pathname = url.pathname.endsWith('/') || /\.[a-z0-9]+$/i.test(url.pathname) ? url.pathname : url.pathname + '/';
    const origin = 'http://' + (req.headers.host || host);
    requests.push({ method: req.method, path: pathname, userAgent: req.headers['user-agent'] || '' });

    const send = (status, headers, body) => {
      res.writeHead(status, { 'cache-control': 'no-store', ...headers });
      res.end(body);
    };

    if (pathname === '/robots.txt') {
      send(200, { 'content-type': 'text/plain; charset=utf-8' }, FIXTURE_ROBOTS.replaceAll('{{origin}}', origin));
      return;
    }
    if (pathname === '/sitemap.xml') {
      send(200, { 'content-type': 'application/xml; charset=utf-8' }, sitemapXml(origin));
      return;
    }
    const redirect = FIXTURE_REDIRECTS[pathname];
    if (redirect) {
      send(redirect.status, { location: redirect.location, 'content-type': 'text/plain; charset=utf-8' }, 'Moved');
      return;
    }
    const page = FIXTURE_PAGES.find((entry) => entry.path === pathname);
    if (!page) {
      send(404, { 'content-type': 'text/html; charset=utf-8' },
        '<!doctype html><html lang="en"><head><title>Not found</title></head><body><h1>404 — not found</h1></body></html>');
      return;
    }
    try {
      let html = await readFile(path.join(root, page.file), 'utf8');
      html = html.replaceAll('{{origin}}', origin);
      if (page.delayMs) await sleep(page.delayMs);
      send(200, { 'content-type': 'text/html; charset=utf-8', ...(page.headers || {}) }, html);
    } catch (error) {
      send(500, { 'content-type': 'text/plain; charset=utf-8' }, 'Fixture file missing: ' + page.file);
    }
  });

  await new Promise((resolve) => server.listen(requestedPort, host, resolve));
  const address = server.address();
  const port = address && typeof address === 'object' ? address.port : requestedPort;
  return {
    host,
    port,
    url: 'http://' + host + ':' + port + '/',
    requests,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}
