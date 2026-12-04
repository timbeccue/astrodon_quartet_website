# Astrodon Quartet Website — Agent Reference

## Project Overview

Static website for the Astrodon Quartet, a professional string quartet, currently the graduate quartet in residence at the University of Colorado Boulder (founded in Baltimore, MD). The site showcases concerts, musician bios, community outreach work, and contact info.

**Production URL**: https://www.astrodonquartet.com  
**Deployed on**: Cloudflare Pages (www + extensionless canonical URLs)  
**Git remote**: `git@github.com:timbeccue/astrodon_quartet_website.git`

---

## Tech Stack

| Layer | Tool | Notes |
|---|---|---|
| Markup | HTML5 | One file per page |
| Styles | Tailwind CSS v3 | **Compiled locally** — not CDN |
| Fonts | Google Fonts | Manrope (body), Fugaz One (hero display) |
| Icons | Lucide (CDN) | `lucide.createIcons()` after DOM updates. The homepage does not load Lucide; `home.js` inlines the four icons it needs |
| JS | Vanilla ES6+ | No framework, no bundler |
| Data | JSON files | Editable without code changes |
| Build | npm + Tailwind CLI | Node.js required |

### CSS Build Step

Tailwind is compiled, not CDN-loaded. **Run `npm run build:css` after any HTML/class changes.**

```bash
npm run build:css   # compiles tailwind-input.css → assets/css/styles.css (minified)
```

Config lives in `tailwind.config.js` (scans `*.html`, `components/*.html`, `*.js`, `components/*.js`).  
Input: `assets/css/tailwind-input.css` → Output: `assets/css/styles.css` (linked in every HTML page).

### Running Locally

Use the bundled preview server, which behaves like Cloudflare Pages (`/about` serves `about.html`; unknown paths serve `404.html` with a 404 status):

```bash
python3 dev-server.py 8000
```

Then open `http://localhost:8000`. Plain `python3 -m http.server` won't work: the nav links are extensionless.

---

## File Structure

```
/
├── index.html             # Homepage: hero animation, featured concert
├── home.js                # Homepage: scroll dissolve + featured concert rendering
├── about.html             # Quartet + individual bios, MVV fellowship info
├── concerts.html          # Full concert calendar + audience testimonials
├── community.html         # Outreach and education activities
├── media.html             # Photo gallery, press materials, videos
├── contact.html           # Contact form / booking info
├── 404.html               # Not-found page (noindex). Without it Cloudflare Pages serves index.html with a 200 for unknown URLs
├── _headers               # Cloudflare Pages headers: X-Robots-Tag noindex for non-page files (components, AGENTS.md, package.json, ...)
├── dev-server.py          # Local preview server (extensionless URLs + 404.html)
├── utils.js               # Shared: formatDate, parseConcertDateTime, sortConcertsByDateTime, injectConcertSchema
├── concerts.js            # Concerts page: filter/sort/render logic
├── community.js           # Community page: filter/sort/render logic
├── tailwind.config.js     # Tailwind content paths + font config
├── robots.txt             # SEO crawl rules
├── sitemap.xml            # SEO sitemap
├── package.json           # npm: tailwindcss devDependency + build:css script
├── components/
│   ├── components.js      # Injects navbar + footer on every page
│   ├── navbar.html        # Shared nav
│   └── footer.html        # Shared footer
└── assets/
    ├── css/
    │   ├── tailwind-input.css   # @tailwind directives (source)
    │   └── styles.css           # Compiled output (committed, don't edit directly)
    ├── data/
    │   ├── concerts-data.json   # Concert listings
    │   ├── outreach-data.json   # Community events
    │   └── quotes-data.json     # Audience testimonials (used by concerts.html)
    ├── images/            # WebP preferred, .jpg fallback
    │   └── hero/          # Homepage hero photos at 1000/1600/2400px wide (srcset)
    └── favicon/           # Browser icons + site.webmanifest
```

---

## Data Schemas

### concerts-data.json / outreach-data.json

Both use the key `"concerts"` (not `"events"`):

