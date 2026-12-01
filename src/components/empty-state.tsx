import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { colors, motion, radius, shadows, sizes, spacing } from '@/theme';

import { Text } from './text';

type Props = {
  icon: LucideIcon;
  title: string;
  body: string;
  /** Usually one primary Button: an empty screen is an invitation to act. */
  action?: ReactNode;
};

export function EmptyState({ icon: Icon, title, body, action }: Props) {
  return (
    <Animated.View entering={FadeIn.duration(motion.duration.slow)} style={styles.wrapper}>
      {/* A small "city light" orbiting a planet: the app's visual language. */}
      <View style={styles.planet} importantForAccessibility="no-hide-descendants">
        <Icon size={sizes.icon.lg} color={colors.accentText} strokeWidth={sizes.iconStroke} />
        <View style={styles.light} />
      </View>
      <Text variant="title" style={styles.center}>
        {title}
      </Text>
      <Text variant="body" color={colors.textSecondary} style={styles.center}>
        {body}
      </Text>
      {action ? <View style={styles.action}>{action}</View> : null}
    </Animated.View>
  );
}

const PLANET = 96;
const LIGHT = 10;

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxxl },
  planet: {
    width: PLANET,
    height: PLANET,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    boxShadow: shadows.atmosphere,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  light: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.md,
    width: LIGHT,
    height: LIGHT,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    boxShadow: shadows.glowTight,
  },
  center: { textAlign: 'center', maxWidth: 320 },
  action: { marginTop: spacing.md, alignSelf: 'stretch' },
});
