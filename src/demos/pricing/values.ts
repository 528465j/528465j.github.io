// What each measure gives for the offers a filter leaves in. Null is a DAX blank.
import type { MeasureName } from "./measures.ts";
import type { Reading } from "./model.ts";

export const PRICES = ["Pre-promo price (Mo)", "Post-promo price (Mo)", "Savings (Mo)", "Savings (Tot)"] as const satisfies MeasureName[];
const FIELD = { "Pre-promo price (Mo)": "before", "Post-promo price (Mo)": "after", "Savings (Mo)": "saves", "Savings (Tot)": "total" } as const;

/** One of the four prices, added up over some offers. The page shows one offer to a row, so there it is simply that offer’s. */
export const priceOf = (name: (typeof PRICES)[number], rows: Reading[]): number | null => (rows.length ? rows.reduce((n, r) => n + r[FIELD[name]], 0) : null);