```json
{
  "concerts": [
    {
      "name": "Event Name",
      "date": "YYYY-MM-DD",
      "time": "H:MM AM/PM",        // optional
      "location": "Venue, City, ST",
      "city": "City, ST",           // optional but expected for concerts: shown as the label on each concert card; the code after the last comma (state/province) drives the region filter. Omit for private venues with no public place
      "google-maps": "https://...", // optional
      "info": "https://...",        // optional
      "note": "Special note",       // optional
      "admission": "free",          // optional: "free" | "tickets" | "rsvp" — renders a badge on the concert card; "free" also sets isAccessibleForFree in JSON-LD
      "featured": true,             // optional: homepage shows the soonest upcoming featured concert, or the soonest overall if none are flagged; no effect in outreach-data.json
      "description": "1-2 sentences about the event",  // optional
      "program": [                  // optional
        { "composer": "Franz Schubert", "work": "Death and the Maiden" }  // "work" optional; if any item has one, program renders as a list instead of an inline composer row
      ],
      "partner": {                  // optional partnership credit
        "text": "Presented in partnership with ...",
        "logo": "assets/images/partner-logo.webp"  // optional
      }
    }
  ]
}
```

On the concerts page, each card shows a compact date block (month / day / weekday) beside the concert name. Above the name sits the `city` label with a map-pin icon; when `location` is identical to `city`, the venue line is dropped and the label carries the Google Maps link. The upcoming tab opens with a row of region chips (All, then one per state/province with a count) built from the `city` state/province codes (`renderRegionFilter` in `concerts.js`); clicking one filters the list, and the row is hidden when all upcoming concerts share a region. `getFullLocation(concert)` in `utils.js` appends `city` to `location` for calendar entries and JSON-LD addresses when the venue text doesn't already include it. Upcoming events are a flat list with the soonest one rendered as a highlighted "Next Concert" card at the top (only while no region filter is active); past events are grouped under month headings. When a concert has `info`, the whole card opens that link in a new tab through an "Event details" link whose `::after` stretches over the card; other controls in the card sit above it with `relative z-10`. Cards without `info` have no hover effect. Each upcoming concert card also gets an "Add to calendar" button that opens a small dropdown with a Google Calendar link and an .ics data-URI download, generated client-side in `concerts.js` from the date/time/location fields using floating (venue-local) times.

### quotes-data.json

```json
{
  "quotes": [
    { "text": "Quote text here." }
  ]
}
```

---

## Key Patterns

### Automatic Event Sorting

`utils.js` exports `sortConcertsByDateTime(events)` — returns `{ upcoming, past }`. Upcoming sorted chronologically (earliest first); past sorted reverse chronologically (most recent first). Used by `concerts.js` and `community.js`. No manual "upcoming"/"past" categorization needed in JSON.

### Component Loading

`components.js` fetches and injects `navbar.html` + `footer.html` asynchronously on every page. Must load before page scripts. Once the navbar is in the DOM it dispatches a `navbar:loaded` event on `document`; `home.js` listens for it to measure the navbar and set the `--navbar-height` CSS variable.

### Lucide Icons

Always call `lucide.createIcons()` after any dynamic DOM update that introduces icon elements.

### Homepage Scroll Dissolve

Two stacked photos (`.hero-image`, plain walls on top of graffiti walls) cross-fade as the page scrolls, then the title fades in. Markup is in `index.html`, styles are in `assets/css/tailwind-input.css`, and behavior is in `home.js`.

- `.dissolve-container` is a tall scroll track; `.dissolve-sticky` (hero + concert section) pins under the navbar while it scrolls past.
- Requested track height: `275vh` on touch devices, `200vh` with a mouse (`TOUCH_TRACK_VH` / `MOUSE_TRACK_VH` in `home.js`). `updateDissolveLayout()` raises it when needed so the dissolve finishes before the pinned block is released.
- `.hero` is full width at a 100:65 ratio (100:81 on phones in portrait) and is capped at the window height minus the navbar, so the title is never pushed below the fold on wide screens.
- The hero photos are `<img>` tags with `srcset` pointing at `assets/images/hero/`. To change a photo, export it at 1000, 1600 and 2400px wide; both photos must share the same framing.
- With `prefers-reduced-motion: reduce`, nothing pins or fades: the page shows the graffiti photo with the title.

### Accent Colours

The site is black on white with four accent paints sampled from the Graffiti Alley photos, defined as `alley-blue`, `alley-orchid`, `alley-lime` and `alley-yellow` in `tailwind.config.js`.

