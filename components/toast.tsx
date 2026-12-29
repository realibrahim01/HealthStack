import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, hero } from '@/lib/theme';

type T = { text: string; kind: 'ok' | 'error' };
let push: ((t: T) => void) | null = null;
export const toast = (text: string, kind: T['kind'] = 'ok') => push?.({ text, kind });

export function ToastHost() {
  const [t, set] = useState<T | null>(null);
  const { bottom } = useSafeAreaInsets();
  useEffect(() => { push = set; return () => { push = null; }; }, []);
  useEffect(() => {
    if (!t) return;
    const id = setTimeout(() => set(null), t.kind === 'error' ? 6000 : 2500);
    return () => clearTimeout(id);
  }, [t]);
  return (
    <View style={[s.wrap, { bottom: bottom + 72, pointerEvents: 'none' }]} accessibilityLiveRegion="polite" role="status">
      {t && <View style={[s.box, t.kind === 'error' && { backgroundColor: '#8E2620' }]}><Text style={s.text}>{t.text}</Text></View>}
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  box: { backgroundColor: hero.track, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 18, maxWidth: 480 },
  text: { color: '#fff', fontFamily: font.medium, fontSize: 15 },
});
