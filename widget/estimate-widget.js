/**
 * <estimate-widget>: a multi-step price estimate form with a lead form at the end.
 *
 * Vanilla JS Web Component, no dependencies, no build step. Everything about a
 * business (questions, options, icons, prices, texts, currency) comes from a
 * config object; the widget only knows how to show it. See widget/README.md.
 *
 *   <script type="module" src="widget/estimate-widget.js"></script>
 *   <estimate-widget config="widget/configs/my-business.json"></estimate-widget>
 *
 * or from JS:
 *
 *   document.querySelector('estimate-widget').config = { steps: [...], pricing: {...}, onSubmit };
 *
 * With a JSON config, pass the submit function separately:
 *
 *   document.querySelector('estimate-widget').submitHandler = (lead) => fetch(...);
 *
 * Events (bubble out of the element): ew:step, ew:result, ew:submit, ew:error.
 */

const STYLES_URL = new URL('./widget.css', import.meta.url);
const SVG_NS = 'http://www.w3.org/2000/svg';
const STEP_TYPES = ['single', 'single-pills', 'multi', 'range'];
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Every visible string. Override any of them with config.text. */
const DEFAULT_TEXT = {
  title: 'Get an estimate',
  subtitle: '',
  progressLabel: 'Estimate progress',
  stepOf: 'Step {current} of {total}',
  back: 'Back',
  next: 'Next',
  seeEstimate: 'See my estimate',
  cancelEdit: 'Cancel',
  saveEdit: 'Update estimate',
  resultTitle: 'Your estimated range',
  rangeTo: 'to',
  edit: 'Edit',
  none: 'None',
  disclaimer: 'This is an estimate. Your exact price is confirmed after we talk.',
  getQuote: 'Get my exact quote',
  startOver: 'Start over',
  formTitle: 'Get your exact quote',
  formHelper: "Leave your details and we'll get back to you.",
  nameLabel: 'Name',
  emailLabel: 'Email',
  emailPlaceholder: 'you@example.com',
  phoneLabel: 'Phone',
  messageLabel: 'Message',
  messagePlaceholder: '',
  optional: '(optional)',
  consentLabel: 'I agree to be contacted about my request',
  submit: 'Send request',
  sending: 'Sending…',
  backToEstimate: 'Back to estimate',
  errorName: 'Enter your name.',
  errorEmailRequired: 'Enter your email address.',
  errorEmailFormat: 'Enter a full email address, like you@example.com.',
  errorConsent: 'Please agree so we can contact you.',
  errorsFound: 'Please check the highlighted fields.',
  submitError: "We couldn't send your request. Check your connection and try again.",
  retry: 'Try again',
  successTitle: "Thanks! We'll be in touch soon.",
  successRangeLabel: 'Your estimated range',
  successAction: 'Start a new estimate',
  announceStep: 'Step {current} of {total}',
  announceResult: 'Your estimated range is {min} to {max}.',
  announceSuccess: 'Request sent.',
  configError: "This estimate form couldn't load. Please contact us directly.",
};

const ICONS = {
  back: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
  next: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5"/><path d="M12 16.5h.01"/>',
};

// ---- Small helpers ------------------------------------------------------------

/** Escape text for HTML. Config texts and visitor input are always escaped. */
const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Fill {placeholders} in a text template. */
const fill = (template, values) => String(template).replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);

