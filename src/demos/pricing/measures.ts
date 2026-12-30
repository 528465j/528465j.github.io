// The semantic model as data: its tables, how they join, and its DAX.
// The model view, the code window and the Power BI check all read from here, so they can't drift apart.

export interface Column {
  name: string;
  /** The name can be read on the masked page. The rest is worked out from it. */
  seen?: boolean;
  key?: boolean;
  /** A calculated column. Its DAX is STATUS. */
  dax?: boolean;
}
export interface Table {
  name: string;
  /** What one row is. */
  row: string;
  columns: Column[];
}

export const TABLES: Table[] = [
  { name: "Customers", row: "One row per pair", columns: [{ name: "Consumer | Business | Both", seen: true }, { name: "Open to" }] },
  { name: "Plans", row: "One row per plan or class", columns: [{ name: "Product", seen: true }, { name: "Plan/Class", seen: true, key: true }, { name: "Price" }] },
  { name: "Last load", row: "One row", columns: [{ name: "Loaded at" }] },
  {
    name: "Offers",
    row: "One row per offer",
    columns: [
      { name: "Code", seen: true, key: true },
      { name: "Description", seen: true },
      { name: "Plan/Class", seen: true },
      { name: "Open to" },
      { name: "Type" },
      { name: "Amount" },
      { name: "Months" },
      { name: "Starts" },
      { name: "Offer End Date", seen: true },
      { name: "Status", seen: true, dax: true },
    ],
  },
];

/** The table on the left filters the one on the right. A choice can find several kinds of offer, so Customers has many rows on both ends. */
export const JOINS = [
  { from: "Plans[Plan/Class]", to: "Offers[Plan/Class]", one: true },
  { from: "Customers[Open to]", to: "Offers[Open to]", one: false },
];

/** Worked out once, when the offers load, and kept with them. */
export const STATUS = `SWITCH (
    TRUE (),
    Offers[Starts] > [Today], "Upcoming",
    Offers[Offer End Date] < [Today], "Ended",
    "Active"
)`;

export interface Measure {
  /** The name can be read on the masked page. */
  seen?: boolean;
  /** Columns the DAX names, and measures it calls. */
  columns: string[];
  uses: string[];
  dax: string;
  /** A comment above it in the script. */
  note?: string;
}

const LIST = {
  "Pre-promo price (Mo)": { note: "The price comes from the plan, so two offers on one plan can’t disagree.", seen: true, columns: ["Plans[Price]"], uses: [], dax: "SUMX ( Offers, RELATED ( Plans[Price] ) )" },
  "Post-promo price (Mo)": { seen: true, columns: [], uses: ["Pre-promo price (Mo)", "Savings (Mo)"], dax: "[Pre-promo price (Mo)] - [Savings (Mo)]" },
  "Savings (Mo)": {
    note: "Four ways to write an offer, one way to compare them.",
    seen: true,
    columns: ["Offers[Type]", "Offers[Amount]", "Offers[Months]", "Plans[Price]"],
    uses: [],
    dax: `SUMX (
    Offers,
    VAR Price = RELATED ( Plans[Price] )
    VAR Amount = Offers[Amount]
    VAR Months = Offers[Months]
    RETURN
        SWITCH (
            Offers[Type],
            "Dollars off", Amount,
            "Percent off", Price * Amount / 100,
            "Credit", DIVIDE ( Amount, Months ),
            "Set price", Price - Amount
        )
)`,
  },
  "Savings (Tot)": { seen: true, columns: ["Offers[Months]"], uses: ["Savings (Mo)"], dax: "SUMX ( Offers, [Savings (Mo)] * Offers[Months] )" },
  "Days Remaining": {
    note: "Nought on the last day, and blank for an offer that isn’t running.",
    seen: true,
    columns: ["Offers[Starts]", "Offers[Offer End Date]"],
    uses: ["Today"],
    dax: `VAR Begins = SELECTEDVALUE ( Offers[Starts] )
VAR Ends = SELECTEDVALUE ( Offers[Offer End Date] )
RETURN
    IF (
        Begins <= [Today] && Ends >= [Today],
        INT ( Ends - [Today] )
    )`,
  },
  Today: {
    note: "The service runs on UTC, 10 or 11 hours behind Sydney. Ten is enough by opening time, all year.",
    columns: [],
    uses: [],
    dax: `VAR Sydney = UTCNOW () + 10 / 24
RETURN
    DATE (
        YEAR ( Sydney ),
        MONTH ( Sydney ),
        DAY ( Sydney )
    )`,
  },
  "Last updated": { seen: true, columns: ["Last load[Loaded at]"], uses: [], dax: "MAX ( 'Last load'[Loaded at] )" },
  "Ending soon": {
    note: "The line in the orange banner.",
    columns: [],
    uses: ["Days Remaining"],
    dax: `VAR Soon =
    FILTER (
        Offers,
        NOT ISBLANK ( [Days Remaining] )
            && [Days Remaining] <= 7
    )
RETURN
    "Ending within 7 days: "
        & COUNTROWS ( Soon ) + 0
        & " of "
        & COUNTROWS ( Offers ) + 0`,
  },
} satisfies Record<string, Measure>;

export type MeasureName = keyof typeof LIST;
export const MEASURES: Record<MeasureName, Measure> = LIST;
export const NAMES = Object.keys(LIST) as MeasureName[];

/** A measure, and every measure it calls, the deepest first. */
export function chain(name: MeasureName): MeasureName[] {
  const out: MeasureName[] = [];
  const walk = (m: MeasureName): void => {
    for (const u of MEASURES[m].uses) walk(u as MeasureName);
    if (!out.includes(m)) out.push(m);
  };
  walk(name);
  return out;
}

const typed = (name: string, dax: string): string => `${name} =${dax.includes("\n") || name.length + dax.length > 48 ? "\n" : " "}${dax}`;
/** One measure as it would be typed. Short ones stay on one line, and no line is longer than the panel beside the model. */
export const written = (name: MeasureName): string => typed(name, MEASURES[name].dax);
export const writtenStatus = typed("Status", STATUS);
