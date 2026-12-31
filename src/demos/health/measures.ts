// Every measure of the star schema in DAX, written for this page. The 2024 file had none: its charts summed columns.
// The model view, the code window and the Power BI check all read from here, so they can’t drift apart.

/** The folders a measure sits in, one for each page of the report and one for the checks. */
export const FOLDERS = ["Suicide analysis", "Areas of focus", "Life expectancy", "Checks"] as const;

export interface Measure {
  folder: number;
  /** Columns the DAX names, and measures it calls. */
  columns: string[];
  uses: string[];
  dax: string;
  /** What it guards against, or why it is written this way. It stands above the code as a comment. */
  note: string;
}

const NEWEST = "Periods[Last year]";
/** A life-expectancy column, read for the place shown and the newest period that has it. */
const life = (column: string, more = ""): string => `VAR Shown = [Place shown]
RETURN
    CALCULATE (
        LASTNONBLANKVALUE (
            Periods[Last year],
            SELECTEDVALUE (
                'Life expectancy'[${column}]
            )
        ),${more}
        REMOVEFILTERS ( Places ),
        Places[Name] = Shown
    )`;
/** One group of people over the other. */
const ratio = (measure: string): string => `DIVIDE (
    CALCULATE (
        [${measure}],
        People[Role] = "Focus"
    ),
    CALCULATE (
        [${measure}],
        People[Role] = "Comparison"
    )
)`;

