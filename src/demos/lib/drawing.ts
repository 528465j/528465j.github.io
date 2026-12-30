// Small sums that a drawn copy of a Power BI report needs, whichever report it is.

/** Where something sits on a page 1,920 units wide: left, top, width and height. */
export const at = (x: number, y: number, w: number, h: number): string => `--x:${x};--y:${y};--w:${w};--h:${h}`;

/** Labels down each side of the ring, pushed apart until none of them touch. */
export function spread(wanted: number[], gap: number, top: number, bottom: number): number[] {
  const y = [...wanted];
  for (let i = 0; i < y.length; i++) y[i] = Math.max(y[i], i ? y[i - 1] + gap : top);
  for (let i = y.length - 1; i >= 0; i--) y[i] = Math.min(y[i], i < y.length - 1 ? y[i + 1] - gap : bottom);
  return y;
}

/** A smooth line that never bulges past its points, the way Power BI draws one. */
export function smooth(points: [number, number][]): string {
  const n = points.length;
  if (n < 2) return n ? `M${points[0].map((v) => v.toFixed(1)).join(" ")}h0` : "";
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const lean = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === n - 1) return slope[n - 2];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 1; i < n; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const third = (x1 - x0) / 3;
    d += `C${(x0 + third).toFixed(1)} ${(y0 + lean[i - 1] * third).toFixed(1)} ${(x1 - third).toFixed(1)} ${(y1 - lean[i] * third).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}

/** Blocks as big as their numbers, kept as close to square as they go: left, top, width and height of each. The largest comes first. */
export function tiles(values: number[], w: number, h: number): [number, number, number, number][] {
  const add = (list: number[]): number => list.reduce((a, b) => a + b, 0);
  const areas = values.map((v) => (v * w * h) / add(values));
  const out: [number, number, number, number][] = [];
  let [x, y] = [0, 0];
  for (let i = 0; i < areas.length; ) {
    const [wide, high] = [w - x, h - y];
    const side = Math.min(wide, high);
    const worst = (n: number): number => {
      const strip = areas.slice(i, i + n);
      const deep = add(strip) / side;
      return Math.max(...strip.map((a) => Math.max(a / deep ** 2, deep ** 2 / a)));
    };
    let n = 1;
    while (i + n < areas.length && worst(n + 1) <= worst(n)) n++;
    const deep = add(areas.slice(i, i + n)) / side;
    let along = 0;
    for (const a of areas.slice(i, i + n)) {
      out.push(high <= wide ? [x, y + along, deep, a / deep] : [x + along, y, a / deep, deep]);
      along += a / deep;
    }
    if (high <= wide) x += deep;
    else y += deep;
    i += n;
  }
  return out;
}
