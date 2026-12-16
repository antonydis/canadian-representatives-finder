import json
from web.preparation import parse_response, POSTAL, safe_source
from web.healthcare_data import local_candidates, load_qc

URL = "https://www.quebec.ca/sante/hopital-exemple"
def response(record, url=URL, search=True):
    return {"output":[{"type":"web_search_call","status":"completed" if search else "failed"},
        {"type":"message","content":[{"type":"output_text","text":json.dumps([record]),
          "annotations":[{"type":"url_citation","url":url}]}]}]}

def test_quebec_postal():
    assert POSTAL.fullmatch("H7N1A1")
    assert not POSTAL.fullmatch("M5V1A1")
    assert not POSTAL.fullmatch("H7N1A1 extra")

def test_requires_search_citation_and_official_health_source():
    record = dict(type="hospital", name="Hôpital Exemple", address="1 rue Exemple",
                  phone="514 555-1234", source=URL, emergency_department=True)
    assert parse_response(response(record))["hospital"]["verification"]=="review_required"
    assert parse_response(response(record, "https://other.org")) == {}
    assert parse_response(response(record, search=False)) == {}
    assert parse_response(response({**record,"emergency_department":False})) == {}
    unrelated="https://unknown.example/hospital"
    assert parse_response(response({**record,"source":unrelated},unrelated))=={}
    assert not safe_source("javascript:alert(1)")
    assert not safe_source("https://quebec.ca@evil.example/")

def test_radio_requires_plausible_frequency():
    record = dict(type="radio", name="Radio Exemple", frequency="95,1 FM", source=URL)
    assert parse_response(response({**record,"frequency":""})) == {}
    assert parse_response(response(record))["radio"]["frequency"] == "95,1 FM"

def test_local_candidates_are_historical_not_emergency_verified():
    assert len(load_qc()["hospital"])==349
    assert len(load_qc()["clsc"])==464
    for postal in ["H7N1A1","H2X1Y6","G1V4G2","J8Y1W7","J0M1C0"]:
        results=local_candidates(postal)
        for rows in results.values():
            for row in rows:
                assert row["data_year"]==2020
                assert row["emergency_department"]=="unknown"
                assert not row["phone"]
    assert local_candidates("Z9Z9Z9")=={"hospital":[],"clsc":[]}


def test_police_directory_is_unverified():
    from web.police_data import load_police,police_candidates
    assert len(load_police())==268
    assert "prenom" not in load_police()[0] and "nom" not in load_police()[0]
    candidates=police_candidates("H7N1A1")
    assert candidates and any("Laval" in r["name"] for r in candidates)
    assert all(r["jurisdiction"]=="unknown" for r in candidates)
    assert police_candidates("Z9Z9Z9")==[]
