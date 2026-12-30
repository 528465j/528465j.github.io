// The semantic model, drawn from its own definitions: what filters what, and what each chart reads.
import { esc, num, patch } from "../lib/html.ts";
import { daxHtml } from "../lib/microsoft.ts";
import { CHARTS, chartOf } from "./charts.ts";
import { MONTHS, STARS, SURVEYS, TEAM, YEAR, quarterOf, staffId, type Survey } from "./data.ts";
import { whole } from "./beside.ts";
import type { State } from "./demo.ts";
import { JOINS, MEASURES, NAMES, TABLES, chain, written, type MeasureName, type Table } from "./measures.ts";
import { course, kindOf, monthsOf, path, read, score, spanName, tally } from "./model.ts";
import { MODEL, arrived, sentId } from "./sent.ts";

/** The measure on show: the one pressed, or the one behind the chart. */
export const measureOf = (s: State): MeasureName => (MEASURES[s.measure as MeasureName] ? (s.measure as MeasureName) : chartOf(s.chart).measure);
/** Each page keeps its own slicers, so the model follows the page its chart is on. */
export const monthsFor = (s: State): number[] => (chartOf(s.chart).page === 1 ? monthsOf(s.tq, s.tm) : monthsOf(s.q, s.m));

/** What a chart or a measure reads: its measures, their columns and the tables those sit in. */
export function reads(s: State): { measures: Set<string>; columns: Set<string>; tables: Set<string> } {
  const c = chartOf(s.chart);
  const alone = s.measure !== "";
  const roots = alone ? [measureOf(s)] : [c.measure, ...c.also];
  const measures = new Set(roots.flatMap(chain));
  const columns = new Set([...(alone ? [] : c.by), ...[...measures].flatMap((m) => MEASURES[m].columns)]);
  const tables = new Set([...columns].map((x) => x.slice(0, x.indexOf("["))));
  // Slicers always filter through the calendar and the people, once a survey is read.
  if (tables.has("Surveys")) for (const t of ["Calendar", "Consultants"]) tables.add(t);
  for (const j of JOINS) if (tables.has(j.one.split("[")[0]) && tables.has("Surveys")) columns.add(j.one).add(j.many);
  return { measures, columns, tables };
}

const DAYS = [31, 28, 31, 30, 31, 30];
/** How many rows of each table the slicers and the person picked leave in. */
export function left(s: State): Record<string, [number, number, string]> {
  const months = monthsFor(s);
  const who = s.who < 0 ? undefined : s.who;
  const sent = arrived(s);
  const days = months.reduce((n, m) => n + DAYS[m], 0);
  const stars = chartOf(s.chart).page === 2 && !s.measure ? 1 : STARS.length;
  return {
    Calendar: [days, DAYS.reduce((a, b) => a + b), "days"],
    Consultants: [who === undefined ? TEAM.length : 1, TEAM.length, "people"],
    Surveys: [tally(months, who, sent).n, SURVEYS.length + (sent ? 1 : 0), "surveys"],
    "Star targets": [stars, STARS.length, "ratings"],
    Refresh: [1, 1, "row"],
  };
}

const at = (chartNumber: number): string => `<span class="tag">${chartNumber}</span>`;
export const tags = (on: number, name: string): string =>
  `<div class="tags" role="group" aria-label="${name}">${CHARTS.map((c) => `<button type="button" class="tag" data-k="g${c.n}" aria-pressed="${c.n === on}" aria-label="Chart ${c.n}, ${esc(c.title)}" title="${esc(c.title)}" data-set="${patch({ chart: c.n, measure: "" })}">${c.n}</button>`).join("")}</div>`;

