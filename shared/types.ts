import type { Nutrients } from './nutrients.ts';

export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const;
export type Meal = (typeof MEALS)[number];
export type Sex = 'female' | 'male';
export type Activity = 'sedentary' | 'light' | 'active' | 'very_active';
export type Goal = 'lose' | 'maintain' | 'gain';
export type Diet = 'any' | 'egg' | 'vegetarian' | 'vegan';
export type BaseUnit = 'g' | 'ml' | 'piece';

export type Targets = {
  kcal_target: number;
  protein_target: number;
  carbs_target: number;
  fat_target: number;
};

export type Profile = Targets & {
  name: string;
  sex: Sex | null;
  birth_date: string | null;
  height_cm: number | null;
  activity: Activity;
  goal: Goal;
  goal_weight_kg: number | null;
  diet: Diet;
  avoid: string;
  units: 'metric' | 'imperial';
  steps_target: number;
  water_target_ml: number;
  workout_min_target: number;
  ai_consent: boolean;
  onboarded: boolean;
};
export type Me = Profile & { id: string; email: string; weight_kg: number | null };

export type Food = Nutrients & {
  id: string;
  name: string;
  source: 'curated' | 'usda' | 'custom';
  base_amount: number;
  base_unit: BaseUnit;
  servings: { name: string; amount: number }[];
};

export type Entry = Nutrients & {
  id: string;
  date: string;
  meal: Meal;
  name: string;
  food_id: string | null;
  amount: number;
  unit: BaseUnit;
};

export type Exercise = { name: string; sets?: number; reps?: number; weight_kg?: number };
export type Workout = {
  id: string;
  date: string;
  type: string;
  minutes: number;
  kcal: number;
  notes: string;
  exercises: Exercise[];
};

export type DayStat = Nutrients & {
  date: string;
  entries: number;
  micro_entries: number;
  water_ml: number;
  steps: number | null;
  weight_kg: number | null;
  workout_min: number;
  foot_kcal: number;
  other_kcal: number;
};

export type Day = { stat: DayStat; entries: Entry[]; workouts: Workout[]; streak: number };
export type Insight = { id: string; tone: 'good' | 'watch' | 'info'; title: string; body: string; basis: string };
export type MealItem = { food: Food; amount: number };
export type MealIdea = Nutrients & { name: string; meal: Meal; items: MealItem[]; reason: string };
export type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string };
