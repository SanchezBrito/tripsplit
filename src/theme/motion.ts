/** Shared timings so every animation in the app feels related. */
export const motion = {
  duration: {
    fast: 150, // press, toggle
    base: 250, // enter / exit of elements
    slow: 400, // sheets, screens
    flight: 1200, // globe rotation to a destination
    ceremony: 7000, // longest wait for the globe before the stamp shows anyway
  },
  spring: {
    /** Snappy feedback for presses. */
    press: { damping: 18, stiffness: 320, mass: 0.6 },
    /** Softer settle for things entering the screen. */
    gentle: { damping: 20, stiffness: 160 },
    /** A passport stamp hitting the page: fast, with a small bounce. */
    stamp: { damping: 11, stiffness: 260, mass: 0.8 },
  },
  pressScale: 0.96,
  /** Delay between items when a list animates in. */
  stagger: 60,
} as const;
