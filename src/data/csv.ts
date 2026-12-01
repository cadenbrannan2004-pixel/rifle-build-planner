/**
 * CSV <-> Part conversion. The part catalog is one CSV file per category
 * (src/data/parts/*.csv) so it can be edited in Excel, Numbers or Google Sheets.
 *
 * Column layout and cell types are derived from the Zod schemas in
 * src/types/parts.ts, so adding a spec field there automatically adds a column.
 *
 * Pure functions only (no Vite APIs) so scripts and tests can use them too.
 */
import Papa from 'papaparse';
import { z } from 'zod';
import { CATEGORIES, Part, type Category } from '../types/parts';

// ---------- File name <-> category ----------

/** Which CSV file holds each category. The file name IS the category; there is no category column. */
export const CATEGORY_FILES: Record<Category, string> = {
  upper: 'uppers.csv',
  barrel: 'barrels.csv',
  gasBlock: 'gas-blocks.csv',
  gasTube: 'gas-tubes.csv',
  handguard: 'handguards.csv',
  muzzleDevice: 'muzzle-devices.csv',
  bcg: 'bcgs.csv',
  chargingHandle: 'charging-handles.csv',
};

export function categoryForFile(fileName: string): Category | undefined {
  return CATEGORIES.find((c) => CATEGORY_FILES[c] === fileName);
}

// ---------- Columns, derived from the schema ----------

/** Separator for multiple values in one cell (used by `sources`). */
export const LIST_SEPARATOR = ' | ';

/** Fields that exist on every part but never appear as columns. */
const IMPLIED_FIELDS = new Set(['category', 'platform', 'specs']);

type CellKind = 'string' | 'number' | 'boolean' | 'list';

interface Column {
  name: string;
  /** true for spec columns (stored under part.specs). */
  spec: boolean;
  kind: CellKind;
  /** Header must be present (field has no default and isn't optional). */
  required: boolean;
  /** For enums / literal unions: the allowed values, used in error messages. */
  allowed?: readonly (string | number)[];
}

type AnySchema = z.ZodType & { def: { type: string; [k: string]: unknown } };

function describe(schema: AnySchema, name: string): Omit<Column, 'name' | 'spec' | 'required'> {
  const def = schema.def;
  switch (def.type) {
    case 'optional':
    case 'default':
    case 'nullable':
      return describe(def.innerType as AnySchema, name);
    case 'string':
      return { kind: 'string' };
    case 'number':
      return { kind: 'number' };
    case 'boolean':
      return { kind: 'boolean' };
    case 'enum':
      return { kind: 'string', allowed: Object.values(def.entries as Record<string, string>) };
    case 'literal': {
      const values = def.values as (string | number)[];
      return { kind: values.every((v) => typeof v === 'number') ? 'number' : 'string', allowed: values };
    }
    case 'union': {
      const parts = (def.options as AnySchema[]).map((o) => describe(o, name));
      const kinds = new Set(parts.map((p) => p.kind));
      if (kinds.size !== 1) break;
      return { kind: parts[0]!.kind, allowed: parts.flatMap((p) => p.allowed ?? []) };
    }
    case 'array':
      if (describe(def.element as AnySchema, name).kind === 'string') return { kind: 'list' };
      break;
  }
  throw new Error(`csv.ts: don't know how to store field "${name}" (${def.type}) in a CSV cell`);
}

function isRequired(schema: AnySchema): boolean {
  return schema.def.type !== 'optional' && schema.def.type !== 'default';
}

function schemaFor(category: Category): z.ZodObject {
  const found = Part.options.find((o) => o.shape.category.value === category);
  if (!found) throw new Error(`No schema for category ${category}`);
  return found as unknown as z.ZodObject;
}

const columnCache = new Map<Category, Column[]>();

/** All columns for a category, in file order: shared columns, then spec columns. */
export function columnsFor(category: Category): Column[] {
  const cached = columnCache.get(category);
  if (cached) return cached;
  const shape = schemaFor(category).shape as Record<string, AnySchema>;
  const specShape = (shape.specs as unknown as z.ZodObject).shape as Record<string, AnySchema>;
  const make = (name: string, schema: AnySchema, spec: boolean): Column => ({
    name,
    spec,
    required: isRequired(schema),
    ...describe(schema, name),
  });
  const cols = [
    ...Object.entries(shape)
      .filter(([k]) => !IMPLIED_FIELDS.has(k))
      .map(([k, s]) => make(k, s, false)),
    ...Object.entries(specShape).map(([k, s]) => make(k, s, true)),
  ];
  columnCache.set(category, cols);
  return cols;
}

export const columnNamesFor = (category: Category) => columnsFor(category).map((c) => c.name);

// ---------- Cell conversion ----------

const NUMBER_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;
const TRUE_WORDS = new Set(['true', 'yes', 'y', '1']);
const FALSE_WORDS = new Set(['false', 'no', 'n', '0']);

type Converted = { ok: true; value: unknown } | { ok: false; message: string };

