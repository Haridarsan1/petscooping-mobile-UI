import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { colors } from '../../theme';

export type SignalId = 'sit' | 'down' | 'stay' | 'come';
export const SIGNAL_LABEL: Record<SignalId, string> = { sit: 'Sit', down: 'Down', stay: 'Stay', come: 'Come' };

const HAND = '#F2A0B0';
const LIP = '#D77A90';

/** An open hand, fingers up, palm facing us. Drawn once and moved or rotated for each signal. */
function Hand({ x = 0, y = 0, rotate = 0 }: { x?: number; y?: number; rotate?: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${rotate} 32 36)`}>
      <Rect x={14} y={24} width={36} height={32} rx={14} fill={HAND} />
      <Rect x={14} y={46} width={36} height={10} rx={5} fill={LIP} />
      {[16, 25, 34, 43].map((fx, i) => <Rect key={fx} x={fx} y={8 + (i === 0 || i === 3 ? 7 : 0)} width={8} height={26 - (i === 0 || i === 3 ? 7 : 0)} rx={4} fill={HAND} />)}
      <Rect x={6} y={34} width={12} height={8} rx={4} fill={HAND} transform="rotate(-30 10 38)" />
      <Path d="M24 40q8 6 16 0" stroke={LIP} strokeWidth={2.5} strokeLinecap="round" fill="none" />
    </G>
  );
}
const Arrow = ({ d, head }: { d: string; head: string }) => (
  <>
    <Path d={d} stroke={colors.coralFill} strokeWidth={5} strokeLinecap="round" fill="none" />
    <Path d={head} stroke={colors.coralFill} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </>
);

/** Hand signal pictures for the training games: sit (hand lifts), down (hand lowers), stay (flat palm), come (beckon). */
export function HandSignal({ id, size = 96, label }: { id: SignalId; size?: number; label?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} aria-hidden={label ? undefined : true}>
      {id === 'sit' ? (<><Hand y={6} /><Arrow d="M8 40V18" head="M2 24l6-8 6 8" /></>) : null}
      {id === 'down' ? (<><Hand y={-2} rotate={180} /><Arrow d="M56 22V44" head="M50 38l6 8 6-8" /></>) : null}
      {id === 'stay' ? (<><Circle cx={32} cy={32} r={29} fill={colors.coralFill} opacity={0.14} /><Hand y={4} /></>) : null}
      {id === 'come' ? (<><Hand x={6} y={4} rotate={-35} /><Arrow d="M58 20Q50 36 34 40" head="M40 32l-7 8 10 3" /></>) : null}
    </Svg>
  );
}
