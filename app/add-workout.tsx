import { useState } from 'react';
import { View } from 'react-native';
import { DayNav } from '@/components/day-nav';
import { toast } from '@/components/toast';
import { Button, Card, Choice, Field, goBack, IconButton, Screen, Txt } from '@/components/ui';
import { useMe, useSend } from '@/lib/api';
import { useDay } from '@/lib/day';
import { num, parseNum, toKg, weightUnit } from '@/lib/format';
import { space } from '@/lib/theme';
import { workoutKcal, WORKOUTS } from '@/shared/health.ts';

type Row = { name: string; sets: string; reps: string; weight: string };

export default function AddWorkout() {
  const { date } = useDay();
  const me = useMe().data;
  const send = useSend();
  const [type, setType] = useState('Walking');
  const [minutes, setMinutes] = useState('30');
  const [kcal, setKcal] = useState('');
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  if (!me) return null;
  const min = Math.round(parseNum(minutes) ?? 0);
  const estimate = workoutKcal(type, min, me.weight_kg ?? 70);
  const set = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const save = () => {
    if (min < 1 || min > 1440) return toast('Enter how many minutes you moved.', 'error');
    const own = parseNum(kcal);
    if (kcal.trim() && (own === null || own < 0 || own > 10_000)) return toast('Energy should be a number up to 10,000.', 'error');
    const int = (s: string, max: number) => { const n = Math.round(parseNum(s) ?? 0); return n >= 1 && n <= max ? n : undefined; };
    const exercises = rows.filter((r) => r.name.trim()).map((r) => { const w = parseNum(r.weight); return { name: r.name, sets: int(r.sets, 100), reps: int(r.reps, 1000), weight_kg: w !== null && w >= 0 ? Math.round(toKg(w, me) * 10) / 10 : undefined }; });
    send.mutate({ path: '/workouts', body: { date, type, minutes: min, kcal: own === null ? undefined : Math.round(own), notes, exercises }, done: 'Workout saved' }, { onSuccess: goBack });
  };
  return (
    <Screen title="Log a workout" sub={<DayNav />} back>
      <View style={{ width: '100%', maxWidth: 680, alignSelf: 'center', gap: space.lg }}>
        <Card title="Activity">
          <Choice label="Activity" options={Object.keys(WORKOUTS).map((w) => ({ value: w, label: w }))} value={type} onChange={setType} />
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Field label="Duration" unit="min" style={{ flex: 1 }} value={minutes} onChangeText={setMinutes} inputMode="numeric" />
            <Field label="Energy (optional)" unit="kcal" style={{ flex: 1 }} value={kcal} onChangeText={setKcal} inputMode="numeric" placeholder={String(estimate)} />
          </View>
          <Txt v="small" soft>Estimated {num(estimate)} kcal above resting{me.weight_kg ? '' : ', using 70 kg because no weight is logged'}. This does not raise your food target, which already includes your activity level.</Txt>
        </Card>
        <Card title="Exercises">
          {rows.map((r, i) => (
            <View key={i} style={{ gap: space.sm }}>
              <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
                <Field label={`Exercise ${i + 1}`} style={{ flex: 1 }} value={r.name} onChangeText={(name) => set(i, { name })} maxLength={60} />
                <IconButton icon="close" label={`Remove exercise ${i + 1}`} onPress={() => setRows(rows.filter((_, j) => j !== i))} />
              </View>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <Field label="Sets" style={{ flex: 1 }} value={r.sets} onChangeText={(sets) => set(i, { sets })} inputMode="numeric" />
                <Field label="Reps" style={{ flex: 1 }} value={r.reps} onChangeText={(reps) => set(i, { reps })} inputMode="numeric" />
                <Field label="Weight" unit={weightUnit(me)} style={{ flex: 1.3 }} value={r.weight} onChangeText={(weight) => set(i, { weight })} inputMode="decimal" />
              </View>
            </View>
          ))}
          <Button kind="quiet" icon="add" label="Add exercise" disabled={rows.length >= 40} onPress={() => setRows([...rows, { name: '', sets: '', reps: '', weight: '' }])} />
          <Field label="Notes (optional)" multiline maxLength={500} value={notes} onChangeText={setNotes} />
        </Card>
        <Button label="Save workout" busy={send.isPending} onPress={save} />
      </View>
    </Screen>
  );
}
