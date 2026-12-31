// The open page of the report as a plain table, for anyone who would rather read the numbers.
import { num } from "../lib/html.ts";
import { PAGES } from "./charts.ts";
import { AGES, AREAS, BY_AGE, BY_AREA, BY_SEX, COUNSELLOR, DEATHS, DISTRESS, DISTRESS_NON, ESTIMATE, GAP, GAP_LIMITS, GP, LIFE, LIFE_NON, LIFE_PERIODS, LIFE_PLACES, MEASURED, PLACES, PREJUDICE, PREJUDICE_NON, RATE, RATE_NON, REASONS, SEXES, WINDOWS } from "./data.ts";
import type { State } from "./demo.ts";
import { placeName, type Cell } from "./model.ts";
import { thousands, windowOf } from "./report.ts";

const none = "Not published";
export function table(s: State): string {
  const w = windowOf(s);
  let [lead, head, rows, here]: [string, string[], [string, string[]][], number] = ["Place", [], [], s.place];
  let name = "";
  const count = (v: Cell): string => (v === null ? "None there" : num(v));
  const rate = (v: Cell): string => (v === null ? none : v.toFixed(1));
  if (s.page === 0) {
    name = WINDOWS[w];
    head = ["Deaths", "Per 100,000", "Non-Indigenous", ...SEXES, ...AGES, ...AREAS];
    rows = PLACES.map((p, i) => [p.name, [num(DEATHS[w][i]), rate(RATE[w][i]), rate(RATE_NON[w][i]), ...BY_SEX.map((x) => num(x[s.years][i])), ...BY_AGE.map((x) => num(x[s.years][i])), ...BY_AREA.map((x) => count(x[s.years][i]))]]);
  } else if (s.page === 1) {
    name = "2017-18 to 2022";
    // The survey on racial prejudice is published in whole numbers, the others to one decimal
    const share = (a: { share: Cell[]; margin: Cell[] }, i: number, digits = 1): string => (a.share[i] === null ? none : `${a.share[i]!.toFixed(digits)}% ± ${a.margin[i]!.toFixed(digits)}`);
    head = ["High distress", "Non-Indigenous", "Missed a GP", ...REASONS.map((r) => `GP: ${r.toLowerCase()}`), "Missed a counsellor", ...REASONS.map((r) => `Counsellor: ${r.toLowerCase()}`), "Racial prejudice, 2022", "General community"];
    rows = PLACES.map((p, i) => [p.name, [share(DISTRESS, i), share(DISTRESS_NON, i), share(GP, i), ...GP.reasons.map((r) => thousands(r[i]!)), share(COUNSELLOR, i), ...COUNSELLOR.reasons.map((r) => thousands(r[i]!)), share(PREJUDICE[2], i, 0), share(PREJUDICE_NON[2], i, 0)]]);
  } else {
    name = SEXES[s.sex];
    lead = "Place and period";
    head = ["Life expectancy", "95% limits", "Non-Indigenous", "Gap", "Limits of the gap", "Straight line"];
    rows = LIFE_PLACES.flatMap((p, at) =>
      LIFE_PERIODS.map((period, t): [string, string[]] => {
        const measured = t < MEASURED;
        const [v, lo, hi] = measured ? LIFE[s.sex][t][at] : [0, 0, 0];
        const [glo, ghi] = GAP_LIMITS[s.sex][at];
        return [`${placeName(p)}, ${period}`, [measured ? v.toFixed(1) : "", measured ? `${lo.toFixed(1)} to ${hi.toFixed(1)}` : "", measured ? LIFE_NON[s.sex][t][at].toFixed(1) : "", measured ? GAP[s.sex][t][at].toFixed(1) : "", t === MEASURED - 1 ? `${glo.toFixed(1)} to ${ghi.toFixed(1)}` : "", ESTIMATE[s.sex][t][at].toFixed(1)]];
      }),
    );
    here = -1;
  }
  const title = `${PAGES[s.page].name}, ${name}`;
  return (
    `<details class="more" data-k="table"><summary>This page as a table, for every place</summary><div class="scroll" tabindex="0" role="region" aria-label="${title}"><table><caption>${title}</caption>` +
    `<thead><tr><th scope="col">${lead}</th>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead>` +
    `<tbody>${rows.map(([p, cells], i) => `<tr data-k="${i}"${i === here ? ' class="lit"' : ""}><th scope="row">${p}</th>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`
  );
}
