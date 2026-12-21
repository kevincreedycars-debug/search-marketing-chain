// research-view.js — Research Inbox (capture + triage) and Research Ingested
// (items marked ingested locally, plus the commit-backed repository register).

import { state } from './data.js';
import { esc } from './chain-view.js';
import * as store from './research-store.js';

let controller = null;

const STATUS_LABELS = { pending: 'Pending', 'under-review': 'Under review', ingested: 'Ingested' };

function formatDate(iso) {
  if (!iso) return 'not recorded';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toISOString().slice(0, 10);
}

function statusBadge(status) {
  if (status === 'ingested') return '<span class="badge badge-confirmed">Ingested</span>';
  if (status === 'under-review') return '<span class="badge badge-suspected">Under review</span>';
  return '<span class="badge badge-evidence">Pending</span>';
}

function headerMarkup(mode, records) {
  const counts = store.counts(records);
  const inbox = mode === 'inbox';
  const title = inbox ? 'Research Inbox' : 'Research Ingested';
  const tagline = inbox
    ? 'Capture every URL, paper, patent and announcement worth checking. Records live in this browser only; nothing here changes repository data until a commit is made.'
    : 'Items marked ingested in this browser, plus research that has been validated and committed to the repository register. Browser status is workflow state, not proof of integration.';

  return (
    '<header class="chain-head">' +
      '<div class="chain-head-main">' +
        '<h1>' + title + '</h1>' +
        '<p class="chain-tagline">' + tagline + '</p>' +
        '<div class="chain-meta">' +
          '<span class="chip">' + counts.pending + ' pending</span>' +
          '<span class="chip">' + counts.underReview + ' under review</span>' +
          '<span class="chip">' + counts.ingested + ' ingested locally</span>' +
          '<span class="chip">' + state.register.length + ' in repository register</span>' +
        '</div>' +
      '</div>' +
      '<div class="chain-progress" aria-label="Research counts">' +
        '<div class="progress-item"><span class="progress-value">' + counts.total + '</span><span class="progress-label">Captured</span></div>' +
        '<div class="progress-item"><span class="progress-value is-suspected">' + (counts.pending + counts.underReview) + '</span><span class="progress-label">Open</span></div>' +
        '<div class="progress-item"><span class="progress-value is-confirmed">' + counts.ingested + '</span><span class="progress-label">Ingested</span></div>' +
      '</div>' +
    '</header>'
  );
}

function exportImportMarkup() {
  return (
    '<div class="form-actions">' +
      '<button class="btn" type="button" data-export>Export JSON</button>' +
      '<label class="btn" for="research-import">Import JSON</label>' +
      '<input id="research-import" type="file" accept="application/json,.json" data-import hidden>' +
    '</div>'
  );
}

function addFormMarkup() {
  const engineChecks = store.ENGINE_OPTIONS.map((engine, index) => {
    return '<label class="check"><input type="checkbox" name="engines" value="' + esc(engine.id) + '"' + (index === 0 ? ' checked' : '') + '>' + esc(engine.label) + '</label>';
  }).join('');
  return (
    '<section class="panel" aria-labelledby="add-research-heading">' +
      '<h2 id="add-research-heading">Add research</h2>' +
      '<p class="panel-note">One URL per line. Add an optional title after a pipe character: <code>https://example.com/page | Page title</code>. URLs are normalised before storage, so tracking parameters and trailing slashes will not create duplicates.</p>' +
      '<form data-add-form novalidate>' +
        '<div class="field">' +
          '<label for="research-urls">URLs</label>' +
          '<textarea class="textarea" id="research-urls" name="urls" placeholder="https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview | Sitemaps overview"></textarea>' +
        '</div>' +
        '<div class="field">' +
          '<span class="field-label">Engines</span>' +
          '<div class="checks">' + engineChecks + '</div>' +
        '</div>' +
        '<div class="field">' +
          '<label for="research-notes">Notes</label>' +
          '<input class="input" id="research-notes" name="notes" type="text" placeholder="Why this matters and what to check">' +
        '</div>' +
        exportImportMarkup() +
        '<div class="form-actions" style="margin-top:10px">' +
          '<button class="btn btn-primary" type="submit">Add to inbox</button>' +
        '</div>' +
      '</form>' +
    '</section>'
  );
}

