import { count, num } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import { fixesOn, rowsFor, type State } from "./demo.ts";
import { FIXES, MONTHS, clean, total } from "./model.ts";

export const lab: Lab<State> = {
  tables: (s) => [
    {
      name: "orders",
      columns: ["row_id integer", "order_no integer", "store text", "day text", "email text", "kind text", "amount integer"],
      rows: rowsFor(s).map((x) => [x.row, x.order, x.store, x.day, x.email, x.kind, x.amount]),
    },
  ],
  params: (s) => Object.fromEntries(FIXES.map((f) => [`:fix_${f.name.toLowerCase()}`, fixesOn(s).includes(f) ? 1 : 0])),
  about: (s) => `Reads ${num(rowsFor(s).length)} rows, with ${fixesOn(s).length} of the 5 fixes on.`,
  agree(rows, s) {
    const { all } = total(clean(rowsFor(s), fixesOn(s)));
    const same = all.filter((dollars, i) => {
      const row = rows.find((r) => r.month === i + 1);
      const change = i ? (100 * dollars) / all[i - 1] - 100 : null;
      return row && Math.abs(+row.revenue! - dollars) < 1e-6 && (change === null ? row.change === null : Math.abs(+row.change! - change) < 1e-6);
    }).length;
    return same === MONTHS.length && rows.length === same ? `All ${count(same, "month")} match the demo.` : `${same} of ${count(MONTHS.length, "month")} match the demo.`;
  },
};
