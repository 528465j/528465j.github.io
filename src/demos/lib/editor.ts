// A code window laid out like Microsoft’s own: tabs and Run on top, numbered lines, a results grid, and a status line below.
import { esc, num } from "./html.ts";

export interface Editor {
  lang: "sql" | "dax";
  /** What a screen reader calls it. */
  name: string;
  /** The row of tabs and buttons, already drawn. */
  tools: string;
  /** Coloured code. */
  code: string;
  /** What heads the grid. “Results” is Microsoft’s word, so it is only for code that runs here. */
  heading: string;
  columns: string[];
  /** `mine` marks the visitor’s own row, and `moved` only its last cell. */
  rows: { cells: (string | number)[]; mine?: boolean; moved?: boolean }[];
  /** Number the rows, as Fabric’s grid does, starting from this one. The grid can be scrolled down to the row that matters. */
  counted?: number;
  /** Columns that line up on the right. */
  right?: number[];
  empty: string;
  status: string;
  /** What stands at the other end of the status line. */
  size?: string;
}

/** Each line on its own, so a stylesheet can number them. */
const numbered = (code: string): string => code.split("\n").map((l) => `<span class="ln">${l || " "}</span>`).join("\n");

/** One of the open queries, with a small sheet that says SQL. */
export const sheet = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 7V1.5h6l3 3V14.5h-1M9.5 1.5v3h3"/><path d="M3.4 9.8H1.2v1.9h2.2v1.9H1.2M5.2 9.8h2.4v3.8H5.2zM6.6 12.5l1.4 1.8M9.6 9.6v4h2"/></svg>`;
export const play = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.2v11.6L13.6 8z"/></svg>`;
const tick = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8"/><path d="M4.4 8.3l2.5 2.4 4.7-4.9"/></svg>`;

export function editor(e: Editor): string {
  const right = (i: number): string => (e.right?.includes(i) ? ' class="n"' : "");
  const head = (e.counted ? '<th scope="col" class="no"><span class="sr">Row</span></th>' : "") + e.columns.map((c, i) => `<th scope="col"${right(i)}>${esc(c)}</th>`).join("");
  const body = e.rows
    .map((r, n) => `<tr data-k="${n}"${r.mine ? ' class="mine"' : r.moved ? ' class="moved"' : ""}>${e.counted ? `<td class="no">${num(e.counted + n)}</td>` : ""}${r.cells.map((c, i) => `<td${right(i)}>${esc(c)}</td>`).join("")}</tr>`)
    .join("");
  return (
    `<section class="ed ed--${e.lang}" data-k="ed-${e.lang}" aria-label="${esc(e.name)}"><div class="ed__bar">${e.tools}</div>` +
    `<div class="ed__body"><pre class="ms ms--${e.lang}" data-k="code-${esc(e.name)}" tabindex="0" aria-label="${esc(e.name)}, code"><code>${numbered(e.code)}</code></pre>` +
    `<div class="ed__out"><p class="ed__tab">${e.heading}</p><div class="ed__grid" tabindex="0" role="region" aria-label="${e.heading}"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>${e.rows.length ? "" : `<p class="ed__none">${e.empty}</p>`}</div></div></div>` +
    // A tick at the start of the words becomes the round green one
    `<div class="ed__foot"><p class="ed__status" role="status">${e.status.replace(/^✓ /, tick)}</p>${e.size ? `<p data-k="size">${e.size}</p>` : ""}</div></section>`
  );
}
