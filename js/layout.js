/**
 * Shared header + footer for the public site.
 * Pages contain empty <header data-site-header> / <footer data-site-footer>
 * placeholders and set <body data-page="home|services|projects|contact">.
 */
import { icon, logoMark } from './icons.js';

export const COMPANY = {
  name: 'Hearth & Beam Renovation',
  phone: '(503) 555-0142',
  phoneHref: 'tel:+15035550142',
  email: 'hello@hearthandbeam.example',
  addressLines: ['1428 Alder Street, Suite 200', 'Portland, OR 97205'],
};

const NAV = [
  { page: 'home', href: 'index.html', label: 'Home' },
  { page: 'services', href: 'services.html', label: 'Services' },
  { page: 'projects', href: 'projects.html', label: 'Projects' },
  { page: 'contact', href: 'contact.html', label: 'Contact' },
];

const DESKTOP_QUERY = '(min-width: 60rem)';

function brandMarkup() {
  return `
    <a class="brand" href="index.html" aria-label="Hearth and Beam Renovation, home">
      ${logoMark()}
      <span>
        <span class="brand__name">Hearth <span class="brand__amp">&amp;</span> Beam</span>
        <span class="brand__sub">Renovation</span>
      </span>
    </a>`;
}

function headerMarkup(currentPage) {
  const estimateHref = currentPage === 'home' ? '#estimate' : 'index.html#estimate';
  const links = NAV.map(
    (item, i) => `
      <li>
        <a class="site-nav__link" href="${item.href}"${item.page === currentPage ? ' aria-current="page"' : ''}>
          <span class="site-nav__index" aria-hidden="true">0${i + 1}</span>${item.label}
        </a>
      </li>`,
  ).join('');

  return `
    <div class="site-header__inner container">
      ${brandMarkup()}
      <nav class="site-nav" id="site-nav" aria-label="Main">
        <ul class="site-nav__list" role="list">${links}</ul>
        <a class="btn btn--primary site-nav__cta" href="${estimateHref}">
          Get your estimate ${icon('arrow', 'icon icon--arrow')}
        </a>
      </nav>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">
        <span class="visually-hidden">Menu</span>
        <span class="menu-toggle__bars" aria-hidden="true"></span>
      </button>
    </div>`;
}

function footerMarkup() {
  const year = new Date().getFullYear();
  const serviceLinks = [
    ['kitchen', 'Kitchen remodeling'],
    ['bathroom', 'Bathroom remodeling'],
    ['basement', 'Basement finishing'],
    ['addition', 'Home additions'],
  ]
    .map(([id, label]) => `<li><a href="services.html#${id}">${label}</a></li>`)
    .join('');

  return `
    <svg class="site-footer__deco" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M60 400V220a140 140 0 0 1 280 0v180"/>
        <path d="M100 400V225a100 100 0 0 1 200 0v175"/>
        <path d="M140 400V230a60 60 0 0 1 120 0v170"/>
        <path d="M20 80h360M40 60h320"/>
      </g>
    </svg>
    <div class="container">
      <div class="site-footer__top">
        <div>
          ${brandMarkup()}
          <p class="site-footer__blurb">Design–build renovation for the rooms you live in most. Licensed, insured, and proudly local since 2008.</p>
        </div>
        <div>
          <h2 class="site-footer__heading">Explore</h2>
          <ul class="site-footer__list" role="list">
            ${NAV.map((n) => `<li><a href="${n.href}">${n.label}</a></li>`).join('')}
            <li><a href="index.html#estimate">Get an estimate</a></li>
          </ul>
        </div>
        <div>
          <h2 class="site-footer__heading">Services</h2>
          <ul class="site-footer__list" role="list">${serviceLinks}</ul>
        </div>
        <div>
          <h2 class="site-footer__heading">Visit</h2>
          <ul class="site-footer__list" role="list">
            <li>${COMPANY.addressLines.join('<br>')}</li>
            <li><a href="${COMPANY.phoneHref}">${COMPANY.phone}</a></li>
            <li><a href="mailto:${COMPANY.email}">${COMPANY.email}</a></li>
          </ul>
        </div>
      </div>
      <div class="site-footer__bottom">
        <p>© ${year} ${COMPANY.name.replace('&', '&amp;')}</p>
        <p class="demo-note">${icon('note', 'icon icon--sm')} Demo project, not a real company.</p>
        <div class="site-footer__legal">
          <a href="#top">Back to top</a>
          <a href="portal/login.html">Staff login</a>
        </div>
      </div>
    </div>`;
}

function initMobileMenu(header) {
  const toggle = header.querySelector('.menu-toggle');
  const nav = header.querySelector('.site-nav');
  const desktop = window.matchMedia(DESKTOP_QUERY);
  const outside = () => document.querySelectorAll('body > main, body > footer');

  const setOpen = (open, { returnFocus = false } = {}) => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.visually-hidden').textContent = open ? 'Close menu' : 'Menu';
    document.body.classList.toggle('menu-open', open);
    outside().forEach((el) => {
      el.inert = open;
    });
    if (open) nav.querySelector('a')?.focus();
    else if (returnFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  nav.addEventListener('click', (event) => {
    if (event.target.closest('a') && !desktop.matches) setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.classList.contains('is-open')) {
      setOpen(false, { returnFocus: true });
    }
  });

  desktop.addEventListener('change', (event) => {
    if (event.matches) setOpen(false);
  });
}

function initStickyState(header) {
  const sentinel = document.createElement('div');
  sentinel.setAttribute('aria-hidden', 'true');
  sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:12px;pointer-events:none;';
  document.body.prepend(sentinel);

  new IntersectionObserver(([entry]) => {
    header.classList.toggle('is-scrolled', !entry.isIntersecting);
  }).observe(sentinel);
}

export function renderLayout() {
  const page = document.body.dataset.page ?? '';
  const header = document.querySelector('[data-site-header]');
  const footer = document.querySelector('[data-site-footer]');

  if (header) {
    header.innerHTML = headerMarkup(page);
    initMobileMenu(header);
    initStickyState(header);
  }

  if (footer) {
    footer.classList.add('on-dark');
    footer.innerHTML = footerMarkup();
  }
}
