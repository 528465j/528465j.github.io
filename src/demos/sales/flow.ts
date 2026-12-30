// The whole flow, seen by one sale: a map from the sources to the people who act on it, and what each stop looks like inside.
import { editor, play, sheet } from "../lib/editor.ts";
import { count, esc, num, patch } from "../lib/html.ts";
import { daxHtml, sqlHtml } from "../lib/microsoft.ts";
import { pick, productWords, several, some, starsName } from "./beside.ts";
import { PAGES, chartOf, unsure } from "./charts.ts";
import { DAYS, JUNE, MONTHS, POINTS, PRODUCTS, SOLD, STORES, TARGETS, soft, storeId } from "./data.ts";
import type { State } from "./demo.ts";
import { MEASURES, down, written as typed } from "./measures.ts";
import { monthsName, monthsOf, pointsOf, read, readAll, span, starsOf, type Reading, type Span } from "./model.ts";
import { OTHER, dateOf, upTo } from "./orders.ts";
import { QUERIES, mine, type Query } from "./query.ts";
import { reportPage } from "./report.ts";
import { expected } from "./run.ts";
import { tags } from "./semantic.ts";
import { FABRIC, HUDDLE, MODEL, REPORT, SHAREPOINT, SOURCES, held, saleOf } from "./sent.ts";
import { percent, valueOf, written } from "./values.ts";

export const STOPS = [
  { name: "Three sources", brief: "Sources" },
  { name: "Microsoft Fabric", brief: "Fabric" },
  { name: "Semantic model", brief: "Model" },
  { name: "Power BI report", brief: "Report" },
  { name: "SharePoint page", brief: "Page" },
  { name: "Huddles and reviews", brief: "Huddles" },
];
const last = (s: State): number => (held(s) ? FABRIC : HUDDLE);
export const sendTo = (s: State, stop: number): Partial<State> => ({ stop: Math.max(SOURCES, Math.min(last(s), stop)) });

/** The quarter that is running, which is what the sale counts towards. */
const quarter = (s: State): Span => span(monthsOf(2, -1), s.day);
/** The product before the sale, and with it. */
const around = (s: State): { was: Reading; now: Reading } => ({ was: read(s.store, s.to, quarter(s)), now: read(s.store, s.to, quarter(s), held(s) ? undefined : saleOf(s)) });
/** What the visitor sold, in words. */
const goods = (s: State): string => (s.fault === "other" ? several(s.units, OTHER) : some(s.units, s.to));
const thatDay = (s: State): number => SOLD[s.store][s.to][JUNE][s.day] - SOLD[s.store][s.to][JUNE][s.day - 1] + (held(s) ? 0 : s.units);

/** What the sale has turned into at each stop after the sources. */
export function forms(s: State): [string, string][] {
  const { was, now } = around(s);
  const { left } = quarter(s);
  if (held(s)) return [["Left out", s.fault === "cancelled" ? "it was cancelled" : "not a core product"], ...Array.from({ length: 4 }, (): [string, string] => ["No change", ""])];
  return [
    [`${thatDay(s)} that day`, s.fault === "twice" ? "counted once" : `${STORES[s.store]}, ${s.day} June`],
    [`${num(now.sold)} of ${num(now.target)}`, monthsName(quarter(s).months)],
    [`${percent(was.reach, 1).slice(0, -1)} to ${percent(now.reach, 1)}`, "of the target"],
    ["One click", "no log-in"],
    now.need === null ? ["Target reached", `${POINTS[s.to]} points`] : left ? [`${now.need.toFixed(1)} a day`, "still to sell"] : [`${num(now.target - now.sold)} short`, "on the last day"],
  ];
}

