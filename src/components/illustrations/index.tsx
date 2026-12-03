import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { colors } from '../../theme';

/**
 * Object illustrations for the customer app: chunky, rounded, two-tone, no animals. Each is a 64x64 drawing made of a
 * fill, a darker "lip" of the same hue and a soft highlight, so it reads on light and dark backgrounds. They replace
 * text labels: pass `label` to name one for screen readers, or leave it out when the text next to it already does.
 */
export type IllProps = { size?: number; label?: string };
type Draw = (c: typeof P) => React.ReactNode;

const P = {
  leaf: colors.leaf, leafLip: colors.leafLip, leafTint: colors.leafTint,
  sunny: colors.sunny, sunnyLip: colors.sunnyLip, sunnyTint: colors.sunnyTint,
  sky: colors.sky, skyLip: colors.skyLip, skyTint: colors.skyTint,
  purple: colors.purple, purpleLip: colors.purpleLip, purpleTint: colors.purpleTint,
  coral: colors.coralFill, coralLip: colors.coralLip, pink: colors.brandPink, pinkLip: colors.pinkLip,
  wood: '#B97B4B', woodLip: '#8E5832',
  steel: '#A9B3BD', steelLip: '#7C8792',
  paper: '#FFFFFF', cream: colors.cream, ink: colors.onBright, neutral: colors.borderStrong, neutralLip: colors.text3,
};

/** The kibble and treat brown, for animations that drop pieces into the bowl. */
export const KIBBLE = '#B97B4B';

const make = (name: string, draw: Draw) => {
  const C = ({ size = 64, label }: IllProps) => (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} aria-hidden={label ? undefined : true}>
      {draw(P)}
    </Svg>
  );
  C.displayName = name;
  return C;
};

