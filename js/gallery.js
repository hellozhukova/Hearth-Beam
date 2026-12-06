/**
 * Projects gallery: category filters + lightbox.
 *
 * - Filter buttons: <button class="chip" data-filter="kitchen" aria-pressed="false">
 * - Items:          <li class="gallery__item" data-category="kitchen">
 *                     <button class="gallery__trigger" data-title="…" data-meta="…">
 * - Supports deep links: projects.html?category=bathroom
 * - Lightbox uses the native <dialog> element (focus handling, Esc to close).
 */

const LABELS = {
  all: 'all categories',
  kitchen: 'Kitchens',
  bathroom: 'Bathrooms',
  basement: 'Basements',
  addition: 'Additions',
};

export function initGallery() {
  const gallery = document.querySelector('[data-gallery]');
  if (!gallery) return;

  const items = [...gallery.querySelectorAll('.gallery__item')];
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const status = document.querySelector('[data-gallery-status]');
  const empty = document.querySelector('[data-gallery-empty]');

  // ---- Filters ----------------------------------------------------------
  const countFor = (filter) =>
    filter === 'all' ? items.length : items.filter((item) => item.dataset.category === filter).length;

  buttons.forEach((button) => {
    const count = button.querySelector('.chip__count');
    if (count) count.textContent = countFor(button.dataset.filter);
  });

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const applyFilter = (filter, { updateUrl = true, animate = true } = {}) => {
    if (!Object.hasOwn(LABELS, filter)) filter = 'all';
    const playAnimation = animate && !reducedMotion.matches;
    let shown = 0;

    items.forEach((item) => {
      const match = filter === 'all' || item.dataset.category === filter;
      item.hidden = !match;
      item.classList.remove('is-entering');
      if (!match) return;
      if (playAnimation) {
        item.style.animationDelay = `${shown * 60}ms`;
        void item.offsetWidth; // restart the animation
        item.classList.add('is-entering');
      }
      shown += 1;
    });

    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    });

    if (status) {
      const noun = shown === 1 ? 'project' : 'projects';
      status.textContent =
        filter === 'all' ? `Showing all ${shown} ${noun}` : `Showing ${shown} ${noun} in ${LABELS[filter]}`;
    }
    if (empty) empty.hidden = shown > 0;

    if (updateUrl) {
      const url = new URL(window.location.href);
      if (filter === 'all') url.searchParams.delete('category');
      else url.searchParams.set('category', filter);
      window.history.replaceState(null, '', url);
    }
  };

  buttons.forEach((button) => {
    button.addEventListener('click', () => applyFilter(button.dataset.filter));
  });

  const initial = new URLSearchParams(window.location.search).get('category') ?? 'all';
  applyFilter(initial, { updateUrl: false, animate: false });

  // ---- Lightbox -----------------------------------------------------------
  const dialog = document.querySelector('[data-lightbox]');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const img = dialog.querySelector('.lightbox__img');
  const title = dialog.querySelector('.lightbox__title');
  const meta = dialog.querySelector('.lightbox__meta');
  const counter = dialog.querySelector('.lightbox__counter');
  let visible = [];
  let current = 0;

  const show = (index) => {
    visible = items.filter((item) => !item.hidden);
    if (!visible.length) return;
    current = (index + visible.length) % visible.length;

    const trigger = visible[current].querySelector('.gallery__trigger');
    const thumb = trigger.querySelector('img');
    img.src = trigger.dataset.full || thumb.currentSrc || thumb.src;
    img.alt = thumb.alt;
    title.textContent = trigger.dataset.title ?? '';
    meta.textContent = trigger.dataset.meta ?? '';
    counter.textContent = `${current + 1} / ${visible.length}`;
  };

  gallery.addEventListener('click', (event) => {
    const trigger = event.target.closest('.gallery__trigger');
    if (!trigger) return;
    visible = items.filter((item) => !item.hidden);
    show(visible.indexOf(trigger.closest('.gallery__item')));
    dialog.showModal();
  });

  dialog.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => show(current - 1));
  dialog.querySelector('[data-lightbox-next]')?.addEventListener('click', () => show(current + 1));
  dialog.querySelector('[data-lightbox-close]')?.addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });

  // Clicking the backdrop (the dialog element itself, outside its content) closes it.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}
