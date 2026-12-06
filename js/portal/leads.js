/**
 * Leads page: wires the data source to the table UI.
 */
import { requireAuth } from './auth-guard.js';
import { renderPortalLayout } from './portal-layout.js';
import { leads as mockLeads } from './mock-leads.js';
import { isStatus, countByStatus, filterLeads, renderLeadRows, sortByNewest } from './leads-table.js';

const user = await requireAuth();

/**
 * Data source. Today this returns mock data. To use Supabase instead:
 *
 *   import { supabase } from './supabase.js';
 *   const { data, error } = await supabase
 *     .from('leads').select('*').order('created_at', { ascending: false });
 *   if (error) throw error;
 *   return data;
 */
async function fetchLeads() {
  return sortByNewest(mockLeads);
}

const leads = await fetchLeads();
const counts = countByStatus(leads);

renderPortalLayout({ user, active: 'leads', title: 'Leads', badges: { leads: counts.new } });

const els = {
  search: document.querySelector('#lead-search'),
  tabs: [...document.querySelectorAll('[data-status-filter]')],
  tbody: document.querySelector('[data-leads-body]'),
  summary: document.querySelector('[data-leads-summary]'),
  tableCard: document.querySelector('[data-leads-table]'),
  empty: document.querySelector('[data-leads-empty]'),
  emptyTitle: document.querySelector('[data-empty-title]'),
  emptyText: document.querySelector('[data-empty-text]'),
  clear: document.querySelector('[data-clear-filters]'),
};

const params = new URLSearchParams(window.location.search);
const state = {
  query: params.get('q') ?? '',
  status: isStatus(params.get('status')) ? params.get('status') : 'all',
};

els.search.value = state.query;
els.tabs.forEach((tab) => {
  const count = tab.querySelector('[data-count]');
  if (count) count.textContent = counts[tab.dataset.statusFilter] ?? 0;
});

function syncUrl() {
  const url = new URL(window.location.href);
  url.search = '';
  if (state.query.trim()) url.searchParams.set('q', state.query.trim());
  if (state.status !== 'all') url.searchParams.set('status', state.status);
  window.history.replaceState(null, '', url);
}

function update() {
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
  els.tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.statusFilter === state.status)));
  syncUrl();
}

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

// "/" focuses search, like most SaaS tools.
document.addEventListener('keydown', (event) => {
  const typing = event.target.closest('input, textarea, select, [contenteditable="true"]');
  if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey) {
    event.preventDefault();
    els.search.focus();
  }
});

update();
