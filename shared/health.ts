// Pure wellness maths: no I/O, so client and server share it and tests are trivial.
import type { Activity, DayStat, Goal, Insight, Profile, Sex, Targets } from './types.ts';

const KCAL_PER_KG = 7700;
export const MIN_KCAL = 1200;
export const MAX_KCAL = 6000;

/** Calendar date in the device's own timezone. toISOString() would give the UTC day, which is wrong near midnight. */
export function localDate(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function ageOn(birth: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birth.slice(0, 4));
  return today.slice(5) < birth.slice(5) ? years - 1 : years;
}
export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2;

export const ACTIVITY: Record<Activity, { factor: number; label: string; hint: string }> = {
  sedentary: { factor: 1.2, label: 'Mostly sitting', hint: 'Desk work, little exercise' },
  light: { factor: 1.375, label: 'Lightly active', hint: 'Exercise 1–3 days a week' },
  active: { factor: 1.55, label: 'Active', hint: 'Exercise 3–5 days a week' },
  very_active: { factor: 1.725, label: 'Very active', hint: 'Hard exercise most days' },
};

export type Body = { sex: Sex | null; age: number; height_cm: number; weight_kg: number; activity: Activity; goal: Goal };

/** Mifflin–St Jeor. With no sex given, use the midpoint of the two constants. */
export function maintenance(b: Body): number {
  const c = b.sex === 'male' ? 5 : b.sex === 'female' ? -161 : -78;
  return (10 * b.weight_kg + 6.25 * b.height_cm - 5 * b.age + c) * ACTIVITY[b.activity].factor;
}

export function suggestTargets(b: Body): Targets & { note: string } {
  const tdee = maintenance(b);
  let goal = b.goal;
  let note = '';
  if (b.age < 18 && goal !== 'maintain') {
    goal = 'maintain';
    note = 'Under 18, HealthStack only suggests maintenance targets. Please plan weight changes with a doctor.';
  } else if (goal === 'lose' && bmi(b.weight_kg, b.height_cm) < 18.5) {
    goal = 'maintain';
    note = 'Your weight is already below the usual healthy range for your height, so this is a maintenance target. A doctor can help you decide what is right.';
  }
  // About 0.5 kg a week down, capped at 20% below maintenance; about 0.25 kg a week up.
  const delta = goal === 'lose' ? -Math.min((0.5 * KCAL_PER_KG) / 7, tdee * 0.2) : goal === 'gain' ? (0.25 * KCAL_PER_KG) / 7 : 0;
  const floor = b.sex === 'male' ? 1500 : MIN_KCAL;
  const kcal = Math.min(MAX_KCAL, Math.max(floor, Math.round((tdee + delta) / 10) * 10));
  // Protein by weight, but not beyond a BMI-25 body so high body weight doesn't inflate it.
  const refKg = Math.min(b.weight_kg, 25 * (b.height_cm / 100) ** 2);
  const protein = Math.round(Math.min(refKg * (goal === 'lose' ? 1.8 : 1.6), (kcal * 0.35) / 4));
  const fat = Math.round((kcal * 0.28) / 9);
  return {
    kcal_target: kcal,
    protein_target: protein,
    fat_target: fat,
    carbs_target: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)),
    note,
  };
}

// MET values from the Compendium of Physical Activities (general/moderate entries).
export const WORKOUTS: Record<string, { met: number; foot?: boolean }> = {
  Walking: { met: 3.5, foot: true },
  Running: { met: 9.8, foot: true },
  Hiking: { met: 6, foot: true },
  Strength: { met: 5 },
  Cycling: { met: 7.5 },
  Swimming: { met: 6 },
  Yoga: { met: 2.5 },
  HIIT: { met: 8 },
  Cricket: { met: 4.8 },
  Badminton: { met: 5.5 },
  Football: { met: 7 },
  Dance: { met: 5 },
  Other: { met: 4 },
};
/** Net of resting burn (MET − 1), because maintenance already includes rest. */
export const workoutKcal = (type: string, minutes: number, kg: number) =>
  Math.round(((WORKOUTS[type] ?? WORKOUTS.Other).met - 1) * kg * (minutes / 60));
export const stepsKcal = (steps: number, kg: number) => Math.round(steps * kg * 0.0005);
/** Walks and runs also show up as steps, so take the larger instead of adding both. */
export const activeKcal = (d: Pick<DayStat, 'steps' | 'foot_kcal' | 'other_kcal'>, kg: number) =>
  Math.max(stepsKcal(d.steps ?? 0, kg), d.foot_kcal) + d.other_kcal;

