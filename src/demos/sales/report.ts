// The working copy of the report. Every place, size and colour comes from the masked screenshots, on a page 1,920 units wide.
import { at, smooth, spread, tiles } from "../lib/drawing.ts";
import { esc, patch } from "../lib/html.ts";
import { CHARTS, PAGES, chartOf } from "./charts.ts";
import { JUNE, MONTHS, POINTS, PRODUCTS, STARS, STORES, quarterOf, soft } from "./data.ts";
import type { State } from "./demo.ts";
import { course, monthsName, monthsOf, pointsOf, readAll, span, starsOf, type Month, type Reading, type Span } from "./model.ts";
import { arrived } from "./sent.ts";
import { percent } from "./values.ts";

/** The time the slicers on a page leave in. Trend keeps its own, because it needs more than one month. */
export const timeOn = (s: State, page = s.page): Span => span(page === 2 ? monthsOf(s.tq, s.tm) : monthsOf(s.q, s.m), s.day);

/** Pressing a mark picks its product in every chart. Pressing it again lets go. */
const mark = (s: State, product: number, tip: string): string => ` data-set="${patch({ product: s.product === product ? -1 : product })}" data-tip="${esc(tip)}"`;
const dim = (s: State, product: number): string => (s.product >= 0 && s.product !== product ? " dim" : "");
const wide = (share: number): string => `${(100 * share).toFixed(2)}%`;
/** The report leaves a space before the sign on some charts. */
const spaced = (x: number, digits = 2): string => percent(x, digits).replace("%", " %");
const cap = (x: number): number => Math.min(x, 1);

const tag = (s: State, n: number): string =>
  `<button type="button" class="tag" aria-pressed="${s.chart === n}" aria-label="Chart ${n}, ${esc(chartOf(n).title)}: how it works" data-set="${patch({ chart: n, measure: "" })}">${n}</button>`;

function panel(n: number, s: State, name: string, box: string, inside: string, label: string): string {
  const { title, under } = chartOf(n);
  return (
    `<div class="rep__panel rep__panel--${name}" style="${box}"><div class="rep__head"><h4>${esc(title)}</h4>${under ? `<p>${under}</p>` : ""}${tag(s, n)}</div>` +
    `<div class="rep__plot" role="img" aria-label="${esc(label)}">${inside}</div></div>`
  );
}
/** Numbers along the foot of a bar chart, and the dotted lines above them. */
const axis = (most: number, show: (v: number) => string): string =>
  `<div class="scale" aria-hidden="true">${Array.from({ length: most / 20 + 1 }, (_, i) => `<span style="left:${wide((20 * i) / most)}"><b>${show(20 * i)}</b></span>`).join("")}</div>`;
/** The axis stops at a round number, and grows only when a bar would run off it. */
const reachOf = (least: number, shares: number[]): number => Math.max(least, 20 * Math.ceil(Math.max(...shares.map((x) => 100 * x)) / 20));

// ---------- Targets | Cohort ----------

function targets(s: State, all: Reading[]): string {
  const most = reachOf(140, all.map((r) => r.reach));
  const list = [...all].sort((a, b) => cap(b.reach) - cap(a.reach) || a.product - b.product);
  const rows = list
    .map((r) => {
      const over = r.reach - 1;
      const past = over > 0 ? `<i class="dark${100 * over < 16 ? " thin" : ""}" style="left:${wide(100 / most)};width:${wide((100 * over) / most)}"><b>${spaced(over)}</b></i>` : "";
      return (
        `<div class="lane${dim(s, r.product)}" data-k="a${r.product}"${mark(s, r.product, `${r.name}: ${percent(r.reach)}|${r.sold} sold, of ${r.target}`)}><span>${r.name}</span>` +
        `<i class="${r.reached ? "light" : "short"}" style="width:${wide((100 * cap(r.reach)) / most)}"><b>${r.reached ? "100 %" : spaced(r.reach)}</b></i>${past}</div>`
      );
    })
    .join("");
  const label = `Target achievement, highest first: ${list.map((r) => `${r.name} ${percent(r.reach, 0)}`).join(", ")}`;
  return panel(1, s, "targets", at(26, 127, 1179, 452), `<span class="turn" aria-hidden="true">Core Product</span><div class="lanes">${axis(most, (v) => `${v} %`)}${rows}</div>`, label);
}

