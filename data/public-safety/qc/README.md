# Répertoire des services de police du Québec

Source: Ministère de la Sécurité publique du Québec, **Bottin des services de police**.
- https://open.canada.ca/data/en/dataset/87bc7be0-a935-454f-a3db-9dae8a8354ba
- https://www.donneesquebec.ca/recherche/dataset/bottin-des-services-de-police
- Licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Import: 16 December 2026 from the provided CSV; source metadata updated in 2026, actual observation/update date of individual records unverified.
- 268 records. Adaptations: normalized schema and phone formatting, removed personnel first/last names; missing coordinates preserved.
- Reproduce: `python scripts/import_police.py path/to/data-police.csv`.

Directory locations are not jurisdiction boundaries. Some records are specialized units;
numbers, addresses and service status may have changed. Never use directory phone numbers
as a substitute for 911, or assume a nearby station serves a postal code.
