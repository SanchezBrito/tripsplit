import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { tweenValue } from '@/lib/tween';

import { Text } from './text';

type Props = Omit<React.ComponentProps<typeof Text>, 'children'> & {
  /** A whole number: cents, countries, days... */
  value: number;
  /** How to show it, e.g. money formatting. */
  format: (value: number) => string;
};

const DURATION = 600;

/**
 * A number that counts to its new value when it changes (a new expense, a payment).
 * It doesn't count on first show, only on changes; with "reduce motion" it just changes.
 * Screen readers always get the final value.
 */
export function AnimatedNumber({ value, format, accessibilityLabel, ...text }: Props) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value || reduceMotion) return;
    // A short count of a single label: re-rendering just this text for ~36 frames is cheap.
    let frame = 0;
    const began = Date.now();
    const step = () => {
      const progress = (Date.now() - began) / DURATION;
      setShown(tweenValue(start, value, progress));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      setShown(value);
    };
  }, [value, reduceMotion]);

  return (
    <Text accessibilityLabel={accessibilityLabel ?? format(value)} {...text}>
      {format(reduceMotion ? value : shown)}
    </Text>
  );
}
