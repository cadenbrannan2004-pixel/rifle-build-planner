/**
 * v1 compatibility rules for AR-15 uppers.
 *
 * Each rule:
 *  - names the slots it needs (it is skipped until all are filled)
 *  - returns 'unknown' when a spec it depends on is missing (never a silent pass)
 *  - explains itself in plain English
 *
 * Add a test in rules.test.ts for every new rule: one ok, one failing, one unknown.
 */
import type { Rule } from './types';
import { BOLT_FOR, BORE_IN, GAS_PORT_FROM_RECEIVER_IN, NFA_MIN_RIFLE_BARREL_IN } from './reference';

const unknown = (what: string) => ({
  status: 'unknown' as const,
  message: `Missing spec: ${what}. Verify with the manufacturer before buying.`,
});

export const rules: Rule[] = [
  {
    id: 'barrel-bcg-bolt-face',
    description: 'The bolt face must match the barrel caliber (e.g. 6.5 Grendel needs a Grendel bolt).',
    needs: ['barrel', 'bcg'],
    check: ({ barrel, bcg }) => {
      const cal = barrel!.specs.caliber;
      const fam = bcg!.specs.boltFamily;
      if (!cal || !fam) return unknown(!cal ? 'barrel caliber' : 'BCG bolt type');
      const needed = BOLT_FOR[cal];
      return needed === fam
        ? { status: 'ok', message: `${cal} uses a ${fam} bolt. Match.` }
        : { status: 'error', message: `${cal} needs a ${needed} bolt, but this BCG has a ${fam} bolt.` };
    },
  },
  {
    id: 'barrel-muzzle-thread',
    description: 'The muzzle device thread must match the barrel thread.',
    needs: ['barrel', 'muzzleDevice'],
    check: ({ barrel, muzzleDevice }) => {
      const b = barrel!.specs.muzzleThread;
      const d = muzzleDevice!.specs.thread;
      if (!b || !d) return unknown(!b ? 'barrel muzzle thread' : 'muzzle device thread');
      if (b === 'unthreaded') return { status: 'error', message: 'This barrel is not threaded, so it cannot take a muzzle device.' };
      return b === d
        ? { status: 'ok', message: `Both are ${b}.` }
        : { status: 'error', message: `Barrel is threaded ${b}, but the device is ${d}.` };
    },
  },
  {
    id: 'barrel-muzzle-bore',
    description: 'The muzzle device must be bored for a bullet at least as large as the barrel caliber.',
    needs: ['barrel', 'muzzleDevice'],
    check: ({ barrel, muzzleDevice }) => {
      const cal = barrel!.specs.caliber;
      const max = muzzleDevice!.specs.maxBoreIn;
      if (!cal || !max) return unknown(!cal ? 'barrel caliber' : 'muzzle device bore size');
      const bore = BORE_IN[cal];
      if (max + 0.0005 < bore) {
        return { status: 'error', message: `Device is bored for ${max}" bullets, but ${cal} fires ${bore}" bullets. The bullet can strike the device.` };
      }
      if (max - bore > 0.03) {
        return { status: 'warn', message: `Device is bored for ${max}" bullets; ${cal} is ${bore}". Safe, but a device made for your caliber usually works better.` };
      }
      return { status: 'ok', message: `Device bore suits ${cal}.` };
    },
  },
  {
    id: 'barrel-gas-block-journal',
    description: 'The gas block bore must match the barrel gas journal diameter.',
    needs: ['barrel', 'gasBlock'],
    check: ({ barrel, gasBlock }) => {
      const j = barrel!.specs.gasJournalIn;
      const g = gasBlock!.specs.boreIn;
      if (!j || !g) return unknown(!j ? 'barrel gas journal diameter' : 'gas block bore');
      return j === g
        ? { status: 'ok', message: `Both are ${j}".` }
        : { status: 'error', message: `Barrel journal is ${j}", but the gas block is bored for ${g}".` };
    },
  },
  {
    id: 'barrel-gas-tube-length',
    description: 'The gas tube length must match the barrel gas system.',
    needs: ['barrel', 'gasTube'],
    check: ({ barrel, gasTube }) => {
      const b = barrel!.specs.gasSystem;
      const t = gasTube!.specs.gasSystem;
      if (!b || !t) return unknown(!b ? 'barrel gas system' : 'gas tube length');
      return b === t
        ? { status: 'ok', message: `Both are ${b}-length.` }
        : { status: 'error', message: `Barrel is ${b}-length gas, but the tube is ${t}-length.` };
    },
  },
  {
    id: 'upper-handguard-interface',
    description: 'Proprietary uppers need their matching handguard system; standard uppers need a mil-spec handguard.',
    needs: ['upper', 'handguard'],
    check: ({ upper, handguard }) => {
      const ui = upper!.specs.interface;
      const hi = handguard!.specs.upperInterface;
      if (!ui || !hi) return unknown(!ui ? 'upper receiver interface' : 'handguard upper interface');
      if (ui === 'mil-spec') {
        return hi === 'mil-spec'
          ? { status: 'ok', message: 'Standard upper and standard handguard mount.' }
          : { status: 'error', message: `This handguard is for the ${hi} system and won't mount on a standard upper.` };
      }
      const sys = upper!.specs.handguardSystem;
      if (!sys) return unknown('upper handguard system name');
      return hi === sys
        ? { status: 'ok', message: `Both use the ${sys} system.` }
        : { status: 'error', message: `This upper only accepts ${sys} handguards.` };
    },
  },
  {
    id: 'gas-block-under-handguard',
    description: 'A front sight base gas block cannot sit under a free-float handguard; a low-profile block must fit inside it.',
    needs: ['gasBlock', 'handguard', 'barrel'],
    check: ({ gasBlock, handguard, barrel }) => {
      const profile = gasBlock!.specs.profile;
      const len = handguard!.specs.lengthIn;
      const gas = barrel!.specs.gasSystem;
      if (!profile || !len || !gas) return unknown(!profile ? 'gas block profile' : !len ? 'handguard length' : 'barrel gas system');
      const port = GAS_PORT_FROM_RECEIVER_IN[gas];
      const covers = len > port;
      if (profile !== 'low-profile') {
        return covers
          ? { status: 'error', message: `A ${len}" handguard reaches past the ${gas}-length gas port (~${port}"), so this taller gas block won't fit under it. Use a low-profile block or a shorter handguard.` }
          : { status: 'ok', message: 'Handguard ends before the gas block.' };
      }
      if (!covers) {
        return { status: 'warn', message: `A ${len}" handguard stops short of the ${gas}-length gas port (~${port}"), so the gas block will be exposed. Fine if intended.` };
      }
      const outer = gasBlock!.specs.outerDiameterIn;
      const inner = handguard!.specs.innerDiameterIn;
      if (!outer || !inner) return unknown(!outer ? 'gas block outer diameter' : 'handguard inner diameter');
      return outer < inner
        ? { status: 'ok', message: `Gas block (${outer}") fits inside the handguard (${inner}").` }
        : { status: 'error', message: `Gas block is ${outer}" wide; handguard inside is only ${inner}".` };
    },
  },
  {
    id: 'handguard-vs-barrel-length',
    description: 'The handguard should not reach past the end of the barrel.',
    needs: ['handguard', 'barrel'],
    check: ({ handguard, barrel }) => {
      const h = handguard!.specs.lengthIn;
      const b = barrel!.specs.lengthIn;
      if (!h || !b) return unknown(!h ? 'handguard length' : 'barrel length');
      // Barrel length is measured from the bolt face, about 0.75" behind the receiver face.
      return h <= b - 0.75
        ? { status: 'ok', message: `${h}" handguard is shorter than the ${b}" barrel.` }
        : { status: 'warn', message: `${h}" handguard is about as long as the ${b}" barrel; the muzzle device may not be reachable. Check fit.` };
    },
  },
  {
    id: 'upper-barrel-feed-ramps',
    description: 'An M4-extension barrel works best with an upper that has M4 feed ramp cuts.',
    needs: ['upper', 'barrel'],
    check: ({ upper, barrel }) => {
      const ramps = upper!.specs.m4FeedRamps;
      const ext = barrel!.specs.extension;
      if (ramps === undefined || !ext) return unknown(ramps === undefined ? 'upper feed ramp cuts' : 'barrel extension type');
      if (ext === 'm4' && !ramps) {
        return { status: 'warn', message: 'M4 barrel extension in an upper without M4 feed ramp cuts. It assembles, but the ramps will not line up.' };
      }
      return { status: 'ok', message: 'Feed ramps line up.' };
    },
  },
  {
    id: 'barrel-length-nfa',
    description: 'Flags barrels under 16 inches, which have legal requirements on a rifle.',
    needs: ['barrel'],
    check: ({ barrel }) => {
      const len = barrel!.specs.lengthIn;
      if (!len) return unknown('barrel length');
      return len < NFA_MIN_RIFLE_BARREL_IN
        ? { status: 'warn', message: `${len}" barrel: on a rifle with a stock this is a short-barreled rifle under the NFA unless the muzzle device is permanently attached to reach 16". It can also be built as a pistol. Check federal and state law before building.` }
        : null; // nothing to say for 16"+ barrels
    },
  },
];