export const Bowl = make('Bowl', (c) => (<>
  <Path d="M8 30h48c0 14-9 24-24 24S8 44 8 30z" fill={c.coral} />
  <Path d="M10 40h44c-3 9-11 14-22 14S13 49 10 40z" fill={c.coralLip} />
  <Ellipse cx={32} cy={30} rx={24} ry={6} fill={c.sunnyLip} />
  <Path d="M12 29c3-9 11-13 20-13s17 4 20 13c-6 3-14 4-20 4s-14-1-20-4z" fill={c.wood} />
  <Circle cx={24} cy={25} r={3} fill={c.woodLip} /><Circle cx={34} cy={22} r={3} fill={c.woodLip} /><Circle cx={42} cy={27} r={3} fill={c.woodLip} />
</>));
/** The same bowls before they are filled, for the feed and water games. */
export const BowlEmpty = make('BowlEmpty', (c) => (<>
  <Path d="M8 30h48c0 14-9 24-24 24S8 44 8 30z" fill={c.coral} />
  <Path d="M10 40h44c-3 9-11 14-22 14S13 49 10 40z" fill={c.coralLip} />
  <Ellipse cx={32} cy={30} rx={24} ry={6} fill={c.sunnyLip} />
  <Ellipse cx={32} cy={30} rx={20} ry={4} fill={c.woodLip} opacity={0.5} />
</>));
export const WaterEmpty = make('WaterEmpty', (c) => (<>
  <Path d="M8 30h48c0 14-9 24-24 24S8 44 8 30z" fill={c.sky} />
  <Path d="M10 40h44c-3 9-11 14-22 14S13 49 10 40z" fill={c.skyLip} />
  <Ellipse cx={32} cy={30} rx={24} ry={6} fill={c.skyLip} />
  <Ellipse cx={32} cy={30} rx={20} ry={4} fill={c.ink} opacity={0.25} />
</>));
export const Water = make('Water', (c) => (<>
  <Path d="M8 30h48c0 14-9 24-24 24S8 44 8 30z" fill={c.sky} />
  <Path d="M10 40h44c-3 9-11 14-22 14S13 49 10 40z" fill={c.skyLip} />
  <Ellipse cx={32} cy={30} rx={24} ry={6} fill={c.skyLip} />
  <Ellipse cx={32} cy={29} rx={20} ry={4.5} fill={c.skyTint} />
  <Path d="M32 6c5 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-8 8-15z" fill={c.sky} />
  <Path d="M28 19a4 4 0 0 0 3 4" stroke={c.paper} strokeWidth={2.5} strokeLinecap="round" fill="none" />
</>));
export const Leash = make('Leash', (c) => (<>
  <Path d="M14 22c0-8 6-12 12-12s12 4 12 12" stroke={c.coralLip} strokeWidth={9} strokeLinecap="round" fill="none" />
  <Path d="M14 22c0-8 6-12 12-12s12 4 12 12" stroke={c.coral} strokeWidth={5.5} strokeLinecap="round" fill="none" />
  <Path d="M38 22c0 14 6 16 6 26" stroke={c.coral} strokeWidth={5.5} strokeLinecap="round" fill="none" />
  <Circle cx={44} cy={52} r={7} fill={c.steel} /><Circle cx={44} cy={52} r={3.5} fill={c.cream} />
  <Rect x={9} y={19} width={10} height={8} rx={3} fill={c.sunny} />
</>));
export const Pill = make('Pill', (c) => (<G rotation={-35} origin="32, 32">
  <Rect x={8} y={21} width={48} height={22} rx={11} fill={c.paper} stroke={c.steel} strokeWidth={2.5} />
  <Path d="M32 21h13a11 11 0 0 1 0 22H32z" fill={c.coral} />
  <Path d="M32 37h13a11 11 0 0 1-9 6H32z" fill={c.coralLip} />
  <Path d="M14 28h10" stroke={c.skyTint} strokeWidth={3} strokeLinecap="round" />
</G>));
export const Brush = make('Brush', (c) => (<G rotation={-20} origin="32, 32">
  <Rect x={26} y={30} width={12} height={28} rx={6} fill={c.wood} />
  <Rect x={26} y={44} width={12} height={14} rx={6} fill={c.woodLip} />
  <Rect x={12} y={8} width={40} height={26} rx={9} fill={c.sky} />
  <Rect x={12} y={26} width={40} height={8} rx={4} fill={c.skyLip} />
  {[19, 25, 31, 37, 43].map((x) => <Circle key={x} cx={x} cy={16} r={2} fill={c.skyTint} />)}
  {[22, 28, 34, 40, 46].map((x) => <Circle key={x} cy={22} cx={x - 3} r={2} fill={c.skyTint} />)}
</G>));
export const NailClipper = make('NailClipper', (c) => (<>
  <Path d="M10 40c0-8 8-10 18-10h26l-4 12c-2 6-8 8-14 8H20c-6 0-10-3-10-10z" fill={c.purple} />
  <Path d="M10 44c1 5 5 6 10 6h22c6 0 12-2 14-8l-3 0c-2 4-6 5-11 5H20c-5 0-8-1-10-3z" fill={c.purpleLip} />
  <Path d="M22 28L50 8l5 8-27 14z" fill={c.steel} />
  <Path d="M28 30l27-14" stroke={c.steelLip} strokeWidth={3} strokeLinecap="round" />
  <Circle cx={18} cy={38} r={4} fill={c.purpleTint} />
</>));
export const Ear = make('Ear', (c) => (<>
  <Path d="M10 54C4 30 14 8 30 5c16 6 26 28 22 49z" fill={c.pink} />
  <Path d="M14 54c-3-18 4-34 16-38 12 6 18 22 16 38z" fill={c.pinkLip} />
  <Path d="M22 52c-2-12 2-22 9-26 7 5 10 14 9 26z" fill={c.coralLip} opacity={0.45} />
  <Path d="M20 20c3-6 8-10 13-10" stroke={c.paper} strokeWidth={3} strokeLinecap="round" fill="none" />
</>));
export const Tooth = make('Tooth', (c) => (<>
  <Path d="M32 10c-5-4-18-4-18 12 0 8 4 10 5 18 1 8 3 14 8 14 4 0 4-8 5-10 1 2 1 10 5 10 5 0 7-6 8-14 1-8 5-10 5-18C50 6 37 6 32 10z" fill={c.paper} />
  <Path d="M19 40c1 8 3 14 8 14 3 0 4-5 4-8-3 4-8 3-12-6zM45 40c-1 8-3 14-8 14 4 0 5-6 5-10 2-1 3-2 3-4z" fill={c.skyTint} />
  <Path d="M22 18c0-4 3-6 7-5" stroke={c.skyLip} strokeWidth={3} strokeLinecap="round" fill="none" />
</>));
export const Stethoscope = make('Stethoscope', (c) => (<>
  <Path d="M16 8v18a14 14 0 0 0 28 0V8" stroke={c.skyLip} strokeWidth={6} strokeLinecap="round" fill="none" />
  <Path d="M30 40v6a10 10 0 0 0 20 0v-6" stroke={c.sky} strokeWidth={5.5} strokeLinecap="round" fill="none" />
  <Circle cx={50} cy={36} r={8} fill={c.sunny} /><Circle cx={50} cy={36} r={3.5} fill={c.sunnyLip} />
  <Circle cx={16} cy={8} r={4} fill={c.steel} /><Circle cx={44} cy={8} r={4} fill={c.steel} />
</>));
export const Syringe = make('Syringe', (c) => (<G rotation={-40} origin="32, 32">
  <Rect x={14} y={24} width={30} height={16} rx={5} fill={c.paper} stroke={c.steel} strokeWidth={2.5} />
  <Rect x={15} y={25} width={19} height={14} rx={4} fill={c.skyTint} />
  <Rect x={22} y={28} width={14} height={8} rx={3} fill={c.leaf} />
  <Rect x={6} y={29} width={10} height={6} rx={3} fill={c.steel} />
  <Rect x={2} y={21} width={5} height={22} rx={2.5} fill={c.steelLip} />
  <Path d="M44 30h12l4 2-4 2H44z" fill={c.steel} />
  <Path d="M20 28v8M26 28v8" stroke={c.skyLip} strokeWidth={2} strokeLinecap="round" />
</G>));
export const Scale = make('Scale', (c) => (<>
  <Rect x={6} y={14} width={52} height={42} rx={14} fill={c.leaf} />
  <Rect x={6} y={44} width={52} height={12} rx={8} fill={c.leafLip} />
  <Path d="M16 38a16 16 0 0 1 32 0z" fill={c.paper} />
  <Path d="M32 38l7-12" stroke={c.coralLip} strokeWidth={3.5} strokeLinecap="round" />
  <Circle cx={32} cy={38} r={3.5} fill={c.coral} />
  <Path d="M20 34l2 1M32 25v2M44 34l-2 1" stroke={c.neutralLip} strokeWidth={2} strokeLinecap="round" />
</>));
export const Yard = make('Yard', (c) => (<>
  <Path d="M4 30l28-20 28 20v26H4z" fill={c.leaf} opacity={0} />
  <Rect x={4} y={34} width={56} height={24} rx={10} fill={c.leaf} />
  <Rect x={4} y={48} width={56} height={10} rx={7} fill={c.leafLip} />
  <Path d="M8 34V20M18 34V16M28 34V20M38 34V16M48 34V20M58 34V16" stroke={c.wood} strokeWidth={5} strokeLinecap="round" />
  <Path d="M6 26h54" stroke={c.woodLip} strokeWidth={4} strokeLinecap="round" />
  <Circle cx={22} cy={46} r={3} fill={c.leafTint} /><Circle cx={44} cy={44} r={2.5} fill={c.leafTint} />
</>));
export const PoopBag = make('PoopBag', (c) => (<>
  <Path d="M22 6h20l-3 12H25z" fill={c.leafLip} />
  <Path d="M14 22c0-4 4-6 8-6h20c4 0 8 2 8 6l3 28c0 5-4 8-9 8H20c-5 0-9-3-9-8z" fill={c.leaf} />
  <Path d="M12 42l1 8c0 5 4 8 9 8h20c5 0 9-3 9-8l1-8z" fill={c.leafLip} />
  <Path d="M32 26c5 0 7 3 7 6 3 0 4 2 4 4s-2 4-5 4H26c-3 0-5-2-5-4s2-4 4-4c0-4 3-6 7-6z" fill={c.sunnyTint} />
  <Path d="M25 20h14" stroke={c.leafTint} strokeWidth={3} strokeLinecap="round" />
</>));
export const LitterBox = make('LitterBox', (c) => (<>
  <Path d="M8 28c0-6 6-10 12-10h24c6 0 12 4 12 10v20c0 5-4 8-9 8H17c-5 0-9-3-9-8z" fill={c.purple} />
  <Path d="M8 42h48v6c0 5-4 8-9 8H17c-5 0-9-3-9-8z" fill={c.purpleLip} />
  <Path d="M12 30c4-4 10-6 20-6s16 2 20 6c-4 4-10 5-20 5s-16-1-20-5z" fill={c.sunnyTint} />
  <Circle cx={24} cy={30} r={2} fill={c.sunnyLip} /><Circle cx={36} cy={32} r={2} fill={c.sunnyLip} /><Circle cx={44} cy={29} r={1.8} fill={c.sunnyLip} />
</>));
export const Treat = make('Treat', (c) => (<G rotation={-25} origin="32, 32">
  <Rect x={14} y={24} width={36} height={16} rx={8} fill={c.wood} />
  <Circle cx={14} cy={25} r={8} fill={c.wood} /><Circle cx={14} cy={39} r={8} fill={c.wood} />
  <Circle cx={50} cy={25} r={8} fill={c.wood} /><Circle cx={50} cy={39} r={8} fill={c.wood} />
  <Rect x={14} y={34} width={36} height={6} rx={3} fill={c.woodLip} />
  <Circle cx={26} cy={30} r={2} fill={c.woodLip} /><Circle cx={36} cy={29} r={2} fill={c.woodLip} />
</G>));
export const Ball = make('Ball', (c) => (<>
  <Circle cx={32} cy={32} r={24} fill={c.sunny} />
  <Path d="M32 56a24 24 0 0 0 24-24H8a24 24 0 0 0 24 24z" fill={c.sunnyLip} />
  <Path d="M14 18c8 6 8 22 0 28M50 18c-8 6-8 22 0 28" stroke={c.paper} strokeWidth={3.5} strokeLinecap="round" fill="none" />
  <Path d="M20 14c3-2 6-3 9-3" stroke={c.sunnyTint} strokeWidth={4} strokeLinecap="round" fill="none" />
</>));
export const Toy = make('Toy', (c) => (<G rotation={-30} origin="32, 32">
  <Rect x={14} y={26} width={36} height={12} rx={6} fill={c.coral} />
  <Rect x={14} y={32} width={36} height={6} rx={3} fill={c.coralLip} />
  <Circle cx={12} cy={25} r={7} fill={c.sunny} /><Circle cx={12} cy={39} r={7} fill={c.sunny} />
  <Circle cx={52} cy={25} r={7} fill={c.sunny} /><Circle cx={52} cy={39} r={7} fill={c.sunny} />
  <Path d="M24 29h4M34 29h4" stroke={c.paper} strokeWidth={2.5} strokeLinecap="round" />
</G>));
export const House = make('House', (c) => (<>
  <Path d="M8 30L32 8l24 22v22c0 3-2 5-5 5H13c-3 0-5-2-5-5z" fill={c.sunny} />
  <Path d="M8 46h48v6c0 3-2 5-5 5H13c-3 0-5-2-5-5z" fill={c.sunnyLip} />
  <Path d="M4 32L32 6l28 26" stroke={c.coral} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  <Path d="M25 57V40a7 7 0 0 1 14 0v17z" fill={c.coralLip} />
  <Circle cx={36} cy={48} r={1.6} fill={c.sunnyTint} />
</>));
export const Van = make('Van', (c) => (<>
  <Path d="M4 20c0-3 2-5 5-5h28c3 0 5 1 7 4l9 11c2 2 3 4 3 7v8c0 3-2 5-5 5H9c-3 0-5-2-5-5z" fill={c.leaf} />
  <Path d="M4 44h56v4c0 3-2 5-5 5H9c-3 0-5-2-5-5z" fill={c.leafLip} />
  <Path d="M40 21l8 10H40z" fill={c.skyTint} /><Rect x={12} y={22} width={22} height={9} rx={3} fill={c.skyTint} />
  <Circle cx={18} cy={52} r={8} fill={c.ink} /><Circle cx={18} cy={52} r={3.5} fill={c.steel} />
  <Circle cx={46} cy={52} r={8} fill={c.ink} /><Circle cx={46} cy={52} r={3.5} fill={c.steel} />
</>));
export const Shield = make('Shield', (c) => (<>
  <Path d="M32 4l22 8v18c0 14-9 25-22 30C19 55 10 44 10 30V12z" fill={c.leaf} />
  <Path d="M32 4l22 8v18c0 14-9 25-22 30z" fill={c.leafLip} opacity={0.55} />
  <Path d="M20 32l8 8 16-17" stroke={c.paper} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
</>));

export const ILLUSTRATIONS = {
  bowl: Bowl, water: Water, leash: Leash, pill: Pill, brush: Brush, nailClipper: NailClipper, ear: Ear, tooth: Tooth,
  stethoscope: Stethoscope, syringe: Syringe, scale: Scale, yard: Yard, poopBag: PoopBag, litterBox: LitterBox,
  treat: Treat, ball: Ball, toy: Toy, house: House, van: Van, shield: Shield,
} as const;
export type IllustrationName = keyof typeof ILLUSTRATIONS;
export const ILLUSTRATION_NAMES = Object.keys(ILLUSTRATIONS) as IllustrationName[];

export function Illustration({ name, size, label }: IllProps & { name: IllustrationName }) {
  const C = ILLUSTRATIONS[name];
  return <C size={size} label={label} />;
}
