# FastMove.Click — AWS Hosting (S3 + CloudFront)

Deployment runbook for hosting the **QuoteFramework** (`/app`) and **Quote
DispatchHub** (`/dispatch`) on AWS, while keeping the Dynadot marketing root.

> Status: **IaC prepared, not yet deployed.** The CloudFormation stack below is
> ready but has NOT been applied. Run through this README when you are ready to
> go live.

The default/crawlable currency for all these surfaces is **ZAR** (South Africa).
Do not change that when deploying.

---

## Topology

A single CloudFront distribution fronts the whole domain:

| Request path      | Serves from                       | Notes                                             |
|-------------------|-----------------------------------|---------------------------------------------------|
| `/app/*`          | QuoteFramework S3 bucket          | Customer quote calculator (React/Vite SPA)        |
| `/dispatch/*`     | Quote DispatchHub S3 bucket       | Provider dashboard (React/Vite SPA)               |
| everything else   | Dynadot marketing site (custom origin) | Root + `/sandton`, `/midrand`, … geo pages     |

DNS at Dynadot CNAMEs `fastmove.click` (and `www.fastmove.click`) to the
CloudFront distribution name.

---

## Prerequisites

- **AWS CLI 2.32.0+** and **short-term credentials**. From a shell run:

  ```
  aws login
  ```

  (Auto-rotating credentials; valid ~12h. Non-interactive/browser-less:
  `aws login --remote`.)

- **ACM certificate** in **us-east-1** for `fastmove.click` / `www.fastmove.click`
  (CloudFront requires the certificate in `us-east-1` regardless of bucket region).

---

## 1. Build each SPA with the correct base path

Each Vite SPA must be built so its asset URLs resolve under its path prefix.
Set the Vite `base` per app, rebuild, then upload the `dist/` to the bucket key
prefix matching the path.

- **QuoteFramework** → `base: "/app/"`, upload to S3 key prefix `app/`.
- **Quote DispatchHub** → `base: "/dispatch/"`, upload to S3 key prefix
  `dispatch/`.

In `vite.config.ts` for each app set:

```ts
export default defineConfig({
  base: "/app/", // QuoteFramework  |  "/dispatch/" for DispatchHub
  // ...
});
```

Then:

```powershell
npm install
npm run build          # outputs dist/
```

`dist/index.html` and `dist/assets/*` will reference `/app/assets/...` etc.

---

## 2. Deploy the CloudFormation stack

```powershell
aws cloudformation deploy `
  --stack-name fastmove-static `
  --template-file deploy/cloudformation/fastmove-static-hosting.yaml `
  --parameter-overrides `
      QuoteBucketName=fastmove-quoteframework `
      DispatchBucketName=fastmove-dispatchhub `
      DynadotOriginDomain=fastmove.click `
      CertificateArn=arn:aws:acm:us-east-1:000000000000:certificate/xxxx `
  --capabilities CAPABILITY_IAM
```

Capture the CloudFront distribution domain name from the stack outputs
(`CloudFrontDomainName`), e.g. `d1234.cloudfront.net`.

---

## 3. Upload the static builds

```powershell
# QuoteFramework -> bucket key prefix app/
aws s3 sync "QuoteFramework\dist" "s3://fastmove-quoteframework/app" --delete

# Quote DispatchHub -> bucket key prefix dispatch/
aws s3 sync "Quote DispatchHub\dist" "s3://fastmove-dispatchhub/dispatch" --delete
```

CloudFront reads the buckets via **Origin Access Control (OAC)** — the buckets
stay private.

---

## 4. DNS at Dynadot

Create **CNAME** records pointing `fastmove.click` and `www.fastmove.click` at the
CloudFront distribution name (`d1234.cloudfront.net`).

After propagation the deployment is live:
- `https://fastmove.click/app` → QuoteFramework
- `https://fastmove.click/dispatch` → DispatchHub
- `https://fastmove.click/` and `/sandton`, `/midrand`, … → Dynadot marketing pages

> The marketing site's "Get a Quote" buttons (`BOOK_URL` = `https://fastmove.click`)
> and the geo pages' embedded calculator (`APP_URL` =
> `https://fastmove.click/app`) point at these paths and will work once DNS is live.

---

## 5. Validate

```
aws cloudfront list-distributions --query "DistributionList.Items[?Id=='<id>'].Status"
aws s3 ls "s3://fastmove-quoteframework/app"
```

Open `https://fastmove.click/app` and `https://fastmove.click/dispatch` in a
browser and confirm the SPAs load (correct assets, no 403/404).

---

## Update / rollback

- Redeploy a new SPA build by re-running **Step 1** (`npm run build`) and
  **Step 3** (`aws s3 sync --delete`).
- Update infra: re-run the `aws cloudformation deploy` in Step 2 after editing
  the template.
- Rollback / teardown:

  ```
  aws cloudformation delete-stack --stack-name fastmove-static
  ```

  Then remove the Dynadot CNAME to restore original DNS.

---

## Files

- `deploy/cloudformation/fastmove-static-hosting.yaml` — CloudFormation stack
- This runbook
