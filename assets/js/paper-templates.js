// paper-templates.js — the pure rules for an SMC paper (M5.3): which template a paper is
// written against, whether every section the template requires has an answer of at least the
// required length, and how a new import becomes the next version of an existing paper.
// Nothing here writes data, and no answer ever becomes evidence: a paper is this project's
// own synthesis, and it reports a claim that the evidence already recorded either supports
// or does not.

import { wordCount } from './research-triage.js';

export const PAPER_KIND = 'paper';
export const PACKET_SCHEMA = 'smc.research-packet.v1';

export function templateDoc(templatesFileDoc) {
  const doc = templatesFileDoc || {};
  return { ...doc, templates: Array.isArray(doc.templates) ? doc.templates : [] };
}

export function templateFor(doc, templateId) {
  return templateDoc(doc).templates.find((template) => template.id === templateId) || null;
}

export function templateOptions(doc) {
  return templateDoc(doc).templates.map((template) => ({
    id: template.id,
    name: template.name,
    purpose: template.purpose,
    sections: template.sections || []
  }));
}

// The newest import of a paper. A revision list is ordered, so the last one is the reading of
// record; earlier versions stay in the file and are never rewritten.
export function latestRevision(record) {
  const revisions = (record && record.details && Array.isArray(record.details.revisions))
    ? record.details.revisions
    : [];
  return revisions.length ? revisions[revisions.length - 1] : null;
}

export function nextVersion(record) {
  const revisions = (record && record.details && Array.isArray(record.details.revisions))
    ? record.details.revisions
    : [];
  return revisions.reduce((top, revision) => Math.max(top, Number(revision.version) || 0), 0) + 1;
}

export function answerFor(revision, sectionId) {
  const sections = (revision && Array.isArray(revision.sections)) ? revision.sections : [];
  const found = sections.find((section) => section.id === sectionId);
  return found ? String(found.answer || '') : '';
}

// One section against its own rule: an answer, and enough words when the template asks for a
// minimum. Words are counted by whitespace, the same way the validator counts them.
export function sectionState(section, answer) {
  const words = wordCount(answer);
  const minWords = Number(section && section.minWords) || 0;
  const filled = words > 0;
  return {
    id: section && section.id,
    label: section && section.label,
    words,
    minWords,
    filled,
    required: Boolean(section && section.required),
    ok: filled && words >= minWords
  };
}

export function sectionsState(template, answers) {
  const sections = (template && template.sections) || [];
  const given = answers || {};
  return sections.map((section) => sectionState(section, given[section.id]));
}

// The rules an import has to pass before it can be committed, checked here so the papers view
// and the JSON it hands back agree with scripts/validate-data.mjs.
export function validatePaperRecord(record, templatesDoc, options) {
  const errors = [];
  const doc = templateDoc(templatesDoc);
  const prefix = (options && options.prefix) || 'spap-';
  const knownNodes = (options && options.nodeIds) || null;
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { ok: false, errors: ['A paper record must be a JSON object.'] };
  }

  if (record.kind !== PAPER_KIND) errors.push('kind must be "' + PAPER_KIND + '".');
  if (typeof record.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(record.id)) errors.push('id must be a lowercase slug.');
  else if (!record.id.startsWith(prefix)) errors.push('id must start with "' + prefix + '".');
  if (!record.title || !String(record.title).trim()) errors.push('title is required.');
  if (!record.summary || !String(record.summary).trim()) errors.push('summary is required.');
  if (record.publishedAt && !/^\d{4}-\d{2}-\d{2}$/.test(String(record.publishedAt))) errors.push('publishedAt must be YYYY-MM-DD.');
  if (record.reviewStatus && !['unreviewed', 'reviewed', 'promoted', 'excluded'].includes(record.reviewStatus)) {
    errors.push('reviewStatus must be unreviewed, reviewed, promoted or excluded.');
  }
  if (record.reviewStatus === 'promoted') {
    errors.push('a paper cannot be promoted: it reports evidence, it is not an evidence record.');
  }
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
  const template = templateFor(doc, details.templateId);
  if (!template) errors.push('details.templateId "' + (details.templateId || '') + '" is not in the template file.');
  const revisions = Array.isArray(details.revisions) ? details.revisions : [];
  if (!revisions.length) {
    errors.push('details.revisions must hold at least one version.');
    return { ok: false, errors };
  }

  let expected = 1;
  revisions.forEach((revision, index) => {
    const at = 'details.revisions[' + index + ']';
    if (revision.version !== expected) errors.push(at + ': version must be ' + expected + '.');
    expected += 1;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(revision.importedAt || ''))) errors.push(at + ': importedAt must be YYYY-MM-DD.');
    if (!template) return;
    const answers = {};
    (Array.isArray(revision.sections) ? revision.sections : []).forEach((section) => {
      answers[section.id] = section.answer;
      if (!template.sections.some((known) => known.id === section.id)) {
        errors.push(at + ': section "' + section.id + '" is not part of template "' + template.id + '".');
      }
    });
    sectionsState(template, answers).forEach((state) => {
      if (!state.required) return;
      if (!state.filled) errors.push(at + ': required section "' + state.id + '" has no answer.');
      else if (state.words < state.minWords) {
        errors.push(at + ': section "' + state.id + '" has ' + state.words + ' words, the template asks for ' +
          state.minWords + '.');
      }
    });
  });

  return { ok: errors.length === 0, errors };
}

// A new import of an existing paper becomes the next version; the record's own fields are kept
// as they were, so nothing already written is overwritten by a later reading.
export function appendRevision(record, revision) {
  const base = record && typeof record === 'object' ? record : {};
  const details = base.details && typeof base.details === 'object' ? base.details : {};
  const revisions = Array.isArray(details.revisions) ? details.revisions.slice() : [];
  return {
    ...base,
    details: { ...details, revisions: [...revisions, revision] }
  };
}

export function paperSlug(title) {
  const slug = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .filter(Boolean)
    .slice(0, 8)
    .join('-');
  return slug || 'untitled-paper';
}
