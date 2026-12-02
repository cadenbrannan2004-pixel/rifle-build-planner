import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../types/parts';
import { CATEGORY_FILES, PREBUILT_COLUMNS, columnNamesFor, parsePartsCsv } from './csv';
import { loadCatalog } from './index';

// factoryOnly is optional, so these headers leave it out; the column-order test adds it back.
const SHARED = 'id,brand,name,mpn,upc,weightOz,sources,verified,sample,notes';
const withFactoryOnly = (h: string) => h.replace(',sample,', ',sample,factoryOnly,');
const BARREL_HEADER = `${SHARED},caliber,lengthIn,gasSystem,gasJournalIn,muzzleThread,extension`;
const GAS_BLOCK_HEADER = `${SHARED},boreIn,profile,adjustable,outerDiameterIn`;

/** Parse a barrels.csv with the given data lines; expects no issues and returns the parts. */
function barrels(...lines: string[]) {
  const { rows, issues } = parsePartsCsv('barrels.csv', [BARREL_HEADER, ...lines].join('\n'));
  expect(issues).toEqual([]);
  return rows.map((r) => r.part);
}

describe('CSV columns', () => {
  it('puts shared columns first, then spec columns named exactly as in the schema', () => {
    expect(columnNamesFor('barrel').join(',')).toBe(withFactoryOnly(BARREL_HEADER));
    expect(columnNamesFor('gasBlock').join(',')).toBe(withFactoryOnly(GAS_BLOCK_HEADER));
  });

  const templates = import.meta.glob<string>('../../docs/csv-templates/*.csv', {
    query: '?raw',
    import: 'default',
    eager: true,
  });
  it.each(CATEGORIES)('docs/csv-templates has an up-to-date template for %s', (c) => {
    const text = templates[`../../docs/csv-templates/${CATEGORY_FILES[c]}`];
    expect(text?.trim()).toBe(columnNamesFor(c).join(','));
  });
  it('docs/csv-templates has an up-to-date prebuilts template', () => {
    expect(templates['../../docs/csv-templates/prebuilts.csv']?.trim()).toBe(PREBUILT_COLUMNS.join(','));
  });
});

describe('CSV cell conversion', () => {
  it('treats an empty cell as an omitted field (never 0, false or "")', () => {
    const [p] = barrels('b1,Brand,Barrel,,,,,,,,,,,,,');
    expect(p).toBeDefined();
    expect(p!.specs).toStrictEqual({});
    expect('weightOz' in p!).toBe(false);
    expect('mpn' in p!).toBe(false);
    expect('upc' in p!).toBe(false);
    expect('notes' in p!).toBe(false);
    // Fields with schema defaults get their default, exactly as with JSON.
    expect(p!.sources).toEqual([]);
    expect(p!.verified).toBe(false);
    expect(p!.sample).toBe(false);
  });

  it('parses numeric columns as numbers, including union-of-literal columns', () => {
    const [p] = barrels('b1,Brand,Barrel,,,26.5,,,true,,,14.5,,0.750,,');
    expect(p!.weightOz).toBe(26.5);
    expect(p!.category === 'barrel' && p!.specs.lengthIn).toBe(14.5);
    expect(p!.category === 'barrel' && p!.specs.gasJournalIn).toBe(0.75);
  });

  it.each([
    ['true', true],
    ['TRUE', true],
    ['Yes', true],
    ['y', true],
    ['1', true],
    ['false', false],
    ['False', false],
    ['NO', false],
    ['n', false],
    ['0', false],
  ])('accepts boolean %s', (cell, expected) => {
    const { rows, issues } = parsePartsCsv('gas-blocks.csv', `${GAS_BLOCK_HEADER}\ng1,B,N,,,,,,true,,,,${cell},`);
    expect(issues).toEqual([]);
    const p = rows[0]!.part;
    expect(p.category === 'gasBlock' && p.specs.adjustable).toBe(expected);
  });

  it('keeps upc and mpn as strings exactly as written (leading zeros preserved)', () => {
    const [p] = barrels('b1,Brand,Barrel,00123,012345678905,,,,true,,,,,,,');
    expect(p!.upc).toBe('012345678905');
    expect(p!.mpn).toBe('00123');
  });

  it('splits sources on " | " into an array', () => {
    const [p] = barrels('b1,Brand,Barrel,,,,https://a.example/x | https://b.example/y,,,,,,,,,');
    expect(p!.sources).toEqual(['https://a.example/x', 'https://b.example/y']);
  });

  it('trims whitespace on every cell', () => {
    const [p] = barrels(' b1 , Brand ,  Barrel , ABC ,,  26 ,, yes ,,,  5.56 NATO ,,,,,');
    expect(p).toMatchObject({ id: 'b1', brand: 'Brand', name: 'Barrel', mpn: 'ABC', weightOz: 26, verified: true });
    expect(p!.category === 'barrel' && p!.specs.caliber).toBe('5.56 NATO');
  });

  it('handles quoted names with commas and escaped double quotes', () => {
    const [p] = barrels('b1,Brand,"Sample 16"" Barrel, Mid-Length, 1:7 twist",,,,,,true,,,,,,,');
    expect(p!.name).toBe('Sample 16" Barrel, Mid-Length, 1:7 twist');
  });

  it('ignores a UTF-8 BOM, Windows/Mac line endings and blank trailing lines', () => {
    const line = 'b1,Brand,Barrel,,,,,,true,,,,,,,';
    for (const nl of ['\r\n', '\r', '\n']) {
      const text = '﻿' + [BARREL_HEADER, line, '', ''].join(nl);
      const { rows, issues } = parsePartsCsv('barrels.csv', text);
      expect(issues).toEqual([]);
      expect(rows.map((r) => r.part.id)).toEqual(['b1']);
    }
  });
});

