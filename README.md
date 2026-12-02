# Rifle Build Planner

A free, PCPartPicker-style compatibility checker for rifle builds.
**v1 scope:** AR-15 upper parts: upper receiver, barrel, gas block, gas tube, handguard, muzzle device, BCG and charging handle.

- Runs entirely in the browser: no server, no database, no accounts, $0 to host.
- Every compatibility result explains itself. A missing spec shows **Verify**, never a fake pass.
- Builds are saved in your browser and shared as links (the build lives in the URL).

> `src/data/parts/` mixes **placeholders** (`sample` column = `true`) with real, sourced parts that are not verified yet. Remove the placeholders before launch.

## Quick start

You need [Node.js](https://nodejs.org) 22.12 or newer (needed by Vitest 5).

```bash
npm install      # once
npm run dev      # local site at http://localhost:5173
npm test         # run all compatibility + data tests
npm run validate # check only the part data files
npm run build    # production build into dist/
```

## Project layout

```
src/
  types/parts.ts        Part data model (Zod schemas). Start here.
  data/parts/*.csv      The catalog: one spreadsheet (CSV) per category
  data/csv.ts           CSV columns + cell rules (derived from the schemas)
  data/index.ts         Loads + validates the catalog
  compat/reference.ts   Shared facts (bore sizes, bolt faces, gas port distances)
  compat/rules.ts       The compatibility rules
  compat/engine.ts      Runs rules on a build; previews a candidate part
  builds/storage.ts     Share links + browser-saved builds
  components/           React UI (build table, part picker, issues, saved builds)
docs/
  compatibility-rules.md  What each rule checks, in plain English
  adding-parts.md         How to add a real part (and where specs come from)
  csv-templates/          Header-only CSV per category: the exact columns
  deploy.md               Free hosting on Cloudflare Pages
scripts/
  tracker.mjs             `npm run tracker`: refreshes the counts in tracker/
.github/
  workflows/ci.yml        Runs tests + build on every push
  ISSUE_TEMPLATE/         "Report a data error" form for users
```

## How to add a part

Parts live in CSV files you can edit in Excel, Numbers or Google Sheets: one file per category in `src/data/parts/` (`barrels.csv`, `handguards.csv`...). One row is one part.

1. Add a row to the right file. Columns: `id, brand, name, mpn, upc, weightOz, sources, verified, sample, factoryOnly, notes`, then that category's spec columns (see [docs/csv-templates/](docs/csv-templates/)).
2. Leave a cell **empty** if you haven't verified it. Empty means "unknown", never 0 or false.
3. Cite at least one URL in `sources` (separate several with ` | `).
4. Save as **CSV UTF-8**, with `upc`/`mpn` formatted as Text so leading zeros survive.
5. Run `npm run validate`. Errors name the file, row and column, e.g. `barrels.csv row 5, gasJournalIn: expected 0.625 | 0.75 | 0.875 | 0.936, got 0.7`.

Full column rules and spreadsheet gotchas: [docs/adding-parts.md](docs/adding-parts.md).

## How to add a rule

1. Add any new spec fields to `src/types/parts.ts` (optional fields only). Each becomes a CSV column with the same name. Add it to the header of the category's CSV and its template in `docs/csv-templates/`.
2. Add the rule to `src/compat/rules.ts`. Return `unknown` whenever a needed spec is missing.
3. Add tests to `src/compat/rules.test.ts`: one passing case, one failing case, one unknown case.
4. Describe it in `docs/compatibility-rules.md`.

## Disclaimer

Compatibility results are guidance, not a guarantee. Confirm fit with the manufacturer and follow federal, state and local law. This project does not sell parts.
