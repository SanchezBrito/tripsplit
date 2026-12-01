import type { LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fonts, radius, sizes, spacing, typography } from '@/theme';

import { Text } from './text';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Already-translated error message shown under the input. */
  error?: string;
  /** Leading icon; lights up while the field is focused. */
  icon?: LucideIcon;
  /** Content at the end of the field, e.g. a show-password toggle. */
  trailing?: ReactNode;
};

export function TextField({
  label,
  error,
  icon: Icon,
  trailing,
  onFocus,
  onBlur,
  ...props
}: Props) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      <Text variant="captionStrong" color={colors.textSecondary}>
        {label}
      </Text>
      <View style={[styles.field, focused ? styles.focused : null, error ? styles.invalid : null]}>
        {Icon ? (
          <Icon
            size={sizes.icon.sm}
            color={focused ? colors.accentText : colors.textSecondary}
            strokeWidth={sizes.iconStroke}
          />
        ) : null}
        <TextInput
          {...props}
          accessibilityLabel={label}
          accessibilityHint={error}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.accent}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={styles.input}
        />
        {trailing}
      </View>
      {error ? (
        <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.inputHeight,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  input: {
    flex: 1,
    alignSelf: 'stretch',
    color: colors.textPrimary,
    fontFamily: fonts.bodyMedium,
    fontSize: typography.body.fontSize,
  },
  focused: { borderColor: colors.accent },
  invalid: { borderColor: colors.danger },
});
