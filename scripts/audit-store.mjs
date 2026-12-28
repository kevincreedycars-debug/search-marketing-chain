// audit-store.mjs — M10: the private, local website audit repository.
//
// One SQLite database (node:sqlite, no dependency and no server) holding the owner's websites,
// their crawl snapshots, audit runs, findings and optimisation tasks. It lives in the gitignored
// `audit/` directory of this repository: nothing in it is committed, exported to `data/` or served
// by GitHub Pages. The dashboard reads it only through the loopback bridge (scripts/audit-server.mjs).
//
// The store is the private backend interface the M9 persistence contract describes, implemented
// locally. Every read and write goes through the methods below, so a Supabase-backed store can be
// dropped in behind the same interface later without the crawl, the checks or the task engine
// changing: see STORE_INTERFACE for the contract a second backend has to satisfy.
//
// Nothing here fetches a page, changes a website, or touches a chain, an evidence record or
// research-register.json.

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { AUDIT_SCHEMA, ENGINE_VERSION, pageIsIndexable } from '../assets/js/audit-rules.js';

export const STORE_SCHEMA = 'smc.audit-store.v2';

export const STORE_INTERFACE = [
  'openStore(file) / close()',
  'upsertWebsite(website), listWebsites(), getWebsite(id)',
  'saveCrawl(crawlId, websiteId, observation), getCrawl(crawlId), latestCrawl(websiteId)',
  'saveRun(run, findings, tasks), latestRun(websiteId), findingsForRun(runId)',
  'tasksFor(websiteId), history(websiteId), snapshot(websiteId), stats()',
  'saveProposal(proposal), getProposal(id), listProposals(websiteId) — M11',
  'addApproval(record), approvalsFor(proposalId)',
  'beginExecution(record), finishExecution(id, patch), executionsFor(proposalId)',
  'addSnapshot(record), latestSnapshot(proposalId), addObservation(record), observationsFor(proposalId)',
  'addVerification(record), verificationsFor(proposalId), addRollback(record), rollbacksFor(proposalId)',
  'addEvent(event), eventsFor(websiteId)'
];

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS websites (
  id TEXT PRIMARY KEY, name TEXT, domain TEXT, record TEXT, portfolio_id TEXT,
  base_url TEXT, payload TEXT, added_at TEXT, updated_at TEXT
);
CREATE TABLE IF NOT EXISTS crawls (
  id TEXT PRIMARY KEY, website_id TEXT, started_at TEXT, finished_at TEXT,
  config TEXT, summary TEXT, robots TEXT, sitemap TEXT, source TEXT
);
CREATE TABLE IF NOT EXISTS crawl_pages (
  crawl_id TEXT, url TEXT, status TEXT, final_url TEXT, depth INTEGER,
  response_time_ms INTEGER, discovered_from TEXT, payload TEXT,
  PRIMARY KEY (crawl_id, url)
);
CREATE TABLE IF NOT EXISTS crawl_links (
  crawl_id TEXT, from_url TEXT, to_url TEXT, anchor TEXT, rel TEXT,
  nofollow INTEGER, image_only INTEGER, internal INTEGER
);
CREATE TABLE IF NOT EXISTS crawl_errors (
  crawl_id TEXT, url TEXT, stage TEXT, message TEXT
);
CREATE TABLE IF NOT EXISTS audit_runs (
  id TEXT PRIMARY KEY, website_id TEXT, crawl_id TEXT, started_at TEXT, finished_at TEXT,
  engine_version TEXT, source TEXT, summary TEXT, coverage TEXT
);
CREATE TABLE IF NOT EXISTS findings (
  run_id TEXT, check_id TEXT, check_version INTEGER, module_id TEXT, status TEXT,
  severity TEXT, payload TEXT, PRIMARY KEY (run_id, check_id)
);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY, website_id TEXT, check_id TEXT, module_id TEXT, status TEXT,
  priority_score INTEGER, created_at TEXT, updated_at TEXT, payload TEXT
);
CREATE TABLE IF NOT EXISTS task_runs (
  task_id TEXT, run_id TEXT, seen_at TEXT, PRIMARY KEY (task_id, run_id)
);
CREATE INDEX IF NOT EXISTS idx_crawl_pages_crawl ON crawl_pages (crawl_id);
CREATE INDEX IF NOT EXISTS idx_crawl_links_crawl ON crawl_links (crawl_id);
CREATE INDEX IF NOT EXISTS idx_findings_run ON findings (run_id);
CREATE INDEX IF NOT EXISTS idx_tasks_website ON tasks (website_id);
CREATE TABLE IF NOT EXISTS proposals (
  id TEXT PRIMARY KEY, website_id TEXT, task_id TEXT, check_id TEXT, module_id TEXT, kind TEXT,
  risk TEXT, status TEXT, version INTEGER, created_at TEXT, updated_at TEXT, payload TEXT
);
CREATE TABLE IF NOT EXISTS proposal_versions (
  proposal_id TEXT, version INTEGER, created_at TEXT, payload TEXT,
  PRIMARY KEY (proposal_id, version)
);
CREATE TABLE IF NOT EXISTS approvals (
  id TEXT PRIMARY KEY, proposal_id TEXT, version INTEGER, decision TEXT, actor TEXT, note TEXT,
  decided_at TEXT, payload TEXT
);
CREATE TABLE IF NOT EXISTS executions (
  id TEXT PRIMARY KEY, proposal_id TEXT, version INTEGER, attempt INTEGER, adapter_id TEXT,
  status TEXT, started_at TEXT, finished_at TEXT, payload TEXT
);
CREATE TABLE IF NOT EXISTS snapshots (
  id TEXT PRIMARY KEY, proposal_id TEXT, execution_id TEXT, captured_at TEXT, payload TEXT
);
CREATE TABLE IF NOT EXISTS observations (
  id TEXT PRIMARY KEY, proposal_id TEXT, execution_id TEXT, kind TEXT, captured_at TEXT,
  crawl_id TEXT, run_id TEXT, payload TEXT
);
CREATE TABLE IF NOT EXISTS verifications (
  id TEXT PRIMARY KEY, proposal_id TEXT, execution_id TEXT, outcome TEXT, verified_at TEXT, payload TEXT
);
CREATE TABLE IF NOT EXISTS rollbacks (
  id TEXT PRIMARY KEY, proposal_id TEXT, execution_id TEXT, status TEXT, started_at TEXT, finished_at TEXT, payload TEXT
);
CREATE TABLE IF NOT EXISTS change_events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, website_id TEXT, proposal_id TEXT, at TEXT, type TEXT, note TEXT
);
CREATE INDEX IF NOT EXISTS idx_proposals_website ON proposals (website_id);
CREATE INDEX IF NOT EXISTS idx_executions_proposal ON executions (proposal_id);
CREATE INDEX IF NOT EXISTS idx_events_website ON change_events (website_id);
`;

function parse(value, fallback) {
  if (value === null || value === undefined) return fallback;
  try {
    return JSON.parse(value);
  } catch (error) {
    return fallback;
  }
}

class AuditStore {
  constructor(file) {
    this.file = file;
    if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec(SCHEMA_SQL);
    this.setMeta('schema', STORE_SCHEMA);
  }

  close() {
    try {
      this.db.close();
    } catch (error) {
      // Closing twice is not an error worth failing a run over.
    }
  }

  setMeta(key, value) {
    this.db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .run(key, typeof value === 'string' ? value : JSON.stringify(value));
  }

  getMeta(key) {
    const row = this.db.prepare('SELECT value FROM meta WHERE key = ?').get(key);
    return row ? parse(row.value, row.value) : null;
  }

  // ---- the owner's private websites ------------------------------------------------------------

  upsertWebsite(website) {
    const now = new Date().toISOString();
    const existing = this.getWebsite(website.id);
    this.db.prepare(
      'INSERT INTO websites (id, name, domain, record, portfolio_id, base_url, payload, added_at, updated_at) ' +
      'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET ' +
      'name = excluded.name, domain = excluded.domain, record = excluded.record, portfolio_id = excluded.portfolio_id, ' +
      'base_url = excluded.base_url, payload = excluded.payload, updated_at = excluded.updated_at'
    ).run(
      website.id,
      website.name || website.id,
      website.domain || '',
      website.record || 'private-local',
      website.portfolioId || '',
      website.baseUrl || '',
      JSON.stringify({ ...website, updatedAt: now }),
      (existing && existing.addedAt) || website.addedAt || now,
      now
    );
    return this.getWebsite(website.id);
  }

  getWebsite(id) {
    const row = this.db.prepare('SELECT * FROM websites WHERE id = ?').get(id);
    if (!row) return null;
    const payload = parse(row.payload, {});
    return {
      ...payload,
      id: row.id,
      name: row.name,
      domain: row.domain,
      record: row.record,
      portfolioId: row.portfolio_id,
      baseUrl: row.base_url,
      addedAt: row.added_at,
      updatedAt: row.updated_at
    };
  }

  listWebsites() {
    return this.db.prepare('SELECT id FROM websites ORDER BY added_at, id').all().map((row) => this.getWebsite(row.id));
  }

  // ---- crawl snapshots -------------------------------------------------------------------------

  saveCrawl(crawlId, websiteId, observation, source) {
    const obs = observation || {};
    this.db.exec('BEGIN');
    try {
      this.db.prepare('DELETE FROM crawl_pages WHERE crawl_id = ?').run(crawlId);
      this.db.prepare('DELETE FROM crawl_links WHERE crawl_id = ?').run(crawlId);
      this.db.prepare('DELETE FROM crawl_errors WHERE crawl_id = ?').run(crawlId);
      this.db.prepare(
        'INSERT INTO crawls (id, website_id, started_at, finished_at, config, summary, robots, sitemap, source) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET ' +
        'finished_at = excluded.finished_at, config = excluded.config, summary = excluded.summary, ' +
        'robots = excluded.robots, sitemap = excluded.sitemap, source = excluded.source'
      ).run(
        crawlId,
        websiteId,
        obs.startedAt || new Date().toISOString(),
        obs.finishedAt || new Date().toISOString(),
        JSON.stringify(obs.config || {}),
        JSON.stringify(obs.summary || {}),
        JSON.stringify(obs.robots || null),
        JSON.stringify(obs.sitemap || null),
        source || 'crawl'
      );
      const insPage = this.db.prepare(
        'INSERT INTO crawl_pages (crawl_id, url, status, final_url, depth, response_time_ms, discovered_from, payload) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      );
      (obs.pages || []).forEach((page) => {
        insPage.run(
          crawlId,
          page.url,
          String(page.status),
          page.finalUrl || '',
          page.depth === null || page.depth === undefined ? -1 : Number(page.depth),
          page.responseTimeMs === null || page.responseTimeMs === undefined ? -1 : Number(page.responseTimeMs),
          page.discoveredFrom || '',
          JSON.stringify(page)
        );
      });
      const insLink = this.db.prepare(
        'INSERT INTO crawl_links (crawl_id, from_url, to_url, anchor, rel, nofollow, image_only, internal) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      );
      (obs.links || []).forEach((link) => {
        insLink.run(
          crawlId,
          link.from || '',
          link.to || '',
          link.anchor || '',
          link.rel || '',
          link.nofollow ? 1 : 0,
          link.imageOnly ? 1 : 0,
          link.internal === false ? 0 : 1
        );
      });
      const insError = this.db.prepare('INSERT INTO crawl_errors (crawl_id, url, stage, message) VALUES (?, ?, ?, ?)');
      (obs.errors || []).forEach((error) => insError.run(crawlId, error.url || '', error.stage || '', error.message || ''));
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    return crawlId;
  }

  // The stored crawl read back in the shape the checks and the Screaming Frog import produce, so a
  // stored snapshot can be re-audited without fetching anything again.
  getCrawl(crawlId) {
    const row = this.db.prepare('SELECT * FROM crawls WHERE id = ?').get(crawlId);
    if (!row) return null;
    const pages = this.db.prepare('SELECT payload FROM crawl_pages WHERE crawl_id = ? ORDER BY rowid').all(crawlId)
      .map((entry) => parse(entry.payload, null))
      .filter(Boolean);
    const links = this.db.prepare('SELECT * FROM crawl_links WHERE crawl_id = ? ORDER BY rowid').all(crawlId)
      .map((link) => ({
        from: link.from_url,
        to: link.to_url,
        anchor: link.anchor,
        rel: link.rel,
        nofollow: link.nofollow === 1,
        imageOnly: link.image_only === 1,
        internal: link.internal === 1
      }));
    const errors = this.db.prepare('SELECT * FROM crawl_errors WHERE crawl_id = ? ORDER BY rowid').all(crawlId)
      .map((error) => ({ url: error.url, stage: error.stage, message: error.message }));
    return {
      crawlId,
      websiteId: row.website_id,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      source: row.source,
      config: parse(row.config, {}),
      summary: parse(row.summary, {}),
      robots: parse(row.robots, null),
      sitemap: parse(row.sitemap, null),
      pages,
      links,
      errors
    };
  }

  latestCrawl(websiteId) {
    const row = this.db.prepare(
      'SELECT id FROM crawls WHERE website_id = ? ORDER BY started_at DESC, rowid DESC LIMIT 1'
    ).get(websiteId);
    return row ? this.getCrawl(row.id) : null;
  }

  listCrawls(websiteId) {
    return this.db.prepare(
      'SELECT id, started_at, finished_at, summary FROM crawls WHERE website_id = ? ORDER BY started_at DESC, rowid DESC'
    ).all(websiteId).map((row) => ({
      crawlId: row.id,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      summary: parse(row.summary, {})
    }));
  }

  // ---- audit runs, findings and tasks -------------------------------------------------------------

  saveRun(run, findings, tasks) {
    this.db.exec('BEGIN');
    try {
      this.db.prepare(
        'INSERT INTO audit_runs (id, website_id, crawl_id, started_at, finished_at, engine_version, source, summary, coverage) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET ' +
        'finished_at = excluded.finished_at, summary = excluded.summary, coverage = excluded.coverage'
      ).run(
        run.id,
        run.websiteId,
        run.crawlId || '',
        run.startedAt || new Date().toISOString(),
        run.finishedAt || new Date().toISOString(),
        run.engineVersion || '',
        run.source || 'crawl',
        JSON.stringify(run.summary || {}),
        JSON.stringify(run.coverage || {})
      );
      this.db.prepare('DELETE FROM findings WHERE run_id = ?').run(run.id);
      const insFinding = this.db.prepare(
        'INSERT INTO findings (run_id, check_id, check_version, module_id, status, severity, payload) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      (findings || []).forEach((finding) => {
        insFinding.run(
          run.id,
          finding.checkId,
          Number(finding.checkVersion) || 1,
          finding.moduleId || '',
          finding.status,
          finding.severity || '',
          JSON.stringify(finding)
        );
      });
      const insTask = this.db.prepare(
        'INSERT INTO tasks (id, website_id, check_id, module_id, status, priority_score, created_at, updated_at, payload) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET ' +
        'status = excluded.status, priority_score = excluded.priority_score, updated_at = excluded.updated_at, payload = excluded.payload'
      );
      const insTaskRun = this.db.prepare('INSERT OR IGNORE INTO task_runs (task_id, run_id, seen_at) VALUES (?, ?, ?)');
      (tasks || []).forEach((task) => {
        insTask.run(
          task.id,
          task.websiteId || run.websiteId,
          task.checkId || '',
          task.moduleId || '',
          task.status || 'open',
          Number(task.priority && task.priority.score) || 0,
          task.createdAt || run.finishedAt || new Date().toISOString(),
          task.updatedAt || run.finishedAt || new Date().toISOString(),
          JSON.stringify(task)
        );
        insTaskRun.run(task.id, run.id, run.finishedAt || new Date().toISOString());
      });
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    return run.id;
  }

  findingsForRun(runId) {
    return this.db.prepare('SELECT payload FROM findings WHERE run_id = ? ORDER BY rowid').all(runId)
      .map((row) => parse(row.payload, null))
      .filter(Boolean);
  }

  getRun(runId) {
    const row = this.db.prepare('SELECT * FROM audit_runs WHERE id = ?').get(runId);
    if (!row) return null;
    return {
      id: row.id,
      websiteId: row.website_id,
      crawlId: row.crawl_id,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      engineVersion: row.engine_version,
      source: row.source,
      summary: parse(row.summary, {}),
      coverage: parse(row.coverage, {})
    };
  }

  latestRun(websiteId) {
    const row = this.db.prepare(
      'SELECT * FROM audit_runs WHERE website_id = ? ORDER BY started_at DESC, rowid DESC LIMIT 1'
    ).get(websiteId);
    if (!row) return null;
    return {
      id: row.id,
      websiteId: row.website_id,
      crawlId: row.crawl_id,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      engineVersion: row.engine_version,
      source: row.source,
      summary: parse(row.summary, {}),
      coverage: parse(row.coverage, {})
    };
  }

  listRuns(websiteId) {
    return this.db.prepare(
      'SELECT id, crawl_id, started_at, finished_at, engine_version, summary FROM audit_runs WHERE website_id = ? ' +
      'ORDER BY started_at DESC, rowid DESC'
    ).all(websiteId).map((row) => ({
      runId: row.id,
      crawlId: row.crawl_id,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      engineVersion: row.engine_version,
      summary: parse(row.summary, {})
    }));
  }

  tasksFor(websiteId) {
    return this.db.prepare('SELECT payload FROM tasks WHERE website_id = ? ORDER BY priority_score DESC, id').all(websiteId)
      .map((row) => parse(row.payload, null))
      .filter(Boolean);
  }

  getTask(taskId) {
    const row = this.db.prepare('SELECT payload FROM tasks WHERE id = ?').get(taskId);
    return row ? parse(row.payload, null) : null;
  }

  // ---- change proposals, approvals, executions, verification (M11) --------------------------------

  // A proposal is stored as its payload plus its current status/version, so the dashboard can list
  // it cheaply; every version is kept in proposal_versions, so an approval recorded against an
  // earlier version is still on record when the proposal is revised.
  saveProposal(proposal) {
    const now = new Date().toISOString();
    const prior = this.getProposal(proposal.id);
    const createdAt = (prior && prior.createdAt) || proposal.createdAt || now;
    const updatedAt = proposal.updatedAt || now;
    const record = { ...proposal, createdAt, updatedAt };
    this.db.prepare(
      'INSERT INTO proposals (id, website_id, task_id, check_id, module_id, kind, risk, status, version, created_at, updated_at, payload) ' +
      'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET ' +
      'status = excluded.status, version = excluded.version, risk = excluded.risk, updated_at = excluded.updated_at, payload = excluded.payload'
    ).run(
      record.id, record.websiteId || '', record.taskId || '', record.checkId || '', record.moduleId || '',
      record.kind || '', record.risk || '', record.status || 'draft', Number(record.version) || 1,
      createdAt, updatedAt, JSON.stringify(record)
    );
    this.db.prepare(
      'INSERT INTO proposal_versions (proposal_id, version, created_at, payload) VALUES (?, ?, ?, ?) ' +
      'ON CONFLICT(proposal_id, version) DO UPDATE SET payload = excluded.payload'
    ).run(record.id, Number(record.version) || 1, updatedAt, JSON.stringify(record));
    return record;
  }

  getProposal(id) {
    const row = this.db.prepare('SELECT payload FROM proposals WHERE id = ?').get(id);
    return row ? parse(row.payload, null) : null;
  }

  listProposals(websiteId) {
    const rows = websiteId
      ? this.db.prepare('SELECT payload FROM proposals WHERE website_id = ? ORDER BY id').all(websiteId)
      : this.db.prepare('SELECT payload FROM proposals ORDER BY website_id, id').all();
    return rows.map((row) => parse(row.payload, null)).filter(Boolean);
  }

  proposalVersions(proposalId) {
    return this.db.prepare('SELECT version, created_at, payload FROM proposal_versions WHERE proposal_id = ? ORDER BY version').all(proposalId)
      .map((row) => ({ version: row.version, at: row.created_at, proposal: parse(row.payload, null) }));
  }

  addApproval(record) {
    const id = record.id || ('apr-' + record.proposalId + '-v' + record.version + '-' + Date.now().toString(36));
    const row = { ...record, id };
    this.db.prepare(
      'INSERT INTO approvals (id, proposal_id, version, decision, actor, note, decided_at, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(row.id, row.proposalId, Number(row.version) || 1, row.status || row.decision || '', row.actor || '',
      row.note || '', row.decidedAt || new Date().toISOString(), JSON.stringify(row));
    return row;
  }

  approvalsFor(proposalId) {
    return this.db.prepare('SELECT payload FROM approvals WHERE proposal_id = ? ORDER BY decided_at, rowid').all(proposalId)
      .map((row) => parse(row.payload, null)).filter(Boolean);
  }

  beginExecution(record) {
    const prior = this.db.prepare('SELECT COUNT(*) AS n FROM executions WHERE proposal_id = ?').get(record.proposalId);
    const attempt = Number(prior && prior.n ? prior.n : 0) + 1;
    const id = record.id || ('exe-' + record.proposalId + '-' + String(attempt).padStart(2, '0'));
    const row = {
      ...record,
      id,
      attempt,
      startedAt: record.startedAt || new Date().toISOString(),
      finishedAt: record.finishedAt || '',
      status: record.status || 'executing'
    };
    this.db.prepare(
      'INSERT INTO executions (id, proposal_id, version, attempt, adapter_id, status, started_at, finished_at, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(row.id, row.proposalId, Number(row.version) || 1, attempt, row.adapterId || '', row.status, row.startedAt, row.finishedAt, JSON.stringify(row));
    return row;
  }

  finishExecution(id, patch) {
    const row = this.db.prepare('SELECT payload FROM executions WHERE id = ?').get(id);
    if (!row) return null;
    const prior = parse(row.payload, {});
    const next = { ...prior, ...(patch || {}), finishedAt: (patch && patch.finishedAt) || new Date().toISOString() };
    this.db.prepare('UPDATE executions SET status = ?, finished_at = ?, payload = ? WHERE id = ?')
      .run(next.status || prior.status || 'executing', next.finishedAt, JSON.stringify(next), id);
    return next;
  }

  executionsFor(proposalId) {
    return this.db.prepare('SELECT payload FROM executions WHERE proposal_id = ? ORDER BY rowid').all(proposalId)
      .map((row) => parse(row.payload, null)).filter(Boolean);
  }

  addSnapshot(record) {
    const id = record.id || ('snap-' + record.proposalId + '-' + Date.now().toString(36));
    const row = { ...record, id };
    this.db.prepare('INSERT INTO snapshots (id, proposal_id, execution_id, captured_at, payload) VALUES (?, ?, ?, ?, ?)')
      .run(row.id, row.proposalId, row.executionId || '', row.capturedAt || new Date().toISOString(), JSON.stringify(row));
    return row;
  }

  snapshotsFor(proposalId) {
    return this.db.prepare('SELECT payload FROM snapshots WHERE proposal_id = ? ORDER BY rowid').all(proposalId)
      .map((row) => parse(row.payload, null)).filter(Boolean);
  }

  latestSnapshot(proposalId) {
    const list = this.snapshotsFor(proposalId);
    return list.length ? list[list.length - 1] : null;
  }

  addObservation(record) {
    const id = record.id || ('obs-' + record.proposalId + '-' + Date.now().toString(36));
    const row = { ...record, id, capturedAt: record.capturedAt || new Date().toISOString() };
    this.db.prepare(
      'INSERT INTO observations (id, proposal_id, execution_id, kind, captured_at, crawl_id, run_id, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(row.id, row.proposalId, row.executionId || '', row.kind || 'post-change', row.capturedAt, row.crawlId || '', row.runId || '', JSON.stringify(row));
    return row;
  }

  observationsFor(proposalId) {
    return this.db.prepare('SELECT payload FROM observations WHERE proposal_id = ? ORDER BY rowid').all(proposalId)
      .map((row) => parse(row.payload, null)).filter(Boolean);
  }

  addVerification(record) {
    const id = record.id || ('ver-' + record.proposalId + '-' + Date.now().toString(36));
    const row = { ...record, id, verifiedAt: record.verifiedAt || new Date().toISOString() };
    this.db.prepare('INSERT INTO verifications (id, proposal_id, execution_id, outcome, verified_at, payload) VALUES (?, ?, ?, ?, ?, ?)')
      .run(row.id, row.proposalId, row.executionId || '', row.outcome || '', row.verifiedAt, JSON.stringify(row));
    return row;
  }

  verificationsFor(proposalId) {
    return this.db.prepare('SELECT payload FROM verifications WHERE proposal_id = ? ORDER BY rowid').all(proposalId)
      .map((row) => parse(row.payload, null)).filter(Boolean);
  }

  addRollback(record) {
    const id = record.id || ('rbk-' + record.proposalId + '-' + Date.now().toString(36));
    const row = {
      ...record,
      id,
      startedAt: record.startedAt || new Date().toISOString(),
      finishedAt: record.finishedAt || new Date().toISOString()
    };
    this.db.prepare('INSERT INTO rollbacks (id, proposal_id, execution_id, status, started_at, finished_at, payload) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(row.id, row.proposalId, row.executionId || '', row.status || '', row.startedAt, row.finishedAt, JSON.stringify(row));
    return row;
  }

  rollbacksFor(proposalId) {
    return this.db.prepare('SELECT payload FROM rollbacks WHERE proposal_id = ? ORDER BY rowid').all(proposalId)
      .map((row) => parse(row.payload, null)).filter(Boolean);
  }

  addEvent(event) {
    this.db.prepare('INSERT INTO change_events (website_id, proposal_id, at, type, note) VALUES (?, ?, ?, ?, ?)')
      .run(event.websiteId || '', event.proposalId || '', event.at || new Date().toISOString(), event.type || '', event.note || '');
    return event;
  }

  eventsFor(websiteId) {
    return this.db.prepare('SELECT seq, website_id, proposal_id, at, type, note FROM change_events WHERE website_id = ? ORDER BY seq').all(websiteId)
      .map((row) => ({ seq: row.seq, websiteId: row.website_id, proposalId: row.proposal_id, at: row.at, type: row.type, note: row.note }));
  }
}

// ---- opening the store, and the snapshot the dashboard reads ----------------------------------------

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_STORE_FILE = path.join(ROOT, 'audit', 'smc-audit.sqlite');

export function openStore(file) {
  return new AuditStore(file || DEFAULT_STORE_FILE);
}

function pageRow(page) {
  const html = page.html || null;
  return {
    url: page.url,
    finalUrl: page.finalUrl || page.url,
    status: page.status,
    contentType: page.contentType || '',
    depth: page.depth === undefined ? null : page.depth,
    responseTimeMs: page.responseTimeMs === undefined ? null : page.responseTimeMs,
    sizeBytes: Number(page.sizeBytes) || 0,
    fetchedAt: page.fetchedAt || '',
    bodyHash: page.bodyHash || '',
    discoveredFrom: page.discoveredFrom || '',
    redirects: Array.isArray(page.redirectChain) ? page.redirectChain.length : 0,
    robotsDisallowed: page.robotsDisallowed === true,
    renderStatus: page.renderStatus || 'not-rendered',
    title: html ? html.title || '' : '',
    metaDescription: html ? html.metaDescription || '' : '',
    h1Count: html && html.headings && html.headings.counts ? Number(html.headings.counts.h1) || 0 : null,
    canonical: html && Array.isArray(html.canonical) ? html.canonical.slice(0, 3) : [],
    structuredDataTypes: html && Array.isArray(html.jsonLd)
      ? [...new Set(html.jsonLd.flatMap((block) => (block && Array.isArray(block.types) ? block.types : [])))]
      : [],
    images: html && html.images ? { total: html.images.total, missingAlt: html.images.missingAlt } : null,
    wordCount: html ? Number(html.wordCount) || 0 : null,
    indexable: pageIsIndexable(page)
  };
}

// A proposal as the dashboard reads it: the proposal itself plus its execution, verification and
// rollback history. A captured snapshot is shown by file and hash only — its content stays in the
// private store and is never sent to a page.
export function proposalView(store, proposal) {
  if (!proposal) return null;
  return {
    ...proposal,
    executions: store.executionsFor(proposal.id),
    verifications: store.verificationsFor(proposal.id),
    rollbacks: store.rollbacksFor(proposal.id),
    snapshots: store.snapshotsFor(proposal.id).map((snapshot) => ({
      id: snapshot.id,
      capturedAt: snapshot.capturedAt,
      files: (Array.isArray(snapshot.files) ? snapshot.files : []).map((file) => ({ file: file.file, url: file.url, sha256: file.sha256 }))
    })),
    observations: store.observationsFor(proposal.id).map((observation) => ({
      id: observation.id,
      kind: observation.kind,
      capturedAt: observation.capturedAt,
      crawlId: observation.crawlId,
      runId: observation.runId,
      complete: observation.complete !== false,
      check: observation.check || null
    }))
  };
}

// One website's audit as the dashboard reads it: the newest run, its findings, every task for the
// website and the crawl history. `store.snapshot` and the committed demonstration file share this
// shape exactly, so one renderer serves both and the source line says which one is on screen.
export function snapshotFor(store, websiteId) {
  const website = store.getWebsite(websiteId);
  const run = store.latestRun(websiteId);
  const crawl = store.latestCrawl(websiteId);
  if (!run && !crawl) return null;
  const findings = run ? store.findingsForRun(run.id) : [];
  const tasks = store.tasksFor(websiteId);
  const runs = store.listRuns(websiteId);
  const crawls = store.listCrawls(websiteId);
  return {
    websiteId,
    website: website ? {
      id: website.id,
      name: website.name || website.id,
      domain: website.domain || '',
      record: website.record || 'private-local',
      baseUrl: website.baseUrl || '',
      // The adapter id only: the directory an adapter writes is a local path and stays in the store.
      execution: website.execution && website.execution.adapterId ? { adapterId: website.execution.adapterId } : null
    } : null,
    generatedAt: new Date().toISOString(),
    engineVersion: (run && run.engineVersion) || ENGINE_VERSION,
    crawl: crawl ? {
      crawlId: crawl.crawlId,
      startedAt: crawl.startedAt,
      finishedAt: crawl.finishedAt,
      config: crawl.config || {},
      summary: crawl.summary || {},
      robots: crawl.robots ? {
        url: crawl.robots.url || '',
        status: crawl.robots.status,
        found: crawl.robots.found === true,
        disallowCount: Number(crawl.robots.disallowCount) || 0,
        crawlDelay: crawl.robots.crawlDelay === undefined ? null : crawl.robots.crawlDelay,
        sitemaps: Array.isArray(crawl.robots.sitemaps) ? crawl.robots.sitemaps : []
      } : null,
      sitemap: crawl.sitemap ? {
        files: Array.isArray(crawl.sitemap.files) ? crawl.sitemap.files : [],
        entries: Array.isArray(crawl.sitemap.entries) ? crawl.sitemap.entries.length : 0
      } : null
    } : null,
    pages: crawl ? crawl.pages.map(pageRow) : [],
    run: run ? {
      id: run.id,
      crawlId: run.crawlId,
      startedAt: run.startedAt,
      finishedAt: run.finishedAt,
      engineVersion: run.engineVersion,
      summary: run.summary || {},
      coverage: run.coverage || {}
    } : null,
    findings,
    tasks,
    history: runs.map((entry) => ({
      runId: entry.runId,
      crawlId: entry.crawlId,
      at: entry.finishedAt,
      pages: Number(entry.summary && entry.summary.pages) || 0,
      failed: Number(entry.summary && entry.summary.failed) || 0,
      affectedUrls: Number(entry.summary && entry.summary.affectedUrls) || 0
    })),
    crawls: crawls.map((entry) => ({
      crawlId: entry.crawlId,
      startedAt: entry.startedAt,
      finishedAt: entry.finishedAt,
      pages: Number(entry.summary && entry.summary.pages) || 0,
      errors: Number(entry.summary && entry.summary.errors) || 0
    })),
    changes: {
      proposals: store.listProposals(websiteId).map((proposal) => proposalView(store, proposal)),
      events: store.eventsFor(websiteId)
    },
    intent: (website && website.intent) || null
  };
}

// The whole store as one document: what the loopback bridge serves and what the demonstration file
// commits (with one website in it).
export function auditDoc(store, source) {
  const websites = {};
  store.listWebsites().forEach((website) => {
    const snapshot = snapshotFor(store, website.id);
    if (snapshot) websites[website.id] = snapshot;
  });
  return {
    schema: AUDIT_SCHEMA,
    source: source || 'local-audit-store',
    generatedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION,
    websites
  };
}

export function storeStats(store) {
  const websites = store.listWebsites();
  const tasks = websites.flatMap((website) => store.tasksFor(website.id));
  const proposals = store.listProposals();
  return {
    websites: websites.length,
    tasks: tasks.length,
    openTasks: tasks.filter((task) => task.status === 'open' || task.status === 'in-progress').length,
    proposals: proposals.length,
    verifiedProposals: proposals.filter((proposal) => proposal.status === 'verified').length
  };
}