/** The page’s own slicers again, so the filter can be changed while looking at the model. */
export function filters(s: State): string {
  const trend = chartOf(s.chart).page === 1;
  const quarter = trend ? s.tq : s.q;
  const months = monthsFor(s);
  const month = months.length === 1 ? months[0] : -1;
  const inQuarter = [...MONTHS.keys()].filter((m) => !quarter || quarterOf(m) === quarter);
  const all = quarter ? `All of Q${quarter}` : "All months";
  return (
    `<label class="needs-js"><span>Month</span> <select data-k="mm" data-bind="${trend ? "tm" : "m"}"><option value="-1"${month < 0 ? " selected" : ""}>${all}</option>${inQuarter.map((m) => `<option value="${m}"${m === month ? " selected" : ""}>${MONTHS[m]}</option>`).join("")}</select></label>` +
    `<label class="needs-js"><span>Person</span> <select data-k="mw" data-bind="who"><option value="-1"${s.who < 0 ? " selected" : ""}>Everyone</option>${TEAM.map((t, w) => `<option value="${w}"${w === s.who ? " selected" : ""}>${t}</option>`).join("")}</select></label>`
  );
}

function card(t: Table, s: State, on: ReturnType<typeof reads>, join = ""): string {
  const [rows, all, unit] = left(s)[t.name];
  const lit = on.tables.has(t.name);
  const id = t.name.split(" ")[0].toLowerCase();
  const columns = t.columns
    .map((c) => {
      const path = `${t.name}[${c.name}]`;
      return `<li data-k="${esc(path)}"${on.columns.has(path) ? ' class="on"' : ""}>${dot(c.seen)}<span>${c.name}</span>${c.key ? "<small>key</small>" : ""}</li>`;
    })
    .join("");
  return (
    `<div class="look look--${id}" data-k="d-${id}"><section class="tbl${lit ? " on" : ""}" data-k="t-${id}"><h3>${t.name}</h3><ul>${columns}</ul>${rowsLeft(lit, rows, all, unit, t.row)}</section>${join}</div>`
  );
}
const dot = (seen?: boolean): string => `<i class="${seen ? "seen" : "made"}"></i>`;
const rowsLeft = (lit: boolean, rows: number, all: number, unit: string, row: string): string =>
  `<p>${lit && rows < all ? `<b>${num(rows)}</b> of ${num(all)} ${unit}` : row}<i style="--p:${lit ? ((100 * rows) / all).toFixed(1) : 0}%"></i></p>`;
/** One row above filters many below. */
const joint = (live: boolean): string => `<div class="join${live ? " on" : ""}" data-k="join"><b>1</b><b>*</b></div>`;

/** The surveys the filters leave in, the newest first. */
function newest(s: State, most: number): Survey[] {
  const months = monthsFor(s);
  const sent = arrived(s);
  const mine = (x: Survey): boolean => months.includes(x.month) && (s.who < 0 || x.who === s.who);
  return [...SURVEYS.filter(mine), ...(sent && mine(sent) ? [sent] : [])].slice(-most).reverse();
}
/** The surveys as rows, so the filters can be seen at work. */
function facts(s: State, on: ReturnType<typeof reads>): string {
  const t = TABLES.find((x) => x.name === "Surveys")!;
  const lit = on.tables.has("Surveys");
  const [rows, all, unit] = left(s).Surveys;
  const cls = (name: string): string => (on.columns.has(`Surveys[${name}]`) ? ' class="on"' : "");
  const head = t.columns.map((c) => `<th scope="col"${cls(c.name)}>${dot(c.seen)}${c.name}</th>`).join("");
  const body = newest(s, 4)
    .map((x) => {
      const values = [x.id, `${+x.date.slice(8)} ${MONTHS[x.month].slice(0, 3)}`, staffId(x.who), String(x.score), kindOf(x.score)];
      return `<tr data-k="${x.id}"${x.id === sentId ? ' class="sent"' : ""}>${values.map((v, i) => `<td${cls(t.columns[i].name)}>${v}</td>`).join("")}</tr>`;
    })
    .join("");
  return (
    `<section class="tbl tbl--surveys${lit ? " on" : ""}" data-k="t-surveys"><h3>Surveys</h3><table><thead><tr>${head}</tr></thead><tbody>${body || '<tr data-k="none"><td colspan="5">No surveys left</td></tr>'}</tbody></table>` +
    `${rowsLeft(lit, rows, all, unit, t.row)}</section>`
  );
}

