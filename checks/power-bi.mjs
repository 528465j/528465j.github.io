// Four pages show DAX, and only Power BI can run it. This writes a script that checks it there.
//   node checks/power-bi.mjs > power-bi-check.txt
// In a blank report, open TMDL view, paste the script, press Apply, then Refresh now.
// Back in Report view, tick the four measures in the Check table. Each says how many answers match the page.
import { createHash } from "node:crypto";
import { CHARTS, chartOf } from "../src/demos/health/charts.ts";
import { CASES } from "../src/demos/health/checks.ts";
import { filterOf } from "../src/demos/health/context.ts";
import { PLACES, SEXES, SPLIT_FROM, WINDOWS } from "../src/demos/health/data.ts";
import { demo as health } from "../src/demos/health/demo.ts";
import { MEASURES as HEALTH_MEASURES } from "../src/demos/health/measures.ts";
import { axisOf } from "../src/demos/health/results.ts";
import { JOINS, SHARED, TABLES } from "../src/demos/health/tables.ts";
import { valueOf as healthValue } from "../src/demos/health/values.ts";
import { MONTHS, STARS, SURVEYS, TEAM, TODAY as REFRESHED, YEAR, staffId } from "../src/demos/nps/data.ts";
import { MEASURES } from "../src/demos/nps/measures.ts";
import { valueOf } from "../src/demos/nps/values.ts";
import { OFFERS, PLANS, PRODUCTS as RANGE, describe } from "../src/demos/pricing/data.ts";
import { MEASURES as PRICING_MEASURES, STATUS } from "../src/demos/pricing/measures.ts";
import { CHOICES, filtered, finds } from "../src/demos/pricing/model.ts";
import { ending } from "../src/demos/pricing/report.ts";
import { PRICES, priceOf } from "../src/demos/pricing/values.ts";
import * as sales from "../src/demos/sales/data.ts";
import { MEASURES as SALES_MEASURES } from "../src/demos/sales/measures.ts";
import { span } from "../src/demos/sales/model.ts";
import { valueOf as salesValue } from "../src/demos/sales/values.ts";

const [TEXT, WHOLE, NUMBER] = ["STRING", "INTEGER", "DOUBLE"];
const quote = (name) => (/^\w+$/.test(name) ? name : `'${name}'`);
const indent = (text, by) => text.replace(/^(?=.)/gm, by);
const value = (v) => (v === null ? "BLANK ()" : typeof v === "string" ? `"${v}"` : String(+v.toFixed(6)));

/** A table typed out in DAX, several rows to a line. */
function typed(types, rows) {
  const lines = [""];
  for (const row of rows) {
    const text = `{ ${row.map(value).join(", ")} }, `;
    if (lines.at(-1).length + text.length > 120) lines.push("");
    lines[lines.length - 1] += text;
  }
  const names = Object.entries(types).map(([name, type]) => `"${name}", ${type}`);
  const body = lines.map((l) => l.trimEnd()).join("\n").replace(/,$/, "");
  return { columns: Object.keys(types), dax: `DATATABLE (\n    ${names.join(", ")},\n    {\n${indent(body, "        ")}\n    }\n)` };
}

/** The NPS page is asked about every month, each quarter and the whole half, for each person and for everyone. */
const SPANS = [...MONTHS.map((_, m) => [m, m]), [0, 2], [3, 5], [0, 5]];
const ASKED = Object.keys(MEASURES).filter((name) => name !== "Last Refresh");
const HALF = [...MONTHS.keys()];
const NAMED = `SWITCH ( MONTH ( [Date] ), ${MONTHS.map((m, i) => `${i + 1}, "${m}"`).join(", ")} )`;
const PAIRS = sales.STORES.flatMap((store, s) => sales.PRODUCTS.map((product, p) => ({ store, product, s, p })));
/** The Sales page is asked about a month that is over, the one still running, its quarter and the whole half. */
const PERIODS = [[2, 2], [sales.JUNE, sales.JUNE], [3, 5], [0, 5]];
/** The days June’s sales can stop at. The first is the one the script starts with. */
const LAST_DAYS = [24, 3, 30];
/** The days of the quarter the Pricing page can open on: the day it opens at, one that a lot of offers end on, and the day after it. */
const OPENED = [55, 62, 63];

