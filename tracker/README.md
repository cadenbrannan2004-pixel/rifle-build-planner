# Parts data tracker

Replaces the old "Parts Data Tracker" spreadsheet. Open these CSVs in Excel, Numbers or Google Sheets.

| File | What it is | Who edits it |
| --- | --- | --- |
| `brands.csv` | One row per manufacturer: what they make, outreach status, counts | Owner; spec-researcher and data-auditor may fill in details and add missing brands |
| `progress.csv` | Parts per category vs the launch target | Owner edits `Target` only; the rest is generated |

After adding or deleting parts in `src/data/parts/`, run `npm run tracker`. It rewrites only the count
columns (`Entered`, `Verified`, `Remaining`, `Parts entered`, `Parts verified`) and lists catalog brands
missing from `brands.csv`. Sample parts and factory-only parts (not pickable on their own) are not counted.

## brands.csv allowed values

- **Brand:** must match the `brand` column in the part CSVs exactly, or its parts won't be counted.
- **Categories:** comma-separated: Upper, barrel, gas block, gas tube, handguard, muzzle device, BCG, charging handle.
- **Outreach:** Not contacted · Emailed · Replied · No reply
- **Date contacted:** YYYY-MM-DD (if Excel reformats it, set the column to Text)
- **Specs received:** true · false
- **Image permission:** Unknown · Granted · Declined
- **Notes:** free text, e.g. "spec pages list gas journal and thread", "no specs online, email needed".

## Choosing which brand to research next

Prefer brands that:
1. Make parts in categories with the most `Remaining` in `progress.csv`.
2. Publish full specs on their own site (note this in `Notes` once checked), or have sent specs (`Specs received` = true).
3. Cover several categories (one brand, many slots filled).

Deprioritize brands with no specs online and no reply to outreach.
