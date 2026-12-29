import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { DayNav } from '@/components/day-nav';
import { SplitBar } from '@/components/charts';
import { Button, Card, Choice, Columns, Divider, Failed, Field, IconButton, Loading, Meter, Screen, Txt } from '@/components/ui';
import { useDayData, useSend } from '@/lib/api';
import { useDay } from '@/lib/day';
import { amountText, confirm, num, parseNum } from '@/lib/format';
import { font, space, useColors } from '@/lib/theme';
import { addDays } from '@/shared/health.ts';
import { MICROS } from '@/shared/nutrients.ts';
import { MEALS, type DayStat, type Entry } from '@/shared/types.ts';

export default function Food() {
  const { date } = useDay();
  const day = useDayData(date);
  const send = useSend();
  const add = (meal: string) => router.push({ pathname: '/add-food', params: { meal, date } });
  const copy = (meal?: string) => send.mutate({ path: '/entries/copy', body: { from: addDays(date, -1), to: date, meal }, done: 'Copied from the day before' });
  return (
    <Screen title="Food" sub={<DayNav />}>
      {day.isError ? <Failed error={day.error} retry={day.refetch} /> : !day.data ? <Loading /> : (
        <Columns>
          <>
            {MEALS.map((m) => {
              const items = day.data.entries.filter((e) => e.meal === m);
              return (
                <Card key={m} title={m} right={items.length > 0 && <Txt soft>{num(items.reduce((s, e) => s + e.kcal, 0))} kcal</Txt>}>
                  {items.map((e) => <EntryRow key={e.id} e={e} />)}
                  <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                    <Button kind="quiet" icon="add" label="Add food" hint={`Add food to ${m}`} onPress={() => add(m)} />
                    {!items.length && <Button kind="quiet" label="Same as yesterday" hint={`Copy ${m} from the day before`} disabled={send.isPending} onPress={() => copy(m)} />}
                  </View>
                </Card>
              );
            })}
          </>
          <Nutrition stat={day.data.stat} />
        </Columns>
      )}
    </Screen>
  );
}

function EntryRow({ e }: { e: Entry }) {
  const c = useColors();
  const send = useSend();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(e.amount));
  const value = parseNum(amount);
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable role="button" aria-expanded={open} aria-label={`${e.name}, ${Math.round(e.kcal)} kcal. Edit`} onPress={() => setOpen(!open)} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}>
          <Txt style={{ fontFamily: font.medium }}>{e.name}</Txt>
          <Txt v="small" soft>{amountText(e.amount, e.unit)}  ·  P {num(e.protein_g)}  C {num(e.carbs_g)}  F {num(e.fat_g)}</Txt>
        </Pressable>
        <Txt>{num(e.kcal)}</Txt>
        <IconButton icon="trash-outline" label={`Delete ${e.name}`} color={c.soft} disabled={send.isPending}
          onPress={() => confirm('Delete this entry?', e.name, 'Delete', () => send.mutate({ path: `/entries/${e.id}`, method: 'DELETE' }))} />
      </View>
      {open && (
        <View style={{ gap: space.md, paddingBottom: space.sm }}>
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
            <Field label="Amount" unit={e.unit === 'piece' ? '×' : e.unit} style={{ flex: 1 }} value={amount} onChangeText={setAmount} inputMode="decimal" />
            <Button label="Update" busy={send.isPending} disabled={!value || value <= 0 || value > 10_000} onPress={() => send.mutate({ path: `/entries/${e.id}`, method: 'PATCH', body: { amount: value } }, { onSuccess: () => setOpen(false) })} />
          </View>
          <Choice label="Move to meal" options={MEALS.map((m) => ({ value: m, label: m }))} value={e.meal} onChange={(meal) => send.mutate({ path: `/entries/${e.id}`, method: 'PATCH', body: { meal } })} />
        </View>
      )}
      <Divider />
    </View>
  );
}

function Nutrition({ stat }: { stat: DayStat }) {
  const c = useColors();
  if (!stat.entries) return <Card title="Nutrition"><Txt soft>Log something and its full nutrition shows up here.</Txt></Card>;
  return (
    <Card title="Nutrition">
      <Txt v="small" soft>Where your energy came from</Txt>
      <SplitBar parts={[{ label: 'Protein', value: stat.protein_g * 4, color: c.protein }, { label: 'Carbohydrates', value: stat.carbs_g * 4, color: c.carbs }, { label: 'Fat', value: stat.fat_g * 9, color: c.fat }]} />
      <Divider />
      <Txt v="strong">Vitamins, minerals and fibre</Txt>
      <Txt v="small" soft>
        {stat.micro_entries === stat.entries ? 'All of these foods have this data.' : `${stat.micro_entries} of ${stat.entries} foods have this data, so real totals are ${stat.micro_entries ? 'higher' : 'unknown'}. Foods marked USDA include it.`}
      </Txt>
      {stat.micro_entries > 0 && MICROS.map((m) => {
        const v = stat[m.key];
        if (v == null) return null;
        return m.daily ? <Meter key={m.key} label={m.limit ? `${m.label} (limit)` : m.label} value={v} target={m.daily} unit={m.unit} limit={m.limit} color={c.protein} />
          : <View key={m.key} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt v="small" style={{ fontFamily: font.medium }}>{m.label}</Txt><Txt v="small" soft>{num(v, 1)} {m.unit}</Txt></View>;
      })}
      <Txt v="small" soft>Compared with US FDA Daily Values for adults. Your needs may differ.</Txt>
    </Card>
  );
}