/** The big picture: three sources, one road, and the way back to the next day’s sales. */
export function map(s: State): string {
  const { now } = around(s);
  const at = (i: number): string => (i === s.stop ? "here" : i < s.stop ? "done" : "ahead");
  const button = (i: number, cls: string, inside: string): string =>
    `<li data-k="${i}" class="${at(i)}"><button type="button" class="${cls}" data-set="${patch(sendTo(s, i))}"${i === s.stop ? ' aria-current="step"' : ""}${i > last(s) ? " disabled" : ""}>${inside}</button></li>`;
  const box = (name: string, holds: string): string => `<span class="map__box"><b>${name}</b> ${holds}</span>`;
  const [target, points] = s.fault === "other" ? ["no target", "no points"] : [`target of ${num(now.target)}`, `${POINTS[s.to]} points`];
  const cards = forms(s).map(([big, small], i) => {
    const { name, brief } = STOPS[i + 1];
    return button(i + 1, "map__at", `<span class="map__name"><span class="full">${name}</span><span class="brief">${brief}</span></span><span class="map__form"><b>${big}</b> ${small}</span>`);
  });
  return (
    `<div class="map" data-k="map"><p class="map__back${s.stop === HUDDLE ? " on" : ""}" data-k="back"><span>The next day’s sales</span></p>` +
    `<ol>${button(SOURCES, "map__from", box("Salesforce", goods(s)) + box("Excel", target) + box("SharePoint", points))}${cards.join("")}</ol></div>`
  );
}

// ---------- What each stop shows ----------

interface Row {
  cells: (string | number)[];
  mine?: boolean;
  lit?: boolean;
}
function sourceWindow(id: string, app: string, name: string, columns: string[], rows: Row[], more: string): string {
  const right = (i: number): string => (typeof rows[0].cells[i] === "number" ? ' class="n"' : "");
  return (
    `<section class="win win--${id}" data-k="w-${id}"><h3>${app}<span>${name}</span></h3><table><thead><tr>${columns.map((c, i) => `<th scope="col"${right(i)}>${c}</th>`).join("")}</tr></thead><tbody>` +
    rows.map((r, i) => `<tr data-k="${i}"${r.mine ? ' class="mine"' : r.lit ? ' class="lit"' : ""}>${r.cells.map((c, k) => `<td${right(k)}>${c}</td>`).join("")}</tr>`).join("") +
    `</tbody></table><p>${more}</p></section>`
  );
}
function threeSources(s: State): string {
  const own = mine(s);
  const all = upTo(s.day);
  const orders: Row[] = [...all.slice(own.length - 8), ...own].map((o) => ({ cells: [o.id, storeId(o.store), soft(o.product), o.units, o.status], mine: own.includes(o) }));
  const core = s.fault !== "other";
  // The sheet is scrolled to this product. Its three months of the quarter add up to the target on the map.
  const asked: Row[] = PRODUCTS.flatMap((name, p) => MONTHS.map((month, m) => ({ cells: [month.slice(0, 3), STORES[s.store], name, TARGETS[s.store][p][m]], lit: core && p === s.to && quarter(s).months.includes(m) })));
  const top = Math.max(0, Math.min(asked.length - 8, MONTHS.length * s.to - 1));
  return (
    `<div class="wins">` +
    sourceWindow("salesforce", "Salesforce", `Orders ${unsure()}`, ["Order", "Store", "Product", "Units", "Status"], orders, `The newest 8 of ${num(all.length + own.length)} rows in June`) +
    sourceWindow("excel", "Excel", `Targets ${unsure()}`, ["Month", "Store", "Product", "Target"], asked.slice(top, top + 8), `8 of ${num(MONTHS.length * STORES.length * PRODUCTS.length)} rows`) +
    sourceWindow("sharepoint", "SharePoint", `Lists ${unsure()}`, ["Core product", "Points"], PRODUCTS.map((name, p) => ({ cells: [name, POINTS[p]], lit: core && p === s.to })), "Another list names the 8 stores") +
    `</div>`
  );
}

