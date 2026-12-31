// The whole flow, seen by one published figure: a map from the Commission’s tables to the people who plan with them, and what
// each stop looks like inside. The only code is DAX.
import { editor } from "../lib/editor.ts";
import { esc, num, patch } from "../lib/html.ts";
import { daxHtml, daxNote } from "../lib/microsoft.ts";
import { pageWords, pick, sexPick, yearsPick } from "./beside.ts";
import { PAGES, chartOf } from "./charts.ts";
import { MODEL, passes, valueHere } from "./context.ts";
import { ALL, DEATHS, DISTRESS, DISTRESS_NON, GAP, IN_TOTAL, LIFE, LIFE_NON, LIFE_PERIODS, LIFE_PLACES, MEASURED, PLACES, RATE, SEXES, WINDOWS } from "./data.ts";
import type { Fault, State } from "./demo.ts";
import { CAUGHT, misspelt, mistyped, typoAt } from "./faults.ts";
import { FIGS, PQ, fileOf, figOf, published, raw, stepGrid, wasThere } from "./files.ts";
import { FOLDERS, MEASURES, NAMES, down, written, type MeasureName } from "./measures.ts";
import { inWords, lifeFor, nth, placeName, ranks, standing, start } from "./model.ts";
import { reportPage, times, windowOf } from "./report.ts";
import { resultOf } from "./results.ts";
import { tags } from "./semantic.ts";
import { FACTS, FILE_2024, type Value } from "./tables.ts";
import { shownAs } from "./values.ts";

export const [TABLES_OUT, FILES, QUERY, , REPORT, PEOPLE_WHO_PLAN] = [0, 1, 2, 3, 4, 5];
export const STOPS = [
  { name: "Published tables", brief: "Published" },
  { name: "Twelve CSV files", brief: "Files" },
  { name: "Power Query", brief: "Query" },
  { name: "Semantic model", brief: "Model" },
  { name: "Power BI report", brief: "Report" },
  { name: "People who plan", brief: "People" },
];
/** A fault never gets past the checks in the model. */
const last = (s: State): number => (s.fault ? MODEL : PEOPLE_WHO_PLAN);
export const sendTo = (s: State, stop: number): Partial<State> => ({ stop: Math.max(TABLES_OUT, Math.min(last(s), stop)) });

const sexes = (s: State): string => SEXES[s.sex].toLowerCase();
/** How far the life expectancy of one place is behind, as published. */
const behind = (s: State): number => GAP[s.sex][MEASURED - 1][lifeFor(s.place).at];
const deathsNow = (s: State): number[] => DEATHS[windowOf(s)].slice(0, ALL);

/** What the figure has turned into at each stop after the first. */
function forms(s: State): [string, string][] {
  const f = figOf(s);
  const model: [string, string] = [
    [`${nth(ranks(deathsNow(s))[s.place]!)} of ${ALL}`, "places, by deaths"] as [string, string],
    [`${times(DISTRESS.share[s.place]!, DISTRESS_NON.share[s.place]!)} times`, "as common"] as [string, string],
    [`${behind(s).toFixed(1)} years less`, `than other ${sexes(s)}`] as [string, string],
  ][s.fig];
  const held: [string, string][] = [["Held back", "a check failed"], ["Not sent", "until it is fixed"], ["Not sent", "until it is fixed"]];
  return [
    wasThere(s) ? [`1 of ${fileOf(f).rows} rows`, "in its file"] : ["A new row", "2024 had NSW only"],
    [`1 of ${FACTS[f.fact].rows.length} rows`, "in one table"],
    ...(s.fault ? held : [model, [`Chart ${f.chart}`, `on page ${chartOf(f.chart).page! + 1}`] as [string, string], ["Where to act", "and for whom"] as [string, string]]),
  ];
}

