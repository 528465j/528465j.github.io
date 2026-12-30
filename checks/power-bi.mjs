// Four pages show DAX, and only Power BI can run it. This writes a script that checks it there.
//   node checks/power-bi.mjs > power-bi-check.txt
// In a blank report, open TMDL view, paste the script, press Apply, then Refresh now.
// Back in Report view, tick the four measures in the Check table. Each says how many answers match the page.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import * as health from "../src/demos/health/model.ts";
import { MONTHS, STARS, SURVEYS, TEAM, TODAY as REFRESHED, YEAR, staffId } from "../src/demos/nps/data.ts";
import { MEASURES } from "../src/demos/nps/measures.ts";
import { valueOf } from "../src/demos/nps/values.ts";
import * as pricing from "../src/demos/pricing/model.ts";
import * as sales from "../src/demos/sales/data.ts";
import { MEASURES as SALES_MEASURES } from "../src/demos/sales/measures.ts";
import { span } from "../src/demos/sales/model.ts";
import { valueOf as salesValue } from "../src/demos/sales/values.ts";

const [TEXT, WHOLE, NUMBER, YES_NO] = ["STRING", "INTEGER", "DOUBLE", "BOOLEAN"];
const indent = (text, by) => text.replace(/^(?=.)/gm, by);
const value = (v) => (v === null ? "BLANK ()" : typeof v === "string" ? `"${v}"` : typeof v === "boolean" ? String(v).toUpperCase() : String(+v.toFixed(6)));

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
const list = (column, values) => typed({ [column]: TEXT }, values.map((v) => [v]));

/** The measures on a page, word for word. */
function measures(id) {
  const text = readFileSync(new URL(`../src/demos/${id}/rule.dax`, import.meta.url), "utf8");
  const blocks = text.trim().split(/\n\n+/).map((b) => b.replace(/^(--.*\n)+/, ""));
  return Object.fromEntries(blocks.map((b) => [b.slice(0, b.indexOf(" =")), b.slice(b.indexOf(" =") + 2).trim()]));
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
const TODAY = 14;
const STAYS = [1, 3, 6, 10, 12, 18, 24];
const OVER = { name: "An offer that ended yesterday", feeOff: 500, percentOff: 0, dollarsOff: 0, monthsOn: 0, prepaid: 0, covers: 0, ends: TODAY - 1 };
const OFFERS = [...pricing.OFFERS, OVER];
const QUESTIONS = [["How many need help", "Most"], ["What share need help", "Most"], ["Who care reaches", "Least"], ["Who missed out", "Most"]];
const PLACES = health.PLACES.map((p) => p.name);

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
  { Offer: TEXT, "Fee off": NUMBER, "Percent off": NUMBER, "Dollars off": NUMBER, "Months on": WHOLE, Prepaid: WHOLE, Covers: WHOLE, "Days left": WHOLE },
  OFFERS.map((o) => [o.name, o.feeOff, o.percentOff, o.dollarsOff, o.monthsOn, o.prepaid, o.covers, o.ends - TODAY]),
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
    home: "Offer",
    tables: {
      Plan: typed({ Plan: TEXT, Monthly: WHOLE }, pricing.PLANS.map((p) => [p.name, p.monthly])),
      Feature: typed({ Plan: TEXT, Feature: TEXT }, pricing.PLANS.flatMap((p) => p.has.map((w) => [p.name, pricing.WANTS[w]]))),
      Stay: { columns: ["Months"], dax: `SELECTCOLUMNS ( GENERATESERIES ( 1, ${pricing.LONGEST} ), "Months", [Value] )` },
      Offer: { columns: [...typedOffers.columns, "Ends"], dax: `ADDCOLUMNS (\n${indent(typedOffers.dax, "    ")},\n    "Ends", TODAY () + [Days left]\n)` },
    },
    links: [["Feature.Plan", "Plan.Plan"]],
    keys: { "To have": [TEXT, "Feature[Feature]"], "For months": [WHOLE, "Stay[Months]"], "With offer": [TEXT, "Offer[Offer]"] },
    ask: { "Monthly price": [WHOLE, 0], "Saved over the stay": [NUMBER, 0, 1, 2], "Days remaining": [WHOLE, 2], "Best offer": [TEXT, 0, 1] },
    answers: pricing.WANTS.flatMap((want, w) =>
      STAYS.flatMap((stay) => {
        const { plan, saves, best } = pricing.deal(w, stay, TODAY);
        return OFFERS.map((o, i) => [want, stay, o.name, plan?.monthly ?? null, saves[i] ?? null, o === OVER ? null : o.ends - TODAY, OFFERS[best]?.name ?? ""]);
      }),
    ),
  },
  {
    id: "health",
    name: "Health",
    home: "Question",
    tables: {
      Answer: typed(
        { Survey: TEXT, Question: TEXT, Place: TEXT, Answer: NUMBER, Margin: NUMBER },
        health.SURVEYS.flatMap((y) => QUESTIONS.flatMap(([question], q) => health.answers(y, false)[q].map((a, i) => [y.year, question, PLACES[i], a.value, a.margin]))),
      ),
      Question: typed({ Question: TEXT, Leads: TEXT }, QUESTIONS),
      Place: list("Place", PLACES),
      Beside: list("Place", PLACES),
    },
    links: [["Answer.Question", "Question.Question"], ["Answer.Place", "Place.Place"]],
    keys: { "In survey": [TEXT, "Answer[Survey]"], "To question": [TEXT, "Question[Question]"], "In place": [TEXT, "Place[Place]"], "Next to": [TEXT, "Beside[Place]"] },
    ask: { Figure: [NUMBER, 0, 1, 2], "Margin of error": [NUMBER, 0, 1, 2], Comes: [WHOLE, 0, 1, 2], "Average position": [NUMBER, 0, 2], "Too close to call": [YES_NO, 0, 1, 2, 3] },
    answers: health.SURVEYS.flatMap((y) => {
      const all = health.answers(y, false);
      return QUESTIONS.flatMap(([question], q) =>
        all[q].flatMap((a, i) => all[q].map((b, j) => [y.year, question, PLACES[i], PLACES[j], a.value, a.margin, a.comes, all[health.AVERAGE][i].value, i !== j && health.tooClose(a, b)])),
      );
    }),
  },
];

