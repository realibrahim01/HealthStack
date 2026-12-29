import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { num } from '@/lib/format';
import { font, space, useColors } from '@/lib/theme';
import { Button, Card, Txt } from './ui';

export type Point = { label: string; value: number | null };
type Props = {
  title: string; points: Point[]; unit: string; color: string; kind: 'column' | 'line';
  target?: number; digits?: number; empty: string;
};
const H = 160;
const AXIS = 46;

/** Round axis steps (1, 2, 2.5 or 5 times a power of ten). */
export function niceStep(span: number, ticks: number) {
  const raw = span / ticks;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
}

export function Chart({ title, points, unit, color, kind, target, digits = 0, empty }: Props) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const known = points.flatMap((p) => (p.value == null ? [] : [p.value]));

  if (!known.length) return <Card title={title}><Txt soft>{empty}</Txt></Card>;

  // Columns start at zero. Lines zoom in, because a 1 kg change matters on an 80 kg axis.
  const rawMax = Math.max(...known, target ?? -Infinity);
  const rawMin = kind === 'column' ? 0 : Math.min(...known, target ?? Infinity);
  const step = niceStep(Math.max(rawMax - rawMin, kind === 'line' ? 2 : 1), 3);
  const min = Math.floor(rawMin / step) * step;
  const max = Math.max(min + step, Math.ceil(rawMax / step) * step);
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);

  const plot = Math.max(0, width - AXIS);
  const band = plot / points.length;
  const x = (i: number) => band * (i + 0.5);
  const y = (v: number) => H - ((v - min) / (max - min)) * H;
  const barW = Math.min(24, Math.max(2, band - 2));
  const line = points.map((p, i) => (p.value == null ? null : ([x(i), y(p.value)] as const))).filter((p) => p !== null);
  const shown = picked ?? points.findLastIndex((p) => p.value != null);
  const cur = points[shown];
  const every = Math.ceil(points.length / Math.max(1, Math.floor(plot / 56)));
  const text = (v: number | null) => (v == null ? 'no data' : `${num(v, digits)} ${unit}`);

  return (
    <Card title={title} right={<Button kind="quiet" label={table ? 'Chart' : 'Table'} hint={`Show ${title} as ${table ? 'a chart' : 'a table'}`} onPress={() => setTable(!table)} />}>
      {table ? (
        <View role="table" aria-label={title}>
          {points.map((p, i) => (
            <View key={i} role="row" style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderColor: c.line }}>
              <Txt v="small" role="cell">{p.label}</Txt><Txt v="small" role="cell" style={{ fontVariant: ['tabular-nums'] }}>{text(p.value)}</Txt>
            </View>
          ))}
        </View>
      ) : (
        <>
          <Txt soft aria-live="polite"><Txt v="strong">{text(cur.value)}</Txt>  {cur.label}{target ? `  ·  Target ${num(target, digits)}` : ''}</Txt>
          <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: H + 34 }}>
            {width > 0 && (
              <>
                <Svg width={width} height={H + 10} style={{ position: 'absolute', top: 0 }} viewBox={`${-AXIS} -5 ${width} ${H + 10}`} aria-hidden>
                  {ticks.map((t) => <Line key={t} x1={0} x2={plot} y1={y(t)} y2={y(t)} stroke={c.line} strokeWidth={1} />)}
                  {kind === 'column' && points.map((p, i) => {
                    if (!p.value) return null;
                    const top = y(p.value), r = Math.min(4, barW / 2, H - top), l = x(i) - barW / 2;
                    return <Path key={i} d={`M${l} ${H}V${top + r}Q${l} ${top} ${l + r} ${top}H${l + barW - r}Q${l + barW} ${top} ${l + barW} ${top + r}V${H}Z`} fill={color} opacity={picked == null || picked === i ? 1 : 0.45} />;
                  })}
                  {target !== undefined && <Line x1={0} x2={plot} y1={y(target)} y2={y(target)} stroke={c.soft} strokeWidth={1.5} strokeDasharray="6 4" />}
                  {kind === 'line' && <Path d={line.map(([a, b], i) => `${i ? 'L' : 'M'}${a} ${b}`).join('')} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
                  {kind === 'line' && cur.value != null && <Circle cx={x(shown)} cy={y(cur.value)} r={5} fill={color} stroke={c.surface} strokeWidth={2} />}
                </Svg>
                {ticks.map((t) => <Txt key={t} v="small" soft style={{ position: 'absolute', left: 0, top: y(t) - 5, width: AXIS - 8, textAlign: 'right', fontSize: 12 }} numberOfLines={1}>{t >= 10_000 ? `${num(t / 1000, 1)}K` : num(t, step < 1 ? 1 : 0)}</Txt>)}
                <View style={{ position: 'absolute', left: AXIS, right: 0, top: 0, height: H + 34, flexDirection: 'row' }}>
                  {points.map((p, i) => (
                    <Pressable key={i} aria-label={`${p.label}: ${text(p.value)}`} onPress={() => setPicked(i)} onHoverIn={() => setPicked(i)} onHoverOut={() => setPicked(null)} onFocus={() => setPicked(i)} onBlur={() => setPicked(null)} style={{ flex: 1, outlineWidth: 0 }} />
                  ))}
                </View>
                {points.map((p, i) => (points.length - 1 - i) % every === 0 && (
                  <Txt key={i} v="small" soft style={{ position: 'absolute', top: H + 12, left: Math.min(width - 56, Math.max(0, AXIS + x(i) - 28)), width: 56, textAlign: 'center', fontSize: 12, pointerEvents: 'none' }} numberOfLines={1}>{p.label}</Txt>
                ))}
              </>
            )}
          </View>
        </>
      )}
    </Card>
  );
}

/** One whole split into parts, with a legend. */
export function SplitBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  if (!total) return null;
  const share = (v: number) => Math.round((v / total) * 100);
  return (
    <View style={{ gap: space.sm }} role="img" aria-label={parts.map((p) => `${p.label} ${share(p.value)}%`).join(', ')}>
      <View style={{ flexDirection: 'row', gap: 2, height: 28 }}>
        {parts.filter((p) => p.value > 0).map((p) => (
          <View key={p.label} style={{ flex: p.value, backgroundColor: p.color, borderRadius: 4, justifyContent: 'center', paddingLeft: 8 }}>
            {share(p.value) >= 14 && <Txt v="small" color="#FFFFFF" style={{ fontFamily: font.bold }}>{share(p.value)}%</Txt>}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.lg }}>
        {parts.map((p) => (
          <View key={p.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: p.color }} /><Txt v="small" soft>{p.label}{share(p.value) < 14 ? ` ${share(p.value)}%` : ''}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}
