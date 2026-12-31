// The working copy of the report, on a page 1,920 units wide. The 2024 page kept each chart roughly where it stands here.
// Three colours, and each says one thing: green is Aboriginal and Torres Strait Islander people, grey is everyone they are
// compared with, and orange is the gap between the two.
import { at, spread } from "../lib/drawing.ts";
import { esc, num, patch } from "../lib/html.ts";
import { CHARTS, KEYS, PAGES, chartOf } from "./charts.ts";
import { AGES, ALL, AREAS, BY_AGE, BY_AREA, BY_SEX, COUNSELLOR, DEATHS, DISTRESS, DISTRESS_NON, ESTIMATE, GAP, GAP_LIMITS, GP, LIFE, LIFE_NON, LIFE_PERIODS, LIFE_PLACES, MEASURED, PLACES, PREJUDICE, PREJUDICE_NON, PREJUDICE_YEARS, RATE, RATE_NON, REASONS, SEXES, SPLIT_FROM, WINDOWS, type Missed } from "./data.ts";
import type { State } from "./demo.ts";
import { countOf, inWords, lifeFor, placeName, ranks, standing, start, topOf, type Cell } from "./model.ts";
import { NSW_GOVERNMENT } from "./logo.ts";
import { FRAME, SHAPES } from "./shapes.ts";

const wide = (x: number): string => `${(100 * x).toFixed(2)}%`;
const most = (list: Cell[]): number => Math.max(...list.map((v) => v ?? 0));
/** “2018 to 2022” becomes “2018-22”, for the foot of a chart. */
export const brief = (period: string): string => period.replace(/ to (?:\d\d)?(\d\d)$/, "-$1");
/** Keeps “2018-19” on one line. */
const tie = (text: string): string => `<span class="tie">${text}</span>`;
/** How far a bar goes across the room it has. */
const reach = (v: number, top: number): string => (top ? v / top : 0).toFixed(4);
export const times = (a: number, b: number): string => (a / b).toFixed(1);
export const thousands = (n: number): string => num(1000 * n);
/** The period picked on the first page, counted among all ten. */
export const windowOf = (s: State): number => SPLIT_FROM + s.years;

const tag = (s: State, n: number, where = ""): string =>
  `<button type="button" class="tag"${where} aria-pressed="${s.chart === n}" aria-label="Chart ${n}, ${esc(chartOf(n).title)}: how it works" data-set="${patch({ chart: n, measure: "" })}">${n}</button>`;

/** How far across the page the working copy goes, before the 2024 page takes over. */
const line2024 = (s: State): number => 19.2 * s.cut;
/** A clear spot beside each chart on the 2024 page: how far across its right edge is, and how far down its top. */
const SPOTS: Record<number, [number, number]> = { 1: [543, 6], 2: [1757, 2], 3: [495, 697], 4: [1419, 697], 5: [975, 10], 6: [975, 615], 7: [1677, 55], 8: [1879, 609] };
const NUMBER = 64;
/** A chart’s number stands beside the chart that shows. Where the line cuts this copy short, the number keeps to the left of it. */
function numberAt(s: State, n: number, [x, y, w]: number[]): string {
  const [line, right] = [line2024(s), x + w];
  if (s.cut === 100 || !SPOTS[n] || right <= line) return "";
  const [across, down] = SPOTS[n];
  if (across - NUMBER > line) return ` style="--right:${right - across};--top:${down - y}"`;
  // Too close to the title to stand beside it, or on the switch that chart 2 has
  return n === 2 || line - NUMBER < x + 600 ? " hidden" : ` style="--right:${Math.round(right - line + 16)}"`;
}

interface Head {
  title: string;
  under: string;
  tools?: string;
}
function panel(s: State, n: number, name: string, box: string, head: Head, inside: string, label: string): string {
  const place = [...box.matchAll(/:(\d+)/g)].map((m) => +m[1]);
  // The 2024 page covers all of it, so nothing in it can be pressed or read but its number
  const under = line2024(s) <= place[0] ? " is-under" : "";
  return (
    `<section class="rep__panel rep__panel--${name}${under}" data-k="c${n}" style="${box}"><div class="rep__head"><h4>${esc(head.title)}</h4><p>${esc(head.under)}</p>${head.tools ?? ""}${tag(s, n, numberAt(s, n, place))}</div>` +
    `<div class="rep__plot" role="img" aria-label="${esc(label)}">${inside}</div></section>`
  );
}

const press = (set: Partial<State>, tip: string): string => ` data-set="${patch(set)}" data-tip="${esc(tip)}"`;
const tips = (tip: string): string => ` data-tip="${esc(tip)}"`;

// ---------- Lines ----------