function recordMarkup(record, mode) {
  const engines = (record.engines || []).map((id) => {
    const found = store.ENGINE_OPTIONS.find((engine) => engine.id === id);
    return found ? found.label : id;
  }).join(', ');
  const linkedNodes = (record.nodeIds || []).join(', ');
  const id = esc(record.id);

  return (
    '<article class="record" data-record="' + id + '" data-status="' + esc(record.status) + '">' +
      '<div class="record-head">' +
        '<span class="record-id">' + id + '</span>' +
        '<span class="record-title">' + esc(record.title) + '</span>' +
        statusBadge(record.status) +
      '</div>' +
      '<a class="record-url" href="' + esc(record.url) + '" target="_blank" rel="noopener noreferrer">' + esc(record.url) + '</a>' +
      '<div class="record-meta">' +
        '<span class="chip">' + esc(engines || 'No engine selected') + '</span>' +
        '<span class="chip">Added ' + esc(formatDate(record.addedAt)) + '</span>' +
        (record.reviewedAt ? '<span class="chip">Reviewed ' + esc(formatDate(record.reviewedAt)) + '</span>' : '') +
        (record.ingestedAt ? '<span class="chip">Ingested ' + esc(formatDate(record.ingestedAt)) + '</span>' : '') +
        (linkedNodes ? '<span class="chip">Nodes ' + esc(linkedNodes) + '</span>' : '') +
      '</div>' +
      '<div class="record-controls">' +
        (mode === 'inbox'
          ? '<label class="field-label" for="status-' + id + '">Status</label>' +
            '<select class="select" id="status-' + id + '" data-status-select>' +
              store.STATUSES.map((status) => '<option value="' + status + '"' + (record.status === status ? ' selected' : '') + '>' + STATUS_LABELS[status] + '</option>').join('') +
            '</select>'
          : '<button class="btn btn-sm" type="button" data-restore>Back to inbox</button>') +
        '<button class="btn btn-sm btn-danger" type="button" data-delete>Delete</button>' +
      '</div>' +
      '<div class="record-fields">' +
        '<div class="field"><label for="notes-' + id + '">Notes</label>' +
          '<textarea class="textarea" id="notes-' + id + '" data-field="notes">' + esc(record.notes || '') + '</textarea></div>' +
        '<div class="field"><label for="findings-' + id + '">Findings</label>' +
          '<textarea class="textarea" id="findings-' + id + '" data-field="findings">' + esc(record.findings || '') + '</textarea></div>' +
        '<div class="form-actions"><button class="btn btn-sm btn-primary" type="button" data-save>Save notes</button></div>' +
      '</div>' +
    '</article>'
  );
}

function registerMarkup() {
  const records = Array.isArray(state.register) ? state.register : [];
  const rows = records.length
    ? '<ul class="register-list">' + records.map((record) => {
        const primary = record.primaryChecked === true;
        return (
          '<li class="register-item">' +
            '<span class="badge badge-' + (primary ? 'confirmed' : 'evidence') + '">' + (primary ? 'Primary checked' : 'Not primary-checked') + '</span>' +
            '<span class="register-title">' + esc(record.title || record.id || 'Untitled record') + '</span>' +
            '<span class="ev-pub">' + esc(record.publisher || '') + (record.date ? ' · ' + esc(record.date) : '') + '</span>' +
          '</li>'
        );
      }).join('') + '</ul>'
    : '<p class="muted">The register is empty. Research enters it only through a reviewed commit that adds an entry to <code>data/research/research-register.json</code> and, where used, <code>data/evidence.json</code>.</p>';

  return (
    '<section class="panel" aria-labelledby="register-heading">' +
      '<h2 id="register-heading">Repository register</h2>' +
      '<p class="panel-note">Validated research committed to <code>data/research/research-register.json</code>' +
        (state.registerUpdated ? ', last updated ' + esc(state.registerUpdated) : '') + '. This list is shared by everyone who opens the app.</p>' +
      rows +
    '</section>'
  );
}

export function destroyResearchView() {
  if (controller) {
    controller.abort();
    controller = null;
  }
}

