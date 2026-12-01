/**
 * Loads every CSV file in ./parts (one file per category), converts and validates each row
 * against the schema, and exposes the catalog. Problems are collected as CATALOG_ISSUES,
 * which `npm run validate` / `npm test` require to be empty.
 *
 * CSV is the single source of truth. See src/data/csv.ts for the column and cell rules.
 */
import { type Category, type Part } from '../types/parts';
import { parsePartsCsv } from './csv';

const files = import.meta.glob<string>('./parts/*.csv', { query: '?raw', import: 'default', eager: true });

export interface CatalogIssue {
  file: string;
  message: string;
}

const fileNameOf = (key: string) => key.split('/').pop() ?? key;

/** @param input map of file path (e.g. "./parts/barrels.csv") to raw CSV text. Defaults to the bundled catalog. */
export function loadCatalog(input: Record<string, string> = files): { parts: Part[]; issues: CatalogIssue[] } {
  const parts: Part[] = [];
  const issues: CatalogIssue[] = [];
  const seen = new Map<string, string>(); // id -> "file row N"

  for (const [file, text] of Object.entries(input)) {
    const name = fileNameOf(file);
    const parsed = parsePartsCsv(name, text);
    for (const message of parsed.issues) issues.push({ file, message });

    for (const { part: p, row } of parsed.rows) {
      const here = `${name} row ${row}`;
      const first = seen.get(p.id);
      if (first) {
        issues.push({ file, message: `${here}, id: duplicate id "${p.id}" (first used in ${first})` });
        continue;
      }
      seen.set(p.id, here);
      if (!p.sample && p.sources.length === 0) {
        issues.push({
          file,
          message: `${here}, sources: "${p.id}" has no sources. Real parts must cite where their specs came from.`,
        });
      }
      parts.push(p);
    }
  }
  return { parts, issues };
}

const catalog = loadCatalog();
if (catalog.issues.length && import.meta.env.DEV) {
  console.error('Part data problems:', catalog.issues);
}

export const ALL_PARTS: Part[] = catalog.parts;
export const CATALOG_ISSUES = catalog.issues;

const byId = new Map(ALL_PARTS.map((p) => [p.id, p]));
export const getPart = (id: string) => byId.get(id);
export const partsIn = (category: Category) => ALL_PARTS.filter((p) => p.category === category);
