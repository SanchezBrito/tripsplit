import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, radius } from '@/theme';

import { COUNTRY_PATHS, MAP_HEIGHT, MAP_VIEWBOX, MAP_WIDTH, project } from './world-map-paths';

type Props = {
  width: number;
  /** Countries with a stamp (ISO codes). */
  visited: ReadonlySet<string>;
  /** Every place visited: a dot, so tiny countries (Andorra, Malta...) show too. */
  places: { lat: number; lng: number }[];
  selected?: string | null;
  onSelect?: (iso: string) => void;
  /** Colors for a fixed dark background (the share image); default: the theme's. */
  tones?: { ink: string; land: string; background: string };
};

/** Flat world map with the visited countries in stamp ink. Decorative for screen readers. */
export const WorldMap = memo(function WorldMap({
  width,
  visited,
  places,
  selected,
  onSelect,
  tones,
}: Props) {
  const ink = tones?.ink ?? colors.stamp;
  const land = tones?.land ?? colors.track;
  const background = tones?.background ?? colors.background;
  const height = (width * MAP_HEIGHT) / MAP_WIDTH;
  return (
    <View
      style={[styles.frame, { width, height }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={height} viewBox={MAP_VIEWBOX}>
        {COUNTRY_PATHS.map((country) => {
          const isVisited = visited.has(country.iso);
          return (
            <Path
              key={country.iso}
              d={country.d}
              fill={isVisited ? ink : land}
              stroke={country.iso === selected ? colors.textPrimary : background}
              strokeWidth={country.iso === selected ? 0.6 : 0.25}
              onPress={isVisited && onSelect ? () => onSelect(country.iso) : undefined}
            />
          );
        })}
        {places.map((place, index) => {
          const { x, y } = project(place.lng, place.lat);
          return (
            <Circle
              key={`${index}-${x}-${y}`}
              cx={x}
              cy={y}
              r={1.4}
              fill={ink}
              stroke={background}
              strokeWidth={0.5}
            />
          );
        })}
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  frame: { borderRadius: radius.md, overflow: 'hidden' },
});
