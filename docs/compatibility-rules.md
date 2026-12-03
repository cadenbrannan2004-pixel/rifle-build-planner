# Compatibility rules (v1: AR-15 uppers)

Every rule returns one of four results:

| Result | Badge | Meaning |
| --- | --- | --- |
| ok | Compatible | Checked, and these parts work together |
| unknown | Verify | A spec is missing, so we can't tell. The user must confirm. |
| warn | Note | Works, with a catch worth knowing |
| error | Incompatible | These parts don't work together |

A rule only runs once every slot it needs is filled.

| Rule id | Slots | Checks | Fails as |
| --- | --- | --- | --- |
| barrel-bcg-bolt-face | Barrel + BCG | Bolt face matches caliber (standard / Grendel / 6.8) | error |
| barrel-muzzle-thread | Barrel + Muzzle device | Same thread pitch; barrel isn't unthreaded | error |
| barrel-muzzle-bore | Barrel + Muzzle device | Device bore is at least the bullet diameter | error if too small; warn if much larger |
| barrel-gas-block-journal | Barrel + Gas block | Journal diameter = gas block bore (.625 / .750 / .875 / .936) | error |
| barrel-gas-tube-length | Barrel + Gas tube | Tube length = barrel gas system | error |
| upper-handguard-interface | Upper + Handguard | Mil-spec upper takes mil-spec handguards; proprietary upper takes its own system | error |
| gas-block-under-handguard | Gas block + Handguard + Barrel | A tall gas block can't sit under a handguard that covers it; a low-profile block must fit inside | error; warn if exposed |
| handguard-vs-barrel-length | Handguard + Barrel | Handguard ends before the muzzle | warn |
| upper-barrel-feed-ramps | Upper + Barrel | M4 barrel extension with an upper that has M4 ramps | warn |
| barrel-length-nfa | Barrel | Under 16" triggers a legal warning (SBR / pistol) | warn |

## Known simplifications (to fix as data improves)

- Gas port positions use typical distances (pistol 4", carbine 7", mid 9", intermediate 11", rifle 12") instead of per-barrel measurements.
- Barrel length is compared to handguard length with a fixed 0.75" offset.
- Handguard mounting ignores optional parts: an Aero Enhanced (BAR) handguard on a standard threaded upper shows an error even though Aero sells a BAR barrel nut option that makes it fit.
- Handguard caliber limits and straight vs bent gas tubes aren't modeled: BCM states its KMR-series handguards are for .223/5.56 only, and Griffin adjustable gas blocks need a straight tube.
- No checks yet for: buffer system, lower receiver parts, optics and mounts, suppressor-specific fit, state laws beyond the federal 16" warning.

## Ideas for the next rules

- Pinned-and-welded muzzle device length counting toward 16"
- Adjustable gas block recommended for suppressed short barrels (warn)
- Handguard top rail height vs. optic mount height
- AR-10 vs AR-15 platform mismatch (once AR-10 parts exist)
- Buffer tube type (mil-spec vs commercial) vs. stock (Phase 2, lower parts)

## Adding a rule

1. Add optional spec fields to `src/types/parts.ts`, plus matching columns in the category CSV and its template in `docs/csv-templates/`.
2. Add the rule to `src/compat/rules.ts`. Return `unknown` when a needed spec is missing.
3. Add ok / fail / unknown tests to `src/compat/rules.test.ts`.
4. Document it in this file.
