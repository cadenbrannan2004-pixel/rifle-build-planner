import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import Papa from 'papaparse';

const PARTS_DIR = 'src/data/parts';
const PROGRESS = 'tracker/progress.csv';
const BRANDS = 'tracker/brands.csv';
const LAUNCH = new Date('2027-03-01');

// Same labels as CATEGORY_LABELS in src/types/parts.ts.
const LABEL_FOR_FILE = {
  'uppers.csv': 'Upper Receiver',
  'barrels.csv': 'Barrel',
  'gas-blocks.csv': 'Gas Block',
  'gas-tubes.csv': 'Gas Tube',
  'handguards.csv': 'Handguard',
  'muzzle-devices.csv': 'Muzzle Device',
  'bcgs.csv': 'Bolt Carrier Group',
  'charging-handles.csv': 'Charging Handle',
};

const read = (path) => Papa.parse(readFileSync(path, 'utf8'), { header: true, skipEmptyLines: true });
const write = (path, parsed) =>
  writeFileSync(path, Papa.unparse(parsed.data, { columns: parsed.meta.fields, newline: '\n' }) + '\n');
const isTrue = (cell) => String(cell ?? '').trim().toLowerCase() === 'true';

// Count real parts per category and per brand.
const byCategory = {};
const byBrand = {};
for (const file of readdirSync(PARTS_DIR).filter((f) => f.endsWith('.csv'))) {
  const label = LABEL_FOR_FILE[file];
  if (!label) throw new Error(`${PARTS_DIR}/${file} has no category label in scripts/tracker.mjs`);
  for (const part of read(`${PARTS_DIR}/${file}`).data) {
    if (isTrue(part.sample) || isTrue(part.factoryOnly)) continue;
    const verified = isTrue(part.verified) ? 1 : 0;
    const c = (byCategory[label] ??= { entered: 0, verified: 0 });
    const b = (byBrand[(part.brand ?? '').trim()] ??= { entered: 0, verified: 0 });
    c.entered++, c.verified += verified, b.entered++, b.verified += verified;
  }
}

// Progress: keep Target, recompute the rest.
const progress = read(PROGRESS);
let target = 0, entered = 0, verified = 0;
for (const row of progress.data) {
  if (row.Category === 'Total') continue;
  const c = byCategory[row.Category] ?? { entered: 0, verified: 0 };
  const t = Number(row.Target) || 0;
  Object.assign(row, { Entered: c.entered, Verified: c.verified, Remaining: Math.max(t - c.entered, 0) });
  target += t, entered += c.entered, verified += c.verified;
}
const total = progress.data.find((r) => r.Category === 'Total');
if (!total) throw new Error(`${PROGRESS} needs a "Total" row`);
const noRow = Object.keys(byCategory).filter((c) => !progress.data.some((r) => r.Category === c));
if (noRow.length) throw new Error(`${PROGRESS} has no row for: ${noRow.join(', ')} (check the Category spelling)`);
Object.assign(total, { Target: target, Entered: entered, Verified: verified, Remaining: Math.max(target - entered, 0) });
write(PROGRESS, progress);

// Brands: recompute the two count columns.
const brands = read(BRANDS);
const brandOf = (row) => (row.Brand ?? '').trim();
const dupes = brands.data.map(brandOf).filter((name, i, all) => name && all.indexOf(name) !== i);
if (dupes.length) throw new Error(`${BRANDS} lists these brands more than once: ${[...new Set(dupes)].join(', ')}`);
for (const row of brands.data) {
  const b = byBrand[brandOf(row)] ?? { entered: 0, verified: 0 };
  row['Parts entered'] = b.entered;
  row['Parts verified'] = b.verified;
}
write(BRANDS, brands);

const weeksLeft = Math.max((LAUNCH - Date.now()) / (7 * 864e5), 1);
console.log(`Parts entered: ${entered} of ${target} (${verified} verified).`);
console.log(`Needed per week until ${LAUNCH.toISOString().slice(0, 10)}: ${Math.ceil(total.Remaining / weeksLeft)}.`);
const unknown = Object.keys(byBrand).filter((name) => !brands.data.some((r) => brandOf(r) === name));
if (unknown.length) console.log(`Brands in the catalog but not in ${BRANDS} (add them or fix the spelling): ${unknown.join(', ')}`);