/** Least-squares slope in kg/day. */
export function weightSlope(days: Pick<DayStat, 'date' | 'weight_kg'>[]): { slope: number; n: number; span: number } {
  const pts = days.filter((d) => d.weight_kg != null).map((d) => [Date.parse(d.date) / 86_400_000, d.weight_kg!] as const);
  const n = pts.length;
  if (n < 2) return { slope: 0, n, span: 0 };
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  const den = pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  const num = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0);
  return { slope: den ? num / den : 0, n, span: pts[n - 1][0] - pts[0][0] };
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
/** A half-logged day would drag every average down; under 800 kcal is treated as incomplete. */
const complete = (d: DayStat) => d.kcal >= 800;

/** Energy balance: what you ate minus what your weight change accounts for. */
export function measuredMaintenance(days: DayStat[]): { kcal: number; days: number; weighIns: number } | null {
  const logged = days.filter(complete);
  const w = weightSlope(days);
  if (logged.length < 10 || w.n < 4 || w.span < 14) return null;
  const kcal = mean(logged.map((d) => d.kcal)) - w.slope * KCAL_PER_KG;
  return kcal > 1000 && kcal < 6000 ? { kcal: Math.round(kcal / 10) * 10, days: logged.length, weighIns: w.n } : null;
}

export type RangeSummary = ReturnType<typeof summarise>;
export function summarise(days: DayStat[], t: Profile) {
  const logged = days.filter((d) => d.entries > 0);
  const withSteps = days.filter((d) => d.steps != null);
  const weights = days.filter((d) => d.weight_kg != null).map((d) => d.weight_kg!);
  const avg = (k: 'kcal' | 'protein_g' | 'carbs_g' | 'fat_g') => Math.round(mean(logged.map((d) => d[k])));
  const minutes = days.reduce((s, d) => s + d.workout_min, 0);
  return {
    logged: logged.length,
    total: days.length,
    kcal: avg('kcal'),
    protein_g: avg('protein_g'),
    carbs_g: avg('carbs_g'),
    fat_g: avg('fat_g'),
    steps: Math.round(mean(withSteps.map((d) => d.steps!))),
    water_ml: Math.round(mean(days.filter((d) => d.water_ml > 0).map((d) => d.water_ml))),
    workout_min: minutes,
    weight_change: weights.length > 1 ? Math.round((weights[weights.length - 1] - weights[0]) * 10) / 10 : null,
    goals: [
      { key: 'kcal', label: 'Energy within 10% of target', hit: logged.filter((d) => Math.abs(d.kcal - t.kcal_target) <= t.kcal_target * 0.1).length, of: logged.length },
      { key: 'protein', label: 'Protein target reached', hit: logged.filter((d) => d.protein_g >= t.protein_target * 0.95).length, of: logged.length },
      { key: 'steps', label: 'Step target reached', hit: withSteps.filter((d) => d.steps! >= t.steps_target).length, of: withSteps.length },
      { key: 'water', label: 'Water target reached', hit: days.filter((d) => d.water_ml >= t.water_target_ml).length, of: days.length },
    ],
  };
}

