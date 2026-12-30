// The semantic model, drawn from its own definitions: what filters what, and what each column of the page reads.
import { esc, patch } from "../lib/html.ts";
import { daxHtml } from "../lib/microsoft.ts";
import { codeLink, pick, placeOf } from "./beside.ts";
import { COLUMNS, LOOKS, type Look } from "./columns.ts";
import { PLANS, PRODUCTS, longDate, shortDate } from "./data.ts";
import type { State } from "./demo.ts";
import { JOINS, MEASURES, NAMES, TABLES, chain, written, writtenStatus, type MeasureName, type Table } from "./measures.ts";
import { CHOICES, filtered, finds, sorted, type Reading } from "./model.ts";
import { ending, planNow, productChoices, statusChoices, whoChoices } from "./report.ts";
import { LOAD_WORDS, arrived, loadedOn, mine, offersOn } from "./sent.ts";
import { chosen, daysWords, money, said } from "./talk.ts";

const tableOf = (column: string): string => column.slice(0, column.indexOf("["));
/** What a column of the page reads: its measures, their columns, and the tables those sit in. */
export function reads(look: Look): { measures: Set<string>; columns: Set<string>; tables: Set<string> } {
  const { reads: plain, measure } = LOOKS[look];
  const measures = new Set<string>(measure ? chain(measure) : look === "status" ? ["Today"] : []);
  const columns = new Set<string>([...(plain ? [plain] : []), ...[...measures].flatMap((m) => MEASURES[m as MeasureName].columns), ...(look === "status" ? ["Offers[Starts]", "Offers[Offer End Date]"] : [])]);
  const tables = new Set([...columns].map(tableOf));
  // Customers and Plans decide which offers are left, so they have a part in everything that reads one.
  if (tables.has("Offers") || tables.has("Plans"))
    for (const j of JOINS) {
      columns.add(j.from).add(j.to);
      tables.add(tableOf(j.from)).add(tableOf(j.to));
    }
  return { measures, columns, tables };
}

/** The offers the slicers leave in, with the ones that would go missing without the bridge. */
function offersLeft(s: State): { all: Reading[]; lost: Set<string> } {
  const more = { loaded: loadedOn(s), list: offersOn(s) };
  const all = sorted(filtered(s, s.day, more), s.sort, s.down);
  const stay = new Set(filtered(s, s.day, { ...more, bridge: false }).map((r) => r.code));
  return { all, lost: new Set(s.bridge ? [] : all.filter((r) => !stay.has(r.code)).map((r) => r.code)) };
}

/** Power BI’s model view marks a key column with a small key too, and a calculated one with an fx. */
const KEY = `<svg class="keyed" viewBox="0 0 17 12" role="img" aria-label="key"><circle cx="4.5" cy="6" r="3.3"/><path d="M7.8 6h8.2M12.6 6v3.2M15.2 6v2.4"/></svg>`;
const dot = (seen?: boolean): string => `<i class="${seen ? "seen" : "made"}"></i>`;

interface Row {
  key: string;
  cells: string[];
  lit?: boolean;
  own?: boolean;
  gone?: boolean;
}
/** One table with its rows, so the filters can be seen at work. */
function box(name: string, s: State, on: ReturnType<typeof reads>, rows: Row[], foot: [number, number, string] | string): string {
  const t = TABLES.find((x) => x.name === name) as Table;
  const lit = on.tables.has(name);
  const id = name.split(" ")[0].toLowerCase();
  const cls = (column: string): string => (on.columns.has(`${name}[${column}]`) ? ' class="on"' : "");
  const head = t.columns.map((c) => `<th scope="col"${cls(c.name)}>${dot(c.seen)}${c.name}${c.key ? KEY : ""}${c.dax ? ' <em title="Calculated column">fx</em>' : ""}</th>`).join("");
  const body = rows
    .map((r) => `<tr data-k="${r.key}" class="${[r.own ? "sent" : "", r.gone ? "gone" : "", lit && r.lit ? "lit" : ""].join(" ").trim()}">${r.cells.map((v, i) => `<td${cls(t.columns[i].name)}>${v}</td>`).join("")}</tr>`)
    .join("");
  const [few, all, unit] = typeof foot === "string" ? [0, 1, ""] : foot;
  const line = typeof foot === "string" ? foot : lit && few < all ? `<b>${few}</b> of ${all} ${unit}` : t.row;
  return (
    `<section class="tbl tbl--rows tbl--${id}${lit ? " on" : ""}" data-k="t-${id}"><h3>${name}</h3><div class="tbl__scroll"${name === "Offers" ? ' tabindex="0" role="region" aria-label="Offers, as rows"' : ""}><table><thead><tr>${head}</tr></thead>` +
    `<tbody>${body || `<tr data-k="none"><td colspan="${t.columns.length}">No rows left</td></tr>`}</tbody></table></div><p>${line}<i style="--p:${lit && all ? ((100 * few) / all).toFixed(1) : 0}%"></i></p></section>`
  );
}
/** How a table above filters the offers below it: one row to many, or many to many. */
const join = (id: string, one: boolean, on: boolean): string => `<div class="join join--${id}${on ? " on" : ""}" data-k="j-${id}"><b>${one ? "1" : "*"}</b><b>*</b></div>`;