export function model(s: State): string {
  const on = reads(s);
  const table = (name: string, join = ""): string => card(TABLES.find((t) => t.name === name)!, s, on, join);
  const live = on.tables.has("Surveys");
  const open = measureOf(s);
  const list = NAMES.map((m) => {
    const cls = [on.measures.has(m) ? "on" : "", m === open ? "open" : ""].join(" ").trim();
    return `<button type="button" class="fx${cls ? ` ${cls}` : ""}" data-k="f-${esc(m)}" aria-pressed="${m === open}" data-set="${patch({ measure: m })}">${dot(MEASURES[m].seen)}${m}</button>`;
  }).join("");
  return (
    `<div class="tracer" data-k="tracer"><span>Trace a chart</span>${tags(s.measure ? 0 : s.chart, "Trace a chart")}${filters(s)}</div>` +
    `<div class="model" data-k="model"><div class="star" data-k="star">${table("Calendar", joint(live))}${table("Consultants", joint(live))}${table("Star targets")}${table("Refresh")}${facts(s, on)}</div>` +
    `<section class="tbl fxs on" data-k="fxs"><h3>Measures</h3><div>${list}</div></section></div>` +
    `<p class="key" data-k="key"><span>${dot(true)}Named on the real report</span><span>${dot()}Worked out from what the report does</span></p>`
  );
}

const minus = (n: number): string => String(n).replace("-", "−");
const one = (n: number): string => n.toFixed(1).replace("-", "−");

/** The measure worked out by hand, on the rows the filter leaves in. */
export function worked(name: MeasureName, s: State): string {
  const months = monthsFor(s);
  const who = s.who < 0 ? undefined : s.who;
  const sent = arrived(s);
  const t = tally(months, who, sent);
  const net = t.a - t.d;
  const v = score(t);
  const target = /(\d) stars$/.exec(name)?.[1];
  const count = (n: number): string => `<b>${num(n)}</b> ${n === 1 ? "row" : "rows"} left`;
  const need = (i: number): string => {
    const [stars, cut] = STARS[i];
    const gap = cut * t.n - 100 * net;
    if (!t.n) return "No surveys, so there is nothing to work out.";
    if (gap <= 0) return `${cut} × ${num(t.n)} − 100 × ${minus(net)} is under 0, so ${stars} stars is reached. <b>Blank</b>`;
    const exact = gap / (100 - cut);
    const answer = Number.isInteger(exact) ? `<b>${exact}</b>` : `${one(exact)}, rounded up to <b>${Math.ceil(exact)}</b>`;
    // The blocks are one for each person, so they add up to more than the store on its own would need.
    return `(${cut} × ${num(t.n)} − 100 × ${minus(net)}) ÷ (100 − ${cut}) = ${answer}${who === undefined ? " for the store as a whole. The chart does this for each person." : ""}`;
  };
  switch (name) {
    case "Volume":
      return count(t.n);
    case "Number of Advocates":
      return `${count(t.a)}, with an answer of 9 or 10`;
    case "Number of Passives":
      return `${count(t.p)}, with an answer of 7 or 8`;
    case "Number of Detractors":
      return `${count(t.d)}, with an answer of 0 to 6`;
    case "Score":
    case "Score (%)":
      return v === null ? `No surveys, so the score is ${name === "Score" ? "blank" : "0"}.` : `100 × (${num(t.a)} − ${num(t.d)}) ÷ ${num(t.n)} = <b>${whole(v)}</b>`;
    case "Stars": {
      const n = v === null ? 0 : read(months, s.who < 0 ? 0 : s.who, sent).stars;
      const reached = who === undefined ? STARS.reduce((best, [stars, cut]) => ((v ?? 0) >= cut ? stars : best), 0) : n;
      return reached ? `${whole(v ?? 0)} has passed ${STARS[reached - 3][1]}, so <b>${reached} stars</b>` : `${whole(v ?? 0)} is under ${STARS[0][1]}, so <b>under 3 stars</b>`;
    }
    case "Store Average Score": {
      const all = tally(months, undefined, sent);
      return `100 × (${num(all.a)} − ${num(all.d)}) ÷ ${num(all.n)} = <b>${whole(score(all)!)}</b>, whoever is picked`;
    }
    case "Trend": {
      const at = (m: number): number | null => score(tally([m], who, sent));
      const [first, last] = [at(months[0]), at(months.at(-1)!)];
      const say = (x: number | null): string => (x === null ? "blank" : whole(x));
      return months.length < 2 ? "Choose more than one month to see a trend." : `${MONTHS[months.at(-1)!]} ${say(last)}, less ${MONTHS[months[0]]} ${say(first)} = <b>${minus(Math.round((last ?? 0) - (first ?? 0)))}</b>`;
    }
    case "Avg Score":
    case "Volatility": {
      const line = path(months, who, sent).map(([, x]) => x);
      const c = who === undefined ? null : course(months, who, sent);
      const mean = c ? c.average : line.reduce((a, b) => a + b, 0) / line.length;
      const said = line.map(whole).join(", ");
      if (!line.length || mean === null) return "No surveys, so it is blank.";
      if (name === "Avg Score") return `The average of ${said} = <b>${one(mean)}</b>`;
      const swing = c ? c.swing : line.length < 3 ? null : Math.sqrt(line.reduce((a, b) => a + (b - mean) ** 2, 0) / line.length);
      return swing === null ? `${line.length === 1 ? "One month" : `${line.length} months`} so far. It stays <b>blank</b> until there are three.` : `${said} sit about <b>${one(swing)}</b> points from their average of ${one(mean)}`;
    }
    case "Advocates required":
      return "It takes the target from whichever star rating calls it. The three measures below each pass one in.";
    case "Last Refresh":
      return `<b>30 June ${YEAR}</b>, on this made-up data`;
    default:
      return target ? need(+target - 3) : "";
  }
}

