// Runs the SQL on the page, in the visitor’s browser, and compares its rows with the page’s.
import type { Mounted } from "../lib/frame.ts";
import { num } from "../lib/html.ts";
import { answer, type Answer } from "../lib/lab.ts";
import { OFFERS, PLANS, dateOf, describe, type Offer } from "./data.ts";
import type { State } from "./demo.ts";
import { reason } from "./list.ts";
import { filtered, sorted } from "./model.ts";
import { QUERIES, entries, inputs, loadDay, type Query } from "./query.ts";
import { held, mine } from "./sent.ts";

/** The offers the model holds once the visitor’s has been through Fabric. */
export const checked = (s: State): Offer[] => (held(s) ? OFFERS : [...OFFERS, mine(s)]);
const byCode = <T extends { code: string }>(list: T[]): T[] => [...list].sort((a, b) => (a.code < b.code ? -1 : 1));

/** What each query should give, worked out from the page’s own offers and without any SQL. */
export function expected(tab: Query, s: State): Answer[] {
  if (tab === "offers")
    return byCode(checked(s)).map((o) => ({ Code: o.code, Description: describe(o), PlanClass: PLANS[o.plan].name, OpenTo: o.open, Type: o.kind, Amount: o.amount, Months: o.months, Starts: dateOf(o.starts), Ends: dateOf(o.ends) }));
  if (tab === "out") {
    const all = entries(s);
    return byCode(all.flatMap((e, i) => (reason(e, all[i + 1]) ? [{ code: e.code, e, why: reason(e, all[i + 1]) }] : []))).map(({ e, why }) => ({ Code: e.code, Reason: why, Description: describe(e), PlanClass: PLANS[e.plan].name }));
  }
  // The same choice of customer and product as on the page. The plan and the status are left at “today, on any plan”.
  const rows = filtered({ who: s.who, product: s.product, plan: -1, status: "Active" }, s.day, { loaded: loadDay(s), list: checked(s) });
  return sorted(rows, "total", true).map((r) => ({ Code: r.code, PlanClass: PLANS[r.plan].name, PrePromo: r.before, PostPromo: r.after, SavedTotal: r.total }));
}
export const same = (a: Answer[], b: Answer[]): boolean => a.length === b.length && a.every((r, i) => Object.keys(b[i]).every((k) => r[k] === b[i][k]));

export function wireRun(live: Mounted<State>): void {
  document.addEventListener("click", async (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>("[data-query]");
    if (!button) return;
    const tab = button.dataset.query as Query;
    live.change({ ran: "Starting SQLite in your browser." }, false);
    const s = live.get();
    try {
      const { rows, ms } = await answer(QUERIES[tab].sql(s), inputs(s));
      const time = `(${Math.max(1, Math.round(ms))} ms) in SQLite, in your browser`;
      const [all, its] = rows.length === 1 ? ["The one row", "matches"] : [`All ${num(rows.length)} rows`, "match"];
      live.change({ ran: !same(rows, expected(tab, s)) ? `Ran ${time}, but the rows don’t match the report’s own.` : `✓ Succeeded ${time}. ${rows.length ? `${all} ${its} the report’s own` : "No offer is on, which matches the report’s own"}.` }, false);
    } catch (error) {
      live.change({ ran: `SQLite stopped: ${(error as Error).message}` }, false);
    }
  });
}