/** The big picture: three kinds of table, one road, and the way back when the next figures are published. */
export function map(s: State): string {
  const at = (i: number): string => (i === s.stop ? "here" : i < s.stop ? "done" : "ahead");
  const button = (i: number, inside: string): string =>
    `<li data-k="${i}" class="${at(i)}"><button type="button" class="map__at" data-set="${patch(sendTo(s, i))}"${i === s.stop ? ' aria-current="step"' : ""}${i > last(s) ? " disabled" : ""}>${inside}</button></li>`;
  // Each kind of table is a way in: press one, and the road starts again from there with its figure
  const boxes = FIGS.map(
    (f, i) => `<button type="button" class="map__box" data-k="${i}" aria-pressed="${i === s.fig}"${i === s.fig && s.stop === TABLES_OUT ? ' aria-current="step"' : ""} data-set="${patch({ stop: TABLES_OUT, fault: "", ...followed(i) })}"><b>${f.source}</b> ${published({ ...s, fig: i })}</button>`,
  ).join("");
  const cards = forms(s).map(([big, small], i) => {
    const { name, brief } = STOPS[i + 1];
    return button(i + 1, `<span class="map__name"><span class="full">${name}</span><span class="brief">${brief}</span></span><span class="map__form"><b>${big}</b> ${small}</span>`);
  });
  return (
    `<div class="map map--health" data-k="map"><p class="map__back${s.stop === PEOPLE_WHO_PLAN ? " on" : ""}" data-k="back"><span>The next figures are published</span></p>` +
    `<ol><li data-k="${TABLES_OUT}" class="${at(TABLES_OUT)}"><div class="map__from" role="group" aria-label="${STOPS[TABLES_OUT].name}">${boxes}</div></li>${cards.join("")}</ol></div>`
  );
}

// ---------- 1. The published tables ----------

interface Published {
  id: string;
  title: string;
  table: string;
  columns: string[];
  rows: { name: string; cells: (string | number)[]; mine?: number }[];
  more: string;
}
function sheet(p: Published, on: boolean): string {
  return (
    `<section class="win win--pub${on ? " on" : ""}" data-k="p-${p.id}"><h3>${p.title}${p.table ? `<span>Table ${p.table}</span>` : ""}</h3><div class="scroll" tabindex="0" role="region" aria-label="${p.title}"><table><thead><tr><td></td>${p.columns.map((c) => `<th scope="col" class="n">${c}</th>`).join("")}</tr></thead><tbody>` +
    p.rows.map((r, i) => `<tr data-k="${i}"><th scope="row">${r.name}</th>${r.cells.map((c, k) => `<td class="n${on && r.mine === k ? " mine" : ""}">${c}</td>`).join("")}</tr>`).join("") +
    `</tbody></table></div><p>${p.more}</p></section>`
  );
}
function publishedTables(s: State): string {
  const places = PLACES.map((p) => p.short);
  const w = windowOf(s);
  const from = Math.max(w, 4);
  const { at } = lifeFor(s.place);
  const n = MEASURED - 1;
  const deaths: Published = {
    id: "deaths",
    title: "Suicide deaths",
    table: "CtG14A.2",
    columns: [...places, "Five places"],
    rows: Array.from({ length: 5 }, (_, i) => from - i).map((i) => ({ name: WINDOWS[i], cells: DEATHS[i].map((v) => num(v)), mine: i === w ? s.place : undefined })),
    more: `Aboriginal and Torres Strait Islander people. The five places are ${IN_TOTAL.map((p) => PLACES[p].short).slice(0, -1).join(", ")} and the NT.`,
  };
  const row = (name: string, list: (number | null)[], mine?: boolean): Published["rows"][number] => ({ name, cells: list.slice(0, ALL).map((v) => v!), mine: mine ? s.place : undefined });
  const survey: Published = {
    id: "survey",
    title: "Health surveys: high distress",
    table: "SE14d.1",
    columns: [...places],
    rows: [row("Share, %", DISTRESS.share, true), row("95% margin", DISTRESS.margin), row("Thousands", DISTRESS.people), row("Others, %", DISTRESS_NON.share)],
    more: "Others are non-Indigenous adults. More tables ask about GPs, counsellors and racial prejudice.",
  };
  const life: Published = {
    id: "life",
    title: "Life expectancy at birth",
    table: "",
    columns: LIFE_PLACES.map((p) => (p === ALL ? "Aust" : PLACES[p].short)),
    rows: [
      { name: SEXES[s.sex], cells: LIFE[s.sex][n].map(([v]) => v.toFixed(1)), mine: at },
      { name: "Lower limit", cells: LIFE[s.sex][n].map(([, lo]) => lo.toFixed(1)) },
      { name: "Upper limit", cells: LIFE[s.sex][n].map(([, , hi]) => hi.toFixed(1)) },
      { name: `Other ${sexes(s)}`, cells: LIFE_NON[s.sex][n].map((v) => v.toFixed(1)) },
    ],
    more: `In ${LIFE_PERIODS[n]}. Published for four places and Australia.`,
  };
  return `<div class="pubs" data-k="pubs"><p class="pubs__by">Productivity Commission: Closing the Gap Information Repository</p>${[deaths, survey, life].map((p, i) => sheet(p, i === s.fig)).join("")}</div>`;
}

// ---------- 2. The files ----------

