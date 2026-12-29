import { useState } from 'react';
import { View } from 'react-native';
import { Chart, SplitBar, type Point } from '@/components/charts';
import { Disclaimer, InsightCard } from '@/components/insight';
import { Card, Choice, Columns, Failed, Loading, Meter, Screen, Txt } from '@/components/ui';
import { useInsights, useMe, useRange } from '@/lib/api';
import { useDay } from '@/lib/day';
import { num, showWeight, weightUnit } from '@/lib/format';
import { space, useColors } from '@/lib/theme';
import { addDays, type RangeSummary } from '@/shared/health.ts';
import type { DayStat } from '@/shared/types.ts';

const RANGES = [{ value: '1', label: 'Day' }, { value: '7', label: 'Week' }, { value: '30', label: 'Month' }, { value: '91', label: '3 months' }] as const;
type R = (typeof RANGES)[number]['value'];

const short = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en', { day: 'numeric', month: 'short' });
/** One point per day, or one weekly average per point once days get too thin to read. */
export function series(days: DayStat[], pick: (d: DayStat) => number | null): Point[] {
  if (days.length <= 31) return days.map((d) => ({ label: short(d.date), value: pick(d) }));
  const out: Point[] = [];
  for (let i = days.length % 7; i < days.length; i += 7) {
    const v = days.slice(i, i + 7).map(pick).filter((x) => x !== null);
    out.push({ label: short(days[i].date), value: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null });
  }
  return out;
}

export default function Trends() {
  const c = useColors();
  const { today } = useDay();
  const me = useMe().data;
  const [r, setR] = useState<R>('7');
  // Longer ranges stop at yesterday: a half-logged today would pull every average down.
  const end = r === '1' ? today : addDays(today, -1);
  const range = useRange(addDays(end, 1 - Number(r)), end);
  const tips = useInsights(today);
  if (!me) return null;
  const s = range.data?.summary;
  const long = r === '91' ? ', weekly average' : '';
  return (
    <Screen title="Trends" sub={r === '1' ? 'Today so far' : 'Finished days, up to yesterday'}>
      <Choice label="Time range" options={RANGES} value={r} onChange={setR} />
      {range.isError ? <Failed error={range.error} retry={range.refetch} /> : !range.data || !s ? <Loading /> : (
        <View style={{ gap: space.lg, opacity: range.isPlaceholderData ? 0.5 : 1 }}>
          <Compare now={s} before={range.data.previous} label={{ 1: 'yesterday', 7: 'the week before', 30: 'the month before', 91: 'the 3 months before' }[r]} />
          <Columns>
            <>
              {r !== '1' && <Chart title={'Energy' + long} kind="column" unit="kcal" color={c.protein} target={me.kcal_target} empty="Log food to see your energy trend." points={series(range.data.days, (d) => (d.entries ? d.kcal : null))} />}
              {r !== '1' && <Chart title={'Weight' + long} kind="line" unit={weightUnit(me)} digits={1} color={c.fat} empty="Log your weight a few times to see the trend." points={series(range.data.days, (d) => (d.weight_kg == null ? null : Number(showWeight(d.weight_kg, me).replace(',', ''))))} />}
              {r !== '1' && <Chart title={'Steps' + long} kind="column" unit="steps" color={c.protein} target={me.steps_target} empty="Log steps to see your activity trend." points={series(range.data.days, (d) => d.steps)} />}
              <Card title="Average macro split">
                {s.logged ? <SplitBar parts={[{ label: 'Protein', value: s.protein_g * 4, color: c.protein }, { label: 'Carbohydrates', value: s.carbs_g * 4, color: c.carbs }, { label: 'Fat', value: s.fat_g * 9, color: c.fat }]} /> : <Txt soft>Nothing logged in this period.</Txt>}
              </Card>
            </>
            <>
              <Card title="Goals">
                {s.goals.map((g) => (g.of ? <Meter key={g.key} label={g.label} value={g.hit} target={g.of} unit={g.of === 1 ? 'day' : 'days'} color={c.protein} /> : <Txt key={g.key} v="small" soft>{g.label}: nothing logged yet</Txt>))}
              </Card>
              <Txt v="h2">What your data says</Txt>
              {tips.isError ? <Failed error={tips.error} retry={tips.refetch} /> : tips.data?.map((i) => <InsightCard key={i.id} insight={i} />) ?? <Loading />}
              <Disclaimer />
            </>
          </Columns>
        </View>
      )}
    </Screen>
  );
}

function Compare({ now, before, label }: { now: RangeSummary; before: RangeSummary; label: string }) {
  const me = useMe().data!;
  const change = (a: number, b: number) => (!a || !b ? 'nothing to compare yet' : a === b ? `same as ${label}` : `${a > b ? '+' : '−'}${num(Math.abs(a - b))} vs ${label}`);
  const tiles = [
    { k: 'kcal a day', v: now.kcal ? num(now.kcal) : '–', d: change(now.kcal, before.kcal) },
    { k: 'g protein a day', v: now.protein_g ? num(now.protein_g) : '–', d: change(now.protein_g, before.protein_g) },
    { k: 'steps a day', v: now.steps ? num(now.steps) : '–', d: change(now.steps, before.steps) },
    { k: 'workout minutes', v: num(now.workout_min), d: change(now.workout_min, before.workout_min) },
    { k: `${weightUnit(me)} change`, v: now.weight_change == null ? '–' : `${now.weight_change > 0 ? '+' : now.weight_change < 0 ? '−' : ''}${showWeight(Math.abs(now.weight_change), me)}`, d: 'first to last weigh-in' },
  ];
  return (
    <Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.lg }}>
        {tiles.map((t) => <View key={t.k} style={{ flexGrow: 1, flexBasis: 130 }}><Txt v="stat">{t.v}</Txt><Txt v="small">{t.k}</Txt><Txt v="small" soft>{t.d}</Txt></View>)}
      </View>
      <Txt v="small" soft>{now.logged} of {now.total} {now.total === 1 ? 'day' : 'days'} logged. Averages only count logged days.</Txt>
    </Card>
  );
}
