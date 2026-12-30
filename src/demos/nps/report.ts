// The working copy of the report. Every place, size and colour comes from the masked screenshots, on a page 1,920 units wide.
import { esc, num, patch } from "../lib/html.ts";
import { chartOf, PAGES } from "./charts.ts";
import { MONTHS, STARS, TEAM, TODAY, quarterOf } from "./data.ts";
import type { State } from "./demo.ts";
import { course, monthsOf, path, periodName, read, spanName, tally, type Course, type Reading } from "./model.ts";
import { arrived } from "./sent.ts";

/** Where something sits on the page: left, top, width and height. */
const at = (x: number, y: number, w: number, h: number): string => `--x:${x};--y:${y};--w:${w};--h:${h}`;
const whole = (n: number): string => String(Math.round(n) || 0).replace("-", "−");

/** The months the slicers on a page leave in. */
export const monthsOn = (s: State, page = s.page): number[] => (page === 1 ? monthsOf(s.tq, s.tm) : monthsOf(s.q, s.m));

/** Pressing a mark picks its person in every chart. Pressing it again lets go. */
const mark = (s: State, who: number, tip: string): string => ` data-set="${patch({ who: s.who === who ? -1 : who })}" data-tip="${esc(tip)}"`;
const dim = (s: State, who: number): string => (s.who >= 0 && s.who !== who ? " dim" : "");
/** 5, 4 or 3 stars, or 0 for under three. */
const starName = (stars: number): string => (stars ? `${stars} stars` : "Under 3 stars");

function panel(n: number, s: State, box: string, inside: string, label: string, title = chartOf(n).title, under = ""): string {
  const on = s.chart === n;
  return (
    `<div class="rep__panel rep__panel--${n}" style="${box}"><div class="rep__head"><h4>${esc(title)}</h4>${under}` +
    `<button type="button" class="tag" aria-pressed="${on}" aria-label="Chart ${n}, ${esc(title)}: how it works" data-set="${patch({ chart: n, measure: "" })}">${n}</button></div>` +
    `<div class="rep__plot" role="img" aria-label="${esc(label)}">${inside}</div></div>`
  );
}

// ---------- Overview ----------

function scores(s: State, team: Reading[]): string {
  const list = [...team].sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.who - b.who);
  const low = Math.min(0, ...list.map((r) => r.score ?? 0));
  const span = 100 - low;
  const bars = list
    .map((r) => {
      const v = r.score ?? 0;
      const size = (100 * Math.abs(v)) / span;
      const from = (100 * (Math.min(v, 0) - low)) / span;
      const tip = r.n ? `${r.name}: ${whole(v)}|${starName(r.stars)}, from ${num(r.n)} surveys` : `${r.name}: no surveys`;
      return (
        `<div class="col${dim(s, r.who)}" data-k="s${r.who}"${mark(s, r.who, tip)}><i class="s${r.stars}" style="bottom:${from.toFixed(2)}%;height:${size.toFixed(2)}%"${v ? "" : " hidden"}></i>` +
        `<b style="bottom:${(from + size).toFixed(2)}%">${whole(v)}</b><span>${r.name}</span></div>`
      );
    })
    .join("");
  const key = [...STARS].reverse().map(([n, cut]) => `<span><i class="s${n}"></i>${n} stars, ${cut} and up</span>`).join("") + `<span><i class="s0"></i>Under 3 stars</span>`;
  const label = `Score by consultant, highest first: ${list.map((r) => `${r.name} ${r.n ? whole(r.score!) : "none"}`).join(", ")}`;
  return panel(1, s, at(14, 200, 1158, 455), `<div class="cols">${bars}</div><div class="rep__key rep__key--foot">${key}</div>`, label);
}

