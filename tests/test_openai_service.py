from web import openai_service

def test_openai_adapter_search(monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY","fake-test-key")
    monkeypatch.setenv("OPENAI_SEARCH_MODEL","test-model")
    calls=[]
    class Response:
        status_code=200
        ok=True
        def json(self):
            return {"status":"completed","output":[{"type":"message","content":[{"type":"output_text","text":"[]"}]}]}
    def fake_post(url, **kwargs):
        calls.append((url,kwargs))
        return Response()
    monkeypatch.setattr(openai_service.requests,"post",fake_post)
    response=openai_service.respond("instruction","H7N 1A1",search=True)
    assert openai_service.output_text(response)=="[]"
    assert calls[0][0]=="https://api.openai.com/v1/responses"
    p=calls[0][1]["json"]
    assert p["model"]=="test-model"
    assert p["tools"]==[{"type":"web_search"}]
    assert p["store"] is False and p["max_tool_calls"]==6
