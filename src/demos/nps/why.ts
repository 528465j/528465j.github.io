// Why the report is worth opening: two people on the same score, then the nine questions it answers.
import { count, esc, num, patch } from "../lib/html.ts";
import { list, whole } from "./beside.ts";
import { CHARTS, PAGES } from "./charts.ts";
import { MONTHS, STARS, TEAM } from "./data.ts";
import type { State } from "./demo.ts";
import { course, monthsOf, path, read, score, tally, type Course, type Reading } from "./model.ts";
import { WIDE, courseSvg, monthsOn, way } from "./report.ts";
import { arrived } from "./sent.ts";

/** D and K: the same score in June, for opposite reasons. */
export const PAIR = [3, 10] as const;
const JUNE = [5];
const YEAR_SO_FAR = monthsOf(0, -1);
const reading = (who: number): Reading => read(JUNE, who);
const past = (who: number): Course => course(YEAR_SO_FAR, who);

interface Clue {
  /** The chart it comes from. */
  n: number;
  name: string;
  ask: string;
  show: (who: number) => string;
}
const most = Math.max(...PAIR.map((w) => reading(w).n));
export const CLUES: Clue[] = [
  { n: 2, name: "Volume", ask: "How much is behind it?", show: (w) => `<b>${reading(w).n}</b> surveys<i class="bar" style="--p:${((100 * reading(w).n) / most).toFixed(0)}%"></i>` },
  { n: 4, name: "Trend direction", ask: "Which way is it going?", show: (w) => `<b>${way(past(w).by) === "up" ? "Up" : "Down"} ${whole(Math.abs(past(w).by))}</b> since January${courseSvg(past(w), YEAR_SO_FAR, 200, 56, 0)}` },
  { n: 6, name: "Volatility", ask: "Is this month typical?", show: (w) => `<b>${whole(past(w).swing!)}</b> points off its own average${past(w).swing! >= WIDE ? ", so one month says little" : ""}` },
  { n: 9, name: "Target projection", ask: "What would 5 stars take?", show: (w) => `<b>${reading(w).need[2]}</b> more advocates` },
];

/** Every clue, and who to coach first. */
export const ALL = CLUES.length + 1;

const cue = (n: number, name: string, ask: string): string => `<div class="cue"><span class="tag">${n}</span><span>${name}<small>${ask}</small></span></div>`;

function pair(s: State): string {
  const open = s.clue;
  const people = PAIR.map((w) => `<th scope="col">${TEAM[w]}</th>`).join("");
  const rows = CLUES.map((c, i) => {
    const on = i < open;
    const cells = PAIR.map((w) => `<td>${on ? c.show(w) : '<span class="hush" aria-hidden="true">?</span>'}</td>`).join("");
    return `<tr data-k="c${c.n}" class="${on ? "on" : ""}"><th scope="row">${cue(c.n, c.name, c.ask)}</th>${cells}</tr>`;
  }).join("");
  return (
    `<table class="same" data-k="same"><thead><tr><th scope="col"><span class="sr">What the report shows</span></th>${people}</tr></thead><tbody>` +
    `<tr class="on same__score"><th scope="row">${cue(1, "Score", "A plain NPS report stops here")}</th>${PAIR.map((w) => `<td><b>${whole(reading(w).score!)}</b></td>`).join("")}</tr>${rows}</tbody>` +
    `<tfoot><tr class="${open === ALL ? "on" : ""}"><th scope="row">Coach first</th>${PAIR.map((w) => `<td${w === PAIR[1] && open === ALL ? ' class="pick"' : ""}>${open === ALL ? (w === PAIR[1] ? "<b>K</b>" : "Give it time") : '<span class="hush" aria-hidden="true">?</span>'}</td>`).join("")}</tr></tfoot></table>`
  );
}
const falls = (who: number): number => {
  const line = past(who).path.map(([, v]) => v);
  return line.slice(1).filter((v, i) => v < line[i]).length;
};

export function whySide(s: State): string {
  const [d, k] = PAIR;
  const done = s.clue === ALL;
  const lines = [
    `${TEAM[d]} and ${TEAM[k]} both scored ${whole(reading(d).score!)} in June. A plain NPS report says they need the same help.`,
    `${TEAM[k]}’s score rests on ${reading(k).n} surveys, and ${TEAM[d]}’s on ${reading(d).n}. One more bad answer moves ${TEAM[d]} three times as far.`,
    `${TEAM[k]} has slid every month since January. ${TEAM[d]} has climbed.`,
    `${TEAM[d]}’s score jumps about from month to month. ${TEAM[k]}’s doesn’t, so the slide is real.`,
    `${TEAM[k]} is ${count(reading(k).need[2]!, "advocate")} from 5 stars, and ${TEAM[d]} is ${reading(d).need[2]}. That is a target each of them can picture.`,
    `${TEAM[k]} has ${reading(k).n} surveys behind the score, and ${falls(k)} falls in a row. ${TEAM[d]} has ${reading(d).n}, and is rising.`,
  ];
  return (
    `<h3 data-k="h">${done ? `Same score. Coach ${TEAM[k]} first.` : "Same score. Who do you coach first?"}</h3><p data-k="p">${lines[Math.min(s.clue, lines.length - 1)]}</p>` +
    `<div class="btns needs-js" data-k="b">` +
    (done
      ? `<button type="button" class="btn" data-k="next" data-set="${patch({ clue: 0 })}">Hide the clues</button>`
      : `<button type="button" class="btn btn--main" data-k="next" data-set="${patch({ clue: s.clue + 1 })}">${s.clue < CLUES.length ? (s.clue ? "Next clue" : "Show a clue") : "So, who first?"}</button>`) +
    `</div>`
  );
}

