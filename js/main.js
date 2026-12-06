/**
 * Public site entry point.
 * Renders the shared layout, then loads only the modules a page needs.
 */
import { renderLayout } from './layout.js';
import { initReveal, initCounters } from './reveal.js';

renderLayout();
initReveal();
initCounters();

if (document.querySelector('[data-accordion]')) {
  const { initAccordions } = await import('./accordion.js');
  initAccordions();
}

if (document.querySelector('.compare')) {
  const { initCompare } = await import('./compare.js');
  initCompare();
}

if (document.querySelector('[data-gallery]')) {
  const { initGallery } = await import('./gallery.js');
  initGallery();
}
