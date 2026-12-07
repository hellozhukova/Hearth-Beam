# Estimate widget

`<estimate-widget>` is an embeddable price estimate form for service businesses. A visitor answers
a few questions, sees a price range, and can leave their details to get an exact quote. Those
details become a lead in whatever system the site uses.

- One Web Component, vanilla JavaScript, no dependencies and no build step.
- Questions, options, icons, prices and every text come from a **config**, so the same file works
  for a renovation company, a cleaning company or anything priced by a few answers.
- It renders in **Shadow DOM**: the host site's CSS can't break it, and its CSS can't leak out.
  It is themed with `--ew-*` custom properties.
- The widget doesn't know where leads go. It calls your **`onSubmit(lead)`** function and waits for
  the Promise it returns.

Live demo with two businesses: [`playground.html`](playground.html) (serve the repo locally and open
`/widget/playground.html`).

## Files

| File | What it is |
|---|---|
| `estimate-widget.js` | The component (ES module). Defines `<estimate-widget>`. |
| `widget.css` | Its styles. Loaded into the shadow root automatically, from next to the script. |
| `configs/hearth-and-beam.js` | Config for this site (JS module). |
| `configs/fernhill-cleaning.json` | Config for a fictional cleaning company (JSON), used in the playground. |
| `playground.html` | Live demo of both configs, with an event log. |

Copy `estimate-widget.js` and `widget.css` together; the script finds the CSS by its own URL.

## Embed it

One script tag and the element. With a JSON config:

```html
<script type="module" src="/widget/estimate-widget.js"></script>

<estimate-widget config="/widget/configs/my-business.json"></estimate-widget>

<script type="module">
  // JSON can't hold functions, so the submit function is set on the element.
  document.querySelector('estimate-widget').submitHandler = async (lead) => {
    const response = await fetch('/api/leads', { method: 'POST', body: JSON.stringify(lead) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  };
</script>
```

Or configure it entirely from JavaScript:

```html
<estimate-widget></estimate-widget>

<script type="module">
  import '/widget/estimate-widget.js';
  import config from '/widget/configs/my-business.js';

  document.querySelector('estimate-widget').config = { ...config, onSubmit: saveLead };
</script>
```

This site does the second one in [`index.html`](../index.html), passing the Supabase adapter from
[`js/estimate-submit.js`](../js/estimate-submit.js).

Notes:

- Serve the page over HTTP(S); ES modules don't load from `file://`.
- Loading the script or a JSON config **from another domain** needs CORS on that server.
  GitHub Pages sends `Access-Control-Allow-Origin: *`, so hosting the widget there works.
- Setting `config` again (or changing the attribute) restarts the widget with the new config.
- `element.reset()` clears the answers and goes back to step 1.

## Config reference

```js
export default {
  id: 'my-business',          // optional; copied into each lead as lead.widget
  locale: 'en-US',            // number and currency formatting (Intl.NumberFormat)
  currency: 'USD',            // ISO 4217 code
  headingLevel: 2,            // the title is an <h2>, each question an <h3>. Match your page outline.
  submitTimeout: 20000,       // ms before a hanging onSubmit counts as failed

  onSubmit: async (lead) => {},   // JS configs only. See "Writing an onSubmit adapter".
  submitUrl: '/api/leads',        // alternative for JSON configs: POST the lead as JSON here

  text: { /* any visible string, see below */ },
  steps: [ /* questions, in order */ ],
  pricing: { /* how answers turn into a price */ },
};
```

Which submit function is used: `config.onSubmit`, else `config.submitUrl`, else
`element.submitHandler`. With none of them the visitor sees the submit error message.

### Steps

Every step has:

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Key of this answer in `lead.answers`, e.g. `"service"`. Letters, digits, `-`, `_`. |
| `type` | yes | `single`, `single-pills`, `multi` or `range` (below). |
| `question` | yes | The heading shown on the step. |
| `label` | | Short name for the progress bar and the result summary. Defaults to `question`. |
| `helper` | | Hint under the question (under the pills for `single-pills`). |
| `default` | | Starting answer. |

The four types:

| `type` | Looks like | Answer | Counts as answered |
|---|---|---|---|
| `single` | Cards (radio buttons) | one option `value` | once an option is picked |
| `single-pills` | Pills (radio buttons) | one option `value` | once an option is picked |
| `multi` | Checkbox cards | array of option values | always (none is a valid answer) |
| `range` | Slider with a live value | number | always |

Next stays disabled until the step counts as answered. Give a `single` step a `default` to
pre-select an option.

Options for `single`, `single-pills` and `multi`:

```js
options: [
  {
    value: 'kitchen',                    // required, unique within the step
    label: 'Kitchen',                    // shown on the card / pill
    description: 'Cabinets and layout',  // second line on cards and checkboxes
    meta: '1–3 months',                  // pills only: muted text after the label
    icon: '<path d="M4 11h16v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-4z"/>', // single only, see Icons
  },
],
columns: 3,   // single only: 2 (default) or 3 cards per row. Three options default to 3.
```

