export type Random = () => number;

export interface RandomTools {
  /** A number in [0, 1). */
  random: Random;
  pick: <T>(items: readonly T[]) => T;
  /** True with the given probability, from 0 to 1. */
  checkIsChosen: (probability: number) => boolean;
  /** A string of random decimal digits. */
  digits: (length: number) => string;
}

// mulberry32: the same seed gives the same numbers on every run, so the demo
// data is the same each time.
export function createRandom(seed: number): Random {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRandomTools(seed: number): RandomTools {
  const random = createRandom(seed);

  const pick = <T>(items: readonly T[]): T => {
    const index = Math.floor(random() * items.length);

    return items[index];
  };
  const checkIsChosen = (probability: number) => random() < probability;
  const digits = (length: number) => {
    const values = Array.from({ length }, () => Math.floor(random() * 10));

    return values.join('');
  };

  return { random, pick, checkIsChosen, digits };
}