const svg = (paths, className = '') =>
  `<svg${className ? ` class="${className}"` : ''} viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;

const clone = (value) => JSON.parse(JSON.stringify(value));

/** ShadowRoot has no insertAdjacentHTML; parse through a <template>. */
function appendHtml(parent, html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  parent.append(template.content);
}

class ConfigError extends Error {
  constructor(message) {
    super(`<estimate-widget> config: ${message}`);
    this.name = 'ConfigError';
  }
}

/**
 * Icons in a config are SVG shapes for a 24×24 viewBox, e.g. '<path d="M4 11h16"/>'.
 * A config can come from a JSON URL, so only plain shapes and geometry
 * attributes are kept: no scripts, links, styles or event handlers.
 */
const ICON_TAGS = new Set(['path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect', 'g']);
const ICON_ATTRS = new Set(['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'points', 'transform', 'fill', 'stroke-width', 'opacity']);

function sanitizeIcon(markup) {
  if (!markup) return '';
  const doc = new DOMParser().parseFromString(`<svg xmlns="${SVG_NS}">${markup}</svg>`, 'image/svg+xml');
  if (doc.querySelector('parsererror')) return '';

  const walk = (node) =>
    [...node.children]
      .filter((el) => ICON_TAGS.has(el.localName))
      .map((el) => {
        const attrs = [...el.attributes]
          .filter((a) => ICON_ATTRS.has(a.name) && /^[-\w\s.,#%()]*$/.test(a.value) && !/url|script/i.test(a.value))
          .map((a) => ` ${a.name}="${esc(a.value)}"`)
          .join('');
        return `<${el.localName}${attrs}>${walk(el)}</${el.localName}>`;
      })
      .join('');

  return walk(doc.documentElement);
}

/**
 * A value that can depend on an earlier answer:
 *   200                                                  → 200
 *   { from: 'service', values: { kitchen: 200 }, fallback: 150 } → 200 when service is kitchen
 */
function resolve(spec, answers) {
  if (spec && typeof spec === 'object' && !Array.isArray(spec) && 'from' in spec) {
    const key = answers[spec.from];
    return Object.hasOwn(spec.values ?? {}, key) ? spec.values[key] : spec.fallback;
  }
  return spec;
}

// ---- Config ---------------------------------------------------------------------

function normalizeStep(raw, index) {
  if (!raw || typeof raw !== 'object') throw new ConfigError(`steps[${index}] must be an object`);
  const id = String(raw.id ?? '');
  if (!/^[A-Za-z][\w-]*$/.test(id)) throw new ConfigError(`steps[${index}].id must be a word like "service"`);
  if (!STEP_TYPES.includes(raw.type)) throw new ConfigError(`step "${id}": type must be one of ${STEP_TYPES.join(', ')}`);
  if (!raw.question) throw new ConfigError(`step "${id}": question is required`);

  const step = { ...raw, id, label: raw.label ?? raw.question };

  if (raw.type === 'range') {
    const min = Number(raw.min);
    const max = Number(raw.max);
    const stepSize = Number(raw.step ?? 1);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max) throw new ConfigError(`step "${id}": min and max must be numbers with min < max`);
    if (!(stepSize > 0)) throw new ConfigError(`step "${id}": step must be a positive number`);
    Object.assign(step, { min, max, step: stepSize, unit: raw.unit ?? '', unitLong: raw.unitLong ?? raw.unit ?? '' });
    return step;
  }

  if (!Array.isArray(raw.options) || raw.options.length === 0) throw new ConfigError(`step "${id}": options must be a non-empty array`);
  const seen = new Set();
  step.options = raw.options.map((option, i) => {
    const value = String(option?.value ?? '');
    if (!value) throw new ConfigError(`step "${id}": options[${i}].value is required`);
    if (seen.has(value)) throw new ConfigError(`step "${id}": duplicate option value "${value}"`);
    seen.add(value);
    return { ...option, value, label: option.label ?? value, icon: sanitizeIcon(option.icon) };
  });
  return step;
}

function checkPricing(pricing, steps) {
  if (!pricing || typeof pricing !== 'object') throw new ConfigError('pricing is required');
  const byId = new Map(steps.map((s) => [s.id, s]));
  const needStep = (id, where, types) => {
    const step = byId.get(id);
    if (!step) throw new ConfigError(`pricing.${where} refers to unknown step "${id}"`);
    if (types && !types.includes(step.type)) throw new ConfigError(`pricing.${where}: step "${id}" must be ${types.join(' or ')}`);
  };

  const { base, multipliers = {}, addons = {}, range = {} } = pricing;
  if (!base?.step || typeof base.prices !== 'object') throw new ConfigError('pricing.base needs { step, prices }');
  needStep(base.step, 'base.step', ['single', 'single-pills']);
  if (base.per) needStep(base.per, 'base.per', ['range']);
  Object.keys(multipliers).forEach((id) => needStep(id, `multipliers.${id}`));
  Object.keys(addons).forEach((id) => needStep(id, `addons.${id}`, ['single', 'single-pills', 'multi']));
  const low = range.low ?? 1;
  const high = range.high ?? 1;
  if (!(low > 0 && high >= low)) throw new ConfigError('pricing.range needs 0 < low <= high');
}

function normalizeConfig(raw) {
  if (!raw || typeof raw !== 'object') throw new ConfigError('expected an object');
  if (!Array.isArray(raw.steps) || raw.steps.length === 0) throw new ConfigError('steps must be a non-empty array');

  const steps = raw.steps.map(normalizeStep);
  const ids = steps.map((s) => s.id);
  const dupe = ids.find((id, i) => ids.indexOf(id) !== i);
  if (dupe) throw new ConfigError(`duplicate step id "${dupe}"`);
  checkPricing(raw.pricing, steps);

  const locale = raw.locale ?? 'en-US';
  const currency = raw.currency ?? 'USD';
  let money;
  let number;
  try {
    money = new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 });
    number = new Intl.NumberFormat(locale);
  } catch (error) {
    throw new ConfigError(`locale "${locale}" or currency "${currency}" is not valid (${error.message})`);
  }

  let onSubmit = typeof raw.onSubmit === 'function' ? raw.onSubmit : null;
  if (!onSubmit && raw.submitUrl) onSubmit = postJson(raw.submitUrl);

  const headingLevel = Math.min(5, Math.max(1, Number(raw.headingLevel) || 2));

  return {
    id: raw.id ?? null,
    locale,
    currency,
    steps,
    pricing: raw.pricing,
    text: { ...DEFAULT_TEXT, ...raw.text },
    headingLevel,
    submitTimeout: Number(raw.submitTimeout) > 0 ? Number(raw.submitTimeout) : 20000,
    onSubmit,
    format: { money: (n) => money.format(n), number: (n) => number.format(n) },
  };
}

/** Built-in onSubmit for JSON configs: POST the lead as JSON to config.submitUrl. */
function postJson(url) {
  return async (lead) => {
    const response = await fetch(new URL(url, document.baseURI), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(lead),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  };
}

/**
 * Price model, all numbers from config.pricing:
 *   subtotal = base price for the chosen option × the size answer (if base.per is set)
 *            + add-on prices of the chosen options
 *   total    = subtotal × every multiplier of the chosen options
 *   range    = total × range.low … total × range.high, rounded to roundTo
 */
export function calculateEstimate(pricing, answers) {
  const { base, multipliers = {}, addons = {}, range = {}, roundTo = 500 } = pricing;
  const pick = (table, value) => (Array.isArray(value) ? value : [value]).map((v) => Number(table?.[v] ?? NaN)).filter(Number.isFinite);

  const rate = pick(base.prices, answers[base.step])[0] ?? 0;
  const amount = base.per ? Number(answers[base.per]) || 0 : 1;
  let total = rate * amount;

  for (const [stepId, prices] of Object.entries(addons)) total += pick(prices, answers[stepId]).reduce((a, b) => a + b, 0);
  for (const [stepId, factors] of Object.entries(multipliers)) total *= pick(factors, answers[stepId]).reduce((a, b) => a * b, 1);

  const round = (n) => Math.round(n / roundTo) * roundTo;
  return { min: round(total * (range.low ?? 1)), max: round(total * (range.high ?? 1)), total };
}

// ---- Styles ------------------------------------------------------------------------

let cssTextPromise;
const loadCss = () =>
  (cssTextPromise ??= fetch(STYLES_URL).then((response) => {
    if (!response.ok) throw new Error(`widget.css: HTTP ${response.status}`);
    return response.text();
  }));

let sharedSheet;
const canAdopt = typeof CSSStyleSheet !== 'undefined' && 'replaceSync' in CSSStyleSheet.prototype && 'adoptedStyleSheets' in Document.prototype;

async function applyStyles(root) {
  try {
    const css = await loadCss();
    if (canAdopt) {
      if (!sharedSheet) {
        sharedSheet = new CSSStyleSheet();
        sharedSheet.replaceSync(css);
      }
      root.adoptedStyleSheets = [sharedSheet];
    } else {
      const style = document.createElement('style');
      style.textContent = css;
      root.prepend(style);
    }
  } catch {
    // fetch can fail (for example on file://). A <link> still works there.
    await new Promise((done) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = STYLES_URL.href;
      link.onload = link.onerror = done;
      root.prepend(link);
    });
  }
}

// ---- Component --------------------------------------------------------------------------

export class EstimateWidget extends HTMLElement {
  static observedAttributes = ['config'];

  #raw = null; // config as given
  #config = null; // normalized config
  #error = null;
  #stylesReady = false;
  #rendered = false;
  #loadToken = 0;
  #els = {};
  #state = null;
  #announceTimer = 0;
  #submitHandler = null;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.addEventListener('change', (e) => this.#onChange(e));
    this.shadowRoot.addEventListener('input', (e) => this.#onInput(e));
    this.shadowRoot.addEventListener('click', (e) => this.#onClick(e));
    this.shadowRoot.addEventListener('submit', (e) => this.#onSubmit(e));
    this.shadowRoot.addEventListener('focusout', (e) => this.#onFocusOut(e));
  }

  connectedCallback() {
    // A page may set properties before this module loads; re-apply them through the setters.
    for (const prop of ['submitHandler', 'config']) {
      if (Object.hasOwn(this, prop)) {
        const value = this[prop];
        delete this[prop];
        this[prop] = value;
      }
    }
    if (!this.#stylesReady) {
      applyStyles(this.shadowRoot).then(() => {
        this.#stylesReady = true;
        this.#render();
      });
    }
  }

  attributeChangedCallback(name, oldValue, value) {
    if (name === 'config' && value && value !== oldValue) this.#loadConfigUrl(value);
  }

  /** The config object as it was given (JS) or loaded (JSON URL). */
  get config() {
    return this.#raw;
  }

  set config(value) {
    this.#loadToken += 1; // a JS config wins over a JSON load still in flight
    this.#raw = value;
    try {
      this.#config = normalizeConfig(value);
      this.#error = null;
      this.#resetState();
    } catch (error) {
      this.#config = null;
      this.#fail('config', error);
    }
    this.#rendered = false;
    this.#render();
  }

  /**
   * Submit function used when the config has no onSubmit or submitUrl, e.g.
   * with a JSON config: (lead) => Promise. Reject to show the error message.
   */
  get submitHandler() {
    return this.#submitHandler;
  }

  set submitHandler(fn) {
    this.#submitHandler = typeof fn === 'function' ? fn : null;
  }

  /** Clear all answers and go back to the first step. */
  reset() {
    if (!this.#config) return;
    this.#resetState();
    this.#show({ focus: false });
  }

  async #loadConfigUrl(url) {
    const token = ++this.#loadToken;
    try {
      const response = await fetch(new URL(url, document.baseURI));
      if (!response.ok) throw new Error(`HTTP ${response.status} loading ${url}`);
      const json = await response.json();
      if (token === this.#loadToken) this.config = json;
    } catch (error) {
      if (token !== this.#loadToken) return;
      this.#config = null;
      this.#fail('config', error);
      this.#rendered = false;
      this.#render();
    }
  }

  #fail(type, error, extra = {}) {
    if (type === 'config') this.#error = error;
    console.error(error);
    this.#emit('ew:error', { type, message: error?.message ?? String(error), error, ...extra });
  }

  #emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  // ---- State -------------------------------------------------------------------------

  #resetState() {
    const answers = {};
    const touched = {};
    for (const step of this.#config.steps) {
      touched[step.id] = false;
      answers[step.id] = this.#defaultAnswer(step, answers);
    }
    this.#state = {
      screen: 'step', // step | result | form | success
      index: 0,
      answers,
      touched,
      editing: null, // { snapshot } while changing one answer from the result screen
      form: { values: { name: '', email: '', phone: '', message: '', consent: false, website: '' }, errors: {}, attempted: false, sending: false, failed: false },
      lead: null,
      estimate: null,
    };
  }

  #defaultAnswer(step, answers) {
    const value = resolve(step.default, answers);
    if (step.type === 'multi') {
      const allowed = new Set(step.options.map((o) => o.value));
      return Array.isArray(value) ? value.map(String).filter((v) => allowed.has(v)) : [];
    }
    if (step.type === 'range') return this.#clampRange(step, value ?? step.min);
    return step.options.some((o) => o.value === String(value)) ? String(value) : null;
  }

  #clampRange(step, value) {
    const n = Number.isFinite(Number(value)) ? Number(value) : step.min;
    const snapped = step.min + Math.round((n - step.min) / step.step) * step.step;
    return Math.min(step.max, Math.max(step.min, Number(snapped.toFixed(6))));
  }

  #isAnswered(step) {
    const value = this.#state.answers[step.id];
    if (step.type === 'single' || step.type === 'single-pills') return step.options.some((o) => o.value === value);
    return true; // multi (none is a valid answer) and range (always has a value)
  }

  #answerText(step) {
    const value = this.#state.answers[step.id];
    const { format, text } = this.#config;
    if (step.type === 'range') return `${format.number(value)}${step.unit ? ` ${step.unit}` : ''}`;
    if (step.type === 'multi') {
      const labels = step.options.filter((o) => value.includes(o.value)).map((o) => o.label);
      return labels.length ? labels.join(', ') : text.none;
    }
    const option = step.options.find((o) => o.value === value);
    if (!option) return '';
    return option.meta && step.type === 'single-pills' ? `${option.label} (${option.meta})` : option.label;
  }

  #summary() {
    return this.#config.steps.map((step) => ({ id: step.id, label: step.label, value: this.#state.answers[step.id], text: this.#answerText(step) }));
  }

  // ---- Rendering ---------------------------------------------------------------------

  #render() {
    if (!this.#stylesReady || this.#rendered) return;
    const { shadowRoot } = this;
    shadowRoot.querySelector('.ew')?.remove();

    if (!this.#config) {
      if (!this.#error) return; // nothing configured yet
      const text = this.#raw?.text?.configError ?? DEFAULT_TEXT.configError;
      appendHtml(shadowRoot, `<div class="ew" part="widget"><p class="ew-placeholder" role="alert">${esc(text)}</p></div>`);
      this.#rendered = true;
      return;
    }

    const { text, headingLevel: h } = this.#config;
    appendHtml(
      shadowRoot,
      `<div class="ew" part="widget">
        <header class="ew-header">
          <h${h} class="ew-title">${esc(text.title)}</h${h}>
          ${text.subtitle ? `<p class="ew-subtitle">${esc(text.subtitle)}</p>` : ''}
        </header>
        <div class="ew-progress" data-ref="progress">
          <div class="ew-progress-meta">
            <p class="ew-progress-label" data-ref="progressLabel"></p>
            <p class="ew-progress-step" data-ref="progressStep"></p>
          </div>
          <div class="ew-progress-track" role="progressbar" aria-label="${esc(text.progressLabel)}" aria-valuemin="0" aria-valuemax="100" data-ref="progressTrack">
            <span class="ew-progress-bar" data-ref="progressBar"></span>
          </div>
        </div>
        <div class="ew-body" data-ref="body"></div>
        <footer class="ew-footer" data-ref="footer">
          <button class="ew-btn ew-btn-secondary" type="button" data-action="back" data-ref="backBtn"></button>
          <button class="ew-btn ew-btn-primary" type="submit" form="ew-step-form" data-ref="nextBtn"></button>
        </footer>
        <p class="ew-sr-only" role="status" aria-live="polite" aria-atomic="true" data-ref="live"></p>
      </div>`,
    );
    this.#els = Object.fromEntries([...shadowRoot.querySelectorAll('[data-ref]')].map((el) => [el.dataset.ref, el]));
    this.#rendered = true;
    this.#show({ focus: false });
  }

  /** Draw the current screen. focus: move focus to its heading (on user actions). */
  #show({ focus = true } = {}) {
    if (!this.#rendered || !this.#config) return;
    const { screen, index } = this.#state;
    const { steps, text } = this.#config;
    const isStep = screen === 'step';
    const step = isStep ? steps[index] : null;

    this.#els.body.innerHTML = isStep ? this.#stepHtml(step) : this.#screenHtml(screen);
    this.#els.footer.hidden = !isStep;
    this.#els.progress.hidden = !isStep;

    let announcement = '';
    if (isStep) {
      const current = index + 1;
      const total = steps.length;
      const stepOf = fill(text.stepOf, { current, total });
      this.#els.progressLabel.textContent = stepOf;
      this.#els.progressStep.textContent = step.label;
      this.#els.progressTrack.setAttribute('aria-valuenow', String(Math.round((current / total) * 100)));
      this.#els.progressTrack.setAttribute('aria-valuetext', stepOf);
      this.#els.progressBar.style.width = `${(current / total) * 100}%`;
      this.#updateFooter();
      announcement = fill(text.announceStep, { current, total, label: step.label });
    } else if (screen === 'result') {
      const { min, max } = this.#state.estimate;
      announcement = fill(text.announceResult, { min: this.#config.format.money(min), max: this.#config.format.money(max) });
    } else if (screen === 'success') {
      announcement = text.announceSuccess;
    }

    if (focus) {
      this.#els.body.querySelector('[data-focus]')?.focus();
      this.#announce(announcement);
    }

    this.#emit('ew:step', {
      screen,
      step: step?.id ?? null,
      stepIndex: isStep ? index : null,
      totalSteps: steps.length,
      answers: clone(this.#state.answers),
    });
  }

  #announce(message) {
    const live = this.#els.live;
    if (!live) return;
    clearTimeout(this.#announceTimer);
    live.textContent = '';
    // Set after a short delay so screen readers notice a change even when the text repeats.
    if (message) this.#announceTimer = setTimeout(() => (live.textContent = message), 60);
  }

  #updateFooter() {
    const { index, editing } = this.#state;
    const { steps, text } = this.#config;
    const { backBtn, nextBtn } = this.#els;
    const last = index === steps.length - 1;

    if (editing) {
      backBtn.innerHTML = esc(text.cancelEdit);
      backBtn.disabled = false;
      nextBtn.innerHTML = esc(text.saveEdit);
    } else {
      backBtn.innerHTML = `${svg(ICONS.back, 'ew-btn-icon')} ${esc(text.back)}`;
      backBtn.disabled = index === 0;
      nextBtn.innerHTML = `${esc(last ? text.seeEstimate : text.next)} ${svg(ICONS.next, 'ew-btn-icon')}`;
    }
    nextBtn.disabled = !this.#isAnswered(steps[index]);
  }

  #headingTag() {
    return `h${this.#config.headingLevel + 1}`;
  }

  #stepHtml(step) {
    const answers = this.#state.answers;
    const helper = resolve(step.helper, answers);
    const hTag = this.#headingTag();
    const qId = `ew-q-${step.id}`;
    const hId = helper ? `ew-h-${step.id}` : '';
    const helperHtml = helper ? `<p class="ew-helper" id="${hId}">${esc(helper)}</p>` : '';
    const pills = step.type === 'single-pills';
    const groupAttrs = `aria-labelledby="${qId}"${hId ? ` aria-describedby="${hId}"` : ''}`;
    const name = `ew-${step.id}`;
    const value = answers[step.id];
    let control = '';

    if (step.type === 'single') {
      const columns = step.columns ?? (step.options.length === 3 ? 3 : 2);
      control = `<div class="ew-options${columns === 3 ? ' ew-options-3' : ''}" role="radiogroup" ${groupAttrs}>
        ${step.options
          .map(
            (o) => `<label class="ew-choice">
              <input class="ew-sr-only" type="radio" name="${name}" value="${esc(o.value)}"${o.value === value ? ' checked' : ''}>
              <span class="ew-card">
                ${o.icon ? `<span class="ew-card-icon">${svg(o.icon)}</span>` : ''}
                <span class="ew-card-label">${esc(o.label)}</span>
                ${o.description ? `<span class="ew-card-desc">${esc(o.description)}</span>` : ''}
                <span class="ew-card-check" aria-hidden="true"></span>
              </span>
            </label>`,
          )
          .join('')}
      </div>`;
    } else if (pills) {
      control = `<div class="ew-pills-wrap">
        <div class="ew-pills" role="radiogroup" ${groupAttrs}>
          ${step.options
            .map(
              (o) => `<label class="ew-pill-choice">
                <input class="ew-sr-only" type="radio" name="${name}" value="${esc(o.value)}"${o.value === value ? ' checked' : ''}>
                <span class="ew-pill">${esc(o.label)}${o.meta ? ` <span class="ew-pill-meta">${esc(o.meta)}</span>` : ''}</span>
              </label>`,
            )
            .join('')}
        </div>
        ${helperHtml}
      </div>`;
    } else if (step.type === 'multi') {
      control = `<div class="ew-options" role="group" ${groupAttrs}>
        ${step.options
          .map(
            (o) => `<label class="ew-check">
              <input class="ew-sr-only" type="checkbox" name="${name}" value="${esc(o.value)}"${value.includes(o.value) ? ' checked' : ''}>
              <span class="ew-check-row">
                <span class="ew-check-box" aria-hidden="true">${svg(ICONS.check).replace(' aria-hidden="true"', '')}</span>
                <span class="ew-check-text">
                  <span class="ew-check-label">${esc(o.label)}</span>
                  ${o.description ? `<span class="ew-check-desc">${esc(o.description)}</span>` : ''}
                </span>
              </span>
            </label>`,
          )
          .join('')}
      </div>`;
    } else {
      const { format } = this.#config;
      const id = `ew-in-${step.id}`;
      const unit = step.unit ? ` <span class="ew-range-unit">${esc(step.unit)}</span>` : '';
      control = `<div class="ew-range">
        <label class="ew-range-label" for="${id}">${esc(step.inputLabel ?? step.label)}</label>
        <output class="ew-range-value" for="${id}" aria-live="off"><span data-range-number>${esc(format.number(value))}</span>${unit}</output>
        <input class="ew-range-input" type="range" id="${id}" name="${name}" min="${step.min}" max="${step.max}" step="${step.step}" value="${value}"${hId ? ` aria-describedby="${hId}"` : ''} aria-valuetext="${esc(this.#rangeValueText(step, value))}" style="--_ew-range-fill: ${this.#rangeFill(step, value)}%">
        <div class="ew-range-scale" aria-hidden="true">
          <span>${esc(format.number(step.min))}${step.unit ? ` ${esc(step.unit)}` : ''}</span>
          <span>${esc(format.number(step.max))}${step.unit ? ` ${esc(step.unit)}` : ''}</span>
        </div>
      </div>`;
    }

    return `<form class="ew-step ew-screen" id="ew-step-form" novalidate data-step="${esc(step.id)}">
      <div class="ew-step-head">
        <${hTag} class="ew-question" id="${qId}" tabindex="-1" data-focus>${esc(step.question)}</${hTag}>
        ${pills ? '' : helperHtml}
      </div>
      ${control}
    </form>`;
  }

  #rangeFill(step, value) {
    return (((value - step.min) / (step.max - step.min)) * 100).toFixed(2);
  }

  #rangeValueText(step, value) {
    return `${this.#config.format.number(value)}${step.unitLong ? ` ${step.unitLong}` : ''}`;
  }

  #priceHtml() {
    const { min, max } = this.#state.estimate;
    const { format, text } = this.#config;
    return `<p class="ew-price"><span>${esc(format.money(min))}</span> <span aria-hidden="true">–</span><span class="ew-sr-only">${esc(text.rangeTo)}</span> <span>${esc(format.money(max))}</span></p>`;
  }

  #screenHtml(screen) {
    const { text, steps } = this.#config;
    const hTag = this.#headingTag();

    if (screen === 'result') {
      const rows = steps
        .map(
          (step, i) => `<div class="ew-summary-row">
            <dt class="ew-summary-term">${esc(step.label)}</dt>
            <dd class="ew-summary-value">
              <span>${esc(this.#answerText(step))}</span>
              <button class="ew-edit" type="button" data-action="edit" data-index="${i}">${esc(text.edit)}<span class="ew-sr-only"> ${esc(step.label.toLowerCase())}</span></button>
            </dd>
          </div>`,
        )
        .join('');
      return `<div class="ew-result ew-screen">
        <div class="ew-price-panel">
          <${hTag} class="ew-question" tabindex="-1" data-focus>${esc(text.resultTitle)}</${hTag}>
          ${this.#priceHtml()}
        </div>
        <dl class="ew-summary">${rows}</dl>
        ${text.disclaimer ? `<p class="ew-disclaimer">${esc(text.disclaimer)}</p>` : ''}
        <div class="ew-actions">
          <button class="ew-btn ew-btn-primary" type="button" data-action="quote">${esc(text.getQuote)} ${svg(ICONS.next, 'ew-btn-icon')}</button>
          <button class="ew-btn ew-btn-secondary" type="button" data-action="restart">${esc(text.startOver)}</button>
        </div>
      </div>`;
    }

    if (screen === 'form') {
      const v = this.#state.form.values;
      const opt = `<span class="ew-optional">${esc(text.optional)}</span>`;
      return `<form class="ew-form ew-screen" novalidate aria-labelledby="ew-form-title" data-form="lead">
        <div class="ew-step-head">
          <${hTag} class="ew-question" id="ew-form-title" tabindex="-1" data-focus>${esc(text.formTitle)}</${hTag}>
          ${text.formHelper ? `<p class="ew-helper">${esc(text.formHelper)}</p>` : ''}
        </div>

        <div class="ew-field">
          <label class="ew-label" for="ew-f-name">${esc(text.nameLabel)}</label>
          <input class="ew-input" type="text" id="ew-f-name" name="name" autocomplete="name" maxlength="120" required value="${esc(v.name)}">
        </div>

        <div class="ew-form-row">
          <div class="ew-field">
            <label class="ew-label" for="ew-f-email">${esc(text.emailLabel)}</label>
            <input class="ew-input" type="email" id="ew-f-email" name="email" autocomplete="email" spellcheck="false" maxlength="254" placeholder="${esc(text.emailPlaceholder)}" required value="${esc(v.email)}">
          </div>
          <div class="ew-field">
            <label class="ew-label" for="ew-f-phone">${esc(text.phoneLabel)} ${opt}</label>
            <input class="ew-input" type="tel" id="ew-f-phone" name="phone" autocomplete="tel" maxlength="40" value="${esc(v.phone)}">
          </div>
        </div>

        <div class="ew-field">
          <label class="ew-label" for="ew-f-message">${esc(text.messageLabel)} ${opt}</label>
          <textarea class="ew-input ew-textarea" id="ew-f-message" name="message" rows="4" maxlength="2000"${text.messagePlaceholder ? ` placeholder="${esc(text.messagePlaceholder)}"` : ''}>${esc(v.message)}</textarea>
        </div>

        <div class="ew-field">
          <label class="ew-consent">
            <input class="ew-sr-only" type="checkbox" id="ew-f-consent" name="consent" required${v.consent ? ' checked' : ''}>
            <span class="ew-check-box" aria-hidden="true">${svg(ICONS.check).replace(' aria-hidden="true"', '')}</span>
            <span>${esc(text.consentLabel)}</span>
          </label>
        </div>

        <div class="ew-hp" aria-hidden="true">
          <label for="ew-f-website">Website</label>
          <input type="text" id="ew-f-website" name="website" tabindex="-1" autocomplete="off">
        </div>

        <div data-ref-alert></div>

        <div class="ew-actions">
          <button class="ew-btn ew-btn-primary" type="submit" data-submit>${esc(text.submit)}</button>
          <button class="ew-btn ew-btn-secondary" type="button" data-action="to-result">${esc(text.backToEstimate)}</button>
        </div>
      </form>`;
    }

    // success
    return `<div class="ew-success ew-screen">
      <span class="ew-success-icon" aria-hidden="true">${svg(ICONS.check).replace(' aria-hidden="true"', '')}</span>
      <${hTag} class="ew-question" tabindex="-1" data-focus>${esc(text.successTitle)}</${hTag}>
      <div class="ew-price-panel">
        <p class="ew-price-label">${esc(text.successRangeLabel)}</p>
        ${this.#priceHtml()}
      </div>
      <div class="ew-actions">
        <button class="ew-btn ew-btn-secondary" type="button" data-action="restart">${esc(text.successAction)}</button>
      </div>
    </div>`;
  }

  // ---- Navigation ----------------------------------------------------------------------

  #goToStep(index) {
    const step = this.#config.steps[index];
    // A slider the visitor hasn't moved follows its default, which can depend on earlier answers.
    if (step.type === 'range' && !this.#state.touched[step.id]) {
      this.#state.answers[step.id] = this.#defaultAnswer(step, this.#state.answers);
    }
    Object.assign(this.#state, { screen: 'step', index });
    this.#show();
  }

  #next() {
    const { steps } = this.#config;
    const { index, editing } = this.#state;
    if (!this.#isAnswered(steps[index])) return;
    if (editing || index === steps.length - 1) this.#showResult();
    else this.#goToStep(index + 1);
  }

  #back() {
    const { index, editing } = this.#state;
    if (editing) {
      this.#state.answers = editing.snapshot.answers;
      this.#state.touched = editing.snapshot.touched;
      this.#showResult();
    } else if (index > 0) {
      this.#goToStep(index - 1);
    }
  }

  #showResult() {
    this.#state.editing = null;
    this.#state.screen = 'result';
    const estimate = calculateEstimate(this.#config.pricing, this.#state.answers);
    this.#state.estimate = estimate;
    this.#show();
    this.#emit('ew:result', {
      min: estimate.min,
      max: estimate.max,
      currency: this.#config.currency,
      answers: clone(this.#state.answers),
      summary: this.#summary(),
    });
  }

  // ---- Events ----------------------------------------------------------------------------

  #onChange(event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const stepId = input.closest('[data-step]')?.dataset.step;

    if (stepId) {
      const step = this.#config.steps.find((s) => s.id === stepId);
      if (step.type === 'multi') {
        const checked = new Set([...input.form.querySelectorAll('input:checked')].map((el) => el.value));
        this.#state.answers[step.id] = step.options.map((o) => o.value).filter((v) => checked.has(v));
      } else if (step.type !== 'range') {
        this.#state.answers[step.id] = input.value;
      }
      this.#updateFooter();
      return;
    }

    if (input.name === 'consent') {
      this.#state.form.values.consent = input.checked;
      if (input.checked) this.#setFieldError('consent', null);
    }
  }

  #onInput(event) {
    const input = event.target;
    const stepId = input.closest?.('[data-step]')?.dataset.step;

    if (stepId && input.type === 'range') {
      const step = this.#config.steps.find((s) => s.id === stepId);
      const value = this.#clampRange(step, input.value);
      this.#state.answers[step.id] = value;
      this.#state.touched[step.id] = true;
      input.style.setProperty('--_ew-range-fill', `${this.#rangeFill(step, value)}%`);
      input.setAttribute('aria-valuetext', this.#rangeValueText(step, value));
      input.form.querySelector('[data-range-number]').textContent = this.#config.format.number(value);
      return;
    }

    if (input.closest?.('[data-form="lead"]') && input.name in this.#state.form.values && input.type !== 'checkbox') {
      this.#state.form.values[input.name] = input.value;
      // Clear an error as soon as the field becomes valid; new errors wait for blur or submit.
      if (this.#state.form.errors[input.name] && !this.#fieldError(input.name)) this.#setFieldError(input.name, null);
    }
  }

  #onFocusOut(event) {
    const input = event.target;
    if (!this.#state?.form.attempted || !input.closest?.('[data-form="lead"]')) return;
    if (['name', 'email'].includes(input.name)) this.#setFieldError(input.name, this.#fieldError(input.name));
  }

  #onClick(event) {
    const button = event.target.closest('[data-action]');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    const action = button.dataset.action;

    if (action === 'back') this.#back();
    else if (action === 'edit') {
      const index = Number(button.dataset.index);
      this.#state.editing = { snapshot: { answers: clone(this.#state.answers), touched: { ...this.#state.touched } } };
      Object.assign(this.#state, { screen: 'step', index });
      this.#show();
    } else if (action === 'quote') {
      this.#state.screen = 'form';
      this.#state.form.failed = false;
      this.#show();
    } else if (action === 'to-result') {
      this.#state.screen = 'result';
      this.#show();
    } else if (action === 'restart') {
      this.#resetState();
      this.#show();
    } else if (action === 'retry') {
      this.#send();
    }
  }

  #onSubmit(event) {
    event.preventDefault();
    if (event.target.id === 'ew-step-form') this.#next();
    else if (event.target.dataset.form === 'lead') this.#submitLead();
  }

  // ---- Lead form ----------------------------------------------------------------------------

  #fieldError(name) {
    const { values } = this.#state.form;
    const { text } = this.#config;
    if (name === 'name') return values.name.trim() ? null : text.errorName;
    if (name === 'email') {
      const email = values.email.trim();
      if (!email) return text.errorEmailRequired;
      return EMAIL_RE.test(email) && email.length <= 254 ? null : text.errorEmailFormat;
    }
    if (name === 'consent') return values.consent ? null : text.errorConsent;
    return null;
  }

  #setFieldError(name, message) {
    const form = this.shadowRoot.querySelector('[data-form="lead"]');
    if (!form) return;
    const input = form.elements[name];
    const errorId = `ew-f-${name}-error`;
    form.querySelector(`#${errorId}`)?.remove();
    this.#state.form.errors[name] = message;

    if (!message) {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      return;
    }
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', errorId);
    const anchor = name === 'consent' ? input.closest('.ew-consent') : input;
    anchor.insertAdjacentHTML('afterend', `<p class="ew-error-text" id="${errorId}">${svg(ICONS.alert)} ${esc(message)}</p>`);
  }

  #submitLead() {
    const { form } = this.#state;
    if (form.sending) return;
    const formEl = this.shadowRoot.querySelector('[data-form="lead"]');
    form.attempted = true;
    form.values.website = formEl.elements.website.value;

    const fields = ['name', 'email', 'consent'];
    const errors = fields.map((name) => [name, this.#fieldError(name)]);
    errors.forEach(([name, message]) => this.#setFieldError(name, message));
    const firstInvalid = errors.find(([, message]) => message);
    if (firstInvalid) {
      formEl.elements[firstInvalid[0]].focus();
      this.#announce(this.#config.text.errorsFound);
      return;
    }

    const { values } = form;
    const { estimate, answers } = this.#state;
    this.#state.lead = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || null,
      message: values.message.trim() || null,
      answers: clone(answers),
      summary: this.#summary(),
      estimate_min: estimate.min,
      estimate_max: estimate.max,
      currency: this.#config.currency,
      widget: this.#config.id,
      page_url: window.location.href,
      submitted_at: new Date().toISOString(),
    };
    this.#send();
  }

  async #send() {
    const { form, lead } = this.#state;
    const { text, submitTimeout } = this.#config;
    const onSubmit = this.#config.onSubmit ?? this.#submitHandler;
    if (form.sending || !lead) return;

    // Honeypot filled in: most likely a bot. Look successful, send nothing.
    if (form.values.website) {
      this.#state.screen = 'success';
      this.#show();
      return;
    }

    const submitBtn = this.shadowRoot.querySelector('[data-submit]');
    const setSending = (sending) => {
      form.sending = sending;
      submitBtn.classList.toggle('ew-btn-loading', sending);
      submitBtn.setAttribute('aria-disabled', String(sending));
      submitBtn.innerHTML = sending ? `<span class="ew-spinner" aria-hidden="true"></span> ${esc(text.sending)}` : esc(text.submit);
    };

    // Retrying from the alert: keep focus on the form while the alert goes away.
    if (this.shadowRoot.activeElement?.closest('.ew-alert')) submitBtn.focus();
    this.#showSubmitError(false);
    setSending(true);
    this.#announce(text.sending);

    try {
      if (!onSubmit) throw new Error('Nothing to send the lead with: add onSubmit or submitUrl to the config, or set element.submitHandler.');
      let timer;
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`onSubmit did not finish within ${submitTimeout} ms`)), submitTimeout);
      });
      try {
        await Promise.race([Promise.resolve().then(() => onSubmit(clone(lead))), timeout]);
      } finally {
        clearTimeout(timer);
      }
    } catch (error) {
      setSending(false);
      form.failed = true;
      this.#showSubmitError(true);
      this.#fail('submit', error, { lead: clone(lead) });
      return;
    }

    form.sending = false;
    this.#state.screen = 'success';
    this.#show();
    this.#emit('ew:submit', { lead: clone(lead) });
  }

  #showSubmitError(show) {
    const slot = this.shadowRoot.querySelector('[data-ref-alert]');
    if (!slot) return;
    if (!show) {
      slot.innerHTML = '';
      return;
    }
    const { text } = this.#config;
    slot.innerHTML = `<div class="ew-alert" role="alert">
      <p class="ew-alert-text">${svg(ICONS.alert)} <span>${esc(text.submitError)}</span></p>
      <button class="ew-btn ew-btn-secondary" type="button" data-action="retry">${esc(text.retry)}</button>
    </div>`;
    slot.querySelector('[data-action="retry"]').focus();
  }
}

if (!customElements.get('estimate-widget')) customElements.define('estimate-widget', EstimateWidget);
