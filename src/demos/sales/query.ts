// The SQL behind the report. The page shows this text, runs it, and the tests run it too.
import { COHORTS, MONTHS, POINTS, PRODUCTS, STORES, TARGETS, cohortOf, storeId } from "./data.ts";
import type { State } from "./demo.ts";
import type { Table } from "../lib/lab.ts";
import { LOADS, OTHER, dateOf, nextId, upTo, type Order } from "./orders.ts";
import type { Fault } from "./sent.ts";

const LATEST = `WITH latest AS (
    SELECT OrderID, OrderDate, StoreID,
           Product, Units, Status,
           ROW_NUMBER() OVER (
               PARTITION BY OrderID
               ORDER BY LoadedAt DESC
           ) AS copy_no
    FROM dbo.salesforce_orders
)`;
export const QUERIES = {
  daily: {
    name: "Daily sales",
    sql: `-- One row per day, store and product
${LATEST}
SELECT l.OrderDate, l.StoreID,
       p.CoreProduct,
       SUM(l.Units) AS Units
FROM latest AS l
INNER JOIN dbo.core_products AS p
    ON p.CoreProduct = l.Product
WHERE l.copy_no = 1
  AND l.Status <> 'Cancelled'
GROUP BY l.OrderDate, l.StoreID,
         p.CoreProduct
ORDER BY l.OrderDate DESC, l.StoreID,
         p.CoreProduct;`,
  },
  targets: {
    name: "Targets",
    sql: `-- One target per month, store and product
SELECT t.MonthStart, s.StoreID,
       p.CoreProduct,
       t.Target AS Units
FROM dbo.excel_targets AS t
INNER JOIN dbo.stores AS s
    ON s.Store = t.Store
INNER JOIN dbo.core_products AS p
    ON p.CoreProduct = t.Product
ORDER BY t.MonthStart DESC, s.StoreID,
         p.CoreProduct;`,
  },
  out: {
    name: "Left out",
    sql: `-- What stays out of the report, and why
${LATEST}
SELECT l.OrderID, l.StoreID,
       l.Product, l.Units,
       CASE
           WHEN l.copy_no > 1
               THEN 'An older copy'
           WHEN l.Status = 'Cancelled'
               THEN 'Cancelled'
           ELSE 'Not a core product'
       END AS Reason
FROM latest AS l
LEFT JOIN dbo.core_products AS p
    ON p.CoreProduct = l.Product
WHERE l.copy_no > 1
   OR l.Status = 'Cancelled'
   OR p.CoreProduct IS NULL
ORDER BY l.OrderID DESC;`,
  },
} as const;
export type Query = keyof typeof QUERIES;

/** The visitor’s order as it arrives: one row, or two when it is loaded twice. */
export function mine(s: { day: number; store: number; to: number; units: number; fault: Fault }): Order[] {
  const order: Order = { id: nextId(s.day), date: dateOf(s.day), day: s.day, store: s.store, product: s.fault === "other" ? OTHER : PRODUCTS[s.to], units: s.units, status: s.fault === "cancelled" ? "Cancelled" : "Completed", loaded: "" };
  return LOADS.slice(s.fault === "twice" ? 0 : 1).map((time) => ({ ...order, loaded: `${order.date} ${time}` }));
}
const row = (o: Order): (string | number)[] => [o.id, o.date, storeId(o.store), o.product, o.units, o.status, o.loaded];
/** What the three sources hold, with the visitor’s order last. */
export const inputs = (s: State): Table[] => [
  { name: "dbo.salesforce_orders", columns: ["OrderID text", "OrderDate text", "StoreID text", "Product text", "Units integer", "Status text", "LoadedAt text"], rows: [...upTo(s.day), ...mine(s)].map(row) },
  { name: "dbo.excel_targets", columns: ["MonthStart text", "Store text", "Product text", "Target integer"], rows: MONTHS.flatMap((_, m) => STORES.flatMap((store, i) => PRODUCTS.map((product, p) => [dateOf(1, m), store, product, TARGETS[i][p][m]]))) },
  { name: "dbo.core_products", columns: ["CoreProduct text", "Points integer"], rows: PRODUCTS.map((name, p) => [name, POINTS[p]]) },
  { name: "dbo.stores", columns: ["StoreID text", "Store text", "Cohort text"], rows: STORES.map((name, i) => [storeId(i), name, COHORTS[cohortOf(i)]]) },
];
