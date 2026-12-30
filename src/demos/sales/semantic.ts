// The semantic model, drawn from its own definitions: what filters what, and what each chart reads.
import { esc, num, patch } from "../lib/html.ts";
import { daxHtml } from "../lib/microsoft.ts";
import { list, pick, productPick, storePick } from "./beside.ts";
import { CHARTS, chartOf } from "./charts.ts";
import { DAYS, JUNE, MONTHS, POINTS, PRODUCTS, SOLD, STARS, STORES, TARGETS, quarterOf, storeId } from "./data.ts";
import type { State } from "./demo.ts";
import { JOINS, MEASURES, NAMES, TABLES, chain, written, type MeasureName, type Table } from "./measures.ts";
import { cohort, monthsName, read, readAll, span, type Span } from "./model.ts";
import { timeOn } from "./report.ts";
import { MODEL, arrived } from "./sent.ts";
import { percent, valueOf } from "./values.ts";

/** The measure on show: the one pressed, or the one behind the chart. */
export const measureOf = (s: State): MeasureName => (MEASURES[s.measure as MeasureName] ? (s.measure as MeasureName) : chartOf(s.chart).measure);
/** Trend keeps its own slicers, so the model follows the page its chart is on. The star rating is on every page, so it follows the open one. */
const timeFor = (s: State): Span => timeOn(s, chartOf(s.chart).page ?? s.page);

const tableOf = (column: string): string => column.slice(0, column.indexOf("["));
/** What a chart or a measure reads: its measures, their columns and the tables those sit in. */
export function reads(s: State): { measures: Set<string>; columns: Set<string>; tables: Set<string> } {
  const c = chartOf(s.chart);
  const alone = s.measure !== "";
  const measures = new Set((alone ? [measureOf(s)] : [c.measure, ...c.also]).flatMap(chain));
  const columns = new Set([...(alone ? [] : c.by), ...[...measures].flatMap((m) => MEASURES[m].columns)]);
  const tables = new Set([...columns].map(tableOf));
  // The filters reach sales and targets through the tables they share.
  for (const j of JOINS)
    if (tables.has(tableOf(j.many))) {
      tables.add(tableOf(j.one));
      columns.add(j.one).add(j.many);
    }
  return { measures, columns, tables };
}

/** The stores and products that the filters leave in. Pressing Cohort (%) shows its own filter: every store of the same kind. */
const storesIn = (s: State): number[] => (s.measure === "Cohort (%)" ? cohort(s.store) : [s.store]);
const productsIn = (s: State): number[] => (s.product < 0 ? [...PRODUCTS.keys()] : [s.product]);

/** One row of the Sales table: what one store sold of one product in a day. A day without a sale has no row. */
interface Row {
  month: number;
  day: number;
  store: number;
  product: number;
  units: number;
  mine: boolean;
}
/** The newest day first, as Power BI would show it sorted by date. */
function* sales(s: State, time: Span, stores: number[], products: number[]): Generator<Row> {
  const sale = arrived(s);
  for (const month of [...time.months].reverse())
    for (let day = month === JUNE ? time.day : DAYS[month]; day; day--)
      for (const store of stores)
        for (const product of products) {
          const mine = !!sale && month === JUNE && day === time.day && sale.store === store && sale.product === product;
          const so = SOLD[store][product][month];
          const units = so[day] - so[day - 1] + (mine ? sale.units : 0);
          if (units) yield { month, day, store, product, units, mine };
        }
}
const everyStore = [...STORES.keys()];
const everyProduct = [...PRODUCTS.keys()];
const everyMonth = [...MONTHS.keys()];
const countOf = (rows: Generator<Row>): number => [...rows].length;

