# FastMove — Local Dev & Test Guide

Short how-to for working on the three components locally, then bringing changes live.

## What's where

| Component | Folder | Local URL | Live URL (today) |
|---|---|---|---|
| Marketing site + geo pages | `web/` | `http://localhost:8080` | `https://fastmove.click` (Dynadot) |
| QuoteFramework (calculator) | `QuoteFramework/` | `http://localhost:3000` | `https://fastmovequote.netlify.app` (Netlify demo) |
| DispatchHub (dashboard) | `Quote DispatchHub/` | `http://localhost:3001` | not deployed yet |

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

| Component | How it goes live |
|---|---|
| QuoteFramework | Build → upload to **Netlify** (`fastmovequote.netlify.app`) |
| DispatchHub | Not live yet → deploy to Netlify (own app) or AWS later |
| web/ + geo pages | Rebuild CSS if needed (`npm run css:build`) → **upload changed files INCLUDING the `web/assets/` folder** to Dynadot hosting (FTP/file manager). **Note: GitHub push alone does NOT update Dynadot** — it's a manual/snapshot publish. |

> AWS (S3 + CloudFront) is prepared in `deploy/README.md` but deliberately **not applied**
> yet to conserve cost until you're happy with quoting + dispatch. Once you are, follow
> `deploy/README.md` to move both apps onto AWS and point `/app` + `/dispatch` at them.

## Quick reference

```powershell
npm install                        # first-time setup (root + Hub)
npm run dev                        # all 3 local servers
npm run lint                       # type-check both apps
npm run build                      # production build both apps
npm run gen:geo                    # regenerate geo pages + sitemap
npm run css:build                  # rebuild web/assets/tailwind.css after CSS/class changes
```
