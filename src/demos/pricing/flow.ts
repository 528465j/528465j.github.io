// The whole flow, seen by one offer: a map from the two lists to the customer who hears about it, and what each stop looks like inside.
import { editor, play, sheet } from "../lib/editor.ts";
import { esc, num, patch } from "../lib/html.ts";
import { daxHtml, daxNote, sqlHtml } from "../lib/microsoft.ts";
import { pick } from "./beside.ts";
import { COLUMNS, LOOKS, type Look } from "./columns.ts";
import { KINDS, PLANS, PRODUCTS, describe, longDate, plansOf, shortDate, type Kind } from "./data.ts";
import type { State } from "./demo.ts";
import { ENTRIES } from "./list.ts";
import { MEASURES, written, writtenStatus, type MeasureName } from "./measures.ts";
import { read, sorted, type Reading } from "./model.ts";
import { QUERIES, loadDay, type Query } from "./query.ts";
import { report } from "./report.ts";
import { expected } from "./run.ts";
import { savingSum } from "./semantic.ts";
import { FABRIC, LATE, MODEL, REPORT, SHAREPOINT, SOURCES, TALK, held, listed, mine } from "./sent.ts";
import { BUSINESS, daysWords, money, rowsOn, said, talk } from "./talk.ts";

export const STOPS = [
  { name: "Two lists", brief: "Lists" },
  { name: "Microsoft Fabric", brief: "Fabric" },
  { name: "Semantic model", brief: "Model" },
  { name: "Power BI report", brief: "Report" },
  { name: "SharePoint page", brief: "Page" },
  { name: "The conversation", brief: "Talk" },
];
const last = (s: State): number => (held(s) ? FABRIC : TALK);
export const sendTo = (s: State, stop: number): Partial<State> => ({ stop: Math.max(SOURCES, Math.min(last(s), stop)) });

/** The visitor’s offer as the page would show it. */
const ours = (s: State): Reading => read(mine(s), s.day, loadDay(s));
/** The page with the slicers set to find it: its product, for the customer already chosen, with the largest saving on top. */
const shown = (s: State): State => ({ ...s, who: s.who === 0 ? 0 : BUSINESS, product: PLANS[s.to].product, plan: -1, status: "Active", sort: "total", down: true, look: "total", offer: held(s) ? "" : mine(s).code, stop: Math.max(s.stop, REPORT), cut: 100, talk: -1 });

/** What the offer has turned into at each stop after the lists. */
export function forms(s: State): [string, string][] {
  if (held(s)) return [["Left out", s.fault === "noend" ? "no end date" : "dearer than before"], ...Array.from({ length: 4 }, (): [string, string] => ["No change", ""])];
  const r = ours(s);
  const late = s.fault === "late";
  return [
    s.fault === "twice" ? ["One row", "the newer copy"] : late ? ["One row", `loaded ${LATE} days ago`] : ["One row", "safe to quote"],
    [`${money(r.saves)} a month`, `${money(r.total)} in all`],
    late ? ["Still Active", "it ended yesterday"] : [r.status, `${daysWords(r.days!)} left`],
    ["One click", "no log-in"],
    late ? ["Let me check", "the stamp is old"] : [`${money(r.after)} a month`, `instead of ${money(r.before)}`],
  ];
}

/** The big picture: two lists, one road, and the way back to the next offer. */
export function map(s: State): string {
  const at = (i: number): string => (i === s.stop ? "here" : i < s.stop ? "done" : "ahead");
  const button = (i: number, cls: string, inside: string): string =>
    `<li data-k="${i}" class="${at(i)}"><button type="button" class="${cls}" data-set="${patch(sendTo(s, i))}"${i === s.stop ? ' aria-current="step"' : ""}${i > last(s) ? " disabled" : ""}>${inside}</button></li>`;
  const hold = (name: string, holds: string): string => `<span class="map__box"><b>${name}</b> ${holds}</span>`;
  const cards = forms(s).map(([big, small], i) => {
    const { name, brief } = STOPS[i + 1];
    return button(i + 1, "map__at", `<span class="map__name"><span class="full">${name}</span><span class="brief">${brief}</span></span><span class="map__form"><b>${big}</b> ${small}</span>`);
  });
  return (
    `<div class="map map--two" data-k="map"><p class="map__back${s.stop === TALK ? " on" : ""}" data-k="back"><span>The next offer</span></p>` +
    `<ol>${button(SOURCES, "map__from", hold("SharePoint", "the offer") + hold("Excel", `${money(PLANS[s.to].price)} a month`))}${cards.join("")}</ol></div>`
  );
}

