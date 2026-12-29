import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Disclaimer } from '@/components/insight';
import { toast } from '@/components/toast';
import { Button, Card, Choice, Columns, Divider, Failed, Field, Loading, Screen, Txt } from '@/components/ui';
import { api, useChat, useConfig, useIdeas, useMe, usePlan, useSend } from '@/lib/api';
import { useDay } from '@/lib/day';
import { amountText, confirm, num } from '@/lib/format';
import { font, radius, space, useColors } from '@/lib/theme';
import { MEALS, type ChatMessage, type Meal, type MealIdea } from '@/shared/types.ts';

const nextMeal = (): Meal => { const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 18 ? 'Snack' : 'Dinner'; };

export default function Coach() {
  const { today } = useDay();
  const send = useSend();
  const [meal, setMeal] = useState<Meal>(nextMeal);
  const [seed, setSeed] = useState(0);
  const [planSeed, setPlanSeed] = useState<number | null>(null);
  const ideas = useIdeas(today, meal, seed);
  const plan = usePlan(planSeed ?? 0, planSeed !== null);
  const log = (list: MealIdea[], done: string) =>
    send.mutate({ path: '/entries', body: list.flatMap((m) => m.items.map((i) => ({ date: today, meal: m.meal, food_id: i.food.id, amount: i.amount }))), done });
  const total = plan.data?.reduce((s, m) => ({ kcal: s.kcal + m.kcal, p: s.p + m.protein_g }), { kcal: 0, p: 0 });

  return (
    <Screen title="Coach" sub="Ideas that fit what you have left today">
      <Columns>
        <>
          <Card title="What should I eat?">
            <Choice label="Meal" options={MEALS.map((m) => ({ value: m, label: m }))} value={meal} onChange={(m) => { setMeal(m); setSeed(0); }} />
            {ideas.isError ? <Failed error={ideas.error} retry={ideas.refetch} /> : !ideas.data ? <Loading /> : !ideas.data.length ? <Txt soft>No idea fits your diet and avoid list. You can change them in your profile.</Txt>
              : ideas.data.map((m) => <Idea key={m.name} idea={m} busy={send.isPending} onLog={() => log([m], `${m.name} logged`)} />)}
            <Button kind="quiet" icon="refresh" label="Show others" onPress={() => setSeed(seed + 1)} />
          </Card>
          <Card title="Plan a day">
            <Txt soft>Four meals built around your targets, diet and foods to avoid.</Txt>
            {planSeed !== null && (plan.isError ? <Failed error={plan.error} retry={plan.refetch} /> : !plan.data ? <Loading /> : (
              <>
                {plan.data.map((m) => <View key={m.meal} style={{ gap: 4 }}><Txt v="small" soft>{m.meal}</Txt><Idea idea={m} /></View>)}
                <Txt v="strong">{num(total!.kcal)} kcal, {num(total!.p)} g protein</Txt>
                <Button label="Log this whole day" busy={send.isPending} onPress={() => log(plan.data!, 'Plan added to today')} />
              </>
            ))}
            <Button kind="quiet" icon="calendar-outline" label={planSeed === null ? 'Make a plan' : 'Try another plan'} onPress={() => setPlanSeed((planSeed ?? -1) + 1)} />
          </Card>
        </>
        <Chat />
      </Columns>
      <Txt v="small" soft>Ideas come from matching food names. Always check labels if you have an allergy.</Txt>
    </Screen>
  );
}

function Idea({ idea: m, onLog, busy }: { idea: MealIdea; onLog?: () => void; busy?: boolean }) {
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontFamily: font.bold }}>{m.name}</Txt>
          <Txt v="small" soft>{m.items.map((i) => `${amountText(i.amount, i.food.base_unit)} ${i.food.name}`).join(', ')}</Txt>
          <Txt v="small">{num(m.kcal)} kcal  ·  {num(m.protein_g)} g protein</Txt>
          {onLog && <Txt v="small" soft>{m.reason}</Txt>}
        </View>
        {onLog && <Button kind="quiet" label="Log" hint={`Log ${m.name}`} disabled={busy} onPress={onLog} />}
      </View>
      <Divider />
    </View>
  );
}

function Chat() {
  const c = useColors();
  const { today } = useDay();
  const me = useMe().data!;
  const config = useConfig().data;
  const on = !!config?.ai && me.ai_consent;
  const chat = useChat(on);
  const qc = useQueryClient();
  const clear = useSend();
  const [text, setText] = useState('');
  const ask = useMutation({
    mutationFn: (message: string) => api<{ reply: string }>('/coach/chat', 'POST', { message, date: today }),
    onSuccess: () => { setText(''); return qc.invalidateQueries({ queryKey: ['/coach/chat'] }); },
    onError: (e) => toast(e.message, 'error'), // the message stays in the box, so nothing is retyped
  });
  if (!config) return null;
  if (!config.ai) return <Card title="Ask the coach"><Txt soft>Chat is not switched on for this server yet. Meal ideas, planning and insights all work without it.</Txt></Card>;
  if (!on) return (
    <Card title="Ask the coach">
      <Txt>Chat uses an outside AI provider. When you send a message, your age, body measurements, targets, diet and recent totals go with it. Your name and email do not.</Txt>
      <Button label="Review in profile" kind="quiet" onPress={() => router.push('/profile')} />
    </Card>
  );
  const messages: ChatMessage[] = [...(chat.data ?? []), ...(ask.isPending ? [{ id: 'pending', role: 'user' as const, content: ask.variables }] : [])];
  return (
    <Card title="Ask the coach" right={!!chat.data?.length && <Button kind="danger" label="Clear" hint="Clear chat history" onPress={() => confirm('Clear chat history?', 'This cannot be undone.', 'Clear', () => clear.mutate({ path: '/coach/chat', method: 'DELETE' }))} />}>
      {!messages.length && <Txt soft>Try “Which meal should I add protein to?”</Txt>}
      <View style={{ gap: space.sm }} aria-live="polite">
        {messages.map((m) => (
          <View key={m.id} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '88%', backgroundColor: m.role === 'user' ? c.tint : c.sunken, borderRadius: radius.md, padding: space.md }}>
            <Txt selectable>{m.content}</Txt>
          </View>
        ))}
        {ask.isPending && <Txt v="small" soft>Thinking…</Txt>}
      </View>
      <Field label="Your question" multiline maxLength={1000} value={text} onChangeText={setText} />
      <Button label="Send" busy={ask.isPending} disabled={!text.trim()} onPress={() => ask.mutate(text.trim())} />
      <Disclaimer />
    </Card>
  );
}
