// audit-server.mjs — M10: the loopback read-only bridge for the private audit store.
//
// The public dashboard cannot read a private database, and it must not: the committed file holds
// one synthetic demonstration record only. This bridge is how the owner sees their own audits on
// their own machine — run it, open the dashboard on localhost, and the Website Audits view reads
// the local store through it. It is the same pattern as the Knowledge Base intake bridge: a
// loopback-only server, no write path, a token for a page that is not served from localhost.
//
//   npm run audit:serve            (127.0.0.1:8789, read-only)
//
// It reads the SQLite store and answers GET only. There is no endpoint that changes a website, a
// task, a finding, a chain or an evidence record, and the server refuses any non-loopback origin
// unless the token it printed is sent.

import http from 'node:http';
import { openStore, auditDoc, snapshotFor, storeStats, DEFAULT_STORE_FILE } from './audit-store.mjs';

export const BRIDGE_SERVICE = 'smc-audit-bridge';
export const BRIDGE_HOST = '127.0.0.1';
export const BRIDGE_PORT = 8789;

const LOOPBACK_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

function corsHeaders(origin) {
  if (!origin || !LOOPBACK_ORIGIN.test(origin)) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET,OPTIONS',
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

// A browser always sends Origin on a cross-origin request; a missing Origin means a local tool.
// Any other origin needs the token the bridge printed when it started.
function authorised(req, token) {
  const origin = req.headers.origin || '';
  if (!origin) return true;
  if (LOOPBACK_ORIGIN.test(origin)) return true;
  const sent = req.headers['x-smc-audit-token'];
  return typeof sent === 'string' && sent === token;
}

export async function startAuditServer(options) {
  const opts = options || {};
  const port = Number.isInteger(opts.port) ? opts.port : Number(process.env.SMC_AUDIT_PORT || BRIDGE_PORT);
  const host = BRIDGE_HOST;
  const storeFile = opts.store || process.env.SMC_AUDIT_STORE || DEFAULT_STORE_FILE;
  const token = opts.token || Math.random().toString(36).slice(2) + Date.now().toString(36);
  const quiet = opts.quiet === true;
  const startedAt = new Date().toISOString();

  const server = http.createServer((req, res) => {
    const origin = req.headers.origin || '';
    const url = new URL(req.url, 'http://' + host + ':' + port);

    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders(origin));
      res.end();
      return;
    }
    if (!authorised(req, token)) {
      send(res, 403, { ok: false, error: 'A page outside localhost needs the bridge token (x-smc-audit-token).' }, origin);
      return;
    }
    if (req.method !== 'GET') {
      send(res, 405, { ok: false, error: 'The audit bridge is read-only: it answers GET only.' }, origin);
      return;
    }

    let store = null;
    try {
      store = openStore(storeFile);
      if (url.pathname === '/ping') {
        send(res, 200, { ok: true, service: BRIDGE_SERVICE, startedAt, store: storeFile, ...storeStats(store) }, origin);
        return;
      }
      if (url.pathname === '/audits') {
        send(res, 200, { ok: true, ...auditDoc(store, 'local-audit-store') }, origin);
        return;
      }
      if (url.pathname === '/website') {
        const id = url.searchParams.get('id') || '';
        const snapshot = id ? snapshotFor(store, id) : null;
        if (!snapshot) {
          send(res, 404, { ok: false, error: 'No audit is stored for website "' + id + '".' }, origin);
          return;
        }
        send(res, 200, { ok: true, websiteId: id, snapshot }, origin);
        return;
      }
      send(res, 404, { ok: false, error: 'Unknown path. Try /ping, /audits or /website?id=<website-id>.' }, origin);
    } catch (error) {
      send(res, 500, { ok: false, error: 'The audit store could not be read: ' + String(error && error.message ? error.message : error) }, origin);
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
    console.log('Audit bridge listening on http://' + host + ':' + actualPort + ' (read-only)');
    console.log('Store: ' + storeFile + (storeFile === DEFAULT_STORE_FILE ? '' : ' (custom)'));
    console.log('Token (only needed from a page not served on localhost): ' + token);
    console.log('Open the dashboard on http://localhost:4173 and go to #/website-audits. Stop with Ctrl+C.');
  }

  return {
    host,
    port: actualPort,
    url: 'http://' + host + ':' + actualPort,
    token,
    storeFile,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

const invokedDirectly = Boolean(process.argv[1]) &&
  process.argv[1].replace(/\\/g, '/').endsWith('scripts/audit-server.mjs');

if (invokedDirectly) {
  startAuditServer({ port: Number(process.env.SMC_AUDIT_PORT || BRIDGE_PORT) }).catch((error) => {
    console.error('audit bridge failed: ' + (error && error.message ? error.message : error));
    process.exitCode = 1;
  });
}
