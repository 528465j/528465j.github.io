// A vector as a picture: a cell for each of its numbers.

const made = new WeakMap<ArrayLike<number>, string>();
/** 384 numbers as 24 cells across and 16 down. The further a number is above nought, the darker its cell, and below nought it is pale. */
export function grid(row: Int8Array, across = 24): string {
  if (made.has(row)) return made.get(row)!;
  const spread = Math.sqrt(row.reduce((n, x) => n + x * x, 0) / row.length);
  const levels: [string, (x: number) => boolean][] = [
    ["v4", (x) => x > 1.5 * spread],
    ["v3", (x) => x > 0.6 * spread && x <= 1.5 * spread],
    ["v2", (x) => x > -0.2 * spread && x <= 0.6 * spread],
    ["v1", (x) => x > -1 * spread && x <= -0.2 * spread],
  ];
  const paths = levels.map(([look, on]) => {
    let d = "";
    row.forEach((x, i) => on(x) && (d += `M${i % across} ${Math.floor(i / across)}h.88v.88h-.88z`));
    return `<path class="${look}" d="${d}"/>`;
  });
  const svg = `<svg class="grid" viewBox="0 0 ${across} ${row.length / across}" aria-hidden="true" focusable="false">${paths.join("")}</svg>`;
  made.set(row, svg);
  return svg;
}