interface Plot {
  lo: number;
  hi: number;
  /** How many periods share the width. */
  n: number;
}
const X = (p: Plot, i: number): number => (i + 0.5) / p.n;
const Y = (p: Plot, v: number): number => (p.hi - v) / (p.hi - p.lo);
/** A scale that ends on a round number, in at most four steps. */
function scale(top: number): { hi: number; step: number } {
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((x) => top / x <= 4)!;
  return { hi: step * Math.ceil(top / step), step };
}
const point = (p: Plot, i: number, v: number): string => `${(1000 * X(p, i)).toFixed(0)} ${(1000 * Y(p, v)).toFixed(1)}`;
const line = (p: Plot, values: Cell[]): string => values.map((v, i) => (v === null ? "" : `${i && values[i - 1] !== null ? "L" : "M"}${point(p, i, v)}`)).join("");
const band = (p: Plot, limits: [number, number][]): string => `M${limits.map(([lo], i) => point(p, i, lo)).join("L")}L${limits.map(([, hi], i) => point(p, i, hi)).reverse().join("L")}Z`;
const drawn = (inside: string): string => `<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${inside}</svg>`;
const rungs = (p: Plot, steps: number[], show: (v: number) => string): string => steps.map((v) => `<i class="rung" style="top:${wide(Y(p, v))}"><b>${show(v)}</b></i>`).join("");
const feet = (p: Plot, names: string[], on = -1): string => `<div class="feet">${names.map((n, i) => `<b class="${i === on ? "on" : ""}" style="left:${wide(X(p, i))}">${n}</b>`).join("")}</div>`;
const spot = (p: Plot, i: number, v: number, cls: string): string => `<i class="h-pip ${cls}" style="left:${wide(X(p, i))};top:${wide(Y(p, v))}"></i>`;
const says = (p: Plot, i: number, v: number, text: string, cls = ""): string => `<b class="h-said ${cls}" style="left:${wide(X(p, i))};top:${wide(Y(p, v))}">${text}</b>`;
/** A name at the end of each line, pushed apart where two lines end close together. */
function ends(p: Plot, list: [name: string, value: number, cls: string][], gap = 0.13): string {
  const order = [...list.keys()].sort((a, b) => list[b][1] - list[a][1]);
  const ys = spread(order.map((i) => Y(p, list[i][1])), gap, 0.02, 0.98);
  return order.map((i, k) => `<span class="end ${list[i][2]}" style="top:${wide(ys[k])}">${list[i][0]}</span>`).join("");
}
/** An upright line from one limit to the other. */
const margin = (p: Plot, i: number, lo: number, hi: number, cls = ""): string => `<i class="bar95 ${cls}" style="left:${wide(X(p, i))};top:${wide(Y(p, hi))};height:${wide(Y(p, lo) - Y(p, hi))}"></i>`;

// ---------- 1. Suicide analysis ----------

const sexesAt = (s: State): [number, number] => [BY_SEX[0][s.years][s.place], BY_SEX[1][s.years][s.place]];
/** Under this many, one death more or less changes the answer. */
export const FEW = 20;
function bySex(s: State, box: string): string {
  const rows = BY_SEX.map((sex) => sex.map((row) => row[s.place]));
  const { hi, step } = scale(most(rows.flat()));
  const p: Plot = { lo: 0, hi, n: 5 };
  const names = WINDOWS.slice(SPLIT_FROM);
  const [m, f] = sexesAt(s);
  // Two points close together: the lower one has its number under it, or to its right at the foot of the chart
  const under = (x: number, i: number): string => (rows[x][i] < rows[1 - x][i] && rows[1 - x][i] - rows[x][i] <= 0.2 * hi ? (rows[x][i] < 0.16 * hi ? " low" : " under") : "");
  const slots = names.map((name, i) => `<i class="slot${i === s.years ? " on" : ""}" style="left:${wide(i / 5)};width:20%"${press({ years: i }, `${name}|${rows[0][i]} males, ${rows[1][i]} females`)}></i>`).join("");
  const label = `Suicide deaths by sex: ${names.map((name, i) => `${name}, ${rows[0][i]} males and ${rows[1][i]} females`).join("; ")}`;
  const title = f >= FEW ? `${times(m, f)} times as many males as females` : `${num(m)} ${m === 1 ? "male" : "males"}, and ${num(f)} ${f === 1 ? "female" : "females"}`;
  return panel(
    s, 1, "sex", box,
    { title, under: "Suicide deaths by sex, over five years" },
    `<div class="lines">${rungs(p, Array.from({ length: hi / step + 1 }, (_, i) => i * step), num)}${slots}${drawn(rows.map((r, x) => `<path class="ln sex${x}" d="${line(p, r)}"/>`).join(""))}` +
      rows.map((r, x) => r.map((v, i) => spot(p, i, v, `sex${x}${i === s.years ? " on" : ""}`)).join("") + [...new Set([0, s.years, 4])].map((i) => says(p, i, r[i], num(r[i]), (i === s.years ? "on" : "") + under(x, i))).join("")).join("") +
      ends(p, SEXES.map((name, x) => [name, rows[x][4], `sex${x}`])) +
      `</div>${feet(p, names.map(brief), s.years)}`,
    label,
  );
}

