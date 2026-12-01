/**
 * Reference facts the rules rely on. Keep these small, sourced and reviewed:
 * a wrong value here is wrong for every build.
 */
import type { BoltFamily, Caliber, GasSystem } from '../types/parts';

/** Bullet diameter in inches for each caliber. */
export const BORE_IN: Record<Caliber, number> = {
  '5.56 NATO': 0.224,
  '.223 Wylde': 0.224,
  '.223 Rem': 0.224,
  '.224 Valkyrie': 0.224,
  '6mm ARC': 0.243,
  '6.5 Grendel': 0.264,
  '6.8 SPC': 0.277,
  '300 BLK': 0.308,
};

/** Which bolt face each caliber needs. */
export const BOLT_FOR: Record<Caliber, BoltFamily> = {
  '5.56 NATO': 'standard',
  '.223 Wylde': 'standard',
  '.223 Rem': 'standard',
  '300 BLK': 'standard',
  '6.5 Grendel': 'grendel',
  '6mm ARC': 'grendel',
  '.224 Valkyrie': 'grendel',
  '6.8 SPC': '6.8',
};

/**
 * APPROXIMATE distance from the upper receiver's face to the gas port, inches.
 * Only used for "is the gas block under the handguard?" warnings, never for errors.
 * TODO: replace with per-barrel gas port measurements when the data has them.
 */
export const GAS_PORT_FROM_RECEIVER_IN: Record<GasSystem, number> = {
  pistol: 4,
  carbine: 7,
  mid: 9,
  intermediate: 11,
  rifle: 12,
};

/** US federal minimum rifle barrel length, inches. */
export const NFA_MIN_RIFLE_BARREL_IN = 16;
