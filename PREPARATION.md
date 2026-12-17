# InfoCivic - Crises numériques | Product v1.1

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
civic classifier. The API uses the Responses API with web search, maximum 2 hosted
tool calls, `store:false`, and a 55-second timeout. Local lookup/PDFs work without
the secret. The only user data sent to OpenAI is the requested postal code, along
with public reference candidates. Besides optional public-place lookup described below, the personal form stays in the browser. Optional lookup also sends the full postal code to OpenNorth Represent to obtain a centroid; some public police facility postcodes may be looked up for coordinates. The privacy page documents this flow.

Two independent Worker rate-limiter bindings, PREP_USER_LIMIT and PREP_GLOBAL_LIMIT,
guard paid requests; fail closed to local lookup when absent or unavailable.
Limits: 3 per IP/minute and 5 search requests/minute per Cloudflare location.
These are approximate, not a strict global spending limit. Use API project alerts.
Cloudflare Workers Builds uses `npm run deploy`, which runs checks and tests first.

## Data-first lookup

The historical ODHF v1.1 archive is retained for provenance but not used as the current Quebec directory:
1,140 hospital records (all Canada), including 349 Quebec; 464 Quebec CLSC mission records.
See `data/healthcare/odhf/v1.1/README.md` for source, limitations, license, and manifest.

The current Quebec directory joins M02 (2026-12-07) and the official emergency snapshot (2026-12-16), yielding 117 automatic matches, 3 individually verified supplements and 511 CLSC mission installations. See data/healthcare/qc-current/README.md. Phone coverage is partial; missing numbers stay blank.

The historical Quebec police directory adds 268 public directory records, with official Laval reception-office replacements and four city-wide official contacts; see data/public-safety/qc/README.md. These contacts are listed separately and do not establish jurisdiction.

1. Optional search retrieves the centroid of the full postal code from OpenNorth Represent.
   Hospital and CLSC options are ranked by Haversine straight-line distance (not road distance),
   with at most two current candidates per category. If the centroid is unavailable,
   same-sector candidates are shown without distance. Police candidates are restricted to
   the postal sector or municipality; missing facility coordinates may be estimated by up to
   four public station postal-code lookups, subject to a separate geocoding rate limit.
   Incomplete police coordinates prevent a guarantee of nearest station or jurisdiction.
   The first nearby candidate is selected by default; it is editable and replaceable. A listed emergency does not establish current availability or suitability; police proximity does not establish jurisdiction. The user must verify them.
2. Initial lookup uses local data and public postal geocoding only. The optional missing-coordinates button uses OpenAI search with public hints and two hosted-tool calls, separately from default lookup.
   Only results with exact API-returned URL citations or search-source metadata (and official Quebec health host for hospital/CLSC)
   may prefill fields. A hospital must be explicitly reported as having an emergency department
   by the model. OpenAI citations and consulted URLs do not confirm the content independently: the application
   cannot guarantee the facts, service status, or jurisdiction. Every suggestion must be reviewed.
3. If lookup fails or lacks evidence, show available local data and preserve manual completion.
   Do not save AI outputs automatically to the permanent directory.
4. Five optional steps: location, public services, meeting places, offline completion guide, and download. The paper preview is read-only by default; an optional explicit edit mode allows family contacts, communication arrangements and institution/provider names and phone numbers, held only in page memory and included in the locally generated PDF. Medical needs remain blank for offline completion. Sources and methodology are on /preparation/sources/. Page one contains the sections to complete by hand; page two contains public service contacts and useful numbers. The electricity provider is suggested from a curated directory using the municipality returned by postal lookup; the nine municipal networks and cooperative are included. The provider and outage number are editable and the utility coverage must be checked against the user’s bill. The useful-number list reflects the selected provider.
   Data fields are editable; previous/next navigation preserves in-memory entries. One branded Letter PDF is suitable for two-sided printing and offline use; long content can create more pages.
   No separate mobile file. PDF supports French WinAnsi characters; unsupported characters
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

Next: expand official facility telephone coverage and police jurisdiction coverage; schedule reviewed snapshots after validation. No automatic saving of AI output.

## Optional public-place autocomplete

The public directory index is generated at build time. The name/address dropdown for essential services
searches relevant local records on-device, without transmitting typing to the local directory. Meeting-place suggestions use Geoapify rather than the health/police directory.

