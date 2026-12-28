// test-crawl-engine.mjs  -  the crawl engine, the private store and the loopback bridge, tested
// against the bundled fixture site over loopback.
// Run with: npm run test:crawl
//
// Every crawl here is a real HTTP crawl of a local server on 127.0.0.1: nothing is mocked and
// nothing leaves the machine. The cases are the ones that make an audit engine trustworthy: crawl
// boundaries, robots restrictions, redirects, missing data, repeated audits, task dedupe, private
// isolation and the Screaming Frog import.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { crawlSite, parseRobotsTxt, robotsAllows, parseSitemap, parseHtml, normaliseUrl, hostOf } from './crawl.mjs';
import { startFixtureSite } from './fixture-site.mjs';
import { openStore, snapshotFor, auditDoc, DEFAULT_STORE_FILE } from './audit-store.mjs';
import { auditObservation } from './audit.mjs';
import { observationFromScreamingFrog, parseCsv } from './sf-import.mjs';
import { startAuditServer } from './audit-server.mjs';
import { evaluateChecks } from '../assets/js/audit-rules.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
let checks = 0;

function ok(name, condition, detail) {
  checks += 1;
  if (!condition) {
    failures += 1;
    console.log('FAIL  ' + name + (detail ? '  -  ' + detail : ''));
  } else {
    console.log('pass  ' + name);
  }
}

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'smc-audit-test-'));

// ---- 1. the parsers ------------------------------------------------------------------------------

const robots = parseRobotsTxt([
  'User-agent: *',
  'Disallow: /private/',
  'Allow: /private/open/',
  'Crawl-delay: 2',
  '',
  'User-agent: SMC-Audit-Bot',
  'Disallow: /only-bot/',
  '',
  'Sitemap: https://example.com/sitemap.xml'
].join('\n'));
ok('robots.txt is parsed into groups and sitemaps',
  robots.groups.length === 2 && robots.sitemaps[0] === 'https://example.com/sitemap.xml');
ok('a named user-agent group wins over the wildcard group',
  robotsAllows(robots, 'https://example.com/only-bot/page', 'SMC-Audit-Bot/1.0').allowed === false &&
  robotsAllows(robots, 'https://example.com/only-bot/page', 'OtherBot/1.0').allowed === true);
ok('the longest matching rule wins',
  robotsAllows(robots, 'https://example.com/private/open/page', 'AnyBot/1').allowed === true &&
  robotsAllows(robots, 'https://example.com/private/closed/page', 'AnyBot/1').allowed === false);
ok('an unmatched path is allowed', robotsAllows(robots, 'https://example.com/products/', 'AnyBot/1').allowed === true);
ok('an allow rule wins a tie with a disallow rule',
  robotsAllows(parseRobotsTxt('User-agent: *\nDisallow: /a\nAllow: /a\n'), 'https://example.com/a', 'AnyBot').allowed === true);
ok('a wildcard pattern is honoured',
  robotsAllows(parseRobotsTxt('User-agent: *\nDisallow: /*.pdf$\n'), 'https://example.com/file.pdf', 'AnyBot').allowed === false &&
  robotsAllows(parseRobotsTxt('User-agent: *\nDisallow: /*.pdf$\n'), 'https://example.com/file.pdf?x=1', 'AnyBot').allowed === true);
const indexSitemap = parseSitemap('<sitemapindex><sitemap><loc>https://example.com/s1.xml</loc></sitemap></sitemapindex>');
const urlSitemap = parseSitemap('<urlset><url><loc>https://example.com/a</loc><lastmod>2026-01-02</lastmod></url><url><loc>https://example.com/b</loc></url></urlset>');
ok('a sitemap index is read one level', indexSitemap.type === 'sitemapindex' && indexSitemap.sitemaps[0].loc === 'https://example.com/s1.xml');
ok('a urlset carries loc and lastmod', urlSitemap.urls.length === 2 && urlSitemap.urls[0].lastmod === '2026-01-02' && urlSitemap.urls[1].lastmod === '');
ok('a URL is stored without its fragment', normaliseUrl('https://Example.com:443/a?b=1#frag') === 'https://example.com/a?b=1');
ok('a relative link resolves against its page', normaliseUrl('/products/', 'http://127.0.0.1:8099/blog/') === 'http://127.0.0.1:8099/products/');
ok('a non-http scheme is refused', normaliseUrl('mailto:someone@example.com') === '' && normaliseUrl('javascript:void(0)') === '');
ok('the host is read with its port', hostOf('http://127.0.0.1:8099/products/') === '127.0.0.1:8099');

