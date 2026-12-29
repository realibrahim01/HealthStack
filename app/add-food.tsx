import { useMutation } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Pressable, View } from 'react-native';
import { toast } from '@/components/toast';
import { Button, Card, Choice, Divider, Failed, Field, goBack, IconButton, Loading, Screen, Txt } from '@/components/ui';
import { api, useFoods, useSend } from '@/lib/api';
import { dayLabel, useDay } from '@/lib/day';
import { amountText, confirm, num, parseNum } from '@/lib/format';
import { font, radius, space, useColors } from '@/lib/theme';
import { scale } from '@/shared/nutrients.ts';
import { MEALS, type BaseUnit, type Food, type Meal, type MealItem } from '@/shared/types.ts';

const MODES = [{ value: 'search', label: 'Search' }, { value: 'describe', label: 'Describe' }, { value: 'create', label: 'Create' }] as const;

export default function AddFood() {
  const p = useLocalSearchParams<{ meal?: string; date?: string }>();
  const day = useDay();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(p.date ?? '') ? p.date! : day.date;
  const [meal, setMeal] = useState<Meal>(MEALS.find((m) => m === p.meal) ?? 'Snack');
  const [mode, setMode] = useState<(typeof MODES)[number]['value']>('search');
  const [food, setFood] = useState<Food | null>(null);
  const send = useSend();
  const log = (items: MealItem[]) => send.mutateAsync({ path: '/entries', body: items.map((i) => ({ date, meal, food_id: i.food.id, amount: i.amount })), done: `Added to ${meal.toLowerCase()}` });

  return (
    <Screen title="Add food" sub={dayLabel(date, day.today)} back right={<Button kind="quiet" label="Done" onPress={goBack} />}>
      <View style={{ width: '100%', maxWidth: 680, alignSelf: 'center', gap: space.lg }}>
        <Choice label="Meal" options={MEALS.map((m) => ({ value: m, label: m }))} value={meal} onChange={setMeal} />
        {food ? <Amount key={food.id} food={food} busy={send.isPending} onCancel={() => setFood(null)} onLog={(amount) => log([{ food, amount }]).then(() => setFood(null), () => {})} /> : (
          <>
            <Choice label="How to add" options={MODES} value={mode} onChange={setMode} />
            {mode === 'search' && <Search onPick={setFood} onCreate={() => setMode('create')} />}
            {mode === 'describe' && <Describe busy={send.isPending} onLog={log} />}
            {mode === 'create' && <Create onMade={setFood} />}
          </>
        )}
      </View>
    </Screen>
  );
}

function Search({ onPick, onCreate }: { onPick: (f: Food) => void; onCreate: () => void }) {
  const c = useColors();
  const [text, setText] = useState('');
  const q = useDeferredValue(text.trim());
  const foods = useFoods(q);
  const send = useSend();
  return (
    <Card>
      <Field label="Search foods" value={text} onChangeText={setText} autoFocus autoCorrect={false} placeholder="dal, idli, chicken breast" maxLength={80} />
      {foods.isError ? <Failed error={foods.error} retry={foods.refetch} /> : !foods.data ? <Loading /> : (
        <View style={{ opacity: foods.isPlaceholderData ? 0.5 : 1 }}>
          {!q && foods.data.length > 0 && <Txt v="small" soft>What you log most</Txt>}
          {foods.data.map((f) => (
            <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: c.line }}>
              <Pressable role="button" aria-label={`${f.name}, ${Math.round(f.kcal)} kcal per ${amountText(f.base_amount, f.base_unit)}`} onPress={() => onPick(f)} style={{ flex: 1, minHeight: 56, justifyContent: 'center', paddingVertical: space.sm }}>
                <Txt style={{ fontFamily: font.medium }}>{f.name}</Txt>
                <Txt v="small" soft>{num(f.kcal)} kcal per {f.base_unit === 'piece' ? 'item' : amountText(f.base_amount, f.base_unit)}{f.source === 'usda' ? '  ·  USDA' : f.source === 'custom' ? '  ·  Yours' : ''}</Txt>
              </Pressable>
              {f.source === 'custom' && <IconButton icon="trash-outline" color={c.soft} label={`Delete ${f.name} from your foods`} onPress={() => confirm('Delete this food?', 'Days where you already logged it stay the same.', 'Delete', () => send.mutate({ path: `/foods/${f.id}`, method: 'DELETE' }))} />}
            </View>
          ))}
          {!!q && !foods.data.length && !foods.isPlaceholderData && <View style={{ gap: space.md }}><Txt>No match for “{q}”.</Txt><Button kind="quiet" label="Create it" onPress={onCreate} /></View>}
          {!q && !foods.data.length && <Txt soft>Foods you log often will show up here.</Txt>}
        </View>
      )}
    </Card>
  );
}

