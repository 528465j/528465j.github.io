// The working copy of the page. Every place, size and colour comes from the masked screenshot, on a page 1,920 units wide.
import { at } from "../lib/drawing.ts";
import { esc, num, patch } from "../lib/html.ts";
import { COLUMNS, type Column } from "./columns.ts";
import { PLANS, PRODUCTS, dateOf, longDate, plansOf, shortDate } from "./data.ts";
import type { State } from "./demo.ts";
import { CHOICES, type Reading, type Status } from "./model.ts";
import { LOAD_WORDS, arrived, loadedOn, mine } from "./sent.ts";
import { daysWords, rowsOn } from "./talk.ts";

/** As the page writes it: always two decimals, so a column of prices lines up. */
export const dollars = (x: number): string => `$${x.toFixed(2)}`;
const slashed = (day: number): string => dateOf(day).split("-").reverse().join("/");
export const ending = (rows: Reading[]): number => rows.filter((r) => r.days !== null && r.days <= 7).length;

/** The green tick is the real page’s own. The other two are made to match, because the picture only shows offers that are on. */
export const icon = (status: Status): string =>
  `<svg class="dot dot--${status.toLowerCase()}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.6"/>${status === "Active" ? '<path d="M7 12.4l3.4 3.4L17 9"/>' : status === "Upcoming" ? '<path d="M12 6.6V12l3.4 2.4"/>' : '<path d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6"/>'}</svg>`;

const cell = (s: State, r: Reading, c: Column): string => {
  switch (c.id) {
    case "status":
      return `${icon(r.status)}${r.status}`;
    case "code":
      return s.cut < 100 ? r.code : `<button type="button" class="pickup" aria-pressed="${r.code === s.offer}" data-set="${patch({ offer: r.code === s.offer ? "" : r.code })}">${r.code}</button>`;
    case "plan":
      return PLANS[r.plan].name;
    case "what":
      return r.what;
    case "ends":
      return slashed(r.ends);
    case "days":
      return r.days === null ? "" : num(r.days);
    default:
      return dollars(r[c.id]);
  }
};
const RIGHT = new Set(["before", "after", "saves", "total", "days"]);

/** The headings break where the real page’s do. */
const broken = (name: string): string => name.replace(/ (price \(Mo\)|\(\w+\)|Date|Remaining)$/, " <br>$1");
function head(s: State, c: Column): string {
  const on = s.sort === c.id;
  const set = { sort: c.id, down: on ? !s.down : !!c.down, look: c.id, talk: -1 };
  return `<th scope="col" data-k="${c.id}"${s.look === c.id ? ' class="on"' : ""} style="width:${((100 * c.w) / 1852).toFixed(3)}%"${on ? ` aria-sort="${s.down ? "descending" : "ascending"}"` : ""}><button type="button" class="sorts" data-set="${patch(set)}">${broken(c.name)}</button></th>`;
}
function row(s: State, r: Reading): string {
  const picked = r.code === s.offer;
  const own = arrived(s) && r.code === mine(s).code;
  const pick = s.cut < 100 ? "" : ` data-set="${patch({ offer: picked ? "" : r.code })}"`;
  const tip = `${r.code}: ${r.what}|${longDate(r.starts)} to ${longDate(r.ends)}${r.days === null ? "" : r.days ? `, ${daysWords(r.days)} left` : ", its last day"}`;
  return (
    `<tr data-k="${r.code}" class="${[picked ? "picked" : "", own ? "own" : "", r.status !== "Active" ? "off" : ""].join(" ").trim()}"${pick} data-tip="${esc(tip)}">` +
    COLUMNS.map((c) => `<td class="c-${c.id}${RIGHT.has(c.id) ? " n" : ""}${s.look === c.id ? " on" : ""}" data-name="${c.name}">${cell(s, r, c)}</td>`).join("") +
    `</tr>`
  );
}

interface Slicer {
  key: string;
  name: string;
  box: [x: number, y: number, w: number, h: number];
  now: string | number;
  options: [string | number, string][];
}
function slicer(s: State, { key, name, box, now, options }: Slicer): string {
  // Once the real page covers it, nothing should be able to land on it.
  const under = s.cut * 19.2 < box[0] ? " inert" : "";
  return `<label class="rep__slicer rep__slicer--${key}" data-k="f-${key}" style="${at(...box)}"${under}><span>${name}</span><select data-bind="${key}">${options.map(([v, label]) => `<option value="${v}"${v === now ? " selected" : ""}>${label}</option>`).join("")}</select></label>`;
}

/** The plans one product has, or all of them. */
export const planChoices = (s: State): [number, string][] => [[-1, "All"], ...(s.product < 0 ? [...PLANS.keys()] : plansOf(s.product)).map((i): [number, string] => [i, PLANS[i].name])];
export const planNow = (s: State): number => (planChoices(s).some(([i]) => i === s.plan) ? s.plan : -1);
export const whoChoices: [number, string][] = [[-1, "All"], ...CHOICES.map((name, i): [number, string] => [i, name])];
export const productChoices: [number, string][] = [[-1, "All"], ...PRODUCTS.map((name, i): [number, string] => [i, name])];
export const statusChoices: [string, string][] = [["", "All"], ["Active", "Active"], ["Ended", "Ended"], ["Upcoming", "Upcoming"]];

/** The whole page: a title, a time stamp, four slicers, a banner and one table. */
export function report(s: State): string {
  const rows = rowsOn(s);
  const loaded = loadedOn(s);
  const late = loaded !== s.day;
  return (
    `<p class="rep__sample" style="${at(17, 34, 126, 145)}">Sample data</p>` +
    `<p class="rep__title" style="${at(158, 22, 291, 69)}">Promo Lookup</p>` +
    `<p class="rep__info" style="${at(160, 110, 49, 48)}" data-tip="Made-up offers, not Telstra prices|Press a heading to sort, or a row to pick it">i</p>` +
    `<p class="rep__stamp${late ? " late" : ""}" style="${at(227, 111, 175, 56)}">Last updated<b>${shortDate(loaded)} ${LOAD_WORDS}</b></p>` +
    slicer(s, { key: "who", name: "Consumer | Business | Both", box: [552, 18, 336, 104], now: s.who, options: whoChoices }) +
    slicer(s, { key: "product", name: "Product", box: [934, 18, 239, 104], now: s.product, options: productChoices }) +
    slicer(s, { key: "plan", name: "Plan/Class", box: [1193, 18, 418, 104], now: planNow(s), options: planChoices(s) }) +
    slicer(s, { key: "status", name: "Status", box: [1719, 18, 181, 104], now: s.status, options: statusChoices }) +
    `<p class="rep__note" style="${at(480, 145, 660, 60)}">Made-up offers, not Telstra prices</p>` +
    `<p class="rep__banner" style="${at(1171, 145, 735, 60)}"><span>Ending within 7 days: ${ending(rows)} of ${rows.length}</span></p>` +
    `<div class="lookup${s.cut < 100 ? " lookup--true" : ""}" data-k="lookup" style="${at(18, 221, 1884, 477)}" tabindex="0" role="region" aria-label="Offers"><table><thead><tr>${COLUMNS.map((c) => head(s, c)).join("")}</tr></thead>` +
    `<tbody>${rows.map((r) => row(s, r)).join("") || `<tr data-k="none"><td class="rep__none" colspan="${COLUMNS.length}">No offers fit these four choices</td></tr>`}</tbody></table></div>`
  );
}
