// A code window laid out like Microsoft’s own: tabs and Run on top, numbered lines, then Results and a status line.
import { esc } from "../lib/html.ts";

export interface Editor {
  lang: "sql" | "dax";
  /** What a screen reader calls it. */
  name: string;
  /** The row of tabs and buttons, already drawn. */
  tools: string;
  /** Coloured code. */
  code: string;
  columns: string[];
  /** `mine` marks the visitor’s own row, and `moved` only its last cell. */
  rows: { cells: (string | number)[]; mine?: boolean; moved?: boolean }[];
  /** Columns that hold numbers, so they line up on the right. */
  numbers?: number[];
  empty: string;
  status: string;
}

/** Each line on its own, so a stylesheet can number them. */
const numbered = (code: string): string => code.split("\n").map((l) => `<span class="ln">${l || " "}</span>`).join("\n");

export function editor(e: Editor): string {
  const right = (i: number): string => (e.numbers?.includes(i) ? ' class="n"' : "");
  const head = e.columns.map((c, i) => `<th scope="col"${right(i)}>${esc(c)}</th>`).join("");
  const body = e.rows.map((r, n) => `<tr data-k="${n}"${r.mine ? ' class="mine"' : r.moved ? ' class="moved"' : ""}>${r.cells.map((c, i) => `<td${right(i)}>${esc(c)}</td>`).join("")}</tr>`).join("");
  return (
    `<section class="ed" data-k="ed-${e.lang}" aria-label="${esc(e.name)}"><div class="ed__bar">${e.tools}</div>` +
    `<div class="ed__body"><pre class="ms ms--${e.lang}" data-k="code-${esc(e.name)}" tabindex="0" aria-label="${esc(e.name)}, code"><code>${numbered(e.code)}</code></pre>` +
    `<div class="ed__out"><p class="ed__tab">Results</p><div class="ed__grid" tabindex="0" role="region" aria-label="Results"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>${e.rows.length ? "" : `<p class="ed__none">${e.empty}</p>`}</div>` +
    `<p class="ed__status" role="status">${e.status}</p></div></div></section>`
  );
}
