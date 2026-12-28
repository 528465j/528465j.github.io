import { count } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import type { State } from "./demo.ts";
import { OFFERS, PLANS, WANTS, deal, iso } from "./model.ts";

export const lab: Lab<State> = {
  tables: () => [
    { name: "plans", columns: ["plan text", "monthly integer"], rows: PLANS.map((p) => [p.name, p.monthly]) },
    { name: "features", columns: ["plan text", "feature text"], rows: PLANS.flatMap((p) => p.has.map((want) => [p.name, WANTS[want]])) },
    {
      name: "offers",
      columns: ["offer text", "fee_off integer", "percent_off integer", "dollars_off integer", "months_on integer", "prepaid integer", "covers integer", "ends text"],
      rows: OFFERS.map((o) => [o.name, o.feeOff, o.percentOff, o.dollarsOff, o.monthsOn, o.prepaid, o.covers, iso(o.ends)]),
    },
  ],
  params: (s) => ({ ":wanted": WANTS[s.want], ":stay": s.stay, ":today": iso(s.today) }),
  about: (s) => `Looks for ${WANTS[s.want]}, over ${count(s.stay, "month")}, on ${iso(s.today)}.`,
  agree(rows, s) {
    const { saves } = deal(s.want, s.stay, s.today);
    const running = OFFERS.map((o, i) => ({ name: o.name, saved: saves[i] })).filter((o) => o.saved !== null);
    if (!running.length) return rows.length ? `The demo has nothing to offer. This gives ${count(rows.length, "row")}.` : "All rows are left out, the same as in the demo.";
    const same = running.filter((o) => rows.some((r) => r.offer === o.name && r.saved === o.saved && r.place === 1 + running.filter((x) => x.saved! > o.saved!).length)).length;
    return same === running.length && rows.length === same ? `All ${count(same, "offer")} match the demo.` : `${same} of ${count(running.length, "offer")} match the demo.`;
  },
};
