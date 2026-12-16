"""Normalize Quebec's public police directory without personnel names."""
import argparse
import csv
import re
from pathlib import Path

FIELDS = ("name","address","city","province","postal_code","phone","website","latitude","longitude","source_type")
def normalize(source, destination):
    with Path(source).open(encoding="utf-8-sig", newline="") as file:
        rows = list(csv.DictReader(file))
    destination = Path(destination)
    destination.parent.mkdir(parents=True, exist_ok=True)
    with destination.open("w",encoding="utf-8",newline="") as file:
        writer = csv.DictWriter(file, fieldnames=FIELDS, lineterminator="\n")
        writer.writeheader()
        for row in rows:
            phone = re.sub(r"\D","",row["telephone"])
            phone = f"{phone[:3]}-{phone[3:6]}-{phone[6:]}" if len(phone)==10 and phone[0] in "23456789" else ""
            name = row["corps_policier"].strip()
            writer.writerow(dict(name=name,address=" ".join(v.strip() for v in (row["no_civique"],row["adresse"]) if v.strip()),
                city=row["municipalite"].strip(),province="QC",postal_code=row["code_postal"].upper().replace(" ",""),
                phone=phone,website=row["site_internet"].strip(),latitude=row["latitude"].strip(),longitude=row["longitude"].strip(),
                source_type="répertoire policier"))
    return len(rows)

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("destination",nargs="?",default="data/public-safety/qc/police.csv")
    args=parser.parse_args()
    print(f"{normalize(args.source,args.destination)} records")
