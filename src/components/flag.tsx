import { StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { countryCodeToFlag } from '@/lib/flag';
import { radius, sizes } from '@/theme';

import { Text } from './text';

type Props = {
  /** ISO 3166-1 alpha-2 ("FR"), "EU", or "CAT" for the Catalan senyera. */
  code: string;
  size?: number;
};

/** Senyera colors: part of the flag itself, not of the app palette. */
const SENYERA = { yellow: '#FCDD09', red: '#DA121A' } as const;

/**
 * Small decorative flag. Hidden from screen readers: the text next to it
 * already says which language or currency it is.
 */
export function Flag({ code, size = sizes.flag }: Props) {
  if (code === 'CAT') {
    const width = size;
    const height = size * 0.72;
    const stripe = height / 9;
    return (
      <View style={[styles.box, { width: size, height: size }]} importantForAccessibility="no">
        <Svg width={width} height={height} style={styles.svg} aria-hidden>
          <Rect width={width} height={height} fill={SENYERA.yellow} />
          {[1, 3, 5, 7].map((index) => (
            <Rect key={index} y={index * stripe} width={width} height={stripe} fill={SENYERA.red} />
          ))}
        </Svg>
      </View>
    );
  }

  const emoji = countryCodeToFlag(code);
  return (
    <View
      style={[styles.box, { width: size, height: size }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* Emoji glyph sized to the box, not a text style. */}
      <Text style={{ fontSize: size * 0.82, lineHeight: size }} allowFontScaling={false}>
        {emoji ?? ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  svg: { borderRadius: radius.xs, overflow: 'hidden' },
});
