"""Build the versioned ODHF v1.1 hospital and Quebec CLSC extracts.

Usage: python scripts/import_odhf.py /path/to/odhf_v1.1.csv
Never infer emergency department availability or current telephone numbers.
"""
import argparse
import csv
import hashlib
import io
import json
import math
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "data/healthcare/odhf/v1.1"
SOURCE = "https://www.statcan.gc.ca/en/lode/databases/odhf"
COLUMNS = ("id", "name", "source_type", "provider", "address", "city", "postal_code",
           "province", "csd_id", "latitude", "longitude", "emergency_department", "phone")

def normalized(row):
    street = " ".join(x.strip() for x in (row["street_no"], row["street_name"]) if x.strip())
    if row["unit"].strip():
        street = row["unit"].strip() + ", " + street
    address = street if row["street_no"].strip() and row["street_name"].strip() else row["source_format_str_address"].strip()
    coords = ("", "")
    try:
        lat, lon = float(row["latitude"]), float(row["longitude"])
        if math.isfinite(lat) and math.isfinite(lon) and 40 <= lat <= 84 and -142 <= lon <= -50:
            coords = (f"{lat:.6f}", f"{lon:.6f}")
    except (TypeError, ValueError):
        pass
    return dict(zip(COLUMNS, ("odhf-1.1-" + row["index"], row["facility_name"].strip(),
        row["source_facility_type"].strip(), row["provider"].strip(), address,
        row["city"].strip(), row["postal_code"].strip().upper(), row["province"].strip().lower(),
        row["CSDuid"].removesuffix(".0"), *coords, "unknown", "")))

def build(source, dest=ROOT):
    raw = source.read_bytes()
    try:
        text, encoding = raw.decode("utf-8-sig"), "utf-8-sig"
    except UnicodeDecodeError:
        text, encoding = raw.decode("cp1252"), "cp1252"
    records = list(csv.DictReader(io.StringIO(text)))
    if len(records) != 7033 or len({r["index"] for r in records}) != len(records):
        raise ValueError("Expected ODHF v1.1: 7,033 distinct source records. Review schema for other releases.")
    groups = defaultdict(list)
    for raw_row in records:
        row = normalized(raw_row)
        if raw_row["odhf_facility_type"].strip().lower() == "hospitals":
            groups["hospitals/" + row["province"] + ".csv"].append(row)
        if row["province"] == "qc" and "CLSC" in {t.strip().upper() for t in row["source_type"].split(",")}:
            groups["qc-clsc.csv"].append(row)
    counts = {}
    for rel, rows in sorted(groups.items()):
        path = dest / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("w", encoding="utf-8", newline="") as f:
            writer = csv.DictWriter(f, COLUMNS, lineterminator="\n")
            writer.writeheader()
            writer.writerows(sorted(rows, key=lambda r: (r["name"].casefold(), r["id"])))
        counts[rel] = len(rows)
    manifest = {
        "dataset": "Open Database of Healthcare Facilities (ODHF)", "version": "1.1",
        "release_date": "2020-08-07", "source": SOURCE,
        "licence": "Open Government Licence – Canada",
        "licence_url": "https://open.canada.ca/en/open-government-licence-canada",
        "attribution": "Contains information from Statistics Canada, ODHF v1.1 (2020), adapted by InfoCivic. Original providers retained per record.",
        "input_encoding": encoding, "input_sha256": hashlib.sha256(raw).hexdigest(),
        "input_records": len(records), "hospital_records": sum(v for k,v in counts.items() if k.startswith("hospitals/")),
        "quebec_clsc_records": counts["qc-clsc.csv"], "files": counts,
        "quality": "Historical candidate directory, not verified today. Emergency status unknown, phone absent from source. Coverage and geocoding not exhaustive; overlaps/duplicates may remain. Do not route patients using these records."
    }
    (dest / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return manifest
if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("csv", type=Path)
    args = p.parse_args()
    print(json.dumps(build(args.csv), ensure_ascii=False, indent=2))