function csvFiles(s: State): string {
  const f = figOf(s);
  const none = '<td class="nil">none</td>';
  const list = FILE_2024.map(
    (t) => `<tr data-k="${esc(t.name)}"${t.name === f.file ? ' class="lit"' : ""}><th scope="row">${t.name}</th><td class="n">${t.rows}</td>${t.time ? `<td>${t.time}</td>` : none}${t.place ? `<td>${t.place}</td>` : none}</tr>`,
  ).join("");
  const { columns, rows } = raw(s);
  const old = wasThere(s);
  // What this page added to a line stands at its end, in grey
  const keep = columns.filter((c) => !c.made).length;
  const text = (v: Value, i: number): string => (v === null ? "" : i >= keep && typeof v === "number" ? v.toFixed(1) : String(v));
  const line = (cells: Value[]): string => {
    const list = cells.map(text);
    return `${esc(list.slice(0, keep).join(","))}<i>,${esc(list.slice(keep).join(","))}</i>`;
  };
  const added = columns.slice(keep).map((c) => c.name);
  const lines = rows.map((r) => (r.mine || r.near ? `<mark${r.near ? ' class="near"' : ""}>${line(r.cells)}</mark>` : old ? line(r.cells) : `<i>${line(r.cells)}</i>`));
  return (
    `<div class="csvs" data-k="csvs"><section class="tbl on csvs__list" data-k="list"><h3>Twelve files</h3><table><thead><tr><th scope="col">File</th><th scope="col" class="n">Rows</th><th scope="col">Time</th><th scope="col">Place</th></tr></thead><tbody>${list}</tbody></table></section>` +
    `<section class="win win--csv" data-k="open"><h3>${f.file}.csv</h3><pre tabindex="0" aria-label="The file as text"><b>${line(columns.map((c) => c.name))}</b>\n${lines.join("\n")}</pre>` +
    `<p><i>In grey</i>, added for this page: ${added.join(" and ")}${old ? "" : `, and every row for ${inWords(lifeFor(s.place).place)}`}.${s.fig === 2 ? " The 2024 file held New South Wales only." : ""}</p></section></div>`
  );
}

// ---------- 3. Power Query ----------

const ICON = { any: "ABC<br>123", text: "A<sup>B</sup><sub>C</sub>", whole: "1<sup>2</sup><sub>3</sub>", decimal: "1.2" };
const KIND = { any: "any type", text: "text", whole: "whole number", decimal: "decimal number" };
function powerQuery(s: State): string {
  const steps = PQ[s.fig];
  const g = stepGrid(s, s.pq);
  const right = (i: number): string => (g.columns[i].kind === "whole" || g.columns[i].kind === "decimal" ? ' class="n"' : "");
  const head = g.columns.map((c, i) => `<th scope="col"${right(i)}><span class="pq__kind" role="img" aria-label="${KIND[c.kind]}">${ICON[c.kind]}</span>${esc(c.name)}</th>`).join("");
  const body = g.rows.map((r, n) => `<tr data-k="${n}"${r.mine ? ' class="mine"' : r.near ? ' class="near"' : ""}><td class="no">${g.first + n}</td>${r.cells.map((v, i) => `<td${right(i)}>${v === null ? "" : esc(v)}</td>`).join("")}</tr>`).join("");
  const list = steps
    .map((p, i) => `<li data-k="${i}"><button type="button" aria-pressed="${i === s.pq}" data-set="${patch({ pq: i })}"><i class="${p.seen ? "seen" : "made"}"></i>${p.name}</button></li>`)
    .join("");
  const { name, says } = steps[s.pq];
  return (
    `<section class="ed pq" data-k="pq" aria-label="Power Query"><div class="ed__bar"><b>Power Query</b><span>${s.pq < steps.length - 1 ? figOf(s).file : FACTS[figOf(s).fact].name}</span></div><div class="pq__body">` +
    `<div class="ed__grid" tabindex="0" role="region" aria-label="The table after this step"><table><thead><tr><th scope="col" class="no"><span class="sr">Row</span></th>${head}</tr></thead><tbody>${body}</tbody></table></div>` +
    `<div class="pq__steps"><h3>Applied steps</h3><ol>${list}</ol><p><span><i class="seen"></i>In the 2024 file</span><span><i class="made"></i>Added for this page</span></p></div></div>` +
    `<div class="ed__foot"><p role="status"><b>${name}.</b> ${says}</p><p data-k="size">${g.columns.length} columns${g.size ? `, ${num(g.size)} rows` : ""}</p></div></section>`
  );
}

// ---------- 4. The model ----------

