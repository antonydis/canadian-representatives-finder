# InfoCivic — Crises numériques v1.0

Routes: /preparation and /preparation/numerique. French, Quebec only. No articles yet.

## Run locally

```sh
git checkout feature/crises-numeriques-v1
pip install -r requirements.txt
cp .env.example .env
# Set OPENAI_API_KEY in .env; do not commit it.
cd web
python app.py
```

Open http://localhost:5000/preparation/numerique. The existing classifier and new lookup
use OpenAI Responses API, not Anthropic. Optional OPENAI_MODEL and OPENAI_SEARCH_MODEL
(default gpt-6-luna) can be set to compatible models available to your API project.
The app starts and the historic directory/PDFs remain usable without an API key.
Web lookup needs OpenAI web search access; max 3 hosted tool calls per lookup.
No additional browser library or PDF service. Only the postal code plus public candidate
records is sent to OpenAI; no personal form data. OpenAI requests opt out of response storage
(store=false); provider retention rules still apply. No analytics scripts on preparation page.
The shared rate limiter and a process-local cap of 3 AI lookups per IP/minute and 60 per hour protect lookup; add infrastructure quotas for multiple workers.

## Data-first lookup

The repository contains the normalized historical ODHF v1.1 directory:
1,140 hospital records (all Canada), including 349 Quebec; 464 Quebec CLSC mission records.
See `data/healthcare/odhf/v1.1/README.md` for source, limitations, license, and manifest.

The Quebec police directory adds 268 public directory records; see data/public-safety/qc/README.md. These contacts are listed separately and do not establish jurisdiction.

1. Optional local-only search uses postal sector (FSA) and approximate coordinates from
   facility records, not an authoritative residential postal-code centroid or travel distance.
   Candidates are displayed separately as historical information; they never populate the
   "hospital with emergency" field automatically.
2. OpenAI search uses these public candidates as hints and searches current official sources.
   Only results with returned URL citations (and official Quebec health host for hospital/CLSC)
   may prefill fields. A hospital must be explicitly reported as having an emergency department
   by the model. OpenAI URL citations do not contain independent excerpts: the application
   cannot guarantee the facts, service status, or jurisdiction. Every suggestion must be reviewed.
3. If lookup fails or lacks evidence, show historical data and preserve manual completion.
   Do not save AI outputs automatically to the permanent directory.
4. Data fields are editable. Blank PDF is two Letter pages; long content can create more pages.
   Mobile PDF uses larger text. PDF supports French WinAnsi characters; unsupported characters
   are replaced. Do not enter account numbers, passwords or recovery codes.

## Tests and release gating

- pytest tests/test_preparation.py tests/test_openai_service.py
- node tests/preparation-pdf.test.cjs
- Real API tests with postal codes in Laval, Montréal, Québec, Gatineau and rural/remote Quebec.
  Verify emergency department, jurisdiction, exact coordinates and radio frequency against
  current official directories. Test offline PDFs, printed duplex, and non-AI fallback.
- Confirm no plan fields reach network; review provider privacy policies and deployment quotas.
- Validate model availability, deployment configuration, and existing representative function.
  Confirm live API and jurisdiction accuracy before promoting the beta as a verified emergency resource.

## Official reference

- https://www.cyber.gc.ca/en/guidance/preparing-digital-disruption-itsap10009
- https://www.statcan.gc.ca/en/lode/databases/odhf
- https://www.quebec.ca/securite-situations-urgence/urgence-9-1-1/quand-et-comment-utiliser-le-911-au-quebec
- https://www.quebec.ca/sante/trouver-une-ressource/info-sante-811
- https://pannes.hydroquebec.com/pannes/en-cas-de-panne/
- https://www.quebec511.info/
- https://antifraudcentre-centreantifraude.ca/
- https://www.cyber.gc.ca/fr/contactez-centre-cybersecurite

Next: join Quebec M02 installations and capacities/services by official identifier;
verify emergency-department and phone data, then prioritize validated local data over AI.
