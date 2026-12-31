// The semantic model, drawn as a bus: five shared tables across the top, and the three tables of figures below them, with
// each key under the table that filters it. The same place shows the twelve tables of the 2024 file.
import { esc, num, patch } from "../lib/html.ts";
import { daxHtml } from "../lib/microsoft.ts";
import { pick, sexPick, yearsPick } from "./beside.ts";
import { CHARTS } from "./charts.ts";
import { MODEL, contextOf, feeds, filterOf, measureOf, passes, reads, rowsOf, valueHere, worked } from "./context.ts";
import { PLACES } from "./data.ts";
import type { State } from "./demo.ts";
import { FOLDERS, MEASURES, NAMES, written, type MeasureName } from "./measures.ts";
import { FACTS, FILE_2024, MET, SHARED, at, inFilter, keyOf, type Column, type Table, type Value } from "./tables.ts";
import { shownAs } from "./values.ts";

const CHECKS = FOLDERS.length - 1;
const inFolder = (folder: number): MeasureName[] => NAMES.filter((m) => MEASURES[m].folder === folder);

export const tags = (on: number, name: string): string =>
  `<div class="tags" role="group" aria-label="${name}">${CHARTS.map((c) => `<button type="button" class="tag" data-k="g${c.n}" aria-pressed="${c.n === on}" aria-label="Chart ${c.n}, ${esc(c.title)}" title="${esc(c.title)}" data-set="${patch({ chart: c.n, measure: "", ...(c.page === null ? {} : { page: c.page }) })}">${c.n}</button>`).join("")}</div>`;
/** The report’s own choices again, so a filter can be changed while looking at the model. */
export const picks = (s: State): string => pick("place", "Place", PLACES.map(({ short }, i) => [i, short]), s.place) + (s.page === 0 ? yearsPick(s) : s.page === 2 ? sexPick(s) : "");

/** Power BI’s model view marks a key column with a small key too. */
const KEY = `<svg class="keyed" viewBox="0 0 17 12" role="img" aria-label="key"><circle cx="4.5" cy="6" r="3.3"/><path d="M7.8 6h8.2M12.6 6v3.2M15.2 6v2.4"/></svg>`;
const dot = (seen?: boolean): string => `<i class="${seen ? "seen" : "made"}"></i>`;
const idOf = (t: Table): string => t.name.split(" ")[0].toLowerCase();
/** Rates and years were published to one decimal. Counts and the survey on prejudice were published whole. */
const show = (v: Value, c: Column, r: Value[]): string => (v === null ? "" : typeof v === "number" && !c.name.endsWith("ID") && c.name !== "Deaths" && !(r[3] === MET && c.name !== "Thousands") ? v.toFixed(1) : String(v));

interface Look {
  s: State;
  on: ReturnType<typeof reads>;
  filter: ReturnType<typeof filterOf>;
}

/** One shared table: its columns, and how much of it the filter leaves in. */
function shared(t: Table, { on, filter }: Look): string {
  const lit = on.tables.has(t.name);
  const columns = t.columns.map((c) => `<li data-k="${esc(c.name)}"${on.columns.has(`${t.name}[${c.name}]`) ? ' class="on"' : ""}>${dot(c.old)}<span>${c.name}</span>${c.key ? KEY : ""}</li>`).join("");
  const [left, all] = [inFilter(t, filter).length, t.rows.length];
  const size = lit && left < all ? `<b>${left}</b> of ${all} rows` : `${all} rows`;
  return `<section class="tbl${lit ? " on" : ""}" data-k="t-${idOf(t)}"><h3>${t.name}</h3><ul>${columns}</ul><p>${size}<i style="--p:${lit ? ((100 * left) / all).toFixed(1) : 0}%"></i></p></section>`;
}

