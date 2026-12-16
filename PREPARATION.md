# InfoCivic — Crises numériques v1.1

Routes: /preparation and /preparation/numerique. French, Quebec only. No articles yet.

## Production: Cloudflare Worker

Production branch: `cloudflare-migration`. Worker: `infocivic`.
The JavaScript Worker serves the endpoint and the static build serves the French plan.

```sh
npm install
npm run check
npm test
npm run dev
```

Use the existing encrypted `OPENAI_API_KEY` Worker secret. Optional
`OPENAI_SEARCH_MODEL` defaults to `gpt-6-luna`; it is separate from the existing
civic classifier. The API uses the Responses API with web search, maximum 3 hosted
tool calls, `store:false`, and a 55-second timeout. Local lookup/PDFs work without
the secret. The only user data sent to OpenAI is the requested postal code, along
with public reference candidates. The personal form stays in the browser. Optional lookup also sends the full postal code to OpenNorth Represent to obtain a centroid; some public police facility postcodes may be looked up for coordinates. The privacy page documents this flow.

Two independent Worker rate-limiter bindings, PREP_USER_LIMIT and PREP_GLOBAL_LIMIT,
guard paid requests; fail closed to local lookup when absent or unavailable.
Limits: 3 per IP/minute and 5 search requests/minute per Cloudflare location.
These are approximate, not a strict global spending limit. Use API project alerts.
Cloudflare Workers Builds uses `npm run deploy`, which runs checks and tests first.

## Data-first lookup

The repository contains the normalized historical ODHF v1.1 directory:
1,140 hospital records (all Canada), including 349 Quebec; 464 Quebec CLSC mission records.
See `data/healthcare/odhf/v1.1/README.md` for source, limitations, license, and manifest.

The Quebec police directory adds 268 public directory records; see data/public-safety/qc/README.md. These contacts are listed separately and do not establish jurisdiction.

1. Optional search retrieves the centroid of the full postal code from OpenNorth Represent.
   Hospital and CLSC options are ranked by Haversine straight-line distance (not road distance),
   with at most two historical candidates per category. If the centroid is unavailable,
   same-sector candidates are shown without distance. Police candidates are restricted to
   the postal sector or municipality; missing facility coordinates may be estimated by up to
   four public station postal-code lookups, subject to a separate geocoding rate limit.
   Incomplete police coordinates prevent a guarantee of nearest station or jurisdiction.
   Candidates appear in editable service dropdowns and never silently fill health/police fields.
2. OpenAI search uses these public candidates as hints and searches current official sources.
   Only results with exact API-returned URL citations or search-source metadata (and official Quebec health host for hospital/CLSC)
   may prefill fields. A hospital must be explicitly reported as having an emergency department
   by the model. OpenAI citations and consulted URLs do not confirm the content independently: the application
   cannot guarantee the facts, service status, or jurisdiction. Every suggestion must be reviewed.
3. If lookup fails or lacks evidence, show historical data and preserve manual completion.
   Do not save AI outputs automatically to the permanent directory.
4. Five optional steps guide the user through location, services, contacts, needs, and download.
   Data fields are editable; previous/next navigation preserves in-memory entries. Blank PDF is two Letter pages; long content can create more pages.
   Mobile PDF uses larger text. PDF supports French WinAnsi characters; unsupported characters
   are replaced. Do not enter account numbers, passwords or recovery codes.

## Tests and release gating

- npm run check
- npm test (build, all Worker tests, and PDF tests)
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