// ---------- What each stop shows ----------

interface Row {
  cells: (string | number)[];
  mine?: boolean;
  lit?: boolean;
}
function sourceWindow(id: string, app: string, name: string, columns: string[], rows: Row[], more: string): string {
  const right = (i: number): string => (columns[i] === "Price" ? ' class="n"' : "");
  return (
    `<section class="win win--${id}" data-k="w-${id}"><h3>${app}<span>${name}</span></h3><table><thead><tr>${columns.map((c, i) => `<th scope="col"${right(i)}>${c}</th>`).join("")}</tr></thead><tbody>` +
    rows.map((r, i) => `<tr data-k="${i}"${r.mine ? ' class="mine"' : r.lit ? ' class="lit"' : ""}>${r.cells.map((c, k) => `<td${right(k)}>${c}</td>`).join("")}</tr>`).join("") +
    `</tbody></table><p>${more}</p></section>`
  );
}
const TALL = 9;
function twoLists(s: State): string {
  const own = listed(s);
  const { product } = PLANS[s.to];
  const line = (e: (typeof ENTRIES)[number]): Row["cells"] => [e.code, describe(e), PLANS[e.plan].name, e.open, e.ends === null ? "" : shortDate(e.ends)];
  const near = ENTRIES.filter((e) => PLANS[e.plan].product === product).slice(own.length - TALL);
  const rows: Row[] = [...near.map((e) => ({ cells: line(e) })), ...own.map((e) => ({ cells: line(e), mine: true }))];
  // The price list is scrolled to this product, with its neighbours around it
  const first = Math.max(0, Math.min(PLANS.length - TALL, plansOf(product)[0] - 3));
  const prices: Row[] = PLANS.slice(first, first + TALL).map((p, i) => ({ cells: [PRODUCTS[p.product], p.name, money(p.price)], lit: first + i === s.to }));
  return (
    `<div class="wins wins--two">` +
    sourceWindow("sharepoint", "SharePoint", "Offer list", ["Code", "Description", "Plan/Class", "Open to", "Ends"], rows, `${rows.length} of ${num(ENTRIES.length + own.length)} rows. It also holds the type, the amount, the months and the first day.`) +
    sourceWindow("excel", "Excel", "Price list", ["Product", "Plan/Class", "Price"], prices, `${prices.length} of ${PLANS.length} rows`) +
    `</div>`
  );
}

const SHOWN = 14;
function sqlWindow(s: State): string {
  const tab: Query = QUERIES[s.tab] ? s.tab : "offers";
  const tabs = (Object.keys(QUERIES) as Query[])
    .map((k) => `<button type="button" class="ed__file" data-k="q-${k}" aria-pressed="${k === tab}" data-set="${patch({ tab: k, ran: "" })}">${sheet}${QUERIES[k].name}</button>`)
    .join("");
  const all = expected(tab, s);
  const { code } = mine(s);
  // The grid is scrolled to the visitor’s own offer, as a reader would scroll it.
  const own = all.findIndex((r) => r.Code === code);
  const from = Math.max(0, Math.min(all.length - SHOWN, own - 6));
  const columns = all.length ? Object.keys(all[0]) : ["Code", "PlanClass", "PrePromo", "PostPromo", "SavedTotal"];
  return editor({
    lang: "sql",
    name: `${QUERIES[tab].name}, SQL`,
    tools: `<div class="ed__files" role="group" aria-label="Queries">${tabs}</div><button type="button" class="ed__run needs-js" data-k="run" data-query="${tab}">${play}Run</button>`,
    code: sqlHtml(QUERIES[tab].sql(s)),
    heading: "Results",
    columns,
    rows: all.slice(from, from + SHOWN).map((r, i) => ({ cells: columns.map((c) => r[c]!), mine: from + i === own })),
    counted: from + 1,
    right: columns.flatMap((c, i) => (["Amount", "Months", "PrePromo", "PostPromo", "SavedTotal"].includes(c) ? [i] : [])),
    empty: "No rows",
    status: esc(s.ran) || '<span class="needs-js">Press Run: the SQL works here, in your browser.</span>',
    size: `Columns: ${columns.length} Rows: ${num(all.length)}`,
  });
}