/** Labels down each side of the ring, pushed apart until none of them touch. */
function spread(wanted: number[], gap: number, top: number, bottom: number): number[] {
  const y = [...wanted];
  for (let i = 0; i < y.length; i++) y[i] = Math.max(y[i], i ? y[i - 1] + gap : top);
  for (let i = y.length - 1; i >= 0; i--) y[i] = Math.min(y[i], i < y.length - 1 ? y[i + 1] - gap : bottom);
  return y;
}
function volume(s: State, team: Reading[]): string {
  const list = team.filter((r) => r.n).sort((a, b) => b.n - a.n || a.who - b.who);
  const all = list.reduce((n, r) => n + r.n, 0);
  const [W, H, CX, CY, R, HOLE] = [727, 416, 363, 203, 154, 93];
  const spot = (turn: number, r: number): [number, number] => [CX + r * Math.sin(2 * Math.PI * turn), CY - r * Math.cos(2 * Math.PI * turn)];
  const p = ([x, y]: [number, number]): string => `${x.toFixed(1)} ${y.toFixed(1)}`;
  let from = 0;
  const parts = list.map((r) => {
    const to = from + r.n / all;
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
    const ys = spread(side.map((x) => spot(x.mid, R + 22)[1]), Math.min(30, 380 / side.length), 18, H - 18);
    side.forEach(({ r, d, mid }, i) => {
      const share = parts.findIndex((x) => x.r === r) / Math.max(1, list.length - 1);
      const [ex, ey] = spot(mid, R + 14);
      const lx = right ? CX + R + 58 : CX - R - 58;
      slices +=
        `<g class="slice${dim(s, r.who)}" data-k="v${r.who}"${mark(s, r.who, `${r.name}: ${num(r.n)} surveys|${((100 * r.n) / all).toFixed(1)}% of the store’s`)}>` +
        `<path d="${d}" fill="color-mix(in srgb, #0e8201 ${Math.round(100 - 80 * share)}%, #ffffff)"/><polyline points="${p(spot(mid, R))} ${ex.toFixed(1)} ${ey.toFixed(1)} ${lx} ${ys[i].toFixed(1)}"/></g>`;
      words += `<span class="${right ? "" : "left"}${dim(s, r.who)}" data-k="w${r.who}" style="left:${((100 * lx) / W).toFixed(2)}%;top:${((100 * ys[i]) / H).toFixed(2)}%"><b>${r.name}</b> ${num(r.n)}</span>`;
    });
  }
  const label = `Surveys by consultant: ${list.map((r) => `${r.name} ${r.n}`).join(", ")}`;
  return panel(2, s, at(1174, 200, 727, 455), `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${slices}</svg><div class="ring">${words}</div>`, label);
}

function counts(s: State, team: Reading[]): string {
  const most = Math.max(1, ...team.map((r) => Math.max(r.a, r.p, r.d)));
  const bar = (v: number, cls: string): string => `<i class="${v ? cls : "nought"}" style="height:${((100 * v) / most).toFixed(2)}%"><b>${v}</b></i>`;
  const groups = team
    .map((r) => `<div class="trio${dim(s, r.who)}" data-k="c${r.who}"${mark(s, r.who, `${r.name}: ${num(r.n)} surveys|${r.a} advocates, ${r.p} passives, ${r.d} detractors`)}><div>${bar(r.d, "kd")}${bar(r.p, "kp")}${bar(r.a, "ka")}</div><span>${r.name}</span></div>`)
    .join("");
  const key = '<span><i class="kd"></i>Number of Detractors</span><span><i class="kp"></i>Number of Passives</span><span><i class="ka"></i>Number of Advocates</span>';
  const label = `Advocates, passives and detractors: ${team.map((r) => `${r.name} ${r.a}, ${r.p}, ${r.d}`).join("; ")}`;
  return panel(3, s, at(14, 656, 1887, 370), `<div class="rep__key rep__key--top">${key}</div><div class="trios">${groups}</div>`, label);
}

// ---------- Trend ----------

/** A smooth line that never bulges past its points, the way Power BI draws one. */
function smooth(points: [number, number][]): string {
  const n = points.length;
  if (n < 2) return n ? `M${points[0].map((v) => v.toFixed(1)).join(" ")}h0` : "";
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const lean = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === n - 1) return slope[n - 2];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 1; i < n; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const third = (x1 - x0) / 3;
    d += `C${(x0 + third).toFixed(1)} ${(y0 + lean[i - 1] * third).toFixed(1)} ${(x1 - third).toFixed(1)} ${(y1 - lean[i] * third).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}
export const way = (by: number): "up" | "down" | "level" => (Math.abs(by) < 1e-9 ? "level" : by > 0 ? "up" : "down");

/** One person’s months as a small line. The report runs it from −100 to 100. */
export function courseSvg(c: Course, months: readonly number[], w = 109, h = 90, low = -100): string {
  const X = (m: number): number => (months.length < 2 ? w / 2 : ((m - months[0]) / (months.length - 1)) * w);
  const Y = (v: number): number => ((100 - v) / (100 - low)) * h;
  const points = c.path.map(([m, v]): [number, number] => [X(m), Y(v)]);
  const line = smooth(points);
  const area = points.length > 1 ? `<path class="fill" d="${line}L${points.at(-1)![0].toFixed(1)} ${Y(0)}L${points[0][0].toFixed(1)} ${Y(0)}Z"/>` : "";
  const grid = months.map((m) => `M${X(m).toFixed(1)} 0V${h}`).join("");
  const dots = points.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join("");
  return `<svg class="mini" data-way="${way(c.by)}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="grid" d="${grid}"/><path class="zero" d="M0 ${Y(0)}H${w}"/>${area}<path class="line" d="${line}"/><path class="dots" d="${dots}"/></svg>`;
}
function trends(s: State, team: Course[], months: number[]): string {
  const cells = team
    .map((c) => {
      const tip = c.path.length ? `${c.name}: ${way(c.by) === "level" ? "level" : `${way(c.by)} ${whole(Math.abs(c.by))}`}|${c.path.map(([m, v]) => `${MONTHS[m].slice(0, 3)} ${whole(v)}`).join(", ")}` : `${c.name}: no surveys`;
      return `<div class="cell${dim(s, c.who)}" data-k="t${c.who}"${mark(s, c.who, tip)}><span>${c.name}</span>${courseSvg(c, months)}</div>`;
    })
    .join("");
  const rows = Math.ceil(team.length / 7);
  const axis = Array.from({ length: rows }, () => "<div><b>100</b><b>0</b><b>−100</b></div>").join("");
  const label = `Score trend by consultant, ${spanName(months)}: ${team.map((c) => `${c.name} ${c.path.length ? way(c.by) : "no surveys"}`).join(", ")}`;
  return panel(4, s, at(23, 139, 1371, 601), `<div class="axis">${axis}</div><div class="cells">${cells}</div><p class="rep__foot">Each line runs from ${MONTHS[months[0]]} to ${MONTHS[months.at(-1)!]}</p>`, label);
}
function storeTrend(s: State, months: number[]): string {
  const line = path(months, undefined, arrived(s));
  const values = line.map(([, v]) => v);
  const low = Math.floor((Math.min(...values) - 1) / 10) * 10;
  const high = Math.ceil(Math.max(...values) / 10) * 10;
  const [w, h] = [1267, 145];
  const X = (m: number): number => (months.length < 2 ? w / 2 : ((m - months[0]) / (months.length - 1)) * w);
  const Y = (v: number): number => ((high - v) / (high - low)) * h;
  const points = line.map(([m, v]): [number, number] => [X(m), Y(v)]);
  const d = smooth(points);
  const area = points.length > 1 ? `<path class="fill" d="${d}L${w} ${h}L0 ${h}Z"/>` : "";
  const marks = line
    .map(([m, v]) => `<span class="pt" data-k="d${m}" style="left:${((100 * X(m)) / w).toFixed(2)}%;top:${((100 * Y(v)) / h).toFixed(2)}%" data-tip="${MONTHS[m]}: ${v.toFixed(1)}|${num(tally([m], undefined, arrived(s)).n)} surveys"><b>${whole(v)}</b></span><span class="mo" style="left:${((100 * X(m)) / w).toFixed(2)}%">${MONTHS[m]}</span>`)
    .join("");
  const label = `Store average score: ${line.map(([m, v]) => `${MONTHS[m]} ${whole(v)}`).join(", ")}`;
  return panel(
    5,
    s,
    at(23, 742, 1371, 290),
    `<div class="area"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="grid" d="M0 0H${w}M0 ${h}H${w}${months.map((m) => `M${X(m).toFixed(1)} 0V${h}`).join("")}"/>${area}<path class="line" d="${d}"/>${points.length === 1 ? `<path class="dots" d="${d}"/>` : ""}</svg><b class="lo">${low}</b><b class="hi">${high}</b>${marks}</div>`,
    label,
  );
}

