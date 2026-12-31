// Why the report is worth opening: seven fair questions put the eight places in seven different orders. Then what it covers.
import { patch } from "../lib/html.ts";
import { list, pick } from "./beside.ts";
import { CHARTS } from "./charts.ts";
import { PLACES, WINDOWS } from "./data.ts";
import type { State } from "./demo.ts";
import { ASKS, LAST, countOf, inWords, near, nth, placeName, ranks, start, topOf, type Ask } from "./model.ts";
import { FILE_2024 } from "./tables.ts";

/** One plain table answers the first question. The other six come one by one, and then what they say together. */
export const EVERY = ASKS.length;
const figure = (a: Ask, p: number): string => a.values[p]!.toFixed(a.digits) + (a.unit === "%" ? "%" : "");
/** The places with a figure, the most first. */
export const order = (a: Ask): number[] => [...PLACES.keys()].filter((p) => a.values[p] !== null).sort((p, q) => a.values[q]! - a.values[p]! || p - q);
export const firsts = (n: number): number[] => [...new Set(ASKS.slice(0, n).map((a) => topOf(a.values)))];
export const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven"];
/** How many of the questions are out. */
const out = (s: State): number => Math.min(s.clue + 1, ASKS.length);

/** One line for each place, from where it stands on one question to where it stands on the next. */
function lines(s: State): string {
  const [w, h] = [100 * PLACES.length, 100 * ASKS.length];
  const paths = [...PLACES.keys()]
    .sort((a, b) => +(a === s.place) - +(b === s.place))
    .map((p) => {
      const at = ASKS.slice(0, out(s)).map((a) => order(a).indexOf(p));
      const d = at.map((x, i) => (i && x >= 0 && at[i - 1] >= 0 ? `M${100 * at[i - 1] + 50} ${100 * i - 50}C${100 * at[i - 1] + 50} ${100 * i} ${100 * x + 50} ${100 * i} ${100 * x + 50} ${100 * i + 50}` : "")).join("");
      return d && `<path data-k="${p}"${p === s.place ? ' class="mine"' : ""} d="${d}"/>`;
    })
    .join("");
  return `<svg class="order__lines" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>`;
}

export function why(s: State): string {
  const rows = ASKS.map((a, i) => {
    const on = i < out(s);
    const [top, close, all] = [topOf(a.values), near(a), order(a)];
    const cells = [...PLACES.keys()].map((n) => {
      const p = all[n];
      const inside = !on
        ? "<i></i>"
        : p === undefined
          ? ""
          : `<button type="button" class="${p === top ? "is-first" : close.includes(p) ? "is-close" : ""}" aria-pressed="${p === s.place}" data-p="${p}" data-set="${patch({ place: p })}"><b>${PLACES[p].short}</b> ${figure(a, p)}</button>`;
      return `<td data-k="${n}">${i || n ? "" : lines(s)}${inside}</td>`;
    });
    return `<tr data-k="${a.id}" class="${on ? "on" : ""}"><th scope="row"><div class="cue"><span class="tag">${a.chart}</span><span>${a.name}<small>${a.ask}</small></span></div></th>${cells.join("")}</tr>`;
  }).join("");
  const done = s.clue === EVERY;
  const found = firsts(out(s));
  return (
    `<table class="order" data-k="order"><thead><tr><th scope="col">What you ask</th><th scope="col" colspan="${PLACES.length}"><span>The most</span><span>The least</span></th></tr></thead><tbody>${rows}</tbody>` +
    `<tfoot><tr${done ? ' class="on"' : ""}><th scope="row">Comes first</th><td colspan="${PLACES.length}"><b>${found.length === 1 ? "One place" : `${start(COUNT[found.length])} different places`}</b> ${done ? "for seven questions" : "so far"}</td></tr></tfoot></table>` +
    `<p class="key order__key" data-k="key"><span><i class="is-first"></i>Comes first</span><span><i class="is-close"></i>Too close to the first to call</span><span><i class="is-mine"></i>${placeName(s.place)}</span></p>`
  );
}

/** What each question finds. A place is only lower when the margins of both leave no doubt. */
export function finding(i: number): string {
  const a = ASKS[i];
  const top = topOf(a.values);
  const [T, v] = [`<b>${inWords(top)}</b>`, figure(a, top)];
  const close = near(a);
  const lower = order(a).filter((p) => p !== top && !close.includes(p));
  const tied = `${list(close.map(inWords))} ${close.length === 1 ? "is" : "are"} too close to call`;
  const clear = `With the margins counted, only ${list(lower.map(inWords))} ${lower.length === 1 ? "is" : "are"} clearly lower`;
  return [
    `Count the deaths, and it is ${T}: ${v} in ${WINDOWS[LAST]}. One table would stop here.`,
    `Count them per 100,000 people, and it is ${T}, at ${v}. How many people die and how high the risk is are two different questions.`,
    `The largest share of adults in high distress is in ${T}, ${v}. ${clear}.`,
    `In ${T}, ${v} of people needed a GP and didn’t go. Within the margins, ${tied}.`,
    `In ${T}, ${v} of adults needed a counsellor and didn’t go. ${clear}.`,
    `In ${T}, ${v} of adults met racial prejudice in six months. ${clear}.`,
    `The gap in life expectancy is widest in ${T}: ${v} years for males. Within the margins, ${tied}.`,
  ][i];
}
const CALLED: Record<string, string> = { count: "suicide deaths", rate: "deaths per 100,000 people", distress: "high distress", gp: "missed GP visits", counsellor: "missed counselling", prejudice: "racial prejudice", gap: "the life expectancy gap" };
/** Where one place stands highest, out of all seven. */
export function highest(p: number): { rank: number; asks: Ask[] } {
  const ranked = ASKS.map((a) => ranks(a.values)[p]);
  const rank = Math.min(...(ranked.filter((r) => r !== null) as number[]));
  return { rank, asks: ASKS.filter((_, i) => ranked[i] === rank) };
}

