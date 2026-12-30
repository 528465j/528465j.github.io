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
    name: "Calendar",
    row: "One row for each day",
    columns: [
      { name: "Date", kind: "date", key: true },
      { name: "Month", kind: "text", seen: true },
      { name: "Month no", kind: "number" },
      { name: "Qtr", kind: "text", seen: true },
    ],
  },
  {
    name: "Surveys",
    row: "One row for each survey",
    columns: [
      { name: "Survey ID", kind: "text", key: true },
      { name: "Survey Date", kind: "date" },
      { name: "Consultant ID", kind: "text" },
      { name: "Score", kind: "number" },
      { name: "Category", kind: "text" },
    ],
  },
  {
    name: "Consultants",
    row: "One row for each person",
    columns: [
      { name: "Consultant ID", kind: "text", key: true },
      { name: "Consultant Name", kind: "text", seen: true },
    ],
  },
  {
    name: "Star targets",
    row: "One row for each star rating",
    columns: [
      { name: "Stars", kind: "number", seen: true, key: true },
      { name: "Score needed", kind: "number" },
    ],
  },
  { name: "Refresh", row: "One row: the last refresh", columns: [{ name: "Finished at", kind: "date", seen: true }] },
];

/** One row on the left filters many on the right. */
export const JOINS = [
  { one: "Calendar[Date]", many: "Surveys[Survey Date]" },
  { one: "Consultants[Consultant ID]", many: "Surveys[Consultant ID]" },
];

export interface Measure {
  /** The name can be read on the masked report. */
  seen?: boolean;
  /** Columns the DAX names, and measures it calls. */
  columns: string[];
  uses: string[];
  dax: string;
  /** A comment above it in the script. */
  note?: string;
}

const required = (n: number): Measure => ({
  seen: true,
  columns: ["Star targets[Stars]"],
  uses: ["Advocates required"],
  dax: `CALCULATE ( [Advocates required], 'Star targets'[Stars] = ${n} )`,
});
const number = (category: string): Measure => ({
  seen: true,
  columns: ["Surveys[Category]"],
  uses: [],
  dax: `CALCULATE ( COUNTROWS ( Surveys ), Surveys[Category] = "${category}" ) + 0`,
});

const LIST = {
  Volume: { seen: true, columns: ["Surveys[Survey ID]"], uses: [], dax: "COUNTROWS ( Surveys )" },
  "Number of Advocates": number("Advocate"),
  "Number of Passives": number("Passive"),
  "Number of Detractors": number("Detractor"),
  Score: {
    note: "Blank when nobody answered, so a trend line skips that month.",
    columns: [],
    uses: ["Number of Advocates", "Number of Detractors", "Volume"],
    dax: `DIVIDE (
    100 * ( [Number of Advocates] - [Number of Detractors] ),
    [Volume]
)`,
  },
  "Score (%)": { note: "The + 0 keeps people with no surveys on the chart.", seen: true, columns: [], uses: ["Score"], dax: "[Score] + 0" },
  Stars: {
    columns: ["Star targets[Score needed]", "Star targets[Stars]"],
    uses: ["Score (%)"],
    dax: `MAXX (
    FILTER ( 'Star targets', 'Star targets'[Score needed] <= [Score (%)] ),
    'Star targets'[Stars]
)`,
  },
  "Store Average Score": { seen: true, columns: ["Consultants[Consultant Name]"], uses: ["Score"], dax: "CALCULATE ( [Score], REMOVEFILTERS ( Consultants ) )" },
  Trend: {
    note: "The last month shown less the first. Above 0 is green, below 0 is red.",
    columns: ["Calendar[Month no]"],
    uses: ["Score"],
    dax: `VAR Shown = ALLSELECTED ( 'Calendar' )
VAR FirstMonth = MINX ( Shown, 'Calendar'[Month no] )
VAR LastMonth = MAXX ( Shown, 'Calendar'[Month no] )
VAR FirstScore =
    CALCULATE ( [Score], Shown, 'Calendar'[Month no] = FirstMonth )
VAR LastScore =
    CALCULATE ( [Score], Shown, 'Calendar'[Month no] = LastMonth )
RETURN
    LastScore - FirstScore`,
  },
  "Avg Score": { seen: true, columns: ["Calendar[Month]"], uses: ["Score"], dax: "AVERAGEX ( VALUES ( 'Calendar'[Month] ), [Score] )" },
  Volatility: {
    note: "The standard deviation of the monthly scores, once there are three.",
    seen: true,
    columns: ["Calendar[Month]"],
    uses: ["Score"],
    dax: `VAR Monthly =
    FILTER ( VALUES ( 'Calendar'[Month] ), NOT ISBLANK ( [Score] ) )
RETURN
    IF ( COUNTROWS ( Monthly ) >= 3, STDEVX.P ( Monthly, [Score] ) )`,
  },
  "Advocates required": {
    note: "How many advocates in a row bring the score up to the target.",
    columns: ["Star targets[Score needed]"],
    uses: ["Volume", "Number of Advocates", "Number of Detractors"],
    dax: `VAR Goal = MAX ( 'Star targets'[Score needed] )
VAR Net = [Number of Advocates] - [Number of Detractors]
VAR Gap = Goal * [Volume] - 100 * Net
RETURN
    IF ( Gap > 0, ROUNDUP ( DIVIDE ( Gap, 100 - Goal ), 0 ) )`,
  },
  "Advocates required to reach 3 stars": required(3),
  "Advocates required to reach 4 stars": required(4),
  "Advocates required to reach 5 stars": required(5),
  "Last Refresh": { seen: true, columns: ["Refresh[Finished at]"], uses: [], dax: "MAX ( Refresh[Finished at] )" },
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

/** One measure as it would be typed. Short ones stay on one line. */
export const written = (name: MeasureName): string => {
  const { dax } = MEASURES[name];
  return `${name} =${dax.includes("\n") || name.length + dax.length > 72 ? "\n" : " "}${dax}`;
};