/** One table of figures: every key stands under the table it comes from, and its measures follow. */
function facts(t: Table, folder: number, { s, on, filter }: Look): string {
  const lit = on.tables.has(t.name);
  const rows = lit ? rowsOf(t, filter, s) : t.rows;
  const keys = SHARED.map((d) => at(t, keyOf(d)));
  const values = t.columns.map((_, i) => i).filter((i) => !keys.includes(i));
  const cls = (i: number, more = ""): string => {
    const list = [on.columns.has(`${t.name}[${t.columns[i].name}]`) && lit ? "on" : "", more].filter(Boolean).join(" ");
    return list ? ` class="${list}"` : "";
  };
  // A line that only passes by is lit when a table further down is
  const past = SHARED.map((d) => FACTS.slice(folder + 1).some((f) => at(f, keyOf(d)) >= 0) && `<td class="past${FACTS.slice(folder + 1).some((f) => at(f, keyOf(d)) >= 0 && on.tables.has(f.name)) ? " lit" : ""}"></td>`);
  const blank = (k: number): string => past[k] || "<td></td>";
  const head = keys.map((i, k) => (i < 0 ? blank(k) : `<th scope="col"${cls(i)}>${dot(t.columns[i].old)}${t.columns[i].name}</th>`)).join("") + values.map((i) => `<th scope="col"${cls(i, "v")}>${dot(t.columns[i].old)}<span>${t.columns[i].name}</span></th>`).join("");
  const body = rows
    .slice(0, 2)
    .map((r, n) => `<tr data-k="${n}">${keys.map((i, k) => (i < 0 ? blank(k) : `<td${cls(i)}>${show(r[i], t.columns[i], r)}</td>`)).join("")}${values.map((i) => `<td${cls(i, "v")}>${show(r[i], t.columns[i], r)}</td>`).join("")}</tr>`)
    .join("");
  const from = SHARED.filter((_, i) => keys[i] >= 0).map((d) => d.name);
  const left = lit && rows.length < t.rows.length ? `<b>${num(rows.length)}</b> of ${num(t.rows.length)} rows` : `${num(t.rows.length)} rows`;
  const open = measureOf(s);
  const list = inFolder(folder)
    .map((m) => `<button type="button" class="fx${on.measures.has(m) ? " on" : ""}${m === open ? " open" : ""}" data-k="f-${esc(m)}" aria-pressed="${m === open}" data-set="${patch({ measure: m })}">${m}</button>`)
    .join("");
  return (
    `<section class="tbl bus__facts bus__facts--${idOf(t)}${lit ? " on" : ""}" data-k="t-${idOf(t)}"><h3><span>${t.name}</span><small>${t.row}</small><em>${left}</em></h3>` +
    `<table style="--n:${values.length}"><caption class="sr">Filtered by ${from.slice(0, -1).join(", ")} and ${from.at(-1)}: one row there to many here</caption><thead><tr>${head}</tr></thead><tbody>${body || '<tr data-k="none"><td colspan="6">No rows left</td></tr>'}</tbody></table>` +
    `<p class="bus__by" aria-hidden="true">${SHARED.filter((_, i) => keys[i] >= 0).map((d) => `<span>${d.name}${lit && filter[d.name] ? ` <b>${filter[d.name].length}</b> of ${d.rows.length}` : ""}</span>`).join("")}</p>` +
    `<div class="bus__fx" role="group" aria-label="${FOLDERS[folder]} measures">${list}</div></section>`
  );
}

/** The lines above one table of figures. A line that a table doesn’t need passes behind it to the next. */
function wires(row: number, { on }: Look): string {
  const uses = (d: Table, f: Table): boolean => at(f, keyOf(d)) >= 0;
  const cells = SHARED.map((d) => {
    const below = FACTS.slice(row).filter((f) => uses(d, f));
    if (!below.length) return "<span></span>";
    const lit = below.some((f) => on.tables.has(f.name));
    const lands = uses(d, FACTS[row]);
    return `<span class="wire${lit ? " on" : ""}${lands ? "" : " past"}">${row ? "" : "<b>1</b>"}${lands ? "<b>*</b>" : ""}</span>`;
  }).join("");
  return `<div class="wires" data-k="w${row}" aria-hidden="true">${cells}</div>`;
}

/** Four measures that should come to nothing, or agree with someone else’s answer. */
function checksPanel({ s, on }: Look): string {
  const open = measureOf(s);
  const list = inFolder(CHECKS)
    .map((m) => {
      const good = passes(m, s);
      return `<button type="button" class="fx${on.measures.has(m) ? " on" : ""}${m === open ? " open" : ""}" data-k="f-${esc(m)}" aria-pressed="${m === open}" data-set="${patch({ measure: m })}"><span>${m}</span><b>${shownAs(m, valueHere(m, s))}</b><i class="${good ? "good" : "bad"}" role="img" aria-label="${good ? "passes" : "fails"}"></i></button>`;
    })
    .join("");
  return `<section class="tbl on bus__checks" data-k="checks"><h3>Checks</h3><div>${list}</div></section>`;
}

