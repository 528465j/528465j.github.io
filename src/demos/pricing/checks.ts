// What must hold for every plan, stay and date. Runs in the build, in the tests and on the page.
import type { CheckSet } from "../lib/checks.ts";
import { num } from "../lib/html.ts";
import { JOINING, LONGEST, OFFERS, PLANS, WANTS, date, deal, type Offer, type Plan, type Want } from "./model.ts";

interface Case {
  want: Want;
  stay: number;
  today: number;
}
const WANTED = WANTS.map((_, i) => i as Want).filter((want) => PLANS.some((p) => p.has.includes(want)));
/** From 14 October until every offer has ended. */
const [FROM, TO] = [14, 93];
const CASES: Case[] = WANTED.flatMap((want) =>
  Array.from({ length: LONGEST }, (_, i) => i + 1).flatMap((stay) => Array.from({ length: TO - FROM + 1 }, (_, i) => ({ want, stay, today: FROM + i }))),
);

/** Every bill, one month at a time: what they pay with the offer, or without one. */
function bills(plan: Plan, stay: number, o?: Offer): number {
  let paid = JOINING - (o?.feeOff ?? 0);
  if (o?.prepaid) paid += o.prepaid * plan.monthly;
  for (let month = 1; month <= stay; month++) {
    if (o && month <= o.covers) continue;
    const cut = o && (o.monthsOn === null || month <= o.monthsOn) ? (plan.monthly * o.percentOff) / 100 + o.dollarsOff : 0;
    paid += plan.monthly - cut;
  }
  return paid;
}

type Answer = ReturnType<typeof deal>;
const RULES: [string, (c: Case, d: Answer) => boolean][] = [
  ["No running offer saves more than the one picked", (_, d) => d.saves.every((s) => s === null || s <= d.saves[d.best]!)],
  ["No offer is picked after its last day", (c, d) => (d.best < 0 ? OFFERS.every((o) => o.ends < c.today) : OFFERS[d.best].ends >= c.today)],
  ["Each saving matches the bills, added up month by month", (c, d) => d.saves.every((s, i) => s === null || s === bills(d.plan!, c.stay) - bills(d.plan!, c.stay, OFFERS[i]))],
  ["The plan has what they want, and no cheaper plan does", (c, d) => d.plan!.has.includes(c.want) && PLANS.every((p) => p.monthly >= d.plan!.monthly || !p.has.includes(c.want))],
];

export const checks: CheckSet = {
  title: "Checks on every stay",
  over: `${num(CASES.length)} cases: every plan, stay and date until the offers end`,
  bug: "Plant a bug: rank the offers by the monthly saving",
  run(bug) {
    const answers = CASES.map((c) => deal(c.want, c.stay, c.today, bug));
    return RULES.map(([name, holds]) => {
      const bad = CASES.filter((c, i) => !holds(c, answers[i]));
      const [first] = bad;
      const got = first && answers[CASES.indexOf(first)];
      return {
        name,
        bad: bad.length,
        first: first ? `First failure: ${got!.plan!.name}, staying ${first.stay} ${first.stay === 1 ? "month" : "months"} from ${date(first.today)}. It picks “${OFFERS[got!.best]?.name}” instead of “${OFFERS[deal(first.want, first.stay, first.today).best]?.name}”.` : "",
        unit: ["case", "cases"],
      };
    });
  },
};
