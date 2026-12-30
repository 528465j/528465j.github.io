// The open page of the report as a plain table, for anyone who would rather read the numbers.
import { num } from "../lib/html.ts";
import { PAGES } from "./charts.ts";
import { MONTHS, POINTS, PRODUCTS, STORES } from "./data.ts";
import type { State } from "./demo.ts";
import { course, periodName, readAll } from "./model.ts";
import { timeOn } from "./report.ts";
import { arrived } from "./sent.ts";
import { percent } from "./values.ts";

export function table(s: State): string {
  const time = timeOn(s);
  const sale = arrived(s);
  const all = readAll(s.store, time, sale);
  const need = (n: number | null): string => (n === null ? "Reached" : n.toFixed(1));
  const [head, rows]: [string[], string[][]] =
    s.page === 0
      ? [["Sold", "Target", "Achievement", "Cohort", "Needed a day", "Points"], all.map((r) => [num(r.sold), num(r.target), percent(r.reach), percent(r.cohort), need(r.need), r.reached ? String(POINTS[r.product]) : "0"])]
      : s.page === 1
        ? [["Sold", "Target", "Sold a day", "Needed a day", "Projection", "PACE"], all.map((r) => [num(r.sold), num(r.target), r.rate.toFixed(1), need(r.need), r.projection.toFixed(1), percent(r.pace)])]
        : [time.months.map((m) => MONTHS[m].slice(0, 3)), PRODUCTS.map((_, p) => course(s.store, p, time, sale).map((m) => `${m.sold} of ${m.target}`))];
  const name = `${STORES[s.store]}, ${PAGES[s.page].name}, ${periodName(time.months)}`;
  return (
    `<details class="more" data-k="table"><summary>This page as a table</summary><div class="scroll" tabindex="0" role="region" aria-label="${name}"><table><caption>${name}</caption>` +
    `<thead><tr><th scope="col">Product</th>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead>` +
    `<tbody>${rows.map((r, p) => `<tr data-k="${p}"${s.product === p ? ' class="lit"' : ""}><th scope="row">${PRODUCTS[p]}</th>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`
  );
}
