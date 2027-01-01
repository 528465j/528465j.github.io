// The GA4 milestone for somebody who has just arrived: 36 pages of a made-up library website, sorted by three pass marks.
// First over three months, then over one week with the marks left as they were, then with the marks worked out again.
import { esc, num, pct } from "../lib/html.ts";
import { random } from "../lib/random.ts";
import { DAYS, GROUP, PAGES, judge, rate, span, type Group, type Rated } from "./model.ts";

const [FROM, TO] = [68, 74];
const quarter = rate(0, DAYS - 1);
const week = rate(FROM, TO);
/** Where the marks of all three months would put each page in that one week. */
const stale = week.pages.map((p) => judge(p, quarter));
const fair = week.pages.map((p) => p.group);

interface Beat {
  name: string;
  text: string;
  from: number;
  to: number;
  marks: Rated;
  /** Whose pass marks they are. */
  whose: string;
  groups: Group[];
  says: string;
}

const total = PAGES.length;
const of = (groups: Group[], g: Group): number => groups.filter((x) => x === g).length;
const judged = (groups: Group[]): number => total - of(groups, "none");
export const wrong = stale.filter((g, i) => g !== fair[i]).length;
const whole = quarter.pages.map((p) => p.group);

export const BEATS: Beat[] = [
  {
    name: "The question",
    text: "Which web pages are working? Each one is judged on how many visits it gets, and on how many of those visits engage.",
    from: 0,
    to: DAYS - 1,
    marks: quarter,
    whose: "for these three months",
    groups: whole,
    says: `${judged(whole)} of ${total} pages have enough visits to judge: ${of(whole, "keep")} to keep, ${of(whole, "promote")} to promote, ${of(whole, "fix")} to fix and ${of(whole, "review")} to review.`,
  },
  {
    name: "The catch",
    text: `A manager picks one week instead. Judged by the same pass marks, ${wrong} of ${total} pages land in the wrong group.`,
    from: FROM,
    to: TO,
    marks: quarter,
    whose: "left over from three months",
    groups: stale,
    says: `Only ${judged(stale)} pages can be judged, and ${of(stale, "keep") || "none"} would be kept. The ${wrong} in blue are in the wrong group.`,
  },
  {
    name: "My answer",
    text: "The pipeline works its pass marks out again for whatever dates a manager picks, so every page is judged fairly.",
    from: FROM,
    to: TO,
    marks: week,
    whose: "worked out again for this week",
    groups: fair,
    says: `Now ${judged(fair)} pages can be judged, and ${of(fair, "keep")} of them are worth keeping.`,
  },
];

/** The three statements. Without a script they are only read, so there is nothing to press. */
export const beats = (on: number, live: boolean): string =>
  BEATS.map((b, i) => {
    const name = `<i>${i + 1}</i> <b>${b.name}</b>`;
    return `<li${i === on ? ' class="is-on"' : ""}>${live ? `<button type="button" class="beat" data-beat="${i}" aria-pressed="${i === on}">${name}</button>` : `<div class="beat">${name}</div>`}<p>${b.text}</p></li>`;
  }).join("");

const PENS: [Group, string][] = [
  ["promote", "Engaging, but few see it"],
  ["keep", "Engaging and widely read"],
  ["review", "Neither"],
  ["fix", "Widely read, but not engaging"],
  ["none", "Too few visits to judge"],
];
/** Where each dot comes from when the picture first sorts itself. */
const r = random(7);
const LOOSE = PAGES.map(() => `--x:${Math.round(260 * (r() - 0.5))}px;--y:${Math.round(150 * (r() - 0.5))}px`);

const day = (d: number): string => `${((100 * d) / DAYS).toFixed(2)}%`;

export function picture(on: number): string {
  const b = BEATS[on];
  const pages = b.to - b.from === DAYS - 1 ? quarter.pages : week.pages;
  const dot = (id: number): string => {
    const p = pages[id];
    const name = `${p.name}: ${num(p.s)} ${p.s === 1 ? "visit" : "visits"}${p.s ? `, ${pct(p.er, 0)} engaged` : ""}`;
    return `<i data-k="p${id}" data-fly="p${id}" style="--i:${id};${LOOSE[id]}" title="${esc(name)}"${b.groups === stale && stale[id] !== fair[id] ? ' class="wrong"' : ""}></i>`;
  };
  const pen = ([g, means]: [Group, string]): string => {
    const ids = pages.flatMap((p) => (b.groups[p.id] === g ? [p.id] : []));
    return `<div class="pen" data-k="${g}"${g === "none" ? " data-none" : ""}><p><b>${GROUP[g]}</b> <em>${ids.length}</em><span>${means}</span></p><div aria-hidden="true">${ids.map(dot).join("")}</div></div>`;
  };
  const mark = (name: string, n: string, unit: string): string => `<div><dt>${name}</dt><dd><b data-roll>${n}</b> ${unit}</dd></div>`;
  return (
    `<p class="sorted__on"><b>${span(b.from, b.to)}</b> <span>A made-up library website</span></p>` +
    `<div class="days" aria-hidden="true"><i style="left:${day(b.from)};right:${day(DAYS - 1 - b.to)}"></i><span>July</span><span style="left:${day(31)}">August</span><span style="left:${day(62)}">September</span></div>` +
    `<p class="marks__of">Pass marks <b>${b.whose}</b></p>` +
    `<dl class="marks">${mark("To be judged", num(Math.ceil(b.marks.floor)), "visits")}${mark("To pass", pct(b.marks.bar), "engaged")}${mark("Widely read", num(Math.ceil(b.marks.median)), "visits")}</dl>` +
    `<div class="pens">${PENS.map(pen).join("")}</div>` +
    `<p class="sorted__say" aria-live="polite">${b.says}</p>`
  );
}
