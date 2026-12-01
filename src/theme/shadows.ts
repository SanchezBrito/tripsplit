/**
 * No grey drop shadows in this design. Depth comes from glass borders,
 * and important things glow with city light.
 */
export const shadows = {
  glow: '0 0 24px rgba(255, 181, 71, 0.45)',
  glowTight: '0 0 10px rgba(255, 181, 71, 0.8)',
  atmosphere: '0 0 48px 6px rgba(123, 224, 195, 0.22)',
} as const;