/** Where each name sits on the map. The ACT and Tasmania have no room, so their names stand in the sea. */
const NAMES_AT: [number, number][] = [[83, 64], [73.4, 80.4], [80, 34], [21, 46], [54, 57], [66.4, 93.6], [97, 78], [50, 27]];
const IN_THE_SEA = [5, 6];
/** A place’s shade: the lowest figure is palest, and the highest is darkest. */
const shade = (v: number, values: Cell[]): number => {
  const known = values.filter((x) => x !== null) as number[];
  const [lo, hi] = [Math.min(...known), Math.max(...known)];
  return hi === lo ? 1 : (v - lo) / (hi - lo);
};
const byPlace = (s: State): Cell[] => (s.by === "rate" ? RATE : DEATHS)[windowOf(s)].slice(0, ALL);
function states(s: State, box: string): string {
  const values = byPlace(s);
  const rate = s.by === "rate";
  const show = (v: Cell): string => (v === null ? "np" : rate ? v.toFixed(1) : num(v));
  const order = [...values.keys()].sort((a, b) => (values[b] ?? -1) - (values[a] ?? -1));
  const tone = (p: number): string => (values[p] === null ? "" : `--t:${(100 * shade(values[p]!, values)).toFixed(0)}%`);
  const tip = (p: number): string => `${placeName(p)}|${values[p] === null ? "The rate isn’t published" : `${show(values[p])} ${rate ? "per 100,000" : "deaths"}`}`;
  const lands = SHAPES.map((d, p) => `<path class="land${values[p] === null ? " np" : ""}" data-k="l${p}" d="${d}" style="${tone(p)}"${press({ place: p }, tip(p))}/>`).join("");
  // Below about half way, black reads better on the shade than white does
  const names = PLACES.map(({ short }, p) => `<b class="${values[p] === null || IN_THE_SEA.includes(p) || shade(values[p]!, values) < 0.53 ? "" : "pale"}" style="left:${NAMES_AT[p][0]}%;top:${NAMES_AT[p][1]}%">${short}</b>`).join("");
  const top = most(values);
  const rows = order
    .map((p) => `<div class="lane${p === s.place ? " here" : ""}" data-k="r${p}"${press({ place: p }, tip(p))}><span>${PLACES[p].short}</span>${values[p] === null ? "<b>Not published</b>" : `<i style="--p:${reach(values[p]!, top)};${tone(p)}"></i><b>${show(values[p])}</b>`}</div>`)
    .join("");
  const first = topOf(values);
  const by = (id: State["by"], name: string): string => `<button type="button" data-k="by-${id}" aria-pressed="${s.by === id}" data-set="${patch({ by: id })}">${name}</button>`;
  const period = WINDOWS[windowOf(s)];
  return panel(
    s, 2, "map", box,
    {
      title: `${placeName(first)} has the ${rate ? "highest rate" : "most deaths"}`,
      under: rate ? `Age-adjusted suicide deaths per 100,000, ${brief(period)}` : `Number of suicide deaths, ${period}`, // Short, because the switch sits beside it
      tools: `<span class="two needs-js" role="group" aria-label="Show">${by("count", "Count")}${by("rate", "Rate")}</span>`,
    },
    `<div class="land__map"><svg viewBox="${FRAME}" aria-hidden="true">${rate ? STRIPES : ""}${lands}<path class="land__here" d="${SHAPES[s.place]}"/></svg>${names}</div>` +
      `<div class="lanes">${rows}</div>`,
    `${rate ? "Suicide deaths per 100,000 people" : "Suicide deaths"}, ${period}: ${order.map((p) => `${placeName(p)} ${values[p] === null ? "not published" : show(values[p])}`).join(", ")}`,
  );
}

/** For a place without a published rate. Only rates have gaps, so a map of counts goes without. */
const STRIPES = `<defs><pattern id="np" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="22" height="22" fill="#eef1f2"/><path d="M0 0V22" stroke="#a9b3ba" stroke-width="7"/></pattern></defs>`;

function byAge(s: State, box: string): string {
  const values = BY_AGE.map((age) => age[s.years][s.place]);
  const total = values.reduce((a, b) => a + b, 0);
  const top = most(values);
  const first = values.indexOf(top);
  const rows = AGES.map(
    (name, i) =>
      `<div class="lane${i === first ? " h-top" : ""}" data-k="a${i}"${tips(`Ages ${name}|${num(values[i])} of ${num(total)} deaths`)}><span>${name}</span><i style="--p:${reach(values[i], top)}"></i><b>${num(values[i])}<small>${total ? `${Math.round((100 * values[i]) / total)}%` : ""}</small></b></div>`,
  ).join("");
  const title = total < FEW ? "Too few deaths to compare ages" : `Ages ${AGES[first]} are the largest group`;
  return panel(s, 3, "age", box, { title, under: `Suicide deaths by age group, ${WINDOWS[windowOf(s)]}` }, `<div class="lanes">${rows}</div>`, `Suicide deaths by age group, ${WINDOWS[windowOf(s)]}: ${AGES.map((name, i) => `${name}, ${values[i]}`).join("; ")}`);
}