/** The DAX in four files, by what a customer would call it. */
const FILES: { name: string; code: (MeasureName | "Status")[]; look: Look }[] = [
  { name: "Savings", code: ["Savings (Mo)", "Savings (Tot)"], look: "saves" },
  { name: "Prices", code: ["Pre-promo price (Mo)", "Post-promo price (Mo)"], look: "after" },
  { name: "Dates", code: ["Status", "Days Remaining", "Today"], look: "days" },
  { name: "Stamp and banner", code: ["Last updated", "Ending soon"], look: "stamp" },
];
/** The file that holds a column’s DAX. A column read as it stands has none, so the first file opens. */
const fileOf = (look: Look): number => Math.max(0, FILES.findIndex((f) => f.code.includes(look === "status" ? "Status" : (LOOKS[look].measure ?? "Status")) && (look === "status" || LOOKS[look].measure)));
const textOf = (name: MeasureName | "Status"): string => (name === "Status" ? `-- A calculated column in Offers, worked out as they load.\n${writtenStatus}` : daxNote(MEASURES[name].note) + written(name));

function daxWindow(s: State): string {
  const n = fileOf(s.look);
  const { name, code } = FILES[n];
  const tabs = FILES.map((f, i) => `<button type="button" class="ed__file" data-k="x-${i}" aria-pressed="${i === n}" data-set="${patch({ look: f.look, talk: -1 })}">${f.name}</button>`).join("");
  const r = ours(s);
  const cells: Record<string, string> = { status: r.status, code: r.code, plan: PLANS[r.plan].name, what: r.what, before: money(r.before), after: money(r.after), saves: money(r.saves), total: money(r.total), ends: longDate(r.ends), days: r.days === null ? "Blank" : String(r.days) };
  const made = new Set<string>(code);
  return editor({
    lang: "dax",
    name: `${name}, DAX`,
    tools: `<div class="ed__files" role="group" aria-label="The DAX, by what it works out">${tabs}</div>`,
    code: daxHtml(code.map(textOf).join("\n\n")),
    heading: "What the page shows for it",
    columns: ["Column", r.code],
    rows: COLUMNS.map((c) => ({ cells: [c.name, cells[c.id]], moved: made.has(c.name) })),
    empty: "",
    status: `${describe(r)}, on ${PLANS[r.plan].name}. Blue marks what this code works out.`,
  });
}

/** The page as a picture of itself: it shows the offer, but its buttons rest. */
const still = (s: State): string => `<div class="rep rep--pricing rep--still" data-k="still" inert><div class="rep__page" data-k="page">${report(shown(s))}</div></div>`;
const sharePoint = (s: State): string =>
  `<div class="sp" data-k="sp"><div class="sp__top"><i></i><span>SharePoint</span></div><div class="sp__site"><b>S</b><div><h3>Store tools</h3><p>Home <span>Documents</span> <span>Promo lookup</span></p></div></div>` +
  `<div class="sp__page"><p class="sp__name">Promo lookup</p>${still(s)}</div></div>`;
function conversation(s: State): string {
  const about = (look: Look): string => {
    const t = talk({ ...shown(s), look });
    return `<li data-k="${look}"><p class="says says--ask">${t.ask}</p><p class="says">${t.say}</p></li>`;
  };
  const looks: Look[] = s.fault === "late" ? ["status", "stamp"] : ["after", "total", "days"];
  return `<ol class="chat" data-k="chat">${looks.map(about).join("")}</ol>`;
}
const BOARDS = [twoLists, sqlWindow, daxWindow, still, sharePoint, conversation];

/** Only the open stop is drawn, unless there is no script to move between them. */
export const flow = (s: State): string =>
  BOARDS.map((board, i) => (s.whole || i === s.stop ? `<div class="stop" data-k="stop${i}"${i === s.stop ? "" : " data-off"}><h3 class="stop__name">${i + 1}. ${STOPS[i].name}</h3>${board(s)}</div>` : "")).join("");

// ---------- The words beside it ----------

