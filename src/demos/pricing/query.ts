// The SQL behind the page. The page shows this text, runs it, and the tests run it too.
import type { Table } from "../lib/lab.ts";
import { PLANS, PRODUCTS, dateOf, describe } from "./data.ts";
import type { State } from "./demo.ts";
import { ENTRIES, reason, type Entry } from "./list.ts";
import { finds } from "./model.ts";
import { LATE, LOAD_TIME, listed } from "./sent.ts";

const LATEST = `WITH latest AS (
    SELECT Code, Description, PlanClass,
           OpenTo, Type, Amount, Months,
           Starts, Ends,
           ROW_NUMBER() OVER (
               PARTITION BY Code
               ORDER BY ModifiedAt DESC
           ) AS copy_no
    FROM dbo.sharepoint_offers
)`;
/** The lines that follow the slicers. One product, one kind of customer, or neither. */
function slicers(s: State): string {
  const open = finds(s.who).map((o) => `'${o}'`);
  return (s.who < 0 ? "" : open.length > 1 ? `\n      AND o.OpenTo IN (${open.join(", ")})` : `\n      AND o.OpenTo = ${open[0]}`) + (s.product < 0 ? "" : `\n      AND p.Product = '${PRODUCTS[s.product]}'`);
}

export const QUERIES: Record<"offers" | "out" | "lookup", { name: string; sql: (s: State) => string }> = {
  offers: {
    name: "Offers",
    sql: () => `-- One row per offer that is safe to quote
${LATEST}
SELECT o.Code, o.Description, o.PlanClass,
       o.OpenTo, o.Type, o.Amount, o.Months,
       o.Starts, o.Ends
FROM latest AS o
INNER JOIN dbo.excel_prices AS p
    ON p.PlanClass = o.PlanClass
WHERE o.copy_no = 1
  AND o.Ends IS NOT NULL
  AND NOT (o.Type = 'Set price'
           AND o.Amount >= p.Price)
ORDER BY o.Code;`,
  },
  out: {
    name: "Left out",
    sql: () => `-- What stays off the page, and why
${LATEST}
SELECT o.Code,
       CASE
           WHEN o.copy_no > 1
               THEN 'An older copy'
           WHEN o.Ends IS NULL
               THEN 'No end date'
           ELSE 'Dearer than before'
       END AS Reason,
       o.Description, o.PlanClass
FROM latest AS o
INNER JOIN dbo.excel_prices AS p
    ON p.PlanClass = o.PlanClass
WHERE o.copy_no > 1
   OR o.Ends IS NULL
   OR (o.Type = 'Set price'
       AND o.Amount >= p.Price)
ORDER BY o.Code;`,
  },
  lookup: {
    name: "Check the page",
    sql: (s) => `-- The page's own sums, done again in SQL
WITH saving AS (
    SELECT o.Code, o.PlanClass, o.Months,
           p.Price,
           CASE o.Type
               WHEN 'Dollars off' THEN o.Amount
               WHEN 'Percent off'
                   THEN p.Price * o.Amount / 100.0
               WHEN 'Credit'
                   THEN 1.0 * o.Amount / o.Months
               ELSE p.Price - o.Amount
           END AS Saved
    FROM dbo.offers AS o
    INNER JOIN dbo.excel_prices AS p
        ON p.PlanClass = o.PlanClass
    CROSS JOIN dbo.last_load AS t
    WHERE t.LoadedOn BETWEEN o.Starts
                         AND o.Ends${slicers(s)}
)
SELECT Code, PlanClass, Price AS PrePromo,
       Price - Saved AS PostPromo,
       Saved * Months AS SavedTotal
FROM saving
ORDER BY SavedTotal DESC, Code;`,
  },
};
export type Query = keyof typeof QUERIES;

const row = (e: Entry): (string | number | null)[] => [e.code, describe(e), PLANS[e.plan].name, e.open, e.kind, e.amount, e.months, dateOf(e.starts), e.ends === null ? null : dateOf(e.ends)];
const SHAPE = ["Code text", "Description text", "PlanClass text", "OpenTo text", "Type text", "Amount real", "Months integer", "Starts text", "Ends text"];
/** The list with the visitor’s offer at its end, and what is safe to quote from it. */
export const entries = (s: State): Entry[] => [...ENTRIES, ...listed(s)];
export const kept = (s: State): Entry[] => entries(s).filter((e, i, all) => !reason(e, all[i + 1]));
/** The day of the last load, as Fabric knows it. */
export const loadDay = (s: State): number => (s.fault === "late" ? s.day - LATE : s.day);

/** What the two sources hold, the offers that are safe to quote, and when they were loaded. */
export const inputs = (s: State): Table[] => [
  { name: "dbo.sharepoint_offers", columns: [...SHAPE, "ModifiedAt text"], rows: entries(s).map((e) => [...row(e), e.modified]) },
  { name: "dbo.excel_prices", columns: ["Product text", "PlanClass text", "Price integer"], rows: PLANS.map((p) => [PRODUCTS[p.product], p.name, p.price]) },
  { name: "dbo.offers", columns: SHAPE, rows: kept(s).map(row) },
  { name: "dbo.last_load", columns: ["LoadedOn text", "LoadedAt text"], rows: [[dateOf(loadDay(s)), `${dateOf(loadDay(s))} ${LOAD_TIME}`]] },
];