const AREA_SAYS = ["Major cities have the most deaths", "Regional areas have the most deaths", "Remote areas have the most deaths"];
const AREA_ALL = ["All of them were in major cities", "All of them were in regional areas", "All of them were in remote areas"];
function byArea(s: State, box: string): string {
  const rows = BY_AREA.map((area) => area.map((row) => row[s.place]));
  const now = rows.map((r) => r[s.years]);
  const top = most(rows.flat());
  const names = WINDOWS.slice(SPLIT_FROM);
  const first = now.indexOf(most(now));
  const alone = now.every((v, i) => i === first || !v);
  const cells = AREAS.map((name, a) => {
    const none = rows[a][0] === null;
    const columns = rows[a]
      .map((v, i) => `<i class="pole${i === s.years ? " on" : ""}"${press({ years: i }, `${name}, ${names[i]}|${num(v ?? 0)} deaths`)}><u style="height:${wide(top ? (0.82 * (v ?? 0)) / top : 0)}">${i === s.years ? `<b>${num(v ?? 0)}</b>` : ""}</u></i>`)
      .join("");
    return `<div class="h-kind${a === first ? " h-top" : ""}" data-k="g${a}"><h5>${name}</h5>${none ? `<p>${esc(`${inWords(s.place).replace(/^the/, "The")} has no areas like this`)}</p>` : `<div>${columns}</div><small><span>${brief(names[0])}</span><span>${brief(names[4])}</span></small>`}</div>`;
  }).join("");
  return panel(
    s, 4, "area", box,
    { title: (alone ? AREA_ALL : AREA_SAYS)[first], under: "Suicide deaths by remoteness, over five years" },
    `<div class="h-kinds">${cells}</div>`,
    `Suicide deaths by remoteness, ${WINDOWS[windowOf(s)]}: ${AREAS.map((name, a) => `${name}, ${now[a] === null ? "none of these areas" : now[a]}`).join("; ")}`,
  );
}

// ---------- 2. Areas of focus ----------

export const REASON_SAYS = ["being too busy", "time and travel", "cultural safety", "cost"];
const ROUGH = ["", "Use with caution: too few people were asked to be sure", "Too unreliable for most uses"];
/** The reason with a name that most people gave. */
export const topReason = (m: Missed, place: number): number => m.reasons.slice(0, 4).reduce((best, r, i, all) => (r[place]! > all[best][place]! ? i : best), 0);
function reasons(s: State, n: number, name: string, box: string, m: Missed, who: string, whom: string): string {
  const values = m.reasons.map((r) => r[s.place]!);
  // One scale for both charts, so a bar means the same in each
  const top = most([...GP.reasons, ...COUNSELLOR.reasons].map((r) => r[s.place]));
  const rows = REASONS.map((reason, i) => {
    const rough = m.reasonRough[i][s.place];
    return `<div class="lane rough${rough}${i === REASONS.length - 1 ? " rest" : ""}" data-k="w${i}"${tips(`${reason}: ${thousands(values[i])} people|${ROUGH[rough] || "A reliable estimate"}`)}><span>${reason}</span><i style="--p:${reach(values[i], top)}"></i><b>${thousands(values[i])}</b></div>`;
  }).join("");
  const label = `Why ${who} didn’t see a ${whom}: ${REASONS.map((r, i) => `${r}, ${thousands(values[i])}`).join("; ")}`;
  return panel(s, n, name, box, { title: `${start(whom)}: ${REASON_SAYS[topReason(m, s.place)]} is the top named reason`, under: `Why ${thousands(m.people[s.place]!)} ${who} who needed a ${whom} didn’t go, 2018-19` }, `<div class="lanes">${rows}</div>`, label);
}

function prejudice(s: State, box: string): string {
  const p: Plot = { lo: 0, hi: 100, n: 3 };
  const of = (list: typeof PREJUDICE): { v: Cell[]; m: Cell[] } => ({ v: list.map((y) => y.share[s.place]), m: list.map((y) => y.margin[s.place]) });
  const [us, all] = [of(PREJUDICE), of(PREJUDICE_NON)];
  const bars = (d: typeof us, cls: string): string => d.v.map((v, i) => (v === null ? "" : margin(p, i, v - d.m[i]!, Math.min(100, v + d.m[i]!), cls) + spot(p, i, v, `${cls} on`))).join("");
  const slots = PREJUDICE_YEARS.map((y, i) => `<i class="slot" style="left:${wide(i / 3)};width:${wide(1 / 3)}"${tips(`${y}|${us.v[i] === null ? "Not published for this place" : `${us.v[i]}% ± ${us.m[i]}`}, against ${all.v[i]}% ± ${all.m[i]} of the general community`)}></i>`).join("");
  // The margins are tall, so no number stands on one: the first is to the left of its point and the last to the right. In between, one is past the end of its margin, and the other up to the left
  const said = (d: typeof us, i: number, cls: string): string => (d.v[i] === null ? "" : says(p, i, d.v[i]!, `${d.v[i]}%`, cls));
  const names = PREJUDICE_YEARS.map((_, i) => {
    if (i === 1) return (us.v[i] === null ? "" : says(p, i, us.v[i]! + us.m[i]!, `${us.v[i]}%`, "on")) + said(all, i, "aside");
    const side = i ? "side" : "side fore";
    return said(us, i, `on ${side}`) + said(all, i, side);
  }).join("");
  const missing = us.v[0] === null ? `<p class="h-blank">Not published before 2022</p>` : "";
  const label = `Adults who met racial prejudice in the past 6 months: ${PREJUDICE_YEARS.map((y, i) => `${y}, ${us.v[i] === null ? "not published" : `${us.v[i]}%`} against ${all.v[i]}% of the general community`).join("; ")}`;
  return panel(
    s, 7, "prejudice", box,
    { title: `${us.v[2]}% of adults met racial prejudice in 2022`, under: "Share who met it in the past 6 months, with 95% margins" },
    `<div class="lines">${rungs(p, [0, 25, 50, 75, 100], (v) => `${v}%`)}${slots}${drawn(`<path class="ln us" d="${line(p, us.v)}"/><path class="ln them" d="${line(p, all.v)}"/>`)}${bars(all, "them")}${bars(us, "us")}${names}${missing}</div>${feet(p, PREJUDICE_YEARS)}` +
      `<p class="keys"><span class="us">Aboriginal and Torres Strait Islander adults</span><span class="them">General community</span></p>`,
    label,
  );
}

