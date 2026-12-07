import { Text as RNText, type TextProps } from 'react-native';

import { typography, type TypographyVariant } from '@/theme';

type Props = TextProps & {
  variant?: TypographyVariant;
  color?: string;
};

export function Text({ variant = 'body', color, style, ...props }: Props) {
  return <RNText style={[typography[variant], color ? { color } : null, style]} {...props} />;
}
