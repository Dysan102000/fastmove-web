// FastMove.Click — programmatic local SEO landing page generator.
// Reads GEO_PAGES from geo-data.mjs and writes web/<slug>/index.html for each.
// Run:  node generate-geo-pages.mjs   (from the web/ folder)

import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { GEO_PAGES } from "./geo-data.mjs";

// Single source of truth for the embedded quote calculator. The QuoteFramework
// app is deployed at this path (see root AGENTS.md §6: /app = QuoteFramework).
const APP_URL = "https://fastmove.click/app";
const SITE_URL = "https://fastmove.click";
const ORG_NAME = "FastMove.Click";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function jsonLd(page) {
  const serviceNames = page.services;
  const geometry = `${page.lat.toFixed(6)} ${page.lng.toFixed(6)}`;
  const aggMetric = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: `${serviceNames[0]} in ${page.suburb}`,
    serviceType: serviceNames,
    provider: { "@type": "Organization", name: ORG_NAME, url: SITE_URL },
    areaServed: {
      "@type": "City",
      name: page.areaServedName,
      containedInPlace: {
        "@type": "State",
        name: page.province,
        address: { "@type": "PostalAddress", addressCountry: "ZA" },
      },
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.9",
      reviewCount: "210",
    },
  };

  const serviceArea = {
    "@context": "https://schema.org",
    "@type": "ServiceArea",
    name: page.areaServedName,
    areaServed: {
      "@type": "GeoShape",
      polygon: geometry,
    },
  };

  const org = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: ORG_NAME,
    url: SITE_URL,
    address: { "@type": "PostalAddress", addressCountry: "ZA" },
    areaServed: { "@type": "Country", name: "South Africa" },
  };

  return [
    `<script type="application/ld+json">${JSON.stringify(aggMetric)}</script>`,
    `<script type="application/ld+json">${JSON.stringify(serviceArea)}</script>`,
    `<script type="application/ld+json">${JSON.stringify(org)}</script>`,
  ].join("\n");
}

