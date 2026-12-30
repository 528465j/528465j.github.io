// The semantic model as data: its tables, how they join, and every measure in DAX.
// The model view, the code window and the Power BI check all read from here, so they can't drift apart.

export interface Column {
  name: string;
  kind: "text" | "number" | "date";
  /** The name can be read on the masked report. The rest is worked out from it. */
  seen?: boolean;
  key?: boolean;
}
export interface Table {
  name: string;
  /** What one row is. */
  row: string;
  columns: Column[];
}

export const TABLES: Table[] = [
  {
    name: "Sales",
    row: "One row per day, store and product sold",
    columns: [
      { name: "Date", kind: "date" },
      { name: "Store ID", kind: "text" },
      { name: "Core Product", kind: "text" },
      { name: "Units", kind: "number" },
    ],
  },
  {
    name: "Calendar",
    row: "One row per day",
    columns: [
      { name: "Date", kind: "date", key: true },
      { name: "Months", kind: "text", seen: true },
      { name: "Month no", kind: "number" },
      { name: "Qtr", kind: "text", seen: true },
    ],
  },
  {
    name: "Stores",
    row: "One row per store",
    columns: [
      { name: "Store ID", kind: "text", key: true },
      { name: "Store", kind: "text" },
      { name: "Cohort", kind: "text" },
    ],
  },
  {
    name: "Products",
    row: "One row per product",
    columns: [
      { name: "Core Product", kind: "text", seen: true, key: true },
      { name: "Points", kind: "number" },
    ],
  },
  {
    name: "Targets",
    row: "One row per month, store and product",
    columns: [
      { name: "Month start", kind: "date" },
      { name: "Store ID", kind: "text" },
      { name: "Core Product", kind: "text" },
      { name: "Units", kind: "number" },
    ],
  },
  {
    name: "Star ratings",
    row: "One row per rating",
    columns: [
      { name: "Stars", kind: "number", key: true },
      { name: "Points needed", kind: "number" },
    ],
  },
];

/** One row on the left filters many on the right. Sales and targets never touch: they meet in the three tables they share. */
export const JOINS = [
  { one: "Calendar[Date]", many: "Sales[Date]" },
  { one: "Stores[Store ID]", many: "Sales[Store ID]" },
  { one: "Products[Core Product]", many: "Sales[Core Product]" },
  { one: "Calendar[Date]", many: "Targets[Month start]" },
  { one: "Stores[Store ID]", many: "Targets[Store ID]" },
  { one: "Products[Core Product]", many: "Targets[Core Product]" },
];

export interface Measure {
  /** The name can be read on the masked report. */
  seen?: boolean;
  /** The report shows the result, but not enough of it to be sure of the sum. */
  guess?: boolean;
  /** Columns the DAX names, and measures it calls. */
  columns: string[];
  uses: string[];
  dax: string;
  /** A comment above it in the script. */
  note?: string;
}

const LIST = {
  Actual: { note: "The + 0 keeps a product with no sales yet on the chart.", seen: true, columns: ["Sales[Units]"], uses: [], dax: "SUM ( Sales[Units] ) + 0" },
  Target: { seen: true, columns: ["Targets[Units]"], uses: [], dax: "SUM ( Targets[Units] )" },
  "Target Achievement (%)": { seen: true, columns: [], uses: ["Actual", "Target"], dax: "DIVIDE ( [Actual], [Target] )" },
  "Cohort (%)": {
    note: "The same sum over every store of the same kind.",
    seen: true,
    guess: true,
    columns: ["Stores[Cohort]"],
    uses: ["Target Achievement (%)"],
    dax: `CALCULATE (
    [Target Achievement (%)],
    REMOVEFILTERS ( Stores ),
    VALUES ( Stores[Cohort] )
)`,
  },
  "Points achieved": {
    note: "A product gives its points once it reaches its target.",
    seen: true,
    columns: ["Products[Points]"],
    uses: ["Target Achievement (%)"],
    dax: `SUMX (
    Products,
    IF (
        [Target Achievement (%)] >= 1,
        Products[Points]
    )
)`,
  },
  "Star rating": {
    guess: true,
    columns: ["Star ratings[Points needed]", "Star ratings[Stars]"],
    uses: ["Points achieved"],
    dax: `VAR Earned = [Points achieved]
RETURN
    CALCULATE (
        MAX ( 'Star ratings'[Stars] ),
        'Star ratings'[Points needed] <= Earned
    )`,
  },
  "Days in period": { columns: ["Calendar[Date]"], uses: [], dax: "COUNTROWS ( 'Calendar' )" },
  "Days gone": {
    note: "Days up to the last sale in any store.",
    columns: ["Sales[Date]", "Calendar[Date]"],
    uses: [],
    dax: `VAR LastSale =
    CALCULATE (
        MAX ( Sales[Date] ),
        REMOVEFILTERS ()
    )
RETURN
    COUNTROWS (
        FILTER (
            'Calendar',
            'Calendar'[Date] <= LastSale
        )
    )`,
  },
  "Days left": { columns: [], uses: ["Days in period", "Days gone"], dax: "[Days in period] - [Days gone]" },
  "Current Run Rate": { seen: true, columns: [], uses: ["Actual", "Days gone"], dax: "DIVIDE ( [Actual], [Days gone] )" },
  "Required Run Rate": {
    note: "Blank once the target is reached. It never divides by nought.",
    seen: true,
    columns: [],
    uses: ["Target", "Actual", "Days left"],
    dax: `VAR ToSell = [Target] - [Actual]
VAR DaysToGo = MAX ( [Days left], 1 )
RETURN
    IF ( ToSell > 0, DIVIDE ( ToSell, DaysToGo ) )`,
  },
  Projection: { seen: true, columns: [], uses: ["Current Run Rate", "Days in period"], dax: "[Current Run Rate] * [Days in period]" },
  "PACE (%)": { seen: true, columns: [], uses: ["Projection", "Target"], dax: "DIVIDE ( [Projection], [Target] )" },
} satisfies Record<string, Measure>;

export type MeasureName = keyof typeof LIST;
export const MEASURES: Record<MeasureName, Measure> = LIST;
export const NAMES = Object.keys(LIST) as MeasureName[];

/** A measure, and every measure it calls, the deepest first. */
export function chain(name: MeasureName): MeasureName[] {
  const out: MeasureName[] = [];
  const walk = (m: MeasureName) => {
    for (const u of MEASURES[m].uses) walk(u as MeasureName);
    if (!out.includes(m)) out.push(m);
  };
  walk(name);
  return out;
}

/** A measure, then the measures it calls, from the chart down to the units. */
export function down(names: MeasureName[]): MeasureName[] {
  const out: MeasureName[] = [];
  for (let row = names; row.length; row = row.flatMap((m) => MEASURES[m].uses as MeasureName[])) for (const m of row) if (!out.includes(m)) out.push(m);
  return out;
}

/** One measure as it would be typed. Short ones stay on one line, and no line is longer than the panel beside the model. */
export const written = (name: MeasureName): string => {
  const { dax } = MEASURES[name];
  return `${name} =${dax.includes("\n") || name.length + dax.length > 48 ? "\n" : " "}${dax}`;
};
