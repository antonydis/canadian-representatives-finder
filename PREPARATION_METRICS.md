# InfoCivic preparation metrics

Dataset: `infocivic_preparation` in Workers Analytics Engine. `PREP_METRICS` and a dedicated rate limiter are declared in Wrangler. The dataset is created on the first accepted write. No API token, external tag, new cookie or database provisioning is needed for collection.

The only custom event dimensions are the interface/PDF language (fr, en, es, pt, tl, zh) and one of the following fixed labels. Cloudflare adds its recording timestamp and sampling metadata. No form content, postal code, full URL, referrer, persistent visitor identifier or IP address is written into the dataset. Hosting/security may still process ordinary HTTP request metadata.

| Label | Meaning |
|---|---|
| page_view | once per locale in the current loaded page, including switching language |
| step_services / step_meeting / step_personal / step_download | once per step, per locale in the current page |
| pdf_click | user clicks the PDF download button |
| pdf_generated | PDF created and browser download initiated (not proof of saving or printing) |
| pdf_error | PDF generation failed |
| share_click | clicked share button, not proof of sharing |

Counts run by default, without cookies or identifiers, unless the visitor has rejected analytics in Privacy or the browser signals GPC/DNT. No choice is written by this tool. Counts are not unique visitors, not exact individual funnels, and not retroactive. Offline actions, blocked requests, opt-outs, and failures to record are not counted; bots or repeated page loads may influence totals. Never join this dataset to individual form data.

## Private dashboard

In Cloudflare, Workers & Pages > infocivic > Metrics, create a custom SQL panel and select the dataset `events.analyticsEngine.infocivic_preparation`. This is a private account dashboard, not a public InfoCivic page. The new Workers Metrics interface supports custom SQL (see https://developers.cloudflare.com/changelog/post/2026-12-16-new-workers-metrics-page/). If it asks for account scope, select your InfoCivic Cloudflare account.

Example SQL for the new Analytics SQL API / Metrics panel, where ACCOUNT_TAG is the Cloudflare account ID (omit the accountTag predicate if the panel supplies account scope itself):

```sql
SELECT blob1 AS language, blob2 AS event, COUNT(*) AS events
FROM events.analyticsEngine.infocivic_preparation
WHERE accountTag = '<ACCOUNT_TAG>'
  AND timestamp >= NOW() - INTERVAL '7' DAY
GROUP BY blob1, blob2
ORDER BY language, event
```

Create a table or bar chart filtering blob2 to page_view, pdf_click, or pdf_generated. Compare daily totals with a 7- or 30-day interval. For a simple download-to-view ratio, divide pdf_generated counts by page_view counts for the same locale and interval; not an individual conversion rate because there may be repeated downloads or language switches.

For the legacy Analytics Engine SQL API, the equivalent query uses the bare dataset name and sampling weights:

```sql
SELECT blob1 AS language, blob2 AS event, SUM(_sample_interval) AS events
FROM infocivic_preparation
WHERE timestamp >= NOW() - INTERVAL '7' DAY
GROUP BY blob1, blob2
ORDER BY language, event
FORMAT JSON
```

The legacy API requires a read-only Account Analytics token; never place it in browser code, GitHub or chat. Cloudflare stores Analytics Engine data for three months, so export periodic aggregated results if longer history is needed. See https://developers.cloudflare.com/analytics/analytics-engine/limits/ and https://developers.cloudflare.com/analytics/analytics-engine/sql-api/.

The endpoint intentionally cannot return statistics to the public.
