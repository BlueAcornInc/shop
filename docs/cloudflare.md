# Cloudflare

`blueacornici.shop` and its subdomains are served by one worker, `shop-edge`, in
the Blue Acorn DevOps Cloudflare account. Source, config and tests are in
[`tools/edge/`](../tools/edge/).

Each subdomain maps to an EDS origin through a `SHOP_<LABEL>_ORIGIN` var in
`tools/edge/wrangler.toml` (the apex is `ROOT`; `yotpo` becomes `YOTPO`).
Subdomains without a var return 404, so that list is also the list of sites
registered on the domain. Crown uses `SHOP_CROWN_AUTH = "adobe"`. Its front door redirects each visitor to the matching protected Adobe URL and carries the path and query through.

The EDS origins require site authentication (see
[Authentication.md](./Authentication.md)). The worker sends each site's token
from the `AEM_TOKEN_<SITE>` secret (`AEM_TOKEN_SHOP` for `*--shop--*`). Staging
is the branch's `.aem.page` preview behind the Sidekick login, not a `.shop`
host.

Basic auth is also available per label (`SHOP_<LABEL>_AUTH = "basic"`, checked
against the `BASIC_AUTH` secret) but nothing uses it now.

To add a storefront: add its var, add a proxied `AAAA 100::` DNS record (or rely
on the wildcard), deploy, and add the host to the EDS site's CDN config so
publishes purge the cache.

```bash
cd tools/edge
node --test worker.test.mjs
npx wrangler deploy
```

## Deploy through GitHub

Under **Actions → Shop front door → Run workflow**, select **main**. Choose **validate** to run the Worker tests and package a dry run. Choose **deploy** to run the same checks, publish `shop-edge` and verify the Crown product redirect. GitHub users with repository write access can run the workflow. Production deploys use the `shop-edge-production` environment, restricted to `main`.

A repository administrator sets two environment secrets under **Settings → Environments → shop-edge-production**:

| Name | Value |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID from the Blue Acorn DevOps dashboard. |
| `CLOUDFLARE_API_TOKEN` | An account-owned token in Blue Acorn DevOps. Assign the **Workers → Editor** role to the existing **shop-edge** Worker. Grant **Zone · Read** and **Workers Routes · Edit** for `blueacornici.shop`. |

Use the [Cloudflare account-token page](https://dash.cloudflare.com/?to=/:account/api-tokens). If the zone is visible but Cloudflare returns 403 for the Worker’s deployments, check the resource selection for the token’s Workers role. [Cloudflare Workers roles and scopes](https://developers.cloudflare.com/workers/authorization/workers/). For rotation, create the replacement, update the GitHub environment secret, run **deploy**, verify the hostname, then revoke the previous token. The Worker retains its existing runtime secrets.
