// Runs the SQL on the page, in the visitor’s browser, and compares its rows with the report’s.
import type { Mounted } from "../lib/frame.ts";
import { num } from "../lib/html.ts";
import { answer, type Answer } from "../lib/lab.ts";
import { DAYS, JUNE, MONTHS, PRODUCTS, SOLD, STORES, TARGETS, storeId } from "./data.ts";
import type { State } from "./demo.ts";
import { OTHER, dateOf, upTo, type Order } from "./orders.ts";
import { QUERIES, inputs, mine, type Query } from "./query.ts";
import { held, saleOf } from "./sent.ts";

/** Why an order stays out of the report, or nothing. `later` is the next row in the export. */
const reason = (o: Order, later?: Order): string => (later?.id === o.id ? "An older copy" : o.status === "Cancelled" ? "Cancelled" : o.product === OTHER ? "Not a core product" : "");

/** The products in the order SQL sorts them: capitals first, so nbn comes last. */
const SORTED = PRODUCTS.map((name, p) => ({ name, p })).sort((a, b) => (a.name < b.name ? -1 : 1));

/** What each query should give, worked out from the report’s own numbers and without any SQL. */
export function expected(tab: Query, s: State): Answer[] {
  if (tab === "targets")
    return [...MONTHS.keys()].reverse().flatMap((m) => STORES.flatMap((_, store) => SORTED.map(({ name, p }) => ({ MonthStart: dateOf(1, m), StoreID: storeId(store), CoreProduct: name, Units: TARGETS[store][p][m] }))));
  if (tab === "out") {
    const all = [...upTo(s.day), ...mine(s)];
    return all.flatMap((o, i) => (reason(o, all[i + 1]) ? [{ OrderID: o.id, StoreID: storeId(o.store), Product: o.product, Units: o.units, Reason: reason(o, all[i + 1]) }] : [])).reverse();
  }
  const sale = held(s) ? undefined : saleOf(s);
  return Array.from({ length: Math.min(s.day, DAYS[JUNE]) }, (_, i) => s.day - i).flatMap((day) =>
    STORES.flatMap((_, store) =>
      SORTED.flatMap(({ name, p }) => {
        const Units = SOLD[store][p][JUNE][day] - SOLD[store][p][JUNE][day - 1] + (sale && day === s.day && sale.store === store && sale.product === p ? sale.units : 0);
        return Units ? [{ OrderDate: dateOf(day), StoreID: storeId(store), CoreProduct: name, Units }] : [];
      }),
    ),
  );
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
      const { rows, ms } = await answer(QUERIES[tab].sql, inputs(s));
      const time = `(${Math.max(1, Math.round(ms))} ms) in SQLite, in your browser`;
      live.change({ ran: same(rows, expected(tab, s)) ? `✓ Succeeded ${time}. All ${num(rows.length)} rows match the report’s own.` : `Ran ${time}, but the rows don’t match the report’s own.` }, false);
    } catch (error) {
      live.change({ ran: `SQLite stopped: ${(error as Error).message}` }, false);
    }
  });
}