/** How many rows of each table the filters leave in. */
export function left(s: State): Record<string, [number, number, string]> {
  const time = timeFor(s);
  const [stores, products] = [storesIn(s), productsIn(s)];
  return {
    Calendar: [time.days, DAYS.reduce((a, b) => a + b), "days"],
    Stores: [stores.length, STORES.length, "stores"],
    Products: [products.length, PRODUCTS.length, "products"],
    Sales: [countOf(sales(s, time, stores, products)), countOf(sales(s, span(everyMonth, s.day), everyStore, everyProduct)), "rows"],
    Targets: [time.months.length * stores.length * products.length, MONTHS.length * STORES.length * PRODUCTS.length, "rows"],
    "Star ratings": [STARS.length, STARS.length, "ratings"],
  };
}

const tag = (n: number): string => `<span class="tag">${n}</span>`;
export const tags = (on: number, name: string): string =>
  `<div class="tags" role="group" aria-label="${name}">${CHARTS.map((c) => `<button type="button" class="tag" data-k="g${c.n}" aria-pressed="${c.n === on}" aria-label="Chart ${c.n}, ${esc(c.title)}" title="${esc(c.title)}" data-set="${patch({ chart: c.n, measure: "" })}">${c.n}</button>`).join("")}</div>`;

/** The page’s own slicers again, so the filter can be changed while looking at the model. */
function filters(s: State): string {
  const trend = chartOf(s.chart).page === 2 || (chartOf(s.chart).page === null && s.page === 2);
  const quarter = trend ? s.tq : s.q;
  const time = timeFor(s);
  const month = time.months.length === 1 ? time.months[0] : -1;
  const inQuarter = everyMonth.filter((m) => !quarter || quarterOf(m) === quarter);
  return pick(trend ? "tm" : "m", "Month", [[-1, quarter ? `All of Q${quarter}` : "All months"], ...inQuarter.map((m): [number, string] => [m, MONTHS[m]])], month) + storePick(s) + productPick(s);
}

/** Power BI’s model view marks a key column with a small key too. */
const KEY = `<svg class="keyed" viewBox="0 0 17 12" role="img" aria-label="key"><circle cx="4.5" cy="6" r="3.3"/><path d="M7.8 6h8.2M12.6 6v3.2M15.2 6v2.4"/></svg>`;
const dot = (seen?: boolean): string => `<i class="${seen ? "seen" : "made"}"></i>`;
const rowsLeft = (lit: boolean, [rows, all, unit]: [number, number, string], row: string): string =>
  `<p>${lit && rows < all ? `<b>${num(rows)}</b> of ${num(all)} ${unit}` : row}<i style="--p:${lit ? ((100 * rows) / all).toFixed(1) : 0}%"></i></p>`;
const idOf = (t: Table): string => t.name.split(" ")[0].toLowerCase();

/** One of the shared tables, with a line up to Sales and a line down to Targets. */
function card(t: Table, s: State, on: ReturnType<typeof reads>, rows: ReturnType<typeof left>): string {
  const lit = on.tables.has(t.name);
  const columns = t.columns
    .map((c) => {
      const path = `${t.name}[${c.name}]`;
      return `<li data-k="${esc(path)}"${on.columns.has(path) ? ' class="on"' : ""}>${dot(c.seen)}<span>${c.name}</span>${c.key ? KEY : ""}</li>`;
    })
    .join("");
  const joined = JOINS.some((j) => tableOf(j.one) === t.name);
  const line = (fact: string, up: boolean): string => (joined ? `<div class="join${up ? " join--up" : ""}${on.tables.has(fact) ? " on" : ""}" data-k="j-${fact}"><b>${up ? "*" : "1"}</b><b>${up ? "1" : "*"}</b></div>` : "");
  const id = idOf(t);
  return `<div class="look look--${id}" data-k="d-${id}">${line("Sales", true)}<section class="tbl${lit ? " on" : ""}" data-k="t-${id}"><h3>${t.name}</h3><ul>${columns}</ul>${rowsLeft(lit, rows[t.name], t.row)}</section>${line("Targets", false)}</div>`;
}

