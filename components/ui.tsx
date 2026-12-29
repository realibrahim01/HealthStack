import Ionicons from '@expo/vector-icons/Ionicons';
import { Children, useId, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { font, hero, radius, space, useColors, type Colors } from '@/lib/theme';

export type IconName = keyof typeof Ionicons.glyphMap;
export const WIDE = 900;
export const useWide = () => useWindowDimensions().width >= WIDE;

const TYPE = {
  hero: { fontFamily: font.black, fontSize: 56, lineHeight: 60, letterSpacing: -1.5 },
  h1: { fontFamily: font.black, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  h2: { fontFamily: font.bold, fontSize: 18, lineHeight: 24 },
  stat: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.4 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 23 },
  strong: { fontFamily: font.bold, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: font.regular, fontSize: 14, lineHeight: 19 },
} satisfies Record<string, TextStyle>;

export function Txt({ v = 'body', soft, color, style, ...p }: TextProps & { v?: keyof typeof TYPE; soft?: boolean; color?: string }) {
  const c = useColors();
  const heading = v === 'h1' || v === 'h2' ? { role: 'heading' as const, 'aria-level': v === 'h1' ? 1 : 2 } : {};
  return <Text {...heading} {...p} style={[TYPE[v], { color: color ?? (soft ? c.soft : c.ink) }, style]} />;
}

export function Screen({ title, sub, right, back, children }: { title: string; sub?: ReactNode; right?: ReactNode; back?: boolean; children: ReactNode }) {
  const c = useColors();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.lg, paddingTop: top + space.lg, paddingBottom: bottom + space.xxl, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 1040, gap: space.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            {back && <IconButton icon="arrow-back" label="Go back" onPress={goBack} />}
            <View style={{ flex: 1 }}>
              <Txt v="h1">{title}</Txt>
              {typeof sub === 'string' ? <Txt soft>{sub}</Txt> : sub}
            </View>
            {right}
          </View>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
/** A page opened from a link has no history to go back to. */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** One column on phones, equal columns when there is room. */
export function Columns({ children }: { children: ReactNode }) {
  const wide = useWide();
  return (
    <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.lg, alignItems: wide ? 'flex-start' : 'stretch' }}>
      {Children.toArray(children).map((x, i) => <View key={i} style={[{ gap: space.lg }, wide && { flex: 1, minWidth: 0 }]}>{x}</View>)}
    </View>
  );
}

export function Card({ title, right, children, style }: { title?: string; right?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View style={[{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md }, style]}>
      {title && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, minHeight: 28 }}><Txt v="h2" style={{ flexShrink: 1 }}>{title}</Txt>{right}</View>}
      {children}
    </View>
  );
}

const focusRing = (c: Colors, on: boolean) => (on && Platform.OS === 'web' ? ({ outlineWidth: 2, outlineStyle: 'solid', outlineColor: c.brand, outlineOffset: 2 } as ViewStyle) : ({ outlineWidth: 0 } as ViewStyle));

type Kind = 'primary' | 'quiet' | 'danger';
export function Button({ label, onPress, kind = 'primary', icon, busy, disabled, hint }: { label: string; onPress: () => void; kind?: Kind; icon?: IconName; busy?: boolean; disabled?: boolean; hint?: string }) {
  const c = useColors();
  const [focus, setFocus] = useState(false);
  const off = disabled || busy;
  const fg = kind === 'primary' ? c.onBrand : kind === 'danger' ? c.danger : c.brand;
  return (
    <Pressable
      role="button" aria-label={hint ?? label} aria-disabled={off} aria-busy={busy} disabled={off} onPress={onPress} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
      style={({ pressed }) => [{
        minHeight: 48, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: space.sm, flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center',
        backgroundColor: kind === 'primary' ? c.brand : kind === 'quiet' ? c.tint : c.sunken, opacity: off ? 0.55 : pressed ? 0.8 : 1,
      }, focusRing(c, focus)]}>
      {busy ? <ActivityIndicator color={fg} /> : icon && <Ionicons name={icon} size={18} color={fg} />}
      <Txt v="strong" color={fg}>{label}</Txt>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, disabled, color }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean; color?: string }) {
  const c = useColors();
  const [focus, setFocus] = useState(false);
  return (
    <Pressable role="button" aria-label={label} aria-disabled={disabled} disabled={disabled} onPress={onPress} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
      style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.sunken : 'transparent', opacity: disabled ? 0.3 : 1 }, focusRing(c, focus)]}>
      <Ionicons name={icon} size={22} color={color ?? c.ink} />
    </Pressable>
  );
}

