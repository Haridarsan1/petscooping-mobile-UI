import React from 'react';
import { colors } from '../theme';
import Svg, { Circle, Path } from 'react-native-svg';

type P = { size?: number; color?: string; strokeWidth?: number };

const base = (size: number) => ({ width: size, height: size, viewBox: '0 0 24 24' });

export const PawIcon = ({ size = 20, color = colors.coral }: P) => (
  <Svg {...base(size)} fill={color}>
    <Circle cx={6} cy={9} r={2.2} />
    <Circle cx={10} cy={5.5} r={2.2} />
    <Circle cx={14} cy={5.5} r={2.2} />
    <Circle cx={18} cy={9} r={2.2} />
    <Path d="M12 11c-3 0-6 3.5-6 6.2 0 1.8 1.5 2.8 3 2.3 1-.3 2-.8 3-.8s2 .5 3 .8c1.5.5 3-.5 3-2.3C18 14.5 15 11 12 11z" />
  </Svg>
);

const Stroke = ({ size = 20, color = colors.charcoal, strokeWidth = 2, d }: P & { d: string }) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d={d} />
  </Svg>
);

export const CheckIcon = (p: P) => <Stroke strokeWidth={3} {...p} d="M5 12.5l4.5 4.5L19 7.5" />;
export const ChevronRight = (p: P) => <Stroke {...p} d="M9 6l6 6-6 6" />;
export const ChevronDown = (p: P) => <Stroke {...p} d="M6 9l6 6 6-6" />;
export const ChevronLeft = (p: P) => <Stroke {...p} d="M15 6l-6 6 6 6" />;
export const CloseIcon = (p: P) => <Stroke strokeWidth={2.4} {...p} d="M6 6l12 12M18 6L6 18" />;
export const PlusIcon = (p: P) => <Stroke strokeWidth={2.2} {...p} d="M12 5v14M5 12h14" />;
export const PlayIcon = ({ size = 18, color = '#FFFFFF' }: P) => (
  <Svg {...base(size)} fill={color}>
    <Path d="M8 5v14l11-7z" />
  </Svg>
);
export const ChatIcon = (p: P) => <Stroke strokeWidth={1.8} {...p} d="M4 5h16v11H9l-5 4z" />;
export const InboxIcon = ({ size = 20, color = colors.charcoal }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 13l2.5-7h11L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
    <Path d="M4 13h4.5l1 2h5l1-2H20" />
  </Svg>
);
export const BellIcon = ({ size = 19, color = colors.charcoal }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
    <Path d="M10 20a2 2 0 0 0 4 0" />
  </Svg>
);
/** Sun (shown in dark mode, tap for light) or moon (shown in light mode, tap for dark). */
export const ThemeIcon = ({ dark, size = 19, color = colors.charcoal }: P & { dark: boolean }) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    {dark ? (
      <>
        <Circle cx={12} cy={12} r={4} />
        <Path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
      </>
    ) : (
      <Path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />
    )}
  </Svg>
);
export const PinIcon = ({ size = 26, color = colors.coral }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
    <Circle cx={12} cy={9.5} r={2.5} />
  </Svg>
);
export const AppleIcon = ({ size = 20, color = '#FFFFFF' }: P) => (
  <Svg width={size * 0.85} height={size} viewBox="0 0 17 20" fill={color}>
    <Path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.4c-1.8 3.2-.5 7.9 1.3 10.5.9 1.3 1.9 2.7 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.7-1-2.7-4.3zM11.6 3c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z" />
  </Svg>
);
export const GoogleIcon = ({ size = 18 }: P) => (
  <Svg {...base(size)}>
    <Path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5z" />
    <Path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5z" />
    <Path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4z" />
    <Path fill="#EA4335" d="M12 4.6c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3c.9-2.8 3.4-5.2 6.4-5.2z" />
  </Svg>
);
export const FaceIdIcon = ({ size = 76, color = colors.charcoal }: P) => (
  <Svg width={size} height={size} viewBox="0 0 76 76" fill="none" stroke={color} strokeWidth={4} strokeLinecap="round">
    <Path d="M4 22V12a8 8 0 0 1 8-8h10M54 4h10a8 8 0 0 1 8 8v10M72 54v10a8 8 0 0 1-8 8H54M22 72H12a8 8 0 0 1-8-8V54" />
    <Path d="M28 30v5M48 30v5M38 32v12h-4M30 52c4 4 12 4 16 0" />
  </Svg>
);
