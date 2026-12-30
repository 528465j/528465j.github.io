// The open page of the report as a plain table, for anyone who would rather read the numbers.
import { num } from "../lib/html.ts";
import { whole } from "./beside.ts";
import { PAGES } from "./charts.ts";
import { MONTHS, STARS, TEAM } from "./data.ts";
import type { State } from "./demo.ts";
import { course, periodName, read } from "./model.ts";
import { monthsOn } from "./report.ts";
import { arrived } from "./sent.ts";

const some = (n: number | null | undefined, show = whole): string => (n === null || n === undefined ? "" : show(n));

export function table(s: State): string {
  const months = monthsOn(s);
  const sent = arrived(s);
  const people = [...TEAM.keys()];
  const [head, rows]: [string[], string[][]] =
    s.page === 1
      ? [
          [...months.map((m) => MONTHS[m].slice(0, 3)), "Change", "Avg Score", "Volatility"],
          people.map((w) => {
            const c = course(months, w, sent);
            return [...months.map((m) => some(c.path.find(([at]) => at === m)?.[1])), c.path.length ? whole(c.by) : "", some(c.average, (n) => n.toFixed(1)), some(c.swing, (n) => n.toFixed(1))];
          }),
        ]
      : s.page === 0
        ? [["Surveys", "Advocates", "Passives", "Detractors", "Score", "Stars"], people.map((w) => read(months, w, sent)).map((r) => [num(r.n), num(r.a), num(r.p), num(r.d), some(r.score), r.n ? (r.stars ? String(r.stars) : "Under 3") : ""])]
        : [["Surveys", "Score", ...STARS.map(([n]) => `To ${n} stars`)], people.map((w) => read(months, w, sent)).map((r) => [num(r.n), some(r.score), ...r.need.map((x) => some(x)), ...(r.need.length ? [] : ["", "", ""])])];
  const name = `${PAGES[s.page].name}, ${periodName(months)}`;
  return (
    `<details class="more" data-k="table"><summary>This page as a table</summary><div class="scroll" tabindex="0" role="region" aria-label="${name}"><table><caption>${name}</caption>` +
    `<thead><tr><th scope="col">Person</th>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead>` +
    `<tbody>${rows.map((r, w) => `<tr data-k="${w}"${s.who === w ? ' class="lit"' : ""}><th scope="row">${TEAM[w]}</th>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`
  );
}