const html = parseHtml([
  '<!doctype html><html lang="en-GB"><head>',
  '<title>Test page</title>',
  '<meta name="description" content="A description.">',
  '<meta name="robots" content="noindex, follow">',
  '<link rel="canonical" href="http://127.0.0.1:8099/a/">',
  '<link rel="alternate" hreflang="en-GB" href="http://127.0.0.1:8099/a/">',
  '<script type="application/ld+json">{"@type":"WebPage","name":"x"}</script>',
  '<script type="application/ld+json">{"@type": broken</script>',
  '</head><body><h1>One</h1><h1>Two</h1><h2>Sub</h2>',
  '<img src="/a.png"><img src="/b.png" alt="B">',
  '<a href="/x/">click here</a><a href="/y/"></a><a href="/z/"><img src="/z.png" alt="z"></a>',
  '<p>Some words here.</p></body></html>'
].join(''), 'http://127.0.0.1:8099/a/');
ok('the HTML reader takes the title and description', html.title === 'Test page' && html.metaDescription === 'A description.');
ok('the HTML reader takes the robots directives and the canonical',
  html.metaRobots[0] === 'noindex, follow' && html.canonical[0] === 'http://127.0.0.1:8099/a/');
ok('the HTML reader takes hreflang declarations', html.hreflangs.length === 1 && html.hreflangs[0].hreflang === 'en-gb');
ok('the HTML reader counts headings and images', html.headings.counts.h1 === 2 && html.headings.counts.h2 === 1 &&
  html.images.total === 3 && html.images.missingAlt === 1);
ok('the HTML reader records anchors and an image-only link',
  html.links.length === 3 && html.links[0].anchor === 'click here' && html.links[1].anchor === '' && html.links[2].imageOnly === true);
ok('one valid and one invalid JSON-LD block are told apart',
  html.jsonLd.length === 2 && html.jsonLd[0].valid === true && html.jsonLd[0].types[0] === 'WebPage' && html.jsonLd[1].valid === false);
ok('the HTML reader records the language and a word count', html.lang === 'en-GB' && html.wordCount > 0);

// ---- 2. a real crawl of the fixture site ---------------------------------------------------------

const site = await startFixtureSite();
const full = await crawlSite({ startUrl: site.url, delayMs: 0, maxPages: 60, maxDepth: 6 });
ok('the crawl fetches every page in scope', full.pages.length === 22 && full.summary.fetched === 21);
ok('the crawl reads robots.txt and the sitemap', full.robots.status === 200 && full.robots.found === true &&
  full.robots.disallowCount === 1 && full.sitemap.entries.length === 14);
ok('the crawl records what robots.txt disallows instead of fetching it',
  full.pages.some((page) => page.url.endsWith('/robots-blocked/') && page.status === 'disallowed-by-robots' && page.html === null));
ok('the crawl records real HTTP statuses', full.pages.find((page) => page.url.endsWith('/missing-page/')).status === 404 &&
  full.pages.find((page) => page.url.endsWith('/products/')).status === 200);
ok('the crawl records a two-hop redirect chain and its final URL',
  (() => {
    const row = full.pages.find((page) => page.url.endsWith('/old-category/'));
    return row.redirectChain.length === 2 && row.finalUrl.endsWith('/category/') && row.status === 200 &&
      row.redirectChain[0].status === 301 && row.redirectChain[1].location.endsWith('/category/');
  })());