Extra fields for `range`:

```js
{
  min: 30, max: 2000, step: 10,
  unit: 'sq ft',             // shown next to the number
  unitLong: 'square feet',   // read by screen readers (aria-valuetext)
  inputLabel: 'Approximate size',  // visible label of the slider; defaults to label
  default: 200,              // defaults to min
}
```

### Values that depend on an earlier answer

`default` and `helper` can follow an earlier answer instead of being fixed:

```js
default: { from: 'service', values: { kitchen: 200, bathroom: 70 }, fallback: 200 },
helper:  { from: 'service', values: { kitchen: 'A typical kitchen is 150 to 250 sq ft.' }, fallback: 'A rough number is fine.' },
```

A slider keeps following its default until the visitor moves it; after that their value stays.

### Icons

An icon is the inside of a 24×24 SVG: shapes only, drawn with a stroke (no fill), for example
`'<path d="M3 20h18"/><path d="M20 4h-4v4h-4v4H8v4H4"/>'`. The color comes from the accent token.
Because a config can come from a JSON URL, icons are cleaned before use: only `path`, `circle`,
`ellipse`, `line`, `polyline`, `polygon`, `rect` and `g` with geometry attributes are kept.

### Pricing

```js
pricing: {
  base: {
    step: 'service',                 // a single or single-pills step
    per: 'size',                     // optional range step: base price is per unit of it
    prices: { kitchen: 260, bathroom: 340 },
  },
  addons: {                          // flat amounts added for chosen options
    extras: { flooring: 4500, permits: 1800 },
  },
  multipliers: {                     // factors for chosen options
    finish: { standard: 1, premium: 1.3, luxury: 1.75 },
    timeline: { flexible: 0.97, standard: 1, urgent: 1.12 },
  },
  range: { low: 0.9, high: 1.15 },   // the price is shown as a range around the total
  roundTo: 500,                      // round both ends to this amount (default 500)
},
```

How it adds up:

```
total = base price for the chosen option × the range answer (if `per` is set)
      + add-ons of the chosen options
      × every multiplier of the chosen options

shown as: round(total × range.low) to round(total × range.high)
```

Options missing from a table add nothing (add-ons) or count as × 1 (multipliers). The function
is exported as `calculateEstimate(pricing, answers)` if you want to test a config's numbers.

### Texts

Every visible string has a default and can be replaced in `text`. `{placeholders}` are filled in.