export function whySide(s: State, present = false): string {
  // While presenting, the questions and the list of charts each take the whole screen, so each has a way to the other
  if (present && s.board)
    return `<h3 data-k="h">One report for all of it</h3><p data-k="p">Press a chart to open it on the dashboard.</p><div class="go" data-k="go"><button type="button" class="btn btn--main" data-k="back" data-set="${patch({ board: false })}">Back to the questions</button></div>`;
  const done = s.clue === EVERY;
  const now = ASKS[out(s) - 1];
  const rank = ranks(now.values)[s.place];
  const { rank: best, asks } = highest(s.place);
  const here = start(inWords(s.place));
  const about = done
    ? `${here} ${best === 1 ? "comes first" : `stands highest, ${nth(best)}${asks.length > 1 ? "" : ` of ${countOf(asks[0].values)}`},`} on ${list(asks.map((a) => CALLED[a.id]))}.`
    : rank === null
      ? `Nothing is published on this for ${inWords(s.place)}.`
      : `${here} is ${nth(rank)} of ${countOf(now.values)}.`;
  return (
    `<h3 data-k="h">${done ? "It depends on what you ask." : s.clue ? now.ask.replace("is it", `is ${now.name.toLowerCase()}`) : "Which place needs help first?"}</h3>` +
    `<p data-k="p">${done ? `Seven fair questions, and ${COUNT[firsts(EVERY).length]} different places come first. So the report doesn’t name one place. It shows where each of them stands on all seven, and how sure the figures are.` : finding(out(s) - 1)}</p>` +
    `<div class="btns needs-js" data-k="b">` +
    (done
      ? `<a class="btn btn--main" data-k="see" data-go="dashboard" href="#dashboard" data-set="${patch({ page: CHARTS[asks[0].chart - 1].page!, chart: asks[0].chart, measure: "", by: asks[0].id === "rate" ? "rate" : "count", cut: 100 })}">See it in the report</a><button type="button" class="btn" data-k="next" data-set="${patch({ clue: 0 })}">Ask again</button>`
      : `<button type="button" class="btn btn--main" data-k="next" data-set="${patch({ clue: s.clue + 1 })}">${s.clue < EVERY - 1 ? "Ask something else" : "So, which place?"}</button>`) +
    (present ? `<button type="button" class="btn" data-k="all" data-set="${patch({ board: true })}">All the charts</button>` : "") +
    `</div>` +
    `<div class="follow" data-k="about"><h4 class="needs-js">Follow a place</h4><div class="send needs-js">${pick("place", "Place", PLACES.map((p, i) => [i, p.name]), s.place)}</div><p>${about}</p></div>`
  );
}

// ---------- What it covers ----------

const COVERS: { name: string; charts: number[] }[] = [
  { name: "Mental-health indicators", charts: [1, 2, 3, 4, 8] },
  { name: "Social determinants", charts: [5, 6, 7] },
  { name: "Life expectancy", charts: [9, 10, 11] },
];
const FACTS: [string, string][] = [
  [String(FILE_2024.length), "published tables"],
  [String(COVERS.reduce((n, c) => n + c.charts.length, 0)), "charts"],
  [String(PLACES.length), "states and territories"],
  [String(WINDOWS.length), `five-year periods since ${WINDOWS[0].slice(0, 4)}`],
];
export function board(s: State): string {
  const groups = COVERS.map(({ name, charts }) => {
    const items = charts.map((n) => {
      const c = CHARTS[n - 1];
      return `<li><a href="#dashboard" data-go="dashboard" data-set="${patch({ part: "dashboard", page: c.page!, chart: n, measure: "", cut: 100 })}"><span class="tag">${n}</span><span><b>${c.title}</b> ${c.ask}</span></a></li>`;
    });
    return `<section><h4>${name} <small>${charts.length} charts</small></h4><ul>${items.join("")}</ul></section>`;
  }).join("");
  return (
    `<div class="nine reach"${s.board ? " data-nine" : ""} data-k="board"><h3>Social determinants beside mental health, in one report</h3>` +
    `<dl class="reach__facts">${FACTS.map(([n, what]) => `<div><dt>${what}</dt><dd>${n}</dd></div>`).join("")}</dl>` +
    `<div class="nine__pages">${groups}</div>` +
    `<section class="real" data-k="real"><h3>What the real report did</h3><p>It surfaced the regions with the <b>largest service gaps</b>. I refined it with healthcare providers and policymakers, to inform where resources go.</p></section></div>`
  );
}
