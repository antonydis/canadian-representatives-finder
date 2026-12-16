"""Server-only OpenAI Responses API adapter, no SDK dependency."""
import os
import requests

URL = "https://api.openai.com/v1/responses"

class AIError(Exception):
    def __init__(self, code):
        self.code = code
        super().__init__(code)

def respond(instructions, text, *, search=False):
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not key:
        raise AIError("auth_error")
    model = os.environ.get("OPENAI_SEARCH_MODEL" if search else "OPENAI_MODEL") or os.environ.get("OPENAI_MODEL") or "gpt-6-luna"
    payload = dict(model=model, instructions=instructions, input=text, store=False,
                   max_output_tokens=3500 if search else 850)
    if model.startswith("gpt-6-luna"):
        payload["reasoning"] = {"effort":"low"}
    if search:
        payload.update(tools=[{"type":"web_search"}], max_tool_calls=3)
    else:
        payload["text"] = {"format":{"type":"json_object"}}
    try:
        response = requests.post(URL, headers={"Authorization": "Bearer " + key},
                                 json=payload, timeout=(5, 55 if search else 25))
        if response.status_code in (401, 403):
            raise AIError("auth_error")
        if not response.ok:
            raise AIError("ai_error")
        data = response.json()
        if data.get("status") != "completed":
            raise AIError("ai_error")
        return data
    except (requests.RequestException, ValueError) as exc:
        raise AIError("ai_error") from exc

def output_text(response):
    return "".join(block.get("text", "") for item in response.get("output", [])
                   if item.get("type")=="message" for block in item.get("content", [])
                   if block.get("type")=="output_text")
