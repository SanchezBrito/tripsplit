import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { colors, motion, radius, shadows } from '@/theme';

type Props = {
  size: number;
  ready: boolean;
  accessibilityLabel: string;
  children: ReactNode;
};

/**
 * Shared frame for the native and web globes: a dark sphere with the atmosphere glow
 * is shown while the 3D globe loads (or if it fails offline), then the globe fades in.
 */
export function GlobeShell({ size, ready, accessibilityLabel, children }: Props) {
  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      {!ready ? (
        <View
          style={[
            styles.placeholder,
            { width: size * 0.62, height: size * 0.62, borderRadius: radius.full },
          ]}
        />
      ) : null}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: ready ? 1 : 0 }]}
        entering={FadeIn.duration(motion.duration.slow)}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    position: 'absolute',
    alignSelf: 'center',
    top: '19%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    boxShadow: shadows.atmosphere,
  },
});