ok('the crawl records a redirect that ends in an error',
  (() => {
    const row = full.pages.find((page) => page.url.endsWith('/gone-category/'));
    return row.redirectChain.length === 1 && row.status === 404;
  })());
ok('the crawl records the X-Robots-Tag response header',
  full.pages.find((page) => page.url.endsWith('/x-robots-page/')).xRobotsTag.join(',') === 'noindex');
ok('every page is marked as not rendered', full.pages.every((page) => page.renderStatus === 'not-rendered'));
ok('the crawl records response timing and page size',
  full.pages.every((page) => page.responseTimeMs === null || page.responseTimeMs >= 0) &&
  full.pages.find((page) => page.url.endsWith('/products/widget/')).responseTimeMs >= 30);
ok('the crawl never leaves the host: the external link is recorded but not fetched',
  full.links.some((link) => link.to === 'https://example.com/' && link.internal === false) &&
  !full.pages.some((page) => page.url.startsWith('https://example.com/')));
ok('the crawl records the link graph, anchors included',
  full.links.length === 42 && full.links.some((link) => link.anchor === 'click here') &&
  full.links.some((link) => link.anchor === ''));
ok('the crawl records depth from the entry URL',
  full.pages.find((page) => page.url.endsWith('/deep/one/two/three/')).depth === 4 &&
  full.pages.find((page) => page.url === site.url).depth === 0);
ok('the crawl records which page a URL was discovered from',
  full.pages.find((page) => page.url.endsWith('/orphan/')).discoveredFrom === 'sitemap' &&
  full.pages.find((page) => page.url.endsWith('/deep/')).discoveredFrom === 'link');
ok('the fixture crawl obeys robots.txt, and ignoring it fetches the blocked page',
  (await crawlSite({ startUrl: site.url, delayMs: 0, maxPages: 60, maxDepth: 6, respectRobots: false }))
    .pages.find((page) => page.url.endsWith('/robots-blocked/')).status === 200);

// ---- 3. crawl boundaries and missing data --------------------------------------------------------

const capped = await crawlSite({ startUrl: site.url, delayMs: 0, maxPages: 4, maxDepth: 6 });
ok('the page limit stops the crawl and says so',
  capped.summary.fetched <= 4 && capped.summary.truncated === true &&
  capped.summary.stopReason === 'page-limit' && capped.skipped.length > 0);
const shallow = await crawlSite({ startUrl: site.url, delayMs: 0, maxPages: 60, maxDepth: 1 });
ok('the depth limit stops link discovery and says so',
  shallow.pages.some((page) => page.url.endsWith('/deep/')) &&
  !shallow.pages.some((page) => page.url.endsWith('/deep/one/')) &&
  shallow.skipped.some((entry) => entry.reason === 'depth-limit') && shallow.summary.truncated === true);
const prefix = await crawlSite({ startUrl: site.url, delayMs: 0, maxPages: 60, maxDepth: 6, pathPrefix: '/blog/' });
ok('a path prefix keeps the crawl inside one section',
  prefix.pages.some((page) => page.url.endsWith('/blog/post-a/')) &&
  !prefix.pages.some((page) => page.url.endsWith('/products/')));
const slow = await crawlSite({ startUrl: site.url, delayMs: 40, maxPages: 3, maxDepth: 1 });
ok('the crawl waits between requests', slow.summary.durationMs >= 60, String(slow.summary.durationMs));

