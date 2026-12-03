# /// script
# requires-python = ">=3.10"
# dependencies = ["PyYAML==6.0.3"]
# ///
"""Reconcile simple-product fixtures into Adobe Commerce Sandbox 1."""
import argparse
import base64
import hashlib
from html import escape
import json
import math
import os
from pathlib import Path
import re
import subprocess
from tempfile import NamedTemporaryFile
from urllib.parse import quote, urlencode, urlsplit

import yaml


class Commerce:
    def __init__(self, tenant, token):
        if not re.fullmatch(r"[A-Za-z0-9]+", tenant) or not re.fullmatch(r"[A-Za-z0-9._~+/=-]+", token):
            raise ValueError("Expected a sandbox tenant and an IMS access token")
        self.base = f"https://na1-sandbox.api.commerce.adobe.com/{tenant}"
        self.token = token

    def call(self, method, path, body=None, *, missing_ok=False):
        # Private header file keeps bearer out of argv and shell history.
        with NamedTemporaryFile(mode="w") as auth:
            auth.write("Authorization: Bearer " + self.token + "\n")
            auth.flush()
            command = ["curl", "-q", "--silent", "--show-error", "--globoff",
                       "--max-time", "60", "--request", method, "--header", "@" + auth.name,
                       "--header", "Store: all", "--header", "Content-Type: application/json",
                       "--write-out", "\n%{http_code}"]
            if body is not None:
                command += ["--data-binary", "@-"]
            response = subprocess.run(command + [self.base + "/V1/" + path],
                                      input=json.dumps(body) if body is not None else None,
                                      text=True, capture_output=True, check=True)
        raw, status = response.stdout.rsplit("\n", 1)
        if status == "404" and missing_ok:
            return None
        if not status.startswith("2"):
            raise ValueError(f"{method} {path.split('?')[0]} returned HTTP {status}")
        return json.loads(raw)


def exactly_one(items, **match):
    matches = [item for item in items if all(str(item.get(k)) == str(v) for k, v in match.items())]
    if len(matches) != 1:
        raise ValueError(f"Expected one match for {match}, found {len(matches)}")
    return matches[0]


def load_catalog(path, target):
    catalog = yaml.safe_load(path.read_text())
    if catalog["version"] != 1 or catalog["currency"] != target["currency"]:
        raise ValueError("Unsupported catalog version or mismatched currency")
    products = catalog["products"]
    seen = set()
    for p in products:
        sku = p["sku"]
        if not re.fullmatch(r"[A-Za-z0-9_-]+", sku) or sku.lower() in seen or p["type"] != "simple":
            raise ValueError(f"Duplicate/invalid SKU or unsupported product type: {sku}")
        seen.add(sku.lower())
        if not p["name"].strip() or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", p["url_key"]):
            raise ValueError(f"{sku}: invalid product name or URL key")
        paths = p.get("categories")
        if paths is None:
            paths = [p.get("category")]
        if (not isinstance(paths, list) or not paths
                or any(not isinstance(path, str)
                       or any(not segment.strip() or "," in segment for segment in path.split("/"))
                       for path in paths)
                or len(paths) != len(set(paths))):
            raise ValueError(f"{sku}: invalid or duplicate category path")
        p["categories"] = paths
        facts = p.get("specifications", [])
        if not isinstance(facts, list) or any(not isinstance(fact, str) or not fact.strip() for fact in facts):
            raise ValueError(f"{sku}: invalid product specifications")
        if facts:
            p["description"] = "<ul>" + "".join(f"<li>{escape(fact)}</li>" for fact in facts) + "</ul>"
        if "source" in p:
            source = urlsplit(p["source"]) if isinstance(p["source"], str) else None
            if source is None or source.scheme != "https" or not source.hostname or source.username:
                raise ValueError(f"{sku}: expected an HTTPS product source URL")
        for key in ("quantity", "price"):
            value = p[key]
            if type(value) not in (int, float) or not math.isfinite(value) or value < 0:
                raise ValueError(f"{sku}: invalid {key}")
        if not re.fullmatch(r"[a-zA-Z0-9_-]+\.jpg", p["image"]):
            raise ValueError(f"{sku}: expected a JPEG filename")
        p["asset"] = path.parent / "media" / p["image"]
        if p["asset"].read_bytes()[:3] != b"\xff\xd8\xff":
            raise ValueError(f"{sku}: missing JPEG data")
    return products


