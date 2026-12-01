/**
 * Money is always stored as integer minor units (cents) to avoid floating point errors.
 * e.g. 12.34 EUR -> 1234
 */
export function toMinorUnits(amount: number): number {
  return Math.round(amount * 100);
}