const SHOWN = 5;
export function model(s: State): string {
  const on = reads(s.look);
  const { all, lost } = offersLeft(s);
  const own = arrived(s) ? mine(s).code : "";
  // Each choice in the first slicer, beside every kind of offer it finds
  const pairs = CHOICES.flatMap((name, who) => finds(who, s.bridge).map((open) => ({ name, who, open })));
  const mineToo = (who: number): boolean => s.who < 0 || s.who === who;
  const plan = planNow(s);
  const inPlay = [...PLANS.keys()].filter((i) => (s.product < 0 || PLANS[i].product === s.product) && (plan < 0 || i === plan));
  // The rows that are left come first, and the table is topped up with their neighbours
  const plans = [...inPlay, ...[...PLANS.keys()].filter((i) => !inPlay.includes(i))].slice(0, SHOWN);
  const customers = pairs.map(({ name, who, open }) => ({ key: `${name} ${open}`, cells: [name, open], lit: mineToo(who) }));
  const offers = all.slice(0, SHOWN).map((r) => ({
    key: r.code,
    cells: [r.code, r.what, PLANS[r.plan].name, r.open, r.kind, String(r.amount), String(r.months), shortDate(r.starts), shortDate(r.ends), r.status],
    own: r.code === own,
    gone: lost.has(r.code),
  }));
  const heads = COLUMNS.map((c) => `<button type="button" data-k="h-${c.id}" aria-pressed="${s.look === c.id}" data-set="${patch({ look: c.id, bridge: true, talk: -1 })}">${c.name}</button>`).join("");
  const open = LOOKS[s.look].measure;
  const measures = NAMES.map((m) => {
    const look = (Object.keys(LOOKS) as Look[]).find((l) => LOOKS[l].measure === m)!;
    const cls = [on.measures.has(m) ? "on" : "", m === open ? "open" : ""].join(" ").trim();
    return `<button type="button" class="fx${cls ? ` ${cls}` : ""}" data-k="f-${esc(m)}" aria-pressed="${m === open}" data-set="${patch({ look, bridge: true, talk: -1 })}">${dot(MEASURES[m].seen)}${m}</button>`;
  }).join("");
  return (
    `<div class="tracer tracer--pricing" data-k="tracer"><span>Trace a column</span><div class="heads needs-js" role="group" aria-label="Trace a column" data-k="heads">${heads}</div>` +
    `${pick("who", "Customer", whoChoices, s.who)}${pick("product", "Product", productChoices.map(([v, name]) => [v, v < 0 ? "All products" : name]), s.product)}${pick("status", "Status", statusChoices.map(([v, name]) => [v, v ? name : "Any status"]), s.status)}` +
    `<button type="button" class="btn btn--small needs-js" data-k="bridge" aria-pressed="${!s.bridge}" data-set="${patch({ bridge: !s.bridge })}">Take the bridge out</button></div>` +
    `<div class="model model--pricing" data-k="model"><div class="star star--offers" data-k="star">` +
    `<div class="look look--customers" data-k="d-customers">${box("Customers", s, on, customers, [customers.filter((r) => r.lit).length, pairs.length, "rows"])}${join("customers", false, on.tables.has("Customers"))}</div>` +
    `<div class="look look--plans" data-k="d-plans">${box("Plans", s, on, plans.map((i) => ({ key: String(i), cells: [PRODUCTS[PLANS[i].product], PLANS[i].name, money(PLANS[i].price)], lit: inPlay.includes(i) })), [inPlay.length, PLANS.length, "plans"])}${join("plans", true, on.tables.has("Plans"))}</div>` +
    `<div class="look look--load" data-k="d-load">${box("Last load", s, on, [{ key: "at", cells: [`${shortDate(loadedOn(s))}, ${LOAD_WORDS}`] }], "One row")}</div>` +
    `<section class="tbl fxs on" data-k="fxs"><h3>Measures</h3><div>${measures}</div></section>` +
    `${box("Offers", s, on, offers, [all.length - lost.size, offersOn(s).length, "offers"])}</div></div>` +
    `<p class="key" data-k="key"><span>${dot(true)}Named on the real page</span><span>${dot()}Worked out from what the page does</span><span class="on-small">A small screen shows only the columns it reads</span></p>`
  );
}