const CHECKS = NAMES.filter((m) => MEASURES[m].folder === FOLDERS.length - 1);
/** The checks that have to give nought, whatever the place. */
const ZEROS = Object.values(CAUGHT);
const noted = (m: MeasureName): string => daxNote(MEASURES[m].note) + written(m);
/** The window, and how many lines it holds: a screen shared in a meeting shows them as large as they go. */
const daxEditor = (code: string, e: Omit<Parameters<typeof editor>[0], "lang" | "code">): string =>
  `<div class="daxes" data-k="daxes" style="--lines:${code.split("\n").length}">${editor({ ...e, lang: "dax", code: daxHtml(code) })}</div>`;
function daxWindow(s: State, present: boolean): string {
  const caught = s.fault ? CAUGHT[s.fault] : null;
  if (caught)
    return daxEditor(noted(caught), {
      name: `Check, ${caught}`,
      tools: `<b>A check on every load</b>`,
      heading: "What the checks give",
      columns: ["Check", "Value", "Result"],
      rows: ZEROS.map((m) => ({ cells: [m, shownAs(m, valueHere(m, s)), passes(m, s) ? "Passes" : "Fails"], mine: m === caught })),
      right: [1],
      empty: "",
      status: "Each check has to give 0. One doesn’t, so nothing goes on to the report.",
    });
  const c = chartOf(s.chart);
  // While presenting, the chart’s own measure has the window to itself
  const names = present ? [c.measure] : down([c.measure, ...c.also]);
  const { columns, rows, within } = resultOf(c.n, s);
  return daxEditor(names.map(noted).join("\n\n"), {
    name: `Chart ${c.n}, ${c.title}`,
    tools: `${tags(c.n, "Show the code behind a chart")}<b>${esc(c.title)}</b>`,
    heading: `What chart ${c.n} gets back`,
    columns,
    rows,
    right: columns.map((_, i) => i).slice(1),
    empty: "",
    status: `${within}. All ${CHECKS.length} checks pass.`,
  });
}

// ---------- 5 and 6. The report, and the people it is for ----------

/** The report as a picture of itself: it shows the figure, but its buttons rest. */
function still(s: State): string {
  const page = chartOf(figOf(s).chart).page!;
  return `<div class="rep rep--health rep--still" data-k="still" inert><div class="rep__page" data-k="p${page}">${reportPage({ ...s, page, chart: figOf(s).chart, by: "count", cut: 100 })}</div></div>`;
}
const people = (s: State): string =>
  `<div class="says3 says3--health">${PAGES.map((p, i) => `<section class="tbl on" data-k="${i}"><h3>${p.asks}</h3><p>${pageWords({ ...s, page: i })}</p></section>`).join("")}</div>`;

const BOARDS = [publishedTables, csvFiles, powerQuery, daxWindow, still, people];
/** Only the open stop is drawn, unless there is no script to move between them. */
export const flow = (s: State, present = false): string =>
  BOARDS.map((board, i) => (s.whole || i === s.stop ? `<div class="stop" data-k="stop${i}"${i === s.stop ? "" : " data-off"}><h3 class="stop__name">${i + 1}. ${STOPS[i].name}</h3>${board(s, present)}</div>` : "")).join("");

// ---------- The words beside it ----------