function distress(s: State, box: string): string {
  const rows: [string, string, typeof DISTRESS, string][] = [
    ["us", "Aboriginal and Torres Strait Islander adults", DISTRESS, "2018-19"],
    ["them", "Non-Indigenous adults", DISTRESS_NON, "2017-18"],
  ];
  const bars = rows
    .map(([cls, who, d, year]) => {
      const [v, m] = [d.share[s.place]!, d.margin[s.place]!];
      return (
        `<div class="share ${cls}" data-k="${cls}"${tips(`${who}, ${year}|${v}% ± ${m}: ${thousands(d.people[s.place]!)} adults`)}><p>${who}<small>${year}</small></p>` +
        `<div><i style="width:${v}%"></i><u style="left:${v - m}%;width:${2 * m}%"></u><b style="left:${v + m}%">${v}%</b></div></div>`
      );
    })
    .join("");
  const [a, b] = [DISTRESS.share[s.place]!, DISTRESS_NON.share[s.place]!];
  return panel(s, 8, "distress", box, { title: `High distress is ${times(a, b)} times as common`, under: "Adults with high or very high distress, with 95% margins" }, `<div class="shares">${bars}</div>`, `Adults with high or very high psychological distress: ${a}% of Aboriginal and Torres Strait Islander adults, and ${b}% of non-Indigenous adults`);
}

// ---------- 3. Life expectancy ----------

const who = (sex: number): string => SEXES[sex].toLowerCase();
const fallback = (s: State): string => (lifeFor(s.place).own ? "" : `Australia, because ${inWords(s.place)} isn’t published. `);
function gapChart(s: State, box: string): string {
  const { at: here, place } = lifeFor(s.place);
  const rows = SEXES.map((_, x) => GAP[x].map((r) => r[here]));
  const p: Plot = { lo: 0, hi: 16, n: MEASURED };
  const periods = LIFE_PERIODS.slice(0, MEASURED);
  const [was, now] = [rows[s.sex][0], rows[s.sex][3]];
  const slots = periods.map((name, i) => `<i class="slot" style="left:${wide(i / MEASURED)};width:${wide(1 / MEASURED)}"${tips(`${name}|${rows[0][i].toFixed(1)} years for males, ${rows[1][i].toFixed(1)} for females`)}></i>`).join("");
  const trend =
    `<div class="lines">${rungs(p, [0, 4, 8, 12, 16], String)}${slots}${drawn(rows.map((r, x) => `<path class="ln gap${x === s.sex ? "" : " off"}" d="${line(p, r)}"/>`).reverse().join(""))}` +
    rows.map((r, x) => r.map((v, i) => spot(p, i, v, `gap${x === s.sex ? " on" : " off"}`)).join("")).join("") +
    [0, 1, 2, 3].map((i) => says(p, i, rows[s.sex][i], rows[s.sex][i].toFixed(1), rows[s.sex][i] >= rows[1 - s.sex][i] ? "on" : "on under")).join("") +
    ends(p, SEXES.map((name, x) => [name, rows[x][3], x === s.sex ? "on" : "off"])) +
    `</div>${feet(p, periods.map(brief))}`;
  // Every place with figures, the widest gap first
  const order = [...LIFE_PLACES.keys()].sort((a, b) => GAP[s.sex][3][b] - GAP[s.sex][3][a]);
  const spots = order
    .map((k) => {
      const [lo, hi] = GAP_LIMITS[s.sex][k];
      const v = GAP[s.sex][3][k];
      const own = LIFE_PLACES[k] !== ALL;
      const tip = `${placeName(LIFE_PLACES[k])}|${v.toFixed(1)} years, between ${lo.toFixed(1)} and ${hi.toFixed(1)}`;
      return `<div class="lane${LIFE_PLACES[k] === place ? " here" : ""}" data-k="p${k}"${own ? press({ place: LIFE_PLACES[k] }, tip) : tips(tip)}><span>${own ? PLACES[LIFE_PLACES[k]].short : "Australia"}</span><div><u style="left:${wide(lo / 16)};width:${wide((hi - lo) / 16)}"></u><i style="left:${wide(v / 16)}"></i></div><b>${v.toFixed(1)}</b></div>`;
    })
    .join("");
  const moved = Math.abs(was - now).toFixed(1);
  return panel(
    s, 9, "gap", box,
    { title: `The gap for ${who(s.sex)} has ${now < was ? "narrowed" : "widened"} by ${moved} years since ${brief(periods[0])}`, under: `${fallback(s)}Gap in life expectancy at birth, in years` },
    `<div class="pair"><div class="pair__a">${trend}</div><div class="pair__b"><h5>By place, ${brief(periods[3])}, ${who(s.sex)}</h5><div class="lanes">${spots}</div></div></div>`,
    `Gap in life expectancy in ${placeName(place)}: ${periods.map((name, i) => `${name}, ${rows[0][i]} years for males and ${rows[1][i]} for females`).join("; ")}. By place, for ${who(s.sex)}: ${order.map((k) => `${placeName(LIFE_PLACES[k])} ${GAP[s.sex][3][k]}`).join(", ")}`,
  );
}