// A bare server with no robots.txt and no sitemap: the crawl records what it found and the checks
// that need a sitemap report insufficient data rather than a pass.
const bare = createServer((req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end('<!doctype html><html><head><title>Bare page</title><link rel="canonical" href="http://127.0.0.1/"></head><body><h1>Bare</h1></body></html>');
    return;
  }
  res.writeHead(404, { 'content-type': 'text/plain' });
  res.end('not found');
});
await new Promise((resolve) => bare.listen(0, '127.0.0.1', resolve));
const bareUrl = 'http://127.0.0.1:' + bare.address().port + '/';
const bareCrawl = await crawlSite({ startUrl: bareUrl, delayMs: 0, maxPages: 5, maxDepth: 2 });
const bareFindings = evaluateChecks(bareCrawl).findings;
ok('a site with no robots.txt is recorded as having none', bareCrawl.robots.status === 404 && bareCrawl.robots.found === false);
ok('a site with no sitemap reports insufficient data for the sitemap checks',
  bareFindings.find((finding) => finding.checkId === 'chk-sitemap-consistency').status === 'insufficient-data' &&
  bareFindings.find((finding) => finding.checkId === 'chk-sitemap-lastmod').status === 'insufficient-data');
ok('the robots check passes on a site that serves no robots.txt',
  bareFindings.find((finding) => finding.checkId === 'chk-robots-disallowed').status === 'passed');
await new Promise((resolve) => bare.close(resolve));

// ---- 4. the private store, repeated audits, task dedupe and resolution ----------------------------

const storeFile = path.join(tmpRoot, 'smc-audit-test.sqlite');
const store = openStore(storeFile);
const website = store.upsertWebsite({
  id: 'web-local-fixture',
  name: 'Local fixture',
  domain: '127.0.0.1',
  record: 'private-local',
  portfolioId: 'pf-content',
  baseUrl: site.url
});
ok('a private website is stored and read back', website.id === 'web-local-fixture' && store.listWebsites().length === 1);
store.saveCrawl('crawl-test-0001', website.id, full, 'crawl');
const stored = store.getCrawl('crawl-test-0001');
ok('a crawl snapshot round-trips through SQLite with its pages, links and observations',
  stored.pages.length === full.pages.length && stored.links.length === full.links.length &&
  stored.pages.find((page) => page.url.endsWith('/products/')).html.title.startsWith('Products') &&
  stored.robots.status === 200 && stored.config.respectRobots === true);
const run1 = auditObservation(store, website.id, { ...full, crawlId: 'crawl-test-0001' }, 'crawl', { runId: 'run-test-0001' });
ok('a stored crawl is audited into findings and tasks',
  run1.findings.length === 30 && run1.summary.failed === 8 && run1.summary.observed === 8 &&
  run1.created.length === 16 && run1.tasks.length === 16);
ok('every failed finding in the run has an open task',
  run1.findings.filter((finding) => finding.status === 'failed')
    .every((finding) => run1.tasks.some((task) => task.checkId === finding.checkId && task.status === 'open')));
const run2 = auditObservation(store, website.id, { ...full, crawlId: 'crawl-test-0001' }, 'crawl', { runId: 'run-test-0002' });
ok('a repeated audit creates no second task for a recurring finding',
  run2.created.length === 0 && run2.tasks.length === 16 &&
  run2.tasks.every((task) => task.timesSeen === 2 && task.runIds.length === 2));
const fixedLinks = [
  ...full.links,
  { from: site.url, to: site.url + 'orphan/', anchor: 'Orphan page', rel: '', nofollow: false, imageOnly: false, internal: true }
];
const run3 = auditObservation(store, website.id, { ...full, crawlId: 'crawl-test-0001', links: fixedLinks }, 'crawl', { runId: 'run-test-0003' });
ok('a defect that clears on a re-crawl resolves its task',
  run3.resolved.length === 1 && run3.resolved[0].checkId === 'chk-orphan-pages' && run3.resolved[0].status === 'resolved' &&
  run3.findings.find((finding) => finding.checkId === 'chk-orphan-pages').status === 'passed');
ok('the resolved task keeps its history', run3.resolved[0].history.slice(-1)[0].event === 'resolved' &&
  run3.resolved[0].history.length === 3);
const snapshot = snapshotFor(store, website.id);
ok('the snapshot carries the newest run, its findings, every task and the history',
  snapshot.run.id === 'run-test-0003' && snapshot.findings.length === 30 && snapshot.tasks.length === 16 &&
  snapshot.history.length === 3 && snapshot.pages.length === 22);
