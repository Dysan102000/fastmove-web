# AGENTS.md — FastMove

Top-level reference document for any coding agent working in this repository
workspace. It explains **what the three components are, why they exist, how they
relate**, how they are deployed, and the business/SEO strategy that drives them.

## 1. Snapshot

FastMove.Click (`https://fastmove.click`) is a South African home-services
marketplace covering **Furniture Moving, Restoration, and Deep Cleaning**. The
codebase here is split into **three components**:

| # | Component | Folder | Type | Purpose |
|---|-----------|--------|------|---------|
| 1 | **QuoteFramework** | `QuoteFramework/` | React 19 + Vite + TS + Tailwind v4 SPA | Customer-facing instant-quote calculator & booking |
| 2 | **Quote DispatchHub** | `Quote DispatchHub/` | React 19 + Vite + TS + Tailwind v4 SPA | Provider/dispatch dashboard that ingests and negotiates incoming quotes |
| 3 | **web/** (marketing site) | `web/` | Static HTML + Tailwind CDN + inline JS | Public landing/marketing pages, blog, legal, geo landing pages |

Other folders: `Archive/` (old zips/revisions — do not touch unless asked),
`RashidVania/` (unrelated), plus `*.docx`/`*.odt` (contracts) and the
requirements/color-list text notes.

Each SPA already has its own component-level instruction file:
- `QuoteFramework/AGENTS.md`
- `Quote DispatchHub/Agents.md`

This root file is the single source of truth for cross-component decisions.

## 2. Data flow between the components

```
User lands on a marketing/landing page (web/)
   -> clicks "Get a Quote"  ->  opens the QuoteFramework (SPA)
        -> user configures a job and books
             -> a quote is generated and emitted
                  -> ingested by the Quote DispatchHub (provider dashboard)
                       -> providers claim / negotiate / confirm
                            -> dispatch sign-off, job complete
```

- The **web** site's primary CTA (hero, pricing tiers, nav) points to
  `https://fastmove.click/app` — i.e. it must link to the deployed **QuoteFramework**.
  Keep those links consistent (`BOOK_URL` in `web/index.html`, `APP_URL` in
  `web/generate-geo-pages.mjs`). The crawlable default is always `/app`; a small
  inline script rewrites the CTAs/estimator iframe to `http://localhost:3000` only
  when viewed on `localhost`, so the full funnel works locally with no manual edits.
- The **DispatchHub** is the "back office" that receives quotes produced by the
  **QuoteFramework**. Its mock data (quotes, broadcasts, crews) already uses ZAR
  and Gauteng/Western Cape locations — mirror this realistic SA data when
  extending either app.

## 3. Business strategy (why things are the way they are)

The domain addresses the **South African (Gauteng) market first**. A hyper-local
Programmatic SEO strategy is used so organic search traffic for suburb-level
intent ("movers Sandton", "furniture removals Midrand", "deep cleaning
Randburg") is captured and routed into the quote funnel.

### 3.1 Currency / locale — THE DEFAULT IS ZAR
- **The default market and currency for ALL customer-facing surfaces is the
  South African Rand (ZAR).** Never default to USD.
- `QuoteFramework`: defaults to ZAR (`src/App.tsx` — `useState('ZAR')`; FX in
  `src/data/mockData.ts`). Keep it that way.
- `web/index.html`: the geo-pricing engine sets a **ZAR baseline by default**
  (`priceState = { market: "ZA", currency: "ZAR", locale: "en-ZA", ... }`).
  Live geo-detection may upgrade a non-SA visitor to their own region/currency,
  but the crawlable/default state must remain ZAR. Do not revert this.
- `Quote DispatchHub`: ZAR is the primary currency in all mock/production data.
- Schema markup must declare `inLanguage: "en-ZA"` and South Africa as
  `address.addressCountry` / `areaServed`.

### 3.2 Localization rules (for any new pricing/logic)
- Base prices are stored in **ZAR**.
- 15% South African VAT is applied to the subtotal (`* 1.15`).
- Distance surcharge: first 15 km free, then `R18.50`/km in QuoteFramework.
- SA has **inland vs coastal** cost factors by address; keep suburb pricing
  region-aware (see `FasMoveRequirements.txt` notes).
- Currency conversion multiplies ZAR by a live FX rate (FX constants were
  historically duplicated between `QuoterCard.tsx` and `mockData.ts` — prefer
  a single source in `mockData.ts`).

### 3.3 Hyper-local SEO / AEO (Gauteng hub-and-spoke)
The report that drives this: capture SA search traffic that Google currently
cannot rank because the site is broad/single-layer and USD-defaulted. The fix is
programmatic local SEO:

1. **Hub-and-spoke geo pages**: dedicated static pages under subfolders like
   `/sandton`, `/midrand`, `/randburg`, `/johannesburg-cbd`,
   `/johannesburg-south`, `/zakariyya-park`, `/fourways`, `/roodeepoort`, etc.,
   each tailored to a suburb + service combination. These are generated in
   `web/` from `web/geo-data.mjs` by `web/generate-geo-pages.mjs` (that script
   also writes `web/sitemap.xml`). Do not hand-edit the generated
   `web/<slug>/index.html` — edit the data table and re-run the generator.
2. **Hyper-local unique content** — never templated-duplicate. Reference real
   local friction points: security gate-pass rules (Fourways, Steyn City),
   high-rise lift bookings (Sandton CBD), estate/complex access, postal codes.
3. **Live/aggregator signals** — surface dynamic platform metrics ("18 vetted
   moving trucks available in Sandton today") and a recent-move ticker.
4. **Embed the QuoteFramework calculator** at the top of every location page
   (a 30-second cost estimator). Search + AI answer engines favor interactive
   utility tools over static text.
5. **Localized JSON-LD schema** — per-page `Service` + `ServiceArea` markup with
   postal codes and bounding geo-coordinates, plus `Organization`/`WebSite`
   globals declaring the South Africa footprint.

Generate these pages programmatically from a data table (suburb → postal code →
coords → local content → service combos) rather than hand-writing each one.

## 4. Tech stacks & commands

All three components share the same underlying stack (React + Vite + Tailwind).
The `web/` marketing site, however, is **static HTML** with no build step.

**Shared dev launcher (monorepo tooling):** a copy of the root one-command
launcher lives in **`dev-tools/`** (root `package.json` + `scripts/serve-web.mjs`
+ `LOCAL_DEV.md`). From `web/dev-tools/`, run `npm install` (first time), then:

- **Run all three locally:** `npm run dev` → QuoteFramework on `:3000`,
  DispatchHub on `:3001`, web/ on `:8080` (stop all with `Ctrl+C`).
- **Individual servers:** `npm run dev:quote`, `npm run dev:hub`, `npm run dev:web`.
- **Build both apps:** `npm run build` → outputs to each app `dist/`.
- **Type-check / lint both apps:** `npm run lint` → `tsc --noEmit` (no `any`).
- **Regenerate geo pages:** `npm run gen:geo` (from `web/geo-data.mjs`).
- Full how-to: `LOCAL_DEV.md` (also at the workspace root).

Note: `dev-tools/` is helper tooling only — it is NOT part of the static site
AWS serves. Do not upload it to the marketing S3 bucket.

### QuoteFramework & Quote DispatchHub
- **Run locally:** via the shared launcher above (QuoteFramework `:3000`,
  DispatchHub `:3001`). Each app's own script uses Vite `--port=3000`; the
  launcher overrides the Hub to `3001`.
- **Build:** `npm run build` → outputs to `dist/`.
- **Type-check / lint:** `npm run lint` → `tsc --noEmit` (must pass — no `any`).
- **Env:** optional `.env.local` with `GEMINI_API_KEY`, `APP_URL`
  (see each `.env.example`). Never commit secrets.

### web/ (marketing site)
- No build step. Static HTML + the Tailwind Play CDN + inline JS. Served locally
  on `:8080` by `dev-tools/scripts/serve-web.mjs` (or `scripts/serve-web.mjs` at
  the workspace root).
- **Styling is a precompiled CSS file** (`web/assets/tailwind.css`) — do NOT use
  the runtime `cdn.tailwindcss.com` (it now ships Tailwind v4 and ignores the
  v3 `tailwind.config`, which rendered the site unstyled). After changing
  utility classes, rebuild: `cd web/dev-tools && npm run css:build`
  (config in `dev-tools/`, includes `@tailwindcss/typography` for blog/prose).
  Ship `web/assets/` in the marketing S3 sync (see `deploy/README.md`).
- Edit the HTML directly; keep the shared brand palette (teal `#337E83`, navy
  `#38538D`, gold `#E0A32B`) and Inter typography consistent.

## 5. Coding & style conventions

- **TypeScript strictness:** no `any`; keep types in `src/types.ts`.
- **State:** lift shared state into the top-level `App.tsx` and pass down via
  props (per existing architecture).
- **Styling:** Tailwind utility classes only. Dark slate (`slate-900`/`950`)
  surface with teal/navy/gold accents (FastMove brand). No inline styles.
- **Icons:** `lucide-react`. **Animation:** `motion`.
- **Comments:** sparse and only explain *why*, never *what*.

## 6. Deployment (hosting topology)

**DEPLOYED on AWS (S3 + CloudFront).** The whole domain is served by a single
CloudFront distribution (`EFBRHOZ00Z97N` → `d3687p2ihlk4ie.cloudfront.net`,
account `860801567459`, region `us-east-1`) in front of three private S3 buckets:

- **Marketing root** (this `web/` site: landing, blog, legal, geo pages) → S3
  bucket `fastmove-click-site-860801567459`, served by the distribution's default
  behavior. Dynadot now only holds the domain registration/DNS.
- **QuoteFramework** (`/app`) → bucket `fastmove-quoteframework` (prefix `app/`).
- **Quote DispatchHub** (`/dispatch`) → bucket `fastmove-dispatchhub` (prefix
  `dispatch/`).
- A **CloudFront Function** `fastmove-router` (viewer-request) rewrites URLs for
  directory-index + SPA fallback, so `/blog/`, `/sandton/`, `/app`, `/dispatch`
  and client-side deep links all return 200.
- Full runbook: `deploy/README.md`. The CloudFormation file in
  `deploy/cloudformation/` is a **greenfield reference only (not applied)** — it
  would conflict with the existing distribution/buckets.
- Keep `BOOK_URL` (`web/index.html`) and `APP_URL`
  (`web/generate-geo-pages.mjs`) at `https://fastmove.click/app`.
- **WhatsApp / email notifications:** the marketing pages carry a floating
  WhatsApp CTA and a footer/contact link to `wa.me/27798022161?text=FastMovEnquiry`;
  the geo pages inject the same button (from `web/generate-geo-pages.mjs`), and
  `web/contact.html` submits to **Web3Forms** (emails the owner). The booking flow
  in `QuoteFramework/` emails the owner via Web3Forms and opens the same `wa.me`
  click-to-chat — see the root `AGENTS.md` §6. The `serverless/` CDK backend is
  optional and NOT deployed.
- Future backend (bookings DB, payments) can be added via API
  Gateway/Lambda/Express. Payments route through **PayFast** (South African
  gateway): phase 1 is PayFast Web Integration + ITN webhook with direct
  settlement to the FastMove merchant account (manual vendor payout); later
  phases use PayFast Custom Integration/tokenization. There is **no escrow** — do
  not reintroduce escrow or split-payout language.

## 7. GitHub

Three separate repositories (one per component) live under the
**`Dysan102000`** GitHub account for periodic updates/backups:

1. `fastmove-web` → `web/` (+ generated geo landing pages)
2. `fastmove-quoteframework` → `QuoteFramework/`
3. `fastmove-dispatchhub` → `Quote DispatchHub/`

Rules:
- **Never** commit secrets, `.env.local`, `node_modules/`, `dist/`, or
  `Archive/` (ensure each repo's `.gitignore` covers these).
- Keep the map between folders and repos stable to avoid confusion.

## 8. Convenience references
- `FasMoveRequirements.txt` — historical requirements/bugfix notes (currency,
  fuel formula `PricePerLitre / KmPerLitre x TravelFx`, location defaults,
  UI polish). Read before "fixing" pricing/location behavior.
- `FasMoveColorList.txt` — brand palette reference.
- `QuoteFramework.JPG` / `QuoteFrameworkNewLayout.JPG` — UI reference renders.
- `deploy/README.md` — AWS S3 + CloudFront runbook for the **live** site. The
  CloudFormation file in `deploy/cloudformation/` is a greenfield reference only.
