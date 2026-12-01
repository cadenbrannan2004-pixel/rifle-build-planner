// JSON -> CSV migration helper. Usage: npx --yes tsx scripts/json-to-csv.ts [inputDir] [outputDir]
// Defaults to src/data/parts for both; overwrites same-named CSVs.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { categoryForFile, partsToCsv } from '../src/data/csv';

const inputDir = process.argv[2] ?? 'src/data/parts';
const outputDir = process.argv[3] ?? inputDir;

const jsonFiles = readdirSync(inputDir).filter((f) => f.endsWith('.json'));
if (jsonFiles.length === 0) {
  console.error(`No .json files in ${inputDir}`);
  process.exit(1);
}

let failed = false;
for (const file of jsonFiles) {
  const csvName = basename(file, '.json') + '.csv';
  const category = categoryForFile(csvName);
  if (!category) {
    console.error(`Skipping ${file}: ${csvName} isn't a known category file name`);
    failed = true;
    continue;
  }
  const parts = JSON.parse(readFileSync(join(inputDir, file), 'utf8')) as Record<string, unknown>[];
  for (const p of parts) {
    if (p.category !== undefined && p.category !== category) {
      console.error(`${file}: "${String(p.id)}" has category ${String(p.category)}, expected ${category}`);
      failed = true;
    }
  }
  writeFileSync(join(outputDir, csvName), partsToCsv(category, parts));
  console.log(`${file} -> ${csvName} (${parts.length} parts)`);
}
process.exit(failed ? 1 : 0);
