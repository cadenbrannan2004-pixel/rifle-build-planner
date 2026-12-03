# Adding a real part

The catalog is one CSV file per category in `src/data/parts/`. Edit them in Excel, Numbers, Google Sheets or a text editor. The CSV files are the only copy of the data. There is no JSON to keep in sync.

| Category | File |
| --- | --- |
| upper | `uppers.csv` |
| barrel | `barrels.csv` |
| gasBlock | `gas-blocks.csv` |
| gasTube | `gas-tubes.csv` |
| handguard | `handguards.csv` |
| muzzleDevice | `muzzle-devices.csv` |
| bcg | `bcgs.csv` |
| chargingHandle | `charging-handles.csv` |

The file name decides the category, so don't rename the files.

1. Open the CSV for the category and add a row (one row = one part).
2. Fill in **only specs you have verified.** Leave unknown cells empty. The site shows "Verify" for them, which is the honest answer.
3. Put at least one URL in `sources`: the manufacturer product page or manual you read the specs from.
4. Record `mpn` (manufacturer part number) and `upc` when available. They're how prices and images get matched later.
5. Leave `sample` empty (or `false`). `sample` marks placeholder parts only.
6. Save as CSV (see [Spreadsheet gotchas](#spreadsheet-gotchas)), then run `npm run validate` and fix anything it reports.
7. Set `verified` to `true` only after a second, independent check against the manufacturer sources: a fresh part-verifier pass (rule in ContextHub.md section 15) or you with the part in hand.

**With agents:** follow the "Adding a brand" flow in [ContextHub.md](../ContextHub.md) section 15. part-verifier checks each draft against its source page before the row is added.

## Columns

Every file starts with the same shared columns, then that category's spec columns:

```
id, brand, name, mpn, upc, weightOz, sources, verified, sample, factoryOnly, notes, <spec columns...>
```

Header-only templates with the exact columns for each file are in [`docs/csv-templates/`](csv-templates/).

| Column | Required | What goes in it |
| --- | --- | --- |
| id | yes | Unique slug: lowercase letters, digits, dashes. **Never change it once published** (share links use it). |
| brand | yes | Manufacturer name |
| name | yes | Product name |
| mpn | | Manufacturer part number, kept exactly as written |
| upc | | 12 to 14 digits, kept exactly as written (leading zeros included) |
| weightOz | | Number, ounces |
| sources | | One or more URLs separated by ` \| ` (space, pipe, space). Required for real parts. |
| verified | | `true` once a second, independent check confirmed every filled cell (see ContextHub.md section 15) |
| sample | | `true` for placeholder parts only |
| factoryOnly | | `true` if the part is only sold inside a complete upper. Hidden from the part picker |
| notes | | Free text |

`category` and `platform` are not columns. The file name sets the category, and the platform is always AR-15.

### Cell rules

- **Empty cell = unknown.** An empty cell is never read as 0, false or blank text. The compatibility engine reports "unknown" for it.
- **Numbers:** `16`, `14.5`, `0.750`. No units or inch marks (`16"` is an error).
- **Yes/no columns:** `true`/`false`, `yes`/`no`, `y`/`n` or `1`/`0`, any capitalization.
- **Allowed values:** columns like `caliber`, `gasSystem` and `muzzleThread` only accept the values listed in `src/types/parts.ts`. The cheat sheet below lists them for short lists.
- Spaces at the start and end of a cell are ignored.
- Commas and quotes inside a cell are fine. Spreadsheet apps add the CSV quoting for you. In a text editor, wrap the cell in double quotes and double any quote inside it: `"16"" Barrel, Mid-Length"`.

### Example (barrels.csv)

```csv
id,brand,name,mpn,upc,weightOz,sources,verified,sample,factoryOnly,notes,caliber,lengthIn,gasSystem,gasJournalIn,muzzleThread,extension
brand-16-mid-556-barrel,Brand Name,"16"" Mid-Length 5.56 Barrel",ABC-123,012345678905,26,https://manufacturer.example/products/abc-123,false,,,5.56 NATO,16,mid,0.75,1/2-28,m4
```

## Complete uppers (src/data/prebuilts.csv)

One row per factory complete upper:

```
id,brand,name,mpn,upc,sources,verified,notes,upper,barrel,gasBlock,gasTube,handguard,muzzleDevice,bcg,chargingHandle
```

- Each slot column holds the id of a part that already exists in that slot's CSV. Validation fails if it doesn't.
- Leave a slot empty if the upper doesn't include that part or the page doesn't say which part it is. Empty = unknown, never a guess.
- A part that isn't sold on its own still goes in its category CSV, with `factoryOnly` = true.
- `sources` is required.

## Validating

```bash
npm run validate
```

Errors name the file, the spreadsheet row (header = row 1) and the column, for example:

```
barrels.csv row 5, gasJournalIn: expected 0.625 | 0.75 | 0.875 | 0.936, got 0.7
```

It also reports unknown or missing columns, duplicate ids (across all files) and real parts without sources. `npm test` and the CI build run the same checks.

## Spreadsheet gotchas

- **Excel:** use **File → Save As → CSV UTF-8 (Comma delimited)**. Plain "CSV" can garble non-English characters.
- **Format the `upc` and `mpn` columns as Text before typing in them.** Otherwise the spreadsheet drops leading zeros (`012345678905` becomes `12345678905`) or turns long numbers into scientific notation (`1.23457E+11`).
- **Don't let the app convert values into dates.** Thread pitches like `1/2-28` and part numbers like `3-15` are easily turned into dates. Format those columns as Text too, and check the cells after pasting.
- **Numbers / Google Sheets:** export with File → Export → CSV (Numbers) or File → Download → Comma-separated values (Google Sheets), then replace the file in `src/data/parts/`, keeping its name.
- Check the result with `npm run validate`. It catches most of these problems.

## Rules of the road

- **ids never change** once published, because share links depend on them. Use `brand-model-variant`, lowercase, dashes.
- **Facts only.** Specs are fine to record. Don't copy product descriptions or photos.
- **Where to find specs:** manufacturer product pages, PDF manuals, spec sheets, emails to customer support. Retailer listings are a last resort and often wrong.
- **Where specs are often missing:** handguard inner diameter, gas block outer diameter, exact gas port position. Ask the manufacturer, or measure the part with calipers if you own it.

## Spec cheat sheet

| Category | Spec columns |
| --- | --- |
| upper | interface (mil-spec / proprietary), handguardSystem, m4FeedRamps, forwardAssist |
| barrel | caliber, lengthIn, gasSystem, gasJournalIn (0.625 / 0.75 / 0.875 / 0.936), muzzleThread, extension (m4 / standard) |
| gasBlock | boreIn (0.625 / 0.75 / 0.875 / 0.936), profile (low-profile / front-sight-base / railed), adjustable, outerDiameterIn |
| gasTube | gasSystem (pistol / carbine / mid / intermediate / rifle) |
| handguard | lengthIn, mount (free-float / drop-in), upperInterface, innerDiameterIn, includesBarrelNut |
| muzzleDevice | thread, maxBoreIn, type (flash-hider / brake / compensator / suppressor-mount / thread-protector), lengthIn |
| bcg | boltFamily (standard / grendel / 6.8), carrierCut (m16 / semi-auto) |
| chargingHandle | ambidextrous |

The allowed values live in `src/types/parts.ts`. Spec column names match the field names there exactly. If you add a spec field to the schema, it becomes a new column automatically. Add it to the CSV header and the matching file in `docs/csv-templates/` (a test checks the templates).
