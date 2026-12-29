// Hand-written meal ideas built only from foods in the curated list, so their numbers come from the database.
import { scale, NUTRIENT_KEYS, type Nutrients } from './nutrients.ts';
import type { Diet, Food, Meal, MealIdea } from './types.ts';

type Idea = { name: string; meals: Meal[]; diet: Diet; items: [food: string, amount: number][] };
const B: Meal[] = ['Breakfast'];
const LD: Meal[] = ['Lunch', 'Dinner'];
const S: Meal[] = ['Snack'];

// `diet` is the strictest diet the idea satisfies.
export const IDEAS: Idea[] = [
  { name: 'Idli and sambar', meals: B, diet: 'vegan', items: [['Idli', 3], ['Sambar', 200]] },
  { name: 'Poha with peanuts', meals: B, diet: 'vegan', items: [['Poha', 180], ['Peanuts', 15]] },
  { name: 'Oats with soya milk and banana', meals: B, diet: 'vegan', items: [['Oats', 50], ['Soya milk', 250], ['Banana', 1]] },
  { name: 'Moong sprouts and toast', meals: B, diet: 'vegan', items: [['Sprouts (mixed)', 150], ['Bread (brown)', 60], ['Orange', 150]] },
  { name: 'Oats, Greek yogurt and mango', meals: B, diet: 'vegetarian', items: [['Oats', 45], ['Greek yogurt', 200], ['Mango', 120]] },
  { name: 'Paneer toast and fruit', meals: B, diet: 'vegetarian', items: [['Bread (brown)', 70], ['Paneer', 60], ['Apple', 1]] },
  { name: 'Upma and curd', meals: B, diet: 'vegetarian', items: [['Upma', 200], ['Curd / yogurt', 150]] },
  { name: 'Boiled eggs and brown toast', meals: B, diet: 'egg', items: [['Boiled egg', 2], ['Bread (brown)', 70], ['Orange', 150]] },
  { name: 'Egg bhurji with roti', meals: B, diet: 'egg', items: [['Egg bhurji', 130], ['Roti / chapati', 2]] },
  { name: 'Dal, rice and gobi', meals: LD, diet: 'vegan', items: [['Dal (cooked)', 220], ['Brown rice (cooked)', 180], ['Gobi sabzi', 120]] },
  { name: 'Rajma chawal', meals: LD, diet: 'vegan', items: [['Rajma (cooked)', 220], ['White rice (cooked)', 180], ['Bhindi sabzi', 100]] },
  { name: 'Chole with roti', meals: LD, diet: 'vegan', items: [['Chole', 200], ['Roti / chapati', 2], ['Lauki sabzi', 120]] },
  { name: 'Tofu rice bowl', meals: LD, diet: 'vegan', items: [['Tofu', 220], ['Brown rice (cooked)', 180], ['Bhindi sabzi', 120]] },
  { name: 'Soya chunk pulao', meals: LD, diet: 'vegan', items: [['Soya chunks (dry)', 45], ['White rice (cooked)', 200], ['Baingan bharta', 100]] },
  { name: 'Palak paneer with roti', meals: LD, diet: 'vegetarian', items: [['Palak paneer', 200], ['Roti / chapati', 2], ['Curd / yogurt', 100]] },
  { name: 'Khichdi, kadhi and salad', meals: LD, diet: 'vegetarian', items: [['Khichdi', 280], ['Kadhi', 150], ['Sprouts (mixed)', 80]] },
  { name: 'Egg curry-style plate', meals: LD, diet: 'egg', items: [['Boiled egg', 3], ['Dal (cooked)', 150], ['Roti / chapati', 2]] },
  { name: 'Grilled chicken, rice and dal', meals: LD, diet: 'any', items: [['Chicken breast', 140], ['Brown rice (cooked)', 180], ['Dal (cooked)', 100]] },
  { name: 'Rohu fish with rice', meals: LD, diet: 'any', items: [['Fish (rohu)', 180], ['White rice (cooked)', 180], ['Bhindi sabzi', 120]] },
  { name: 'Tandoori chicken and roti', meals: LD, diet: 'any', items: [['Tandoori chicken (half)', 1], ['Roti / chapati', 2], ['Curd / yogurt', 100]] },
  { name: 'Tuna and sweet potato', meals: LD, diet: 'any', items: [['Tuna (canned)', 150], ['Sweet potato', 250], ['Sprouts (mixed)', 80]] },
  { name: 'Fruit and almonds', meals: S, diet: 'vegan', items: [['Apple', 1], ['Almonds', 20]] },
  { name: 'Roasted chana bowl', meals: S, diet: 'vegan', items: [['Chana (cooked)', 120], ['Orange', 120]] },
  { name: 'Sprout chaat', meals: S, diet: 'vegan', items: [['Sprouts (mixed)', 180]] },
  { name: 'Greek yogurt and dates', meals: S, diet: 'vegetarian', items: [['Greek yogurt', 200], ['Dates', 20]] },
  { name: 'Whey and banana', meals: S, diet: 'vegetarian', items: [['Whey protein scoop', 1], ['Banana', 1]] },
  { name: 'Two boiled eggs', meals: S, diet: 'egg', items: [['Boiled egg', 2]] },
];