function ahead(s: State, box: string): string {
  const { at: here } = lifeFor(s.place);
  const p: Plot = { lo: 0, hi: 16, n: LIFE_PERIODS.length };
  const rows = SEXES.map((_, x) => ESTIMATE[x].map((r) => r[here]));
  const real = SEXES.map((_, x) => GAP[x].map((r) => r[here]));
  const slots = LIFE_PERIODS.map((name, i) => `<i class="slot" style="left:${wide(i / p.n)};width:${wide(1 / p.n)}"${tips(`${name}|On the line: ${rows[0][i].toFixed(1)} years for males, ${rows[1][i].toFixed(1)} for females`)}></i>`).join("");
  const cut = (r: number[], from: number, to: number): Cell[] => r.map((v, i) => (i >= from && i <= to ? v : null));
  const paths = SEXES.map((_, x) => `<path class="ln gap${x === s.sex ? "" : " off"}" d="${line(p, cut(rows[x], 0, 3))}"/><path class="ln gap dash${x === s.sex ? "" : " off"}" d="${line(p, cut(rows[x], 3, 5))}"/>`).reverse().join("");
  const end = rows[s.sex][5];
  return panel(
    s, 10, "ahead", box,
    { title: `On this line, ${end.toFixed(1)} years remain by 2032`, under: lifeFor(s.place).own ? "The Commission’s straight line, in years" : "Australia: the Commission’s straight line, in years" },
    `<div class="lines">${rungs(p, [0, 8, 16], String)}${slots}${drawn(paths)}${real.map((r, x) => r.map((v, i) => spot(p, i, v, `gap${x === s.sex ? " on" : " off"}`)).join("")).join("")}<i class="goal" style="left:${wide(X(p, 5))}"></i>` +
      `${ends(p, SEXES.map((name, x) => [`${name} ${rows[x][5].toFixed(1)}`, rows[x][5], x === s.sex ? "on" : "off"]), 0.16)}<span class="aim">National target: no gap</span></div>${feet(p, LIFE_PERIODS.map(brief))}`,
    `The gap on a straight line: ${LIFE_PERIODS.map((name, i) => `${name}, ${rows[0][i]} years for males and ${rows[1][i]} for females`).join("; ")}. The national target is no gap.`,
  );
}

function life(s: State, box: string): string {
  const { at: here } = lifeFor(s.place);
  const us = LIFE[s.sex].map((r) => r[here]);
  const them = LIFE_NON[s.sex].map((r) => r[here]);
  const p: Plot = { lo: 60, hi: 90, n: MEASURED };
  const periods = LIFE_PERIODS.slice(0, MEASURED);
  const slots = periods.map((name, i) => `<i class="slot" style="left:${wide(i / p.n)};width:${wide(1 / p.n)}"${tips(`${name}|${us[i][0].toFixed(1)} years, between ${us[i][1].toFixed(1)} and ${us[i][2].toFixed(1)}. Non-Indigenous ${who(s.sex)}: ${them[i].toFixed(1)}`)}></i>`).join("");
  // Near the foot of the chart there is no room under a point. The first number goes above its point, the last beside it, and the gap’s a little higher
  const low = (v: number): boolean => v < 68;
  const mid = them[3] - (them[3] - us[3][0]) / (low(us[3][0]) ? 3 : 2);
  return panel(
    s, 11, "life", box,
    { title: `${us[3][0].toFixed(1)} years for ${who(s.sex)}, against ${them[3].toFixed(1)}`, under: lifeFor(s.place).own ? "Life expectancy at birth, with 95% limits" : "Australia: life expectancy at birth, with 95% limits" },
    `<div class="lines">${rungs(p, [60, 70, 80, 90], String)}${slots}${drawn(`<path class="band" d="${band(p, us.map(([, lo, hi]): [number, number] => [lo, hi]))}"/><path class="ln them" d="${line(p, them)}"/><path class="ln us" d="${line(p, us.map(([v]) => v))}"/>`)}` +
      `<i class="between" style="left:${wide(X(p, 3))};top:${wide(Y(p, them[3]))};height:${wide(Y(p, us[3][0]) - Y(p, them[3]))}"></i><b class="h-said side gap" style="left:${wide(X(p, 3))};top:${wide(Y(p, mid))}">${GAP[s.sex][3][here].toFixed(1)}</b>` +
      us.map(([v], i) => spot(p, i, v, "us on")).join("") + them.map((v, i) => spot(p, i, v, "them on")).join("") +
      [0, 3].map((i) => says(p, i, them[i], them[i].toFixed(1)) + says(p, i, us[i][0], us[i][0].toFixed(1), low(us[i][0]) ? (i ? "on side" : "on") : "on under")).join("") +
      `</div>${feet(p, periods.map(brief))}<p class="keys"><span class="us">Aboriginal and Torres Strait Islander ${who(s.sex)}</span><span class="them">Non-Indigenous ${who(s.sex)}</span></p>`,
    `Life expectancy at birth for ${who(s.sex)}: ${periods.map((name, i) => `${name}, ${us[i][0]} years for Aboriginal and Torres Strait Islander people and ${them[i]} for non-Indigenous people`).join("; ")}`,
  );
}

