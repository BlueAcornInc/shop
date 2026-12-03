"""Regression tests for Shop fixture imports; run with uv as described in fixtures/README.md."""
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
import unittest
from urllib.parse import parse_qs

import yaml

from catalog import load_catalog, plan, product_changes, run

ROOT = Path(__file__).resolve().parents[2] / "fixtures"


class Sandbox:
    def __init__(self):
        self.products = {}
        self.stock = {}
        self.photos = {}
        self.writes = []
        self.fail_photo_once = False

    def call(self, method, path, body=None, **kwargs):
        sku = path.split("/")[1] if path.startswith("products/") else None
        if method == "GET":
            if path == "store/websites":
                return [dict(code="shop_demo", id=3)]
            if path == "store/storeGroups":
                return [dict(code="shop_demo_store", website_id=3, id=3, root_category_id=4)]
            if path == "store/storeViews":
                return [dict(code="shop_demo_us", website_id=3, store_group_id=3, is_active=True)]
            if path == "store/storeConfigs?storeCodes%5B%5D=shop_demo_us":
                return [dict(code="shop_demo_us", base_currency_code="USD")]
            if path == "categories?rootCategoryId=4":
                return dict(name="Summit Shop Demo Catalog", id=4, children_data=[
                    dict(name="All", id=8, children_data=[]),
                    dict(name="Bags", id=5, children_data=[]), dict(name="Apparel", id=6, children_data=[
                        dict(name="Shirts", id=7, children_data=[])])])
            if path == "inventory/sources/default":
                return dict(enabled=True)
            if path.startswith("inventory/source-items?"):
                key = parse_qs(path.split("?")[1])["searchCriteria[filter_groups][0][filters][0][value]"][0]
                return dict(items=[self.stock[key]] if key in self.stock else [])
            if sku:
                return self.photos.get(sku, []) if path.endswith("/media") else self.products.get(sku)
        elif method == "POST":
            self.writes.append(path)
            if path == "import/json":
                source = body["source"]
                assert source["behavior"] == "append" and source["allowed_error_count"] == "0"
                row, = source["items"]
                assert row["product_websites"] == ["shop_demo"]
                self.products[row["sku"]] = dict(sku=row["sku"], type_id="simple", name=row["name"],
                    price=row["price"], status=1, visibility=4, custom_attributes=[
                        dict(attribute_code="url_key", value=row["url_key"])], extension_attributes=dict(
                        website_ids=[3], category_links=[dict(category_id={"ADB154": 5, "ADB169": 7, "ADB102": 8}[row["sku"]])]))
                return ["Entities Processed: 1"]
            if path == "inventory/source-items":
                item, = body["sourceItems"]
                self.stock[item["sku"]] = item
                return []
            if path.endswith("/media"):
                if self.fail_photo_once:
                    self.fail_photo_once = False
                    raise ValueError("simulated media failure")
                entry = dict(body["entry"])
                entry.update(id=1, file="/a/d/" + entry.pop("content")["name"])
                self.photos[sku] = [entry]
                return 1
        raise AssertionError((method, path))


class FixtureTest(unittest.TestCase):
    def setUp(self):
        self.api = Sandbox()
        self.target = yaml.safe_load((ROOT / "targets/shop-sandbox1.yaml").read_text())
        self.products = load_catalog(ROOT / "catalogs/summit-shop/catalog.yaml", self.target)

    def execute(self, mode):
        with redirect_stdout(StringIO()):
            return run(self.api, self.products, self.target, mode)

    def test_create_apply_verify_replay(self):
        self.assertEqual(self.execute("verify"), 1)
        self.assertFalse(self.api.writes)
        self.execute("apply")
        self.assertEqual(len(self.api.writes), 9)
        self.assertEqual(self.execute("verify"), 0)
        self.execute("apply")
        self.assertEqual(len(self.api.writes), 9)

    def test_multiple_category_paths_are_sent_for_a_new_product(self):
        product = dict(self.products[0], categories=["All", "Bags"],
                       description="<ul><li>Example specification</li></ul>")
        catalog_step, *_ = plan(self.api, [product], self.target)
        row, = catalog_step[-1]["source"]["items"]
        self.assertEqual(row["categories"], ["Summit Shop Demo Catalog/All", "Summit Shop Demo Catalog/Bags"])
        self.assertEqual(row["description"], product["description"])

    def test_product_source_is_sent_and_reconciled(self):
        product = dict(self.products[0], source="https://example.com/product")
        self.execute("apply")
        current = self.api.products[product["sku"]]
        categories = {product["categories"][0]: "5"}
        changed = product_changes(current, product, self.target, 3, categories)
        self.assertEqual(changed, {"sku": product["sku"], "original_product_url": product["source"]})
        current["custom_attributes"].append(dict(
            attribute_code="original_product_url", value=product["source"]))
        self.assertEqual(product_changes(current, product, self.target, 3, categories), {})

    def test_preflight_rejects_later_shared_sku_before_writing(self):
        self.api.products["ADB169"] = dict(sku="ADB169", type_id="simple", extension_attributes=dict(website_ids=[2, 3]))
        with self.assertRaisesRegex(ValueError, "ownership"):
            self.execute("apply")
        self.assertFalse(self.api.writes)

    def test_partial_write_can_resume(self):
        self.api.fail_photo_once = True
        with self.assertRaisesRegex(ValueError, "media failure"):
            self.execute("apply")
        self.execute("apply")
        self.assertEqual(self.api.writes.count("import/json"), 3)
        self.assertEqual(self.execute("verify"), 0)

    def test_conflicting_photo_requires_review(self):
        self.execute("apply")
        self.api.photos["ADB169"][0]["file"] = "/hand-curated.jpg"
        with self.assertRaisesRegex(ValueError, "another image"):
            self.execute("apply")
        self.assertEqual(len(self.api.writes), 9)


if __name__ == "__main__":
    unittest.main()
