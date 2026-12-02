# Cloudflare

`blueacornici.shop` and its subdomains are served by one worker, `shop-edge`, in
the Blue Acorn DevOps Cloudflare account. Source, config and tests are in
[`tools/edge/`](../tools/edge/).

## Manage a subdomain

In **Actions → Shop front door → Run workflow**, select **main** and fill out the form:

| Field | Add or update Crown | Remove Crown |
| --- | --- | --- |
| Subdomain for blueacornici.shop | `crown` | `crown` |
| Origin URL | `https://crown--scg-crown--blueacorninc.aem.live/` | Leave blank |
| Remove subdomain | Unchecked | Checked |

Run the workflow. An add or update redirects the selected hostname to the Adobe origin, preserving the path, query and Adobe sign-in. Removal makes the hostname return 404. Repeat an add to restore it. The job checks the selected hostname and records the result in the run summary. Pull requests run only tests and packaging.

Maintainers need GitHub write access. The job uses GitHub environment secrets. Wildcard DNS and the existing Worker route cover subdomains. The apex and the separately routed `apps` and `staging` hosts are managed outside this form.

Each manual mapping is stored in its own `FRONT_DOOR_<LABEL>` Worker binding. A removed label is marked `removed` so an older static mapping cannot become active again. `keep_vars = true` preserves those bindings across deployments. For labels that have never been managed through the form, the static `SHOP_<LABEL>_ORIGIN` configuration still applies, including existing proxy and Basic auth settings.

## Set up the GitHub environment

A repository administrator sets two environment secrets under **Settings → Environments → shop-edge-production**:

| Name | Value |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID from the Blue Acorn DevOps dashboard. |
| `CLOUDFLARE_API_TOKEN` | An account-owned token in Blue Acorn DevOps. Assign the **Workers → Editor** role to the existing **shop-edge** Worker. Grant **Zone · Read** and **Workers Routes · Edit** for `blueacornici.shop`. |

Use the [Cloudflare account-token page](https://dash.cloudflare.com/?to=/:account/api-tokens). If the zone is visible but Cloudflare returns 403 for the Worker’s deployments, check the resource selection for the token’s Workers role. [Cloudflare Workers roles and scopes](https://developers.cloudflare.com/workers/authorization/workers/). For rotation, create the replacement, update the GitHub environment secret, rerun the form with an existing subdomain and its origin, verify the hostname, then revoke the previous token. The Worker retains its existing runtime secrets.