/** `days` is a run of consecutive days, oldest first, ideally 28 long. Every insight states what it is based on. */
export function insights(days: DayStat[], p: Profile): Insight[] {
  const out: Insight[] = [];
  const logged = days.filter(complete);
  const last14 = days.slice(-14);
  const recent = last14.filter(complete);
  const n = recent.length;
  const basis = `${n} fully logged days in the last 14`;

  if (n < 3) {
    out.push({
      id: 'start', tone: 'info', title: 'Log three full days to unlock patterns',
      body: 'Insights compare your own days with each other, so they need a few complete ones first.', basis,
    });
  } else {
    const avgKcal = mean(recent.map((d) => d.kcal));
    if (recent.filter((d) => d.kcal < MIN_KCAL).length >= 3) {
      out.push({
        id: 'low-intake', tone: 'watch', title: 'Several very low-energy days',
        body: `At least three recent days were under ${MIN_KCAL} kcal. If those logs are complete, it is hard to meet your nutrient needs at that level. A doctor or dietitian can help you find a safer pace.`, basis,
      });
    }
    const protein = mean(recent.map((d) => d.protein_g));
    if (protein < p.protein_target * 0.85) {
      out.push({
        id: 'protein', tone: 'watch', title: `Protein is ${Math.round(p.protein_target - protein)} g short on a typical day`,
        body: `You average ${Math.round(protein)} g against a ${p.protein_target} g target. Adding one protein-rich item at your lightest meal is usually the easiest fix.`, basis,
      });
    } else if (protein >= p.protein_target * 0.95) {
      out.push({ id: 'protein', tone: 'good', title: 'Protein is on target', body: `You average ${Math.round(protein)} g a day against a ${p.protein_target} g target.`, basis });
    }
    const isWeekend = (d: DayStat) => [0, 6].includes(new Date(d.date + 'T00:00:00Z').getUTCDay());
    const we = logged.filter(isWeekend);
    const wd = logged.filter((d) => !isWeekend(d));
    if (we.length >= 2 && wd.length >= 4) {
      const gap = Math.round(mean(we.map((d) => d.kcal)) - mean(wd.map((d) => d.kcal)));
      if (gap > avgKcal * 0.12) {
        out.push({
          id: 'weekend', tone: 'info', title: `Weekends run ${gap} kcal higher`,
          body: 'That is a normal pattern. If it is slowing your goal, planning one weekend meal ahead tends to matter more than tightening weekdays.', basis: `${we.length} weekend and ${wd.length} weekday logs in the last ${days.length} days`,
        });
      }
    }
    // Only judge micronutrients on days where most entries actually carry that data.
    const micro = recent.filter((d) => d.entries > 0 && d.micro_entries / d.entries >= 0.7);
    if (micro.length >= 3) {
      const b = `${micro.length} days where most foods have micronutrient data`;
      const fibre = mean(micro.map((d) => d.fiber_g ?? 0));
      if (fibre < 20) out.push({ id: 'fibre', tone: 'watch', title: `Fibre averages ${Math.round(fibre)} g`, body: 'The general adult reference is 28 g. Beans, lentils, whole grains, fruit and vegetables all move it quickly.', basis: b });
      const sodium = mean(micro.map((d) => d.sodium_mg ?? 0));
      if (sodium > 2300) out.push({ id: 'sodium', tone: 'watch', title: `Sodium averages ${Math.round(sodium).toLocaleString('en')} mg`, body: 'The general adult limit is 2,300 mg. Packaged snacks, sauces and restaurant meals are the usual sources.', basis: b });
    }
  }

  const w = weightSlope(days);
  if (w.n >= 4 && w.span >= 10) {
    const week = w.slope * 7;
    const latest = [...days].reverse().find((d) => d.weight_kg != null)!.weight_kg!;
    const b = `${w.n} weigh-ins over ${Math.round(w.span)} days`;
    const rate = `${Math.abs(week).toFixed(2)} kg a week`;
    if (week < -latest * 0.01) {
      out.push({ id: 'weight', tone: 'watch', title: 'Weight is dropping quickly', body: `The trend is about ${rate}, faster than 1% of body weight. Eating a little more usually protects muscle and energy. If this is unintended, please see a doctor.`, basis: b });
    } else if (Math.abs(week) < 0.1) {
      out.push({ id: 'weight', tone: p.goal === 'maintain' ? 'good' : 'info', title: 'Weight is holding steady', body: 'Day-to-day swings are mostly water. Your underlying trend is flat.', basis: b });
    } else {
      const wanted = (p.goal === 'lose' && week < 0) || (p.goal === 'gain' && week > 0);
      out.push({ id: 'weight', tone: wanted ? 'good' : 'info', title: `Trend: ${week < 0 ? 'down' : 'up'} ${rate}`, body: wanted ? 'That matches the direction you chose, at a sustainable pace.' : 'That is the underlying trend, with daily swings smoothed out.', basis: b });
    }
  }
  const m = measuredMaintenance(days);
  if (m) {
    out.push({
      id: 'maintenance', tone: 'info', title: `You maintain at roughly ${m.kcal.toLocaleString('en')} kcal`,
      body: 'This comes from your own intake and weight change instead of a formula. Missed snacks in the log make it read low.', basis: `${m.days} logged days and ${m.weighIns} weigh-ins`,
    });
  }
  const steps = (xs: DayStat[]) => xs.filter((d) => d.steps != null).map((d) => d.steps!);
  const now = steps(days.slice(-7));
  const before = steps(days.slice(-14, -7));
  if (now.length >= 4 && before.length >= 4) {
    const change = Math.round((mean(now) / Math.max(1, mean(before)) - 1) * 100);
    if (Math.abs(change) >= 10) out.push({ id: 'steps', tone: change > 0 ? 'good' : 'info', title: `Steps ${change > 0 ? 'up' : 'down'} ${Math.abs(change)}% on last week`, body: `You averaged ${Math.round(mean(now)).toLocaleString('en')} steps a day this week.`, basis: `${now.length} days this week, ${before.length} the week before` });
  }
  const rank = { watch: 0, good: 1, info: 2 };
  return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
}
