/**
 * Leads: pure filtering + rendering helpers.
 *
 * Nothing in this file knows where leads come from. Pass in an array of
 * lead objects (shape: see mock-leads.js / supabase/schema.sql) from any
 * source: mock data today, Supabase tomorrow.
 */
import { escapeHtml, formatDate, formatEstimate } from './utils.js';

export const STATUS_LABELS = {
  new: 'New',
  contacted: 'Contacted',
  won: 'Won',
  lost: 'Lost',
};

export const SERVICE_LABELS = {
  kitchen: 'Kitchen',
  bathroom: 'Bathroom',
  basement: 'Basement',
  addition: 'Addition',
};

const AVATAR_TONES = 5;

export const isStatus = (value) => typeof value === 'string' && Object.hasOwn(STATUS_LABELS, value);
export const isService = (value) => typeof value === 'string' && Object.hasOwn(SERVICE_LABELS, value);

/** Human label for a service key (escaped if unknown). */
export const serviceName = (service) => (isService(service) ? SERVICE_LABELS[service] : escapeHtml(service));

export function initialsFromName(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2);
  return letters.toUpperCase();
}

function toneFor(text = '') {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return (hash % AVATAR_TONES) + 1;
}

export function avatar(name) {
  return `<span class="avatar avatar--${toneFor(name)}" aria-hidden="true">${escapeHtml(initialsFromName(name))}</span>`;
}

export function statusPill(status) {
  const known = isStatus(status);
  const key = known ? status : 'unknown';
  const label = known ? STATUS_LABELS[status] : escapeHtml(status);
  return `<span class="pill pill--${key}">${label}</span>`;
}

export function serviceLabel(service) {
  const key = isService(service) ? service : 'other';
  return `<span class="service-label"><span class="service-dot service-dot--${key}" aria-hidden="true"></span>${serviceName(service)}</span>`;
}

/** @returns {{ all: number, new: number, contacted: number, won: number, lost: number }} */
export function countByStatus(leads) {
  const counts = { all: leads.length, new: 0, contacted: 0, won: 0, lost: 0 };
  for (const lead of leads) if (isStatus(lead.status)) counts[lead.status] += 1;
  return counts;
}

export function sortByNewest(leads) {
  return [...leads].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

/**
 * Filter by free-text query (name, email, phone, service, notes) and status.
 * @param {Array} leads
 * @param {{ query?: string, status?: string }} filters
 */
export function filterLeads(leads, { query = '', status = 'all' } = {}) {
  const q = query.trim().toLowerCase();
  const qDigits = q.replace(/\D/g, '');

  return leads.filter((lead) => {
    if (status !== 'all' && lead.status !== status) return false;
    if (!q) return true;

    const haystack = [lead.name, lead.email, lead.phone, isService(lead.service) ? SERVICE_LABELS[lead.service] : lead.service, lead.notes]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (haystack.includes(q)) return true;
    return qDigits.length >= 3 && (lead.phone ?? '').replace(/\D/g, '').includes(qDigits);
  });
}

function rowMarkup(lead) {
  const phone = lead.phone
    ? `<a href="tel:${escapeHtml(lead.phone.replace(/[^\d+]/g, ''))}">${escapeHtml(lead.phone)}</a>`
    : '<span class="muted" aria-label="No phone">—</span>';

  return `
    <tr>
      <th scope="row">
        <div class="lead-name">
          ${avatar(lead.name)}
          <span>
            <span class="lead-name__text">${escapeHtml(lead.name)}</span>
            ${lead.notes ? `<span class="lead-name__note">${escapeHtml(lead.notes)}</span>` : ''}
          </span>
        </div>
      </th>
      <td><a href="mailto:${escapeHtml(lead.email)}">${escapeHtml(lead.email)}</a></td>
      <td class="nowrap">${phone}</td>
      <td>${serviceLabel(lead.service)}</td>
      <td class="num nowrap">${formatEstimate(lead.estimate_min, lead.estimate_max)}</td>
      <td>${statusPill(lead.status)}</td>
      <td class="nowrap"><time datetime="${escapeHtml(lead.created_at)}">${formatDate(lead.created_at)}</time></td>
    </tr>`;
}

/**
 * Render table rows into a <tbody>.
 * @param {HTMLTableSectionElement} tbody
 * @param {Array} leads
 */
export function renderLeadRows(tbody, leads) {
  tbody.innerHTML = leads.map(rowMarkup).join('');
}
