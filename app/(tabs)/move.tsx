import { router } from 'expo-router';
import { View } from 'react-native';
import { Chart } from '@/components/charts';
import { Button, Card, Columns, Divider, Failed, IconButton, Loading, Meter, Screen, Txt } from '@/components/ui';
import { useMe, useRange, useSend, useWorkouts } from '@/lib/api';
import { dayLabel, useDay } from '@/lib/day';
import { confirm, num, showWeight, weightUnit } from '@/lib/format';
import { font, useColors } from '@/lib/theme';
import { addDays } from '@/shared/health.ts';
import type { Exercise, Me } from '@/shared/types.ts';

export default function Move() {
  const c = useColors();
  const { today } = useDay();
  const me = useMe().data;
  const week = useRange(addDays(today, -6), today);
  const workouts = useWorkouts();
  const send = useSend();
  if (!me) return null;
  const err = week.error ?? workouts.error;
  return (
    <Screen title="Move" sub="Your last seven days">
      <Button icon="add" label="Log a workout" onPress={() => router.push('/add-workout')} />
      {err ? <Failed error={err} retry={() => { week.refetch(); workouts.refetch(); }} /> : !week.data || !workouts.data ? <Loading /> : (
        <Columns>
          <>
            <Card title="Active minutes">
              <Meter label="Workouts in the last 7 days" value={week.data.summary.workout_min} target={me.workout_min_target} unit="min" color={c.protein} />
              <Txt v="small" soft>The WHO suggests at least 150 minutes of moderate activity a week for most adults.</Txt>
            </Card>
            <Chart title="Steps" kind="column" unit="steps" color={c.protein} target={me.steps_target} empty="Add your steps on the Today tab to see them here."
              points={week.data.days.map((d) => ({ label: dayLabel(d.date, today).split(',')[0], value: d.steps }))} />
          </>
          <Card title="Workout history">
            {!workouts.data.length && <Txt soft>Nothing logged yet. A short walk counts.</Txt>}
            {workouts.data.map((w) => (
              <View key={w.id} style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Txt style={{ fontFamily: font.medium }}>{w.type}</Txt>
                    <Txt v="small" soft>{dayLabel(w.date, today)}  ·  {w.minutes} min  ·  about {num(w.kcal)} kcal</Txt>
                    {w.exercises.map((x, i) => <Txt key={i} v="small">{describe(x, me)}</Txt>)}
                    {!!w.notes && <Txt v="small" soft>{w.notes}</Txt>}
                  </View>
                  <IconButton icon="trash-outline" label={`Delete ${w.type} on ${dayLabel(w.date, today)}`} color={c.soft} onPress={() => confirm('Delete this workout?', `${w.type}, ${w.minutes} min`, 'Delete', () => send.mutate({ path: `/workouts/${w.id}`, method: 'DELETE' }))} />
                </View>
                <Divider />
              </View>
            ))}
          </Card>
        </Columns>
      )}
    </Screen>
  );
}
const describe = (x: Exercise, me: Me) =>
  [x.name, x.sets && x.reps ? `${x.sets} × ${x.reps}` : x.reps ? `${x.reps} reps` : x.sets ? `${x.sets} sets` : '', x.weight_kg ? `${showWeight(x.weight_kg, me)} ${weightUnit(me)}` : ''].filter(Boolean).join('  ');
