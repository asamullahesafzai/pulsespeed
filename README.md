# PulseSpeed

A live internet speed test that runs entirely in the browser. It measures real
throughput against Cloudflare's global edge network — no accounts, no backend,
no third-party analytics, no tracking.

## Features

- **Live download / upload test** with parallel streams, adaptive chunk sizes and
  a real-time gauge that rescales to your connection.
- **Latency and jitter** sampling against the nearest Cloudflare edge node, with
  failed probes counted as packet loss.
- **Live throughput graph** drawn on canvas, with separate download and upload
  series and automatic axis scaling.
- **Advanced diagnostics**: idle vs. loaded latency, a bufferbloat grade (A–F),
  packet-loss estimate, and throughput stability from median absolute deviation.
- **Connection details**: edge code and city, your IP, country, HTTP protocol,
  TLS version, and TCP round-trip / loss / retransmit stats from the edge node.
- **Use-case readiness** for browsing, HD/4K streaming, video calls, cloud
  gaming and large uploads.
- **Recent test history** saved in `localStorage`, with delta badges against the
  previous run, CSV export and a clear action.
- **Private view** toggle that hides your IP, ISP and location on screen and
  remembers the choice. IP addresses are never written to history or CSV.
- **Shareable summary** — native share sheet on touch devices, otherwise
  clipboard with an automatic modal fallback when the clipboard is blocked.
- **Quick / Standard / Thorough** modes and 2–8 parallel streams.
- Fully responsive, keyboard accessible and honours `prefers-reduced-motion`.

## Run it

The simplest option is to open `index.html` in a modern browser. Serving the
folder over a local web server is recommended, though, because some browsers
restrict clipboard and network APIs on `file://` pages:

```powershell
cd speedtest
python -m http.server 4173
# then open http://127.0.0.1:4173/
```

Any static server works (VS Code Live Server, `npx serve`, nginx, …). No build
step or dependencies.

## How it works

| Phase      | Request                                                        |
| ---------- | -------------------------------------------------------------- |
| Edge probe | `https://speed.cloudflare.com/cdn-cgi/trace` + a 0-byte `__down` |
| Latency    | 4–12 sequential 0-byte downloads, each with a 3 s timeout       |
| Download   | Parallel range downloads, byte-counted while streaming          |
| Upload     | Parallel `POST`s to `https://speed.cloudflare.com/__up` with XHR progress |

- Download speed is calculated from bytes received over the steady part of the
  test window (the first 12% is discarded as warm-up).
- Upload speed is calculated from payload bytes reported by XHR upload progress,
  measured between 15% and 100% of the upload window.
- Ping is the average round-trip time; jitter is the mean absolute difference
  between consecutive samples. Failed probes are excluded from latency but
  counted in the packet-loss percentage.
- Loaded latency is sampled every ~800 ms during the download phase; bufferbloat
  is the median added latency over idle, graded A (≤30 ms) through F (>200 ms).
- Stability is `100 − MAD/median × 100` over per-second throughput samples, with
  the warm-up window trimmed. Higher is steadier.
- The gauge scale is chosen from `10 / 25 / 50 / 100 / 250 / 500 / 1000 / 2500`
  Mbps, growing with the measured peak and settling on the final download rate.

Edge details come from Cloudflare's `cdn-cgi/trace` response (IP, colo, country,
HTTP/TLS version) and the `server-timing` header (`cfL4` round trip, loss and
retransmits). Some networks hide ASN/ISP metadata — the UI shows
“Not exposed” instead of guessing.

Because everything runs client-side, results include browser and Wi-Fi overhead
and are approximate. Compare runs on the same device and network for the most
useful signal.

## Privacy & security

- A `Content-Security-Policy` meta tag restricts scripts and styles to this
  origin and network access to `https://speed.cloudflare.com` only.
- `Referrer-Policy: no-referrer` keeps the page URL out of outgoing requests.
- No third-party scripts, fonts, images or analytics. The only remote host is
  Cloudflare's speed endpoint.
- History is sanitized before use: values are type-checked and clamped, text is
  length-limited, and IP addresses are not stored.
- All server-supplied values are rendered with `textContent`; history and
  use-case markup is HTML-escaped before insertion.
- Private view hides IP/ISP/location on screen. The measurement itself still
  contacts Cloudflare — that is unavoidable for a speed test.

Note: CSP delivered through a `<meta>` tag cannot set `frame-ancestors` or
report-only headers. If you host the site, send the header from your web server
as well for defense in depth.

## Project structure

```
speedtest/
├── index.html          # speed test app, CSP, SEO metadata, JSON-LD
├── guide.html          # crawlable speed test guide, speed table and FAQ
├── robots.txt          # allow all crawlers + sitemap link
├── sitemap.xml         # XML sitemap with image entry
├── _headers            # security headers for Netlify / Cloudflare Pages
├── assets/
│   ├── styles.css      # dark glass UI, gauge, chart, guide/FAQ, responsive layout
│   ├── app.js          # measurement engine, diagnostics, chart, history
│   ├── favicon.svg     # vector favicon
│   ├── favicon-48.png  # 48px favicon for search results
│   ├── icon-192.png    # 192px icon
│   ├── apple-touch-icon.png
│   └── og-image.png    # 1200×630 social preview
└── README.md
```

## SEO

- Keyword-focused title, meta description, canonical URL and Open Graph / Twitter
  cards with image alt text.
- Structured data (`@graph` JSON-LD): `WebSite`, `WebApplication` and `Person`
  on the homepage; `WebPage`, `BreadcrumbList`, `HowTo` and `FAQPage` on the
  guide page — all matching the visible content.
- Clean, tool-first homepage with subtle motion (animated gradient headline,
  glowing gauge, button shine, staggered card entrance; all disabled under
  `prefers-reduced-motion`).
- Long-form guide content lives on `guide.html` (how to test, what results mean,
  recommended speeds table, 10-question FAQ) so the homepage stays uncluttered
  while the keywords are still crawlable and internally linked.
- Footer anchor navigation, sitemap with `lastmod`, and crawlable PNG favicons.
- IndexNow key file (`f5316e3ce86f7659746a05fb7542d7a3.txt`) at the site root
  for instant URL submission to Bing, Yandex and other IndexNow engines.

The `_headers` file is read automatically by Netlify and Cloudflare Pages. On
other hosts, send the same headers from your web server or reverse proxy.

## Browser support

Recent Chrome, Edge, Firefox and Safari. The Network Information API hints
(`navigator.connection`) are optional and shown only where supported. The
streaming download reader and `Intl.DisplayNames` need a modern browser.
