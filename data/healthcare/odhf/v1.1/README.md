# ODHF v1.1 — historical facility directory

Source: Statistics Canada, *Open Database of Healthcare Facilities (ODHF)*, v1.1,
released August 7, 2020. https://www.statcan.gc.ca/en/lode/databases/odhf

Contains information licensed under the Open Government Licence – Canada.
https://open.canada.ca/en/open-government-licence-canada

Adapted by InfoCivic: selected hospital records for all provinces/territories and
Quebec installations whose source classification includes CLSC. Original providers
are retained in the provider column; the metadata document on the source website
contains the individual original dataset attributions and terms. No endorsement implied.

- Hospitals: 1,140 source records (349 in Quebec).
- Quebec CLSC: 464 source records; some overlap hospital records.
- Not included: other ambulatory/residential care facilities, unless classified as hospitals
  or carrying the CLSC source mission.
- UTF-8 CSV, one file per province/territory for hospitals; QC CLSC in a separate CSV.
- Stable source ID for this release, original provider/type, postal code and municipality,
  source-derived street address and lat/lon. Missing coordinates remain empty.
- Phone is empty; emergency_department is **unknown** for every record. Original data lacks
  authoritative emergency and telephone fields. These are historical candidates, never
  current emergency recommendations. Apparent duplicates and misclassifications may remain.
- A new release must be imported into its own directory and reviewed before activating it.

See manifest.json for counts, input hash, and provenance. Reproduce from the supplied
original ODHF v1.1 CSV with `python scripts/import_odhf.py /path/to/odhf_v1.1.csv`.
The original complete CSV and metadata PDF remain available from Statistics Canada.
