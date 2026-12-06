/**
 * Scroll-triggered reveal animations and number counters.
 *
 *   <div data-reveal>…</div>                  fade + slide up
 *   <div data-reveal="left|right|fade|scale">  other directions
 *   <ul data-stagger> <li data-reveal>…        children animate in sequence
 *   <span data-count-to="640">640</span>       counts up when visible
 */

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initReveal(root = document) {
  const elements = [...root.querySelectorAll('[data-reveal]')];

  root.querySelectorAll('[data-stagger]').forEach((group) => {
    const step = Number(group.dataset.stagger) || 90;
    group.querySelectorAll(':scope > [data-reveal]').forEach((child, i) => {
      child.style.setProperty('--reveal-delay', `${i * step}ms`);
    });
  });

  if (reducedMotion() || !('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );

  elements.forEach((el) => observer.observe(el));
}

export function initCounters(root = document) {
  const counters = root.querySelectorAll('[data-count-to]');
  if (!counters.length || reducedMotion() || !('IntersectionObserver' in window)) return;

  const animate = (el) => {
    const target = Number(el.dataset.countTo);
    const decimals = Number(el.dataset.decimals ?? 0);
    const duration = 1600;
    const start = performance.now();
    const format = (n) =>
      n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = format(target * eased);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        animate(entry.target);
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.6 },
  );

  counters.forEach((el) => {
    // Counters are aria-hidden; each stat carries a visually-hidden final value.
    el.textContent = (0).toFixed(Number(el.dataset.decimals ?? 0));
    observer.observe(el);
  });
}
