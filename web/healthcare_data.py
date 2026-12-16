"""Local historical facility candidates, no claim about emergency service or catchments."""
import csv
import math
import unicodedata
from functools import lru_cache
from pathlib import Path
from statistics import median

DATA = Path(__file__).resolve().parents[1] / "data/healthcare/odhf/v1.1"
SOURCE = "https://www.statcan.gc.ca/en/lode/databases/odhf"

@lru_cache(maxsize=1)
def load_qc():
    out = {}
    for kind, path in (("hospital", DATA / "hospitals/qc.csv"), ("clsc", DATA / "qc-clsc.csv")):
        with path.open(encoding="utf-8", newline="") as f:
            out[kind] = tuple(csv.DictReader(f))
    return out

def code(row):
    return row["postal_code"].upper().replace(" ", "")

def coordinates(row):
    try:
        return float(row["latitude"]), float(row["longitude"])
    except (ValueError, TypeError):
        return None

def distance(a, b):
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dlat, dlon = p2-p1, math.radians(b[1]-a[1])
    h = math.sin(dlat/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dlon/2)**2
    return 6371*2*math.asin(min(1, math.sqrt(h)))

def fold(value):
    return "".join(c for c in unicodedata.normalize("NFKD",value.casefold()) if not unicodedata.combining(c))

def plausible_hospital(row):
    # Conservative search heuristic only. The original directory remains unchanged.
    name, kind = fold(row["name"]), fold(row["source_type"])
    if any(term in name+" "+kind for term in ("readaptation","rehabilitation","chirurgie plastique",
        "hebergement","soins prolonges","psychiatr","ambulatoire","groupe de medecine","hotel ",
        "long term", "nursing", "couvent", "sante mentale", "recherche", "hopital de jour", "palliatif")):
        return False
    if name.startswith(("chsld", "clsc", "la maison", "maison ", "centre de protection")) and "hopital" not in name:
        return False
    return (any(term in name for term in ("hopital","hospital","centre de sante","health centre","health center"))
            or kind in ("general","active acute hospital","chsgs","hopitaux"))

def local_candidates(postal, limit=5):
    """Rank by approximate location of dataset records sharing exact postal code or FSA.
    Never substitute a far-away municipality if no matching area. Not a route/distance to residence."""
    all_sites = load_qc()
    all_rows = list({r["id"]: r for rows in all_sites.values() for r in rows}.values())
    exact = [r for r in all_rows if code(r)==postal and coordinates(r)]
    prefix = [r for r in all_rows if code(r).startswith(postal[:3]) and coordinates(r)]
    points = [coordinates(r) for r in (exact or prefix)]
    center = (median(p[0] for p in points), median(p[1] for p in points)) if points else None
    out = {}
    for kind, rows in all_sites.items():
        ranked=[]
        for r in rows:
            if kind=="hospital" and not plausible_hospital(r):
                continue
            xy=coordinates(r)
            same=code(r).startswith(postal[:3])
            if not same and (center is None or xy is None):
                continue
            km=distance(center,xy) if center and xy else None
            if not same and (km is None or km>50):
                continue
            ranked.append((km is None, km if km is not None else 9999, r["name"],r))
        result=[]; seen=set()
        for _,km,_,r in sorted(ranked, key=lambda x:x[:3]):
            dedup=(fold(r["name"]),code(r))
            if dedup in seen: continue
            seen.add(dedup)
            result.append({"id":r["id"],"name":r["name"],"address":", ".join(v for v in (r["address"],r["city"],r["postal_code"]) if v),
                           "source_type":r["source_type"],"source":SOURCE,"data_year":2020,
                           "emergency_department":"unknown","phone":"","postal_code":r["postal_code"],
                           "match":"secteur postal" if code(r).startswith(postal[:3]) else "secteur voisin approximatif"})
            if len(result)>=limit: break
        out[kind]=result
    return out