function daily(s: State, all: Reading[]): string {
  const list = all.filter((r) => r.need).sort((a, b) => b.need! - a.need! || a.product - b.product);
  const places = tiles(list.map((r) => r.need!), 663, 365);
  const blocks = list
    .map((r, i) => {
      const [x, y, w, h] = places[i];
      const colour = `color-mix(in srgb, #de6a73 ${((100 * r.need!) / list[0].need!).toFixed(0)}%, #ffffff)`;
      return (
        `<div class="tile${dim(s, r.product)}" data-k="d${r.product}" style="left:${wide(x / 663)};top:${wide(y / 365)};width:${wide(w / 663)};height:${wide(h / 365)}"${mark(s, r.product, `${r.name}: ${r.need!.toFixed(1)} a day|${r.target - r.sold} still to sell`)}>` +
        `<div style="background:${colour}"><b>${soft(r.name)}</b><span>${r.need!.toFixed(2)}</span></div></div>`
      );
    })
    .join("");
  const label = `Units a day still needed: ${list.length ? list.map((r) => `${r.name} ${r.need!.toFixed(1)}`).join(", ") : "none"}`;
  return panel(2, s, "daily", at(1218, 127, 681, 452), `<div class="tiles">${blocks || '<p class="none">Every target is reached</p>'}</div>`, label);
}

function cohorts(s: State, all: Reading[]): string {
  const most = reachOf(120, all.flatMap((r) => [r.reach, r.cohort]));
  const rows = all
    .map((r) => {
      const ahead = r.reach >= r.cohort;
      return (
        `<div class="lane${dim(s, r.product)}" data-k="c${r.product}"${mark(s, r.product, `${r.name}: ${percent(r.reach)}|Cohort ${percent(r.cohort)}`)}><span>${r.name}</span>` +
        `<i class="${ahead ? "light" : "short"}" style="width:${wide((100 * r.reach) / most)}"></i><u style="left:${wide((100 * r.cohort) / most)}"></u>` +
        `<b class="${ahead ? "good" : "bad"}" style="left:${wide((100 * Math.max(r.reach, r.cohort - r.reach < 0.17 ? r.cohort : 0)) / most)}">${percent(r.reach)}</b></div>`
      );
    })
    .join("");
  const label = `Target achievement beside the cohort: ${all.map((r) => `${r.name} ${percent(r.reach, 0)}, cohort ${percent(r.cohort, 0)}`).join("; ")}`;
  return panel(3, s, "cohorts", at(26, 601, 1179, 452), `<div class="lanes">${axis(most, (v) => `${v}%`)}${rows}</div>`, label);
}