// ---------- The page around the charts ----------

interface Key {
  name: string;
  value: string;
  note: string;
  gap?: boolean;
  /** A small line of how it got there. */
  spark?: [Cell[], Cell[]?];
}
/** Four numbers that a reader wants first. */
export function keys(s: State): Key[] {
  const p = s.place;
  if (s.page === 0) {
    const w = windowOf(s);
    const [counts, rates] = [DEATHS[w].slice(0, ALL), RATE[w].slice(0, ALL)];
    const [r, o] = [RATE[w][p], RATE_NON[w][p]];
    // Three places have no published rate, so the five that do stand in, and say so
    const five = r === null;
    const [rate, other] = five ? [RATE[w][ALL]!, RATE_NON[w][ALL]!] : [r, o!];
    const at = five ? ALL : p;
    const note = five ? "The five places with a rate" : "";
    return [
      { name: "Suicide deaths", value: num(counts[p]), note: `${start(standing(ranks(counts)[p]!, ALL, "highest", "lowest"))} of ${ALL}, ${WINDOWS[w]}` },
      { name: "Deaths per 100,000 people", value: rate.toFixed(1), note: note || `${start(standing(ranks(rates)[p]!, countOf(rates), "highest", "lowest"))} of ${countOf(rates)} published`, spark: [RATE.slice(0, w + 1).map((x) => x[at]), RATE_NON.slice(0, w + 1).map((x) => x[at])] },
      { name: "Times the non-Indigenous rate", value: times(rate, other), note: note || `${rate.toFixed(1)} against ${other.toFixed(1)}`, gap: true },
      { name: `Since ${WINDOWS[0]}`, value: `${rate >= RATE[0][at]! ? "+" : "−"}${Math.abs(rate - RATE[0][at]!).toFixed(1)}`, note: note || `From ${RATE[0][at]!.toFixed(1)} to ${rate.toFixed(1)} per 100,000` },
    ];
  }
  if (s.page === 1) {
    const [now, all] = [PREJUDICE[2], PREJUDICE_NON[2]];
    return [
      { name: "Needed a GP and didn’t go", value: `${GP.share[p]!.toFixed(1)}%`, note: `± ${GP.margin[p]!.toFixed(1)}, ${tie("2018-19")}` },
      { name: "Needed a counsellor and didn’t go", value: `${COUNSELLOR.share[p]!.toFixed(1)}%`, note: `± ${COUNSELLOR.margin[p]!.toFixed(1)} of adults, ${COUNSELLOR.rough[p] ? "a rough estimate" : tie("2018-19")}` },
      { name: "Met racial prejudice", value: `${times(now.share[p]!, all.share[p]!)}<small>times as likely</small>`, note: `${now.share[p]}% against ${all.share[p]}%, 2022`, gap: true },
      { name: "In high distress", value: `${times(DISTRESS.share[p]!, DISTRESS_NON.share[p]!)}<small>times as likely</small>`, note: `${DISTRESS.share[p]}% against ${DISTRESS_NON.share[p]}%`, gap: true },
    ];
  }
  const { at: here } = lifeFor(p);
  const [v, lo, hi] = LIFE[s.sex][3][here];
  const [was, now] = [GAP[s.sex][0][here], GAP[s.sex][3][here]];
  return [
    { name: `Aboriginal and Torres Strait Islander ${who(s.sex)}`, value: `${v.toFixed(1)}<small>years</small>`, note: `Between ${lo.toFixed(1)} and ${hi.toFixed(1)}, ${tie("2020-22")}` },
    { name: `Non-Indigenous ${who(s.sex)}`, value: `${LIFE_NON[s.sex][3][here].toFixed(1)}<small>years</small>`, note: `Life expectancy, ${tie("2020-22")}` },
    { name: "The gap", value: `${now.toFixed(1)}<small>years</small>`, note: `Between ${GAP_LIMITS[s.sex][here][0].toFixed(1)} and ${GAP_LIMITS[s.sex][here][1].toFixed(1)}`, gap: true },
    { name: "Since 2005 to 2007", value: `${Math.abs(was - now).toFixed(1)}<small>years ${now < was ? "narrower" : "wider"}</small>`, note: `From ${was.toFixed(1)} to ${now.toFixed(1)}` },
  ];
}
function spark([us, them = []]: NonNullable<Key["spark"]>): string {
  const p: Plot = { lo: 0, hi: 1.1 * most([...us, ...them]), n: us.length };
  return `<svg class="rep__spark" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path class="ln them" d="${line(p, them)}"/><path class="ln us" d="${line(p, us)}"/></svg>`;
}