const SHOWN = 14;
function sqlWindow(s: State): string {
  const tab: Query = QUERIES[s.tab as Query] ? (s.tab as Query) : "daily";
  const tabs = (Object.keys(QUERIES) as Query[])
    .map((k) => `<button type="button" class="ed__file" data-k="q-${k}" aria-pressed="${k === tab}" data-set="${patch({ tab: k, ran: "" })}">${sheet}${QUERIES[k].name}</button>`)
    .join("");
  const all = expected(tab, s);
  // The grid is scrolled to this store and product, as a reader would scroll it. What is left out starts with the newest.
  const own = tab === "out" ? all.findIndex((r) => s.fault && r.OrderID === mine(s)[0].id) : all.findIndex((r) => r.StoreID === storeId(s.store) && r.CoreProduct === PRODUCTS[s.to]);
  const from = tab === "out" ? 0 : Math.max(0, Math.min(all.length - SHOWN, own - 4));
  const isMine = (i: number): boolean => i === own && (tab === "out" || (tab === "daily" && !held(s)));
  const columns = Object.keys(all[0]);
  return editor({
    lang: "sql",
    name: `${QUERIES[tab].name}, SQL`,
    tools: `<div class="ed__files" role="group" aria-label="Queries">${tabs}</div><button type="button" class="ed__run needs-js" data-k="run" data-query="${tab}">${play}Run</button>`,
    code: sqlHtml(QUERIES[tab].sql),
    heading: "Results",
    columns,
    rows: all.slice(from, from + SHOWN).map((r, i) => ({ cells: columns.map((c) => r[c]!), mine: isMine(from + i) })),
    counted: from + 1,
    empty: "",
    status: esc(s.ran) || '<span class="needs-js">Press Run: the SQL works here, in your browser.</span>',
    size: `Columns: ${columns.length} Rows: ${num(all.length)}`,
  });
}

/** A note above a measure, in lines no longer than the code. */
function comment(note = ""): string {
  let out = "";
  let line = "--";
  for (const word of note.split(" ").filter(Boolean)) {
    if (line.length + word.length > 48) {
      out += `${line}\n`;
      line = "--";
    }
    line += ` ${word}`;
  }
  return note ? `${out}${line}\n` : "";
}
function daxWindow(s: State): string {
  const c = chartOf(s.chart);
  const names = down([c.measure, ...c.also]);
  // Trend splits by month, so the sale shows in June. The star rating is for the whole store.
  const time = c.page === 2 ? span([JUNE], s.day) : quarter(s);
  const product = c.page === null ? undefined : s.to;
  const sale = held(s) ? undefined : saleOf(s);
  return editor({
    lang: "dax",
    name: `Chart ${c.n}, ${c.title}`,
    tools: `${tags(c.n, "Show the code behind a chart")}<b>${esc(c.title)}</b>`,
    code: daxHtml(names.map((n) => comment(MEASURES[n].note) + typed(n)).join("\n\n")),
    heading: "Before and after",
    columns: ["Measure", "Before", "After"],
    rows: names.map((n) => {
      const [a, b] = [valueOf(n, s.store, product, time), valueOf(n, s.store, product, time, sale)].map((v) => written(n, v));
      return { cells: [n, a, b], moved: a !== b };
    }),
    right: [1, 2],
    empty: "",
    status: `${STORES[s.store]}, ${product === undefined ? "all eight products" : PRODUCTS[product]}, ${monthsName(time.months)}. Blue marks what this sale changed.`,
  });
}

/** The report as a picture of itself: it shows the sale, but its buttons rest. */
function still(s: State): string {
  const page = chartOf(s.chart).page ?? 0;
  const set: State = { ...s, page, q: 2, m: -1, tq: 0, tm: -1, product: held(s) ? -1 : s.to, cut: 100 };
  return `<div class="rep rep--sales rep--still" data-k="still" inert><div class="rep__page" data-k="p${page}">${reportPage(set, page)}</div></div>`;
}
function sharePoint(s: State): string {
  return (
    `<div class="sp" data-k="sp"><div class="sp__top"><i></i><span>SharePoint</span></div><div class="sp__site"><b>S</b><div><h3>Store performance</h3><p>Home <span>Documents</span> <span>Sales report</span></p></div></div>` +
    `<div class="sp__page"><p class="sp__name">Sales report</p>${still(s)}</div></div>`
  );
}
function huddle(s: State): string {
  const set: State = { ...s, q: 2, m: -1, tq: 0, tm: -1, product: s.to };
  return `<div class="says3">${PAGES.map((p, i) => `<section class="tbl on" data-k="${i}"><h3>${p.asks}</h3><p>${productWords({ ...set, page: i })}</p></section>`).join("")}</div>`;
}
const BOARDS = [threeSources, sqlWindow, daxWindow, still, sharePoint, huddle];

/** Only the open stop is drawn, unless there is no script to move between them. */
export const flow = (s: State): string =>
  BOARDS.map((board, i) => (s.whole || i === s.stop ? `<div class="stop" data-k="stop${i}"${i === s.stop ? "" : " data-off"}><h3 class="stop__name">${i + 1}. ${STOPS[i].name}</h3>${board(s)}</div>` : "")).join("");