/** Power BI’s own first eight colours, one for each product. */
const COLOURS = ["#118dff", "#12239e", "#e66c37", "#6b007b", "#e044a7", "#744ec2", "#d9b300", "#d64550"];
function points(s: State, all: Reading[]): string {
  const list = all.filter((r) => r.reached).sort((a, b) => POINTS[b.product] - POINTS[a.product] || a.product - b.product);
  const total = pointsOf(all);
  const [W, H, CX, CY, R, HOLE] = [681, 387, 340, 194, 143, 100];
  const spot = (turn: number, r: number): [number, number] => [CX + r * Math.sin(2 * Math.PI * turn), CY - r * Math.cos(2 * Math.PI * turn)];
  const p = ([x, y]: [number, number]): string => `${x.toFixed(1)} ${y.toFixed(1)}`;
  let from = 0;
  const parts = list.map((r) => {
    // A ring that meets itself draws nothing, so one product on its own stops a hair short of a full turn
    const to = from + Math.min(POINTS[r.product] / total, 0.9999);
    const big = to - from > 0.5 ? 1 : 0;
    const d = `M${p(spot(from, R))}A${R} ${R} 0 ${big} 1 ${p(spot(to, R))}L${p(spot(to, HOLE))}A${HOLE} ${HOLE} 0 ${big} 0 ${p(spot(from, HOLE))}Z`;
    const mid = (from + to) / 2;
    from = to;
    return { r, d, mid };
  });
  let slices = "";
  let words = "";
  for (const right of [true, false]) {
    const side = parts.filter((x) => x.mid < 0.5 === right);
    if (!right) side.reverse();
    const ys = spread(side.map((x) => spot(x.mid, R + 22)[1]), Math.min(84, 340 / side.length), 26, H - 30);
    side.forEach(({ r, d, mid }, i) => {
      const [ex, ey] = spot(mid, R + 13);
      // The words start just past the ring at their own height, as they do in the real one
      const out = Math.sqrt(Math.max(0, (R + 24) ** 2 - (ys[i] - CY) ** 2));
      const lx = CX + (right ? 1 : -1) * Math.max(out, 62);
      const share = `${POINTS[r.product].toFixed(1)}<i> (${percent(POINTS[r.product] / total)})</i>`;
      slices +=
        `<g class="slice${dim(s, r.product)}" data-k="p${r.product}"${mark(s, r.product, `${r.name}: ${POINTS[r.product]} points|${percent(POINTS[r.product] / total, 0)} of the store’s ${total}`)}>` +
        `<path d="${d}" fill="${COLOURS[r.product]}"/><polyline points="${p(spot(mid, R + 2))} ${ex.toFixed(1)} ${ey.toFixed(1)} ${lx.toFixed(1)} ${ys[i].toFixed(1)}"/></g>`;
      words += `<span class="${right ? "" : "left"}${dim(s, r.product)}" data-k="w${r.product}" style="left:${wide(lx / W)};top:${wide(ys[i] / H)}">${r.name}<br>${share}</span>`;
    });
  }
  const label = `Points achieved: ${total}. ${list.map((r) => `${r.name} ${POINTS[r.product]}`).join(", ")}`;
  return panel(4, s, "points", at(1218, 601, 681, 452), list.length ? `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${slices}</svg><div class="ring">${words}</div>` : '<p class="none">No target is reached yet</p>', label);
}

// ---------- Pace | Runrate ----------

/** Half a ring. It holds twice the target, so the target stands at the top. */
function gauge(share: number): string {
  const [CX, CY, R, HOLE] = [124, 124, 120, 84];
  const spot = (x: number, r: number): string => `${(CX - r * Math.cos(Math.PI * x)).toFixed(1)} ${(CY - r * Math.sin(Math.PI * x)).toFixed(1)}`;
  const arc = (from: number, to: number): string => `M${spot(from, R)}A${R} ${R} 0 0 1 ${spot(to, R)}L${spot(to, HOLE)}A${HOLE} ${HOLE} 0 0 0 ${spot(from, HOLE)}Z`;
  return `<svg viewBox="0 0 248 126" aria-hidden="true"><path class="empty" d="${arc(0, 1)}"/><path class="full" d="${arc(0, cap(share / 2))}"/><path class="goal" d="M${CX} ${CY - R}V${CY - HOLE}"/></svg>`;
}
function pace(s: State, all: Reading[]): string {
  const cells = all
    .map(
      (r) =>
        `<div class="gauge gauge--${r.way}${dim(s, r.product)}" data-k="g${r.product}"${mark(s, r.product, `${r.name}: PACE ${percent(r.pace)}|Heading for ${r.projection.toFixed(1)}, against ${r.target}`)}><span>${r.name}</span><small>1</small>${gauge(r.pace)}` +
        `<b>${spaced(r.pace)}</b><i></i><i></i><em>Projection</em><strong>${r.projection.toFixed(2)}</strong><em class="aim">Target</em><strong class="aim">${r.target.toFixed(2)}</strong></div>`,
    )
    .join("");
  const label = `PACE: ${all.map((r) => `${r.name} ${percent(r.pace, 0)}`).join(", ")}`;
  return panel(5, s, "pace", at(16, 127, 1016, 948), `<div class="gauges">${cells}</div>`, label);
}