/** Every question the Mental health page puts to its model: each published figure, each mark on each chart, and each measure on its own. */
function healthAsked() {
  const asked = new Map();
  const ask = (measure, filter) => {
    const row = [measure, ...SHARED.map((t) => filter[t.name]?.[0] ?? null)];
    const [answer, shown] = [measure, "Place shown"].map((name) => healthValue(name, filter));
    asked.set(row.join("|"), [...row, measure === "Place shown" ? null : answer, shown]);
  };
  for (const c of CASES) ask(c.measure, c.filter);
  for (const place of PLACES.keys())
    for (const sex of SEXES.keys())
      for (let years = 0; years < WINDOWS.length - SPLIT_FROM; years++) {
        const s = { ...health.initial, place, sex, years };
        for (const { n } of CHARTS) {
          for (const measure of Object.keys(HEALTH_MEASURES)) ask(measure, filterOf({ ...s, chart: n, measure }));
          const { measure, also } = chartOf(n);
          for (const { filter } of axisOf(n, s)?.[1] ?? []) for (const m of [measure, ...also]) ask(m, filter);
        }
      }
  return [...asked.values()];
}

/** One row for each month, store and product, with two digits for each day. A row for every sale would be ten times as long. */
const typedSales = typed(
  { "On month": WHOLE, "At ID": TEXT, Item: TEXT, "Each day": TEXT },
  sales.MONTHS.flatMap((_, m) =>
    PAIRS.map(({ product, s, p }) => {
      const sold = sales.SOLD[s][p][m];
      return [m + 1, sales.storeId(s), product, sold.slice(1).map((n, i) => String(n - sold[i]).padStart(2, "0")).join("")];
    }),
  ),
);
const typedTargets = typed(
  { "On month": WHOLE, "At ID": TEXT, Item: TEXT, "To sell": WHOLE },
  sales.MONTHS.flatMap((_, m) => PAIRS.map(({ product, s, p }) => [m + 1, sales.storeId(s), product, sales.TARGETS[s][p][m]])),
);
const typedOffers = typed(
  { Code: TEXT, Description: TEXT, "Plan/Class": TEXT, "Open to": TEXT, Type: TEXT, Amount: NUMBER, Months: WHOLE, "First day": WHOLE, "Last day": WHOLE },
  OFFERS.map((o) => [o.code, describe(o), PLANS[o.plan].name, o.open, o.kind, o.amount, o.months, o.starts, o.ends]),
);

/**
 * Each page's tables, the table that holds its measures, and the demo's own answers.
 * `keys` ties a column of the answers to the column a reader would filter. The names differ, so Power BI doesn't join them.
 * `ask` lists the measures, with the keys each one is asked with. A page can spell out its `filters` where a key isn’t one value.
 */