function Amount({ food, busy, onLog, onCancel }: { food: Food; busy: boolean; onLog: (n: number) => void; onCancel: () => void }) {
  const [text, setText] = useState(String(food.servings[0]?.amount ?? food.base_amount));
  const amount = parseNum(text);
  const ok = amount !== null && amount > 0 && amount <= 10_000;
  const n = scale(food, ok ? amount / food.base_amount : 0);
  return (
    <Card title={food.name}>
      {food.servings.length > 0 && <Choice label="Serving" options={food.servings.map((s) => ({ value: String(s.amount), label: `${s.name} (${num(s.amount)} ${food.base_unit})` }))} value={text} onChange={setText} />}
      <Field label="Amount" unit={food.base_unit === 'piece' ? 'items' : food.base_unit} value={text} onChangeText={setText} inputMode="decimal" selectTextOnFocus error={text && !ok ? 'Enter an amount above 0.' : null} />
      <View aria-live="polite"><Txt v="stat">{num(n.kcal)} kcal</Txt><Txt soft>{num(n.protein_g, 1)} g protein  ·  {num(n.carbs_g, 1)} g carbs  ·  {num(n.fat_g, 1)} g fat</Txt></View>
      <Button label="Add" busy={busy} disabled={!ok} onPress={() => onLog(amount!)} />
      <Button kind="quiet" label="Back to search" onPress={onCancel} />
    </Card>
  );
}

function Describe({ onLog, busy }: { onLog: (i: MealItem[]) => Promise<unknown>; busy: boolean }) {
  const c = useColors();
  const [text, setText] = useState('');
  const [items, setItems] = useState<(MealItem & { text: string })[]>([]);
  const parse = useMutation({
    mutationFn: () => api<{ items: MealItem[]; unmatched: string[] }>('/coach/parse', 'POST', { text }),
    onSuccess: (r) => setItems(r.items.map((i) => ({ ...i, text: String(i.amount) }))),
    onError: (e) => toast(e.message, 'error'),
  });
  const valid = items.length > 0 && items.every((i) => { const n = parseNum(i.text); return n !== null && n > 0 && n <= 10_000; });
  const total = items.reduce((s, i) => s + (i.food.kcal * (parseNum(i.text) ?? 0)) / i.food.base_amount, 0);
  return (
    <Card>
      <Field label="What did you eat?" multiline value={text} onChangeText={setText} maxLength={500} placeholder="2 rotis, 150g dal and a glass of milk" />
      <Button label="Find these foods" busy={parse.isPending} disabled={!text.trim()} onPress={() => parse.mutate()} />
      {items.map((i, k) => (
        <View key={k} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
          <Field label={i.food.name} unit={i.food.base_unit === 'piece' ? 'items' : i.food.base_unit} style={{ flex: 1 }} value={i.text} inputMode="decimal" onChangeText={(t) => setItems(items.map((x, j) => (j === k ? { ...x, text: t } : x)))} />
          <IconButton icon="close" label={`Remove ${i.food.name}`} onPress={() => setItems(items.filter((_, j) => j !== k))} />
        </View>
      ))}
      {!!parse.data?.unmatched.length && <View style={{ backgroundColor: c.warnBg, borderRadius: radius.sm, padding: space.md }}><Txt>Not found: {parse.data.unmatched.join(', ')}. You can add {parse.data.unmatched.length === 1 ? 'it' : 'them'} under Create.</Txt></View>}
      {items.length > 0 && <><Divider /><Txt v="small" soft>Check the matches and amounts before adding.</Txt><Txt v="stat">{num(total)} kcal</Txt>
        <Button label="Add all" busy={busy} disabled={!valid} onPress={() => onLog(items.map((i) => ({ food: i.food, amount: parseNum(i.text)! }))).then(() => { setItems([]); setText(''); parse.reset(); }, () => {})} /></>}
    </Card>
  );
}

const NUTS = [['kcal', 'Energy', 'kcal', true], ['protein_g', 'Protein', 'g', true], ['carbs_g', 'Carbohydrates', 'g', true], ['fat_g', 'Fat', 'g', true], ['fiber_g', 'Fibre', 'g', false], ['sugar_g', 'Sugars', 'g', false], ['sat_fat_g', 'Saturated fat', 'g', false], ['sodium_mg', 'Sodium', 'mg', false]] as const;
function Create({ onMade }: { onMade: (f: Food) => void }) {
  const send = useSend<Food>();
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<BaseUnit>('g');
  const [v, setV] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const save = () => {
    if (!name.trim()) return setError('Give the food a name.');
    const body: Record<string, unknown> = { name, base_unit: unit, base_amount: unit === 'piece' ? 1 : 100 };
    for (const [k, label, , required] of NUTS) {
      const n = parseNum(v[k] ?? '');
      if (n === null && !(v[k] ?? '').trim() && !required) continue; // left empty means unknown, not zero
      if (n === null || n < 0) return setError(`Enter a number for ${label.toLowerCase()}.`);
      body[k] = n;
    }
    setError('');
    send.mutate({ path: '/foods', body }, { onSuccess: onMade });
  };
  return (
    <Card title="Create a food">
      <Field label="Name" value={name} onChangeText={setName} maxLength={120} />
      <Choice label="Nutrition is per" options={[{ value: 'g', label: 'per 100 g' }, { value: 'ml', label: 'per 100 ml' }, { value: 'piece', label: 'per item' }]} value={unit} onChange={setUnit} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {NUTS.map(([k, label, u, req]) => <Field key={k} label={req ? label : `${label} (optional)`} unit={u} style={{ flexGrow: 1, flexBasis: 150 }} value={v[k] ?? ''} inputMode="decimal" onChangeText={(t) => setV({ ...v, [k]: t })} />)}
      </View>
      {!!error && <Txt role="alert" v="strong">{error}</Txt>}
      <Button label="Save food" busy={send.isPending} onPress={save} />
    </Card>
  );
}
