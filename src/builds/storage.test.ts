import { describe, expect, it } from 'vitest';
import { getFixturePart } from '../test/fixtures';
import { decodeHash, encodeHash, fromIds } from './storage';

describe('share links', () => {
  it('round-trips through the URL hash', () => {
    const ids = { barrel: 'sample-barrel-16-mid-556', bcg: 'sample-bcg-556-m16' };
    expect(decodeHash(encodeHash(ids))).toEqual(ids);
  });

  it('drops unknown ids and parts placed in the wrong slot', () => {
    const build = fromIds({ barrel: 'does-not-exist', bcg: 'sample-barrel-16-mid-556' }, getFixturePart);
    expect(build).toEqual({});
  });

  it('keeps parts that exist and sit in their own slot', () => {
    const build = fromIds({ barrel: 'sample-barrel-16-mid-556' }, getFixturePart);
    expect(build.barrel?.id).toBe('sample-barrel-16-mid-556');
  });
});
