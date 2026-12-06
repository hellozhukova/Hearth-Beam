# Hearth & Beam Renovation

A multi-page marketing site and staff portal for **Hearth & Beam Renovation**, a fictional
US design–build company that does kitchens, bathrooms, basements and home additions.

> **Demo project.** Hearth & Beam is not a real company. All names, numbers, reviews and
> leads are made up for portfolio purposes.

Built with **vanilla HTML, CSS and JavaScript (ES modules)**: no frameworks, no build step.
The staff portal uses **Supabase Auth** (email/password) loaded from a CDN.

---

## Highlights

- **Editorial design system:** Fraunces + Instrument Sans, a warm "Clay & Linen" palette,
  paper grain texture and soft shadows. All tokens are CSS custom properties in [`css/tokens.css`](css/tokens.css).
- **Motion that respects people:** IntersectionObserver reveal-on-scroll, count-up stats, hover
  states and a sticky header that changes on scroll. Everything turns off under
  `prefers-reduced-motion`.
- **Accessible by default:** semantic landmarks, skip link, visible focus rings, AA contrast,
  keyboard-operable menu, accordion, before/after slider and lightbox (native `<dialog>`),
  plus alt text on every image.
- **Mobile first:** fluid type with `clamp()`, and responsive grids down to 320px.
- **Staff portal:** Supabase login, an auth guard on every page, a dashboard and a leads table with
  search, status filter and empty states. Rendering is kept separate from the data source.

## Pages

### Public site

| Page | What's on it |
|---|---|
| [`index.html`](index.html) | Hero, services overview, 4-step process, before/after featured projects, stats strip, testimonial, FAQ accordion, `#estimate` section (empty widget container), CTA band |
| [`services.html`](services.html) | A detailed block per service: what's included, phased timeline, starting price, image |
| [`projects.html`](projects.html) | Filterable gallery (kitchen / bathroom / basement / addition) with a keyboard-friendly lightbox. Supports deep links like `projects.html?category=bathroom` |
| [`contact.html`](contact.html) | Contact details, opening hours, illustrated map placeholder, static contact form |

### Staff portal (`/portal/`)

| Page | What's on it |
|---|---|
| [`portal/login.html`](portal/login.html) | Email + password sign-in with Supabase Auth |
| [`portal/dashboard.html`](portal/dashboard.html) | Welcome with the user's email, stat cards (new leads, in progress, won this month), pipeline by service, latest leads, recent activity |
| [`portal/leads.html`](portal/leads.html) | Leads table (name, email, phone, service, estimate range, status pill, date) with search, status filter, URL-synced filters and empty states |

## Project structure

```
.
├── index.html, services.html, projects.html, contact.html
├── css/
│   ├── tokens.css        Design tokens (color, type scale, spacing, radii, shadows, motion)
│   ├── base.css          Reset, typography, focus, grain, utilities, reveal animations
│   ├── components.css    Header, nav, buttons, cards, compare slider, accordion, gallery, lightbox, forms, footer
│   ├── pages.css         Page sections
│   └── portal.css        Portal layout and components
├── js/
│   ├── main.js           Public entry: layout, reveal, then page modules on demand
│   ├── layout.js         Shared header/footer, active nav, mobile menu, sticky header
│   ├── icons.js          Inline SVG icon set
│   ├── reveal.js         Scroll reveal + count-up stats
│   ├── accordion.js      FAQ accordion
│   ├── compare.js        Before/after slider
│   ├── gallery.js        Filters + lightbox
│   ├── supabase-config.js  Supabase URL + anon key (public by design, see below)
│   └── portal/
│       ├── supabase.js       Supabase client (supabase-js v2 via CDN)
│       ├── auth-guard.js     requireAuth(), signOut()
│       ├── portal-layout.js  Sidebar, top bar, logout
│       ├── login.js
│       ├── dashboard.js
│       ├── leads.js          Leads page wiring (data source → table)
│       ├── leads-table.js    Pure filter + render helpers (no data source)
│       ├── mock-leads.js     export const leads = [...]
│       ├── mock-activity.js
│       └── utils.js          Escaping + formatters
├── assets/
│   ├── images/           Placeholder JPGs + IMAGES.md (sizes and AI prompts)
│   └── icons/            favicon.svg, logo.svg
├── portal/               login.html, dashboard.html, leads.html
├── widget/
│   ├── widget.css        Estimate widget styles (standalone, ew- prefix, own tokens)
│   ├── widget.js         Estimate widget logic (empty for now)
│   └── playground.html   Development page that shows every widget screen
└── supabase/
    └── schema.sql        leads table + Row Level Security policies
```

## Estimate widget