ok('the snapshot carries what the dashboard needs about the crawl',
  snapshot.crawl.config.respectRobots === true && snapshot.crawl.robots.found === true &&
  snapshot.crawl.sitemap.entries === 14 && snapshot.pages[0].rendered === undefined &&
  snapshot.pages.every((page) => page.renderStatus));
const doc = auditDoc(store, 'local-audit-store');
ok('the store exports one document in the shape the dashboard reads',
  doc.schema === 'smc.website-audits.v1' && doc.source === 'local-audit-store' && Boolean(doc.websites[website.id]));
store.close();

// ---- 5. the Screaming Frog import ----------------------------------------------------------------

const quoted = parseCsv('Address,Title 1\n"https://shop.example/a,b/","A ""quoted"" title"\nhttps://shop.example/c/,Plain\n');
ok('CSV quoting is handled', quoted.rows.length === 2 && quoted.rows[0]['Title 1'] === 'A "quoted" title' &&
  quoted.rows[0].Address === 'https://shop.example/a,b/');
const sfInternal = [
  'Address,Content Type,Status Code,Title 1,Meta Description 1,Meta Robots 1,X-Robots-Tag 1,Canonical Link Element 1,H1-1,Redirect URL,Redirect Type,Crawl Depth,Response Time,Word Count,Custom Column',
  'https://shop.example/,text/html,200,Shop home,Welcome to the shop,,,https://shop.example/,Shop home,,,0,0.21,120,x',
  'https://shop.example/old/,text/html,301,,,,,,,https://shop.example/new/,301,1,0.05,0,x',
  'https://shop.example/new/,text/html,200,New page,The new page,,,https://shop.example/new/,New page,,,1,0.18,80,x',
  'https://shop.example/gone/,text/html,404,,,,,,,-,,2,0.11,0,x'
].join('\n');
const sfLinks = [
  'Source,Destination,Anchor,Follow',
  'https://shop.example/,https://shop.example/new/,New page,true',
  'https://shop.example/,https://shop.example/gone/,Gone page,true'
].join('\n');
const mapped = observationFromScreamingFrog({ internalCsv: sfInternal, linksCsv: sfLinks, startUrl: 'https://shop.example/' });
const sfObservation = mapped.observation;
ok('a Screaming Frog export is mapped into the crawl observation shape',
  Boolean(sfObservation) && sfObservation.pages.length === 4 && sfObservation.source === 'screaming-frog' &&
  sfObservation.pages[0].html.title === 'Shop home' && sfObservation.pages[0].html.metaDescription === 'Welcome to the shop' &&
  sfObservation.pages[0].html.canonical[0] === 'https://shop.example/' && sfObservation.pages[0].html.headings.counts.h1 === 1);
ok('the import records a redirect as one hop and a 404 as a status',
  sfObservation.pages.find((page) => page.url.endsWith('/old/')).redirectChain.length === 1 &&
  sfObservation.pages.find((page) => page.url.endsWith('/gone/')).status === 404);
ok('the import says what it could not read and what is untested',
  mapped.notes.some((note) => /No robots\.txt/.test(note)) &&
  mapped.notes.some((note) => /Only the Internal: All/.test(note)) &&
  mapped.notes.some((note) => /Custom Column/.test(note)));
ok('the import marks its pages as imported, not rendered', sfObservation.pages.every((page) => page.renderStatus === 'imported'));
const sfFindings = evaluateChecks(sfObservation).findings;
ok('the same checks run on imported data',
  sfFindings.find((finding) => finding.checkId === 'chk-broken-internal-links').status === 'failed' &&
  sfFindings.find((finding) => finding.checkId === 'chk-broken-internal-links').affectedUrls[0] === 'https://shop.example/gone/');
ok('a check that needs robots.txt reports insufficient data on an import',
  sfFindings.find((finding) => finding.checkId === 'chk-robots-disallowed').status === 'insufficient-data' &&
  sfFindings.find((finding) => finding.checkId === 'chk-sitemap-consistency').status === 'insufficient-data');
