// The words beside the working copy: what the open page says about the place on the tape, and how a chart works.
import { esc, num, patch } from "../lib/html.ts";
import { PAGES, chartOf } from "./charts.ts";
import { ALL, COUNSELLOR, DEATHS, DISTRESS, DISTRESS_NON, ESTIMATE, GAP, GP, PLACES, PREJUDICE, RATE, SEXES, SPLIT_FROM, WINDOWS } from "./data.ts";
import type { State } from "./demo.ts";
import { MODEL } from "./context.ts";
import { countOf, inWords, lifeFor, ranks, standing } from "./model.ts";
import { times, windowOf } from "./report.ts";

export const list = (names: string[]): string => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** What the open page says about one place. */
export function pageWords(s: State): string {
  const p = s.place;
  const here = `<b>${inWords(p)}</b>`;
  if (s.page === 0) {
    const w = windowOf(s);
    const [deaths, rates] = [DEATHS[w].slice(0, ALL), RATE[w].slice(0, ALL)];
    const count = `In ${here}, ${num(deaths[p])} Aboriginal and Torres Strait Islander people died by suicide in ${WINDOWS[w]}. That is the ${standing(ranks(deaths)[p]!, ALL, "most", "fewest")} of the eight places`;
    return rates[p] === null
      ? `${count}. No rate is published for ${inWords(p)}, so the other three numbers are for the five places that have one.`
      : `${count}. By rate, it has the ${standing(ranks(rates)[p]!, countOf(rates), "highest", "lowest")} of the five that publish one.`;
  }
  if (s.page === 1)
    return `In ${here}, ${DISTRESS.share[p]}% of Aboriginal and Torres Strait Islander adults were in high distress, ${times(DISTRESS.share[p]!, DISTRESS_NON.share[p]!)} times the <span class="tie">non-Indigenous</span> share. ${GP.share[p]!.toFixed(1)}% of people went without a GP they needed, and ${COUNSELLOR.share[p]!.toFixed(1)}% of adults without a counsellor. ${PREJUDICE[2].share[p]}% met racial prejudice in six months.`;
  const { at, own } = lifeFor(p);
  const [was, now, later] = [GAP[s.sex][0][at], GAP[s.sex][3][at], ESTIMATE[s.sex][5][at]];
  const who = SEXES[s.sex].toLowerCase();
  return `${own ? `In ${here}` : `Nothing is published for ${here}, so this page shows Australia. There`}, the gap for ${who} was ${was.toFixed(1)} years in 2005 to 2007 and ${now.toFixed(1)} in 2020 to 2022. ${later < now ? `If the line holds, ${later.toFixed(1)} years are left by 2032` : `If the line holds, it reaches ${later.toFixed(1)} years by 2032`}. The national target is to close the gap by 2031.`;
}

export const pick = (key: string, label: string, options: [number, string][], now: number): string =>
  `<label class="needs-js" data-k="l-${key}"><span>${label}</span> <select data-k="s-${key}" data-bind="${key}">${options.map(([v, name]) => `<option value="${v}"${v === now ? " selected" : ""}>${name}</option>`).join("")}</select></label>`;
export const yearsPick = (s: State): string => pick("years", "Period", WINDOWS.slice(SPLIT_FROM).map((w, i) => [i, w]), s.years);
export const sexPick = (s: State): string => pick("sex", "Sex", SEXES.map((n, i) => [i, n]), s.sex);

export function dashboardSide(s: State): string {
  const c = chartOf(s.chart);
  // Mostly the 2024 page on show: it keeps its own choices, so the words about the tape’s place stay out of the way.
  const real = s.cut < 50 && !!s.real[s.page];
  return (
    `<h3 data-k="h">${PAGES[s.page].asks}</h3>` +
    `<p data-k="page">${real ? `This is the page as I built it in 2024, with ${["three", "four"][s.page]} state slicers. In the working copy, one switch moves all three pages.<span class="nums"> The blue numbers explain its charts too.</span>` : pageWords(s)}</p>` +
    `<div class="btns needs-js" data-k="walk"><button type="button" class="btn btn--main" data-k="b-walk" data-step="1">Walk through it</button><button type="button" class="btn" data-k="b-play" data-play>${s.play ? "Stop" : "Play the tape"}</button></div>` +
    `<div class="behind" data-k="behind"><p class="behind__ask"><span class="tag">${c.n}</span> ${esc(c.ask)}</p><p>${esc(c.how)}</p>${c.was ? `<p class="note">${esc(c.was)}</p>` : ""}` +
    `<div class="btns"><a class="btn btn--small" data-k="go-model" data-go="model" href="#model">Its tables</a><a class="btn btn--small" data-k="go-flow" data-go="flow" href="#flow" data-set="${patch({ stop: MODEL, fault: "" })}">Its code</a></div></div>`
  );
}