export function renderResearchView(container, options) {
  const mode = options.mode === 'ingested' ? 'ingested' : 'inbox';
  const records = store.loadRecords();
  const visible = records
    .filter((record) => (mode === 'ingested' ? record.status === 'ingested' : record.status !== 'ingested'))
    .sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt)));

  const emptyText = mode === 'ingested'
    ? 'No records are marked ingested yet. Review a record in the Research Inbox, then set its status to Ingested.'
    : 'No open research yet. Add a URL above to start the queue.';

  container.innerHTML =
    headerMarkup(mode, records) +
    (mode === 'inbox' ? addFormMarkup() : '') +
    (mode === 'ingested'
      ? '<section class="panel" aria-labelledby="backup-heading"><h2 id="backup-heading">Backup and transfer</h2>' +
        '<p class="panel-note">Records live in this browser only. Export to keep a copy, or import an earlier export on another machine.</p>' +
        exportImportMarkup() + '</section>'
      : '') +
    '<section class="panel" aria-labelledby="records-heading">' +
      '<h2 id="records-heading">' + (mode === 'ingested' ? 'Ingested in this browser' : 'Open records') + '</h2>' +
      (visible.length
        ? '<div class="records">' + visible.map((record) => recordMarkup(record, mode)).join('') + '</div>'
        : '<p class="muted">' + emptyText + '</p>') +
    '</section>' +
    (mode === 'ingested' ? registerMarkup() : '');

  bind(container, options);
}

function downloadExport() {
  const envelope = store.exportEnvelope(store.loadRecords());
  const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'smc-research-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function uniqueReasons(skipped) {
  const reasons = [];
  skipped.forEach((item) => { if (item.reason && reasons.indexOf(item.reason) === -1) reasons.push(item.reason); });
  return reasons.join('; ');
}

function bind(container, options) {
  if (controller) controller.abort();
  controller = new AbortController();
  const signal = controller.signal;

  const notify = (message, isError) => {
    if (typeof options.onToast === 'function') options.onToast(message, !!isError);
  };
  const refresh = () => {
    if (typeof options.onChange === 'function') options.onChange();
    renderResearchView(container, options);
  };

  container.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-add-form]');
    if (!form) return;
    event.preventDefault();
    const entries = store.parseUrlLines(form.querySelector('[name="urls"]').value);
    if (!entries.length) {
      notify('Enter at least one URL to add to the inbox.', true);
      return;
    }
    const engines = Array.from(form.querySelectorAll('[name="engines"]:checked')).map((input) => input.value);
    const notes = form.querySelector('[name="notes"]').value.trim();
    const result = store.addEntries(entries, { engines, notes });
    if (result.added.length) {
      notify('Added ' + result.added.length + ' record' + (result.added.length === 1 ? '' : 's') +
        (result.skipped.length ? ' · skipped ' + result.skipped.length + ' (' + uniqueReasons(result.skipped) + ')' : '') + '.', false);
      refresh();
    } else {
      notify('Nothing added: ' + uniqueReasons(result.skipped) + '.', true);
    }
  }, { signal });

  container.addEventListener('click', (event) => {
    if (event.target.closest('[data-export]')) {
      downloadExport();
      notify('Research export downloaded.', false);
      return;
    }
    const card = event.target.closest('[data-record]');
    if (!card) return;
    const id = card.getAttribute('data-record');

    if (event.target.closest('[data-delete]')) {
      if (!window.confirm('Delete ' + id + ' from this browser\'s research store? This cannot be undone.')) return;
      store.deleteRecord(id);
      notify(id + ' deleted from the research store.', false);
      refresh();
      return;
    }
    if (event.target.closest('[data-restore]')) {
      store.updateRecord(id, { status: 'pending' });
      notify(id + ' moved back to the Research Inbox.', false);
      refresh();
      return;
    }
    if (event.target.closest('[data-save]')) {
      store.updateRecord(id, {
        notes: card.querySelector('[data-field="notes"]').value,
        findings: card.querySelector('[data-field="findings"]').value
      });
      notify(id + ' notes saved.', false);
      refresh();
    }
  }, { signal });

  container.addEventListener('change', (event) => {
    const select = event.target.closest('[data-status-select]');
    if (select) {
      const card = select.closest('[data-record]');
      const id = card.getAttribute('data-record');
      const status = select.value;
      store.updateRecord(id, { status });
      notify(id + ' marked ' + STATUS_LABELS[status].toLowerCase() + '.', false);
      refresh();
      return;
    }
    const input = event.target.closest('[data-import]');
    if (input && input.files && input.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = store.importEnvelope(String(reader.result || ''));
        if (!result.ok) {
          notify(result.error, true);
          return;
        }
        notify('Imported ' + result.added.length + ' record' + (result.added.length === 1 ? '' : 's') +
          (result.skipped.length ? ' · skipped ' + result.skipped.length + ' (' + uniqueReasons(result.skipped) + ')' : '') + '.', result.added.length === 0);
        refresh();
      };
      reader.onerror = () => notify('The file could not be read.', true);
      reader.readAsText(input.files[0]);
    }
  }, { signal });
}


