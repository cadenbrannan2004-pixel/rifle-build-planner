/** `npm run validate` runs this file: every part file must pass the schema. */
import { describe, expect, it } from 'vitest';
import { ALL_PARTS, CATALOG_ISSUES } from './index';

describe('part data', () => {
  it('has no schema errors, duplicate ids or missing sources', () => {
    expect(CATALOG_ISSUES).toEqual([]);
  });

  it('loads at least one part', () => {
    expect(ALL_PARTS.length).toBeGreaterThan(0);
  });
});
