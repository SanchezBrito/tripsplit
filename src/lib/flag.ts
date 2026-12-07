const REGIONAL_INDICATOR_OFFSET = 0x1f1e6 - 65;

export function countryCodeToFlag(code: string): string | null {
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return null;
  return String.fromCodePoint(
    ...[...upper].map((char) => char.charCodeAt(0) + REGIONAL_INDICATOR_OFFSET),
  );
}
