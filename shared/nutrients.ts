// The one list of tracked nutrients. DB columns, API validation, food import and UI all derive from it.
// `daily` = FDA Daily Values for adults (21 CFR 101.9). `limit` marks nutrients to stay under.
export const MACROS = ['kcal', 'protein_g', 'carbs_g', 'fat_g'] as const;

export const MICROS = [
  { key: 'fiber_g', label: 'Fibre', unit: 'g', daily: 28, limit: false, fdc: 1079 },
  { key: 'sugar_g', label: 'Total sugars', unit: 'g', daily: null, limit: false, fdc: 2000 },
  { key: 'sat_fat_g', label: 'Saturated fat', unit: 'g', daily: 20, limit: true, fdc: 1258 },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg', daily: 2300, limit: true, fdc: 1093 },
  { key: 'potassium_mg', label: 'Potassium', unit: 'mg', daily: 4700, limit: false, fdc: 1092 },
  { key: 'calcium_mg', label: 'Calcium', unit: 'mg', daily: 1300, limit: false, fdc: 1087 },
  { key: 'iron_mg', label: 'Iron', unit: 'mg', daily: 18, limit: false, fdc: 1089 },
  { key: 'magnesium_mg', label: 'Magnesium', unit: 'mg', daily: 420, limit: false, fdc: 1090 },
  { key: 'zinc_mg', label: 'Zinc', unit: 'mg', daily: 11, limit: false, fdc: 1095 },
  { key: 'vit_a_ug', label: 'Vitamin A', unit: 'µg', daily: 900, limit: false, fdc: 1106 },
  { key: 'vit_c_mg', label: 'Vitamin C', unit: 'mg', daily: 90, limit: false, fdc: 1162 },
  { key: 'vit_d_ug', label: 'Vitamin D', unit: 'µg', daily: 20, limit: false, fdc: 1114 },
  { key: 'b12_ug', label: 'Vitamin B12', unit: 'µg', daily: 2.4, limit: false, fdc: 1178 },
] as const;

export type MacroKey = (typeof MACROS)[number];
export type MicroKey = (typeof MICROS)[number]['key'];
export type Nutrients = Record<MacroKey, number> & Partial<Record<MicroKey, number | null>>;

export const MICRO_KEYS = MICROS.map((m) => m.key) as MicroKey[];
export const NUTRIENT_KEYS = [...MACROS, ...MICRO_KEYS] as (MacroKey | MicroKey)[];

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Scale a nutrient set. Unknown (null) stays unknown: it must never turn into a zero. */
export function scale(n: Nutrients, factor: number): Nutrients {
  const out: Record<string, number | null> = {};
  for (const k of NUTRIENT_KEYS) {
    const v = n[k];
    out[k] = v === null || v === undefined ? null : round(v * factor);
  }
  return out as Nutrients;
}
