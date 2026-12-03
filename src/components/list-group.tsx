import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';

import { colors, motion, radius, spacing } from '@/theme';

import { Text } from './text';

type Props = {
  /** Optional caption above the group, e.g. "Preferencias". */
  title?: string;
  /** Optional explanation below the group. */
  footer?: string;
  children: ReactNode;
};

/**
 * One glass panel holding several rows separated by hairlines
 * (the iOS "grouped list" pattern: rows are not separate cards).
 * Animates its height when a row inside expands or collapses.
 */
export function ListGroup({ title, footer, children }: Props) {
  const rows = Children.toArray(children);
  return (
    <View style={styles.wrapper}>
      {title ? (
        <Text
          variant="captionStrong"
          color={colors.textSecondary}
          style={styles.inset}
          // Screen readers can jump from section to section.
          accessibilityRole="header"
        >
          {title}
        </Text>
      ) : null}
      <Animated.View layout={LinearTransition.duration(motion.duration.base)} style={styles.group}>
        {rows.map((row, index) => (
          // The row's own key, so rows that move (filtering, a new expense) keep their identity.
          <Fragment key={isValidElement(row) && row.key !== null ? row.key : index}>
            {index > 0 ? <View style={styles.separator} /> : null}
            {row}
          </Fragment>
        ))}
      </Animated.View>
      {footer ? (
        <Text variant="caption" style={styles.inset}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  inset: { paddingHorizontal: spacing.lg },
  group: {
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
    overflow: 'hidden',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.glassBorder,
    marginLeft: spacing.lg,
  },
});
