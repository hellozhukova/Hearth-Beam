/**
 * Dashboard page: greeting, stat cards, pipeline, latest leads, activity.
 * Every number comes from the leads table in Supabase.
 */
import { requireAuth } from './auth-guard.js';
import { renderPortalLayout, displayNameFrom, setNavBadge } from './portal-layout.js';
import { fetchLeads } from './leads-data.js';
import { SERVICE_LABELS, avatar, countByStatus, serviceName, statusPill } from './leads-table.js';
import { escapeHtml, formatCompactUsd, formatEstimate, timeAgo } from './utils.js';
import { icon } from '../icons.js';

const user = await requireAuth();
renderPortalLayout({ user, active: 'dashboard', title: 'Dashboard' });

const DAY = 24 * 60 * 60 * 1000;
const now = new Date();
const midpoint = (lead) => ((lead.estimate_min ?? 0) + (lead.estimate_max ?? lead.estimate_min ?? 0)) / 2;
const setText = (selector, text) => {
  const el = document.querySelector(selector);
  if (el) el.textContent = text;
};
const setList = (selector, html, emptyText) => {
  document.querySelector(selector).innerHTML = html || `<li class="list-placeholder">${emptyText}</li>`;
};

// ---- Greeting (no data needed) ------------------------------------------------
const hour = now.getHours();
const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
setText('[data-greeting]', `${greeting}, ${displayNameFrom(user.email)}`);
setText('[data-user-email]', user.email ?? '');
setText('[data-today]', now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }));

function render(leads) {
  const counts = countByStatus(leads);
  setNavBadge('leads', counts.new);

  // ---- Stat cards -------------------------------------------------------------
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

  // ---- Pipeline by service (open leads) ----------------------------------------
  const open = leads.filter((l) => l.status === 'new' || l.status === 'contacted');
  const byService = Object.keys(SERVICE_LABELS).map((service) => {
    const items = open.filter((l) => l.service === service);
    return { service, count: items.length, value: items.reduce((s, l) => s + midpoint(l), 0) };
  });
  const maxCount = Math.max(1, ...byService.map((s) => s.count));

  setList(
    '[data-pipeline]',
    byService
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
      .join(''),
  );
  setText('[data-pipeline-total]', `${open.length} open · ${formatCompactUsd(open.reduce((s, l) => s + midpoint(l), 0))}`);

  // ---- Latest leads ---------------------------------------------------------------
  setList(
    '[data-latest-leads]',
    leads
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
      .join(''),
    'No leads yet. Estimate requests from the website will show up here.',
  );

  // ---- Activity: the latest website requests ----------------------------------------
  // Status changes have no timestamp yet, so the feed lists incoming requests only.
  setList(
    '[data-activity]',
    leads
      .slice(0, 8)
      .map(
        (lead) => `
        <li class="activity__item">
          <span class="activity__icon activity__icon--lead">${icon('inbox', 'icon icon--sm')}</span>
          <div class="activity__body">
            <p>New estimate request from <strong>${escapeHtml(lead.name)}</strong> (${serviceName(lead.service)}, ${formatEstimate(lead.estimate_min, lead.estimate_max)})</p>
            <p class="activity__meta">Website · <time datetime="${escapeHtml(lead.created_at)}">${timeAgo(lead.created_at)}</time></p>
          </div>
        </li>`,
      )
      .join(''),
    'Nothing yet.',
  );
}

// ---- Load ----------------------------------------------------------------------------
const errorBox = document.querySelector('[data-dash-error]');

async function load() {
  errorBox.hidden = true;
  try {
    render(await fetchLeads());
  } catch (error) {
    console.error(error);
    setText('[data-dash-error-text]', error?.message ? `Supabase said: ${error.message}` : 'Check your connection and try again.');
    ['[data-pipeline]', '[data-latest-leads]', '[data-activity]'].forEach((sel) => setList(sel, '', 'Not available.'));
    errorBox.hidden = false;
  }
}

document.querySelector('[data-dash-retry]').addEventListener('click', load);
load();