/** A heading, what happened, and what follows from it. */
type Words = [string, string, string?];
function caughtWords(s: State): Words {
  const at = typoAt(s.place);
  const n = deathsNow(s)[at];
  switch (s.fault) {
    case "swap":
      return ["The check catches it", `The two limits for ${sexes(s)} in ${inWords(lifeFor(s.place).place)} changed places, so their life expectancy sits outside its own limits.`, "The figures stop here until that is fixed."];
    case "typo":
      return ["The check catches it", `${n} deaths in ${inWords(at)} were typed as ${mistyped(n)}. The five places no longer add up to the total that was published with them.`, `They are ${Math.abs(n - mistyped(n))} apart.`];
    default:
      return ["The check catches it", `“${PLACES[s.place].short}” was typed as “${misspelt(PLACES[s.place].short)}”. No place has that name, so the row would drop out of every chart without a word.`, "This check counts such rows."];
  }
}
function words(s: State): Words {
  if (s.fault && s.stop === MODEL) return caughtWords(s);
  const f = figOf(s);
  const here = inWords(s.place);
  switch (s.stop) {
    case TABLES_OUT:
      return [
        "It starts as one published figure",
        s.fig === 0
          ? `${num(deathsNow(s)[s.place])} Aboriginal and Torres Strait Islander people in ${here} died by suicide in ${WINDOWS[windowOf(s)]}.`
          : s.fig === 1
            ? `${published(s)} of Aboriginal and Torres Strait Islander adults in ${here} were in high distress in 2018-19.`
            : `Life expectancy is ${published(s)} for Aboriginal and Torres Strait Islander ${sexes(s)} in ${inWords(lifeFor(s.place).place)}.`,
        "Deaths, health surveys and life expectancy each come in tables of their own.",
      ];
    case FILES:
      return ["Twelve files that don’t connect", "Between them, they have four words for time and two for place, so no filter could reach all twelve."];
    case QUERY:
      return ["Twelve files become three tables", "Six steps take the file to its place in the model.", `Press each one to see what it does to ${s.fig === 0 ? "the count" : "the figure"}.`];
    case MODEL:
      return ["DAX asks the question", "The charts call these measures, and each one reads only the rows its filters leave in.", "Nobody works out a rank or a ratio by hand."];
    case REPORT: {
      const rank = ranks(deathsNow(s))[s.place]!;
      const says = [
        [`${start(here)} has the ${standing(rank, ALL, "most", "fewest")} deaths of the eight places.`, RATE[windowOf(s)][s.place] === null ? "No rate is published for it, and the same page says so." : "The same page shows its rate, which can tell another story."],
        [`High distress in ${here} is ${times(DISTRESS.share[s.place]!, DISTRESS_NON.share[s.place]!)} times as common as among <span class="tie">non-Indigenous</span> adults.`, "The margins show how sure that is."],
        [`${published(s)} is ${behind(s).toFixed(1)} years less than for <span class="tie">non-Indigenous</span> ${sexes(s)}.`, "The chart beside it asks whether that will close in time."],
      ][s.fig];
      return [`It lands in chart ${f.chart}`, says[0], says[1]];
    }
    default:
      return ["Someone can act on it", "Each page answers one question that a planner asks.", "The outputs were refined with healthcare providers and policymakers, to inform where resources go."];
  }
}

/** The other parts turn to the figure that is followed. */
const followed = (fig: number): Partial<State> => ({ fig, chart: FIGS[fig].chart, page: chartOf(FIGS[fig].chart).page!, measure: "" });

export function flowSide(s: State): string {
  const [title, text, also] = words(s);
  const fault = (id: Exclude<Fault, "">, name: string, fig: number): string => {
    const on = s.fault === id;
    return `<button type="button" class="btn btn--small" data-k="f-${id}" aria-pressed="${on}" data-set="${patch(on ? { fault: "" } : { fault: id, stop: MODEL, ...followed(fig) })}">${name}</button>`;
  };
  const go = (label: string, set: Partial<State>): string => `<button type="button" class="btn btn--main" data-k="on" data-set="${patch(set)}">${label}</button>`;
  const more = s.stop === QUERY && s.pq < PQ[s.fig].length - 1;
  const onward =
    s.fault && s.stop === MODEL
      ? go("Fix it", { fault: "" })
      : s.stop === PEOPLE_WHO_PLAN
        ? go("Start again", { stop: TABLES_OUT })
        : go("Send it on", { stop: s.stop + 1, ...(s.stop + 1 === QUERY ? { pq: 0 } : s.stop + 1 === MODEL ? { chart: figOf(s).chart, measure: "" } : {}) });
  const follow = FIGS.map((x, i) => `<button type="button" class="btn btn--small" data-k="${i}" aria-pressed="${i === s.fig}" data-set="${patch({ fault: "", ...followed(i) })}">${x.name}</button>`).join("");
  return (
    `<h3 data-k="h">${title}</h3><p data-k="p">${text}${also ? ` <span class="also">${also}</span>` : ""}</p>` +
    `<div class="btns needs-js" data-k="b">${more ? go("Next step", { pq: s.pq + 1 }).replace('data-k="on"', 'data-k="pq"') + onward.replace(" btn--main", "") : onward}</div>` +
    `<div class="follow needs-js" data-k="follow"><h4>Follow a figure</h4><div class="btns" role="group" aria-label="Follow a figure">${follow}</div><div class="send">${pick("place", "Place", PLACES.map((p, i) => [i, s.fig === 1 ? p.name : p.short]), s.place)}${s.fig === 0 ? yearsPick(s) : s.fig === 2 ? sexPick(s) : ""}</div></div>` +
    `<div class="breaks needs-js" data-k="br"><h4>Try to break this copy</h4><div class="btns">${fault("swap", "Swap two limits", 2)}${fault("typo", "Mistype a count", 0)}${fault("name", "Misspell a state", 0)}</div></div>`
  );
}
