import React, { useEffect, useState } from 'react';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../../theme';
import { duration, easing } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

const ARect = Animated.createAnimatedComponent(Rect);
const APolyline = Animated.createAnimatedComponent(Polyline);
const ACircle = Animated.createAnimatedComponent(Circle);

/** 0 → 1 once on mount (already 1 with reduce motion). */
function useGrow(delay = 0) {
  const reduce = useReduceMotion();
  const g = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    g.value = reduce ? 1 : withTiming(1, { duration: duration.slow + 500, easing: easing.standard });
  }, [reduce, g, delay]);
  return g;
}

/** A small value label shown when a bar or point is tapped / clicked. */
function Tip({ x, y, text, width }: { x: number; y: number; text: string; width: number }) {
  const w = text.length * 6.4 + 16;
  const tx = Math.max(4, Math.min(width - w - 4, x - w / 2));
  return (
    <G pointerEvents="none">
      <Rect x={tx} y={Math.max(2, y - 28)} width={w} height={22} rx={8} fill={colors.inverse} />
      <SvgText x={tx + w / 2} y={Math.max(2, y - 28) + 15} textAnchor="middle" fontFamily={fonts.bodyXBold} fontSize={12} fill="#fff">{text}</SvgText>
    </G>
  );
}

/** Plain react-native-svg charts. Each one carries an accessibility label that states its numbers. */
type Pt = { label: string; value: number };

export function BarChart({ data, width = 320, height = 150, color = colors.coral, label }: { data: Pt[]; width?: number; height?: number; color?: string; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const bw = (width - 16) / data.length;
  const plot = height - 34;
  const grow = useGrow();
  const [tip, setTip] = useState<number | null>(null);
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} accessibilityLabel={`${label}. ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
      <Line x1={8} x2={width - 8} y1={plot + 6} y2={plot + 6} stroke={colors.border} strokeWidth={1} />
      {data.map((d, i) => {
        const bh = (d.value / max) * (plot - 12);
        const x = 8 + i * bw + bw * 0.18;
        return (
          <G key={d.label}>
            <Bar x={x} base={plot + 6} h={bh} w={bw * 0.64} color={color} grow={grow} onPress={() => setTip(tip === i ? null : i)} />
            <SvgText x={x + bw * 0.32} y={plot - bh} textAnchor="middle" fontFamily={fonts.bodyXBold} fontSize={12} fill={colors.charcoal}>{d.value}</SvgText>
            <SvgText x={x + bw * 0.32} y={height - 8} textAnchor="middle" fontFamily={fonts.bodyBold} fontSize={12} fill={colors.text3}>{d.label}</SvgText>
          </G>
        );
      })}
      {tip !== null ? <Tip x={8 + tip * bw + bw * 0.5} y={plot + 6 - (data[tip].value / max) * (plot - 12)} text={`${data[tip].label}: ${data[tip].value}`} width={width} /> : null}
    </Svg>
  );
}

function Bar({ x, base, h, w, color, grow, onPress }: { x: number; base: number; h: number; w: number; color: string; grow: { value: number }; onPress: () => void }) {
  const props = useAnimatedProps(() => ({ y: base - h * grow.value, height: Math.max(0, h * grow.value) }));
  return <ARect x={x} width={w} rx={5} fill={color} animatedProps={props} onPress={onPress} />;
}

export function LineChart({ data, width = 320, height = 150, color = colors.sage, label }: { data: Pt[]; width?: number; height?: number; color?: string; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const min = Math.min(...data.map((d) => d.value));
  const step = (width - 32) / Math.max(1, data.length - 1);
  const y = (v: number) => 14 + (1 - (v - min) / Math.max(1, max - min)) * (height - 48);
  const pts = data.map((d, i) => `${16 + i * step},${y(d.value)}`).join(' ');
  const len = data.reduce((a, d, i) => (i ? a + Math.hypot(step, y(d.value) - y(data[i - 1].value)) : 0), 0) + 2;
  const grow = useGrow();
  const [tip, setTip] = useState<number | null>(null);
  const line = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - grow.value) }));
  const dot = useAnimatedProps(() => ({ opacity: grow.value }));
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} accessibilityLabel={`${label}. ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
      <APolyline points={pts} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${len} ${len}`} animatedProps={line} />
      {data.map((d, i) => (
        <G key={d.label}>
          <ACircle cx={16 + i * step} cy={y(d.value)} r={tip === i ? 7 : 4.5} fill={color} animatedProps={dot} onPress={() => setTip(tip === i ? null : i)} />
          <SvgText x={16 + i * step} y={height - 8} textAnchor="middle" fontFamily={fonts.bodyBold} fontSize={12} fill={colors.text3}>{d.label}</SvgText>
        </G>
      ))}
      {tip !== null ? <Tip x={16 + tip * step} y={y(data[tip].value)} text={`${data[tip].label}: ${data[tip].value}`} width={width} /> : null}
    </Svg>
  );
}

export function Donut({ pct, size = 120, label }: { pct: number; size?: number; label: string }) {
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} accessibilityLabel={`${label}: ${pct} percent`}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surface} strokeWidth={14} fill="none" />
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.sage} strokeWidth={14} fill="none" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <SvgText x={size / 2} y={size / 2 + 7} textAnchor="middle" fontFamily={fonts.heading} fontSize={22} fill={colors.charcoal}>{pct}%</SvgText>
    </Svg>
  );
}
