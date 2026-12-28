// The rows behind the "Run it here" button, and how its answer is compared with the demo.
import { count, num } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import type { State } from "./demo.ts";
import { PAGES, ROWS, iso, rate, span } from "./model.ts";

export const lab: Lab<State> = {
  tables: () => [
    {
      name: "page_days",
      columns: ["page text", "day text", "sessions integer", "engaged integer", "clicks integer"],
      rows: ROWS.map(([p, d, s, e, c]) => [PAGES[p][0], iso(d), s, e, c]),
    },
  ],
  params: (s) => ({ ":date_from": iso(s.from), ":date_to": iso(s.to) }),
  about: (s) => `Reads ${num(ROWS.length)} rows, for the dates on the tape: ${span(s.from, s.to)}.`,
  agree(rows, s) {
    const demo = new Map(rate(s.from, s.to).pages.filter((p) => p.rated).map((p) => [p.name, p.group as string]));
    const same = rows.filter((r) => demo.get(String(r.page)) === r.page_group).length;
    return same === demo.size && rows.length === demo.size
      ? `All ${count(demo.size, "page")} get the same rating as in the demo.`
      : `The demo rates ${count(demo.size, "page")}. This gives ${num(rows.length)}, and ${num(same)} have the same rating.`;
  },
};
