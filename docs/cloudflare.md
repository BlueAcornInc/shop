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

For a standard mapping, an add or update redirects the hostname to Adobe and preserves the path and query. Removing the mapping makes the Worker return 404. Repeat an add to restore it. Crown uses [reviewer sign-in](#crown-reviewer-sign-in), so Cloudflare challenges anonymous visitors before the Worker sees the request, even after removal. The workflow records which response it observed. Verify changes to Crown in a signed-in session. Pull requests run only tests and packaging.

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

Open [Build My Truck](https://crown.blueacornici.shop/build-my-truck) on a phone, tablet or computer. Enter your approved work email, then enter the one-time PIN from Cloudflare. The browser returns to the requested storefront page on `crown.blueacornici.shop`. A reviewer session lasts eight hours. Reviewers only need a browser and access to their mailbox. Authors use Sidekick at [Crown preview](https://crown--scg-crown--blueacorninc.aem.page/). Commerce Admin has separate permissions.

Signed-in reviewers can submit a rental or configured quote from the branded storefront without a second code. The Worker forwards the request to the Production App Builder action using its server-side secret `CROWN_QUOTE_SUBMIT_CODE`. Open **Prototype tools → Quote Requests** from the same storefront to find the receipt in Production. Submissions from the Adobe preview go to Stage and appear in Sandbox 1.


### Add or remove a reviewer

In the **Blue Acorn DevOps** Cloudflare account, open **Zero Trust → Access controls → Policies → Crown sandbox reviewers**. The **Crown storefront review** application uses this policy for all paths on the Crown hostname.

- **Add someone.** Under the **Allow** policy’s **Include → Emails** rule, add their exact work address and save. Share the branded storefront URL. The list includes individual addresses at `blueacornici.com` and `groupinfosys.com`. For a future Crane reviewer, add their individual `@crane.com` address the same way. An **Emails ending in** rule would grant eligibility to the entire domain.
- **Remove someone.** Remove all their listed addresses and save. Revoke their active Access session if access needs to end immediately.
- **Verify.** Open the branded link in a private browser, sign in with an approved address and load Build My Truck. The address bar should still show `crown.blueacornici.shop`. An anonymous redirect to Cloudflare confirms only that the login gate is active.

Reviewer changes take effect through Cloudflare policy. Use the [Shop front door workflow](https://github.com/BlueAcornInc/shop/actions/workflows/shop-edge.yml) when changing the storefront destination.

### How the request reaches Adobe

Cloudflare Access checks the email policy. The `shop-edge` Worker checks the authenticated application audience against `CROWN_ACCESS_AUD` and requires an email identity. It fetches the published Crown page using the server-side `AEM_TOKEN_SCG_CROWN` credential and returns the page under the branded hostname with private, no-store cache headers. Browser cookies and reviewer credentials stay off the Adobe origin request.

### One-time setup for the Access administrator

1. Enable Zero Trust in the **Blue Acorn DevOps** account. Add the **One-time PIN** identity provider.
2. Create a self-hosted Access application for exactly `crown.blueacornici.shop`, all paths. Create an **Allow** policy with individual **Emails** entries for Doug Hatcher, Tera Simon, Patrick Johns, Tyler Craft, Gary Howell and Scott Schermer. Use their confirmed work addresses, including Gary’s groupinfosys.com address. Select the PIN provider, use an eight-hour session, and leave Bypass and domain-wide policies off.
3. Deploy the reviewer-capable Worker using the existing Shop front door workflow. In the production Worker settings, set `CROWN_ACCESS_AUD` to that Access application's audience tag. Keep the existing encrypted `AEM_TOKEN_SCG_CROWN`.
4. Open the branded product link in a private browser on iOS. Verify the email challenge, complete it with an allowed address, then open the WP 3200, change fork length and open the cart. Confirm the address bar stays branded. Open the direct Adobe preview separately to test Sidekick. Anonymous workflow checks only confirm the Access challenge. Verify any add, change or removal behind that challenge in an authenticated session.
5. To restore Adobe redirect mode, remove the Worker audience variable first, confirm an authorized visit redirects to Adobe, then remove the Crown-specific Access application if appropriate.

[Cloudflare hostname protection and Worker identity](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) · [One-time PIN setup](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/)
