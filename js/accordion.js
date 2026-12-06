/**
 * Accessible accordion (WAI-ARIA pattern).
 *
 * <div data-accordion>
 *   <div class="accordion__item">
 *     <h3 class="accordion__heading">
 *       <button class="accordion__trigger" aria-expanded="false" aria-controls="p1" id="t1">…</button>
 *     </h3>
 *     <div class="accordion__panel" id="p1" role="region" aria-labelledby="t1">…</div>
 *   </div>
 * </div>
 *
 * Arrow Up/Down, Home and End move focus between headers.
 */

export function initAccordions(root = document) {
  root.querySelectorAll('[data-accordion]').forEach((accordion) => {
    const triggers = [...accordion.querySelectorAll('.accordion__trigger')];

    const setOpen = (trigger, open) => {
      trigger.setAttribute('aria-expanded', String(open));
      trigger.closest('.accordion__item').classList.toggle('is-open', open);
    };

    triggers.forEach((trigger) => {
      setOpen(trigger, trigger.getAttribute('aria-expanded') === 'true');

      trigger.addEventListener('click', () => {
        setOpen(trigger, trigger.getAttribute('aria-expanded') !== 'true');
      });

      trigger.addEventListener('keydown', (event) => {
        const i = triggers.indexOf(trigger);
        const targets = {
          ArrowDown: triggers[(i + 1) % triggers.length],
          ArrowUp: triggers[(i - 1 + triggers.length) % triggers.length],
          Home: triggers[0],
          End: triggers[triggers.length - 1],
        };
        const next = targets[event.key];
        if (next) {
          event.preventDefault();
          next.focus();
        }
      });
    });
  });
}
