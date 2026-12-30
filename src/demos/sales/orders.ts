// June’s sales as orders, the way a sales system would hold them: one row per order, with a few that shouldn’t count.
import { DAYS, JUNE, PRODUCTS, SOLD, STORES, YEAR } from "./data.ts";

export interface Order {
  id: string;
  /** As 2026-06-24. */
  date: string;
  day: number;
  store: number;
  product: string;
  units: number;
  status: "Completed" | "Cancelled";
  loaded: string;
}
/** Something the stores sell that has no target. */
export const OTHER = "Speakers";
const two = (n: number): string => String(n).padStart(2, "0");
const orderId = (n: number): string => `SO-${20000 + n}`;
export const dateOf = (day: number, month = JUNE): string => `${YEAR}-${two(month + 1)}-${two(day)}`;
/** Orders are loaded in the evening. A change made later comes in again with the next load. */
export const LOADS = ["18:00", "21:00"] as const;

/** Every order in June, oldest first. Beside the ones that add up to the daily sales there are older copies, cancelled orders and other products. */
export const ORDERS: Order[] = (() => {
  const out: Order[] = [];
  let n = 0;
  let turn = 0;
  for (let day = 1; day <= DAYS[JUNE]; day++)
    for (const store of STORES.keys()) {
      const put = (product: string, units: number, status: Order["status"] = "Completed", copies = 1): void => {
        const id = orderId(++n);
        // The older copy says one more than the customer took in the end
        for (let c = copies; c; c--) out.push({ id, date: dateOf(day), day, store, product, units: units + c - 1, status, loaded: `${dateOf(day)} ${LOADS[LOADS.length - c]}` });
      };
      PRODUCTS.forEach((name, product) => {
        const sold = SOLD[store][product][JUNE];
        for (let left = sold[day] - sold[day - 1]; left > 0; ) {
          const units = Math.min(left, 1 + (turn % 3 ? 0 : turn % 2 ? 1 : 2));
          left -= units;
          put(name, units, "Completed", ++turn % 41 ? 1 : 2);
          if (turn % 53 === 0) put(name, 1, "Cancelled");
          if (turn % 29 === 0) put(OTHER, 1 + (turn % 4));
        }
      });
    }
  return out;
})();
/** The orders in by the end of one day. */
export const upTo = (day: number): Order[] => ORDERS.filter((o) => o.day <= day);
/** The number the next order gets. */
export const nextId = (day: number): string => orderId(+upTo(day).at(-1)!.id.slice(3) - 20000 + 1);
