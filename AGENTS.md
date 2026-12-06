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
| Icons | Lucide (CDN, pinned to 1.87.0) | `lucide.createIcons()` after DOM updates. The homepage does not load Lucide; `home.js` inlines the four icons it needs |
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
├── index.html             # Homepage: hero animation, featured concert, intro text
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
    ├── js/
    │   ├── astrodon-egg.js      # Footer easter egg: a low-poly dinosaur walks the top string (three.js)
    │   └── three-loader.js      # Loads three.js on demand from a pinned CDN build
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
      "end-date": "YYYY-MM-DD",     // optional: last day of a multi-day event; only used as endDate in JSON-LD
      "note": "Special note",       // optional
      "admission": "free",          // optional: "free" | "tickets" | "rsvp" — renders a badge on the concert card; "free" also sets isAccessibleForFree and a zero-price offer in JSON-LD; "tickets"/"rsvp" add an offer linking to `info`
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

Every concert card has an `id` from `getConcertAnchor(concert)` in `utils.js` (date plus slugified name, e.g. `2026-12-12-unlv-chamber-music-series`), so `/concerts#<anchor>` links to it. Because cards render after the fetch, `showConcertFromHash()` in `concerts.js` does the jump itself on load and on `hashchange`: it opens the right tab (past concerts too), clears a region filter that would hide the card, scrolls to it and briefly rings it in `mark`. Renaming a concert or moving its date changes its anchor and breaks links already shared. Upcoming cards also get a small icon-only share button in the top-right corner (it shows text only to confirm a copy): on touch devices it opens the system share sheet, elsewhere it copies the link and shows "Link copied". Shared links preview as the concerts page itself (one static page, so no per-concert Open Graph). The MusicEvent JSON-LD uses the anchor link as `url` for concerts without `info`.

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
- The intro section (who the quartet is, plus links to Concerts and About) comes after `.dissolve-container`, outside the pinned block, so its height doesn't enter the dissolve maths. It is the homepage's only static body text, so keep it in the HTML rather than rendering it from JS. It reuses the concert block's container and body size (`text-base md:text-lg`), but its one standalone link is plain text with an arrow rather than a button, so it doesn't compete with the concert block above. On desktop the heading (`md:text-2xl`, semibold) and that link sit in a narrow left column beside the text; on a phone the heading is a small uppercase label above it. `.dissolve-sticky` has no `min-height`, so on a tall window the intro follows the concert block directly instead of sitting below a blank band.

### Accent Colours

The site is black on white with a small set of accents.

- **Fixed paints** (`alley-blue`, `alley-orchid`, `alley-lime`, `alley-yellow` in `tailwind.config.js`), sampled from the Graffiti Alley photos. They are used for the **four strings**: the footer opens with four lines, one per player (Dallas lime 2px, Zach blue 2px, Amelia orchid 3px, Tim yellow 4px). On `about.html` each musician's instrument label carries their string (`.string .string-1` to `.string-4`). The yellow underline on the current nav link is also fixed.
- **Role colours** (`accent`, `mark`, `note`), which Tailwind reads from the CSS variables `--accent`, `--mark` and `--note` in `assets/css/tailwind-input.css`. Use these classes, not the fixed paints, for page content.
  - `accent` means "you can act on this": link and button hover, focus rings, month labels and icons on concert cards. It must stay dark enough for text on white.
  - `mark` means "you are here": the active tab, the "Next Concert" tag, text selection, the ticketed badge.
  - `note` is the quiet third colour (free-admission badge).
- **Per-page themes**: the defaults are the alley blue, yellow and lime. A page can take its role colours from its own photo by putting a theme class on `<main>` (not `<body>`, so the nav and footer keep the alley paints). `concerts.html` uses `.theme-hall`: the wood of the recital hall photo pushed to the saturation of the alley paints (an orange `accent` and a warmed yellow `mark`; `note` stays lime). If that photo changes, re-sample and update `.theme-hall`.
- `.nav-link`, `.string`, `.footer-strings` and `.tab-button` styles live in `assets/css/tailwind-input.css`.

### Responsive Images

Photos are served as resized WebP variants named `<name>-<width>.webp`, stored beside the full-size original and listed in the `<img>`'s `srcset` with a `sizes` hint. Every `<img>` carries `width`/`height` (the largest variant's dimensions) so the page doesn't shift as it loads. The first photo on a page gets `fetchpriority="high"`; everything below it gets `loading="lazy" decoding="async"`.