describe('CSV issues', () => {
  it('names file, spreadsheet row and column for a bad value', () => {
    const text = [
      BARREL_HEADER,
      'b1,B,N,,,,,,true,,,,,,,',
      'b2,B,N,,,,,,true,,,,,,,',
      '',
      'b3,B,N,,,,,,true,,,,,0.7,,', // spreadsheet row 5
    ].join('\n');
    const { rows, issues } = parsePartsCsv('barrels.csv', text);
    expect(issues).toEqual(['barrels.csv row 5, gasJournalIn: expected 0.625 | 0.75 | 0.875 | 0.936, got 0.7']);
    expect(rows.map((r) => r.part.id)).toEqual(['b1', 'b2']);
  });

  it('reports values that are not numbers or booleans', () => {
    const { issues } = parsePartsCsv('gas-blocks.csv', `${GAS_BLOCK_HEADER}\ng1,B,N,,,heavy,,,true,,,,maybe,`);
    expect(issues).toEqual([
      'gas-blocks.csv row 2, weightOz: expected a number, got heavy',
      'gas-blocks.csv row 2, adjustable: expected true/false (or yes/no, y/n, 1/0), got maybe',
    ]);
  });

  it('reports an unknown column header', () => {
    const { rows, issues } = parsePartsCsv('barrels.csv', `${BARREL_HEADER},twist\nb1,B,N,,,,,,true,,,,,,,,1:7`);
    expect(rows).toEqual([]);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatch(/^barrels\.csv: unknown column "twist"/);
  });

  it('reports a missing required column', () => {
    const { issues } = parsePartsCsv('barrels.csv', 'id,brand\nb1,B');
    expect(issues).toEqual(['barrels.csv: missing required column "name"']);
  });

  it('reports an unknown file name', () => {
    const { issues } = parsePartsCsv('stocks.csv', BARREL_HEADER);
    expect(issues[0]).toMatch(/^stocks\.csv: file name doesn't match a category/);
  });

  it('reports duplicate ids across files and real parts without sources', () => {
    const { parts, issues } = loadCatalog({
      './parts/barrels.csv': `${BARREL_HEADER}\ndup,B,N,,,,,,true,,,,,,,`,
      './parts/gas-blocks.csv': `${GAS_BLOCK_HEADER}\nreal-part,B,N,,,,,,,,,,,\ndup,B,N,,,,,,true,,,,,`,
    });
    expect(parts.map((p) => p.id)).toEqual(['dup', 'real-part']);
    expect(issues.map((i) => i.message)).toEqual([
      'gas-blocks.csv row 2, sources: "real-part" has no sources. Real parts must cite where their specs came from.',
      'gas-blocks.csv row 3, id: duplicate id "dup" (first used in barrels.csv row 2)',
    ]);
  });
});
