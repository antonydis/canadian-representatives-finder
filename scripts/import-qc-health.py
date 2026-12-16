"""Normalize M02 installations and hourly emergency listings; inputs are official CSV files."""
import argparse,csv,hashlib,json,re,unicodedata
from pathlib import Path
from collections import defaultdict
M02="https://www.donneesquebec.ca/recherche/dataset/fichiers-cartographiques-m02-des-installations-et-etablissements"
ED="https://www.donneesquebec.ca/recherche/dataset/fichier-horaire-des-donnees-de-la-situation-a-l-urgence"
def fold(s):
    return re.sub(r"[^a-z0-9]+"," ","".join(c for c in unicodedata.normalize("NFD",s.lower()) if not unicodedata.combining(c))).strip()
def read(p):
    with open(p,encoding="utf-8-sig",newline="") as f:return list(csv.DictReader(f))
def write(path,rows):
    with open(path,"w",encoding="utf-8",newline="") as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
def main():
    parser=argparse.ArgumentParser();parser.add_argument("m02");parser.add_argument("emergency");parser.add_argument("--out",default="data/healthcare/qc-current");a=parser.parse_args()
    out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
    installations=read(a.m02);emergencies=read(a.emergency)
    byid={r["INSTAL_COD"]:r for r in installations};bynames=defaultdict(list)
    assert len(byid)==len(installations)
    for r in installations:bynames[(fold(r["INSTAL_NOM"]),fold(r["ETAB_NOM"]))].append(r)
    def record(r,kind,ed=None,match=""):
        pc=r["CODE_POSTA"].strip();pc=pc[:3]+" "+pc[3:] if len(pc)==6 else pc
        lat=float(r["LATITUDE"]);lon=float(r["LONGITUDE"])
        assert 44<=lat<=63 and -80<=lon<=-56, (r["INSTAL_NOM"],lat,lon)
        return dict(id=r["INSTAL_COD"],name=r["INSTAL_NOM"].strip(),address=r["ADRESSE"].strip(),city=r["MUN_NOM"].strip(),postal_code=pc,latitude=f"{lat:.6f}",longitude=f"{lon:.6f}",source_type="Urgence" if kind=="hospital" else "CLSC",source=ED if ed else M02,updated=r["DATE_MAJ"],emergency_department="listed" if ed else "unknown",emergency_permit=ed["No_permis_installation"] if ed else "",match_method=match)
    eds=[];unmatched=[]
    for e in emergencies:
        if not e["No_permis_installation"].isdigit():continue
        rid=e["No_permis_installation"];r=byid.get(rid);method="id"
        if not r:
            found=bynames[(fold(e["Nom_installation"]),fold(e["Nom_etablissement"]))];r=found[0] if len(found)==1 else None;method="name_and_organization"
        if not r:unmatched.append({"name":e["Nom_installation"],"permit":rid});continue
        eds.append(record(r,"hospital",e,method))
    clsc=[record(r,"clsc") for r in installations if r["CLSC"]=="Oui"]
    write(out/"emergencies.csv",sorted(eds,key=lambda r:r["id"]));write(out/"clsc.csv",sorted(clsc,key=lambda r:r["id"]))
    manifest={"sources":{"installations":M02,"emergencies":ED},"licence":"CC BY 4.0","m02_date":max(r["DATE_MAJ"] for r in installations),"emergency_snapshot":max(e["Mise_a_jour"] for e in emergencies),"counts":{"installations":len(installations),"emergencies":len(eds),"clsc":len(clsc),"unmatched":len(unmatched)},"unmatched":unmatched,"input_sha256":{k:hashlib.sha256(Path(v).read_bytes()).hexdigest() for k,v in [("m02",a.m02),("emergency",a.emergency)]}}
    (out/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
if __name__=="__main__":main()