def category_paths(node, prefix="", result=None):
    if result is None:
        result = {}
    for child in node["children_data"]:
        path = prefix + child["name"]
        if path in result:
            raise ValueError(f"Ambiguous category path {path}")
        result[path] = str(child["id"])
        category_paths(child, path + "/", result)
    return result


def resolve_target(api, target):
    site = exactly_one(api.call("GET", "store/websites"), code=target["website"])
    group = exactly_one(api.call("GET", "store/storeGroups"), code=target["store"], website_id=site["id"])
    view = exactly_one(api.call("GET", "store/storeViews"), code=target["view"], website_id=site["id"],
                store_group_id=group["id"])
    if not int(view["is_active"]):
        raise ValueError("Store view is disabled")
    config = exactly_one(api.call("GET", "store/storeConfigs?" + urlencode({"storeCodes[]": target["view"]})),
                         code=target["view"])
    if config["base_currency_code"] != target["currency"]:
        raise ValueError("Target base currency differs from fixture")
    root = api.call("GET", "categories?rootCategoryId=" + str(int(group["root_category_id"])))
    if root["name"] != target["root_category"] or int(root["id"]) != int(group["root_category_id"]):
        raise ValueError("Unexpected catalog root")
    source = api.call("GET", "inventory/sources/" + quote(target["inventory_source"], safe=""))
    if not source["enabled"]:
        raise ValueError("Inventory source is disabled")
    return int(site["id"]), category_paths(root)


def fields(p, target):
    result = dict(sku=p["sku"], attribute_set_code="Default", product_type="simple",
                product_websites=[target["website"]], name=p["name"], price=p["price"],
                url_key=p["url_key"], product_online=1, visibility="Catalog, Search",
                categories=[target["root_category"] + "/" + path for path in p["categories"]])
    if "description" in p:
        result["description"] = p["description"]
    if "source" in p:
        result["original_product_url"] = p["source"]
    return result


def product_changes(current, p, target, site, categories):
    desired = fields(p, target)
    if current is None:
        return desired
    ext = current.get("extension_attributes", {})
    if (current["sku"] != p["sku"] or current["type_id"] != "simple"
            or {int(i) for i in ext.get("website_ids", [])} != {site}):
        raise ValueError(f"{p['sku']} exists outside exclusive target ownership or has another type")
    attrs = {a["attribute_code"]: a.get("value") for a in current["custom_attributes"]}
    values = dict(name=current["name"], price=float(current["price"]), url_key=attrs.get("url_key"),
                  product_online=int(current["status"]),
                  visibility="Catalog, Search" if int(current["visibility"]) == 4 else None)
    for key in ("description", "original_product_url"):
        if key in desired:
            values[key] = attrs.get(key)
    changed = {key: desired[key] for key, old in values.items() if old != desired[key]}
    linked = {str(i["category_id"]) for i in ext.get("category_links", [])}
    missing_paths = [path for path in p["categories"] if categories.get(path) not in linked]
    if missing_paths:
        changed["categories"] = [target["root_category"] + "/" + path for path in missing_paths]
    return {"sku": p["sku"], **changed} if changed else {}


ROLES = {"image", "thumbnail", "small_image"}


def media_action(entries, p):
    data = p["asset"].read_bytes()
    # Content-address the uploaded file; keep the public alt text human-readable.
    digest = hashlib.sha256(data).hexdigest()[:16]
    filename = f"{Path(p['image']).stem}-{digest}.jpg"
    names = {filename, p["image"]}  # Also recognize the manually seeded original.
    matches = [e for e in entries if Path(e.get("file", "")).name in names]
    if len(matches) > 1:
        raise ValueError(f"{p['sku']}: ambiguous fixture images")
    entry = matches[0] if matches else {}
    if any(ROLES.intersection(e.get("types", [])) for e in entries if e != entry):
        raise ValueError(f"{p['sku']}: another image owns a fixture role")
    if entry and ROLES.issubset(entry["types"]) and not entry["disabled"]:
        return None
    if entry:
        return {"id": entry["id"], "media_type": "image", "label": entry.get("label"),
                "position": entry["position"], "disabled": False, "file": entry["file"],
                "types": sorted(ROLES.union(entry["types"]))}
    return {"media_type": "image", "label": p["name"], "position": 1, "disabled": False,
            "types": sorted(ROLES), "content": {"name": filename, "type": "image/jpeg",
            "base64_encoded_data": base64.b64encode(data).decode("ascii")}}


