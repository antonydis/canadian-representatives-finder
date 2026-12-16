# InfoCivic — Crises numériques v1.0

Routes: /preparation and /preparation/numerique. French, Quebec only. No articles in this release.

## Run
Use the existing Flask setup and ANTHROPIC_API_KEY. Enable web search in the Anthropic console; the
lookup uses Claude Haiku with web_search_20250305 (max 6 searches per lookup). No additional
browser library or PDF service is needed. No personal fields are sent; only the postal code
is sent to the Flask endpoint and Anthropic. No analytics scripts on the preparation page.
The existing shared rate limiter protects the lookup; configure infrastructure quotas before
a public launch. Never store unreviewed AI answers as permanent directory records.

Suggestions require real web search citations and supporting excerpts. This deliberately
returns incomplete results when evidence is missing. Geographic jurisdiction remains
a user confirmation step; this MVP does not guarantee proximity or coverage.
All suggestions are editable and manual entry works when lookup fails.
The blank plan is two Letter pages, designed for duplex printing. Long text may produce extra
pages rather than be clipped. Mobile PDF is smaller format with larger text. PDF supports French
WinAnsi characters; other unsupported characters are replaced. No password or recovery code fields.

## Verification
- pytest tests/test_preparation.py (requires project Python dependencies)
- node tests/preparation-pdf.test.cjs (PDF generation with a minimal DOM test double)
- With a real API key, try valid postal codes in Laval, Montréal, Québec, Gatineau and rural Quebec.
  Check the sources, service areas, emergency department, local police and actual FM/AM reception.
- Edit suggestions, fill contacts, leave blanks, download both PDFs and a blank PDF.
- Open saved PDFs in airplane mode; print Letter duplex and verify handwritten space.
- Confirm no postal code or personal plan fields are emitted to analytics and no API key leaks.

## Official reference
- https://www.cyber.gc.ca/en/guidance/preparing-digital-disruption-itsap10009
- https://www.quebec.ca/securite-situations-urgence/urgence-9-1-1/quand-et-comment-utiliser-le-911-au-quebec
- https://www.quebec.ca/sante/trouver-une-ressource/info-sante-811
- https://pannes.hydroquebec.com/pannes/en-cas-de-panne/
- https://www.quebec511.info/
- https://antifraudcentre-centreantifraude.ca/
- https://www.cyber.gc.ca/fr/contactez-centre-cybersecurite

Next: versioned JSON/GeoJSON official datasets; local-data-first resolver; ten articles and thematic
checklists; translations. Do not merge until the live geographic test passes.