const day = (month: number, d: number): string => `${d} ${MONTHS[month].slice(0, 3)}`;
/** Sales or targets as rows, so the filters can be seen at work. */
function facts(t: Table, s: State, on: ReturnType<typeof reads>, rows: ReturnType<typeof left>, body: { cells: (string | number)[]; mine?: boolean }[]): string {
  const lit = on.tables.has(t.name);
  const cls = (name: string): string => (on.columns.has(`${t.name}[${name}]`) ? ' class="on"' : "");
  const head = t.columns.map((c) => `<th scope="col"${cls(c.name)}>${dot(c.seen)}${c.name}</th>`).join("");
  const lines = body.map((r, i) => `<tr data-k="${i}"${r.mine ? ' class="sent"' : ""}>${r.cells.map((v, k) => `<td${cls(t.columns[k].name)}>${v}</td>`).join("")}</tr>`).join("");
  return (
    `<section class="tbl tbl--fact tbl--${idOf(t)}${lit ? " on" : ""}" data-k="t-${idOf(t)}"><h3>${t.name}</h3><table><thead><tr>${head}</tr></thead><tbody>${lines || '<tr data-k="none"><td colspan="4">No rows left</td></tr>'}</tbody></table>` +
    `${rowsLeft(lit, rows[t.name], t.row)}</section>`
  );
}
const SHOWN = 3;
function newest(s: State): { cells: (string | number)[]; mine: boolean }[] {
  const out = [];
  for (const r of sales(s, timeFor(s), storesIn(s), productsIn(s))) {
    out.push({ cells: [day(r.month, r.day), storeId(r.store), PRODUCTS[r.product], r.units], mine: r.mine });
    if (out.length === SHOWN) break;
  }
  return out;
}
const asked = (s: State): { cells: (string | number)[] }[] =>
  [...timeFor(s).months]
    .reverse()
    .flatMap((m) => storesIn(s).flatMap((store) => productsIn(s).map((p) => ({ cells: [day(m, 1), storeId(store), PRODUCTS[p], TARGETS[store][p][m]] }))))
    .slice(0, SHOWN);

export function model(s: State): string {
  const on = reads(s);
  const rows = left(s);
  const table = (name: string): Table => TABLES.find((t) => t.name === name)!;
  const open = measureOf(s);
  const measures = NAMES.map((m) => {
    const cls = [on.measures.has(m) ? "on" : "", m === open ? "open" : ""].join(" ").trim();
    return `<button type="button" class="fx${cls ? ` ${cls}` : ""}" data-k="f-${esc(m)}" aria-pressed="${m === open}" data-set="${patch({ measure: m })}">${dot(MEASURES[m].seen)}${m}</button>`;
  }).join("");
  return (
    `<div class="tracer tracer--sales" data-k="tracer"><span>Trace a chart</span>${tags(s.measure ? 0 : s.chart, "Trace a chart")}${filters(s)}</div>` +
    `<div class="model model--sales" data-k="model"><div class="star star--two" data-k="star">${facts(table("Sales"), s, on, rows, newest(s))}` +
    `${["Calendar", "Stores", "Products", "Star ratings"].map((name) => card(table(name), s, on, rows)).join("")}${facts(table("Targets"), s, on, rows, asked(s))}</div>` +
    `<section class="tbl fxs on" data-k="fxs"><h3>Measures</h3><div>${measures}</div></section></div>` +
    `<p class="key" data-k="key"><span>${dot(true)}Named on the real report</span><span>${dot()}Worked out from what the report does</span></p>`
  );
}