const noLinks = observationFromScreamingFrog({ internalCsv: sfInternal, startUrl: 'https://shop.example/' });
ok('an import with no inlinks export says the link checks have no data',
  evaluateChecks(noLinks.observation).findings.find((finding) => finding.checkId === 'chk-broken-internal-links').status === 'insufficient-data' &&
  noLinks.notes.some((note) => /No inlinks export/.test(note)));
ok('an export with no Address column is refused with a reason',
  observationFromScreamingFrog({ internalCsv: 'Foo,Bar\n1,2\n' }).observation === null);

// ---- 6. the loopback bridge ----------------------------------------------------------------------

const bridge = await startAuditServer({ port: 0, store: storeFile, quiet: true, token: 'test-token' });
const bridgeGet = async (pathname, headers) => {
  const response = await fetch(bridge.url + pathname, { headers: headers || {} });
  const body = await response.json().catch(() => null);
  return { status: response.status, body };
};
const ping = await bridgeGet('/ping');
ok('the bridge answers /ping with the service name and the store totals',
  ping.status === 200 && ping.body.ok === true && ping.body.service === 'smc-audit-bridge' && ping.body.websites === 1 &&
  ping.body.tasks === 16);
const audits = await bridgeGet('/audits');
ok('the bridge serves every stored audit in the dashboard shape',
  audits.status === 200 && audits.body.schema === 'smc.website-audits.v1' &&
  audits.body.source === 'local-audit-store' && Boolean(audits.body.websites['web-local-fixture']));
const one = await bridgeGet('/website?id=web-local-fixture');
ok('the bridge serves one website', one.status === 200 && one.body.snapshot.findings.length === 30);
const missingWebsite = await bridgeGet('/website?id=web-nothing');
ok('the bridge answers 404 for an unknown website', missingWebsite.status === 404);
const write = await fetch(bridge.url + '/audits', { method: 'POST' });
ok('the bridge has no write path', write.status === 405);
const foreign = await bridgeGet('/audits', { origin: 'https://kevincreedycars-debug.github.io' });
ok('a page that is not on localhost needs the bridge token', foreign.status === 403);
const foreignWithToken = await bridgeGet('/audits', { origin: 'https://kevincreedycars-debug.github.io', 'x-smc-audit-token': 'test-token' });
ok('the bridge token opens it for an approved page', foreignWithToken.status === 200);
const localOrigin = await bridgeGet('/audits', { origin: 'http://localhost:4173' });
ok('a page served on localhost is allowed without a token', localOrigin.status === 200);
await bridge.close();

// ---- 7. private isolation ------------------------------------------------------------------------

const demoFile = readJson('data/website-audit-demo.json');
const demoSnapshot = demoFile.websites['web-smc-test-site'];
ok('the local store lives under audit/ and audit/ is gitignored',
  DEFAULT_STORE_FILE.includes(path.sep + 'audit' + path.sep) &&
  /^audit\/$/m.test(fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8')));
ok('no audit database is committed under data/',
  !fs.readdirSync(path.join(ROOT, 'data')).some((name) => /\.sqlite|\.db$/i.test(name)));
ok('the committed demonstration record carries loopback URLs only',
  demoSnapshot.pages.every((page) => /^http:\/\/127\.0\.0\.1:\d+\//.test(page.url)) &&
  demoSnapshot.findings.every((finding) => (finding.affectedUrls || []).every((url) => /^http:\/\/127\.0\.0\.1:\d+\//.test(url))));
ok('the committed demonstration record is tied to a synthetic website',
  demoFile.demo === true && demoFile.source === 'synthetic-demo' && /\.example$/.test(demoSnapshot.website.domain));

await site.close();
try {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
} catch (error) {
  // A leftover temp directory is not a test failure.
}

console.log('');
if (failures) {
  console.log('FAILURES: ' + failures + ' (' + checks + ' checks)');
  process.exit(1);
}
console.log('ALL CHECKS PASSED (' + checks + ' checks)');
