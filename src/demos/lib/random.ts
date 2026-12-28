// Repeatable made-up numbers. The same seed always gives the same data, so every figure on a page can be checked.

/** Numbers from 0 up to 1, in an order that the seed fixes. */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A count, such as sales in a day, that lands around its average. */
export function poisson(mean: number, r: () => number): number {
  if (mean > 40) {
    const u = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    return Math.max(0, Math.round(mean + u * Math.sqrt(mean)));
  }
  const limit = Math.exp(-mean);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= r();
  } while (p > limit);
  return k - 1;
}

/** A number from a bell curve. Twelve even draws add up to one. */
export function bell(r: () => number): number {
  let z = -6;
  for (let i = 0; i < 12; i++) z += r();
  return z;
}
/** The same list in another order. */
export function mix<T>(list: T[], r: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
