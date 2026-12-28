// test-change-bridge.mjs — M11: the loopback control bridge.
// Run with: npm run test:bridge
//
// The bridge is the only way the local dashboard can approve or execute a change, so its rules are
// tested as rules: loopback only, GET reads, POST /action with confirm: true, and every action goes
// through the same gate the CLI uses.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { copyFixtureSite, startFixtureSite } from './fixture-site.mjs';
import { openStore } from './audit-store.mjs';
import { auditObservation, crawlWebsite } from './audit.mjs';
import { planForWebsite } from './change-engine.mjs';
import { startChangeServer } from './change-server.mjs';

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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'smc-bridge-'));
const siteRoot = path.join(tmp, 'site');
await copyFixtureSite(siteRoot);
const site = await startFixtureSite({ root: siteRoot, port: 0 });
const storeFile = path.join(tmp, 'bridge.sqlite');
const store = openStore(storeFile);
const websiteId = 'web-bridge-site';
const website = store.upsertWebsite({
  id: websiteId,
  name: 'Bridge test site',
  domain: '127.0.0.1',
  baseUrl: site.url,
  execution: { adapterId: 'adp-static-files', root: siteRoot, baseUrl: site.url },
  intent: { headings: { '/products/widget/': 'The widget' } }
});
const crawl = await crawlWebsite(store, website, { delayMs: 0, maxPages: 60, maxDepth: 6 });
auditObservation(store, websiteId, { ...crawl.observation, crawlId: crawl.id }, 'crawl', {});
const planned = planForWebsite(store, websiteId, {});
store.close();

const server = await startChangeServer({ port: 0, store: storeFile, quiet: true });
const base = server.url;
const post = (body, headers) => fetch(base + '/action', {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...(headers || {}) },
  body: JSON.stringify(body)
});

const ping = await fetch(base + '/ping');
const pingJson = await ping.json();
ok('the bridge answers /ping with the store it is reading', ping.status === 200 && pingJson.ok === true && pingJson.service === 'smc-change-bridge');
const list = await fetch(base + '/changes?website=' + websiteId);
const listJson = await list.json();
ok('the bridge lists the proposals of a website', list.status === 200 && listJson.proposals.length === planned.created.length);
const refusedOrigin = await post({ action: 'approve', proposalId: planned.created[0].id, confirm: true }, { origin: 'https://example.github.io' });
ok('a page that is not served from this machine is refused outright', refusedOrigin.status === 403);
const noConfirm = await post({ action: 'approve', proposalId: planned.created[0].id });
ok('a write without confirm: true is refused', noConfirm.status === 400);
const wrongMethod = await fetch(base + '/action');
ok('a GET on the action path is refused', wrongMethod.status === 405);
const unknown = await post({ action: 'deploy', proposalId: planned.created[0].id, confirm: true });
ok('an unknown action is refused', unknown.status === 400);

const heading = planned.created.find((proposal) => proposal.kind === 'h1-heading');
const executeBeforeApproval = await post({ action: 'execute', proposalId: heading.id, confirm: true });
const executeJson = await executeBeforeApproval.json();
ok('the bridge cannot execute an unapproved proposal',
  executeBeforeApproval.status === 409 && executeJson.ok === false &&
  (executeJson.blockers || []).some((blocker) => blocker.code === 'not-approved'));
const approve = await post({ action: 'approve', proposalId: heading.id, confirm: true, actor: 'bridge-test' });
const approveJson = await approve.json();
ok('the bridge approves a proposal and records the actor',
  approve.status === 200 && approveJson.ok === true && approveJson.result.proposal.status === 'approved' &&
  approveJson.result.approval.actor === 'bridge-test');
const execute = await post({ action: 'execute', proposalId: heading.id, confirm: true });
const executedJson = await execute.json();
ok('the bridge executes the approved change and verifies it on a fresh crawl',
  execute.status === 200 && executedJson.ok === true && executedJson.result.verification.outcome === 'verified' &&
  executedJson.result.proposal.status === 'verified');
ok('the change was really written to the working copy',
  /<h1>The widget<\/h1>/.test(fs.readFileSync(path.join(siteRoot, 'products', 'widget', 'index.html'), 'utf8')));
const again = await post({ action: 'execute', proposalId: heading.id, confirm: true });
const againJson = await again.json();
ok('the bridge cannot execute the same change twice',
  again.status === 409 && (againJson.blockers || []).some((blocker) => blocker.code === 'already-executed'));
const rollback = await post({ action: 'rollback', proposalId: heading.id, confirm: true });
const rollbackJson = await rollback.json();
ok('the bridge can roll the change back and verifies the rollback',
  rollback.status === 200 && rollbackJson.ok === true && rollbackJson.result.verified === true &&
  /<h2>The widget<\/h2>/.test(fs.readFileSync(path.join(siteRoot, 'products', 'widget', 'index.html'), 'utf8')));

await server.close();
await site.close();
fs.rmSync(tmp, { recursive: true, force: true });

console.log('');
if (failures) {
  console.log('FAILURES: ' + failures + ' (' + checks + ' checks)');
  process.exit(1);
}
console.log('ALL CHECKS PASSED (' + checks + ' checks)');
