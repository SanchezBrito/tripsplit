import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { tweenValue } from '@/lib/tween';

import { Text } from './text';

type Props = Omit<React.ComponentProps<typeof Text>, 'children'> & {
  value: number;
  format: (value: number) => string;
};

const DURATION = 600;

export function AnimatedNumber({ value, format, accessibilityLabel, ...text }: Props) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value || reduceMotion) return;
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
