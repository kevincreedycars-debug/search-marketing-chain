// research-health.js — the pure monitoring rules (M5.5), shared by the collector and the
// dashboard: how often a source is due, how its measured health reads, whether the run log's
// record count is a snapshot or a total, and when a node's evidence comes up for re-review.
// Nothing here writes data, changes a node status or adds an evidence record.

// How often a source is fetched. `manual` and `none` are never fetched automatically.
// scripts/collect-sources.mjs imports this map, so there is one definition of "due".
export const FREQUENCY_HOURS = { continuous: 6, daily: 20, weekly: 144, manual: Infinity, none: Infinity };

export const FREQUENCY_LABELS = { continuous: 'every 6 hours', daily: 'daily', weekly: 'weekly', manual: 'hand entry only', none: 'not collected' };

// A source is due when its registered frequency has elapsed since the last attempt, or when it
// has never been attempted. `manual` / `none` sources are never due.
export function isDue(source, now, force) {
  if (force) return true;
  const hours = FREQUENCY_HOURS[source && source.collectionFrequency];
  if (hours === undefined || !Number.isFinite(hours)) return false;
  const last = Date.parse((source && source.lastAttemptedCheck) || '');
  if (!Number.isFinite(last)) return true;
  return now.getTime() - last >= hours * 3600 * 1000;
}

export function isAutomated(source) {
  return Boolean(source && source.automated === true);
}

// Days since an ISO moment or date, or null when it is missing or unreadable.
export function daysSince(value, now) {
  if (!value) return null;
  const at = Date.parse(value);
  if (!Number.isFinite(at)) return null;
  return Math.floor((now.getTime() - at) / 86400000);
}

export function addDays(value, days) {
  const at = Date.parse(value);
  if (!Number.isFinite(at)) return null;
  return new Date(at + days * 86400000).toISOString().slice(0, 10);
}

// Measured health of one source. Every field is read from the registry; nothing is inferred
// from the source's URL, and a source that has never answered stays `not-configured`/`manual`.
export function sourceHealth(source, now) {
  const hours = FREQUENCY_HOURS[source.collectionFrequency];
  const automated = isAutomated(source);
  const due = automated ? isDue(source, now) : false;
  const lastAttempt = Date.parse(source.lastAttemptedCheck || '');
  const nextDueAt = automated && Number.isFinite(hours) && Number.isFinite(lastAttempt)
    ? new Date(lastAttempt + hours * 3600 * 1000).toISOString()
    : null;
  const failures = Number(source.consecutiveFailures) || 0;
  return {
    id: source.id,
    name: source.name,
    repository: source.repository,
    status: source.connectionStatus || 'not-configured',
    automated,
    due,
    nextDueAt,
    lastRunOutcome: source.lastRunOutcome || null,
    lastRunRecords: Number.isInteger(source.lastRunRecords) ? source.lastRunRecords : null,
    consecutiveFailures: failures,
    lastSuccessAgeDays: daysSince(source.lastSuccessfulCheck, now),
    lastAttemptAgeDays: daysSince(source.lastAttemptedCheck, now),
    // A source needs attention when it is automated and its measured state is not healthy, or
    // when it has failed more than once. A permanently blocked source is listed, not alarmed on.
    needsAttention: automated && (failures >= 2 || source.connectionStatus === 'error' || source.connectionStatus === 'disconnected')
  };
}

// The whole registry read as one digest: what is healthy, what needs attention, what is due now
// and what the collector will pick up next.
export function healthDigest(sources, now) {
  const rows = (sources || []).map((source) => sourceHealth(source, now));
  const byStatus = {};
  rows.forEach((row) => { byStatus[row.status] = (byStatus[row.status] || 0) + 1; });
  const attention = rows.filter((row) => row.needsAttention)
    .sort((a, b) => b.consecutiveFailures - a.consecutiveFailures || a.id.localeCompare(b.id));
  const dueNow = rows.filter((row) => row.due).sort((a, b) => a.id.localeCompare(b.id));
  const waiting = rows.filter((row) => row.automated && !row.due)
    .sort((a, b) => String(a.nextDueAt || '').localeCompare(String(b.nextDueAt || '')));
  const manual = rows.filter((row) => !row.automated).sort((a, b) => a.id.localeCompare(b.id));
  return {
    total: rows.length,
    automated: rows.filter((row) => row.automated).length,
    connected: byStatus.connected || 0,
    byStatus,
    rows,
    attention,
    dueNow,
    waiting,
    manual
  };
}

