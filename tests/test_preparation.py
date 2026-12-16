from types import SimpleNamespace as NS
from web.preparation import parse_response, POSTAL, safe_source
import json

URL = "https://www.example.org/hospital"
def response(record, excerpt, url=URL):
    return NS(content=[NS(type="text", text=json.dumps([record]),
        citations=[NS(type="web_search_result_location", url=url, cited_text=excerpt)])])

def test_quebec_postal():
    assert POSTAL.fullmatch("H7N1A1")
    assert not POSTAL.fullmatch("M5V1A1")
    assert not POSTAL.fullmatch("H7N1A1 extra")

def test_requires_real_citation_and_fields():
    record = dict(type="hospital", name="Hôpital Exemple", address="1 rue Exemple",
                  phone="514 555-1234", source=URL)
    result = parse_response(response(record, "Hôpital Exemple, urgence, 1 rue Exemple"))
    assert result["hospital"]["address"] == "1 rue Exemple"
    assert result["hospital"]["phone"] == ""
    assert parse_response(response(record, "Hôpital Exemple sans service", "https://other.org")) == {}
    assert parse_response(response(record, "Hôpital Exemple, clinique")) == {}
    assert not safe_source("javascript:alert(1)")

def test_radio_requires_frequency_evidence():
    record = dict(type="radio", name="Radio Exemple", frequency="95,1 FM", source=URL)
    assert parse_response(response(record, "Radio Exemple")) == {}
    assert parse_response(response(record, "Radio Exemple 95,1 FM"))["radio"]["frequency"] == "95,1 FM"