/** Asks the page's measures about one row of the answers, and compares. */
function compare({ name, keys, ask, filters = Object.values(keys).map(([, column], i) => `${column} = Key${i + 1}`) }) {
  const at = (column) => `SELECTEDVALUE ( 'Expected ${name}'[${column}] )`;
  const tests = Object.values(ask).map(([type], i) => {
    const [got, want] = [`Got${i + 1}`, `Want${i + 1}`];
    return type === TEXT || type === YES_NO ? `${got} = ${want}` : `ISBLANK ( ${got} ) = ISBLANK ( ${want} ) && ABS ( ${got} - ${want} ) < 0.0001`;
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

const quote = (name) => (/^\w+$/.test(name) ? name : `'${name}'`);
/** One table in Power BI's own language, where every level is a tab. */
const table = (name, { columns, dax }, own = {}, hidden = false) =>
  [
    `\ttable ${quote(name)}`,
    ...Object.entries(own).map(([measure, text]) => `\t\tmeasure ${quote(measure)} =\n${indent(text, "\t\t\t\t")}`),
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
    ...Object.entries(p.tables).map(([name, t]) => table(name, t, name === p.home ? (p.own ?? measures(p.id)) : {})),
    table(`Expected ${p.name}`, expected, { [`${p.name} matches`]: compare(p) }),
    ...p.links.map(([many, one]) => `\trelationship ${longId(many + one)}\n\t\tfromColumn: ${many}\n\t\ttoColumn: ${one}`),
  ];
}

const totals = PAGES.map(({ name }) => [
  `${name} page`,
  `VAR Same = COUNTROWS ( FILTER ( 'Expected ${name}', [${name} matches] = 1 ) ) + 0\nRETURN\n    Same & " of " & COUNTROWS ( 'Expected ${name}' ) & " match"`,
]);
const check = table("Check", typed({ Row: WHOLE }, [[1]]), Object.fromEntries(totals), true);
process.stdout.write(["createOrReplace", ...PAGES.flatMap(page), check].join("\n\n") + "\n");
