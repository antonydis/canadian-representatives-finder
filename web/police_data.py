"""Unverified police directory references; this is not a jurisdiction lookup."""
import csv
from functools import lru_cache
from pathlib import Path
from web.healthcare_data import fold, load_qc, code

DATA = Path(__file__).resolve().parents[1] / "data/public-safety/qc/police.csv"
SOURCE = "https://open.canada.ca/data/en/dataset/87bc7be0-a935-454f-a3db-9dae8a8354ba"

@lru_cache(maxsize=1)
def load_police():
    with DATA.open(encoding="utf-8", newline="") as f:
        return tuple(csv.DictReader(f))

def police_candidates(postal, limit=5):
    # Only use municipality inferred from facilities in this FSA when unambiguous.
    cities={fold(r["city"]) for rows in load_qc().values() for r in rows
            if code(r).startswith(postal[:3]) and r["city"]}
    city=next(iter(cities)) if len(cities)==1 else None
    result=[]
    for r in load_police():
        name=fold(r["name"])
        if any(t in name for t in ("enquetes independantes","autoroutier","frontieres","quartier general",
                                    "headquarters","escouade","centre des enquetes","gendarmerie royale",
                                    "royal canadian mounted","grc ")):
            continue
        same=r["postal_code"].startswith(postal[:3])
        if not same and (not city or fold(r["city"])!=city):
            continue
        match="secteur postal" if same else "municipalité estimée"
        result.append((0 if r["postal_code"]==postal else 1 if same else 2,r["name"],{
            "name":r["name"],"address":", ".join(v for v in (r["address"],r["city"],r["postal_code"]) if v),
            "postal_code":r["postal_code"],"source_type":r["source_type"],"source":SOURCE,
            "phone":r["phone"],"match":match,"jurisdiction":"unknown","data_year":None
        }))
    return [item for _,__,item in sorted(result,key=lambda x:x[:2])[:limit]]
