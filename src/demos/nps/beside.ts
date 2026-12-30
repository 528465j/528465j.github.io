// The words beside the working copy: what the open page answers, one person followed through it, and how a chart works.
import { count, esc, num, patch } from "../lib/html.ts";
import { PAGES, chartOf, unsure } from "./charts.ts";
import { MONTHS, TEAM } from "./data.ts";
import type { State } from "./demo.ts";
import { course, path, read, score, spanName, tally, type Reading } from "./model.ts";
import { monthsOn, way } from "./report.ts";
import { INPUTS, MODEL, arrived, nameOf } from "./sent.ts";

export const list = (names: string[]): string => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
export const whole = (n: number): string => String(Math.round(n) || 0).replace("-", "−");
const people = (n: number, does: string, do_: string): string => (n === 1 ? `1 person ${does}` : `${n} people ${do_}`);
const within = (months: number[]): string => (months.length === 1 ? `in ${MONTHS[months[0]]}` : `from ${spanName(months)}`);

/** What the page says about the whole store. */
export function storeWords(s: State): string {
  const months = monthsOn(s);
  const sent = arrived(s);
  const team = [...TEAM.keys()].map((w) => read(months, w, sent)).filter((r) => r.n);
  if (s.page === 0) {
    const all = tally(months, undefined, sent);
    const at = (n: number): number => team.filter((r) => r.stars === n).length;
    return `The store scored <b>${whole(score(all)!)}</b> ${within(months)}, from ${num(all.n)} surveys. ${people(at(5), "is", "are")} at 5 stars, and ${at(0) || "nobody"} ${at(0) > 1 ? "are" : "is"} under 3 stars.`;
  }
  if (s.page === 1) {
    const line = path(months, undefined, sent);
    if (line.length < 2) return `One month is a score, not a trend. Choose more months to see the direction.`;
    const [from, to] = [line[0][1], line.at(-1)![1]];
    const ways = [...TEAM.keys()].map((w) => course(months, w, sent)).filter((c) => c.path.length).map((c) => way(c.by));
    return `The store went from <b>${whole(from)}</b> in ${MONTHS[months[0]]} to <b>${whole(to)}</b> in ${MONTHS[months.at(-1)!]}. ${people(ways.filter((x) => x === "up").length, "is", "are")} up, and ${ways.filter((x) => x === "down").length} down.`;
  }
  const short = (i: number): Reading[] => team.filter((r) => r.need[i]);
  const all = short(2).reduce((n, r) => n + r.need[2]!, 0);
  return `${people(short(0).length, "is", "are")} under 3 stars, and ${short(2).length} short of 5. Getting everyone to 5 stars takes <b>${num(all)}</b> more advocates.`;
}

/** The same page, about one person. */
export function personWords(s: State): string {
  const months = monthsOn(s);
  const sent = arrived(s);
  const who = nameOf(s.who);
  if (s.page === 1) {
    const c = course(months, s.who, sent);
    if (!c.path.length) return `<b>${who}</b> has no surveys in ${spanName(months)}.`;
    const [first, last] = [c.path[0], c.path.at(-1)!];
    if (last[0] !== months.at(-1)) return `<b>${who}</b> has no surveys in ${MONTHS[months.at(-1)!]}. The report counts that as 0, so the line is red whatever came before.`;
    const wide = c.swing === null ? "It takes three months to show a swing." : `The monthly scores sit about ${whole(c.swing)} points from their average.`;
    return c.path.length < 2 ? `<b>${who}</b> has one month so far: ${whole(last[1])}. ${wide}` : `<b>${who}</b> went from ${whole(first[1])} to ${whole(last[1])}. ${wide}`;
  }
  const r = read(months, s.who, sent);
  if (!r.n) return `<b>${who}</b> has no surveys in ${spanName(months)}, so ${s.page === 0 ? "the chart shows 0 with no bar" : "there is nothing to work out"}.`;
  if (s.page === 0) return `<b>${who}</b> scored ${whole(r.score!)} from ${count(r.n, "survey")}: ${count(r.a, "advocate")}, ${count(r.p, "passive")} and ${count(r.d, "detractor")}.`;
  const next = r.need.findIndex((x) => x);
  return next < 0 ? `<b>${who}</b> is already at 5 stars.` : `<b>${who}</b> is ${count(r.need[next]!, "advocate")} from ${3 + next} stars${next < 2 ? `, and ${count(r.need[2]!, "advocate")} from 5` : ""}.`;
}

export function dashboardSide(s: State): string {
  const c = chartOf(s.chart);
  const sent = arrived(s);
  // Mostly the real page on show: its numbers are masked, so the made-up ones stay out of the words beside it.
  const real = s.cut < 50 && s.real.length > 0;
  const options = `<option value="-1"${s.who < 0 ? " selected" : ""}>Everyone</option>` + TEAM.map((t, w) => `<option value="${w}"${w === s.who ? " selected" : ""}>${t}</option>`).join("");
  return (
    `<h3 data-k="h">${PAGES[s.page].asks}</h3><p data-k="store">${real ? "This is the page as I built it, with its names and numbers masked.<span class=\"nums\"> The yellow numbers explain its charts too.</span>" : storeWords(s)}</p>` +
    (sent && !real ? `<p data-k="sent" class="note">This includes the ${sent.score} you sent ${nameOf(sent.who)}. <button type="button" class="undo" data-set="${patch({ stop: INPUTS })}">Take it out</button></p>` : "") +
    `<div class="btns needs-js" data-k="walk"><button type="button" class="btn btn--main" data-k="b-walk" data-step="1">Walk through it</button></div>` +
    (real
      ? ""
      : `<label class="pick needs-js" data-k="pick">Follow one person <select data-bind="who">${options}</select></label>` +
        `<p data-k="who" class="follow needs-js">${s.who < 0 ? "Or press any bar, slice, line or block." : personWords(s)}</p>`) +
    `<div class="behind" data-k="behind"><p class="behind__ask"><span class="tag">${c.n}</span> ${esc(c.ask)}</p><p>${esc(c.how)}${c.guess ? ` ${esc(c.guess)} ${unsure()}` : ""}</p>` +
    `<div class="btns"><a class="btn btn--small" data-k="go-model" data-go="model" href="#model">Its tables</a><a class="btn btn--small" data-k="go-flow" data-go="flow" href="#flow" data-set="${patch({ stop: MODEL, fault: "" })}">Its code</a></div></div>`
  );
}