export function Field({ label, unit, error, hint, style, ...p }: TextInputProps & { label: string; unit?: string; error?: string | null; hint?: string; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const id = useId();
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 6 }, style]}>
      <Txt v="small" nativeID={id} style={{ fontFamily: font.medium }}>{label}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.bg, borderRadius: radius.sm, borderWidth: 1.5, borderColor: error ? c.danger : focus ? c.brand : c.line, paddingHorizontal: space.md }}>
        <TextInput
          {...p} aria-label={unit ? `${label}, ${unit}` : label} aria-labelledby={id} aria-invalid={!!error} placeholderTextColor={c.soft}
          onFocus={(e) => { setFocus(true); p.onFocus?.(e); }} onBlur={(e) => { setFocus(false); p.onBlur?.(e); }}
          style={[TYPE.body, { flex: 1, minWidth: 0, minHeight: p.multiline ? 88 : 46, paddingVertical: p.multiline ? space.md : 0, color: c.ink, outlineWidth: 0, textAlignVertical: p.multiline ? 'top' : 'center' }]}
        />
        {unit && <Txt soft>{unit}</Txt>}
      </View>
      {(error || hint) && <Txt v="small" soft={!error} color={error ? c.danger : undefined} role={error ? 'alert' : undefined}>{error || hint}</Txt>}
    </View>
  );
}

export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { value: T; label: string }[]; value: T | null; onChange: (v: T) => void }) {
  const c = useColors();
  return (
    <View role="radiogroup" aria-label={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} role="radio" aria-checked={on} aria-label={o.label} onPress={() => onChange(o.value)}
            style={{ minHeight: 44, paddingHorizontal: space.lg, borderRadius: 22, justifyContent: 'center', backgroundColor: on ? c.brand : c.sunken }}>
            <Txt color={on ? c.onBrand : c.ink} style={{ fontFamily: font.medium }}>{o.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Progress towards a target. Past a limit it says so in words as well as colour. */
export function Meter({ label, value, target, unit, color, limit }: { label: string; value: number; target: number; unit: string; color: string; limit?: boolean }) {
  const c = useColors();
  const pct = target > 0 ? value / target : 0;
  const over = limit && pct > 1;
  return (
    <View role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={Math.round(target)} aria-valuenow={Math.round(value)} aria-valuetext={`${Math.round(value)} of ${Math.round(target)} ${unit}`} style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
        <Txt v="small" style={{ fontFamily: font.medium }}>{label}</Txt>
        <Txt v="small" soft>{fmt(value)} / {fmt(target)} {unit}{over ? ', over limit' : ''}</Txt>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.sunken }}>
        <View style={{ height: 8, borderRadius: 4, width: `${Math.min(100, Math.max(0, pct * 100))}%`, backgroundColor: over ? c.danger : color }} />
      </View>
    </View>
  );
}
const fmt = (n: number) => n.toLocaleString('en', { maximumFractionDigits: n < 10 ? 1 : 0 });

export function Loading() {
  const c = useColors();
  return <View style={{ padding: space.xxl, alignItems: 'center' }}><ActivityIndicator color={c.brand} aria-label="Loading" /></View>;
}
export function Failed({ error, retry }: { error: Error; retry: () => void }) {
  return <Card><Txt>{error.message}</Txt><Button label="Try again" kind="quiet" onPress={retry} /></Card>;
}

/** The logo: three stacked bars. */
export function Logo({ size = 1 }: { size?: number }) {
  return (
    <View aria-hidden style={{ gap: 5 * size }}>
      {[70, 52, 32].map((w, i) => <View key={w} style={{ width: w * size, height: 8 * size, borderRadius: 3 * size, backgroundColor: hero.bar, opacity: [1, 0.75, 0.45][i] }} />)}
    </View>
  );
}

export function Divider() {
  const c = useColors();
  return <View style={{ height: 1, backgroundColor: c.line }} />;
}
