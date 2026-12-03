// Spec fields are optional on purpose: missing = "unknown". Never fill a field you haven't verified.
import { z } from 'zod';

export const CALIBERS = [
  '5.56 NATO',
  '.223 Wylde',
  '.223 Rem',
  '300 BLK',
  '6.5 Grendel',
  '6mm ARC',
  '.224 Valkyrie',
  '6.8 SPC',
] as const;
export const Caliber = z.enum(CALIBERS);
export type Caliber = z.infer<typeof Caliber>;

/** Gas system names, shortest to longest. */
export const GAS_SYSTEMS = ['pistol', 'carbine', 'mid', 'intermediate', 'rifle'] as const;
export const GasSystem = z.enum(GAS_SYSTEMS);
export type GasSystem = z.infer<typeof GasSystem>;

/** Common muzzle threads. 'unthreaded' is a valid barrel value. */
export const THREADS = ['1/2-28', '5/8-24', '5/8-32', '0.578-28', '9/16-24', 'unthreaded'] as const;
export const Thread = z.enum(THREADS);
export type Thread = z.infer<typeof Thread>;

/** Gas block journal diameters in inches. */
export const Journal = z.union([z.literal(0.625), z.literal(0.75), z.literal(0.875), z.literal(0.936)]);

export const BOLT_FAMILIES = ['standard', 'grendel', '6.8'] as const;
export const BoltFamily = z.enum(BOLT_FAMILIES);
export type BoltFamily = z.infer<typeof BoltFamily>;

export const CATEGORIES = [
  'upper',
  'barrel',
  'gasBlock',
  'gasTube',
  'handguard',
  'muzzleDevice',
  'bcg',
  'chargingHandle',
] as const;
export const Category = z.enum(CATEGORIES);
export type Category = z.infer<typeof Category>;

export const CATEGORY_LABELS: Record<Category, string> = {
  upper: 'Upper Receiver',
  barrel: 'Barrel',
  gasBlock: 'Gas Block',
  gasTube: 'Gas Tube',
  handguard: 'Handguard',
  muzzleDevice: 'Muzzle Device',
  bcg: 'Bolt Carrier Group',
  chargingHandle: 'Charging Handle',
};

const base = {
  /** Unique, URL-safe slug, e.g. "aero-m4e1-stripped-upper". Never change once published. */
  id: z.string().regex(/^[a-z0-9-]+$/, 'id must be lowercase letters, digits and dashes'),
  brand: z.string().min(1),
  name: z.string().min(1),
  /** Manufacturer part number. Used later to match prices and images. */
  mpn: z.string().optional(),
  upc: z.string().regex(/^\d{12,14}$/).optional(),
  platform: z.literal('ar15'),
  weightOz: z.number().positive().optional(),
  /** Where every spec came from (manufacturer page, manual PDF...). Required for real parts. */
  sources: z.array(z.url()).default([]),
  /** True once a second, independent check confirmed every filled cell against manufacturer sources (rule: ContextHub.md section 15). */
  verified: z.boolean().default(false),
  /** Placeholder data. Only the test fixtures use it now; the live catalog has none. */
  sample: z.boolean().default(false),
  /** Only sold inside a complete upper (see src/data/prebuilts.csv). Hidden from the part picker. */
  factoryOnly: z.boolean().default(false),
  notes: z.string().optional(),
};

export const UpperPart = z.object({
  ...base,
  category: z.literal('upper'),
  specs: z.object({
    /** 'mil-spec' = standard barrel nut threads; 'proprietary' = needs a matching handguard system. */
    interface: z.enum(['mil-spec', 'proprietary']).optional(),
    /** For proprietary uppers: the handguard system name it accepts. */
    handguardSystem: z.string().optional(),
    m4FeedRamps: z.boolean().optional(),
    forwardAssist: z.boolean().optional(),
  }),
});

export const BarrelPart = z.object({
  ...base,
  category: z.literal('barrel'),
  specs: z.object({
    caliber: Caliber.optional(),
    lengthIn: z.number().positive().optional(),
    gasSystem: GasSystem.optional(),
    gasJournalIn: Journal.optional(),
    muzzleThread: Thread.optional(),
    extension: z.enum(['m4', 'standard']).optional(),
  }),
});

export const GasBlockPart = z.object({
  ...base,
  category: z.literal('gasBlock'),
  specs: z.object({
    boreIn: Journal.optional(),
    profile: z.enum(['low-profile', 'front-sight-base', 'railed']).optional(),
    adjustable: z.boolean().optional(),
    /** Widest outside dimension, inches. Compared to the handguard's inner diameter. */
    outerDiameterIn: z.number().positive().optional(),
  }),
});

export const GasTubePart = z.object({
  ...base,
  category: z.literal('gasTube'),
  specs: z.object({
    gasSystem: GasSystem.optional(),
  }),
});

export const HandguardPart = z.object({
  ...base,
  category: z.literal('handguard'),
  specs: z.object({
    lengthIn: z.number().positive().optional(),
    mount: z.enum(['free-float', 'drop-in']).optional(),
    /** 'mil-spec' fits standard uppers; anything else must match the upper's handguardSystem. */
    upperInterface: z.string().optional(),
    innerDiameterIn: z.number().positive().optional(),
    includesBarrelNut: z.boolean().optional(),
  }),
});

export const MuzzleDevicePart = z.object({
  ...base,
  category: z.literal('muzzleDevice'),
  specs: z.object({
    thread: Thread.optional(),
    /** Largest bullet diameter the device is bored for, inches (0.224, 0.308...). */
    maxBoreIn: z.number().positive().optional(),
    type: z.enum(['flash-hider', 'brake', 'compensator', 'suppressor-mount', 'thread-protector']).optional(),
    lengthIn: z.number().positive().optional(),
  }),
});

export const BcgPart = z.object({
  ...base,
  category: z.literal('bcg'),
  specs: z.object({
    boltFamily: BoltFamily.optional(),
    carrierCut: z.enum(['m16', 'semi-auto']).optional(),
  }),
});

export const ChargingHandlePart = z.object({
  ...base,
  category: z.literal('chargingHandle'),
  specs: z.object({
    ambidextrous: z.boolean().optional(),
  }),
});

export const Part = z.discriminatedUnion('category', [
  UpperPart,
  BarrelPart,
  GasBlockPart,
  GasTubePart,
  HandguardPart,
  MuzzleDevicePart,
  BcgPart,
  ChargingHandlePart,
]);
export type Part = z.infer<typeof Part>;

/** Narrow a Part to one category, e.g. PartOf<'barrel'>. */
export type PartOf<C extends Category> = Extract<Part, { category: C }>;

/** A factory complete upper: which catalog part fills each slot. An empty slot means the factory part is unknown. */
export const Prebuilt = z.object({
  id: base.id,
  brand: base.brand,
  name: base.name,
  mpn: base.mpn,
  upc: base.upc,
  sources: base.sources,
  verified: base.verified,
  notes: base.notes,
  parts: z.partialRecord(Category, z.string()),
});
export type Prebuilt = z.infer<typeof Prebuilt>;

/** A build is one optional part per slot. */
export type Build = { [C in Category]?: PartOf<C> };
