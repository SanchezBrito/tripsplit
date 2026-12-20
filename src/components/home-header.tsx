import { Menu, Plus, UserPlus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Person } from '@/features/trips/types';
import { colors, radius, sizes, spacing, withAlpha } from '@/theme';

import { Avatar } from './avatar';
import { IconButton } from './icon-button';
import { PressableScale } from './pressable-scale';

type Props = {
  me: Person;
  onMenuPress?: () => void;
  onJoinPress?: () => void;
  onCreateTripPress?: () => void;
};

export function HomeHeader({ me, onMenuPress, onJoinPress, onCreateTripPress }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('header.menu')}
        onPress={onMenuPress}
        style={styles.menu}
      >
        <Menu size={sizes.icon.md} color={colors.onHero} strokeWidth={2} />
        <Avatar person={me} size="sm" />
      </PressableScale>
      <View style={styles.spacer} />
      <IconButton
        icon={UserPlus}
        accessibilityLabel={t('header.joinTrip')}
        onPress={onJoinPress}
        onHero
      />
      <IconButton
        icon={Plus}
        variant="accent"
        accessibilityLabel={t('header.createTrip')}
        onPress={onCreateTripPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  menu: {
    height: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs + 2,
    borderRadius: radius.full,
    backgroundColor: withAlpha(colors.onHero, 0.08),
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: withAlpha(colors.onHero, 0.2),
  },
  spacer: { flex: 1 },
});
