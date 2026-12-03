import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CenteredSheet } from '@/components/centered-sheet';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { colors, radius, sizes, spacing } from '@/theme';

import { CHAT_THEME_KEYS, chatColors, type ChatThemeKey } from './chat-themes';

type Props = {
  visible: boolean;
  current: ChatThemeKey;
  onPick: (theme: ChatThemeKey) => void;
  onClose: () => void;
};

/** Pick the color of my bubbles in this trip's chat: everyone in the trip sees it. */
export function ChatThemeSheet({ visible, current, onPick, onClose }: Props) {
  const { t } = useTranslation();

  return (
    <CenteredSheet
      visible={visible}
      onClose={onClose}
      title={t('chat.themeTitle')}
      subtitle={t('chat.themeHint')}
    >
      <View style={styles.grid} accessibilityRole="radiogroup">
        {CHAT_THEME_KEYS.map((key) => {
          const palette = chatColors(key, colors);
          const selected = key === current;
          return (
            <PressableScale
              key={key}
              haptic="select"
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={t(`chat.themes.${key}`)}
              onPress={() => onPick(key)}
              style={styles.option}
            >
              <View
                style={[
                  styles.swatch,
                  { backgroundColor: palette.mine },
                  selected && styles.swatchOn,
                ]}
              >
                {selected ? (
                  <Check size={sizes.icon.md} color={palette.onMine} strokeWidth={2.5} />
                ) : null}
              </View>
              <Text variant="caption" numberOfLines={1}>
                {t(`chat.themes.${key}`)}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </CenteredSheet>
  );
}

const SWATCH = 48;

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  option: { width: '25%', alignItems: 'center', gap: spacing.xs },
  swatch: {
    width: SWATCH,
    height: SWATCH,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchOn: { borderWidth: 3, borderColor: colors.textPrimary },
});
