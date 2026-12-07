import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { DestinationPhoto } from '@/features/destinations/photo';
import type { TripCover as TripCoverKey } from '@/features/trips/types';
import { motion, palette } from '@/theme';

import { TripCover } from './trip-cover';

type Props = {
  photo: DestinationPhoto | null | undefined;
  cover: TripCoverKey;
  blur?: number;
  shade?: number;
};

export function DestinationBackdrop({ photo, cover, blur = 0, shade = 0.9 }: Props) {
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={StyleSheet.absoluteFill}
    >
      <TripCover cover={cover} />
      {photo ? (
        <Image
          source={{ uri: photo.url }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          blurRadius={blur}
          transition={motion.duration.slow}
          cachePolicy="memory-disk"
        />
      ) : null}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="backdrop-shade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={palette.nightDeep} stopOpacity={0.15} />
            <Stop offset="0.45" stopColor={palette.nightDeep} stopOpacity={shade * 0.35} />
            <Stop offset="1" stopColor={palette.nightDeep} stopOpacity={shade} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#backdrop-shade)" />
      </Svg>
    </View>
  );
}
