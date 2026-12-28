import type { Lab } from "../lib/lab.ts";
import { num } from "../lib/html.ts";
import { against, order, type State } from "./demo.ts";
import { DATA, SATURDAY, TICKETS, iso, price, reasons, total } from "./model.ts";

/** The day whose figures are missing, or nothing. */
export const missing = (s: State): string => (s.lost ? iso(s.week, SATURDAY) : "");

export const lab: Lab<State> = {
  tables(s) {
    const days = DATA.filter((d) => iso(d.week, d.day) !== missing(s));
    return [
      { name: "tickets", columns: ["day text", "kind text", "sold integer", "price integer"], rows: days.flatMap((d) => TICKETS.map((kind, t) => [iso(d.week, d.day), kind, d.sold[t], price(d.week, t)])) },
      { name: "snacks", columns: ["day text", "dollars integer"], rows: days.map((d) => [iso(d.week, d.day), d.snacks]) },
    ];
  },
  params: (s) => ({ ":this_week": iso(s.week), ":other_week": iso(against(s)), ":prices_first": order(s) }),
  about: (s) => `Reads ${num(DATA.length * TICKETS.length)} rows of tickets and ${num(DATA.length)} of snacks.${s.average ? " The average price on the chart is its tickets and prices added together." : ""}`,
  agree([row], s) {
    const now = total(s.week, s.lost ? SATURDAY : -1);
    const same = row && Object.entries(reasons(now, total(against(s)), order(s))).every(([k, x]) => Math.abs(+row[k]! - x) < 1e-6);
    return same && row.days_loaded === now.days ? "All four reasons agree with the demo." : "The figures do not match the demo.";
  },
};