def plan(api, products, target):
    site, categories = resolve_target(api, target)
    steps = []
    for p in products:
        sku = p["sku"]
        path = "products/" + quote(sku, safe="")
        current = api.call("GET", path, missing_ok=True)
        row = product_changes(current, p, target, site, categories)
        if row:
            source = dict(entity="catalog_product", behavior="append", allowed_error_count="0",
                          validation_strategy="validation-stop-on-errors", items=[row])
            steps.append((sku, "catalog", "POST", "import/json", {"source": source}))
        filters = {"searchCriteria[filter_groups][0][filters][0][field]": "sku",
                   "searchCriteria[filter_groups][0][filters][0][value]": sku,
                   "searchCriteria[filter_groups][0][filters][0][condition_type]": "eq"}
        items = api.call("GET", "inventory/source-items?" + urlencode(filters))["items"]
        source_code = target["inventory_source"]
        existing = next((i for i in items if i["source_code"] == source_code and i["sku"] == sku), None)
        stock = dict(sku=sku, source_code=source_code, quantity=p["quantity"], status=int(p["quantity"] > 0))
        if not existing or float(existing["quantity"]) != stock["quantity"] or int(existing["status"]) != stock["status"]:
            steps.append((sku, "inventory", "POST", "inventory/source-items", {"sourceItems": [stock]}))
        media = media_action(api.call("GET", path + "/media") if current else [], p)
        if media:
            method = "PUT" if "id" in media else "POST"
            endpoint = path + "/media" + ("/" + str(media["id"]) if "id" in media else "")
            steps.append((sku, "photo", method, endpoint, {"entry": media}))
    return steps


def run(api, products, target, mode):
    steps = plan(api, products, target)
    for sku, task, method, path, _ in steps:
        print(f"{sku}  {task:10} {method} /V1/{path}")
    print(f"{len(steps)} change(s)")
    if mode == "apply":
        for sku, task, method, path, body in steps:
            result = api.call(method, path, body)
            if task == "catalog" and not (isinstance(result, list) and
                    any(re.fullmatch(r"Entities Processed:\s*1", str(line), re.I) for line in result)):
                raise ValueError(f"{sku}: unexpected import result {str(result)[:400]}. Re-plan before retry.")
        if steps and plan(api, products, target):
            raise ValueError("Post-apply read-back differs. Run plan for details.")
        print("Verified catalog, inventory and photo assignments.")
    return 1 if mode == "verify" and steps else 0


def access_token():
    token = os.environ.get("COMMERCE_ACCESS_TOKEN")
    if token:
        return token
    credentials = {key: os.environ.get("COMMERCE_IMS_" + key.upper())
                   for key in ("client_id", "client_secret", "scope")}
    if not all(credentials.values()):
        raise ValueError("Configure COMMERCE_ACCESS_TOKEN or Commerce IMS service credentials; see fixtures/README.md.")
    result = subprocess.run(["curl", "-q", "--silent", "--show-error", "--fail", "--max-time", "30",
                             "--data-binary", "@-", "https://ims-na1.adobelogin.com/ims/token/v3"],
                            input=urlencode({"grant_type": "client_credentials", **credentials}),
                            text=True, capture_output=True, check=True)
    return json.loads(result.stdout)["access_token"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["plan", "apply", "verify"])
    parser.add_argument("catalog", type=Path)
    parser.add_argument("--target", required=True, type=Path)
    args = parser.parse_args()
    target = yaml.safe_load(args.target.read_text())
    products = load_catalog(args.catalog, target)
    print(f"{target['tenant']} / {target['website']} / {target['view']} — {len(products)} SKUs")
    try:
        return run(Commerce(target["tenant"], access_token()), products, target, args.mode)
    except (ValueError, KeyError, OSError, subprocess.CalledProcessError) as err:
        parser.exit(2, f"{err}\n")


if __name__ == "__main__":
    raise SystemExit(main())
