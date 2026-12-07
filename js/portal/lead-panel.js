/**
 * Lead detail panel: a native <dialog> that slides in from the right with the
 * lead's contact details, status, estimate, widget answers and message.
 * The dialog handles focus trapping and Esc; focus returns to the opener.
 */
import { avatar, serviceName, statusControl } from './leads-table.js';
import { describeAnswers } from './leads-data.js';
import { escapeHtml, formatEstimate } from './utils.js';
import { icon } from '../icons.js';

const dateTime = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

function bodyMarkup(lead) {
  const answers = describeAnswers(lead.answers);
  const answerRows = answers.length
    ? answers.map(({ label, text }) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(text)}</dd>`).join('')
    : `<dt>Service</dt><dd>${serviceName(lead.service)}</dd>`;
  const noAnswers = answers.length
    ? ''
    : '<p class="lead-panel__hint">The other answers were not saved with this lead (it was sent before answers were stored, or from another form).</p>';
  const phone = lead.phone
    ? `<a href="tel:${escapeHtml(lead.phone.replace(/[^\d+]/g, ''))}">${escapeHtml(lead.phone)}</a>`
    : '<span class="muted">Not given</span>';

  return `
    <section class="lead-panel__section" aria-labelledby="lead-panel-status">
      <h3 id="lead-panel-status">Status</h3>
      ${statusControl(lead)}
    </section>

    <section class="lead-panel__section" aria-labelledby="lead-panel-estimate">
      <h3 id="lead-panel-estimate">Estimate shown to the visitor</h3>
      <p class="lead-panel__estimate num">${formatEstimate(lead.estimate_min, lead.estimate_max)}</p>
    </section>

    <section class="lead-panel__section" aria-labelledby="lead-panel-contact">
      <h3 id="lead-panel-contact">Contact</h3>
      <dl class="detail-list">
        <dt>Email</dt><dd><a href="mailto:${escapeHtml(lead.email)}">${escapeHtml(lead.email)}</a></dd>
        <dt>Phone</dt><dd>${phone}</dd>
        <dt>Received</dt><dd><time datetime="${escapeHtml(lead.created_at)}">${dateTime.format(new Date(lead.created_at))}</time></dd>
      </dl>
    </section>

    <section class="lead-panel__section" aria-labelledby="lead-panel-answers">
      <h3 id="lead-panel-answers">Project</h3>
      <dl class="detail-list">${answerRows}</dl>
      ${noAnswers}
    </section>

    <section class="lead-panel__section" aria-labelledby="lead-panel-message">
      <h3 id="lead-panel-message">Message</h3>
      ${lead.notes ? `<p class="lead-panel__message">${escapeHtml(lead.notes)}</p>` : '<p class="muted">No message.</p>'}
    </section>`;
}

/**
 * @param {HTMLDialogElement} dialog  <dialog data-lead-panel> from leads.html
 */
export function createLeadPanel(dialog) {
  let opener = null;
  let currentId = null;

  dialog.innerHTML = `
    <div class="lead-panel__head">
      <span data-panel-avatar></span>
      <div class="lead-panel__title">
        <h2 id="lead-panel-title" data-panel-name></h2>
        <p data-panel-meta></p>
      </div>
      <button class="portal-icon-btn" type="button" data-panel-close>
        ${icon('close')}<span class="visually-hidden">Close lead details</span>
      </button>
    </div>
    <div class="lead-panel__body" data-panel-body></div>`;
  dialog.setAttribute('aria-labelledby', 'lead-panel-title');

  const render = (lead) => {
    dialog.querySelector('[data-panel-avatar]').innerHTML = avatar(lead.name);
    dialog.querySelector('[data-panel-name]').textContent = lead.name;
    dialog.querySelector('[data-panel-meta]').innerHTML = `${serviceName(lead.service)} lead`;
    dialog.querySelector('[data-panel-body]').innerHTML = bodyMarkup(lead);
  };

  dialog.querySelector('[data-panel-close]').addEventListener('click', () => dialog.close());
  // A click on the backdrop lands on the dialog element itself.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    currentId = null;
    if (opener?.isConnected) opener.focus();
  });

  return {
    /** @param {import('./leads-data.js').Lead} lead  @param {HTMLElement} [trigger] */
    open(lead, trigger) {
      opener = trigger ?? document.activeElement;
      currentId = lead.id;
      render(lead);
      if (!dialog.open) dialog.showModal();
      dialog.querySelector('[data-panel-close]').focus();
    },
    get currentId() {
      return currentId;
    },
  };
}