const LIST = {
  "Suicide deaths": {
    folder: 0,
    note: "One period, one split and no totals, so nobody is counted twice.",
    columns: ["Groups[Split]", NEWEST, "Deaths[Deaths]", "Places[Kind]"],
    uses: [],
    dax: `VAR Split =
    SELECTEDVALUE ( Groups[Split], "Everyone" )
RETURN
    CALCULATE (
        LASTNONBLANKVALUE (
            Periods[Last year],
            SUM ( Deaths[Deaths] )
        ),
        Groups[Split] = Split,
        KEEPFILTERS ( Places[Kind] = "Place" )
    )`,
  },
  "Share of deaths": {
    folder: 0,
    note: "One group, over every group of the same kind.",
    columns: ["Groups[Split]"],
    uses: ["Suicide deaths"],
    dax: `DIVIDE (
    [Suicide deaths],
    CALCULATE (
        [Suicide deaths],
        REMOVEFILTERS ( Groups ),
        VALUES ( Groups[Split] )
    )
)`,
  },
  "Rank by deaths": {
    folder: 0,
    note: "1 is the place with the most. Totals don’t compete.",
    columns: ["Places[Place]", "Places[Kind]"],
    uses: ["Suicide deaths"],
    dax: `IF (
    HASONEVALUE ( Places[Place] ),
    RANKX (
        FILTER (
            ALL ( Places ),
            Places[Kind] = "Place"
        ),
        [Suicide deaths]
    )
)`,
  },
  "Rate per 100,000": {
    folder: 0,
    note: "Published, never worked out here. Two rates can’t be added, so two places give a blank.",
    columns: ["People[Role]", NEWEST, "Deaths[Rate]", "Groups[Split]"],
    uses: [],
    dax: `VAR Who =
    SELECTEDVALUE ( People[Role], "Focus" )
RETURN
    CALCULATE (
        LASTNONBLANKVALUE (
            Periods[Last year],
            SELECTEDVALUE ( Deaths[Rate] )
        ),
        Groups[Split] = "Everyone",
        People[Role] = Who
    )`,
  },
  "Rate shown": {
    folder: 0,
    note: "Where a place has no published rate, the five that do stand in.",
    columns: ["Places[Place]"],
    uses: ["Rate per 100,000"],
    dax: `COALESCE (
    [Rate per 100,000],
    CALCULATE (
        [Rate per 100,000],
        REMOVEFILTERS ( Places ),
        Places[Place] = "Five places"
    )
)`,
  },
  "Rate ratio": {
    folder: 0,
    note: "The disparity in one number.",
    columns: ["People[Role]"],
    uses: ["Rate shown"],
    dax: ratio("Rate shown"),
  },
  "Number of people": {
    folder: 1,
    note: "Surveys publish thousands. One person can give two reasons, so two answers give a blank and not a sum.",
    columns: ["Survey answers[Thousands]"],
    uses: [],
    dax: `1000
    * SELECTEDVALUE (
        'Survey answers'[Thousands]
    )`,
  },
  "Share of people": {
    folder: 1,
    note: "A percentage is read, never added or averaged.",
    columns: ["Survey answers[Share]"],
    uses: [],
    dax: "SELECTEDVALUE ( 'Survey answers'[Share] )",
  },
  "Margin of error": {
    folder: 1,
    note: "The 95% margin that was published with the share.",
    columns: ["Survey answers[Margin]"],
    uses: [],
    dax: "SELECTEDVALUE ( 'Survey answers'[Margin] )",
  },
  "Share ratio": {
    folder: 1,
    note: "The same disparity, for a survey.",
    columns: ["People[Role]"],
    uses: ["Share of people"],
    dax: ratio("Share of people"),
  },
  "Place shown": {
    folder: 2,
    note: "Four places and Australia have life expectancy. The rest show Australia, and the chart says so.",
    columns: ["Places[Name]"],
    uses: [],
    dax: `IF (
    ISEMPTY ( 'Life expectancy' ),
    "Australia",
    SELECTEDVALUE ( Places[Name] )
)`,
  },
  "Life expectancy (years)": { folder: 2, note: "The newest period that is measured, for the place shown.", columns: [NEWEST, "Life expectancy[Years]", "Places[Name]"], uses: ["Place shown"], dax: life("Years") },
  "Lower limit": { folder: 2, note: "The 95% limit below it, as published.", columns: [NEWEST, "Life expectancy[Lower]", "Places[Name]"], uses: ["Place shown"], dax: life("Lower") },
  "Upper limit": { folder: 2, note: "The 95% limit above it, as published.", columns: [NEWEST, "Life expectancy[Upper]", "Places[Name]"], uses: ["Place shown"], dax: life("Upper") },
  "Gap in years": {
    folder: 2,
    note: "The published gap. It was worked out before rounding, so subtracting the charts can be 0.1 off.",
    columns: [NEWEST, "Life expectancy[Gap]", "People[Role]", "Places[Name]"],
    uses: ["Place shown"],
    dax: life("Gap", `\n        People[Role] = "Focus",`),
  },
  "Estimated gap": {
    folder: 2,
    note: "The Commission’s own straight-line estimate, for periods still to come.",
    columns: [NEWEST, "Life expectancy[Trend]", "People[Role]", "Places[Name]"],
    uses: ["Place shown"],
    dax: life("Trend", `\n        People[Role] = "Focus",`),
  },
  "Straight-line gap": {
    folder: 3,
    note: "The same line, worked out again from the measured gaps.",
    columns: [NEWEST],
    uses: ["Gap in years"],
    dax: `VAR Measured =
    FILTER (
        ALL ( Periods ),
        NOT ISBLANK ( [Gap in years] )
    )
VAR Line =
    LINESTX (
        Measured,
        [Gap in years],
        Periods[Last year]
    )
RETURN
    MAXX ( Line, [Slope1] )
        * MAX ( Periods[Last year] )
        + MAXX ( Line, [Intercept] )`,
  },
  "Limits out of order": {
    folder: 3,
    note: "A life expectancy has to sit between its two limits.",
    columns: ["Life expectancy[Years]", "Life expectancy[Lower]", "Life expectancy[Upper]"],
    uses: [],
    dax: `COUNTROWS (
    FILTER (
        'Life expectancy',
        VAR Years = 'Life expectancy'[Years]
        VAR Low = 'Life expectancy'[Lower]
        VAR High = 'Life expectancy'[Upper]
        RETURN
            High > 0
                && ( Years < Low || Years > High )
    )
) + 0`,
  },
  "Off the published total": {
    folder: 3,
    note: "Five places add up to a total that is published too, in all ten periods.",
    columns: ["Periods[Period]", "Deaths[Rate]", "Deaths[Deaths]", "Places[Place]"],
    uses: ["Suicide deaths"],
    dax: `SUMX (
    VALUES ( Periods[Period] ),
    VAR Added =
        CALCULATE (
            [Suicide deaths],
            REMOVEFILTERS ( Places ),
            NOT ISBLANK ( Deaths[Rate] )
        )
    VAR Published =
        CALCULATE (
            SUM ( Deaths[Deaths] ),
            REMOVEFILTERS ( Places ),
            Places[Place] = "Five places"
        )
    RETURN
        ABS ( Added - Published )
)`,
  },
  "Rows with no place": {
    folder: 3,
    note: "A misspelt state matches no row of Places, so its figures would vanish from every chart.",
    columns: ["Places[Place]"],
    uses: [],
    dax: `CALCULATE (
    COUNTROWS ( Deaths )
        + COUNTROWS ( 'Survey answers' )
        + COUNTROWS ( 'Life expectancy' ),
    ISBLANK ( Places[Place] )
) + 0`,
  },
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
/** A measure, then the measures it calls, from the chart down to the columns. */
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
