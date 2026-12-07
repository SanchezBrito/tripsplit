export const motion = {
  duration: {
    fast: 150,
    base: 250,
    slow: 400,
    flight: 1200,
    ceremony: 7000,
  },
  spring: {
    press: { damping: 18, stiffness: 320, mass: 0.6 },
    gentle: { damping: 20, stiffness: 160 },
    stamp: { damping: 11, stiffness: 260, mass: 0.8 },
  },
  pressScale: 0.96,
  stagger: 60,
} as const;