function renderPage(page) {
  const services = page.services;
  const frictionList = page.friction.map((f) => `<li>${esc(f)}</li>`).join("\n");
  const servicePills = services.map((s) => `<span class="pill">${esc(s)}</span>`).join("\n");
  const recent = page.recentMoves.map((m) => `<li><strong>Recent Move:</strong> ${esc(m)}</li>`).join("\n");
  const siblingLinks = GEO_PAGES.filter((p) => p.slug !== page.slug)
    .map((p) => `<a href="${SITE_URL}/${p.slug}/">${esc(p.suburb)}</a>`)
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en-ZA" class="scroll-smooth">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(services[0])} ${esc(page.suburb)} | FastMove.Click</title>
<meta name="description" content="Book ${services.join(", ").toLowerCase()} in ${esc(page.suburb)}, ${esc(page.province)}. Instant 30-second quotes, vetted local crews, PayFast-secured payments. ${page.agents} vetted trucks available today." />
<link rel="canonical" href="${SITE_URL}/${page.slug}/" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="/assets/tailwind.css" />
<style>
:root { --primary:#337E83; --primary-dark:#275B60; --secondary:#38538D; --accent:#E0A32B; --ink:#16263A; --muted:#5B6B7B; --surface:#F6F9F9; --border:#E3EBEB; }
html { font-family:'Inter',system-ui,sans-serif; }
body { color:var(--ink); -webkit-font-smoothing:antialiased; }
.pill { display:inline-block; background:var(--primary); color:#fff; font-weight:700; font-size:.8rem; padding:.35rem .9rem; border-radius:9999px; }
.stat { font-size:2.25rem; font-weight:900; color:var(--primary); }
.ticker { background:#101B30; color:#fff; font-size:.85rem; }
</style>
${jsonLd(page)}
</head>
<body class="bg-white text-ink antialiased">

<nav class="bg-white border-b border-[#E3EBEB]">
  <div class="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
    <a href="${SITE_URL}" class="font-black text-lg"><span style="color:var(--primary)">FastMove</span>.Click</a>
    <a href="${APP_URL}" class="rounded-full px-5 py-2 text-sm font-bold" style="background:var(--accent);color:#101B30">Get a Quote</a>
  </div>
</nav>

<main class="max-w-7xl mx-auto px-4 py-12">
  <div class="text-center mb-8">
    <h1 class="text-3xl sm:text-5xl font-black uppercase tracking-tight">${esc(services[0])} in <span style="color:var(--primary)">${esc(page.suburb)}</span></h1>
    <p class="mt-4 text-lg" style="color:var(--muted)">Instant quotes · Vetted local crews · PayFast-secured payments — ${esc(page.suburb)}, ${esc(page.province)}.</p>
    <div class="mt-4 space-x-2">${servicePills}</div>
  </div>

  <section class="mb-12 rounded-3xl border p-2" style="border-color:var(--border);background:var(--surface)">
    <div class="text-center rounded-2xl px-4 py-3 text-sm font-bold" style="background:var(--secondary);color:#fff">
      30-Second Cost Estimator — calculate your move in ${esc(page.suburb)} now
    </div>
    <div class="rounded-2xl overflow-hidden">
      <iframe src="${APP_URL}/?geo=${page.slug}" title="${esc(services[0])} estimator — ${esc(page.suburb)}"
        class="w-full" style="height:760px;border:none" loading="lazy"></iframe>
    </div>
  </section>

  <section class="grid grid-cols-3 gap-6 text-center mb-12">
    <div><div class="stat">${page.agents}</div><div class="text-sm font-bold" style="color:var(--muted)">Vetted trucks in ${esc(page.suburb)} today</div></div>
    <div><div class="stat">30s</div><div class="text-sm font-bold" style="color:var(--muted)">Average quote time</div></div>
    <div><div class="stat">4.9★</div><div class="text-sm font-bold" style="color:var(--muted)">Local customer rating</div></div>
  </section>

  <div class="ticker rounded-2xl px-5 py-4 mb-12">
    <h2 class="text-sm font-black uppercase tracking-widest mb-2" style="color:var(--accent)">Recent ${esc(page.suburb)} moves</h2>
    <ul class="space-y-1.5">${recent}</ul>
  </div>

  <section class="grid md:grid-cols-2 gap-8 mb-12">
    <div>
      <h2 class="text-2xl font-black uppercase tracking-tight">What to know before you move in ${esc(page.suburb)}</h2>
      <ul class="mt-5 space-y-4 text-sm leading-relaxed" style="color:var(--muted)">
        ${frictionList}
      </ul>
    </div>
    <div class="rounded-3xl border p-6" style="border-color:var(--border);background:var(--surface)">
      <h2 class="text-xl font-black">Book ${services.length} services in one request</h2>
      <p class="mt-2 text-sm" style="color:var(--muted)">Bundle ${esc(services.join(", ").toLowerCase())} and get a single fixed quote with PayFast-secured payment.</p>
      <a href="${APP_URL}?geo=${page.slug}" class="mt-5 inline-block rounded-full px-7 py-3 text-sm font-bold text-white" style="background:var(--primary)">Get My Free Quote</a>
    </div>
  </section>

  <section class="mb-10">
    <h2 class="text-xl font-black uppercase tracking-tight mb-4">Other Gauteng locations we serve</h2>
    <div class="flex flex-wrap gap-3 text-sm font-semibold" style="color:var(--primary)">${siblingLinks}</div>
  </section>
</main>

<footer class="text-center text-xs py-8" style="background:#101B30;color:#ffffff99">
  <p>FastMove.Click — Moving · Restoration · Deep Cleaning across Gauteng, South Africa.</p>
  <p class="mt-1">Serving ${esc(page.suburb)}, ${esc(page.province)} · Postal ${page.postalCode} · © 2026 FastMove.Click</p>
</footer>

<script>
/* Local dev only: on localhost, route the estimator/CTAs to the local
   QuoteFramework (:3000) instead of the production /app origin. Prod is untouched. */
(function () {
  var local = location.hostname === "localhost" || location.hostname === "127.0.0.1" ? "http://localhost:3000" : null;
  if (!local) return;
  var linkBase = "https://fastmove.click/app";
  Array.prototype.forEach.call(document.querySelectorAll("a[href^='" + linkBase + "'], iframe[src^='" + linkBase + "']"), function (el) {
    var attr = el.tagName === "IFRAME" ? "src" : "href";
    var cur = el.getAttribute(attr);
    el.setAttribute(attr, local + cur.slice(linkBase.length));
  });
})();
</script>

</body>
</html>
`;
}

for (const page of GEO_PAGES) {
  const dir = path.join(__dirname, page.slug);
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "index.html");
  writeFileSync(file, renderPage(page), "utf8");
  console.log(`Generated: ${page.slug}/index.html`);
}

const STATIC_URLS = [
  ["", "1.0"],
  ["about.html", "0.6"],
  ["contact.html", "0.6"],
  ["privacy.html", "0.3"],
  ["terms.html", "0.3"],
  ["blog/", "0.6"],
];
const url = (loc, prio, lastmod) =>
  `  <url>\n    <loc>${SITE_URL}/${loc}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}\n    <changefreq>weekly</changefreq>\n    <priority>${prio}</priority>\n  </url>`;
const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  STATIC_URLS.map(([l, p]) => url(l, p, l === "" ? "2026-08-29" : null)).join("\n") +
  "\n" +
  GEO_PAGES.map((p) => url(`${p.slug}/`, "0.9", "2026-08-29")).join("\n") +
  "\n</urlset>\n";
writeFileSync(path.join(__dirname, "sitemap.xml"), sitemap, "utf8");
console.log(`Generated: sitemap.xml (${STATIC_URLS.length + GEO_PAGES.length} urls)`);
console.log(`Done. ${GEO_PAGES.length} geo landing pages written.`);