To enable additional public places/address search, create a free Geoapify project
(https://myprojects.geoapify.com/) and add the encrypted **GEOAPIFY_API_KEY** to
the infocivic Cloudflare Worker production environment. Do not include it in GitHub.
The availability flag is returned after postal lookup when the key and both rate
limit bindings are present. Public-place name and address fields use a shared
inline dropdown; local results are immediate and Geoapify results follow after
750 ms. Online autocomplete is enabled by default when configured, with a compact
synchronized manual-entry control on both place-entry steps. Only the typed public-place query and
optional municipality reach Geoapify. Turning it off cancels pending requests. A selected public place ID can retrieve the
published phone number, when present. No confidential plan fields are accepted.
The search is debounced, rate-limited (12 per IP/minute, 40 per Cloudflare location),
limited to Québec results, and falls back to manual entry. Provider free-plan quota
is shared, not guaranteed by per-location Worker limits. Use Geoapify attribution
and OpenStreetMap contributor attribution in both webpage and generated PDF.
Test live with a valid production key; mocked tests do not establish live availability.

Radio: city-specific ICI Première candidates for Montréal/Laval, Québec, Sherbrooke, Trois-Rivières, Saguenay, Gatineau and Rimouski.
Sources: Radio-Canada frequency directory (https://assistance.radio-canada.ca/hc/fr/articles/6422872178964-Quelles-sont-les-fr%C3%A9quences-d-ICI-PREMI%C3%88RE)
and CRTC report (https://crtc.gc.ca/eng/publications/reports/rp120309a.htm).
Reception is not guaranteed; other regions use optional sourced web lookup.
No alternate or municipal-service field; the general 311 entry remains among useful numbers.

## Shareable location and mobile layout

A shared location URL uses `/preparation/numerique/#postal=H7N1A1` (the existing `?postal=` convention is accepted and canonicalized). It loads only the normal local lookup, never AI enrichment or personal fields. The fragment is not sent in the initial HTTP request; the public lookup still sends the postcode to the lookup endpoint. Web Share, clipboard and manual copy are supported. Mobile navigation shows the current stage and five numbered touch targets.

### Bilingual preparation update
French and English routes: /fr/preparation/numerique/ and /en/preparation/numerique/.
The existing French address remains available. Locale switches update the page without
serializing draft information. Only the normalized postal code can enter the fragment.
The personal PDF is generated locally and joined to an unedited government checklist
using the pinned pdf-lib browser distribution. The QR points to the language-specific
blank form. Original annex files supplied by the project owner are stored in
web/static/checklists; SHA-256 and page counts are recorded below. The independent
InfoCivic plan labels the annex and does not imply government endorsement.

- FR: 3 pages, 00cf64b6c28aa448aef4ff7ac34b1291606d08a3d217048182f3b8b55a2bc0b4
- EN: 2 pages, 28c42e22a36410ce9162ac431c13d5281812b157a33c6496f75c17e59d7f0271

Browser regression: tests/preparation-browser.cjs (Playwright, Chromium, local static server).
It checks mobile overflow, language switches, local private fields, offline download
generation and matching annex page counts. Production release requires browser validation.

## v1.4.0 multilingual release candidate

- Locales: `fr`, `en`, `es`, `pt` (Brazilian Portuguese), `tl` (Tagalog), `zh` (Simplified Chinese).
- Each locale has its own URL at `/<locale>/preparation/numerique/`, localized sources page, share URL and PDF QR. Locale switches preserve the in-memory draft; the share URL still contains only the postal code.
- Official FR/EN checklist PDFs remain untouched (SHA-256 checks). ES/PT/TL/ZH checklists are marked non-official InfoCivic translations, carry the original work title, author and source URL, and do not reproduce government logos. Review the translations with native speakers before public release.
- Local directory names and civic addresses remain official. English uses a descriptive translation of predictable French facility descriptors, alongside the directory's name; it is not represented as a verified alternate legal name. Manually edited fields are not translated or overwritten.
- The printer PDF uses embedded Noto Sans CJK SC for Chinese text and common personal names. The common font is loaded only when needed; extended Chinese characters can request a larger, same-origin static font. No form data is transmitted for font selection. A missing font or unsupported glyph triggers an explicit download error rather than losing characters. Once downloaded, the PDF is self-contained.
- Source checklist translations: `data/preparation-translations/checklist.tsv`. Regenerate with `python scripts/generate-preparation-checklists.py` (PyMuPDF, FontTools, Noto fonts); original FR/EN files are not regenerated. Font assets generated using `python scripts/generate-preparation-cjk.py` and `python scripts/generate-preparation-cjk.py --extended`; license in `data/preparation-translations/noto-cjk-license.txt`.
- Local checks: `npm run check && npm test`. Browser regression scenarios in `tests/preparation-browser.cjs` cover all six languages, mobile widths, private draft preservation and offline downloads when resources are ready. The CI workflow runs these with Chromium.
