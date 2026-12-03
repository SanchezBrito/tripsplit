import { Check } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import type { Person } from '@/features/trips/types';
import { colors, radius, sizes, spacing } from '@/theme';

/**
 * Trip members as avatars in a row: one tap picks (or toggles) a person.
 * Used for "who paid" (one) and "for whom" (several).
 */
export function PeoplePicker({
  people,
  selected,
  onPress,
  labelFor,
  multiple = false,
  accessibilityLabel,
}: {
  people: Person[];
  selected: readonly string[];
  onPress: (id: string) => void;
  /** "You" for me, the name for the rest. */
  labelFor: (person: Person) => string;
  multiple?: boolean;
  accessibilityLabel: string;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={multiple ? undefined : 'radiogroup'}
    >
      {people.map((person) => {
        const on = selected.includes(person.id);
        const label = labelFor(person);
        return (
          <PressableScale
            key={person.id}
            haptic="select"
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityState={multiple ? { checked: on } : { selected: on }}
            accessibilityLabel={label}
            onPress={() => onPress(person.id)}
            style={styles.person}
          >
            <View
              style={[styles.ring, on ? styles.ringOn : null, !on && multiple ? styles.off : null]}
            >
              <Avatar person={person} size="md" />
              {on && multiple ? (
                <View style={styles.check}>
                  <Check size={sizes.icon.sm - 4} color={colors.onAccent} strokeWidth={3} />
                </View>
              ) : null}
            </View>
            <Text
              variant={on ? 'captionStrong' : 'caption'}
              color={on ? colors.textPrimary : colors.textSecondary}
              numberOfLines={1}
              style={styles.name}
            >
              {label}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const RING = sizes.avatar.md + spacing.sm;

const styles = StyleSheet.create({
  row: { gap: spacing.md, paddingVertical: spacing.xs },
  person: { alignItems: 'center', gap: spacing.xs, width: RING + spacing.md },
  ring: {
    width: RING,
    height: RING,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  ringOn: { borderColor: colors.accent },
  off: { opacity: 0.45 },
  check: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: sizes.icon.md,
    height: sizes.icon.md,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
  },
  name: { maxWidth: RING + spacing.md, textAlign: 'center' },
});
