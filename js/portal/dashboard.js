/**
 * Dashboard page: greeting, stat cards, pipeline, latest leads, activity.
 * All numbers are derived from the mock data modules for now.
 */
import { requireAuth } from './auth-guard.js';
import { renderPortalLayout, displayNameFrom } from './portal-layout.js';
import { leads as mockLeads } from './mock-leads.js';
import { activity } from './mock-activity.js';
import { SERVICE_LABELS, avatar, countByStatus, serviceName, sortByNewest, statusPill } from './leads-table.js';
import { escapeHtml, formatCompactUsd, timeAgo } from './utils.js';
import { icon } from '../icons.js';

const user = await requireAuth();

/** Data source: swap for a Supabase query later (see leads.js). */
async function fetchLeads() {
  return sortByNewest(mockLeads);
}

const leads = await fetchLeads();
const counts = countByStatus(leads);

renderPortalLayout({ user, active: 'dashboard', title: 'Dashboard', badges: { leads: counts.new } });

const DAY = 24 * 60 * 60 * 1000;
const now = new Date();
const midpoint = (lead) => ((lead.estimate_min ?? 0) + (lead.estimate_max ?? lead.estimate_min ?? 0)) / 2;
const setText = (selector, text) => {
  const el = document.querySelector(selector);
  if (el) el.textContent = text;
};

// ---- Greeting -------------------------------------------------------------
const hour = now.getHours();
const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
setText('[data-greeting]', `${greeting}, ${displayNameFrom(user.email)}`);
setText('[data-user-email]', user.email ?? '');
setText('[data-today]', now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }));

// ---- Stat cards --------------------------------------------------------------
const newThisWeek = leads.filter((l) => l.status === 'new' && now - new Date(l.created_at) < 7 * DAY).length;
const waiting = leads.filter((l) => l.status === 'contacted' && now - new Date(l.created_at) > 7 * DAY).length;
// Uses created_at until a status-change timestamp exists.
const wonThisMonth = leads.filter((l) => {
  const d = new Date(l.created_at);
  return l.status === 'won' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
});
const wonValue = wonThisMonth.reduce((sum, l) => sum + midpoint(l), 0);

setText('[data-stat="new"]', counts.new);
setText('[data-stat-meta="new"]', `+${newThisWeek} in the last 7 days`);
setText('[data-stat="contacted"]', counts.contacted);
setText('[data-stat-meta="contacted"]', `${waiting} waiting more than a week`);
setText('[data-stat="won"]', wonThisMonth.length);
setText('[data-stat-meta="won"]', `${formatCompactUsd(wonValue)} in signed work`);

// ---- Pipeline by service (open leads) --------------------------------------------
const open = leads.filter((l) => l.status === 'new' || l.status === 'contacted');
const byService = Object.keys(SERVICE_LABELS).map((service) => {
  const items = open.filter((l) => l.service === service);
  return { service, count: items.length, value: items.reduce((s, l) => s + midpoint(l), 0) };
});
const maxCount = Math.max(1, ...byService.map((s) => s.count));

document.querySelector('[data-pipeline]').innerHTML = byService
  .map(
    ({ service, count, value }) => `
      <li class="pipeline__row">
        <div class="pipeline__label">
          <span class="service-label"><span class="service-dot service-dot--${service}" aria-hidden="true"></span>${SERVICE_LABELS[service]}</span>
          <span class="pipeline__value">${count} ${count === 1 ? 'lead' : 'leads'} · ${formatCompactUsd(value)}</span>
        </div>
        <div class="pipeline__track" aria-hidden="true"><span class="pipeline__bar pipeline__bar--${service}" style="--pct: ${(count / maxCount) * 100}%"></span></div>
      </li>`,
  )
  .join('');
setText('[data-pipeline-total]', `${open.length} open · ${formatCompactUsd(open.reduce((s, l) => s + midpoint(l), 0))}`);

// ---- Latest leads ----------------------------------------------------------------------
document.querySelector('[data-latest-leads]').innerHTML = leads
  .slice(0, 5)
  .map(
    (lead) => `
      <li class="mini-lead">
        ${avatar(lead.name)}
        <div class="mini-lead__body">
          <span class="mini-lead__name">${escapeHtml(lead.name)}</span>
          <span class="mini-lead__meta">${serviceName(lead.service)} · ${timeAgo(lead.created_at)}</span>
        </div>
        ${statusPill(lead.status)}
      </li>`,
  )
  .join('');

// ---- Activity feed ------------------------------------------------------------------------
const ACTIVITY_ICONS = { lead: 'inbox', contacted: 'mail', call: 'phone', won: 'trophy', lost: 'close', note: 'note' };

// Mock activity text contains trusted <strong> markup. Escape it if it ever comes from the database.
document.querySelector('[data-activity]').innerHTML = activity
  .map(
    (item) => `
      <li class="activity__item">
        <span class="activity__icon activity__icon--${item.type}">${icon(ACTIVITY_ICONS[item.type] ?? 'note', 'icon icon--sm')}</span>
        <div class="activity__body">
          <p>${item.text}</p>
          <p class="activity__meta">${escapeHtml(item.actor)} · <time datetime="${item.at}">${timeAgo(item.at)}</time></p>
        </div>
      </li>`,
  )
  .join('');