/** Beating a rate that is still needed first, then the targets already reached, then the ones falling behind. */
const standing = (r: Reading): number => (r.need === null ? 1 : r.rate >= r.need ? 0 : 2);
function rates(s: State, all: Reading[]): string {
  const most = 1.045 * Math.max(...all.map((r) => r.rate), 0.1);
  const list = [...all].sort((a, b) => standing(a) - standing(b) || a.product - b.product);
  // A number that doesn’t fit in its bar stands beside it
  const bar = (cls: string, from: number, size: number, alone: boolean): string =>
    `<i class="${cls}${size / most < 0.075 ? " thin" : ""}" style="left:${wide(from / most)};width:${wide(size / most)}">${alone || size / most >= 0.075 ? `<b>${size.toFixed(1)}</b>` : ""}</i>`;
  const rows = list
    .map((r) => {
      const kind = standing(r);
      const bars = kind === 0 ? bar("light", 0, r.need!, false) + bar("dark", r.need!, r.rate - r.need!, false) : bar(kind === 1 ? "dark" : "short", 0, r.rate, true);
      const tip = `${r.name}: ${r.rate.toFixed(1)} a day|${r.need === null ? "Target reached" : `${r.need.toFixed(1)} a day still needed`}`;
      return `<div class="lane${dim(s, r.product)}" data-k="r${r.product}"${mark(s, r.product, tip)}><span>${r.name}</span>${bars}</div>`;
    })
    .join("");
  const label = `Units a day so far, and still needed: ${list.map((r) => `${r.name} ${r.rate.toFixed(1)}, ${r.need === null ? "reached" : `needs ${r.need.toFixed(1)}`}`).join("; ")}`;
  return panel(6, s, "rates", at(1049, 127, 850, 948), `<div class="lanes">${rows}</div>`, label);
}

// ---------- Trend ----------

/** The top of the scale: four even steps of 1, 2, 2.5 or 5, and noughts. */
function ceiling(most: number): number {
  const step = most / 4;
  const size = 10 ** Math.floor(Math.log10(step));
  return 4 * size * [1, 2, 2.5, 5, 10].find((n) => n * size >= step - 1e-9)!;
}
export const beaten = (months: Month[]): number => months.filter((m) => m.sold >= m.target).length;
function trend(s: State, time: Span): string {
  const all = PRODUCTS.map((name, product) => ({ name, product, months: course(s.store, product, time, arrived(s)) }));
  const top = ceiling(Math.max(...all.flatMap((c) => c.months.flatMap((m) => [m.sold, m.target]))));
  const [w, h] = [354, 344];
  const last = time.months.length - 1;
  const X = (i: number): number => (last ? (i / last) * w : w / 2);
  const Y = (v: number): number => ((top - v) / top) * h;
  const area = (line: string): string => (last ? `${line}L${w} ${h}L0 ${h}Z` : "");
  const cells = all
    .map((c) => {
      const [sold, target] = [smooth(c.months.map((m, i): [number, number] => [X(i), Y(m.sold)])), smooth(c.months.map((m, i): [number, number] => [X(i), Y(m.target)]))];
      const grid = [0, 1, 2, 3, 4].map((n) => `M0 ${(n * h) / 4}H${w}`).join("") + time.months.map((_, i) => (i % 2 ? "" : `M${X(i).toFixed(1)} 0V${h}`)).join("");
      return (
        `<div class="cell${dim(s, c.product)}" data-k="t${c.product}"${mark(s, c.product, `${c.name}|${c.months.map((m) => `${MONTHS[m.month].slice(0, 3)} ${m.sold} of ${m.target}`).join(", ")}`)}><span>${c.name}</span>` +
        `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="grid" d="${grid}"/><path class="asked" d="${area(target)}"/><path class="done" d="${area(sold)}"/><path class="target" d="${target}"/><path class="sold" d="${sold}"/></svg></div>`
      );
    })
    .join("");
  const steps = `<div>${[4, 3, 2, 1, 0].map((n) => `<b>${(n * top) / 4}</b>`).join("")}</div>`;
  const feet = Array.from({ length: 4 }, () => `<div>${time.months.map((m, i) => (i % 2 ? "" : `<b style="left:${wide(X(i) / w)}">${MONTHS[m].slice(0, 3)}</b>`)).join("")}</div>`).join("");
  const label = `Sold against target, ${monthsName(time.months)}: ${all.map((c) => `${c.name} reached it in ${beaten(c.months)} of ${c.months.length}`).join(", ")}`;
  return panel(7, s, "trend", at(2, 125, 1906, 947), `<div class="steps" aria-hidden="true">${steps}${steps}</div><div class="cells">${cells}</div><div class="feet" aria-hidden="true">${feet}</div>`, label);
}

// ---------- The page around the charts ----------