- **Yellow means "you are here"**: the underline on the current nav link, the active tab, the "Next Concert" tag, and text selection.
- **Blue means "you can act on this"**: link and button hover, focus rings, and the small month labels and icons on concert cards. It is the only one of the four dark enough for text on white.
- **Four strings**: the footer opens with four lines, thin to thick, one per player (violin I blue, violin II orchid, viola lime, cello yellow). `setupFooterStrings()` in `components.js` makes each one twang when the pointer crosses it (off under `prefers-reduced-motion`). On `about.html` each musician's instrument label carries their string (`.string .string-1` to `.string-4`).
- Admission badges use the same paints (free lime, ticketed yellow, RSVP blue).
- `.nav-link`, `.string`, `.footer-strings` and `.tab-button` styles live in `assets/css/tailwind-input.css`.

### HTML Page Template

Every page follows this head structure:

```html
<title>Page Name | Astrodon Quartet</title>
<meta name="description" content="...">
<link rel="canonical" href="https://www.astrodonquartet.com/<page>">
<!-- Open Graph + Twitter blocks (same title/description, www extensionless URLs) -->
<link rel="stylesheet" href="assets/css/styles.css">
<!-- Google Fonts (Manrope + Fugaz One) -->
<script src="https://unpkg.com/lucide@latest"></script>
<script src="components/components.js"></script>
<!-- page-specific scripts -->
```

`index.html` differs: it has no Lucide script, and loads `components/components.js`, `utils.js` and `home.js` with `defer`.

**Canonical URL rule**: always `https://www.astrodonquartet.com/<page>` — www host, no `.html` extension (Cloudflare Pages redirects the apex domain and `.html` URLs to this form). Applies to canonicals, og:url, twitter:url, and `sitemap.xml`. When adding a page, add it to `sitemap.xml`.

**Internal links**: link to pages with root-absolute extensionless URLs (`/concerts`, not `concerts.html`), so no click goes through a redirect. `components.js` fetches the navbar and footer by root-absolute path too, and `404.html` uses root-absolute asset paths because it is served at whatever URL was requested.

**Headings**: every page has exactly one `<h1>`. On `about.html`, `concerts.html` and `media.html` it is visually hidden (`sr-only`) because the design has no visible page title.

### Email Signup (Kit)

`concerts.html` embeds the Kit form inline with a one-line script (`data-uid="c8c41a4f69"`). The footer's "Join our mailing list" link opens the same form in a `<dialog>` modal, with `components.js` loading Kit's script on first open; on pages where the form is already inline, the link scrolls to it and blinks an outline around it instead, so Kit's script never runs twice on a page. The form's text, colors, and custom CSS are all managed in Kit, and edits there appear on the site without a code change. Subscribers are stored in Kit.

### SEO Structured Data (JSON-LD)

- **MusicGroup**: static `<script type="application/ld+json">` block duplicated in the heads of `index.html` and `about.html` (members, socials, location). If member info changes, update both.
- **MusicEvent**: generated at runtime from `concerts-data.json` by `injectConcertSchema(upcoming)` in `utils.js` — called by `concerts.js` and `home.js`. Stays in sync automatically when concert data changes.

---

## Content Notes

- **Fellowship**: Individual bios on `about.html` reference Mount Vernon Virtuosi (MVV) fellowship. The fellowship section was removed from `index.html` homepage as of commit `67404be`.
- **Concert data**: Schedule through ~March 2027 as of December 2026.
- **Testimonials**: Audience quotes in `quotes-data.json`, displayed on concerts page (currently hidden via `hidden` class).
- **Open Graph / Twitter Card**: Meta tags + meta description + canonical on all pages; cover image at `assets/images/site-preview.jpg`. See "HTML Page Template" above.
- **Structured data**: See "SEO Structured Data (JSON-LD)" above.

---

## Deployment

- Host: Cloudflare Pages — **no build step configured there**; the site deploys as-is
- CSS is built locally with `npm run build:css` and the compiled `assets/css/styles.css` is committed
- Node version: 22 (use the nvm path, e.g. `~/.nvm/versions/node/v22.8.0/bin`; the default shell Node is v14)
- No server-side code; purely static
- SEO files: `sitemap.xml` + `robots.txt` in the deploy root; submit sitemap via Google Search Console after domain changes
