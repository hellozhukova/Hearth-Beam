/**
 * Small formatting helpers shared across portal pages.
 */

/** Escape text before putting it into HTML. Lead data comes from public form submissions. */
export function escapeHtml(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}

const compactUsd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const fullUsd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export const formatCompactUsd = (n) => compactUsd.format(n);
export const formatUsd = (n) => fullUsd.format(n);

/** "$45K – $60K", or "—" when no range is known. */
export function formatEstimate(min, max) {
  if (min == null && max == null) return '—';
  if (min == null) return `Up to ${formatCompactUsd(max)}`;
  if (max == null || max === min) return formatCompactUsd(min);
  return `${formatCompactUsd(min)} – ${formatCompactUsd(max)}`;
}

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export const formatDate = (iso) => dateFormat.format(new Date(iso));

const relative = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' });

/** "5 minutes ago", "yesterday", "3 days ago"… */
export function timeAgo(iso, now = Date.now()) {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const units = [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}
