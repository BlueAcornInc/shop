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

## Crown reviewer sign-in

The default Crown front door redirects to Adobe for Sidekick sign-in. The optional reviewer mode keeps the storefront and its asset requests on [crown.blueacornici.shop](https://crown.blueacornici.shop/). Reviewers open the same URL on a phone or computer, enter an approved work email, and enter the code Cloudflare sends. Authors continue using [Crown preview](https://crown--scg-crown--blueacorninc.aem.page/) and [published Crown](https://crown--scg-crown--blueacorninc.aem.live/) with Sidekick. Commerce Admin has its own permissions.

### One-time setup for the Access administrator

1. Enable Zero Trust in the **Blue Acorn DevOps** account. Add the **One-time PIN** identity provider.
2. Create a self-hosted Access application for exactly `crown.blueacornici.shop`, all paths. Create an **Allow** policy with individual **Emails** entries for Doug Hatcher, Tera Simon, Patrick Johns, Tyler Craft, Gary Howell and Scott Schermer. Use their confirmed work addresses, including Gary’s groupinfosys.com address. Select the PIN provider, use an eight-hour session, and leave Bypass and domain-wide policies off.
3. Deploy the reviewer-capable Worker using the existing Shop front door workflow. In the production Worker settings, set `CROWN_ACCESS_AUD` to that Access application's audience tag. Keep the existing encrypted `AEM_TOKEN_SCG_CROWN`. Cloudflare validates the login before invoking the Worker. The Worker checks the authenticated app audience and email, then reads published content with the site token. Visitor cookies and credentials stay off the origin request.
4. Open the branded product link in a private browser on iOS. Verify the email challenge, complete it with an allowed address, then open the WP 3200, change fork length and open the cart. Confirm the address bar stays branded. Open the direct Adobe preview separately to test Sidekick. Anonymous workflow checks only confirm the Access challenge. Verify any add, change or removal behind that challenge in an authenticated session.
5. To revoke one reviewer, remove their email from the policy and revoke their active Access session. To restore Adobe redirect mode, remove the Worker audience variable first, confirm an authorized visit redirects to Adobe, then remove the Crown-specific Access application if appropriate.

[Cloudflare hostname protection and Worker identity](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) · [One-time PIN setup](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/)
