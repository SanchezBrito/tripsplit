/** Offset between 'A' (65) and the Unicode "regional indicator symbol letter A" (U+1F1E6). */
const REGIONAL_INDICATOR_OFFSET = 0x1f1e6 - 65;

/**
 * Turns an ISO 3166-1 alpha-2 code into its flag emoji: 'PT' -> 🇵🇹.
 * A flag emoji is just two "regional indicator" letters next to each other.
 * Returns null for anything that is not two letters A-Z.
 */
export function countryCodeToFlag(code: string): string | null {
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return null;
  return String.fromCodePoint(
    ...[...upper].map((char) => char.charCodeAt(0) + REGIONAL_INDICATOR_OFFSET),
  );
}