function words(s: State): [string, string] {
  const r = ours(s);
  const plan = PLANS[s.to].name;
  switch (s.stop) {
    case SOURCES:
      if (s.fault === "noend") return ["An offer is written down", `${r.code} is in the list, but nobody filled in its last day.`];
      if (s.fault === "dear") return ["An offer is written down", `${r.code} asks ${money(r.amount)} a month for a plan that costs ${money(r.before)}. Somebody typed it wrong.`];
      return ["An offer is written down", `${describe(r)}, on ${plan}. However you write it, it is worth the same: ${money(r.saves)} a month.`];
    case FABRIC:
      if (s.fault === "noend") return ["The offer is left out", "Without a last day, nobody can tell a customer how long they have. It waits under “Left out” until somebody fills it in."];
      if (s.fault === "dear") return ["The offer is left out", `It costs more than the plan does. A consultant would find out in front of a customer, so it waits under “Left out” instead.`];
      if (s.fault === "twice") return ["Only the newer copy counts", "The list has it for 12 months, and again for 24. The SQL keeps the one written last, so nobody quotes the old one."];
      if (s.fault === "late") return ["The rows are right, and old", `Nothing is wrong with them. They loaded ${LATE} days ago, and no refresh has run since.`];
      return ["Only safe offers go on", "This copy’s SQL keeps the newest row of each offer. It leaves out the ones with no last day, and the ones that cost more than the plan."];
    case MODEL:
      if (s.fault === "late") return ["One of the two is stale", `Status was worked out as the list loaded, so it still says Active. Days Remaining is worked out as the page opens, so it is already blank.`];
      return ["Four kinds, one sum", `${savingSum(r)} = ${money(r.saves)} a month. Change how the offer is written, and the DAX still gets there.`];
    case REPORT: {
      if (s.fault === "late") return ["The page shows its age", `${r.code} says Active, but it ended yesterday. The empty Days Remaining and the red stamp give it away.`];
      const rivals = sorted(rowsOn(shown(s)), "total", true);
      const place = rivals.findIndex((x) => x.code === r.code);
      const top = rivals[0];
      return ["It’s on the page", place ? `It saves ${money(r.total)} in all. ${top.code} still saves the most, ${money(top.total)}.` : rivals.length > 1 ? `It saves ${money(r.total)} in all, so it goes straight to the top. Ask “Which saves me the most?” now, and every consultant has a new answer.` : "It is the only one on today for this product."];
    }
    case SHAREPOINT:
      return ["One click, no log-in", "The page sits inside a SharePoint page. A consultant opens it from there, on whatever screen is closest to the customer."];
    default:
      if (s.fault === "late") return ["The consultant checks first", "The stamp is three days old, so nobody promises an offer that may be gone. That is what it is there for."];
      return ["The customer hears it", `Nobody looked anything up in another system, and nobody did a sum. The customer hears ${said(3)} answers from one row.`];
  }
}

export function flowSide(s: State): string {
  const [title, text] = words(s);
  const fault = (id: State["fault"], name: string, on: Partial<State>): string => {
    const now = s.fault === id;
    return `<button type="button" class="btn btn--small" data-k="f-${id}" aria-pressed="${now}" data-set="${patch(now ? { fault: "", stop: SOURCES, tab: "offers", ran: "" } : { fault: id, ran: "", ...on })}">${name}</button>`;
  };
  const go = (label: string, set: Partial<State>): string => `<button type="button" class="btn btn--main" data-k="on" data-set="${patch({ ran: "", ...set })}">${label}</button>`;
  const onward = held(s) && s.stop === FABRIC ? go("Fix it", { fault: "", tab: "offers" }) : s.stop < TALK ? go("Send it on", { stop: s.stop + 1 }) : go(s.fault === "late" ? "Refresh it" : "Write another", { stop: s.fault === "late" ? REPORT : SOURCES, fault: "", tab: "offers" });
  const out = { stop: FABRIC, tab: "out" } as const;
  return (
    `<h3 data-k="h">${title}</h3><p data-k="p">${text}</p>` +
    `<div class="send send--pricing needs-js" data-k="send">${pick("to", "Plan/Class", PLANS.map((p, i) => [i, `${p.name}, ${money(p.price)}`]), s.to)}${pick("way", "Written as", KINDS.map((k: Kind): [string, string] => [k, k]), s.fault === "dear" ? "Set price" : s.way)}</div>` +
    `<div class="btns needs-js" data-k="b">${onward}</div>` +
    `<div class="breaks needs-js" data-k="br"><h4>Try to break this copy</h4><div class="btns">${fault("twice", "List it twice", out)}${fault("noend", "Leave out its last day", out)}${fault("dear", "Make it dearer", out)}${fault("late", "Miss a refresh", { stop: REPORT })}</div></div>`
  );
}