// ---------- The words beside it ----------

function words(s: State): [string, string] {
  const { was, now } = around(s);
  const store = STORES[s.store];
  const { left } = quarter(s);
  switch (s.stop) {
    case SOURCES:
      return [
        "A sale comes in",
        s.fault === "other"
          ? `${store} sells ${goods(s)}. Salesforce holds the order, but Excel has no target for it.`
          : `${store} sells ${goods(s)}. Salesforce holds the order, Excel holds the target, and SharePoint says what reaching it is worth.`,
      ];
    case FABRIC:
      if (s.fault === "cancelled") return ["The order is left out", "It was cancelled, so nothing was sold. The report doesn’t change, and the order waits under “Left out” with its reason."];
      if (s.fault === "other") return ["The order is left out", `${OTHER} aren’t a core product, so no target counts them. The report doesn’t change, and the order waits under “Left out” with its reason.`];
      return ["Each sale counts once", s.fault === "twice" ? `The order came in twice. Only the newest copy counts, so it is still ${goods(s)}.` : `The SQL keeps the newest copy of each order, leaves out what shouldn’t count, and adds up each day. ${store} has ${some(thatDay(s), s.to)} for ${s.day} June.`];
    case MODEL:
      return ["The measures do the sums", "Nobody types a percentage. All eight charts call these measures, so one sale moves every chart it belongs to."];
    case REPORT: {
      const [a, b] = [was, now].map((r) => (r.need === null ? "" : r.need.toFixed(1)));
      const rate = !left ? "" : was.need === null ? " The target was already reached." : now.need === null ? ` That reaches the target, and earns its ${POINTS[s.to]} points.` : ` The rate still needed goes from ${a} a day to ${b}.`;
      return ["The report has moved", `${PRODUCTS[s.to]} go from ${percent(was.reach, 1)} of their target to ${percent(now.reach, 1)}.${rate}`];
    }
    case SHAREPOINT:
      return ["One click, no log-in", "The report sits inside a SharePoint page. Store leaders and area managers open it from there."];
    default: {
      const points = pointsOf(readAll(s.store, quarter(s), saleOf(s)));
      return ["Someone acts on it", `The report is read in huddles, weekly performance reviews and the performance-management cadence. ${store} is on ${points} points, and ${starsName(starsOf(points))}.${left ? ` There ${left === 1 ? "is 1 day" : `are ${count(left, "day")}`} left to add to that.` : ""}`];
    }
  }
}

export function flowSide(s: State): string {
  const [title, text] = words(s);
  const fault = (id: State["fault"], name: string): string => {
    const on = s.fault === id;
    return `<button type="button" class="btn btn--small" data-k="f-${id}" aria-pressed="${on}" data-set="${patch(on ? { fault: "", stop: SOURCES, tab: "daily", ran: "" } : { fault: id, stop: FABRIC, tab: "out", ran: "" })}">${name}</button>`;
  };
  const go = (label: string, set: Partial<State>): string => `<button type="button" class="btn btn--main" data-k="on" data-set="${patch({ tab: "daily", ran: "", ...set })}">${label}</button>`;
  const onward = held(s) && s.stop === FABRIC ? go("Fix it", { fault: "" }) : s.stop < HUDDLE ? go("Send it on", { stop: s.stop + 1 }) : go("Make another sale", { stop: SOURCES, fault: "" });
  return (
    `<h3 data-k="h">${title}${s.stop === FABRIC && !s.fault ? ` ${unsure()}` : ""}</h3><p data-k="p">${text}</p>` +
    `<div class="send send--sales needs-js" data-k="send">${pick("to", "Product", PRODUCTS.map((name, i) => [i, name]), s.to)}${pick("units", "Units", [1, 2, 3, 4, 5].map((n) => [n, count(n, "unit")]), s.units)}</div>` +
    `<div class="btns needs-js" data-k="b">${onward}</div>` +
    `<div class="breaks needs-js" data-k="br"><h4>Try to break it ${unsure()}</h4><div class="btns">${fault("twice", "Load it twice")}${fault("cancelled", "Cancel it")}${fault("other", "Sell something else")}</div></div>`
  );
}