const option = (v: number, name: string, on: boolean): string => `<option value="${v}"${on ? " selected" : ""}>${name}</option>`;
/** Once the 2024 page covers a control, nothing should be able to land on it. */
const covered = (s: State, x: number): string => (line2024(s) <= x ? " inert" : "");
/** Where the page names start along the top row, then the page’s own control, and the logo at the end of it. */
const [TABS, PICK, LOGO] = [520, 1300, 1736];
/** The one control each page has of its own. */
function control(s: State): string {
  const box = at(PICK, 17, 400, 54);
  const under = covered(s, PICK);
  if (s.page === 0) return `<label class="rep__pick" style="${box}"${under}>Five years <select data-bind="years">${WINDOWS.slice(SPLIT_FROM).map((w, i) => option(i, w, i === s.years)).join("")}</select></label>`;
  if (s.page === 1) return `<p class="rep__pick" style="${box}">Surveys of 2018 to 2022</p>`;
  return `<div class="rep__pick" style="${box}"${under}><span class="two needs-js" role="group" aria-label="Sex">${SEXES.map((name, x) => `<button type="button" data-k="x${x}" aria-pressed="${x === s.sex}" data-set="${patch({ sex: x })}">${name}</button>`).join("")}</span></div>`;
}

const [LEFT, TOP, MIDDLE, FOOT] = [28, 100, 230, 656];
const [HIGH, LOW] = [410, 360];
/** Where the four key numbers start on each page. They stop short of the logo, and the longest name gets the most room. */
const CARDS = [[LEFT, 449, 870, 1291], [LEFT, 420, 870, 1291], [LEFT, 587, 962, 1337]];
const cardAt = (page: number, i: number): [number, number] => [CARDS[page][i], (CARDS[page][i + 1] ?? 1712) - 12 - CARDS[page][i]];
export function reportPage(s: State): string {
  const nav = PAGES.map((p, i) => `<button type="button" class="rep__nav" data-k="n${i}" style="${at(TABS + 240 * i, 17, 232, 54)}"${covered(s, TABS + 240 * i)} aria-pressed="${i === s.page}" data-set="${patch({ page: i, chart: CHARTS.find((c) => c.page === i)!.n, measure: "" })}">${p.name}</button>`).join("");
  const cards = keys(s)
    .map((k, i) => {
      const [x, w] = cardAt(s.page, i);
      return `<div class="rep__key4${k.gap ? " is-gap" : ""}" data-k="k${i}" style="${at(x, TOP, w, 114)}"${covered(s, x + w - 57)}><span>${k.name}</span><b>${k.value}</b><small>${k.note}</small>${k.spark ? spark(k.spark) : ""}${i === 3 ? tag(s, KEYS) : ""}</div>`;
    })
    .join("");
  const charts =
    s.page === 0
      ? bySex(s, at(LEFT, MIDDLE, 926, HIGH)) + states(s, at(970, MIDDLE, 922, HIGH)) + byAge(s, at(LEFT, FOOT, 926, LOW)) + byArea(s, at(970, FOOT, 922, LOW))
      : s.page === 1
        ? reasons(s, 5, "gp", at(LEFT, MIDDLE, 926, HIGH), GP, "people", "GP") + prejudice(s, at(970, MIDDLE, 922, HIGH)) + reasons(s, 6, "counsellor", at(LEFT, FOOT, 926, LOW), COUNSELLOR, "adults", "counsellor") + distress(s, at(970, FOOT, 922, LOW))
        : gapChart(s, at(LEFT, MIDDLE, 1864, HIGH)) + ahead(s, at(LEFT, FOOT, 926, LOW)) + life(s, at(970, FOOT, 922, LOW));
  return (
    `<p class="rep__name" style="${at(LEFT, 10, 480, 68)}"><b>${placeName(s.place)}</b><span>Mental health disparity analytics</span></p>` +
    `<div class="rep__gov${line2024(s) <= LOGO ? " is-under" : ""}" style="${at(LOGO, 37, 148, 156)}">${NSW_GOVERNMENT}</div>` +
    `<div class="rep__navs" role="group" aria-label="Report pages">${nav}</div>${control(s)}${cards}${charts}` +
    `<p class="rep__help" style="${at(LEFT, 1024, 1864, 48)}"><span>13YARN <b>13 92 76</b></span><span>Lifeline <b>13 11 14</b></span><small>Source: Productivity Commission, Closing the Gap Information Repository, October 2024. CC BY 4.0.</small></p>`
  );
}

/** The open page. Without a script to change pages, all three. */
export const report = (s: State): string =>
  PAGES.map((p, i) => (s.whole || i === s.page ? `<h3 class="sr" data-k="h${i}">${p.name}</h3><div class="rep__page" data-k="page${i}"${i === s.page ? "" : " data-off"} role="group" aria-label="${p.name} page">${reportPage({ ...s, page: i })}</div>` : "")).join("");
