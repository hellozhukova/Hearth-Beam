/**
 * Portal chrome: sidebar navigation, top bar, user menu and logout.
 * Pages contain <aside data-portal-sidebar> and <header data-portal-topbar>
 * placeholders.
 */
import { icon, logoMark } from '../icons.js';
import { signOut } from './auth-guard.js';
import { escapeHtml } from './utils.js';

const NAV = [
  { id: 'dashboard', href: 'dashboard.html', label: 'Dashboard', icon: 'grid' },
  { id: 'leads', href: 'leads.html', label: 'Leads', icon: 'users' },
];

export function initialsFrom(email = '') {
  const local = email.split('@')[0] ?? '';
  const parts = local.split(/[._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : local.slice(0, 2);
  return letters.toUpperCase() || '?';
}

export function displayNameFrom(email = '') {
  const first = (email.split('@')[0] ?? '').split(/[._-]+/)[0] ?? '';
  return first ? first[0].toUpperCase() + first.slice(1) : 'there';
}

const badgeMarkup = (count) =>
  count ? `<span class="portal-nav__badge">${Number(count)}<span class="visually-hidden"> new</span></span>` : '';

function sidebarMarkup(active, badges) {
  const links = NAV.map((item) => {
    const badge = badgeMarkup(badges[item.id]);
    return `
      <li>
        <a class="portal-nav__link" href="${item.href}" data-nav="${item.id}"${item.id === active ? ' aria-current="page"' : ''}>
          ${icon(item.icon)}<span>${item.label}</span>${badge}
        </a>
      </li>`;
  }).join('');

  return `
    <div class="portal-sidebar__brand">
      <a class="portal-brand" href="dashboard.html" aria-label="Hearth and Beam staff portal, dashboard">
        ${logoMark('portal-brand__mark')}
        <span>
          <span class="portal-brand__name">Hearth <em>&amp;</em> Beam</span>
          <span class="portal-brand__sub">Staff portal</span>
        </span>
      </a>
    </div>
    <nav class="portal-nav" aria-label="Portal">
      <p class="portal-nav__heading" id="portal-nav-heading">Workspace</p>
      <ul role="list" aria-labelledby="portal-nav-heading">${links}</ul>
    </nav>
    <div class="portal-sidebar__foot">
      <a class="portal-nav__link" href="../index.html" target="_blank" rel="noopener">
        ${icon('external')}<span>View public site</span><span class="visually-hidden"> (opens in a new tab)</span>
      </a>
      <p class="portal-sidebar__note">Demo project, not a real company.</p>
    </div>`;
}

function topbarMarkup(title, user) {
  const email = escapeHtml(user?.email ?? '');
  return `
    <button class="portal-icon-btn portal-menu-btn" type="button" aria-expanded="false" aria-controls="portal-sidebar">
      ${icon('menu')}<span class="visually-hidden">Open navigation</span>
    </button>
    <h1 class="portal-topbar__title">${escapeHtml(title)}</h1>
    <div class="portal-topbar__actions">
      <div class="portal-user">
        <span class="portal-user__avatar" aria-hidden="true">${escapeHtml(initialsFrom(user?.email))}</span>
        <span class="portal-user__email">${email}</span>
      </div>
      <button class="portal-btn portal-btn--ghost" type="button" data-logout>
        ${icon('logout')}<span>Log out</span>
      </button>
    </div>`;
}

function initDrawer(sidebar, toggle) {
  const backdrop = document.createElement('div');
  backdrop.className = 'portal-backdrop';
  backdrop.hidden = true;
  document.body.append(backdrop);
  const desktop = window.matchMedia('(min-width: 64rem)');

  const setOpen = (open, { returnFocus = false } = {}) => {
    sidebar.classList.toggle('is-open', open);
    backdrop.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('drawer-open', open);
    if (open) sidebar.querySelector('a')?.focus();
    else if (returnFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => setOpen(!sidebar.classList.contains('is-open')));
  backdrop.addEventListener('click', () => setOpen(false, { returnFocus: true }));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sidebar.classList.contains('is-open')) setOpen(false, { returnFocus: true });
  });
  desktop.addEventListener('change', (event) => {
    if (event.matches) setOpen(false);
  });
}

/** Update a sidebar count after data has loaded, e.g. setNavBadge('leads', 4). */
export function setNavBadge(id, count) {
  const link = document.querySelector(`.portal-nav__link[data-nav="${id}"]`);
  if (!link) return;
  link.querySelector('.portal-nav__badge')?.remove();
  link.insertAdjacentHTML('beforeend', badgeMarkup(count));
}

/**
 * @param {{ user: { email?: string }, active: string, title: string, badges?: Record<string, number> }} options
 */
export function renderPortalLayout({ user, active, title, badges = {} }) {
  const sidebar = document.querySelector('[data-portal-sidebar]');
  const topbar = document.querySelector('[data-portal-topbar]');

  if (sidebar) {
    sidebar.id = 'portal-sidebar';
    sidebar.innerHTML = sidebarMarkup(active, badges);
  }

  if (topbar) {
    topbar.innerHTML = topbarMarkup(title, user);
    topbar.querySelector('[data-logout]').addEventListener('click', async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      button.querySelector('span').textContent = 'Logging out…';
      await signOut();
    });
    if (sidebar) initDrawer(sidebar, topbar.querySelector('.portal-menu-btn'));
  }
}