/** Rows the table marks: strong and steady in green, and wide swings in red. The limits are made up. */
export const STRONG = 70;
export const STEADY = 5;
export const WIDE = 20;
export const flagOf = (c: Course): string => (c.swing === null ? "" : c.swing >= WIDE ? "wide" : c.average! >= STRONG && c.swing <= STEADY ? "steady" : "");
const SORTS: Record<string, [string, (c: Course) => number]> = {
  name: ["Consultant Name", (c) => c.who],
  avg: ["Avg Score", (c) => -(c.average ?? -1000)],
  swing: ["Volatility", (c) => -(c.swing ?? -1)],
};
function volatility(s: State, team: Course[]): string {
  const by = SORTS[s.sort] ? s.sort : "name";
  const list = [...team].sort((a, b) => SORTS[by][1](a) - SORTS[by][1](b) || a.who - b.who);
  const head = Object.entries(SORTS)
    .map(([key, [name]]) => `<th scope="col" aria-sort="${key === by ? (key === "name" ? "ascending" : "descending") : "none"}"><button type="button" class="sorts" data-k="o-${key}" data-set="${patch({ sort: key })}">${name}</button></th>`)
    .join("");
  const rows = list
    .map((c) => `<tr class="${flagOf(c)}${dim(s, c.who)}" data-k="r${c.who}"${mark(s, c.who, `${c.name}: ${c.swing === null ? "too few months" : `swings ${whole(c.swing)} points`}|${c.path.length} months of scores`)}><th scope="row">${c.name}</th><td>${c.average === null ? "" : c.average.toFixed(1)}</td><td>${c.swing === null ? "" : c.swing.toFixed(1)}</td></tr>`)
    .join("");
  const on = s.chart === 6;
  return (
    `<div class="rep__panel rep__panel--6" style="${at(1407, 186, 511, 846)}"><div class="rep__head"><h4>${chartOf(6).title}</h4><button type="button" class="tag" aria-pressed="${on}" aria-label="Chart 6, ${chartOf(6).title}: how it works" data-set="${patch({ chart: 6, measure: "" })}">6</button></div>` +
    `<div class="rep__plot"><table class="vol"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div></div>`
  );
}

