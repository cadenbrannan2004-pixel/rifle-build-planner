import { describe, expect, it } from 'vitest';
import { getFixturePart } from '../test/fixtures';
import { PREBUILT_COLUMNS, parsePartsCsv } from './csv';
import { loadPrebuilts } from './index';

const HEADER = PREBUILT_COLUMNS.join(',');
const row = (cells: Record<string, string>) => PREBUILT_COLUMNS.map((c) => cells[c] ?? '').join(',');
const load = (...rows: Record<string, string>[]) => loadPrebuilts([HEADER, ...rows.map(row)].join('\n'), getFixturePart);
const ok = { id: 'x-upper', brand: 'X', name: 'X Upper', sources: 'https://example.com' };

describe('complete uppers (prebuilts.csv)', () => {
  it('loads a row and maps slot columns to part ids; empty slots stay unknown', () => {
    const { prebuilts, issues } = load({ ...ok, verified: 'yes', barrel: 'sample-barrel-16-mid-556', bcg: 'sample-bcg-556-m16' });
    expect(issues).toEqual([]);
    expect(prebuilts[0]).toMatchObject({ verified: true, parts: { barrel: 'sample-barrel-16-mid-556', bcg: 'sample-bcg-556-m16' } });
    expect(prebuilts[0]!.parts.gasBlock).toBeUndefined();
  });

  it('rejects unknown part ids, parts in the wrong slot, and missing sources', () => {
    const { prebuilts, issues } = load(
      { ...ok, id: 'a', barrel: 'does-not-exist' },
      { ...ok, id: 'b', bcg: 'sample-barrel-16-mid-556' },
      { ...ok, id: 'c', sources: '', barrel: 'sample-barrel-16-mid-556' },
      { ...ok, id: 'd' },
    );
    expect(prebuilts).toEqual([]);
    expect(issues.map((i) => i.message)).toEqual([
      'prebuilts.csv row 2, barrel: no part with id "does-not-exist"',
      'prebuilts.csv row 3, bcg: "sample-barrel-16-mid-556" is a barrel',
      'prebuilts.csv row 4, sources: "c" has no sources',
      'prebuilts.csv row 5: "d" lists no parts',
    ]);
  });

  it('reports unknown and missing columns', () => {
    const { issues } = loadPrebuilts('id,brand,name,color\n', getFixturePart);
    expect(issues.map((i) => i.message).join(' ')).toMatch(/unknown columns color.*missing columns mpn/s);
  });
});

describe('factoryOnly', () => {
  it('defaults to false and parses true', () => {
    const csv = 'id,brand,name,sample,factoryOnly\na,X,A,true,\nb,X,B,true,true\n';
    expect(parsePartsCsv('barrels.csv', csv).rows.map((r) => r.part.factoryOnly)).toEqual([false, true]);
  });
});
