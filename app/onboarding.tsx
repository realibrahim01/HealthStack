import { useMutation } from '@tanstack/react-query';
import { View } from 'react-native';
import { BodyForm } from '@/components/body-form';
import { toast } from '@/components/toast';
import { Button, Screen } from '@/components/ui';
import { api, queryClient, signOut, useMe } from '@/lib/api';
import { num } from '@/lib/format';
import { space } from '@/lib/theme';
import { ageOn, localDate, suggestTargets } from '@/shared/health.ts';
import type { Me } from '@/shared/types.ts';

/** Weight goes first: if it fails, the profile isn't marked complete and nothing is lost. */
export async function saveBody(patch: Partial<Me>, kg: number | null) {
  if (kg !== null) await api(`/metrics/${localDate()}`, 'PUT', { weight_kg: kg });
  await api('/me', 'PATCH', patch);
}
export const targetNote = (p: Partial<Me>, kg: number) =>
  suggestTargets({ sex: p.sex ?? null, age: ageOn(p.birth_date!, localDate()), height_cm: p.height_cm!, weight_kg: kg, activity: p.activity!, goal: p.goal! }).note;

export default function Onboarding() {
  const me = useMe().data;
  const save = useMutation({
    mutationFn: ({ patch, kg }: { patch: Partial<Me>; kg: number | null }) => saveBody({ ...patch, onboarded: true }, kg),
    onSuccess: async (_r, { patch, kg }) => {
      toast(targetNote(patch, kg ?? me!.weight_kg!) || `Your starting target is ${num(patch.kcal_target!)} kcal a day`);
      await queryClient.invalidateQueries();
    },
    onError: (e) => toast(e.message, 'error'),
  });
  if (!me) return null;
  return (
    <Screen title={`Welcome, ${me.name.split(' ')[0]}`} sub="A few details set your starting targets. You can change all of them later.">
      <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', gap: space.lg }}>
        <BodyForm me={me} action="Set my targets" busy={save.isPending} onSave={(patch, kg) => save.mutate({ patch, kg })} />
        <Button kind="quiet" label="Sign out" onPress={signOut} />
      </View>
    </Screen>
  );
}