const PAGES = [
  {
    id: "nps",
    name: "NPS",
    // A measure can’t share a name with a column in its own table, and Surveys has a Score.
    home: "NPS measures",
    tables: {
      // The Sales page has the same six months and calls the names of them Months, so one calendar does for both.
      Calendar: {
        columns: ["Date", "Month", "Months", "Month no", "Qtr"],
        dax: `ADDCOLUMNS (
    CALENDAR ( DATE ( ${YEAR}, 1, 1 ), DATE ( ${YEAR}, 6, 30 ) ),
    "Month", ${NAMED},
    "Months", ${NAMED},
    "Month no", MONTH ( [Date] ),
    "Qtr", "Q" & ROUNDUP ( MONTH ( [Date] ) / 3, 0 )
)`,
      },
      Surveys: {
        columns: ["Survey ID", "Survey Date", "Consultant ID", "Score", "Category"],
        dax: `VAR Typed =
${indent(typed({ No: WHOLE, "On month": WHOLE, "On day": WHOLE, Who: TEXT, Answer: WHOLE }, SURVEYS.map((x) => [+x.id.slice(1), x.month + 1, +x.date.slice(8), staffId(x.who), x.score])).dax, "    ")}
RETURN
    SELECTCOLUMNS (
        Typed,
        "Survey ID", "S" & [No],
        "Survey Date", DATE ( ${YEAR}, [On month], [On day] ),
        "Consultant ID", [Who],
        "Score", [Answer],
        "Category", IF ( [Answer] >= 9, "Advocate", IF ( [Answer] >= 7, "Passive", "Detractor" ) )
    )`,
      },
      Consultants: typed({ "Consultant ID": TEXT, "Consultant Name": TEXT }, TEAM.map((name, w) => [staffId(w), name])),
      "Star targets": typed({ Stars: WHOLE, "Score needed": WHOLE }, STARS),
      Refresh: { columns: ["Finished at"], dax: `ROW ( "Finished at", DATE ( ${REFRESHED.split("-").map(Number).join(", ")} ) )` },
      "NPS measures": typed({ Row: WHOLE }, [[1]]),
    },
    own: Object.fromEntries(Object.entries(MEASURES).map(([name, m]) => [name, m.dax])),
    links: [["Surveys.'Survey Date'", "Calendar.Date"], ["Surveys.'Consultant ID'", "Consultants.'Consultant ID'"]],
    keys: { "From month": [WHOLE], "To month": [WHOLE], Who: [TEXT] },
    filters: ["'Calendar'[Month no] >= Key1 && 'Calendar'[Month no] <= Key2", 'Consultants[Consultant Name] = Key3 || Key3 = "Everyone"'],
    // Trend looks past the months a chart is split by, to every month the slicers leave in. No slicer is set here.
    ask: Object.fromEntries(ASKED.map((name) => [name, name === "Trend" ? [NUMBER, 1] : [NUMBER, 0, 1]])),
    answers: SPANS.flatMap(([from, to]) =>
      [...TEAM.keys(), undefined].map((who) => [from + 1, to + 1, who === undefined ? "Everyone" : TEAM[who], ...ASKED.map((name) => valueOf(name, name === "Trend" ? HALF : HALF.slice(from, to + 1), who))]),
    ),
  },
  {
    id: "sales",
    name: "Sales",
    home: "Sales",
    tables: {
      Sales: {
        columns: ["Date", "Store ID", "Core Product", "Units"],
        dax: `-- The last day of June with sales: ${LAST_DAYS.slice(0, -1).join(", ")} or ${LAST_DAYS.at(-1)}
VAR LastDay = ${LAST_DAYS[0]}
VAR Typed =
${indent(typedSales.dax, "    ")}
VAR Daily =
    GENERATE (
        Typed,
        ADDCOLUMNS (
            SELECTCOLUMNS ( GENERATESERIES ( 1, INT ( LEN ( [Each day] ) / 2 ) ), "On day", [Value] ),
            "Sold", VALUE ( MID ( [Each day], 2 * [On day] - 1, 2 ) )
        )
    )
RETURN
    SELECTCOLUMNS (
        FILTER ( Daily, [Sold] > 0 && ( [On month] < ${sales.JUNE + 1} || [On day] <= LastDay ) ),
        "Date", DATE ( ${sales.YEAR}, [On month], [On day] ), "Store ID", [At ID], "Core Product", [Item], "Units", [Sold]
    )`,
      },
      Targets: {
        columns: ["Month start", "Store ID", "Core Product", "Units"],
        dax: `VAR Typed =
${indent(typedTargets.dax, "    ")}
RETURN
    SELECTCOLUMNS ( Typed, "Month start", DATE ( ${sales.YEAR}, [On month], 1 ), "Store ID", [At ID], "Core Product", [Item], "Units", [To sell] )`,
      },
      Stores: typed({ "Store ID": TEXT, Store: TEXT, Cohort: TEXT }, sales.STORES.map((name, s) => [sales.storeId(s), name, sales.COHORTS[sales.cohortOf(s)]])),
      Products: typed({ "Core Product": TEXT, Points: WHOLE }, sales.PRODUCTS.map((name, p) => [name, sales.POINTS[p]])),
      "Star ratings": typed({ Stars: WHOLE, "Points needed": WHOLE }, sales.STARS),
    },
    own: Object.fromEntries(Object.entries(SALES_MEASURES).map(([name, m]) => [name, m.dax])),
    links: ["Sales.Date", "Targets.'Month start'"].map((many) => [many, "Calendar.Date"]).concat(["Sales", "Targets"].flatMap((t) => [[`${t}.'Store ID'`, "Stores.'Store ID'"], [`${t}.'Core Product'`, "Products.'Core Product'"]])),
    keys: { "After day": [WHOLE], "First month": [WHOLE], "Last month": [WHOLE], "At store": [TEXT], "For product": [TEXT] },
    filters: ["'Calendar'[Month no] >= Key2 && 'Calendar'[Month no] <= Key3", "Stores[Store] = Key4", 'Products[Core Product] = Key5 || Key5 = "All eight"'],
    ask: Object.fromEntries(Object.keys(SALES_MEASURES).map((name) => [name, [NUMBER, 0, 1, 2]])),
    answers: LAST_DAYS.flatMap((day) =>
      PERIODS.flatMap(([from, to]) => {
        const time = span(HALF.slice(from, to + 1), day);
        return sales.STORES.flatMap((store, s) =>
          [...sales.PRODUCTS.keys(), undefined].map((p) => [day, from + 1, to + 1, store, p === undefined ? "All eight" : sales.PRODUCTS[p], ...Object.keys(SALES_MEASURES).map((name) => salesValue(name, s, p, time))]),
        );
      }),
    ),
    only: "[After day] = DAY ( MAX ( Sales[Date] ) )",
  },
  {
    id: "pricing",
    name: "Pricing",
    home: "Pricing measures",
    tables: {
      Opened: { columns: ["On day"], dax: `-- The day of the quarter to open the page on: ${OPENED.slice(0, -1).join(", ")} or ${OPENED.at(-1)}\nROW ( "On day", ${OPENED[0]} )` },
      Customers: typed({ "Consumer | Business | Both": TEXT, "Open to": TEXT }, CHOICES.flatMap((choice, who) => finds(who).map((open) => [choice, open]))),
      Plans: typed({ Product: TEXT, "Plan/Class": TEXT, Price: WHOLE }, PLANS.map((p) => [RANGE[p.product], p.name, p.price])),
      "Last load": { columns: ["Loaded at"], dax: 'ROW ( "Loaded at", [Today] + TIME ( 6, 5, 0 ) )' },
      // The measures count from the real date, so the offers move along to sit around it.
      Offers: {
        columns: ["Code", "Description", "Plan/Class", "Open to", "Type", "Amount", "Months", "Starts", "Offer End Date"],
        calculated: { Status: STATUS },
        dax: `VAR FirstOfQuarter = [Today] - MAX ( Opened[On day] )
VAR Typed =
${indent(typedOffers.dax, "    ")}
RETURN
    SELECTCOLUMNS (
        Typed,
        "Code", [Code], "Description", [Description], "Plan/Class", [Plan/Class], "Open to", [Open to],
        "Type", [Type], "Amount", [Amount], "Months", [Months],
        "Starts", FirstOfQuarter + [First day], "Offer End Date", FirstOfQuarter + [Last day]
    )`,
      },
      "Pricing measures": typed({ Row: WHOLE }, [[1]]),
    },
    own: Object.fromEntries(Object.entries(PRICING_MEASURES).map(([name, m]) => [name, m.dax])),
    links: [["Offers.'Plan/Class'", "Plans.'Plan/Class'"], ["Offers.'Open to'", "Customers.'Open to'", "many"]],
    keys: { "Opened on": [WHOLE], "For customer": [TEXT], "For product": [TEXT], "With status": [TEXT], "With code": [TEXT] },
    filters: ['Customers[Consumer | Business | Both] = Key2 || Key2 = "All"', 'Plans[Product] = Key3 || Key3 = "All"', "Offers[Status] = Key4", "Offers[Code] = Key5"],
    // Each row is one line of the page: the offer’s own figures, and the banner above all the offers those slicers leave in.
    ask: { ...Object.fromEntries(PRICES.map((name) => [name, [NUMBER, 0, 1, 2, 3]])), "Days Remaining": [WHOLE, 0, 1, 2, 3], "Ending soon": [TEXT, 0, 1, 2] },
    answers: OPENED.flatMap((day) =>
      [-1, ...CHOICES.keys()].flatMap((who) =>
        [-1, ...RANGE.keys()].flatMap((product) =>
          ["Active", "Upcoming", "Ended"].flatMap((status) => {
            const rows = filtered({ who, product, plan: -1, status }, day);
            return rows.map((r) => [day, CHOICES[who] ?? "All", RANGE[product] ?? "All", status, r.code, ...PRICES.map((name) => priceOf(name, [r])), r.days, `Ending within 7 days: ${ending(rows)} of ${rows.length}`]);
          }),
        ),
      ),
    ),
    only: "[Opened on] = MAX ( Opened[On day] )",
  },
  {
    id: "health",
    name: "Health",
    home: "Health measures",
    tables: {
      ...Object.fromEntries(
        TABLES.map(({ name, columns, rows }) => [name, typed(Object.fromEntries(columns.map((c, i) => [c.name, c.kind === "text" ? TEXT : rows.every((r) => Number.isInteger(r[i] ?? 0)) ? WHOLE : NUMBER])), rows)]),
      ),
      "Health measures": typed({ Row: WHOLE }, [[1]]),
    },
    own: {
      ...Object.fromEntries(Object.entries(HEALTH_MEASURES).map(([name, m]) => [name, m.dax])),
      // Each row of the answers is about one measure, and this one stands for whichever it is.
      "The measure asked": `SWITCH (
    SELECTEDVALUE ( 'Expected Health'[Asked of] ),
${Object.keys(HEALTH_MEASURES).filter((name) => name !== "Place shown").map((name) => `    "${name}", [${name}]`).join(",\n")}
)`,
    },
    links: JOINS.map(({ many, one }) => [many, one].map((c) => c.replace(/^(.+)\[(.+)\]$/, (_, name, column) => `${quote(name)}.${quote(column)}`))),
    keys: { "Asked of": [TEXT], "In period": [TEXT], "In place": [TEXT], "Of people": [WHOLE], "In group": [TEXT], "To answer": [WHOLE] },
    // A question that leaves a table alone has a blank for it.
    filters: ["TRUE", "Periods[Period]", "Places[Place]", "People[People ID]", "Groups[Group]", "Answers[Answer ID]"].map((column, i) => `${column} = Key${i + 1} || ISBLANK ( Key${i + 1} )`),
    ask: { "The measure asked": [NUMBER, 1, 2, 3, 4, 5], "Place shown": [TEXT, 1, 2, 3, 4, 5] },
    answers: healthAsked(),
  },
];