A standalone estimate widget for service-business websites: a visitor answers a few questions,
sees a ballpark price range and leaves their contact details, which become a lead. Hearth & Beam
is its first host, in the `#estimate` section of the home page.

- All widget code lives in [`widget/`](widget/). `widget.css` doesn't depend on any site
  stylesheet: every class has the `ew-` prefix, and colors, radius, spacing and font come from
  custom properties on the `.ew` root, so another site can restyle it by changing tokens only.
- [`widget/playground.html`](widget/playground.html) is a development page that shows every
  screen one below another. It isn't linked from the site; open
  <http://localhost:8000/widget/playground.html> while the local server is running.

## Run locally

ES modules don't load from `file://`, so serve the folder over HTTP. Any static server works:

```bash
# Python (preinstalled on macOS)
python3 -m http.server 8000

# or Node
npx serve .
```

Then open <http://localhost:8000>. The portal is at <http://localhost:8000/portal/login.html>.

## Supabase setup (staff portal)

The public site works without any setup. The portal needs a Supabase project for login.

1. **Create a project** at [supabase.com](https://supabase.com) (the free tier is fine).
2. **Create the leads table.** Open **SQL Editor → New query**, paste the contents of
   [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. This creates the `leads`
   table with Row Level Security enabled:
   - `anon` (website visitors) can **insert** only
   - `authenticated` (signed-in staff) can **select** and **update**
   - nobody can delete through the API
3. **Lock down sign-ups.** In **Authentication → Sign In / Providers**:
   - make sure **Email** is enabled
   - turn **off "Allow new users to sign up"**. RLS trusts any signed-in user, so only staff
     should be able to get an account.
4. **Create a staff user.** In **Authentication → Users → Add user → Create new user**, enter an
   email and password and tick **Auto Confirm User**.
5. **Add your keys.** In **Project Settings → API**, copy the **Project URL** and the
   **anon / publishable** key into [`js/supabase-config.js`](js/supabase-config.js):

   ```js
   export const SUPABASE_URL = 'https://abcdefghijkl.supabase.co';
   export const SUPABASE_ANON_KEY = 'eyJhbGciOi...'; // or sb_publishable_...
   ```

6. **Set allowed URLs** (optional, needed for password-reset emails). In
   **Authentication → URL Configuration**, set the Site URL to your deployed address, or
   `http://localhost:8000` while developing.
7. Open `/portal/login.html` and sign in.

### Why the key is committed

The Supabase **anon key is public by design**: it ships to every visitor's browser and only
identifies the project. Security comes from **Row Level Security** in `schema.sql`, which
decides what each role may read or write. The **service_role** key is the secret one. Never put
it in this repo or in any front-end code.

The portal's auth guard (`js/portal/auth-guard.js`) only hides the UI from signed-out
visitors. RLS is what actually protects the data.

## Accessibility notes

- Skip link, `<header>` / `<nav>` / `<main>` / `<footer>` landmarks, and one `h1` per page
- `:focus-visible` rings on every interactive element, with a light variant on dark sections
- The mobile menu sets `aria-expanded`, closes on Escape, and makes the page behind it inert
- The accordion follows the WAI-ARIA pattern (arrow keys, Home, End)
- The before/after slider is a native range input with `aria-valuetext`
- The lightbox uses `<dialog>` with arrow-key navigation and backdrop click to close
- Gallery filter results and lead search counts are announced through `aria-live`
- Lead data is HTML-escaped before rendering, since it comes from public form submissions

## Images

Every image is a labeled placeholder at its final size. [`assets/images/IMAGES.md`](assets/images/IMAGES.md)
lists each file with its dimensions, aspect ratio and an AI image-generation prompt. To use a
real image, drop it in with the same filename.

## Planned

- **Estimate widget.** `index.html` has an empty `<div id="estimate-widget">` inside the
  `#estimate` section, ready for an interactive estimate calculator. Its dashed placeholder
  frame (`#estimate-widget:empty` in `css/pages.css`) disappears automatically once it has content.
- **Connect leads to Supabase.** Replace the mock data source in `js/portal/leads.js` and
  `js/portal/dashboard.js` (the `fetchLeads()` function) with:

  ```js
  import { supabase } from './supabase.js';

  const { data, error } = await supabase
    .from('leads')
    .select('*')
    .order('created_at', { ascending: false });
  ```

  Then save estimate-widget submissions with
  `supabase.from('leads').insert({...})`. Don't chain `.select()`, because visitors can't read rows.
- Lead detail view with status updates and notes
- Real map embed on the contact page, and a working contact form

## Credits

- Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) and
  [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) via Google Fonts
- Auth: [Supabase](https://supabase.com) (`@supabase/supabase-js` v2 via jsDelivr)
- Icons and illustrations: custom inline SVG
