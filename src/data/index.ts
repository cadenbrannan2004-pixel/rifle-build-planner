// The only code that loads part data. Tests require CATALOG_ISSUES to be empty.
import { type Category, type Part, type Prebuilt } from '../types/parts';
import { parsePartsCsv, parsePrebuiltsCsv } from './csv';
import prebuiltsCsv from './prebuilts.csv?raw';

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

/** Complete uppers. Every slot must name an existing part of that slot's category. */
export function loadPrebuilts(text: string, lookup: (id: string) => Part | undefined): { prebuilts: Prebuilt[]; issues: CatalogIssue[] } {
  const file = 'prebuilts.csv';
  const parsed = parsePrebuiltsCsv(file, text);
  const issues: CatalogIssue[] = parsed.issues.map((message) => ({ file, message }));
  const prebuilts: Prebuilt[] = [];
  const seen = new Set<string>();
  for (const { prebuilt: b, row } of parsed.rows) {
    const here = `${file} row ${row}`;
    const before = issues.length;
    if (seen.has(b.id)) issues.push({ file, message: `${here}, id: duplicate id "${b.id}"` });
    if (b.sources.length === 0) issues.push({ file, message: `${here}, sources: "${b.id}" has no sources` });
    if (Object.keys(b.parts).length === 0) issues.push({ file, message: `${here}: "${b.id}" lists no parts` });
    for (const [slot, id] of Object.entries(b.parts)) {
      const part = lookup(id);
      if (!part) issues.push({ file, message: `${here}, ${slot}: no part with id "${id}"` });
      else if (part.category !== slot) issues.push({ file, message: `${here}, ${slot}: "${id}" is a ${part.category}` });
    }
    seen.add(b.id);
    if (issues.length === before) prebuilts.push(b);
  }
  return { prebuilts, issues };
}

const catalog = loadCatalog();
export const ALL_PARTS: Part[] = catalog.parts;

const byId = new Map(ALL_PARTS.map((p) => [p.id, p]));
export const getPart = (id: string) => byId.get(id);
/** Parts a user can pick for a slot. Factory-only parts appear only through their complete upper. */
export const partsIn = (category: Category) => ALL_PARTS.filter((p) => p.category === category && !p.factoryOnly);

const prebuilts = loadPrebuilts(prebuiltsCsv, getPart);
export const PREBUILTS: Prebuilt[] = prebuilts.prebuilts;
export const CATALOG_ISSUES = [...catalog.issues, ...prebuilts.issues];
if (CATALOG_ISSUES.length && import.meta.env.DEV) {
  console.error('Part data problems:', CATALOG_ISSUES);
}
