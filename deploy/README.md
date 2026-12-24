# FastMove.Click — AWS Hosting (S3 + CloudFront)

Runbook for the **live** hosting of the **QuoteFramework** (`/app`), the
**Quote DispatchHub** (`/dispatch`), and the **marketing site** (root, blog,
legal, and the programmatic geo pages) on AWS S3 + CloudFront.

> Status: **DEPLOYED / LIVE.** The marketing root, `/app`, and `/dispatch` are
> all served from a single CloudFront distribution in front of three S3 buckets.
> This replaced the previous "marketing on Dynadot, apps on Netlify" setup.

The default/crawlable currency for all these surfaces is **ZAR** (South Africa).
Do not change that when deploying.

---

## Live topology

Everything is fronted by one existing CloudFront distribution (the domain already
pointed at it, so no DNS change was required):

| Resource | Value |
|----------|-------|
| AWS account | `860801567459` |
| Region | `us-east-1` |
| CloudFront distribution | `EFBRHOZ00Z97N` (`d3687p2ihlk4ie.cloudfront.net`) |
| Aliases | `fastmove.click`, `www.fastmove.click` |
| ACM certificate | `arn:aws:acm:us-east-1:860801567459:certificate/a16f8e46-95db-4ad1-9790-48d30f7078da` |
| CloudFront Function | `fastmove-router` (viewer-request) |

| Request path | Origin | S3 bucket |
|--------------|--------|-----------|
| `/app*` | `quote-origin` | `fastmove-quoteframework` (key prefix `app/`), OAC |
| `/dispatch*` | `dispatch-origin` | `fastmove-dispatchhub` (key prefix `dispatch/`), OAC |
| everything else | `fastmove-site-origin` | `fastmove-click-site-860801567459` (marketing root), OAC |

All buckets are private; CloudFront reads them via **Origin Access Control**
(OAC), not public access.

### Why the runbook changed (important)

The prepared template
`deploy/cloudformation/fastmove-static-hosting.yaml` describes a **greenfield**
deployment: it creates the two app buckets *and a brand-new CloudFront
distribution* with marketing served from a **Dynadot custom origin**.

That design could **not** be applied to the live account, because:

1. `fastmove.click` / `www.fastmove.click` were already attached to an
   **existing** distribution (`EFBRHOZ00Z97N`). CloudFront refuses to attach the
   same alias to a second distribution ("incorrectly configured DNS record that
   points to another CloudFront distribution").
2. The live marketing root is actually served from **S3**
   (`fastmove-click-site-860801567459`), not a Dynadot custom origin.

So the live deployment was done by **extending the existing distribution**
(adding the two S3 origins, `/app*` + `/dispatch*` behaviors, and the router
function) and creating the app buckets/OACs/policies directly. The CloudFormation
template is kept only as a **reference for a from-scratch rebuild** and is **NOT
applied**. See "CloudFormation template status" below before using it.

---

## The CloudFront Function (why directory URLs work)

The S3 REST origins do not serve directory indexes, so before this change
`/blog/` (and any `/suburb/` geo page) returned **403**. A single viewer-request
function, `fastmove-router`, rewrites URIs before the cache lookup:

- `/app/...` or `/dispatch/...` with no file extension → `<prefix>/index.html`
  (SPA fallback, so client-side routes deep-link correctly).
- Any other path ending in `/` → append `index.html` (directory index).
- Any other path with no file extension → append `/index.html`.
- Paths with a file extension (`.js`, `.css`, `.png`, …) pass through unchanged.

It is associated with the default behavior and both app behaviors.

---

## Redeploying the SPAs (routine)

The Vite `base` is already set (`QuoteFramework` → `/app/`, `Quote DispatchHub`
→ `/dispatch/`). To ship a new build:

```powershell
# From the workspace root
npm run build                       # builds both SPAs into their dist/ folders

aws s3 sync "QuoteFramework\dist" "s3://fastmove-quoteframework/app" --delete
aws s3 sync "Quote DispatchHub\dist" "s3://fastmove-dispatchhub/dispatch" --delete

# Bust the CDN cache so the new hashed assets/HTML are served immediately
aws cloudfront create-invalidation --distribution-id EFBRHOZ00Z97N --paths "/*"
```

---

## Publishing the marketing site + geo pages

The marketing site, blog, legal pages, and all programmatic geo pages are served
from `s3://fastmove-click-site-860801567459`. After editing `web/`, regenerate
the geo pages and sync:

```powershell
npm run gen:geo   # regenerates web/<slug>/index.html and web/sitemap.xml

aws s3 sync ".\web" "s3://fastmove-click-site-860801567459" `
  --exclude "dev-tools/*" --exclude "deploy/*" --exclude "*.mjs" `
  --exclude "AGENTS.md" --exclude ".gitignore"

aws cloudfront create-invalidation --distribution-id EFBRHOZ00Z97N --paths "/*"
```

> Geo pages are generated from `web/geo-data.mjs` — never hand-edit the generated
> `web/<slug>/index.html`. Edit the data table and re-run `npm run gen:geo`.

---

## Validate

```powershell
aws cloudfront get-distribution --id EFBRHOZ00Z97N --query "Distribution.Status"
aws s3 ls "s3://fastmove-quoteframework/app"
aws s3 ls "s3://fastmove-dispatchhub/dispatch"

# Expected 200s:
#   https://fastmove.click/
#   https://fastmove.click/app
#   https://fastmove.click/dispatch
#   https://fastmove.click/blog/
#   https://fastmove.click/sandton/
```

---

## DNS

No change was needed: `fastmove.click` (apex A records) and
`www.fastmove.click` (CNAME → `d3687p2ihlk4ie.cloudfront.net`) already resolve to
the distribution. The ACM certificate above covers both names.

---

## CloudFormation template status

`deploy/cloudformation/fastmove-static-hosting.yaml` is the **greenfield
reference** and is intentionally **not applied**. Do not run
`aws cloudformation deploy` with it against the live account as written: the
bucket names already exist and the distribution aliases are already taken, so it
would fail. Reconciling it into live IaC options:

- **Import** the existing buckets/OACs/distribution into a stack (CloudFormation
  resource import), or
- **Rewrite** it to manage only the supporting resources (buckets, OACs, bucket
  policies) while the distribution is updated via the CLI/console, or
- Keep it as documentation of the from-scratch design.

Either way, any rebuild must reproduce the `fastmove-router` function and the two
`/app*` / `/dispatch*` behaviors described above.

---

## Teardown

Removing the app paths without affecting the marketing root:

```powershell
aws cloudfront get-distribution-config --id EFBRHOZ00Z97N   # capture ETag
# Remove /app* and /dispatch* behaviors + the two S3 origins from the config,
# then update-distribution with --if-match <etag>

aws s3 rm "s3://fastmove-quoteframework" --recursive
aws s3 rm "s3://fastmove-dispatchhub" --recursive
```

Do **not** delete distribution `EFBRHOZ00Z97N` — it also serves the marketing
root, blog, and geo pages.

---

## Files

- `deploy/cloudformation/fastmove-static-hosting.yaml` — greenfield reference
  template (not applied; see status above)
- This runbook
