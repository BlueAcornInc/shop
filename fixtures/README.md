# Shop sandbox catalog

The Summit Shop pilot contains three simple SKUs from the early-access catalog. ADB154 is the $5 insulated tote. ADB169 is the $20 Pride at Adobe t-shirt. ADB102 is the $2.95 Gift Packaging SKU. Their names, prices, URL keys and JPEGs come from the source catalog. Each starts with 25 units of synthetic demo stock. The fixture controls the absolute on-hand quantity at its configured source.

Sandbox 1 has a dedicated website `shop_demo`, store `shop_demo_store`, view `shop_demo_us` and category root `Summit Shop Demo Catalog`. The early-access storefront still uses its original mesh. Import and storefront cutover are independent.

## Run from the repo root

Install `uv` and `curl`. Provide a current Adobe IMS access token through `COMMERCE_ACCESS_TOKEN`. For automation, inject `COMMERCE_IMS_CLIENT_ID`, `COMMERCE_IMS_CLIENT_SECRET` and `COMMERCE_IMS_SCOPE` from the credential's secret store. Use the scope string issued for that Adobe Developer Console OAuth Server-to-Server credential. Its Commerce role in Sandbox 1 needs store configuration, catalog, import, media and inventory access. [Adobe Commerce REST authentication](https://developer.adobe.com/commerce/webapi/rest/authentication/)

```sh
catalog=fixtures/catalogs/summit-shop/catalog.yaml
target=fixtures/targets/shop-sandbox1.yaml
uv run tools/fixtures/catalog.py plan "$catalog" --target "$target"
uv run tools/fixtures/catalog.py apply "$catalog" --target "$target"
uv run tools/fixtures/catalog.py verify "$catalog" --target "$target"
```

`plan` reads the whole fixture and prints pending operations. `apply` plans again, writes changes and reads the target back. `verify` returns 0 on a match, 1 on drift and 2 on an API or configuration error. Run one writer per fixture at a time. After an interrupted run, repeat `plan` to see what succeeded, then `apply`.

| Fixture data | REST operation |
| --- | --- |
| Product, price, website and category path | `POST /V1/import/json`, entity `catalog_product`, append behavior, one changed SKU per request |
| On-hand quantity and stock status | `POST /V1/inventory/source-items` for the selected SKU and source |
| Primary product image | Upload bundled JPEG bytes through `POST /V1/products/{sku}/media`. Use `PUT` to repair roles on a matching entry. |

Preflight resolves the website, store, active view, currency, category root and inventory source. Existing SKUs must belong exclusively to that website. The importer stops on shared SKUs and conflicting primary images before writing any SKU. It leaves unlisted products and unrelated gallery entries alone. Existing photos seeded under the fixture filename are recognized by filename. New uploads include a content digest in the filename. To replace an existing primary image, review its gallery assignment first. [Adobe JSON Import API](https://developer.adobe.com/commerce/webapi/rest/modules/import/)

## Add a demo

Copy the catalog directory, edit its YAML and put each SKU's JPEG in its adjacent `media/` directory. Choose distinct SKUs when working across websites in the same tenant. Category paths are relative to the target root. This importer supports simple products; configurable products need separate attribute and variant fixtures.

Run the regression suite with `uv run --with PyYAML==6.0.3 python -m unittest discover -s tools/fixtures -v`. It exercises create, no-op replay, failure recovery and collisions with an in-memory API.

## Pilot handoff

On December 2, 2026, the native Admin import created both products. Shop-scoped GraphQL subsequently returned both in stock at their fixture prices. A guest cart accepted one of each with zero user errors. The same SKU lookup in the Crown view returned only Crown's pallet jack when queried alongside the two Shop SKUs. Both bundled JPEGs were uploaded in Commerce Admin. The shirt save was confirmed by reopening its gallery and checking the Base, Small and Thumbnail roles. Both image URLs returned a JPEG from the Commerce media host.

The SummitShop workspace now has an Adobe Commerce OAuth Server-to-Server credential. A live REST plan, apply and verify all reported zero changes against Sandbox 1. The pilot was already in sync, so that run made no writes. Shop's storefront API also returned both indexed image URLs. [Adobe Developer Console workspace](https://developer.adobe.com/console/projects/35582/4566206088345492307/workspaces/4566206088345861673/details)

API Mesh is attached to the workspace with an API key scoped to the planned Shop preview and local development. Deploying and testing the new gateway is tracked in the migration issue. [Shop migration issue](https://github.com/BlueAcornInc/shop/issues/9)

A subsequent live REST apply created ADB102, set its demo stock and uploaded its bundled image. A repeat plan reported zero changes.

## Deploy the Summit Shop Mesh

Edit `mesh/summit-sandbox1.json` through a pull request. In GitHub Actions, run **Deploy Summit Shop Sandbox Mesh** from `main`. Choose **create** for the first deployment and **update** thereafter. The workflow always targets the SummitShop workspace and uses its `summit-mesh` GitHub environment. The existing Shop storefront keeps its current endpoint until the new gateway passes preview checks.