/** What each chart says right now, with whatever the slicers on its page are set to. */
export function answers(s: State): string[] {
  const sent = arrived(s);
  const everyone = [...TEAM.keys()];
  const now = monthsOn(s, 0);
  const team = everyone.map((w) => read(now, w, sent)).filter((r) => r.n);
  const all = tally(now, undefined, sent);
  const names = (rs: { name: string }[], few = 4): string => (rs.length > few ? `${rs.slice(0, few).map((r) => r.name).join(", ")} and ${rs.length - few} more` : list(rs.map((r) => r.name)));
  const low = team.filter((r) => !r.stars);
  const top = team.filter((r) => r.stars === 5);
  const sizes = [...team].sort((a, b) => a.n - b.n || a.who - b.who);
  const span = monthsOn(s, 1);
  const courses = everyone.map((w) => course(span, w, sent)).filter((c) => c.path.length);
  // Someone with no surveys in the last month counts as 0 there, so they are named apart.
  const gone = courses.filter((c) => c.path.at(-1)![0] !== span.at(-1));
  const down = courses.filter((c) => way(c.by) === "down" && !gone.includes(c)).sort((a, b) => a.by - b.by);
  const store = path(span, undefined, sent);
  const jumpy = courses.filter((c) => c.swing !== null && c.swing >= WIDE).sort((a, b) => b.swing! - a.swing!);
  const young = courses.filter((c) => c.swing === null);
  const need = (i: number): string => {
    const short = team.filter((r) => r.need[i]).sort((a, b) => b.need[i]! - a.need[i]! || a.who - b.who);
    return short.length ? `${count(short.reduce((n, r) => n + r.need[i]!, 0), "advocate")} across ${count(short.length, "person", "people")}. ${short[0].name} needs the most` : `Nothing: everyone is at ${STARS[i][0]} stars`;
  };
  return [
    `${low.length ? `${names(low)} ${low.length === 1 ? "is" : "are"} under 3 stars` : "Nobody is under 3 stars"}. ${top.length ? `${names(top)} ${top.length === 1 ? "is" : "are"} at 5` : "Nobody is at 5"}`,
    `From ${count(sizes[0].n, "survey")} for ${sizes[0].name} to ${sizes.at(-1)!.n} for ${sizes.at(-1)!.name}`,
    `${num(all.p)} passives and ${num(all.d)} detractors, out of ${num(all.n)} surveys`,
    span.length < 2 ? "One month can’t show a direction" : [down.length ? list(down.slice(0, 3).map((c) => `${c.name} by ${whole(-c.by)}`)) + (down.length > 3 ? `, and ${down.length - 3} more` : "") : "Nobody", gone.length ? `${names(gone)} ${gone.length === 1 ? "has" : "have"} no surveys in ${MONTHS[span.at(-1)!]}` : ""].filter(Boolean).join(". "),
    store.length < 2 ? "One month can’t show a direction" : `${store.at(-1)![1] > store[0][1] ? "Yes" : "No"}: ${whole(store[0][1])} in ${MONTHS[store[0][0]]}, ${whole(store.at(-1)![1])} in ${MONTHS[store.at(-1)![0]]}`,
    [jumpy.length ? `${names(jumpy)} swing${jumpy.length === 1 ? "s" : ""} ${WIDE} points or more` : "", young.length ? `${names(young)} ${young.length === 1 ? "has" : "have"} under three months` : ""].filter(Boolean).join(". ") || "Nobody",
    need(0),
    need(1),
    need(2),
  ];
}

export function nine(s: State): string {
  const said = answers(s);
  const columns = PAGES.map((p, i) => {
    const cells = CHARTS.filter((c) => c.page === i)
      .map(
        (c) =>
          `<li data-k="${c.n}"><a href="#dashboard" data-go="dashboard" data-set="${patch({ part: "dashboard", page: i, chart: c.n, measure: "" })}"><span class="tag">${c.n}</span><span><b>${esc(c.ask)}</b> ${said[c.n - 1]}.</span></a></li>`,
      )
      .join("");
    return `<section data-k="${i}"><h4>${p.asks}<small>${p.name}</small></h4><ul>${cells}</ul></section>`;
  }).join("");
  return `<div class="nine"${s.nine ? " data-nine" : ""} data-k="nine"><h3>One number answers one question. This report answers nine.</h3><div class="nine__pages">${columns}</div></div>`;
}
/** Kept here so the page and its tests agree on what a fair score needs. */
export const sameScore = (): boolean => score(tally(JUNE, PAIR[0])) === score(tally(JUNE, PAIR[1]));
export const why = pair;
