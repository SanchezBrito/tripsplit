import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';

import { colors, motion, radius, spacing } from '@/theme';

import { Text } from './text';

type Props = {
  title?: string;
  footer?: string;
  children: ReactNode;
};

export function ListGroup({ title, footer, children }: Props) {
  const rows = Children.toArray(children);
  return (
    <View style={styles.wrapper}>
      {title ? (
        <Text
          variant="captionStrong"
          color={colors.textSecondary}
          style={styles.inset}
          accessibilityRole="header"
        >
          {title}
        </Text>
      ) : null}
      <Animated.View layout={LinearTransition.duration(motion.duration.base)} style={styles.group}>
        {rows.map((row, index) => (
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