- Widths in use: 800/1600/2400 for full-width photos, 600/1200 for half-width portraits on the media page, 400/800/1000 for profile photos, and 900/1300 for the concerts banner (whose original is only 1824px wide).
- The lightboxes on `media.html` and `community.html` open the full-size original, so keep it.
- Community gallery tiles use `<name>-thumb.webp` (shorter side 800px) in the `src` field of `galleryImages` in `community.js`; `fullSize` stays the original.
- To add or replace a photo, regenerate its variants with ImageMagick, e.g. `magick photo.webp -strip -resize 1600x -quality 80 -define webp:method=6 photo-1600.webp` (thumbs: `-resize '800x800^'`), and update `width`/`height` if the aspect ratio changed.

### HTML Page Template

Every page follows this head structure:

```html
<title>Page Name | Astrodon Quartet</title>
<meta name="description" content="...">   <!-- keep to about 160 characters; Google cuts longer ones -->
<link rel="canonical" href="https://www.astrodonquartet.com/<page>">
<!-- Open Graph + Twitter blocks (same title/description, www extensionless URLs) -->
<link rel="stylesheet" href="assets/css/styles.css">
<!-- Google Fonts (Manrope + Fugaz One) -->
<script src="https://unpkg.com/lucide@1.87.0/dist/umd/lucide.min.js" defer></script>   <!-- only on pages that use Lucide icons -->
<script src="components/components.js" defer></script>
<!-- page-specific scripts -->
```

Every external script is loaded with `defer`, including the page scripts at the end of `<body>` (`utils.js`, `concerts.js`, `community.js`), so they run in document order after Lucide and nothing blocks rendering. Don't drop `defer` from just one of them: a non-deferred page script would run before Lucide has loaded. Lucide is pinned to an exact version so an upstream release can't change the icons; bump the version in `concerts.html`, `community.html` and here together. `index.html` has no Lucide script.

**Canonical URL rule**: always `https://www.astrodonquartet.com/<page>` — www host, no `.html` extension (Cloudflare Pages redirects the apex domain and `.html` URLs to this form). Applies to canonicals, og:url, twitter:url, and `sitemap.xml`. When adding a page, add it to `sitemap.xml`.

**Internal links**: link to pages with root-absolute extensionless URLs (`/concerts`, not `concerts.html`), so no click goes through a redirect. `components.js` fetches the navbar and footer by root-absolute path too, and `404.html` uses root-absolute asset paths because it is served at whatever URL was requested.

**Headings**: every page has exactly one `<h1>`. On `about.html`, `concerts.html` and `media.html` it is visually hidden (`sr-only`) because the design has no visible page title.

### Email Signup (Kit)

`concerts.html` embeds the Kit form inline with a one-line script (`data-uid="c8c41a4f69"`). The footer's "Join our mailing list" link opens the same form in a `<dialog>` modal, with `components.js` loading Kit's script on first open; on pages where the form is already inline, the link scrolls to it and blinks an outline around it instead, so Kit's script never runs twice on a page. The form's text, colors, and custom CSS are all managed in Kit, and edits there appear on the site without a code change. Subscribers are stored in Kit.

### Astrodon Easter Egg

Tapping "Astrodon" in the footer copyright (`#footer-astrodon`), typing "astrodon", or the Konami code sends a small low-poly Astrodon along the top footer string. `components.js` wires the triggers and loads `assets/js/astrodon-egg.js` lazily; three.js (pinned in `assets/js/three-loader.js`) only downloads when the dinosaur is summoned. It does nothing under `prefers-reduced-motion` or without WebGL.

### SEO Structured Data (JSON-LD)

- **MusicGroup**: static `<script type="application/ld+json">` block duplicated in the heads of `index.html` and `about.html` (members, socials, location). If member info changes, update both.
- **MusicEvent**: generated at runtime from `concerts-data.json` by `injectConcertSchema(upcoming)` in `utils.js` — called by `concerts.js` and `home.js`. Stays in sync automatically when concert data changes. Each event carries a description (the concert's `description`, or one built from venue, program and note), the site preview image, a `PostalAddress` built from `city` (street and postal code are read from the `google-maps` query when it reads "Venue, 123 Street, City, ST 12345"), `workPerformed` for program items that name a work, and `offers` from `admission`. Start times have no end time in the data, so `endDate` is only set from `end-date`. Community events in `outreach-data.json` get no schema: they are mostly school visits and tours without a public venue.
- **VideoObject**: static block in the head of `media.html`, one entry per embedded YouTube video (name, description, thumbnail, upload date, duration, embed URL). The values match the YouTube uploads; when a video is added or swapped, update the block and the iframe's `title`.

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
