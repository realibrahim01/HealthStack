import { useState } from 'react';
import { View } from 'react-native';
import { heightUnit, parseNum, showHeight, showWeight, toCm, toKg, weightUnit } from '@/lib/format';
import { space } from '@/lib/theme';
import { ACTIVITY, ageOn, bmi, localDate, suggestTargets } from '@/shared/health.ts';
import type { Activity, Diet, Goal, Me, Sex } from '@/shared/types.ts';
import { Button, Card, Choice, Field, Txt } from './ui';

const SEX = [{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }, { value: 'none', label: 'Prefer not to say' }] as const;
const GOALS: { value: Goal; label: string }[] = [{ value: 'lose', label: 'Lose weight' }, { value: 'maintain', label: 'Stay steady' }, { value: 'gain', label: 'Gain weight' }];
const DIETS: { value: Diet; label: string }[] = [{ value: 'any', label: 'Everything' }, { value: 'egg', label: 'Vegetarian + eggs' }, { value: 'vegetarian', label: 'Vegetarian' }, { value: 'vegan', label: 'Vegan' }];

/** Used for onboarding and again in the profile. Hands back a profile patch and, if it changed, today's weight. */
export function BodyForm({ me, action, busy, onSave }: { me: Me; action: string; busy: boolean; onSave: (patch: Partial<Me>, weightKg: number | null) => void }) {
  const [units, setUnits] = useState(me.units);
  const u = { units };
  const [sex, setSex] = useState<Sex | 'none' | null>(me.sex ?? (me.onboarded ? 'none' : null));
  const [birth, setBirth] = useState(me.birth_date ?? '');
  const [height, setHeight] = useState(me.height_cm ? showHeight(me.height_cm, u) : '');
  const [weight, setWeight] = useState(me.weight_kg ? showWeight(me.weight_kg, u) : '');
  const [goalWeight, setGoalWeight] = useState(me.goal_weight_kg ? showWeight(me.goal_weight_kg, u) : '');
  const [activity, setActivity] = useState<Activity>(me.activity);
  const [goal, setGoal] = useState<Goal>(me.goal);
  const [diet, setDiet] = useState<Diet>(me.diet);
  const [avoid, setAvoid] = useState(me.avoid);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const switchUnits = (next: Me['units']) => {
    if (next === units) return;
    const n = { units: next };
    const conv = (s: string, to: (v: number, x: typeof u) => number, show: (v: number, x: typeof u) => string) => { const v = parseNum(s); return v === null ? s : show(to(v, u), n); };
    setHeight(conv(height, toCm, showHeight)); setWeight(conv(weight, toKg, showWeight)); setGoalWeight(conv(goalWeight, toKg, showWeight));
    setUnits(next);
  };

  const submit = () => {
    const e: Record<string, string> = {};
    const real = /^\d{4}-\d{2}-\d{2}$/.test(birth) && !Number.isNaN(Date.parse(birth)) && new Date(birth).toISOString().startsWith(birth);
    const age = real ? ageOn(birth, localDate()) : 0;
    if (!real || age > 120) e.birth = 'Use the format 1995-06-30.';
    else if (age < 13) e.birth = 'HealthStack is for people aged 13 and over.';
    const cm = toCm(parseNum(height) ?? 0, u), kg = toKg(parseNum(weight) ?? 0, u);
    if (cm < 90 || cm > 250) e.height = `Enter your height in ${heightUnit(u)}.`;
    if (kg < 25 || kg > 400) e.weight = `Enter your weight in ${weightUnit(u)}.`;
    const gw = goalWeight.trim() ? toKg(parseNum(goalWeight) ?? 0, u) : null;
    if (gw !== null && (gw < 25 || gw > 400)) e.goal = `Enter a weight in ${weightUnit(u)}, or leave it empty.`;
    else if (gw !== null && !e.height && goal === 'lose' && bmi(gw, cm) < 18.5) e.goal = 'That is below the usual healthy range for your height. Please choose a higher weight or talk to a doctor.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const { note, ...targets } = suggestTargets({ sex: sex === 'none' ? null : sex, age, height_cm: cm, weight_kg: kg, activity, goal });
    // Rounded so that opening and saving in imperial doesn't drift the stored value.
    const r1 = (n: number) => Math.round(n * 10) / 10;
    onSave({ units, sex: sex === 'none' ? null : sex, birth_date: birth, height_cm: r1(cm), activity, goal, goal_weight_kg: gw === null ? null : r1(gw), diet, avoid, ...targets }, r1(kg) === (me.weight_kg === null ? null : r1(me.weight_kg)) ? null : r1(kg));
  };

  return (
    <>
      <Card title="About you">
        <Choice label="Units" options={[{ value: 'metric', label: 'kg, cm' }, { value: 'imperial', label: 'lb, in' }]} value={units} onChange={switchUnits} />
        <Txt soft v="small">Sex is used only in the energy formula.</Txt>
        <Choice label="Sex" options={SEX} value={sex} onChange={setSex} />
        <Field label="Birth date" placeholder="1995-06-30" value={birth} onChangeText={setBirth} error={errors.birth} autoComplete="birthdate-full" maxLength={10} />
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Field label="Height" unit={heightUnit(u)} style={{ flex: 1 }} value={height} onChangeText={setHeight} inputMode="decimal" error={errors.height} />
          <Field label="Weight" unit={weightUnit(u)} style={{ flex: 1 }} value={weight} onChangeText={setWeight} inputMode="decimal" error={errors.weight} />
        </View>
      </Card>
      <Card title="Your goal">
        <Choice label="Goal" options={GOALS} value={goal} onChange={setGoal} />
        {goal !== 'maintain' && <Field label="Goal weight (optional)" unit={weightUnit(u)} value={goalWeight} onChangeText={setGoalWeight} inputMode="decimal" error={errors.goal} />}
        <Choice label="Activity level" options={(Object.keys(ACTIVITY) as Activity[]).map((a) => ({ value: a, label: ACTIVITY[a].label }))} value={activity} onChange={setActivity} />
        <Txt v="small" soft>{ACTIVITY[activity].hint}</Txt>
      </Card>
      <Card title="How you eat">
        <Choice label="Diet" options={DIETS} value={diet} onChange={setDiet} />
        <Field label="Foods to avoid (optional)" placeholder="peanuts, tofu" value={avoid} onChangeText={setAvoid} maxLength={300} hint="Separate with commas. Used for meal ideas. Always check labels if you have an allergy." />
      </Card>
      {Object.keys(errors).length > 0 && <Txt role="alert" v="strong">Please fix the highlighted fields above.</Txt>}
      <Button label={action} busy={busy} onPress={submit} />
    </>
  );
}
