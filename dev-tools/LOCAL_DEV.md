# FastMove — Local Dev & Test Guide

Short how-to for working on the three components locally, then bringing changes live.

## What's where

| Component | Folder | Local URL | Live URL (today) |
|---|---|---|---|
| Marketing site + geo pages | `web/` | `http://localhost:8080` | `https://fastmove.click` (AWS S3 + CloudFront) |
| QuoteFramework (calculator) | `QuoteFramework/` | `http://localhost:3000` | `https://fastmove.click/app` (AWS S3 + CloudFront) |
| DispatchHub (dashboard) | `Quote DispatchHub/` | `http://localhost:3001` | `https://fastmove.click/dispatch` (AWS S3 + CloudFront) |

## 1. One-time setup (first time only)

```powershell
# from the workspace root: G:\Projects\Websites\FastMove
npm install                 # root: adds `concurrently` launcher
npm install --prefix "Quote DispatchHub"   # Hub had no deps yet
# (QuoteFramework deps are already present)
```

## 2. Run everything locally

From the **workspace root**, run:

```powershell
npm run dev
```

This starts all three at once (keep this terminal open):

- QuoteFramework → `http://localhost:3000`
- DispatchHub → `http://localhost:3001`
- web/ site → `http://localhost:8080` (e.g. `/sandton/` for a geo page)

Press `Ctrl+C` to stop all of them together.

> **If WEB fails with `EADDRINUSE: address already in use :::8080`:** a previous
> web server is still running (e.g. left from an earlier `npm run dev` or test).
> Free the port and re-run:
> ```powershell
> Get-NetTCPConnection -LocalPort 8080 -State Listen   # note the OwningProcess pid
> Stop-Process -Id <pid> -Force
> npm run dev
> ```

### Run only one at a time
```powershell
npm run dev:quote    # 3000
npm run dev:hub      # 3001
npm run dev:web      # 8080
```

## 3. Everyday editing loop

1. Start `npm run dev`.
2. Edit files — Vite hot-reloads the SPAs instantly; refresh the web/ browser tab for static HTML.
   If you add or change any **web/** Tailwind classes, rebuild the compiled stylesheet first:
   ```powershell
   npm run css:build   # regenerates web/assets/tailwind.css (run from web/dev-tools when using the root launcher)
   ```
3. Before you deploy, type-check everything (must pass, no `any`):
   ```powershell
   npm run lint
   ```
4. Produce production builds when you're happy:
   ```powershell
   npm run build   # writes QuoteFramework/dist and Quote DispatchHub/dist
   ```

## 4. Editing the geo landing pages

Never hand-edit `web/<slug>/index.html`. Edit **`web/geo-data.mjs`**, then regenerate:

```powershell
npm run gen:geo    # regenerates all web/<slug>/ pages + web/sitemap.xml
```

## 5. Local-vs-production links (now automatic)

"Get a Quote" CTAs and the geo-page estimator iframe **default to the production
target** (`https://fastmove.click/app`) so search crawlers always see the real
URL. When you open the site on **localhost**, a tiny inline script rewrites those
links to the locally running QuoteFramework (`http://localhost:3000`) automatically,
preserving any `?geo=` query — no manual URL swapping needed.

- Detection lives in `web/index.html` (CTA buttons) and `web/generate-geo-pages.mjs`
  (geo-page iframe + buttons, regenerated via `npm run gen:geo`). It fires only on
  `localhost` / `127.0.0.1`; production is never touched.
- If you serve the site on a LAN IP instead (e.g. `192.168.x.x`), add that hostname
  to the detection in both files, or test against `localhost`.

## 6. Deploy / bring changes live

All three surfaces are **live on AWS S3 + CloudFront** (one distribution,
`EFBRHOZ00Z97N`). Dynadot only holds the domain registration/DNS.

| Component | How it goes live |
|---|---|
| QuoteFramework | `npm run build` → `aws s3 sync "QuoteFramework\dist" "s3://fastmove-quoteframework/app" --delete` → `aws cloudfront create-invalidation --distribution-id EFBRHOZ00Z97N --paths "/*"` |
| DispatchHub | `npm run build` → `aws s3 sync "Quote DispatchHub\dist" "s3://fastmove-dispatchhub/dispatch" --delete` → invalidate `/*` |
| web/ + geo pages | Rebuild CSS if needed (`npm run css:build`) and `npm run gen:geo`, then `aws s3 sync ".\web" "s3://fastmove-click-site-860801567459"` (exclude `dev-tools/*`, `deploy/*`, `*.mjs`, `AGENTS.md`, `.gitignore`) → invalidate `/*` |

> Full runbook (topology, OAC, the `fastmove-router` CloudFront Function): `deploy/README.md`.
> The CloudFormation file in `deploy/cloudformation/` is a **greenfield reference only** (not applied).

### Booking notifications (free, no backend)

On reservation the QuoteFramework emails the owner via **Web3Forms** and opens a
`wa.me` click-to-chat. Configure `QuoteFramework/.env.local` (optional — a public
Web3Forms key is built in):

```
VITE_OWNER_WHATSAPP=27798022161
VITE_WEB3FORMS_KEY=40989425-248d-4fb1-b115-c8ed6bb0aac5
```

The `web/contact.html` form posts to the same Web3Forms key. The `serverless/`
CDK app is **optional and not deployed**.

## Quick reference

```powershell
npm install                        # first-time setup (root + Hub)
npm run dev                        # all 3 local servers
npm run lint                       # type-check both apps
npm run build                      # production build both apps
npm run gen:geo                    # regenerate geo pages + sitemap
cd web\dev-tools && npm run css:build   # rebuild web/assets/tailwind.css after CSS/class changes
```
