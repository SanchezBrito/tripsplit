/**
 * The value shown at `progress` (0..1) of a count from `from` to `to`, with a strong
 * ease-out (fast start, gentle stop) and always a whole number (cents, countries...).
 */
export function tweenValue(from: number, to: number, progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  const eased = 1 - Math.pow(1 - p, 3);
  return Math.round(from + (to - from) * eased);
}
