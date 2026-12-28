import { count, num } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import type { State } from "./demo.ts";
import { SETS, fitted, groups, worked } from "./model.ts";

export const lab: Lab<State> = {
  tables(s) {
    const { middle, unit } = worked(s.which, !s.raw);
    return [
      { name: "customers", columns: ["customer_id integer", "age real", "income integer", "spend integer"], rows: SETS[s.which].map((c) => [c.id, c.age, c.income, c.spend]) },
      { name: "centres", columns: ["group_no integer", "age real", "income real"], rows: fitted(s.which, !s.raw)[s.k - 1].centres.map(([x, y], i) => [i + 1, middle[0] + x * unit[0], middle[1] + y * unit[1]]) },
    ];
  },
  params: (s) => ({ ":scaled": s.raw ? 0 : 1 }),
  about: (s) => `Reads ${num(SETS[s.which].length)} customers and the ${count(s.k, "centre")} on show.`,
  agree(rows, s) {
    const near = (a: unknown, b: number): boolean => Math.abs(+a! / b - 1) < 1e-6;
    const all = groups(s.which, !s.raw, s.k);
    const same = all.filter((g, i) => {
      const r = rows.find((x) => x.group_no === i + 1);
      return r && r.customers === g.n && near(r.average_age, g.age) && near(r.average_income, g.income) && near(r.weekly_spend, g.spend) && near(r.share_of_spending, 100 * g.money);
    }).length;
    return same === all.length && rows.length === same ? `All ${count(same, "group")} match the demo.` : `${same} of ${count(all.length, "group")} match the demo.`;
  },
};
