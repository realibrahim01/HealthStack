import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { DayNav } from '@/components/day-nav';
import { InsightCard } from '@/components/insight';
import { toast } from '@/components/toast';
import { Button, Card, Columns, Failed, Field, Loading, Meter, Screen, Txt } from '@/components/ui';
import { queryClient, useDayData, useInsights, useMe, useSend } from '@/lib/api';
import { useDay } from '@/lib/day';
import { num, parseNum, showWeight, toKg, weightUnit } from '@/lib/format';
import { countLegacyDays, importLegacy } from '@/lib/legacy';
import { font, hero, radius, space, useColors } from '@/lib/theme';
import { activeKcal } from '@/shared/health.ts';
import { MEALS, type Day, type Me } from '@/shared/types.ts';

export default function Today() {
  const c = useColors();
  const { date, today } = useDay();
  const me = useMe().data;
  const day = useDayData(date);
  const tips = useInsights(today);
  if (!me) return null;
  return (
    <Screen title={date === today ? `Hi, ${me.name.split(' ')[0]}` : 'Your day'} sub={<DayNav />} right={
      <Pressable role="link" aria-label="Profile and settings" onPress={() => router.push('/profile')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center' }}>
        <Txt v="strong" color={c.brand}>{me.name[0].toUpperCase()}</Txt>
      </Pressable>
    }>
      <LegacyImport />
      {day.isError ? <Failed error={day.error} retry={day.refetch} /> : !day.data ? <Loading /> : (
        <Columns>
          <>
            <Stack day={day.data} me={me} />
            <Card title="Macros">
              <Meter label="Protein" value={day.data.stat.protein_g} target={me.protein_target} unit="g" color={c.protein} />
              <Meter label="Carbohydrates" value={day.data.stat.carbs_g} target={me.carbs_target} unit="g" color={c.carbs} />
              <Meter label="Fat" value={day.data.stat.fat_g} target={me.fat_target} unit="g" color={c.fat} />
            </Card>
          </>
          <>
            <Water day={day.data} me={me} />
            {/* Remount per day so a half-typed number never lands on another date. */}
            <Quick key={date} day={day.data} me={me} />
            {date === today && tips.data?.[0] && <InsightCard insight={tips.data[0]} />}
          </>
        </Columns>
      )}
    </Screen>
  );
}

/** The logo made from your day: one bar per meal, as long as its share of the daily target. */
function Stack({ day, me }: { day: Day; me: Me }) {
  const { date } = useDay();
  const left = Math.round(me.kcal_target - day.stat.kcal);
  const totals = MEALS.map((m) => ({ m, kcal: day.entries.filter((e) => e.meal === m).reduce((s, e) => s + e.kcal, 0) }));
  // Scale to half the target (a very large meal), or to the biggest meal if it goes beyond that.
  const full = Math.max(me.kcal_target / 2, ...totals.map((t) => t.kcal));
  return (
    <View style={{ backgroundColor: hero.bg, borderRadius: radius.lg, padding: space.xl, gap: space.lg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View>
          <Txt v="hero" color={hero.ink}>{num(Math.abs(left))}</Txt>
          <Txt color={hero.soft}>{left >= 0 ? 'kcal left' : 'kcal over target'}</Txt>
        </View>
        {day.streak > 1 && <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', paddingTop: 6 }}><Ionicons name="flame" size={16} color={hero.bar} /><Txt v="small" color={hero.soft}>{day.streak} days logged</Txt></View>}
      </View>
      <View style={{ gap: space.sm }}>
        {totals.map(({ m, kcal }, i) => (
          <Pressable key={m} role="button" aria-label={`${m}, ${Math.round(kcal)} kcal. Add food`} onPress={() => router.push({ pathname: '/add-food', params: { meal: m, date } })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
            <Txt v="small" color={hero.ink} style={{ width: 70, fontFamily: font.medium }}>{m}</Txt>
            <View style={{ flex: 1, height: 18, borderRadius: 5, backgroundColor: hero.track }}>
              <View style={{ height: 18, borderRadius: 5, width: `${(kcal / full) * 100}%`, backgroundColor: hero.bar, opacity: [1, 0.85, 0.7, 0.55][i] }} />
            </View>
            {kcal > 0 ? <Txt v="small" color={hero.ink} style={{ width: 40, textAlign: 'right' }}>{num(kcal)}</Txt> : <View style={{ width: 40, alignItems: 'flex-end' }}><Ionicons name="add" size={20} color={hero.soft} /></View>}
          </Pressable>
        ))}
      </View>
      <Txt v="small" color={hero.soft}>{num(day.stat.kcal)} of {num(me.kcal_target)} kcal eaten</Txt>
    </View>
  );
}

function Water({ day, me }: { day: Day; me: Me }) {
  const c = useColors();
  const send = useSend();
  const add = (ml: number) => send.mutate({ path: `/metrics/${day.stat.date}`, method: 'PUT', body: { water_add: ml } });
  return (
    <Card title="Water">
      <Meter label={day.stat.water_ml >= me.water_target_ml ? 'Target reached' : `${num(me.water_target_ml - day.stat.water_ml)} ml to go`} value={day.stat.water_ml} target={me.water_target_ml} unit="ml" color={c.fat} />
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        <Button kind="quiet" icon="add" label="250 ml" hint="Add 250 ml of water" disabled={send.isPending} onPress={() => add(250)} />
        <Button kind="quiet" icon="add" label="500 ml" hint="Add 500 ml of water" disabled={send.isPending} onPress={() => add(500)} />
        {day.stat.water_ml > 0 && <Button kind="danger" label="Undo 250" hint="Remove 250 ml of water" disabled={send.isPending} onPress={() => add(-250)} />}
      </View>
    </Card>
  );
}

function Quick({ day, me }: { day: Day; me: Me }) {
  const { stat } = day;
  const send = useSend();
  const [steps, setSteps] = useState('');
  const [weight, setWeight] = useState('');
  const save = (body: object, done: string, clear: (s: string) => void) => send.mutate({ path: `/metrics/${stat.date}`, method: 'PUT', body, done }, { onSuccess: () => clear('') });
  const saveSteps = () => {
    const n = parseNum(steps);
    if (n === null || n < 0 || n > 200_000) return toast('Enter a step count between 0 and 200,000.', 'error');
    save({ steps: Math.round(n) }, 'Steps saved', setSteps);
  };
  const saveWeight = () => {
    const kg = toKg(parseNum(weight) ?? 0, me);
    if (kg < 25 || kg > 400) return toast(`Enter your weight in ${weightUnit(me)}.`, 'error');
    save({ weight_kg: Math.round(kg * 100) / 100 }, 'Weight saved', setWeight);
  };
  const burned = activeKcal(stat, me.weight_kg ?? 70);
  return (
    <Card title="Movement and weight">
      <View style={{ flexDirection: 'row', gap: space.lg, flexWrap: 'wrap' }}>
        <Stat label={`of ${num(me.steps_target)} steps`} value={stat.steps == null ? '–' : num(stat.steps)} />
        <Stat label="active kcal, estimated" value={burned ? num(burned) : '–'} />
        <Stat label={weightUnit(me) + (stat.weight_kg == null && me.weight_kg ? ', last logged' : '')} value={stat.weight_kg ?? me.weight_kg ? showWeight((stat.weight_kg ?? me.weight_kg)!, me) : '–'} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
        <Field label="Steps" style={{ flex: 1 }} value={steps} onChangeText={setSteps} inputMode="numeric" onSubmitEditing={saveSteps} placeholder={stat.steps == null ? '8000' : String(stat.steps)} />
        <Button kind="quiet" label="Save" hint="Save steps" disabled={!steps || send.isPending} onPress={saveSteps} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
        <Field label="Weight" unit={weightUnit(me)} style={{ flex: 1 }} value={weight} onChangeText={setWeight} inputMode="decimal" onSubmitEditing={saveWeight} />
        <Button kind="quiet" label="Save" hint="Save weight" disabled={!weight || send.isPending} onPress={saveWeight} />
      </View>
    </Card>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return <View style={{ flexGrow: 1, minWidth: 90 }}><Txt v="stat">{value}</Txt><Txt v="small" soft>{label}</Txt></View>;
}

function LegacyImport() {
  const [days, setDays] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => { countLegacyDays().then(setDays, () => {}); }, []);
  if (!days) return null;
  const run = async () => {
    setBusy(true);
    try { await importLegacy(); toast('Your earlier logs are in your account now'); } catch (e) { toast((e as Error).message, 'error'); }
    setDays(await countLegacyDays());
    setBusy(false);
    queryClient.invalidateQueries();
  };
  return (
    <Card title="Bring your earlier logs">
      <Txt>This device has {days} {days === 1 ? 'day' : 'days'} logged before accounts existed.</Txt>
      <Button label="Add them to my account" busy={busy} onPress={run} />
    </Card>
  );
}
