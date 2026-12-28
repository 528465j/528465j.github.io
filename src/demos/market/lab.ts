import type { Lab } from "../lib/lab.ts";
import { by, type State } from "./demo.ts";
import { SALES, book, iso, report } from "./model.ts";

export const lab: Lab<State> = {
  tables: (s) => [{ name: "sales", columns: ["sale_id integer", "sold_on text", "recorded_on text", "price integer"], rows: book(s.typo).map((x) => [x.id, iso(x.sold), iso(x.recorded), x.price]) }],
  params: (s) => ({ ":as_at": iso(s.day), ":known_by": iso(by(s)), ":days": s.days }),
  about: () => `Reads ${SALES.length} sales and keeps the ones that were on record in time.`,
  agree([r], s) {
    const a = report(s, by(s));
    const near = (x: unknown, y: number | null): boolean => (y === null ? x === null : Math.abs(+x! - y) < 1e-6);
    return r && r.sales === a.sales && near(r.middle_price, a.middle) && near(r.average_price, a.average) ? "All three figures agree with the demo." : "The figures do not match the demo.";
  },
};