/** The measure worked out by hand, on the rows the filter leaves in. */
export function worked(name: MeasureName, s: State): string {
  const time = timeFor(s);
  const sale = arrived(s);
  const one = s.product >= 0;
  const value = (m: MeasureName): number | null => valueOf(m, s.store, one ? s.product : undefined, time, sale);
  const [actual, target] = [value("Actual")!, value("Target")!];
  // The charts work each product out on its own, so these say so when no product is picked.
  const end = one ? "" : " for all eight together. The chart does this for each product.";
  const need = value("Required Run Rate");
  switch (name) {
    case "Actual":
      return `<b>${num(actual)}</b> units, on ${num(left(s).Sales[0])} rows`;
    case "Target":
      return one && time.months.length > 1 ? `${time.months.map((m) => TARGETS[s.store][s.product][m]).join(" + ")} = <b>${num(target)}</b> units` : `<b>${num(target)}</b> units, on ${left(s).Targets[0] === 1 ? "one row" : `${left(s).Targets[0]} rows`}`;
    case "Target Achievement (%)":
      return `${num(actual)} ÷ ${num(target)} = <b>${percent(value(name)!)}</b>${end}`;
    case "Cohort (%)":
      return `${list(cohort(s.store).map((x) => STORES[x]))}, added together, are at <b>${percent(value(name)!)}</b>${end}`;
    case "Points achieved": {
      if (one) return `${percent(actual / target)} is ${actual >= target ? `100% or more, so <b>${POINTS[s.product]} points</b>` : "under 100%, so there are no points yet. <b>Blank</b>"}`;
      const given = readAll(s.store, time, sale).filter((r) => r.reached).map((r) => POINTS[r.product]);
      return given.length ? `${given.join(" + ")} = <b>${value(name)} points</b>` : "No target is reached yet, so it is <b>blank</b>.";
    }
    case "Star rating": {
      const points = valueOf("Points achieved", s.store, undefined, time, sale) ?? 0;
      const stars = valueOf(name, s.store, undefined, time, sale) ?? 0;
      const next = STARS.find(([, cut]) => cut > points);
      return `${points} points for the whole store${stars ? `, past the ${STARS[stars - 1][1]} that ${stars === 1 ? "1 star takes" : `${stars} stars take`}` : ""}: <b>${stars ? `${stars} ${stars === 1 ? "star" : "stars"}` : "no stars"}</b>.${next ? ` The next one takes ${next[1]}.` : ""}`;
    }
    case "Days in period":
      return time.months.length > 1 ? `${time.months.map((m) => DAYS[m]).join(" + ")} = <b>${time.days}</b>` : `${MONTHS[time.months[0]]} has <b>${time.days}</b>`;
    case "Days gone":
      return time.months.includes(JUNE) ? `The last sale is on ${s.day} June, so <b>${time.gone}</b> of ${time.days}` : `Every day is over, so <b>${time.gone}</b> of ${time.days}`;
    case "Days left":
      return `${time.days} − ${time.gone} = <b>${time.left}</b>`;
    case "Current Run Rate":
      return `${num(actual)} ÷ ${time.gone} = <b>${value(name)!.toFixed(1)}</b> a day${end}`;
    case "Required Run Rate":
      if (need === null) return `${num(actual)} is ${actual > target ? "past" : "exactly"} ${num(target)}, so nothing more is needed. <b>Blank</b>`;
      return `(${num(target)} − ${num(actual)}) ÷ ${Math.max(time.left, 1)} = <b>${need.toFixed(1)}</b> a day${time.left ? end : ". No days are left, so all of them are due at once."}`;
    case "Projection":
      return `${num(actual)} ÷ ${time.gone} × ${time.days} = <b>${value(name)!.toFixed(1)}</b>${end}`;
    default:
      return `${value("Projection")!.toFixed(1)} ÷ ${num(target)} = <b>${percent(value(name)!)}</b>${end}`;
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
  const now = `${STORES[s.store]}, ${monthsName(timeFor(s).months)}, ${s.product < 0 ? "all eight products" : read(s.store, s.product, timeFor(s)).name}`;
  return (
    `<h3 data-k="h">${name}</h3>` +
    `<p data-k="to" class="feeds">In ${to.length === 1 ? "chart" : "charts"} ${to.map(tag).join(" ")}</p>` +
    (note ? `<p data-k="note">${note}</p>` : "") +
    `<pre class="ms ms--dax" data-k="dax" tabindex="0" aria-label="${esc(name)} in DAX"><code>${code(name)}</code></pre>` +
    `<p data-k="sum" class="worked"><small>${now}</small>${worked(name, s)}</p>` +
    `<a class="btn btn--small" data-k="go-code" data-go="flow" href="#flow" data-set="${patch({ stop: MODEL, fault: "" })}">All its code</a>`
  );
}
