import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Platform, Share, Switch, View } from 'react-native';
import { BodyForm } from '@/components/body-form';
import { toast } from '@/components/toast';
import { Button, Card, Columns, Divider, Field, Screen, Txt } from '@/components/ui';
import { api, forgetSession, queryClient, signOut, useConfig, useMe, useSend } from '@/lib/api';
import { confirm, parseNum } from '@/lib/format';
import { font, space, useColors } from '@/lib/theme';
import type { Me } from '@/shared/types.ts';
import { saveBody, targetNote } from './onboarding';

export default function Profile() {
  const me = useMe().data;
  const c = useColors();
  const ai = useConfig().data?.ai;
  const send = useSend();
  const body = useMutation({
    mutationFn: ({ patch, kg }: { patch: Partial<Me>; kg: number | null }) => saveBody(patch, kg),
    onSuccess: async (_r, { patch, kg }) => { toast(targetNote(patch, kg ?? me!.weight_kg!) || 'Saved, and targets updated'); await queryClient.invalidateQueries(); },
    onError: (e) => toast(e.message, 'error'),
  });
  if (!me) return null;
  return (
    <Screen title="Profile" sub={me.email} back>
      <Columns>
        <BodyForm me={me} action="Save and update my targets" busy={body.isPending} onSave={(patch, kg) => body.mutate({ patch, kg })} />
        <>
          <Targets key={[me.kcal_target, me.protein_target, me.carbs_target, me.fat_target].join()} me={me} />
          {ai && (
            <Card title="AI coach">
              <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontFamily: font.medium }}>Use the AI coach</Txt>
                  <Txt v="small" soft>Sends your questions, meal descriptions, age, body measurements, targets, diet and recent totals to an outside AI provider. Never your name or email.</Txt>
                </View>
                <Switch aria-label="Use the AI coach" value={me.ai_consent} disabled={send.isPending} trackColor={{ true: c.brand, false: c.line }} onValueChange={(ai_consent) => send.mutate({ path: '/me', method: 'PATCH', body: { ai_consent } })} />
              </View>
            </Card>
          )}
          <Security />
          <Data />
        </>
      </Columns>
    </Screen>
  );
}

const FIELDS = [
  ['kcal_target', 'Energy', 'kcal', 1200, 6000], ['protein_target', 'Protein', 'g', 0, 500], ['carbs_target', 'Carbohydrates', 'g', 0, 1000], ['fat_target', 'Fat', 'g', 0, 400],
  ['steps_target', 'Steps a day', '', 500, 100000], ['water_target_ml', 'Water a day', 'ml', 250, 10000], ['workout_min_target', 'Workouts a week', 'min', 0, 3000],
] as const;
function Targets({ me }: { me: Me }) {
  const send = useSend();
  const [v, setV] = useState(() => Object.fromEntries(FIELDS.map(([k]) => [k, String(me[k])])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = () => {
    const e: Record<string, string> = {}, patch: Record<string, number> = {};
    for (const [k, , , min, max] of FIELDS) {
      const n = parseNum(v[k]);
      if (n === null || n < min || n > max) e[k] = `Between ${min.toLocaleString('en')} and ${max.toLocaleString('en')}`;
      else patch[k] = Math.round(n);
    }
    setErrors(e);
    if (!Object.keys(e).length) send.mutate({ path: '/me', method: 'PATCH', body: patch, done: 'Targets saved' });
  };
  return (
    <Card title="Daily targets">
      <Txt v="small" soft>Set by the form, or type your own.</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {FIELDS.map(([k, label, unit]) => <Field key={k} label={label} unit={unit} style={{ flexGrow: 1, flexBasis: 140 }} value={v[k]} error={errors[k]} inputMode="numeric" onChangeText={(t) => setV({ ...v, [k]: t })} />)}
      </View>
      <Button label="Save targets" busy={send.isPending} onPress={save} />
    </Card>
  );
}

function Security() {
  const send = useSend();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  return (
    <Card title="Password">
      <Field label="Current password" secureTextEntry autoComplete="current-password" value={current} onChangeText={setCurrent} />
      <Field label="New password" secureTextEntry autoComplete="new-password" value={next} onChangeText={setNext} hint="At least 10 characters. Signs out your other devices." />
      <Button kind="quiet" label="Change password" busy={send.isPending} disabled={!current || next.length < 10} onPress={() => send.mutate({ path: '/auth/password', body: { current, password: next }, done: 'Password changed' }, { onSuccess: () => { setCurrent(''); setNext(''); } })} />
      <Divider />
      <Button kind="quiet" label="Sign out" onPress={signOut} />
    </Card>
  );
}

function Data() {
  const [password, setPassword] = useState('');
  const exportData = useMutation({
    mutationFn: async () => {
      const text = JSON.stringify(await api('/me/export'), null, 2);
      if (Platform.OS !== 'web') return void (await Share.share({ message: text, title: 'HealthStack export' }));
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      Object.assign(document.createElement('a'), { href: url, download: 'healthstack-export.json' }).click();
      URL.revokeObjectURL(url);
    },
    onError: (e) => toast(e.message, 'error'),
  });
  const remove = useMutation({ mutationFn: () => api('/me/delete', 'POST', { password }), onSuccess: forgetSession, onError: (e) => toast(e.message, 'error') });
  return (
    <Card title="Your data">
      <Button kind="quiet" icon="download-outline" label="Export everything" busy={exportData.isPending} onPress={() => exportData.mutate()} />
      <Divider />
      <Txt>Deleting your account removes every log, workout and message for good.</Txt>
      <Field label="Password, to confirm" secureTextEntry autoComplete="current-password" value={password} onChangeText={setPassword} />
      <Button kind="danger" label="Delete my account" disabled={!password} busy={remove.isPending} onPress={() => confirm('Delete your account?', 'All of your data is removed. This cannot be undone.', 'Delete', () => remove.mutate())} />
    </Card>
  );
}
