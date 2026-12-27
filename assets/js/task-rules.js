// task-rules.js — the pure rules for a research task (M5.4). A task is a question that is still
// open: it records what is not yet known, never what is true. Nothing here writes data, and no
// task state ever moves a node status, adds an evidence record or changes a review status.

export const TASK_KIND = 'task';
export const TASK_PREFIX_FALLBACK = 'task';

// The four states a task may be in. `answered` means the question was answered somewhere else
// (a paper, a committed record); the task itself is never the answer.
export const TASK_STATES = ['open', 'in-progress', 'answered', 'blocked'];

export const TASK_STATE_LABELS = {
  open: 'Open',
  'in-progress': 'In progress',
  answered: 'Answered',
  blocked: 'Blocked'
};

// The badge a state borrows from the existing evidence language: green only for a task whose
// question has been answered, amber for the two states that are still asking, grey for blocked.
export const TASK_STATE_BADGES = {
  open: 'badge-suspected',
  'in-progress': 'badge-suspected',
  answered: 'badge-confirmed',
  blocked: 'badge-evidence'
};

export function isTaskRecord(record) {
  return Boolean(record) && record.kind === TASK_KIND;
}

export function taskState(record) {
  const state = record && record.details && record.details.state;
  return TASK_STATES.includes(state) ? state : 'open';
}

export function taskStateLabel(record) {
  return TASK_STATE_LABELS[taskState(record)] || TASK_STATE_LABELS.open;
}

export function taskDueReview(record) {
  const due = record && record.details && record.details.dueReview;
  return typeof due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : '';
}

// Days until the review date, negative when it has passed. A task with no review date has no due
// state: it is not late, it simply has not been scheduled.
export function dueState(record, today) {
  const due = taskDueReview(record);
  if (!due) return { due: '', days: null, overdue: false, soon: false };
  const now = Date.parse(String(today || '').slice(0, 10) + 'T00:00:00Z');
  const then = Date.parse(due + 'T00:00:00Z');
  if (!Number.isFinite(now) || !Number.isFinite(then)) return { due, days: null, overdue: false, soon: false };
  const days = Math.round((then - now) / 86400000);
  return { due, days, overdue: days < 0, soon: days >= 0 && days <= 7 };
}

export function taskSlug(title) {
  const slug = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .filter(Boolean)
    .slice(0, 8)
    .join('-');
  return slug || 'untitled-task';
}

// A task id is permanent, so a second task with the same wording gets the next free suffix
// rather than overwriting the first one.
export function nextTaskId(records, title, prefix) {
  const base = (prefix || (TASK_PREFIX_FALLBACK + '-')) + taskSlug(title);
  const taken = new Set((records || []).map((record) => record.id));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(base + '-' + n)) n += 1;
  return base + '-' + n;
}

// The trail a task carries: the paper it is behind, and through that paper the claim nodes and
// the evidence already recorded for them. Every link is resolved against loaded data, and a link
// that cannot be resolved is reported as missing rather than assumed.
export function taskTrail(record, options) {
  const opts = options || {};
  const papers = opts.papers || [];
  const details = (record && record.details) || {};
  const paperId = typeof details.paperId === 'string' ? details.paperId : '';
  const paper = paperId ? papers.find((entry) => entry.id === paperId) || null : null;
  const nodeIds = (record && Array.isArray(record.nodeIds) && record.nodeIds.length)
    ? record.nodeIds
    : (paper && Array.isArray(paper.nodeIds) ? paper.nodeIds : []);
  return {
    paperId,
    paper,
    paperMissing: Boolean(paperId) && !paper,
    nodeIds,
    blockedBy: Array.isArray(details.blockedBy) ? details.blockedBy : [],
    nextStep: typeof details.nextStep === 'string' ? details.nextStep : ''
  };
}