/** The twelve tables of the 2024 file, each behind one chart. */
function file(s: State): string {
  const cards = FILE_2024.map((t) => {
    const on = t.chart === s.chart;
    const own = [t.time, t.place].filter(Boolean).map((c) => `<li>${dot(true)}<span>${c}</span></li>`).join("");
    return `<section class="tbl${on ? " on" : ""}" data-k="o-${esc(t.name)}"><h3>${t.name}</h3><ul>${own}</ul><p>${t.rows} rows${t.chart ? `<span class="tag">${t.chart}</span>` : ""}</p></section>`;
  }).join("");
  return `<div class="old" data-k="old">${cards}</div>`;
}

export function model(s: State): string {
  const look: Look = { s, on: reads(s), filter: filterOf(s) };
  const bus = SHARED.map((t) => shared(t, look)).join("") + checksPanel(look);
  return (
    `<div class="tracer tracer--sales" data-k="tracer"><span>Trace a chart</span>${tags(s.measure ? 0 : s.chart, "Trace a chart")}${s.file ? "" : picks(s)}</div>` +
    (s.file
      ? file(s)
      : `<div class="bus" data-k="bus"><div class="bus__top" data-k="top">${bus}</div>${FACTS.map((t, i) => wires(i, look) + facts(t, i, look)).join("")}</div>`) +
    `<p class="key" data-k="key">${s.file ? "" : `<span>${dot(true)}In the 2024 file</span><span>${dot()}Added for this page</span>`}<button type="button" class="undo needs-js" data-k="file" data-set="${patch({ file: !s.file })}">${s.file ? "Back to the star schema" : "See the 2024 file’s tables"}</button></p>`
  );
}

/** Which names the 2024 tables gave to time and to place. */
const named = (key: "time" | "place"): string[] => [...new Set(FILE_2024.map((t) => t[key]).filter(Boolean) as string[])];
function fileSide(s: State): string {
  const t = FILE_2024.find((x) => x.chart === s.chart);
  const [time, place] = [named("time"), named("place")];
  const and = (list: string[]): string => `${list.slice(0, -1).map((n) => `“${n}”`).join(", ")} and “${list.at(-1)}”`;
  return (
    `<h3 data-k="h">From twelve tables to one model</h3>` +
    `<p data-k="p0">In 2024 each chart had a table of its own, loaded from a CSV file. Between them, time is called ${and(time)}, and a state is ${and(place)}.</p>` +
    `<p data-k="p1">${t ? `Chart ${s.chart} read <b>${t.name}</b>. Its figures are now rows of <b>${t.now}</b>.` : "The key numbers are new, so no table of 2024 stands behind them."} The five shared tables give every chart one name for time and one for place, so one choice reaches all of them.</p>` +
    `<button type="button" class="btn btn--main" data-k="b-star" data-set="${patch({ file: false })}">See the star schema</button>`
  );
}

export function modelSide(s: State): string {
  if (s.file) return fileSide(s);
  const name = measureOf(s);
  const code = written(name);
  const to = feeds(name);
  const { folder, note } = MEASURES[name];
  return (
    `<h3 data-k="h">${name}</h3>` +
    `<p data-k="to" class="feeds">${to.length ? `In ${to.length === 1 ? "chart" : "charts"} ${to.map((n) => `<span class="tag">${n}</span>`).join(" ")}` : folder === CHECKS ? "A check. It should pass before anything is published." : ""}</p>` +
    `<p data-k="note">${note}</p>` +
    `<pre class="ms ms--dax" data-k="dax" style="--wide:${Math.max(...code.split("\n").map((l) => l.length))}" tabindex="0" aria-label="${esc(name)} in DAX"><code>${daxHtml(code)}</code></pre>` +
    `<p data-k="sum" class="worked"><small>${contextOf(name, s)}</small>${worked(name, s)}</p>` +
    (to.length ? `<a class="btn btn--small" data-k="go-code" data-go="flow" href="#flow" data-set="${patch({ stop: MODEL, fault: "", chart: to.includes(s.chart) ? s.chart : to[0] })}">All its code</a>` : "")
  );
}