/** Convert one trimmed, non-empty cell. */
export function convertCell(col: Pick<Column, 'kind'>, cell: string): Converted {
  switch (col.kind) {
    case 'string':
      return { ok: true, value: cell };
    case 'number':
      return NUMBER_RE.test(cell)
        ? { ok: true, value: Number(cell) }
        : { ok: false, message: `expected a number, got ${cell}` };
    case 'boolean': {
      const w = cell.toLowerCase();
      if (TRUE_WORDS.has(w)) return { ok: true, value: true };
      if (FALSE_WORDS.has(w)) return { ok: true, value: false };
      return { ok: false, message: `expected true/false (or yes/no, y/n, 1/0), got ${cell}` };
    }
    case 'list':
      return {
        ok: true,
        value: cell
          .split(LIST_SEPARATOR.trim())
          .map((s) => s.trim())
          .filter(Boolean),
      };
  }
}

// ---------- Parsing a file ----------

export interface ParsedRow {
  part: Part;
  /** Spreadsheet row number (header = row 1). */
  row: number;
}

export interface ParsedFile {
  rows: ParsedRow[];
  /** Human-readable problems, each naming the file (and row/column where known). */
  issues: string[];
}

/**
 * Parse one category CSV. Never throws on bad data: problems are returned as issues
 * and the offending rows are left out.
 */
export function parsePartsCsv(fileName: string, text: string): ParsedFile {
  const issues: string[] = [];
  const rows: ParsedRow[] = [];
  const category = categoryForFile(fileName);
  if (!category) {
    const expected = Object.values(CATEGORY_FILES).join(', ');
    return { rows, issues: [`${fileName}: file name doesn't match a category. Expected one of: ${expected}`] };
  }

  const parsed = Papa.parse<string[]>(text.replace(/^﻿/, ''), { header: false, skipEmptyLines: false });
  for (const e of parsed.errors) {
    issues.push(`${fileName}${e.row !== undefined ? ` row ${e.row + 1}` : ''}: CSV syntax problem: ${e.message}`);
  }

  const [headerRow = [], ...dataRows] = parsed.data;
  const header = headerRow.map((h) => h.trim());
  const columns = columnsFor(category);
  const byName = new Map(columns.map((c) => [c.name, c]));

  // Header checks.
  let headerOk = true;
  const seen = new Set<string>();
  header.forEach((h, i) => {
    if (h === '') {
      // An empty header is fine only if that whole column is empty (spreadsheets sometimes add one).
      if (dataRows.some((r) => (r[i] ?? '').trim() !== '')) {
        issues.push(`${fileName}: column ${i + 1} has data but no header`);
        headerOk = false;
      }
      return;
    }
    if (!byName.has(h)) {
      issues.push(`${fileName}: unknown column "${h}". Allowed columns: ${columns.map((c) => c.name).join(', ')}`);
      headerOk = false;
    }
    if (seen.has(h)) {
      issues.push(`${fileName}: column "${h}" appears more than once`);
      headerOk = false;
    }
    seen.add(h);
  });
  for (const c of columns) {
    if (c.required && !seen.has(c.name)) {
      issues.push(`${fileName}: missing required column "${c.name}"`);
      headerOk = false;
    }
  }
  if (!headerOk) return { rows, issues };

  dataRows.forEach((cells, i) => {
    const rowNum = i + 2;
    if (cells.every((c) => c.trim() === '')) return; // blank line
    const where = (col: string) => `${fileName} row ${rowNum}, ${col}`;

    const extra = cells.slice(header.length).filter((c) => c.trim() !== '');
    if (extra.length) {
      issues.push(`${fileName} row ${rowNum}: has ${cells.length} cells but the header has ${header.length} columns`);
      return;
    }

    const obj: Record<string, unknown> = { platform: 'ar15', category };
    const specs: Record<string, unknown> = {};
    const raw: Record<string, string> = {};
    const failed = new Set<string>();

    header.forEach((h, j) => {
      const col = byName.get(h);
      const cell = (cells[j] ?? '').trim();
      if (!col || cell === '') return; // empty cell = field omitted
      raw[h] = cell;
      const result = convertCell(col, cell);
      if (!result.ok) {
        issues.push(`${where(h)}: ${result.message}`);
        failed.add(h);
        return;
      }
      (col.spec ? specs : obj)[h] = result.value;
    });
    obj.specs = specs;

    const check = Part.safeParse(obj);
    if (!check.success) {
      for (const issue of check.error.issues) {
        const path = issue.path.filter((p) => p !== 'specs');
        const colName = String(path[0] ?? '');
        if (failed.has(colName)) continue; // already reported
        const col = byName.get(colName);
        const got = raw[colName];
        const expected =
          col?.allowed && got !== undefined ? `expected ${col.allowed.join(' | ')}` : issue.message;
        const gotText = got !== undefined ? `, got ${got}` : '';
        issues.push(`${colName ? where(colName) : `${fileName} row ${rowNum}`}: ${expected}${gotText}`);
      }
      return;
    }
    if (failed.size) return;
    rows.push({ part: check.data, row: rowNum });
  });

  return { rows, issues };
}

// ---------- Writing (used by scripts/json-to-csv.ts) ----------

function cellText(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (Array.isArray(value)) return value.join(LIST_SEPARATOR);
  return String(value);
}

/** Serialize parts of one category to CSV text in the standard column layout. */
export function partsToCsv(category: Category, parts: readonly Record<string, unknown>[]): string {
  const columns = columnsFor(category);
  const data = parts.map((p) => {
    const specs = (p.specs ?? {}) as Record<string, unknown>;
    return columns.map((c) => cellText(c.spec ? specs[c.name] : p[c.name]));
  });
  return Papa.unparse({ fields: columns.map((c) => c.name), data }, { newline: '\n' }) + '\n';
}
