import { View } from 'react-native';
import { addDays } from '@/shared/health.ts';
import { dayLabel, useDay } from '@/lib/day';
import { font } from '@/lib/theme';
import { IconButton, Txt } from './ui';

export function DayNav() {
  const { date, today, setDate } = useDay();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -12 }}>
      <IconButton icon="chevron-back" label="Previous day" onPress={() => setDate(addDays(date, -1))} />
      <Txt soft style={{ fontFamily: font.medium, minWidth: 92, textAlign: 'center' }} aria-live="polite">{dayLabel(date, today)}</Txt>
      <IconButton icon="chevron-forward" label="Next day" disabled={date >= today} onPress={() => setDate(addDays(date, 1))} />
    </View>
  );
}
