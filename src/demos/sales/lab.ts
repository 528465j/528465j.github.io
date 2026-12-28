import { count, num } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import { rules, type State } from "./demo.ts";
import { DAYS, PRODUCTS, STORES, TARGETS, UNITS, UNSET, pace, units } from "./model.ts";

export const lab: Lab<State> = {
  tables: (s) => [
    {
      name: "sales",
      columns: ["store text", "product text", "day integer", "units integer"],
      rows: UNITS.flatMap((range, store) => range.flatMap((days, product) => days.slice(1).map((_, i) => [STORES[store], PRODUCTS[product], i + 1, units(store, product, i + 1, rules(s))]))),
    },
    {
      name: "targets",
      columns: ["store text", "product text", "target integer"],
      rows: TARGETS.flatMap((range, store) => range.map((target, product) => ({ store, product, target })))
        .filter((t) => !(s.unset && t.store === UNSET.store && t.product === UNSET.product))
        .map((t) => [STORES[t.store], PRODUCTS[t.product], t.target]),
    },
  ],
  params: (s) => ({ ":store": STORES[s.store], ":today": s.day, ":month_days": DAYS, ":full_week": s.wait }),
  about: (s) => `Reads ${num(STORES.length * PRODUCTS.length * DAYS)} rows, for ${STORES[s.store]} at the end of ${s.day} October.`,
  agree(rows, s) {
    if (s.day < s.wait) return rows.length ? `The demo waits until day ${s.wait}. This gives ${count(rows.length, "row")}.` : `All ${PRODUCTS.length} products wait until day ${s.wait}, the same as in the demo.`;
    const close = (a: unknown, b: number | null): boolean => (b === null ? a === null : typeof a === "number" && Math.abs(a - b) < 1e-9);
    const same = PRODUCTS.filter((name, product) => {
      const p = pace(s.store, product, s.day, rules(s));
      const behind = STORES.filter((_, store) => pace(store, product, s.day, rules(s)).behind).length;
      const row = rows.find((r) => r.product === name);
      return row && row.sold === p.sold && row.target === p.target && close(row.run_rate, p.rate) && close(row.required_rate, p.need) && close(row.on_pace_for, p.share) && row.stores_behind === behind;
    }).length;
    return same === PRODUCTS.length && rows.length === same ? `All ${count(same, "product")} match the demo.` : `${same} of ${count(PRODUCTS.length, "product")} match the demo.`;
  },
};