| Key | Default |
|---|---|
| `title`, `subtitle` | "Get an estimate", none |
| `progressLabel`, `stepOf` | "Estimate progress", "Step {current} of {total}" |
| `back`, `next`, `seeEstimate` | "Back", "Next", "See my estimate" (the last step's Next) |
| `cancelEdit`, `saveEdit` | "Cancel", "Update estimate" (when editing one answer from the result) |
| `resultTitle`, `rangeTo`, `edit`, `none` | "Your estimated range", "to", "Edit", "None" |
| `disclaimer` | "This is an estimate. Your exact price is confirmed after we talk." |
| `getQuote`, `startOver` | "Get my exact quote", "Start over" |
| `formTitle`, `formHelper` | "Get your exact quote", "Leave your details and we'll get back to you." |
| `nameLabel`, `emailLabel`, `emailPlaceholder` | "Name", "Email", "you@example.com" |
| `phoneLabel`, `messageLabel`, `messagePlaceholder`, `optional` | "Phone", "Message", none, "(optional)" |
| `consentLabel` | "I agree to be contacted about my request" |
| `submit`, `sending`, `backToEstimate` | "Send request", "Sending…", "Back to estimate" |
| `errorName`, `errorEmailRequired`, `errorEmailFormat`, `errorConsent` | Inline field errors |
| `errorsFound` | Announced when the form has errors |
| `submitError`, `retry` | Shown when `onSubmit` fails, with a "Try again" button |
| `successTitle`, `successRangeLabel`, `successAction` | Success screen |
| `announceStep`, `announceResult`, `announceSuccess` | Screen reader announcements |
| `configError` | Shown if the config can't be loaded or is invalid |

## Theming

The widget reads these custom properties. Set them anywhere on the page (`:root`, a wrapper or
the element itself); custom properties inherit into Shadow DOM.

| Token | Default | Used for |
|---|---|---|
| `--ew-bg` | `#F6F0E6` | Panels, icon tiles, hover |
| `--ew-surface` | `#FFFCF7` | Card and control backgrounds |
| `--ew-text` | `#2A211C` | Text |
| `--ew-text-muted` | `#5E5047` | Helper text, labels |
| `--ew-border` | `#E8DCCB` | Borders, progress track |
| `--ew-accent` | `#A64B2A` | Buttons, selection, focus rings, prices |
| `--ew-accent-hover` | `#86391E` | Primary button hover |
| `--ew-accent-contrast` | `#FFFFFF` | Text on accent |
| `--ew-error` | `#8E2E2B` | Errors |
| `--ew-radius` | `16px` | Card radius; controls derive theirs from it |
| `--ew-space-1` … `--ew-space-6` | `4 8 12 16 24 32px` | Spacing scale |
| `--ew-font` | inherited | Font family. Unset, the widget uses the page's font. |

```css
estimate-widget {
  --ew-accent: #0F766E;
  --ew-accent-hover: #0B5A54;
  --ew-radius: 8px;
  font-family: 'Manrope', sans-serif;  /* or --ew-font */
  max-width: 720px;
}
```

Keep text on `--ew-surface` and white on `--ew-accent` at 4.5:1 contrast or more. The layout
follows the widget's own width (container queries), so it also fits a narrow sidebar column.
The outer card is exposed as `::part(widget)` for anything tokens don't cover.

## Events

All events bubble out of the element (`composed: true`), so you can listen on the element or on
`document`.

| Event | When | `event.detail` |
|---|---|---|
| `ew:step` | Every screen change, including the first render | `{ screen: 'step'\|'result'\|'form'\|'success', step, stepIndex, totalSteps, answers }` (`step` and `stepIndex` are `null` off the steps) |
| `ew:result` | The price range is shown | `{ min, max, currency, answers, summary }` |
| `ew:submit` | `onSubmit` succeeded | `{ lead }` |
| `ew:error` | Config failed to load or is invalid, or `onSubmit` failed | `{ type: 'config'\|'submit', message, error, lead? }` |

Analytics example:

```js
const widget = document.querySelector('estimate-widget');
widget.addEventListener('ew:step', (e) => gtag('event', 'estimate_step', { step: e.detail.step ?? e.detail.screen }));
widget.addEventListener('ew:result', (e) => gtag('event', 'estimate_result', { value: e.detail.min, currency: e.detail.currency }));
widget.addEventListener('ew:submit', () => gtag('event', 'generate_lead'));
```

## The lead object

```js
{
  name: 'Maya Thompson',
  email: 'maya@example.com',
  phone: '(503) 555-0187',          // or null
  message: 'Old house, 1950s.',     // or null
  answers: { service: 'kitchen', size: 200, finish: 'premium', extras: ['flooring'], timeline: 'standard' },
  summary: [ { id: 'service', label: 'Service', value: 'kitchen', text: 'Kitchen' }, /* … */ ],
  estimate_min: 60500,
  estimate_max: 77500,
  currency: 'USD',
  widget: 'hearth-and-beam',        // config.id
  page_url: 'https://…/#estimate',
  submitted_at: '2026-12-06T18:30:00.000Z',
}
```

`answers` uses the raw option values (good for storing); `summary` has the labels the visitor saw
(good for emails and notifications).

## Writing an onSubmit adapter

An adapter is a function that receives the lead and returns a Promise:

- **resolve** (any value): the visitor sees the success screen and `ew:submit` fires
- **reject / throw**: the visitor sees `text.submitError` with a "Try again" button, and
  `ew:error` fires with your error. Retrying calls your function again with the same lead.
- It must finish within `submitTimeout` (20 s by default) or it counts as failed.

The widget has already validated the name, email and consent before calling it. If the hidden
spam-trap field was filled in, the widget shows success without calling your function.

Send it to your own endpoint:

```js
async function onSubmit(lead) {
  const response = await fetch('/api/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead),
  });
  if (!response.ok) throw new Error(`Lead endpoint returned ${response.status}`);
}
```

Save it to a database: [`js/estimate-submit.js`](../js/estimate-submit.js) is this site's Supabase
adapter. It maps the lead onto the `leads` table and inserts it with the public anon key (Row Level
Security only lets visitors insert). Never put a secret or service-role key in an adapter: it runs
in the visitor's browser.

## Behaviour and accessibility

- Real form controls: radio groups, checkboxes and a native range slider, so arrow keys, Space
  and Enter work as expected. Enter on a step goes to the next one.
- On every screen change, focus moves to the new heading and a polite live region announces the
  step or result. Nothing steals focus on page load.
- Lead form: errors appear inline, linked with `aria-describedby` and marked `aria-invalid`, and
  focus goes to the first invalid field. Errors clear as soon as a field becomes valid.
- While sending, the button shows a spinner and stays focusable (`aria-disabled`). A failure
  shows an alert with a retry button, which gets focus.
- Touch targets are at least 44px. Focus rings are visible on every control.
- `prefers-reduced-motion`: no screen transitions, and the spinner fades instead of spinning.

Browser support: current Chrome, Edge, Firefox and Safari (Shadow DOM, container queries and
`color-mix()`; Safari 16.4+).
