import { describe, expect, it } from 'vitest';
import { getFixturePart } from '../test/fixtures';
import type { Build, Part } from '../types/parts';
import { checkBuild, previewPart } from './engine';

/** Build from fixture part ids (src/test/fixtures/parts). */
const build = (...ids: string[]): Build => {
  const b: Record<string, Part> = {};
  for (const id of ids) {
    const p = getFixturePart(id);
    if (!p) throw new Error(`no fixture part ${id}`);
    b[p.category] = p;
  }
  return b as Build;
};
const statusOf = (b: Build, ruleId: string) => checkBuild(b).find((r) => r.ruleId === ruleId)?.status;

describe('compatibility rules', () => {
  it('bolt face: 5.56 + standard ok, Grendel barrel + 5.56 BCG error', () => {
    expect(statusOf(build('sample-barrel-16-mid-556', 'sample-bcg-556-m16'), 'barrel-bcg-bolt-face')).toBe('ok');
    expect(statusOf(build('sample-barrel-18-rifle-grendel', 'sample-bcg-556-m16'), 'barrel-bcg-bolt-face')).toBe('error');
  });

  it('muzzle thread: match ok, mismatch error, missing unknown', () => {
    expect(statusOf(build('sample-barrel-16-mid-556', 'sample-flash-hider-556-12x28'), 'barrel-muzzle-thread')).toBe('ok');
    expect(statusOf(build('sample-barrel-16-mid-556', 'sample-flash-hider-30cal-58x24'), 'barrel-muzzle-thread')).toBe('error');
    expect(statusOf(build('sample-barrel-16-incomplete', 'sample-flash-hider-556-12x28'), 'barrel-muzzle-thread')).toBe('unknown');
  });

  it('muzzle bore: 5.56 device on 300 BLK is an error, .30 device on 5.56 is a warning', () => {
    expect(statusOf(build('sample-barrel-9-pistol-300blk', 'sample-brake-556-58x24'), 'barrel-muzzle-bore')).toBe('error');
    expect(statusOf(build('sample-barrel-16-mid-556', 'sample-flash-hider-30cal-12x28'), 'barrel-muzzle-bore')).toBe('warn');
  });

  it('gas journal and tube length', () => {
    expect(statusOf(build('sample-barrel-16-mid-556', 'sample-gas-block-lp-750'), 'barrel-gas-block-journal')).toBe('ok');
    expect(statusOf(build('sample-barrel-16-mid-556', 'sample-gas-block-lp-625'), 'barrel-gas-block-journal')).toBe('error');
    expect(statusOf(build('sample-barrel-16-mid-556', 'sample-gas-tube-carbine'), 'barrel-gas-tube-length')).toBe('error');
  });

  it('proprietary upper only takes its own handguard', () => {
    expect(statusOf(build('sample-upper-proprietary-x', 'sample-handguard-system-x-12'), 'upper-handguard-interface')).toBe('ok');
    expect(statusOf(build('sample-upper-proprietary-x', 'sample-handguard-15-mlok'), 'upper-handguard-interface')).toBe('error');
    expect(statusOf(build('sample-upper-milspec-m4', 'sample-handguard-system-x-12'), 'upper-handguard-interface')).toBe('error');
  });

  it('gas block under handguard', () => {
    const fsbUnderLong = build('sample-barrel-16-mid-556', 'sample-gas-block-fsb-750', 'sample-handguard-15-mlok');
    expect(statusOf(fsbUnderLong, 'gas-block-under-handguard')).toBe('error');
    const fitsInside = build('sample-barrel-16-mid-556', 'sample-gas-block-lp-750', 'sample-handguard-15-mlok');
    expect(statusOf(fitsInside, 'gas-block-under-handguard')).toBe('ok');
    const tooWide = build('sample-barrel-16-mid-556', 'sample-gas-block-lp-adj-750', 'sample-handguard-13-slim');
    expect(statusOf(tooWide, 'gas-block-under-handguard')).toBe('error');
  });

  it('short barrel gets an NFA warning; 16" gets nothing', () => {
    expect(statusOf(build('sample-barrel-10-5-carbine-556'), 'barrel-length-nfa')).toBe('warn');
    expect(statusOf(build('sample-barrel-16-mid-556'), 'barrel-length-nfa')).toBeUndefined();
  });

  it('a complete matching build has no errors or warnings', () => {
    const b = build(
      'sample-upper-milspec-m4',
      'sample-barrel-16-mid-556',
      'sample-gas-block-lp-750',
      'sample-gas-tube-mid',
      'sample-handguard-15-mlok',
      'sample-flash-hider-556-12x28',
      'sample-bcg-556-m16',
      'sample-charging-handle-std',
    );
    expect(checkBuild(b).filter((r) => r.status !== 'ok')).toEqual([]);
  });

  it('previewPart reports only results for the candidate slot', () => {
    const b = build('sample-barrel-16-mid-556');
    const p = previewPart(b, getFixturePart('sample-gas-block-lp-625')!);
    expect(p.status).toBe('error');
    expect(p.results.every((r) => r.slots.includes('gasBlock'))).toBe(true);
  });
});