/** Asks the page's measures about one row of the answers, and compares. */
function compare({ name, keys, ask, filters = Object.values(keys).map(([, column], i) => `${column} = Key${i + 1}`) }) {
  const at = (column) => `SELECTEDVALUE ( 'Expected ${name}'[${column}] )`;
  const tests = Object.values(ask).map(([type], i) => {
    const [got, want] = [`Got${i + 1}`, `Want${i + 1}`];
    return type === TEXT ? `${got} = ${want}` : `ISBLANK ( ${got} ) = ISBLANK ( ${want} ) && ABS ( ${got} - ${want} ) < 0.0001`;
  });
  return [
    ...Object.keys(keys).map((key, i) => `VAR Key${i + 1} = ${at(key)}`),
    ...Object.entries(ask).flatMap(([measure, [, ...by]], i) => [
      `VAR Got${i + 1} =\n    CALCULATE ( [${measure}], ${by.map((k) => filters[k]).join(", ")} )`,
      `VAR Want${i + 1} = ${at(`${measure} on the page`)}`,
    ]),
    `RETURN\n    IF (\n        ${tests.join("\n            && ")},\n        1,\n        0\n    )`,
  ].join("\n");
}

/** One table in Power BI's own language, where every level is a tab. */
const table = (name, { columns, calculated = {}, dax }, own = {}, hidden = false) =>
  [
    `\ttable ${quote(name)}`,
    ...Object.entries(own).map(([measure, text]) => `\t\tmeasure ${quote(measure)} =\n${indent(text, "\t\t\t\t")}`),
    ...Object.entries(calculated).map(([column, text]) => `\t\tcolumn ${quote(column)} =\n${indent(text, "\t\t\t\t")}\n\t\t\tdataType: string\n\t\t\tsummarizeBy: none`),
    ...columns.map((c) => `\t\tcolumn ${quote(c)}${hidden ? "\n\t\t\tisHidden" : ""}\n\t\t\tsummarizeBy: none\n\t\t\tisNameInferred\n\t\t\tsourceColumn: [${c}]`),
    `\t\tpartition ${quote(name)} = calculated\n\t\t\tmode: import\n\t\t\tsource =\n${indent(dax, "\t\t\t\t\t")}`,
  ].join("\n\n");