// ---------- Advocates required ----------

/** From this many, a block is pink. The real report’s own rule can’t be read off the picture. */
export const MANY = 10;
function required(s: State, team: Reading[]): string {
  const tops = [164, 466, 771];
  return STARS.map(([n], i) => {
    const list = team.filter((r) => r.need[i]).sort((a, b) => b.need[i]! - a.need[i]! || a.who - b.who);
    const all = list.reduce((t, r) => t + r.need[i]!, 0);
    const blocks = list
      .map((r) => `<div class="block${r.need[i]! >= MANY ? " many" : ""}${dim(s, r.who)}" data-k="b${n}-${r.who}" style="flex-grow:${r.need[i]}"${mark(s, r.who, `${r.name}: ${r.need[i]} more advocates|From ${whole(r.score!)} to ${n} stars, at ${STARS[i][1]}`)}><b>${r.name}</b><span>${r.need[i]}</span></div>`)
      .join("");
    const label = `${chartOf(7 + i).title}: ${list.length ? list.map((r) => `${r.name} ${r.need[i]}`).join(", ") : "none"}. ${num(all)} in all`;
    return panel(7 + i, s, at(0, tops[i], 1912, 297), `<div class="blocks-row">${blocks || '<p class="none">Everyone is there</p>'}</div>`, label, chartOf(7 + i).title, "<p>by Consultant Name</p>");
  }).join("");
}

// ---------- The page around the charts ----------