/** The saving on one offer, in the sum its kind takes. */
export function savingSum(r: Reading): string {
  switch (r.kind) {
    case "Dollars off":
      return `${money(r.amount)} off`;
    case "Percent off":
      return `${money(r.before)} × ${r.amount} ÷ 100`;
    case "Credit":
      return `${money(r.amount)} ÷ ${r.months}`;
    case "Set price":
      return `${money(r.before)} − ${money(r.amount)}`;
  }
}

/** The open column worked out by hand, for the offer on top. */
export function worked(s: State, r: Reading, rows: Reading[]): string {
  const plan = PLANS[r.plan].name;
  switch (s.look) {
    case "status":
      return `It starts on ${longDate(r.starts)} and ends on ${longDate(r.ends)}. The list loaded on ${longDate(loadedOn(s))}, so it is <b>${r.status}</b>.`;
    case "code":
      return `<b>${r.code}</b>, as the list has it`;
    case "plan":
      return `<b>${plan}</b>, one of ${PLANS.length} in the price list`;
    case "what":
      return `<b>${r.what}</b>, as the list has it`;
    case "before":
      return `${plan} is <b>${money(r.before)}</b> a month in the price list`;
    case "after":
      return `${money(r.before)} − ${money(r.saves)} = <b>${money(r.after)}</b> a month`;
    case "saves":
      return `${savingSum(r)} = <b>${money(r.saves)}</b> a month`;
    case "total":
      return `${money(r.saves)} × ${r.months} months = <b>${money(r.total)}</b>`;
    case "ends":
      return `<b>${longDate(r.ends)}</b>, as the list has it`;
    case "days":
      return r.days === null ? `It isn’t running today, so it is <b>blank</b>.` : `${longDate(r.ends)} − ${longDate(s.day)} = <b>${daysWords(r.days)}</b>`;
    case "stamp":
      return `<b>${longDate(loadedOn(s))}, ${LOAD_WORDS}</b>`;
    case "banner": {
      const soon = rows.filter((x) => x.days !== null && x.days <= 7).map((x) => `${x.code} has ${daysWords(x.days!)}`);
      return `${soon.length ? `${soon.slice(0, 3).join(", ")}: ` : ""}<b>${ending(rows)} of ${rows.length}</b>`;
    }
    case "today":
      return `At 9 in the morning on ${longDate(s.day)} in Sydney, it is 11 the night before in UTC. TODAY() gives ${longDate(s.day - 1)}, and this gives <b>${longDate(s.day)}</b>.`;
  }
}

export function modelSide(s: State): string {
  const { name, how, measure } = LOOKS[s.look];
  const { all, lost } = offersLeft(s);
  if (!s.bridge) {
    const few = all.length - lost.size;
    const text =
      s.who === 0 || s.who === 1
        ? `Now ${CHOICES[s.who]} only finds offers marked ${CHOICES[s.who]}: ${said(few)} of ${said(all.length)}. ${lost.size ? `The ${lost.size === 1 ? "one" : said(lost.size)} open to both ${lost.size === 1 ? "goes" : "go"} missing, and nobody in the store would know.` : "None of today’s is open to both, so here it makes no difference."}`
        : "Choose Consumer or Business to see what goes missing.";
    return (
      `<h3 data-k="h">Without the bridge</h3><p data-k="p">${text}</p><p data-k="p2">An offer open to both has to show up under either choice. So Customers pairs each choice with every kind of offer it should find, and filters many rows from many.</p>` +
      `<button type="button" class="btn btn--small" data-k="back" data-set="${patch({ bridge: true })}">Put it back</button>`
    );
  }
  const r = chosen(s, all);
  const dax = measure ? written(measure) : s.look === "status" ? writtenStatus : "";
  return (
    `<h3 data-k="h">${name}</h3><p data-k="to" class="feeds">${placeOf(s)}</p><p data-k="how">${esc(how)}</p>` +
    (dax ? `<pre class="ms ms--dax" data-k="dax" tabindex="0" aria-label="${esc(name)} in DAX"><code>${daxHtml(dax)}</code></pre>` : "") +
    (r ? `<p data-k="sum" class="worked"><small>${s.look === "stamp" || s.look === "today" ? longDate(s.day) : s.look === "banner" ? "The rows on the page" : `${r.code}, on ${longDate(s.day)}`}</small>${worked(s, r, all)}</p>` : "") +
    codeLink(s, measure || s.look === "status" ? "All its code" : "Its SQL")
  );
}
