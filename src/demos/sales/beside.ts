// The words beside the working copy: what the open page answers, one product followed through it, and how a chart works.
import { count, esc, num, patch } from "../lib/html.ts";
import { PAGES, chartOf, unsure } from "./charts.ts";
import { JUNE, MONTHS, POINTS, PRODUCTS, STORES } from "./data.ts";
import type { State } from "./demo.ts";
import { course, monthsName, pointsOf, read, readAll, starsOf, type Reading, type Span } from "./model.ts";
import { beaten, running, timeOn } from "./report.ts";
import { MODEL, SOURCES, arrived } from "./sent.ts";
import { percent } from "./values.ts";

export const list = (names: string[]): string => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
/** “2 mobile plans”, “1 smartwatch” or “1 accessory”. Pre-Paid keeps the capitals that Telstra gives it. */
export function several(n: number, name: string): string {
  const many = name.replace(/^[A-Z](?=[a-z]+\b(?!-))/, (first) => first.toLowerCase());
  return `${num(n)} ${n === 1 ? many.replace(/ies$/, "y").replace(/(?<=ch)es$|s$/, "") : many}`;
}
export const some = (n: number, product: number): string => several(n, PRODUCTS[product]);
export const starsName = (n: number): string => (n ? count(n, "star") : "no stars");
const names = (rows: Reading[]): string => list(rows.map((r) => r.name));
/** The last month that is over, if the span has one. */
const settled = (time: Span): number | undefined => time.months.filter((m) => m !== JUNE || !running(time)).at(-1);

/** What the page says about the whole store. */
export function storeWords(s: State): string {
  const time = timeOn(s);
  const sale = arrived(s);
  const all = readAll(s.store, time, sale);
  const store = `<b>${STORES[s.store]}</b>`;
  if (s.page === 0) {
    const points = pointsOf(all);
    const short = all.filter((r) => r.need).sort((a, b) => b.need! - a.need!);
    const next = !short.length ? "There is nothing left to push." : time.left ? `${short[0].name} need the most from here: <b>${short[0].need!.toFixed(1)}</b> a day.` : `${names(short)} fell short.`;
    return `${store} has reached <b>${all.length - short.length}</b> of its ${all.length} targets for ${monthsName(time.months)}. That is ${points} points, and ${starsName(starsOf(points))}. ${next}`;
  }
  if (s.page === 1) {
    if (!time.left) return `${monthsName(time.months)} ${time.months.length === 1 ? "is" : "are"} over, so each projection is simply what ${store} sold. Pull the tape back to see June while it was still running.`;
    const miss = all.filter((r) => r.way === "down");
    return `At this rate, ${store} ends on target for <b>${all.length - miss.length}</b> of its ${all.length} products. ${miss.length ? `${names(miss)} fall short.` : "None fall short."}`;
  }
  const last = settled(time);
  if (time.months.length < 2 || last === undefined) return "One month is a number, not a trend. Choose more months to see the direction.";
  const met = (month: number): number => PRODUCTS.filter((_, p) => course(s.store, p, time, sale).some((m) => m.month === month && m.sold >= m.target)).length;
  return `In ${MONTHS[last]}, ${store} reached <b>${met(last)}</b> of its 8 monthly targets, against ${met(time.months[0])} in ${MONTHS[time.months[0]]}.${running(time) ? ` June has ${count(time.left, "day")} to run, so its points still sit low.` : ""}`;
}

/** The same page, about one product. */
export function productWords(s: State): string {
  const time = timeOn(s);
  const r = read(s.store, s.product, time, arrived(s));
  const name = `<b>${r.name}</b>`;
  const beside = `The cohort is at ${percent(r.cohort, 0)}.`;
  if (s.page === 0)
    return r.need === null
      ? `${name}: ${num(r.sold)} sold, of ${num(r.target)}. The target is reached, and it gives ${POINTS[r.product]} points. ${beside}`
      : `${name}: ${num(r.sold)} sold, of ${num(r.target)}. ${time.left ? `The other ${num(r.target - r.sold)} take ${r.need.toFixed(1)} a day for ${count(time.left, "day")}.` : `That is ${num(r.target - r.sold)} short.`} ${beside}`;
  if (s.page === 1)
    return `${name} sell ${r.rate.toFixed(1)} a day${r.need === null ? ", and have reached their target" : `, and need ${r.need.toFixed(1)}`}. At this rate they end on ${num(r.projection)} of ${num(r.target)}, a PACE of ${percent(r.pace, 0)}.`;
  const months = course(s.store, s.product, time, arrived(s));
  const last = months.find((m) => m.month === settled(time)) ?? months[0];
  return `${name} reached their target in ${beaten(months)} of ${count(months.length, "month")}. ${MONTHS[last.month]} sold ${num(last.sold)} of ${num(last.target)}.`;
}

export const pick = (key: string, label: string, options: [number, string][], now: number): string =>
  `<label class="needs-js" data-k="l-${key}"><span>${label}</span> <select data-k="s-${key}" data-bind="${key}">${options.map(([v, name]) => `<option value="${v}"${v === now ? " selected" : ""}>${name}</option>`).join("")}</select></label>`;
export const storePick = (s: State): string => pick("store", "Store", STORES.map((name, i) => [i, name]), s.store);
export const productPick = (s: State): string => pick("product", "Product", [[-1, "All products"], ...PRODUCTS.map((name, i): [number, string] => [i, name])], s.product);

export function dashboardSide(s: State): string {
  const c = chartOf(s.chart);
  const sale = arrived(s);
  // Mostly the real page on show: its numbers are masked, so the made-up ones stay out of the words beside it.
  const real = s.cut < 50 && s.real.length > 0;
  return (
    `<h3 data-k="h">${PAGES[s.page].asks}</h3><p data-k="store"${s.product < 0 || real ? "" : ' class="yields"'}>${real ? 'This is the page as I built it, with its names and numbers masked.<span class="nums"> The blue numbers explain its charts too.</span>' : storeWords(s)}</p>` +
    (sale && !real ? `<p data-k="sent" class="note">This includes the ${some(sale.units, sale.product)} you sold. <button type="button" class="undo" data-set="${patch({ stop: SOURCES })}">Take ${sale.units === 1 ? "it" : "them"} out</button></p>` : "") +
    `<div class="btns needs-js" data-k="walk"><button type="button" class="btn btn--main" data-k="b-walk" data-step="1">Walk through it</button><button type="button" class="btn" data-k="b-play" data-play>${s.play ? "Stop" : "Play June"}</button></div>` +
    (real
      ? ""
      : `<div class="send send--sales" data-k="pick">${storePick(s)}${productPick(s)}</div>` + `<p data-k="who" class="follow${s.product < 0 ? " follow--hint" : ""} needs-js">${s.product < 0 ? "Or press any bar, block, gauge or line." : productWords(s)}</p>`) +
    `<div class="behind" data-k="behind"><p class="behind__ask"><span class="tag">${c.n}</span> ${esc(c.ask)}</p><p>${esc(c.how)}${c.guess ? ` ${esc(c.guess)} ${unsure()}` : ""}</p>` +
    `<div class="btns"><a class="btn btn--small" data-k="go-model" data-go="model" href="#model">Its tables</a><a class="btn btn--small" data-k="go-flow" data-go="flow" href="#flow" data-set="${patch({ stop: MODEL, fault: "" })}">Its code</a></div></div>`
  );
}
