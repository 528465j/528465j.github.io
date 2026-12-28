// Small text helpers shared by every demo. They run in the build and in the browser.

export const esc = (text: unknown): string =>
  String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** 45819 becomes 45,819 */
export const num = (n: number): string => Math.round(n).toLocaleString("en-AU");

/** 0.504 becomes 50.4% */
export const pct = (x: number, digits = 1): string => (100 * x).toFixed(digits) + "%";

export const count = (n: number, one: string, many = one + "s"): string => `${num(n)} ${n === 1 ? one : many}`;

/** A change of state, ready to sit in a data-set attribute. */
export const patch = (change: object): string => esc(JSON.stringify(change));

/** A number in the rule sentence. Pressing it opens its working. */
export const chip = (key: string, text: string, open: string | null): string =>
  `<button type="button" class="chip" data-k="chip-${key}" data-set="${patch({ chip: key })}" aria-expanded="${open === key}" aria-controls="work-line">${esc(text)}</button>`;

/** Keeps a full stop or comma on the same line as the number before it. */
export const tie = (sentence: string): string => sentence.replace(/(<(button|b)\b[^>]*class="chip"[^>]*>[^<]*<\/\2>)([.,])/g, '<span class="tie">$1$3</span>');

/** A number in the sentence that has no working of its own. */
export const mark = (text: string): string => `<b class="chip">${esc(text)}</b>`;