const HEAD = [
  { nav: [127, 339, 550], ny: 19, nw: 196, nh: 75, stars: [882, 44, 276, 48], qtr: [1305, 9, 291, 107], months: [1609, 9, 291, 107] },
  { nav: [139, 349, 559], ny: 19, nw: 195, nh: 74, stars: [887, 44, 276, 48], qtr: [1308, 9, 289, 106], months: [1610, 8, 289, 103] },
  { nav: [118, 333, 546], ny: 21, nw: 198, nh: 75, stars: [885, 45, 276, 48], qtr: [1310, 11, 295, 104], months: [1620, 7, 293, 104] },
] as const;
type Box = readonly [number, number, number, number];
const box = (b: Box): string => at(b[0], b[1], b[2], b[3]);
export const star = (on: boolean): string => `<svg class="${on ? "on" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.7 7.3.9-5.4 5 1.4 7.2L12 18l-6.4 3.6L7 14.4l-5.4-5 7.3-.9z"/></svg>`;
export const starRow = (n: number): string => STARS.map(([k]) => star(k <= n)).join("");

function head(s: State, page: number, time: Span, all: Reading[]): string {
  const h = HEAD[page];
  const [qk, mk] = page === 2 ? (["tq", "tm"] as const) : (["q", "m"] as const);
  const quarter = s[qk];
  const month = time.months.length === 1 ? time.months[0] : -1;
  const inQuarter = [...MONTHS.keys()].filter((m) => !quarter || quarterOf(m) === quarter);
  const option = (v: number, name: string, on: boolean): string => `<option value="${v}"${on ? " selected" : ""}>${name}</option>`;
  // Once the real page covers something, nothing should be able to land on it.
  const under = (b: Box): string => (s.cut * 19.2 < b[0] ? " inert" : "");
  const nav = PAGES.map((p, i) => `<button type="button" class="rep__nav" data-k="n${i}" style="${at(h.nav[i], h.ny, h.nw, h.nh)}" aria-pressed="${i === page}" data-set="${patch({ page: i, chart: CHARTS.find((c) => c.page === i)!.n, measure: "" })}">${p.name}</button>`).join("");
  const points = pointsOf(all);
  const stars = starsOf(points);
  return (
    `<p class="rep__sample" style="${at(6, h.ny, h.nav[0] - 16, h.nh)}">Sample data</p>` +
    `<div class="rep__navs" role="group" aria-label="Report pages">${nav}</div>` +
    `<p class="rep__store" style="${at(780, 6, 500, 36)}"><b>${STORES[s.store]}</b> ${monthsName(time.months)}</p>` +
    `<div class="rep__stars" style="${box(h.stars)}"><div role="img" aria-label="${stars} of 5 stars, from ${points} points">${starRow(stars)}</div>${tag(s, 8)}</div>` +
    `<label class="rep__slicer" style="${box(h.qtr)}"${under(h.qtr)}>Qtr <select data-bind="${qk}">${option(0, "All", !quarter)}${option(1, "Q1", quarter === 1)}${option(2, "Q2", quarter === 2)}</select></label>` +
    `<label class="rep__slicer" style="${box(h.months)}"${under(h.months)}>Months <select data-bind="${mk}">${option(-1, "All", month < 0)}${inQuarter.map((m) => option(m, MONTHS[m], m === month)).join("")}</select></label>`
  );
}

/** One page of the report. */
export function reportPage(s: State, page: number): string {
  const time = timeOn(s, page);
  const all = readAll(s.store, time, arrived(s));
  const charts = page === 0 ? targets(s, all) + daily(s, all) + cohorts(s, all) + points(s, all) : page === 1 ? pace(s, all) + rates(s, all) : trend(s, time);
  return head(s, page, time, all) + charts;
}

/** The open page. Without a script to change pages, all three. The real pages have no title, so theirs is only read aloud. */
export const report = (s: State): string =>
  PAGES.map((p, i) => (s.whole || i === s.page ? `<h3 class="sr" data-k="h${i}">${p.name}</h3><div class="rep__page" data-k="page${i}"${i === s.page ? "" : " data-off"} role="group" aria-label="${p.name} page">${reportPage(s, i)}</div>` : "")).join("");
/** Whether a span still has days to run. */
export const running = (time: Span): boolean => time.months.includes(JUNE) && time.left > 0;
