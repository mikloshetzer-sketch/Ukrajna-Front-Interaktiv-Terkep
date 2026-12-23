#!/usr/bin/env python3
"""Build a historical, non-geographic organizational registry from reviewed sources."""
import argparse
import calendar
import hashlib
import json
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

DEFAULT_INPUT = Path("data/unit_registry_historical_input.json")
DEFAULT_OUTPUT = Path("data/unit_registry_historical.json")
MIN_HISTORY_DAYS = 365
BATCH_FIELDS = {
    "batch_id", "covered_month", "published_on", "record_kind", "source_name",
    "author", "source_title", "source_url", "license", "license_url", "adaptation", "items"
}
ITEM_FIELDS = {"record_id", "side", "designation_hu", "service", "unit_type"}
SERVICES = {
    "air_assault_forces", "ground_forces", "naval_forces", "air_force",
    "national_guard", "police", "border_guard", "territorial_defense",
    "volunteer_army", "other"
}
TYPES = {"brigade", "battalion", "artillery_unit", "regiment", "division", "command", "legion", "detachment", "other"}


def require_text(row, key):
    value = row.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"Missing/invalid {key}")
    return value.strip()


def build_registry(payload, as_of=None):
    as_of = as_of or date.today()
    if not isinstance(payload, dict) or set(payload) != {"schema_version", "batches"}:
        raise ValueError("Unexpected input schema")
    if payload["schema_version"] != 1 or not isinstance(payload["batches"], list):
        raise ValueError("Unsupported input schema")
    rows, sources = [], []
    seen, seen_batches = set(), set()
    for batch in payload["batches"]:
        if not isinstance(batch, dict) or set(batch) != BATCH_FIELDS:
            raise ValueError("Unexpected or missing batch fields")
        bid = require_text(batch, "batch_id")
        if bid in seen_batches:
            raise ValueError(f"Duplicate batch: {bid}")
        seen_batches.add(bid)
        month = require_text(batch, "covered_month")
        if len(month) != 7:
            raise ValueError("Invalid covered_month")
        first = date.fromisoformat(month + "-01")
        last = first.replace(day=calendar.monthrange(first.year, first.month)[1])
        publication = date.fromisoformat(require_text(batch, "published_on"))
        if last > publication or publication > as_of - timedelta(days=MIN_HISTORY_DAYS):
            raise ValueError("Not a sufficiently old, completed historical source")
        if batch["record_kind"] != "catalog_added":
            raise ValueError("Only historical catalog-registration records are accepted")
        for field in BATCH_FIELDS - {"items"}:
            require_text(batch, field)
        if not batch["source_url"].startswith("https://") or not batch["license_url"].startswith("https://"):
            raise ValueError("A source link and license link are required")
        if not isinstance(batch["items"], list) or not batch["items"]:
            raise ValueError("Empty historical source batch")
        sources.append({k:batch[k] for k in sorted(BATCH_FIELDS-{"items"})})
        for item in batch["items"]:
            # Deliberately strict: no positions, movement, coordinates or deployment fields.
            if not isinstance(item, dict) or set(item) != ITEM_FIELDS:
                raise ValueError("Unexpected or missing registry item fields")
            for field in ITEM_FIELDS:
                require_text(item, field)
            if item["record_id"] in seen:
                raise ValueError(f"Duplicate registry record: {item['record_id']}")
            seen.add(item["record_id"])
            if item["side"] not in {"Ukraine", "Russia", "Other"} or item["service"] not in SERVICES or item["unit_type"] not in TYPES:
                raise ValueError("Unknown registry category")
            rows.append({**item,"batch_id":bid,"covered_month":month,
                         "published_on":publication.isoformat(),"record_kind":"catalog_added"})
    rows.sort(key=lambda r:(r["covered_month"],r["record_id"]))
    sources.sort(key=lambda s:s["batch_id"])
    by_service = dict(sorted(Counter(r["service"] for r in rows).items()))
    by_month = dict(sorted(Counter(r["covered_month"] for r in rows).items()))
    by_type = dict(sorted(Counter(r["unit_type"] for r in rows).items()))
    by_year = dict(sorted(Counter(r["covered_month"][:4] for r in rows).items()))
    by_month_service = {
        month: dict(sorted(Counter(r["service"] for r in rows if r["covered_month"] == month).items()))
        for month in by_month
    }
    digest=hashlib.sha256(json.dumps({"items":rows,"sources":sources},sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
    return {
        "schema_version":1,
        "record_kind":"catalog_added",
        "note":"Counts are additions to historical source catalogs, not total force strength or deployment data.",
        "content_sha256":digest,
        "summary":{"records":len(rows),"by_service":by_service,"by_month":by_month,"by_year":by_year,"by_month_service":by_month_service,"by_unit_type":by_type},
        "sources":sources,"items":rows
    }


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input",type=Path,default=DEFAULT_INPUT)
    parser.add_argument("--output",type=Path,default=DEFAULT_OUTPUT)
    args=parser.parse_args()
    result=build_registry(json.loads(args.input.read_text(encoding="utf-8")))
    args.output.parent.mkdir(parents=True,exist_ok=True)
    tmp=args.output.with_suffix(args.output.suffix+".tmp")
    tmp.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    tmp.replace(args.output)
    print(f"Written {result['summary']['records']} historical catalog records to {args.output}")
    print(json.dumps(result["summary"],ensure_ascii=False))


if __name__=="__main__":
    main()