// The rules an import has to pass before it can be committed, kept in step with the task rules
// in scripts/validate-data.mjs.
export function validateTaskRecord(record, options) {
  const errors = [];
  const prefix = (options && options.prefix) || (TASK_PREFIX_FALLBACK + '-');
  const knownNodes = (options && options.nodeIds) || null;
  const knownSources = (options && options.sourceIds) || null;
  const knownPapers = (options && options.paperIds) || null;

  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { ok: false, errors: ['A task record must be a JSON object.'] };
  }
  if (record.kind !== TASK_KIND) errors.push('kind must be "' + TASK_KIND + '".');
  if (typeof record.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(record.id)) errors.push('id must be a lowercase slug.');
  else if (!record.id.startsWith(prefix)) errors.push('id must start with "' + prefix + '".');
  if (!record.title || !String(record.title).trim()) errors.push('title is required.');
  if (!record.summary || !String(record.summary).trim()) errors.push('summary is required.');
  if (typeof record.url !== 'string' || !/^https?:\/\//.test(record.url)) errors.push('url must be an absolute URL.');
  if (record.provenance !== 'owner-authored') errors.push('a task is written by the owner: provenance must be "owner-authored".');
  if (!['unreviewed', 'reviewed', 'excluded'].includes(record.reviewStatus)) {
    errors.push('reviewStatus must be unreviewed, reviewed or excluded: a task is never promoted.');
  }
  ['firstSeen', 'lastSeen'].forEach((key) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(record[key] || ''))) errors.push(key + ' must be YYYY-MM-DD.');
  });
  if (Array.isArray(record.nodeIds)) {
    record.nodeIds.forEach((id) => {
      if (knownNodes && !knownNodes.has(id)) errors.push('nodeIds entry "' + id + '" is not a known node.');
    });
  } else {
    errors.push('nodeIds must be an array.');
  }

  const details = record.details;
  if (!details || typeof details !== 'object' || Array.isArray(details)) {
    errors.push('details must be an object.');
    return { ok: false, errors };
  }
  if (!TASK_STATES.includes(details.state)) {
    errors.push('details.state must be one of ' + TASK_STATES.join(', ') + '.');
  }
  if (details.nextStep !== undefined && !String(details.nextStep || '').trim()) {
    errors.push('details.nextStep must say what to do next when present.');
  }
  if (details.dueReview !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(details.dueReview))) {
    errors.push('details.dueReview must be YYYY-MM-DD.');
  }
  if (details.paperId !== undefined) {
    if (typeof details.paperId !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(details.paperId)) {
      errors.push('details.paperId must be a record id.');
    } else if (knownPapers && !knownPapers.has(details.paperId)) {
      errors.push('details.paperId "' + details.paperId + '" is not a committed paper.');
    }
  }
  if (details.blockedBy !== undefined) {
    if (!Array.isArray(details.blockedBy)) errors.push('details.blockedBy must be an array of source ids.');
    else {
      details.blockedBy.forEach((id) => {
        if (typeof id !== 'string' || !/^src-[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
          errors.push('details.blockedBy entry "' + id + '" is not a source id.');
        } else if (knownSources && !knownSources.has(id)) {
          errors.push('details.blockedBy entry "' + id + '" is not a registered source.');
        }
      });
    }
  }

  return { ok: errors.length === 0, errors };
}

// The queue as counts: how many tasks are asking, how many have been answered, how many are due
// for review soon and how many have passed the date they were scheduled for.
export function taskCounts(records, today) {
  const summary = { total: 0, open: 0, 'in-progress': 0, answered: 0, blocked: 0, soon: 0, overdue: 0, unscheduled: 0 };
  (records || []).forEach((record) => {
    if (!isTaskRecord(record)) return;
    summary.total += 1;
    summary[taskState(record)] += 1;
    const due = dueState(record, today);
    if (!due.due) summary.unscheduled += 1;
    else if (due.overdue) summary.overdue += 1;
    else if (due.soon) summary.soon += 1;
  });
  return summary;
}
