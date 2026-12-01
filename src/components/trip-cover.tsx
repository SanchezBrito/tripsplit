import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { TripCover as TripCoverKey } from '@/features/trips/types';
import { colors, palette } from '@/theme';

type Props = {
  cover: TripCoverKey;
  style?: StyleProp<ViewStyle>;
};

/**
 * Background art of a trip, drawn in the app's night palette. Drawn at 400x200 and
 * scaled to cover the space ("slice"), so it works on cards and full-width headers.
 * Decorative: hidden from screen readers.
 */
export function TripCover({ cover, style }: Props) {
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[StyleSheet.absoluteFill, style]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice">
        <Rect width="400" height="200" fill={colors.backgroundDeep} />
        {ART[cover]}
      </Svg>
    </View>
  );
}

// Fixed positions so the "random" stars never move between renders.
const STARS: [number, number, number][] = [
  [24, 30, 1.2],
  [70, 64, 0.8],
  [118, 22, 1],
  [160, 88, 0.7],
  [205, 40, 1.4],
  [250, 74, 0.8],
  [292, 26, 1],
  [338, 58, 1.2],
  [372, 18, 0.7],
  [44, 120, 0.9],
  [96, 150, 0.7],
  [142, 128, 1.1],
  [188, 168, 0.8],
  [236, 136, 0.7],
  [280, 160, 1],
  [326, 122, 0.8],
  [384, 150, 1.1],
  [10, 176, 0.7],
];

function Stars({ opacity }: { opacity: number }) {
  return (
    <G opacity={opacity}>
      {STARS.map(([cx, cy, r]) => (
        <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={palette.moon} />
      ))}
    </G>
  );
}

const ART: Record<TripCoverKey, ReactNode> = {
  /** A dashed flight path ending in a city light. */
  route: (
    <G>
      <Stars opacity={0.35} />
      <Path
        d="M -10 170 C 90 60, 250 40, 330 92"
        stroke={palette.aurora}
        strokeWidth={2}
        strokeDasharray="2 7"
        strokeLinecap="round"
        fill="none"
        opacity={0.7}
      />
      <Circle cx={330} cy={92} r={14} fill={palette.cityLight} opacity={0.18} />
      <Circle cx={330} cy={92} r={4.5} fill={palette.cityLight} />
    </G>
  ),
  /** A city glowing on the horizon at dusk. */
  dusk: (
    <G>
      <Defs>
        <LinearGradient id="dusk-sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.35" stopColor={palette.cityLight} stopOpacity={0} />
          <Stop offset="1" stopColor={palette.cityLight} stopOpacity={0.32} />
        </LinearGradient>
      </Defs>
      <Rect width="400" height="200" fill="url(#dusk-sky)" />
      <Stars opacity={0.25} />
      <Circle cx={300} cy={190} r={70} fill={palette.cityLight} opacity={0.22} />
      <Circle cx={300} cy={190} r={42} fill={palette.cityLight} opacity={0.45} />
      <Path d="M 0 182 L 400 182 L 400 200 L 0 200 Z" fill={colors.backgroundDeep} />
    </G>
  ),
  /** Northern lights over the night. */
  aurora: (
    <G>
      <Stars opacity={0.4} />
      <Path
        d="M -20 120 C 60 40, 140 150, 220 70 S 360 30, 420 90"
        stroke={palette.aurora}
        strokeWidth={34}
        strokeLinecap="round"
        fill="none"
        opacity={0.16}
      />
      <Path
        d="M -20 132 C 70 70, 150 160, 230 92 S 360 60, 420 110"
        stroke={palette.aurora}
        strokeWidth={8}
        strokeLinecap="round"
        fill="none"
        opacity={0.4}
      />
    </G>
  ),
  /** A warm sun in rings. */
  ember: (
    <G>
      <Circle cx={320} cy={60} r={110} fill={palette.ember} opacity={0.08} />
      <Circle cx={320} cy={60} r={74} fill={palette.ember} opacity={0.12} />
      <Circle cx={320} cy={60} r={40} fill={palette.ember} opacity={0.5} />
      <Stars opacity={0.2} />
    </G>
  ),
  /** A clear sky full of stars and one bright light. */
  stars: (
    <G>
      <Stars opacity={0.8} />
      <G transform="translate(120 70) scale(1.6)" opacity={0.6}>
        <Stars opacity={0.5} />
      </G>
      <Circle cx={86} cy={58} r={12} fill={palette.sky} opacity={0.16} />
      <Circle cx={86} cy={58} r={3} fill={palette.moon} />
    </G>
  ),
};