/** A measure that only wraps another says little on its own, so the one it calls follows it. */
function code(name: MeasureName): string {
  const { dax, uses } = MEASURES[name];
  const inner = uses.length === 1 && !dax.startsWith("VAR") ? `<span class="also">\n\n${daxHtml(written(uses[0] as MeasureName))}</span>` : "";
  return daxHtml(written(name)) + inner;
}

/** Which charts a measure ends up in. */
const feeds = (name: MeasureName): number[] => CHARTS.filter((c) => [c.measure, ...c.also].some((m) => chain(m).includes(name))).map((c) => c.n);

export function modelSide(s: State): string {
  const name = measureOf(s);
  const m = MEASURES[name];
  const to = feeds(name);
  // The report shows only the result of these, so how they are worked out is said of this copy alone
  const note = !m.guess ? m.note : m.note ? `In this copy: ${m.note[0].toLowerCase()}${m.note.slice(1)}` : "The code is this copy’s own.";
  const now = `${spanName(monthsFor(s))}, ${s.who < 0 ? "everyone" : TEAM[s.who]}`;
  return (
    `<h3 data-k="h">${name}</h3>` +
    `<p data-k="to" class="feeds">${to.length ? `In ${to.length === 1 ? "chart" : "charts"} ${to.map(at).join(" ")}` : "In the box at the top of every page"}</p>` +
    (note ? `<p data-k="note">${note}</p>` : "") +
    `<pre class="ms ms--dax" data-k="dax" tabindex="0" aria-label="${esc(name)} in DAX"><code>${code(name)}</code></pre>` +
    `<p data-k="sum" class="worked"><small>${now}</small>${worked(name, s)}</p>` +
    `<a class="btn btn--small" data-k="go-code" data-go="flow" href="#flow" data-set="${patch({ stop: MODEL, fault: "" })}">All its code</a>`
  );
}
