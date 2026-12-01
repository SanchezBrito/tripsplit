import { Text as RNText, type TextProps } from 'react-native';

import { typography, type TypographyVariant } from '@/theme';

type Props = TextProps & {
  variant?: TypographyVariant;
  /** Override only the color; size and font always come from the variant. */
  color?: string;
};

/** The only way screens render text: sizes and fonts always come from the theme. */
export function Text({ variant = 'body', color, style, ...props }: Props) {
  return <RNText style={[typography[variant], color ? { color } : null, style]} {...props} />;
}
