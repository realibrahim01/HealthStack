// Version 1 kept everything in AsyncStorage. This moves those logs into the account, one day at a time.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MEALS, type Meal } from '@/shared/types.ts';
import { api } from './api';

const KEY = /^(meals|water)_(\d{4}-\d{2}-\d{2})$/;
const legacyKeys = async () => (await AsyncStorage.getAllKeys()).filter((k) => KEY.test(k));
export const countLegacyDays = async () => new Set((await legacyKeys()).map((k) => k.split('_')[1])).size;

const n = (v: unknown, max: number) => Math.min(max, Math.max(0, Number(v) || 0));

export async function importLegacy() {
  for (const key of await legacyKeys()) {
    const [, kind, date] = KEY.exec(key)!;
    const raw = await AsyncStorage.getItem(key);
    if (kind === 'water') {
      const ml = Math.min(5000, Math.round(n(raw, 5000)));
      if (ml) await api(`/metrics/${date}`, 'PUT', { water_add: ml });
    } else {
      const meals = JSON.parse(raw ?? '[]') as Record<string, unknown>[];
      const entries = meals.map((m) => ({
        date,
        meal: MEALS.includes(m.category as Meal) ? m.category : 'Snack',
        custom: { name: String(m.name || 'Meal').slice(0, 160), kcal: n(m.cal, 10_000), protein_g: n(m.protein, 1000), carbs_g: n(m.carbs, 1500), fat_g: n(m.fat, 1000) },
      }));
      for (let i = 0; i < entries.length; i += 100) await api('/entries', 'POST', entries.slice(i, i + 100));
    }
    // Removed only after the server has it, so a dropped connection resumes instead of losing or repeating days.
    await AsyncStorage.removeItem(key);
  }
}
