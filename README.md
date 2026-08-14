# TH\*\*K — TERI MKC

**T**hook **E**limination **R**evolution of **I**ndia — **M**ission: **K**eep it **C**lean.

A citizen awareness campaign and reporting app about public spitting in India.
Funny on the surface, serious underneath: India carries about a quarter of the
world's tuberculosis burden, and Indian Railways has been widely reported as
spending on the order of ₹1,200 crore a year just washing paan stains off walls.

---

## Run it

No dependencies. Nothing to install.

```bash
node server/server.js
```

Then open <http://localhost:5173>.

`npm start` does the same thing. `npm run dev` restarts on file changes.
Set a different port with `PORT=8080 node server/server.js`.

## Deploy it

Two options, and the site adapts to either on its own:

**Static (simplest).** Upload the `web/` folder to Netlify, Vercel, GitHub Pages,
Cloudflare Pages — anything. Reports are then stored in each visitor's own browser
via `localStorage`. Zero backend, zero cost, zero privacy exposure.

**With the server.** Run `server/server.js` on any Node host (Railway, Render, Fly,
a VPS). Reports go into `data/reports.json` and everyone sees the same Wall of Stains.

The frontend probes `api/health` at startup. If it answers, the app uses the API;
if it doesn't, it silently falls back to local storage. You don't configure anything.

### GitHub Pages

`.github/workflows/pages.yml` publishes the `web/` folder on every push to `main`.
To turn it on once: **repo → Settings → Pages → Source → GitHub Actions**.

The site then lives at `https://<user>.github.io/<repo>/`. GitHub Pages is static
hosting, so `server/server.js` does not run there and the app operates in local
mode — every visitor's reports live in their own browser. That is a genuinely fine
way to ship the awareness campaign; you only need the Node server if you want one
shared, public Wall of Stains.

All in-app links and API paths are relative, so the site works correctly from a
project subpath without any base-URL configuration.

## It's also an app

`web/` is a PWA — a web manifest, a service worker, offline caching and an install
prompt. On Android, Chrome offers "Add to Home Screen" and it launches standalone
with no browser chrome. On iOS, Share → Add to Home Screen. The camera and location
work through the browser, so there is no app store, no review process, and no
50 MB download.

---

## What's in it

| Page | What it does |
|---|---|
| `index.html` | Hero, live estimate counter, the "it's not *those* people" argument, hard numbers |
| `report.html` | The reporting app — city, situation, severity, photo, note |
| `wall.html` | Wall of Stains: city leaderboard, abstract scatter plot, live feed |
| `gyaan.html` | **Thook Gyaan** — 40 parody motivational quotes, each downloadable as a poster |
| `why.html` | The straight page: TB, oral cancer, cleaning costs, the actual law, sources |
| `pledge.html` | Six-line pledge and a downloadable personal badge |

## Three design decisions worth knowing about

**1. The stain, never the person.**
There is no field anywhere for a name, a face or a number plate, and the rule is
stated above the camera button, not buried in a footer. A crowdsourced app that
photographs individuals becomes a harassment tool within about a week. This maps
places.

**2. No map of India.**
The Wall page shows an abstract scatter plot of city positions — no coastline, no
borders, no territory. Publishing an inaccurate depiction of India's boundaries is
a real legal problem in India, and a dot field makes the identical point without
going anywhere near it.

**3. The humour punches at the act, never at a class.**
Campaigns like this drift into being about poor people. The site's central argument
is the opposite: the man in the ₹40 lakh car and the man pushing a handcart have the
identical habit, and the corporate guy does it in the stairwell. Every report
category describes a *place* or a *moment* — never a caste, religion, region or job.

## Privacy

- Photos are re-encoded through a canvas before storage, which strips **all** EXIF
  including embedded GPS coordinates.
- "Find my city" uses your coordinates for exactly one calculation — nearest city —
  and discards them. Only the city *name* is ever stored.
- No accounts, no email, no analytics, no third-party scripts except Google Fonts.
- On a static deploy, nothing leaves your device at all.

## Editing the content

- **Quotes** live in `web/js/quotes.js` as a plain array. Add one, it appears
  everywhere, poster export included.
- **Cities** live in `TK.CITIES` in `web/js/app.js` (`x`/`y` position the scatter
  dots, `lat`/`lon` power nearest-city snapping).
- **Report categories** and **severity labels** are `TK.SITUATIONS` and
  `TK.SEVERITY` in the same file.
- **Colours and type** are CSS custom properties at the top of `web/css/thook.css`.

## Before you launch this publicly

- **Verify every statistic.** They're attributed on the Why It Matters page with
  links, and the page tells readers to check primary sources. Fine amounts in
  particular vary by city and get revised.
- **The name will block some doors.** "TERI MKC" reads as a Hindi profanity to
  every Indian who sees it — which is exactly why it's memorable and shareable. It
  will also get you rejected by app stores, school programmes, CSR sponsors and
  government partnerships. If you ever want those, keep `THOOK` as the public
  brand and let TERI MKC be the thing people say to each other.
- Swap in your own domain in the `og:` meta tags for link previews.

## Licence

MIT. Take it, fork it, rename it, print the posters. The point is the walls, not
the credit.