const STRICT: Record<Diet, number> = { any: 0, egg: 1, vegetarian: 2, vegan: 3 };
export const SHARE: Record<Meal, number> = { Breakfast: 0.25, Lunch: 0.32, Dinner: 0.31, Snack: 0.12 };

export function sum(list: Nutrients[]): Nutrients {
  const out: any = {};
  // A total is only known if every part is known.
  for (const k of NUTRIENT_KEYS) out[k] = list.some((n) => n[k] == null) ? null : list.reduce((s, n) => s + n[k]!, 0);
  return out;
}

type Want = { kcal: number; protein_g: number };

/** Best-fitting ideas for a meal, portioned towards `want`. Ordered by fit, then rotated by `seed` for variety. */
export function suggestMeals(foods: Map<string, Food>, meal: Meal, want: Want, diet: Diet, avoid: string, seed = 0, taken: string[] = []): MealIdea[] {
  const banned = avoid.toLowerCase().split(',').map((s) => s.trim().replace(/(?<=...)s$/, '')).filter((s) => s.length > 1);
  const out: (MealIdea & { score: number })[] = [];
  for (const idea of IDEAS) {
    if (!idea.meals.includes(meal) || STRICT[idea.diet] < STRICT[diet] || taken.includes(idea.name)) continue;
    const names = [idea.name, ...idea.items.map((i) => i[0])].join(' ').toLowerCase();
    if (banned.some((b) => names.includes(b))) continue;
    const base = idea.items.map(([n, amount]) => ({ food: foods.get(n), amount }));
    if (base.some((b) => !b.food)) continue;
    const kcal = base.reduce((s, b) => s + (b.food!.kcal * b.amount) / b.food!.base_amount, 0);
    const factor = Math.min(1.6, Math.max(0.6, want.kcal / kcal));
    const items = base.map((b) => ({
      food: b.food!,
      amount: b.food!.base_unit === 'piece' ? Math.max(1, Math.round(b.amount * factor)) : Math.max(5, Math.round((b.amount * factor) / 5) * 5),
    }));
    const total = sum(items.map((i) => scale(i.food, i.amount / i.food.base_amount)));
    const kcalOff = Math.abs(total.kcal - want.kcal) / Math.max(100, want.kcal);
    const proteinShort = Math.max(0, want.protein_g - total.protein_g) / Math.max(10, want.protein_g);
    out.push({
      ...total, name: idea.name, meal, items, score: kcalOff + proteinShort,
      reason: proteinShort < 0.1 ? 'Covers the protein you have left for this meal' : kcalOff < 0.1 ? 'Fits the energy you have left for this meal' : 'Closest match to what you have left',
    });
  }
  out.sort((a, b) => a.score - b.score);
  const top = out.slice(0, 5);
  return [...top.slice(seed % (top.length || 1)), ...top.slice(0, seed % (top.length || 1))].map(({ score, ...m }) => m);
}

export function planDay(foods: Map<string, Food>, t: { kcal_target: number; protein_target: number; diet: Diet; avoid: string }, seed: number): MealIdea[] {
  const plan: MealIdea[] = [];
  let kcal = t.kcal_target;
  let protein = t.protein_target;
  let share = 1;
  for (const meal of ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as Meal[]) {
    // Each slot aims at its share of what is still left, so earlier rounding gets corrected later.
    const part = SHARE[meal] / share;
    const pick = suggestMeals(foods, meal, { kcal: kcal * part, protein_g: protein * part }, t.diet, t.avoid, seed, plan.map((p) => p.name))[0];
    share -= SHARE[meal];
    if (!pick) continue;
    plan.push(pick);
    kcal -= pick.kcal;
    protein -= pick.protein_g;
  }
  return plan;
}