/** Power BI names a relationship with a long id. This one is the same every time. */
const longId = (text) => createHash("sha256").update(text).digest("hex").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12}).*/, "$1-$2-$3-$4-$5");

function page(p) {
  const types = { ...p.keys, ...Object.fromEntries(Object.entries(p.ask).map(([measure, asked]) => [`${measure} on the page`, asked])) };
  const expected = typed(Object.fromEntries(Object.entries(types).map(([column, [type]]) => [column, type])), p.answers);
  if (p.only) expected.dax = `FILTER (\n${indent(expected.dax, "    ")},\n    ${p.only}\n)`;
  return [
    ...Object.entries(p.tables).map(([name, t]) => table(name, t, name === p.home ? p.own : {})),
    table(`Expected ${p.name}`, expected, { [`${p.name} matches`]: compare(p) }),
    // The table a link goes to filters the one it comes from, whether each of its values is there once or many times.
    ...p.links.map(([from, to, ends]) => `\trelationship ${longId(from + to)}${ends ? `\n\t\ttoCardinality: ${ends}\n\t\tcrossFilteringBehavior: oneDirection` : ""}\n\t\tfromColumn: ${from}\n\t\ttoColumn: ${to}`),
  ];
}

const totals = PAGES.map(({ name }) => [
  `${name} page`,
  `VAR Same = COUNTROWS ( FILTER ( 'Expected ${name}', [${name} matches] = 1 ) ) + 0\nRETURN\n    Same & " of " & COUNTROWS ( 'Expected ${name}' ) & " match"`,
]);
const check = table("Check", typed({ Row: WHOLE }, [[1]]), Object.fromEntries(totals), true);
process.stdout.write(["createOrReplace", ...PAGES.flatMap(page), check].join("\n\n") + "\n");
