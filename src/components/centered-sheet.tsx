import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, onPhoto, radius, spacing } from '@/theme';

import { IconButton } from './icon-button';
import { Text } from './text';

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  /** Long content (e.g. a list of currencies) scrolls inside the card. */
  scroll?: boolean;
};

const MAX_WIDTH = 400;

/**
 * The app's pop-up: a card in the middle of the screen that simply fades in and out.
 * No sliding or bouncing. Tapping outside or the X closes it.
 */
export function CenteredSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  scroll = false,
}: Props) {
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.layer}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
        />
        <View style={styles.card} accessibilityViewIsModal>
          {title ? (
            <View style={styles.header}>
              <View style={styles.titles}>
                <Text variant="headline">{title}</Text>
                {subtitle ? (
                  <Text variant="caption" numberOfLines={2}>
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <IconButton icon={X} accessibilityLabel={t('common.close')} onPress={onClose} />
            </View>
          ) : null}
          {scroll ? (
            <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
              {children}
            </ScrollView>
          ) : (
            <View style={styles.body}>{children}</View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  layer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: onPhoto.scrim,
  },
  card: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    maxHeight: '80%',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  titles: { flex: 1, gap: 2 },
  scroll: { flexGrow: 0 },
  body: { gap: spacing.md },
});
