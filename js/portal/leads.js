/**
 * Leads page: loads leads from Supabase into the table, with search, status
 * filters, status changes and a detail panel.
 */
import { requireAuth } from './auth-guard.js';
import { renderPortalLayout, setNavBadge } from './portal-layout.js';
import { fetchLeads, updateLeadStatus } from './leads-data.js';
import { STATUS_LABELS, isStatus, countByStatus, filterLeads, renderLeadRows, syncStatusControls } from './leads-table.js';
import { createLeadPanel } from './lead-panel.js';

const user = await requireAuth();
renderPortalLayout({ user, active: 'leads', title: 'Leads' });

const els = {
  search: document.querySelector('#lead-search'),
  tabs: [...document.querySelectorAll('[data-status-filter]')],
  tbody: document.querySelector('[data-leads-body]'),
  summary: document.querySelector('[data-leads-summary]'),
  tableCard: document.querySelector('[data-leads-table]'),
  loading: document.querySelector('[data-leads-loading]'),
  error: document.querySelector('[data-leads-error]'),
  errorText: document.querySelector('[data-error-text]'),
  retry: document.querySelector('[data-retry]'),
  empty: document.querySelector('[data-leads-empty]'),
  emptyTitle: document.querySelector('[data-empty-title]'),
  emptyText: document.querySelector('[data-empty-text]'),
  clear: document.querySelector('[data-clear-filters]'),
  toast: document.querySelector('[data-toast]'),
  live: document.querySelector('[data-status-live]'),
};

const panel = createLeadPanel(document.querySelector('[data-lead-panel]'));

const params = new URLSearchParams(window.location.search);
const state = {
  query: params.get('q') ?? '',
  status: isStatus(params.get('status')) ? params.get('status') : 'all',
  view: 'loading', // loading | error | ready
};

/** @type {import('./leads-data.js').Lead[]} */
let leads = [];
const saving = new Set(); // ids with a status change in flight

els.search.value = state.query;

// ---- Loading / error / ready ---------------------------------------------------

function setView(view) {
  state.view = view;
  els.loading.hidden = view !== 'loading';
  els.error.hidden = view !== 'error';
  if (view !== 'ready') {
    els.tableCard.hidden = true;
    els.empty.hidden = true;
    els.summary.textContent = view === 'loading' ? 'Loading leads…' : '';
  }
}

async function load() {
  setView('loading');
  try {
    leads = await fetchLeads();
  } catch (error) {
    console.error(error);
    els.errorText.textContent = error?.message
      ? `Supabase said: ${error.message}`
      : 'Check your connection and try again.';
    setView('error');
    return;
  }
  setView('ready');
  updateCounts();
  update();
}

// ---- Filters + table ---------------------------------------------------------------

function updateCounts() {
  const counts = countByStatus(leads);
  els.tabs.forEach((tab) => {
    const count = tab.querySelector('[data-count]');
    if (count) count.textContent = counts[tab.dataset.statusFilter] ?? 0;
  });
  setNavBadge('leads', counts.new);
}

function syncUrl() {
  const url = new URL(window.location.href);
  url.search = '';
  if (state.query.trim()) url.searchParams.set('q', state.query.trim());
  if (state.status !== 'all') url.searchParams.set('status', state.status);
  window.history.replaceState(null, '', url);
}

function update() {
  els.tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.statusFilter === state.status)));
  syncUrl();
  if (state.view !== 'ready') return;

  const rows = filterLeads(leads, state);
  renderLeadRows(els.tbody, rows);

  const hasRows = rows.length > 0;
  els.tableCard.hidden = !hasRows;
  els.empty.hidden = hasRows;

  if (!hasRows) {
    const noData = leads.length === 0;
    els.emptyTitle.textContent = noData ? 'No leads yet' : 'No leads match your filters';
    els.emptyText.textContent = noData
      ? 'New estimate requests from the website will show up here.'
      : 'Try a different search term or status, or clear the filters to see every lead.';
    els.clear.hidden = noData;
  }

  els.summary.textContent = `Showing ${rows.length} of ${leads.length} ${leads.length === 1 ? 'lead' : 'leads'}`;
}

// ---- Status changes ---------------------------------------------------------------------

let toastTimer;
function toast(message, tone = 'info') {
  clearTimeout(toastTimer);
  const { toast: el, live } = els;
  el.textContent = message;
  el.dataset.tone = tone;
  // Re-show so it lands above the detail panel if that opened in the meantime.
  if (el.matches(':popover-open')) el.hidePopover();
  el.showPopover();
  live.textContent = message;
  toastTimer = setTimeout(() => {
    el.hidePopover();
    live.textContent = '';
  }, 5000);
}

async function changeStatus(id, status) {
  const lead = leads.find((l) => l.id === id);
  if (!lead || !isStatus(status) || status === lead.status) return;

  // One save at a time per lead; snap the control back if a second change comes in.
  if (saving.has(id)) {
    syncStatusControls(document, id, lead.status);
    return;
  }

  const previous = lead.status;
  saving.add(id);
  syncStatusControls(document, id, status);
  try {
    await updateLeadStatus(id, status);
    lead.status = status;
    updateCounts();
    toast(`${lead.name} is now marked ${STATUS_LABELS[status]}.`);
  } catch (error) {
    console.error(error);
    syncStatusControls(document, id, previous);
    toast(`Couldn't change the status of ${lead.name}. ${error?.message ?? 'Try again.'}`, 'error');
  } finally {
    saving.delete(id);
  }
}

// Table rows and the detail panel share this listener.
document.addEventListener('change', (event) => {
  const select = event.target.closest?.('select[data-status-for]');
  if (select) changeStatus(select.dataset.statusFor, select.value);
});

// ---- Detail panel -----------------------------------------------------------------------

els.tbody.addEventListener('click', (event) => {
  const row = event.target.closest('tr[data-lead-id]');
  if (!row) return;
  // Links and the status menu keep their own behaviour; anything else in the row opens the lead.
  if (event.target.closest('a, select, .status-control') && !event.target.closest('[data-open-lead]')) return;
  const lead = leads.find((l) => l.id === row.dataset.leadId);
  if (lead) panel.open(lead, row.querySelector('[data-open-lead]'));
});

// ---- Controls -----------------------------------------------------------------------------

els.search.addEventListener('input', () => {
  state.query = els.search.value;
  update();
});

els.tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    state.status = tab.dataset.statusFilter;
    update();
  });
});

els.clear.addEventListener('click', () => {
  state.query = '';
  state.status = 'all';
  els.search.value = '';
  update();
  els.search.focus();
});

els.retry.addEventListener('click', load);

// "/" focuses search, like most SaaS tools.
document.addEventListener('keydown', (event) => {
  const typing = event.target.closest('input, textarea, select, [contenteditable="true"], dialog[open]');
  if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey) {
    event.preventDefault();
    els.search.focus();
  }
});

update();
load();
