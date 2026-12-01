import { StyleSheet, View } from 'react-native';

import type { Person } from '@/features/trips/types';
import { initials, stableIndex } from '@/lib/avatar';
import { colors, radius, sizes } from '@/theme';

import { Text } from './text';

/** Initials take this share of the circle's diameter. */
const INITIALS_RATIO = 0.38;

type AvatarProps = { person: Person; size?: keyof typeof sizes.avatar };

export function Avatar({ person, size = 'sm' }: AvatarProps) {
  const dimension = sizes.avatar[size];
  const background = colors.avatars[stableIndex(person.id, colors.avatars.length)];
  return (
    <View
      style={[styles.circle, { width: dimension, height: dimension, backgroundColor: background }]}
    >
      <Text
        variant="captionStrong"
        color={colors.onAccent}
        style={{ fontSize: dimension * INITIALS_RATIO, lineHeight: dimension }}
        // Initials must fit inside a fixed circle.
        allowFontScaling={false}
      >
        {initials(person.name)}
      </Text>
    </View>
  );
}

type StackProps = { people: Person[]; max?: number };

/** Overlapping avatars: "AM MR +2". */
export function AvatarStack({ people, max = 3 }: StackProps) {
  const visible = people.slice(0, max);
  const hidden = people.length - visible.length;
  const dimension = sizes.avatar.sm;
  return (
    <View
      style={styles.stack}
      accessible
      accessibilityLabel={people.map((person) => person.name).join(', ')}
    >
      {visible.map((person, index) => (
        <View key={person.id} style={index > 0 ? styles.overlap : null}>
          <Avatar person={person} />
        </View>
      ))}
      {hidden > 0 ? (
        <View
          style={[
            styles.circle,
            styles.overlap,
            styles.more,
            { width: dimension, height: dimension },
          ]}
        >
          <Text
            variant="captionStrong"
            style={{ fontSize: dimension * INITIALS_RATIO, lineHeight: dimension }}
            allowFontScaling={false}
          >
            +{hidden}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
    overflow: 'hidden',
  },
  stack: { flexDirection: 'row', alignItems: 'center' },
  overlap: { marginLeft: -sizes.avatar.sm * 0.3 },
  more: { backgroundColor: colors.surface },
});
