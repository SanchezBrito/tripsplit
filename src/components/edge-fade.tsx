import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme';

type Props = {
  height: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Melts the bottom edge of an image (like the globe) into the night background,
 * so it reads as a horizon instead of a hard cut. Touches pass through.
 */
export function EdgeFade({ height, style }: Props) {
  return (
    <View pointerEvents="none" style={[styles.fade, { height }, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="edge-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#edge-fade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
