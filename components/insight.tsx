import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { space, useColors } from '@/lib/theme';
import type { Insight } from '@/shared/types.ts';
import { Card, Txt, type IconName } from './ui';

const ICON: Record<Insight['tone'], IconName> = { good: 'checkmark-circle', watch: 'alert-circle', info: 'information-circle' };
const NAME = { good: 'Going well', watch: 'Worth a look', info: 'Good to know' };

export function InsightCard({ insight: i }: { insight: Insight }) {
  const c = useColors();
  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Ionicons name={ICON[i.tone]} size={24} color={i.tone === 'good' ? c.brand : i.tone === 'watch' ? c.warn : c.soft} aria-label={NAME[i.tone]} />
        <View style={{ flex: 1, gap: 4 }}>
          <Txt v="strong">{i.title}</Txt>
          <Txt>{i.body}</Txt>
          <Txt v="small" soft>Based on {i.basis}</Txt>
        </View>
      </View>
    </Card>
  );
}
export const Disclaimer = () => <Txt v="small" soft>General wellness information, not medical advice. Talk to a doctor about symptoms, conditions, pregnancy or medication.</Txt>;
