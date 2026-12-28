// change-server.mjs — M11: the loopback control bridge for the change workflow.
//
// The audit bridge (scripts/audit-server.mjs) is read-only. Approving and executing a change is a
// write, so it has a bridge of its own, and that bridge is deliberately narrow:
//   - it binds 127.0.0.1 only and refuses any origin that is not this machine;
//   - GET only reads (/ping, /changes); a write must be a POST /action carrying confirm: true;
//   - every action goes through the same engine and the same approval gate the CLI uses, so the
//     bridge cannot approve a stale proposal, execute an unapproved one or write a high-risk change.
//
//   npm run change:serve        (127.0.0.1:8790)
//
// The public GitHub Pages dashboard never calls it: the page only probes this bridge when it is
// itself served from http://localhost or http://127.0.0.1.

import http from 'node:http';
import { openStore, storeStats } from './audit-store.mjs';
import {
  approveProposal,
  changesFor,
  executeProposal,
  planForWebsite,
  rejectProposal,
  rollbackProposal,
  scheduleProposal
} from './change-engine.mjs';

export const CHANGE_BRIDGE_SERVICE = 'smc-change-bridge';
export const CHANGE_BRIDGE_HOST = '127.0.0.1';
export const CHANGE_BRIDGE_PORT = 8790;
export const CHANGE_ACTIONS = ['approve', 'reject', 'schedule', 'execute', 'rollback', 'plan'];

const LOOPBACK_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
const MAX_BODY = 64000;

function corsHeaders(origin) {
  if (!origin || !LOOPBACK_ORIGIN.test(origin)) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '600'
  };
}

function send(res, status, body, origin) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...corsHeaders(origin || '')
  });
  res.end(JSON.stringify(body));
}

// A browser always sends Origin. Any origin that is not this machine is refused outright: a write
// bridge is never reachable from a public page.
function authorised(req) {
  const origin = req.headers.origin || '';
  if (!origin) return true;
  return LOOPBACK_ORIGIN.test(origin);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('the request body is too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch (error) {
        reject(new Error('the request body is not JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function performAction(store, action, body) {
  const proposalId = String(body.proposalId || '');
  const websiteId = String(body.websiteId || '');
  const actor = String(body.actor || 'dashboard');
  const note = String(body.note || '');
  if (action === 'plan') {
    if (!websiteId) return { ok: false, error: 'plan needs a websiteId' };
    return { ok: true, result: planForWebsite(store, websiteId) };
  }
  if (!proposalId) return { ok: false, error: action + ' needs a proposalId' };
  if (action === 'approve') return { ok: true, result: approveProposal(store, proposalId, { actor, note }) };
  if (action === 'reject') return { ok: true, result: rejectProposal(store, proposalId, { actor, note }) };
  if (action === 'schedule') return { ok: true, result: scheduleProposal(store, proposalId, { actor }) };
  if (action === 'execute') return { ok: true, result: await executeProposal(store, proposalId, {}) };
  if (action === 'rollback') return { ok: true, result: await rollbackProposal(store, proposalId, {}) };
  return { ok: false, error: 'unknown action "' + action + '"; try ' + CHANGE_ACTIONS.join(', ') };
}

export async function startChangeServer(options) {
  const opts = options || {};
  const port = Number.isInteger(opts.port) ? opts.port : Number(process.env.SMC_CHANGE_PORT || CHANGE_BRIDGE_PORT);
  const host = CHANGE_BRIDGE_HOST;
  const storeFile = opts.store || process.env.SMC_AUDIT_STORE || undefined;
  const quiet = opts.quiet === true;
  const startedAt = new Date().toISOString();

  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin || '';
    const url = new URL(req.url, 'http://' + host + ':' + port);
    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders(origin));
      res.end();
      return;
    }
    if (!authorised(req)) {
      send(res, 403, { ok: false, error: 'The change control bridge answers a page served from this machine only.' }, origin);
      return;
    }
    let store = null;
    try {
      store = openStore(storeFile);
      if (req.method === 'GET') {
        if (url.pathname === '/ping') {
          send(res, 200, { ok: true, service: CHANGE_BRIDGE_SERVICE, startedAt, ...storeStats(store) }, origin);
          return;
        }
        if (url.pathname === '/changes') {
          const id = url.searchParams.get('website') || '';
          if (!id) {
            send(res, 200, { ok: true, websites: store.listWebsites().map((website) => website.id) }, origin);
            return;
          }
          send(res, 200, { ok: true, ...changesFor(store, id) }, origin);
          return;
        }
        if (url.pathname === '/action') {
          send(res, 405, { ok: false, error: '/action is a POST endpoint: a GET never changes anything.' }, origin);
          return;
        }
        send(res, 404, { ok: false, error: 'Unknown path. Try /ping or /changes?website=<id>.' }, origin);
        return;
      }
      if (req.method !== 'POST' || url.pathname !== '/action') {
        send(res, 405, { ok: false, error: 'The change bridge answers GET on /ping and /changes and POST on /action only.' }, origin);
        return;
      }
      const body = await readBody(req);
      if (body.confirm !== true) {
        send(res, 400, { ok: false, error: 'A change action must carry "confirm": true: every write is explicit.' }, origin);
        return;
      }
      const action = String(body.action || '');
      if (!CHANGE_ACTIONS.includes(action)) {
        send(res, 400, { ok: false, error: 'Unknown action "' + action + '"; try ' + CHANGE_ACTIONS.join(', ') }, origin);
        return;
      }
      const outcome = await performAction(store, action, body);
      if (!outcome.ok) {
        send(res, 400, { ok: false, error: outcome.error }, origin);
        return;
      }
      const result = outcome.result || {};
      const accepted = result.ok !== false;
      send(res, accepted ? 200 : 409, {
        ok: accepted,
        action,
        result,
        error: accepted ? '' : (result.error || 'refused'),
        blockers: result.blockers || []
      }, origin);
    } catch (error) {
      send(res, 500, { ok: false, error: 'The change store could not be read: ' + String(error && error.message ? error.message : error) }, origin);
    } finally {
      if (store) store.close();
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  const address = server.address();
  const actualPort = address && typeof address === 'object' ? address.port : port;
  if (!quiet) {
    console.log('Change control bridge listening on http://' + host + ':' + actualPort + ' (loopback only, explicit confirm)');
    console.log('Store: ' + (storeFile || 'audit/smc-audit.sqlite (default)'));
    console.log('Open the dashboard on http://localhost:4173, go to #/website-audits, and approve or execute from there.');
    console.log('A page served anywhere other than this machine is refused. Stop with Ctrl+C.');
  }
  return {
    host,
    port: actualPort,
    url: 'http://' + host + ':' + actualPort,
    storeFile: storeFile || 'default',
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

const invokedDirectly = Boolean(process.argv[1]) &&
  process.argv[1].replace(/\\/g, '/').endsWith('scripts/change-server.mjs');

if (invokedDirectly) {
  startChangeServer({ port: Number(process.env.SMC_CHANGE_PORT || CHANGE_BRIDGE_PORT) }).catch((error) => {
    console.error('change bridge failed: ' + (error && error.message ? error.message : error));
    process.exitCode = 1;
  });
}

