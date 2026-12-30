// A small seeded random generator (mulberry32). The staged screenshot
// scenes and the ice texture use fixed seeds so they render the same way
// every time; live play seeds from the clock.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

// A roughly bell-shaped error, for the AI skip's aim and weight mistakes.
export function gauss(rng) {
  return (rng() + rng() + rng() - 1.5) / 1.5;
}
