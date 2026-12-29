import assert from 'node:assert/strict';
import test from 'node:test';
import { parseMeal, urgentReply } from '../ai.ts';
import { activeKcal, addDays, ageOn, insights, localDate, measuredMaintenance, suggestTargets, weightSlope } from '../../shared/health.ts';
import { scale } from '../../shared/nutrients.ts';
import type { DayStat, Profile } from '../../shared/types.ts';

const profile: Profile = {
  name: 'T', sex: 'male', birth_date: '1995-01-01', height_cm: 178, activity: 'light', goal: 'lose', goal_weight_kg: 72, diet: 'any', avoid: '', units: 'metric',
  kcal_target: 2000, protein_target: 140, carbs_target: 220, fat_target: 62, steps_target: 8000, water_target_ml: 2500, workout_min_target: 150, ai_consent: false, onboarded: true,
};
const day = (i: number, over: Partial<DayStat> = {}): DayStat => ({
  date: addDays('2026-03-02', i), entries: 3, micro_entries: 3, kcal: 2000, protein_g: 140, carbs_g: 220, fat_g: 62, fiber_g: 30, sodium_mg: 1800,
  water_ml: 2500, steps: 8000, weight_kg: null, workout_min: 0, foot_kcal: 0, other_kcal: 0, ...over,
});
const body = { sex: 'male' as const, age: 30, height_cm: 178, weight_kg: 80, activity: 'light' as const, goal: 'lose' as const };

test('localDate uses the local calendar day, not UTC', () => {
  assert.equal(localDate(new Date(2026, 0, 5, 0, 30)), '2026-01-05');
  assert.equal(localDate(new Date(2026, 0, 5, 23, 30)), '2026-01-05');
});
test('ageOn counts birthdays', () => {
  assert.equal(ageOn('2000-06-15', '2026-06-14'), 25);
  assert.equal(ageOn('2000-06-15', '2026-06-15'), 26);
});
test('targets match Mifflin-St Jeor and macros add up', () => {
  const t = suggestTargets({ ...body, goal: 'maintain' });
  assert.equal(t.kcal_target, 2430); // (800 + 1112.5 - 150 + 5) * 1.375 = 2430.3
  const macros = t.protein_target * 4 + t.carbs_target * 4 + t.fat_target * 9;
  assert.ok(Math.abs(macros - t.kcal_target) < 12, `${macros} vs ${t.kcal_target}`);
});
test('targets stay safe: floors, minors, underweight', () => {
  assert.ok(suggestTargets({ ...body, sex: 'female', age: 75, height_cm: 145, weight_kg: 45, activity: 'sedentary' }).kcal_target >= 1200);
  const minor = suggestTargets({ ...body, age: 16 });
  assert.equal(minor.kcal_target, suggestTargets({ ...body, age: 16, goal: 'maintain' }).kcal_target);
  assert.match(minor.note, /doctor/);
  assert.match(suggestTargets({ ...body, weight_kg: 52 }).note, /below the usual/);
});
test('unknown nutrients stay unknown when scaled', () => {
  const s = scale({ kcal: 100, protein_g: 10, carbs_g: 5, fat_g: 1, iron_mg: null, fiber_g: 0 }, 2);
  assert.equal(s.kcal, 200);
  assert.equal(s.iron_mg, null);
  assert.equal(s.fiber_g, 0);
});
test('walks already in the step count are not counted twice', () => {
  assert.equal(activeKcal({ steps: 10_000, foot_kcal: 200, other_kcal: 100 }, 70), 450);
  assert.equal(activeKcal({ steps: null, foot_kcal: 200, other_kcal: 0 }, 70), 200);
});
test('measured maintenance recovers a known energy balance', () => {
  // Eating 2000 and losing 0.05 kg/day means burning 2000 + 385.
  const days = Array.from({ length: 21 }, (_, i) => day(i, { weight_kg: 80 - i * 0.05 }));
  assert.ok(Math.abs(weightSlope(days).slope + 0.05) < 1e-9);
  assert.equal(measuredMaintenance(days)!.kcal, 2390);
  assert.equal(measuredMaintenance(days.slice(0, 9)), null, 'too little data gives no number');
});
test('insights: honest when empty, flags fast loss and low intake, ignores sparse micronutrient data', () => {
  const ids = (d: DayStat[]) => insights(d, profile).map((i) => i.id + ':' + i.tone);
  assert.deepEqual(ids(Array.from({ length: 28 }, (_, i) => day(i, { entries: 0, micro_entries: 0, kcal: 0, steps: null }))), ['start:info']);
  assert.ok(ids(Array.from({ length: 28 }, (_, i) => day(i, { weight_kg: 80 - i * 0.2 }))).includes('weight:watch'));
  assert.ok(ids(Array.from({ length: 28 }, (_, i) => day(i, { kcal: 900 }))).includes('low-intake:watch'));
  const lowFibre = { fiber_g: 5 };
  assert.ok(ids(Array.from({ length: 28 }, (_, i) => day(i, lowFibre))).includes('fibre:watch'));
  assert.ok(!ids(Array.from({ length: 28 }, (_, i) => day(i, { ...lowFibre, micro_entries: 1 }))).includes('fibre:watch'));
});
test('meal text parser', () => {
  assert.deepEqual(parseMeal('2 rotis, 150g dal and a glass of milk'), [
    { food: 'rotis', amount: 2, unit: 'piece' }, { food: 'dal', amount: 150, unit: 'g' }, { food: 'milk', amount: 250, unit: 'ml' },
  ]);
  assert.deepEqual(parseMeal('chicken breast'), [{ food: 'chicken breast', amount: null, unit: null }]);
  assert.deepEqual(parseMeal('half a bowl of rice'), [{ food: 'rice', amount: 100, unit: 'g' }]);
  assert.deepEqual(parseMeal(' , '), []);
});
test('urgent messages bypass the model', () => {
  assert.match(urgentReply('I have chest pain after running')!, /emergency/);
  assert.match(urgentReply('sometimes I want to kill myself')!, /findahelpline/);
  assert.match(urgentReply('I keep purging after meals')!, /eating disorder/);
  assert.equal(urgentReply('chest day workout ideas?'), null);
});