const HEAD = [
  { fresh: [96, 57, 161, 69], nav: [297, 418, 537], ny: 63, nw: 108, nh: 56, title: [765, 62, 404, 50], when: [857, 117, 220, 34], qtr: [1465, 70, 122, 108], month: [1608, 70, 269, 108], monthName: "Month" },
  { fresh: [105, 58, 162, 70], nav: [308, 429, 549], ny: 65, nw: 107, nh: 56, title: [792, 71, 240, 50], when: [1039, 81, 286, 34], qtr: [1450, 58, 133, 109], month: [1615, 58, 260, 109], monthName: "Months" },
  { fresh: [113, 11, 176, 76], nav: [334, 465, 594], ny: 16, nw: 112, nh: 60, title: [815, 12, 460, 52], when: [935, 71, 220, 34], qtr: [1469, 11, 143, 117], month: [1632, 11, 280, 117], monthName: "Months" },
] as const;
type Box = readonly [number, number, number, number];
const box = (b: Box): string => at(b[0], b[1], b[2], b[3]);

function head(s: State, page: number, months: number[]): string {
  const h = HEAD[page];
  const [qk, mk] = page === 1 ? (["tq", "tm"] as const) : (["q", "m"] as const);
  const quarter = s[qk];
  const month = months.length === 1 ? months[0] : -1;
  const inQuarter = [...MONTHS.keys()].filter((m) => !quarter || quarterOf(m) === quarter);
  const option = (v: number, name: string, on: boolean): string => `<option value="${v}"${on ? " selected" : ""}>${name}</option>`;
  // Once the real page covers a slicer, nothing should be able to land on it.
  const under = (b: Box): string => (s.cut * 19.2 < b[0] ? " inert" : "");
  const nav = PAGES.map((p, i) => `<button type="button" class="rep__nav" data-k="n${i}" style="${at(h.nav[i], h.ny, h.nw, h.nh)}" aria-pressed="${i === page}" data-set="${patch({ page: i, chart: 3 * i + 1, measure: "" })}">${p.name}</button>`).join("");
  return (
    `<p class="rep__sample" style="${at(6, h.fresh[1], h.fresh[0] - 12, h.fresh[3])}">Sample data</p>` +
    `<p class="rep__fresh" style="${box(h.fresh)}"><b>Last Refresh</b> ${TODAY.split("-").reverse().join("/")}</p>` +
    `<div class="rep__navs" role="group" aria-label="Report pages">${nav}</div>` +
    `<h3 class="rep__title" style="${box(h.title)}">${PAGES[page].title}</h3><p class="rep__when" style="${box(h.when)}">${periodName(months)}</p>${page === 0 ? `<p class="rep__by" style="${at(857, 158, 220, 28)}">By Consultant</p>` : ""}` +
    `<label class="rep__slicer" style="${box(h.qtr)}"${under(h.qtr)}>Qtr <select data-bind="${qk}">${option(0, "All", !quarter)}${option(1, "Q1", quarter === 1)}${option(2, "Q2", quarter === 2)}</select></label>` +
    `<label class="rep__slicer" style="${box(h.month)}"${under(h.month)}>${h.monthName} <select data-bind="${mk}">${option(-1, "All", month < 0)}${inQuarter.map((m) => option(m, MONTHS[m], m === month)).join("")}</select></label>`
  );
}

/** One page of the report. */
export function reportPage(s: State, page: number): string {
  const months = monthsOn(s, page);
  const sent = arrived(s);
  const people = [...TEAM.keys()];
  if (page === 1) {
    const team = people.map((w) => course(months, w, sent)).filter((c) => c.path.length);
    return head(s, page, months) + trends(s, team, months) + storeTrend(s, months) + volatility(s, team);
  }
  const team = people.map((w) => read(months, w, sent));
  return head(s, page, months) + (page === 0 ? scores(s, team) + volume(s, team) + counts(s, team) : required(s, team));
}

/** The open page. Without a script to change pages, all three. */
export const report = (s: State): string =>
  PAGES.map((p, i) => (s.whole || i === s.page ? `<div class="rep__page rep__page--${i + 1}" data-k="page${i}"${i === s.page ? "" : " data-off"} role="group" aria-label="${p.name} page">${reportPage(s, i)}</div>` : "")).join("");
