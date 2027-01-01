// The code section of a milestone page: language tabs, a query that runs here, and the checks.
import type { Mounted } from "./frame.ts";
import { checksHtml, type CheckSet } from "./checks.ts";
import { esc, num } from "./html.ts";
import type { BaseState } from "./types.ts";

export interface Table {
  name: string;
  /** Each column with its type, such as "sessions integer". */
  columns: string[];
  rows: (string | number | null)[][];
}
export type Answer = Record<string, string | number | null>;

export interface Lab<S extends BaseState = any> {
  tables: (state: S) => Table[];
  params: (state: S) => Record<string, string | number>;
  /** One line under the button: what the query reads. */
  about: (state: S) => string;
  /** Compares the query's rows with the demo. */
  agree: (rows: Answer[], state: S) => string;
}

let engine: Promise<any> | null = null;
/** SQLite, compiled for the browser. Loaded only when someone presses Run. */
const sqlite = () =>
  (engine ??= Promise.all([import("sql.js/dist/sql-wasm-browser.js"), import("sql.js/dist/sql-wasm-browser.wasm?url")]).then(([m, wasm]) =>
    (m as any).default({ locateFile: () => wasm.default, useOldExtensionFunctions: false }),
  ));

export async function answer(text: string, tables: Table[], params: Record<string, string | number> = {}): Promise<{ columns: string[]; rows: Answer[]; ms: number }> {
  const SQL = await sqlite();
  const db = new SQL.Database();
  try {
    // A name such as dbo.team_list needs its schema first.
    for (const schema of new Set(tables.flatMap((t) => (t.name.includes(".") ? [t.name.split(".")[0]] : [])))) db.run(`attach ':memory:' as ${schema}`);
    for (const t of tables) {
      db.run(`create table ${t.name} (${t.columns.join(", ")})`);
      const put = db.prepare(`insert into ${t.name} values (${t.columns.map(() => "?").join(",")})`);
      db.run("begin");
      for (const r of t.rows) put.run(r);
      db.run("commit");
      put.free();
    }
    const t0 = performance.now();
    const ask = db.prepare(text);
    // A changed query may no longer use every value, so bind only the ones it names.
    ask.bind(Object.fromEntries(Object.entries(params).filter(([k]) => text.includes(k))));
    const rows: Answer[] = [];
    while (ask.step()) rows.push(ask.getAsObject());
    const columns = ask.getColumnNames();
    ask.free();
    return { columns, rows, ms: performance.now() - t0 };
  } finally {
    db.close();
  }
}

const cell = (v: string | number | null): string => (typeof v === "number" ? (Number.isInteger(v) ? num(v) : v.toFixed(3)) : v === null ? "" : esc(v));

export function wireCode(root: HTMLElement, live: Mounted, lab?: Lab): void {
  const blocks = [...root.querySelectorAll<HTMLElement>("[data-lang]")];
  const tabs = [...root.querySelectorAll<HTMLButtonElement>("[data-tab]")];
  const show = (lang: string) => {
    for (const b of blocks) b.hidden = b.dataset.lang !== lang;
    for (const t of tabs) t.setAttribute("aria-pressed", String(t.dataset.tab === lang));
  };
  for (const t of tabs) t.addEventListener("click", () => show(t.dataset.tab!));
  if (tabs.length) show(tabs[0].dataset.tab!);

  const button = root.querySelector<HTMLButtonElement>("[data-run]");
  const out = root.querySelector<HTMLElement>("[data-ran]");
  const pre = button?.closest("[data-lang]")?.querySelector<HTMLElement>("pre");
  if (!lab || !button || !out || !pre) return;
  const first = pre.innerHTML;
  const original = pre.innerText;
  pre.contentEditable = "plaintext-only";
  pre.spellcheck = false;
  pre.setAttribute("role", "textbox");
  pre.setAttribute("aria-multiline", "true");
  pre.setAttribute("aria-label", "SQL. You can change it and run it.");
  const undo = root.querySelector<HTMLButtonElement>("[data-undo]");
  pre.addEventListener("input", () => undo && (undo.hidden = pre.innerText === original));
  undo?.addEventListener("click", () => {
    pre.innerHTML = first;
    undo.hidden = true;
  });
  button.addEventListener("click", async () => {
    button.disabled = true;
    out.innerHTML = "<p>Starting SQLite in your browser.</p>";
    try {
      const state = live.get();
      const { columns, rows, ms } = await answer(pre.innerText, lab.tables(state), lab.params(state));
      const some = rows.slice(0, 6);
      const numeric = columns.map((c) => typeof rows[0]?.[c] === "number");
      out.innerHTML =
        `<p><b>${lab.agree(rows, state)}</b> ${esc(lab.about(state))} The query took ${ms < 1 ? "under a millisecond" : `${ms.toFixed(0)} ms`}.</p>` +
        (rows.length
          ? `<div class="scroll" tabindex="0" role="region" aria-label="Rows returned"><table><thead><tr>${columns.map((c, i) => `<th scope="col"${numeric[i] ? ' class="n"' : ""}>${esc(c)}</th>`).join("")}</tr></thead>` +
            `<tbody>${some.map((r) => `<tr>${columns.map((c, i) => `<td${numeric[i] ? ' class="n"' : ""}>${cell(r[c])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` +
            (rows.length > some.length ? `<p class="note">The first ${some.length} of ${num(rows.length)} rows.</p>` : "")
          : "");
    } catch (e) {
      out.innerHTML = `<p><b>SQLite stopped.</b> ${esc((e as Error).message ?? e)}</p>`;
    }
    button.disabled = false;
  });
}

export function wireChecks(root: HTMLElement, set: CheckSet): void {
  const list = root.querySelector<HTMLElement>("[data-list]")!;
  const say = root.querySelector<HTMLElement>("[data-say]")!;
  const bug = root.querySelector<HTMLButtonElement>("[data-bug]")!;
  const run = () => {
    const t0 = performance.now();
    const planted = bug.getAttribute("aria-pressed") === "true";
    const result = set.run(planted);
    const ms = Math.max(1, Math.round(performance.now() - t0));
    list.innerHTML = checksHtml(result);
    say.textContent = `They just ran in your browser over ${set.over}, in ${ms < 1000 ? `${ms} milliseconds` : `${(ms / 1000).toFixed(1)} seconds`}.`;
  };
  bug.addEventListener("click", () => {
    bug.setAttribute("aria-pressed", String(bug.getAttribute("aria-pressed") !== "true"));
    run();
  });
  // Wait until the reader is close, so the first view of the page stays quick.
  const near = new IntersectionObserver((seen) => {
    if (!seen.some((s) => s.isIntersecting)) return;
    near.disconnect();
    run();
  });
  near.observe(root);
}
