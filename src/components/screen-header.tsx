import { ChevronLeft, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { IconButton } from './icon-button';
import { Text } from './text';

type Props = {
  title: string;
  /** "close" for modals (X), "back" for pushed screens (chevron). */
  dismiss: 'close' | 'back';
  dismissLabel: string;
  onDismiss: () => void;
  /** Extra buttons on the right. */
  actions?: ReactNode;
};

/** Big title + dismiss button: the top of every modal and secondary screen. */
export function ScreenHeader({ title, dismiss, dismissLabel, onDismiss, actions }: Props) {
  const dismissButton = (
    <IconButton
      icon={dismiss === 'close' ? X : ChevronLeft}
      accessibilityLabel={dismissLabel}
      onPress={onDismiss}
    />
  );
  return (
    <View style={styles.row}>
      {dismiss === 'back' ? dismissButton : null}
      <Text variant="display" accessibilityRole="header" style={styles.title} numberOfLines={2}>
        {title}
      </Text>
      {actions}
      {dismiss === 'close' ? dismissButton : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1 },
});