// The run log's totals are a snapshot of the newest run; the repository files hold the current
// totals. They differ whenever a record is committed by hand (a paper, a task import) without a
// collection run, so the two numbers are reported side by side, never conflated.
export function runSnapshotTotals(status) {
  const totals = (status && status.totals) || {};
  const atRun = Number.isInteger(totals.recordsAtRun)
    ? totals.recordsAtRun
    : (Number.isInteger(totals.records) ? totals.records : null);
  return {
    atRun,
    runId: (status && status.runId) || null,
    sources: Number.isInteger(totals.sources) ? totals.sources : null,
    automated: Number.isInteger(totals.automated) ? totals.automated : null,
    scope: totals.scope || 'newest-run'
  };
}

// The current repository totals, read from the loaded repository documents.
export function currentTotals(repositories) {
  let records = 0;
  let files = 0;
  (repositories || []).forEach((doc) => {
    if (!doc) return;
    files += 1;
    records += Array.isArray(doc.records) ? doc.records.length : (Number.isInteger(doc.counts && doc.counts.total) ? doc.counts.total : 0);
  });
  return { records, files };
}

export const REVIEW_WINDOW_DAYS = 180;
export const REVIEW_SOON_DAYS = 30;

function walkNodes(node, out) {
  out.push(node);
  (node.children || []).forEach((child) => walkNodes(child, out));
  return out;
}

// Re-review scheduling: when each node's recorded evidence comes up for another look. This is a
// schedule derived from `lastReviewed`, not a review: it changes no status, adds no evidence and
// is not Milestone 2 adjudication.
export function reReviewSchedule(chain, now, options) {
  const opts = options || {};
  const windowDays = Number(opts.windowDays) || REVIEW_WINDOW_DAYS;
  const soonDays = Number(opts.soonDays) || REVIEW_SOON_DAYS;
  const buckets = { overdue: [], dueSoon: [], scheduled: [], undated: [] };
  const categories = [];
  ((chain && chain.categories) || []).forEach((category) => {
    const nodes = (category.roots || category.nodes || []).flatMap((node) => walkNodes(node, []));
    let earliest = null;
    nodes.forEach((node) => {
      const dueAt = addDays(node.lastReviewed, windowDays);
      if (!dueAt) {
        buckets.undated.push({ nodeId: node.id, name: node.name, categoryId: category.id, status: node.status });
        return;
      }
      const daysUntilDue = Math.floor((Date.parse(dueAt) - now.getTime()) / 86400000);
      const row = {
        nodeId: node.id, name: node.name, categoryId: category.id, status: node.status,
        lastReviewed: node.lastReviewed, dueAt, daysUntilDue
      };
      if (daysUntilDue < 0) buckets.overdue.push(row);
      else if (daysUntilDue <= soonDays) buckets.dueSoon.push(row);
      else buckets.scheduled.push(row);
      if (!earliest || dueAt < earliest) earliest = dueAt;
    });
    categories.push({ categoryId: category.id, name: category.name, nodes: nodes.length, earliestDueAt: earliest });
  });
  const byDue = (a, b) => String(a.dueAt).localeCompare(String(b.dueAt)) || a.nodeId.localeCompare(b.nodeId);
  buckets.overdue.sort(byDue);
  buckets.dueSoon.sort(byDue);
  buckets.scheduled.sort(byDue);
  return {
    windowDays,
    soonDays,
    buckets,
    counts: {
      total: buckets.overdue.length + buckets.dueSoon.length + buckets.scheduled.length + buckets.undated.length,
      overdue: buckets.overdue.length,
      dueSoon: buckets.dueSoon.length,
      scheduled: buckets.scheduled.length,
      undated: buckets.undated.length
    },
    categories
  };
}
