import { Alert, Platform } from 'react-native';
import type { BaseUnit, Me } from '@/shared/types.ts';

export const num = (n: number, digits = 0) => n.toLocaleString('en', { maximumFractionDigits: digits });
/** Accepts "72,5" as well as "72.5". Empty or invalid text gives null. */
export const parseNum = (s: string) => {
  const n = Number(s.trim().replace(',', '.'));
  return s.trim() === '' || !Number.isFinite(n) ? null : n;
};

const LB = 2.2046226;
type U = Pick<Me, 'units'>;
export const weightUnit = (u: U) => (u.units === 'imperial' ? 'lb' : 'kg');
export const showWeight = (kg: number, u: U) => num(u.units === 'imperial' ? kg * LB : kg, 1);
export const toKg = (v: number, u: U) => (u.units === 'imperial' ? v / LB : v);
export const heightUnit = (u: U) => (u.units === 'imperial' ? 'in' : 'cm');
export const showHeight = (cm: number, u: U) => num(u.units === 'imperial' ? cm / 2.54 : cm, 1);
export const toCm = (v: number, u: U) => (u.units === 'imperial' ? v * 2.54 : v);

export const amountText = (amount: number, unit: BaseUnit) => (unit === 'piece' ? `${num(amount, 1)} ×` : `${num(amount)} ${unit}`);

/** Alert.alert does nothing on web, so use the browser's own dialog there. */
export function confirm(title: string, body: string, action: string, run: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(`${title}\n\n${body}`)) run(); return; }
  Alert.alert(title, body, [{ text: 'Cancel', style: 'cancel' }, { text: action, style: 'destructive', onPress: run }]);
}
