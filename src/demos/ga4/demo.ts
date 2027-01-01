import { chip, esc, mark, num, patch, pct } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo } from "../lib/types.ts";
import { chart, idOf, tally, type Look } from "./chart.ts";
import { DAYS, GROUP, PAGES, date, dayName, monthName, rate, span, wilson, type Rated, type Spike } from "./model.ts";

const LAST = DAYS - 1;
/** Fewer rated pages than this is too thin to act on. */
const THIN = 14;
const VIRAL: Spike = { page: idOf("Zine collection"), day: 70, s: 6200, e: 1010, c: 90 };

export interface State extends BaseState {
  from: number;
  to: number;
  minSessions: number;
  weighted: boolean;
  useFloor: boolean;
  spike: Spike | null;
  pick: number;
  ranges: boolean;
}

const initial: State = { step: 0, chip: "floor", ask: 0, from: 0, to: LAST, minSessions: 10, weighted: true, useFloor: true, spike: null, pick: -1, ranges: false };
const run = (s: State): Rated => rate(s.from, s.to, s);
const quarter = rate(0, LAST);

const moved = (a: Rated, b: Rated): number[] => a.pages.filter((p) => p.group !== b.pages[p.id].group).map((p) => p.id);
const lucky = (r: Rated) => r.pages.filter((p) => p.s).sort((a, b) => b.er - a.er)[0];
const simple = (s: State) => rate(s.from, s.to, { weighted: false });
const few = (n: number): string => (n === 1 ? "session" : "sessions");

/** What each guided step shows. Free exploration shows everything. */
function look(s: State, r: Rated): Look & { chips: string[] } {
  const base = { pick: -1, ranges: false, weighted: s.weighted };
  switch (s.step) {
    case 1:
      return { ...base, lines: [], chips: [], truth: true, hot: [lucky(r).id] };
    case 2:
      return { ...base, lines: ["floor"], chips: ["floor"], hot: [lucky(quarter).id] };
    case 3:
      return { ...base, lines: ["floor", "bar", "alt"], chips: ["floor", "bar"], hot: moved(r, simple(s)) };
    case 4:
      return { ...base, lines: ["floor", "bar", "median"], chips: ["floor", "bar", "median"], groups: true, hot: [] };
    default: {
      const hot = s.step === 5 ? moved(r, quarter) : r.rated < THIN ? [] : moved(r, s.spike ? rate(s.from, s.to, { ...s, spike: null }) : quarter);
      return { ...base, pick: s.pick, ranges: s.ranges && !s.step, lines: ["floor", "bar", "median"], chips: ["floor", "bar", "median", "cps"], groups: true, hot };
    }
  }
}

function sentence(s: State, r: Rated, chips: string[]): string {
  if (s.step === 1) return `Ranked by engagement rate alone, the best page had only ${mark(`${lucky(r).s} ${few(lucky(r).s)}`)}.`;
  const open = chips.includes(s.chip) ? s.chip : "floor";
  const words: Record<string, string> = {
    floor: `${num(Math.ceil(r.floor))} ${few(Math.ceil(r.floor))}`,
    bar: pct(r.bar),
    median: `${num(Math.ceil(r.median))} sessions`,
    cps: `${r.cps.toFixed(2)} clicks a session`,
  };
  const put = (k: string) => chip(k, words[k], open);
  let t = `Rate a page once it has ${put("floor")}.`;
  if (chips.includes("bar")) t += ` Call it engaging at ${put("bar")}`;
  if (chips.length === 2) t += ".";
  if (chips.length === 3) t += ` and widely read at ${put("median")}.`;
  if (chips.length === 4) t += `, widely read at ${put("median")} and well clicked at ${put("cps")}.`;
  return t;
}

function working(s: State, r: Rated, chips: string[]): string {
  if (s.step === 1) return "Engagement rate: engaged sessions as a share of all sessions.";
  const k = chips.includes(s.chip) ? s.chip : "floor";
  if (k === "floor") {
    const share = 0.001 * r.total;
    const words = `0.1% of ${num(r.total)} sessions is ${share.toFixed(1)}${share > s.minSessions ? `, which is more than the minimum of ${s.minSessions}.` : `, so the minimum of ${s.minSessions} applies.`}`;
    return `<span data-k="w">${words}</span>${s.step ? "" : `<label data-k="min">Minimum <input type="number" data-bind="minSessions" min="0" max="500" step="5" value="${s.minSessions}"></label>`}`;
  }
  if (k === "bar") {
    const words = s.weighted
      ? `${num(r.engaged)} engaged sessions ÷ ${num(r.total)} sessions.`
      : `The plain average of ${r.seen} page rates. Weighted by sessions, it is ${pct(r.barWeighted)}.`;
    const plain = `<button type="button" class="tick" data-k="simple" aria-pressed="${!s.weighted}" data-set="${patch({ weighted: !s.weighted })}">Use a simple average instead</button>`;
    return `<span data-k="w">${words}</span>${s.step ? "" : plain}`;
  }
  if (k === "median") {
    const v = r.pages.filter((p) => p.rated).map((p) => p.s).sort((a, b) => a - b);
    const m = v.length >> 1;
    if (!v.length) return "No page has enough sessions.";
    return v.length % 2 ? `The middle one of ${v.length} rated pages, in order of sessions.` : `Halfway between ${num(v[m - 1])} and ${num(v[m])}, the middle two of ${v.length} rated pages.`;
  }
  return `${num(r.clicks)} clicks ÷ ${num(r.total)} sessions. The table under the chart compares every page with it.`;
}

const TICKS: Tick[] = [];
for (let d = 0; d <= DAYS; d++) {
  const at = d / DAYS;
  const day = date(d).getUTCDate();
  if (day === 1 && d < DAYS) TICKS.push({ at, size: "l", label: monthName(d) });
  else if (date(d).getUTCDay() === 1) TICKS.push({ at, size: "m", label: date(d + 1).getUTCDate() === 1 ? undefined : String(day) });
  else TICKS.push({ at, size: "s", thin: true });
}
const tape = (s: State): Tape => ({
  ticks: TICKS,
  stretch: true,
  handles: [
    { key: "from", at: s.from / DAYS, flag: dayName(s.from), name: "First day", value: s.from, min: 0, max: DAYS },
    { key: "to", at: (s.to + 1) / DAYS, flag: dayName(s.to), name: "Last day", value: s.to + 1, min: 0, max: DAYS },
  ],
});

function why(s: State, r: Rated): string {
  if (s.pick >= 0) {
    const p = r.pages[s.pick];
    const floor = num(Math.ceil(r.floor));
    if (!p.s) return `<b>${esc(p.name)}</b>: no sessions on these dates.`;
    if (!p.rated) return `<b>${esc(p.name)}: not rated.</b> It had ${count2(p.s)}, and the floor is ${floor}.`;
    return `<b>${esc(p.name)}: ${GROUP[p.group].toLowerCase()}.</b> ${num(p.s)} sessions clears the floor of ${floor} and is ${p.s >= r.median ? "at or above" : "below"} the median. ${pct(p.er)} engaged is ${p.er >= r.bar ? "at or above" : "below"} the bar of ${pct(r.bar)}. It earns ${p.cps.toFixed(2)} clicks a session against the site’s ${r.cps.toFixed(2)}.`;
  }
  if (s.ranges) {
    const live = r.pages.filter((p) => p.s);
    const held = live.filter((p) => {
      const [a, b] = wilson(p.e, p.s);
      return PAGES[p.id][2] >= a && PAGES[p.id][2] <= b;
    }).length;
    return `The data is made up, so the true rates are known. These ranges hold the true rate for ${held} of ${live.length} pages.`;
  }
  return "";
}
const count2 = (n: number): string => `${n} ${few(n)}`;

const BY_NAME = PAGES.map((p, id) => ({ id, name: p[0] })).sort((a, b) => a.name.localeCompare(b.name));
function options(s: State, r: Rated): string {
  const n = s.to - s.from;
  const slide = (by: number) => {
    const from = Math.min(LAST - n, Math.max(0, s.from + by));
    return patch({ from, to: from + n });
  };
  const pick = BY_NAME.map((p) => `<option value="${p.id}"${p.id === s.pick ? " selected" : ""}>${esc(p.name)}</option>`).join("");
  return (
    `<button type="button" class="btn" data-k="earlier" data-set="${slide(-7)}"${s.from === 0 ? " disabled" : ""}>Back 7 days</button>` +
    `<button type="button" class="btn" data-k="later" data-set="${slide(7)}"${s.to === LAST ? " disabled" : ""}>On 7 days</button>` +
    `<select data-k="pick" data-bind="pick" aria-label="Pick a page to see why it got its rating"><option value="-1"${s.pick < 0 ? " selected" : ""}>Pick a page</option>${pick}</select>` +
    `<button type="button" class="tick" data-k="ranges" aria-pressed="${s.ranges}" data-set="${patch({ ranges: !s.ranges })}">Show 95% ranges</button>` +
    `<p class="why" data-k="why" aria-live="polite">${why(s, r)}</p>`
  );
}

function key(s: State, v: Look): string {
  const item = (cls: string, t: string) => `<span><i class="${cls}"></i>${t}</span>`;
  let t = item("", v.lines.includes("floor") ? "Rated page" : "Page");
  if (v.lines.includes("floor")) t += item("n", "Too few sessions to rate");
  if (v.ranges) t += item("w", "Where the true rate probably lies (95%)");
  if (v.hot.length)
    t += item(
      "c",
      v.truth || s.step === 2
        ? "The lucky page"
        : s.step === 3
          ? "Would change group with a simple average"
          : s.spike
            ? "Changes group because of one viral page"
            : "Changes group compared with the whole quarter",
    );
  return t;
}

function words(s: State, r: Rated, v: Look): { title: string; text: string[] } {
  const n = tally(r);
  const whole = s.from === 0 && s.to === LAST;
  const plain = s.minSessions === 10 && s.weighted && !s.spike;
  const changed = v.hot.filter((id) => !s.spike || id !== VIRAL.page).length;
  if (s.spike) {
    const before = rate(s.from, s.to, { ...s, spike: null });
    const hit = s.spike.day >= s.from && s.spike.day <= s.to;
    if (hit)
      return {
        title: "One page moves the bar",
        text: [`Zine collection gets ${num(VIRAL.s)} extra visits on ${dayName(VIRAL.day)}, and few of them engage. The site average falls from ${pct(before.bar)} to ${pct(r.bar)}, so ${changed} other pages change group although nothing about them changed.`],
      };
  }
  if (r.rated < THIN)
    return { title: "Too thin to act on", text: [`Only ${r.rated} of ${PAGES.length} pages have ${num(Math.ceil(r.floor))} sessions or more on these dates. Pull the tape wider before deciding anything.`] };
  const first = `${r.rated} of ${PAGES.length} pages have enough sessions to rate: ${n.keep} to keep, ${n.promote} to promote, ${n.fix} to fix and ${n.review} to review.`;
  if (whole && plain) return { title: "What a manager sees", text: [first, "Pull either end of the tape, or press a number in the rule to see how it was worked out."] };
  return {
    title: `${changed || "No"} ${changed === 1 ? "page changes" : "pages change"} group`,
    text: [first, `Compared with the whole quarter, on the standard rule. Dates: ${span(s.from, s.to)}.`],
  };
}

/** The chart as a table, busiest page first. */
function table(s: State, r: Rated): string {
  const rows = [...r.pages]
    .sort((a, b) => b.s - a.s)
    .map((p) => {
      const clicks = p.s ? `${p.cps.toFixed(2)}${p.rated ? (p.cps >= r.cps ? ", above" : ", below") : ""}` : "";
      return `<tr data-k="r${p.id}"><th scope="row">${esc(p.name)}</th><td class="n">${num(p.s)}</td><td class="n">${p.s ? pct(p.er) : ""}</td><td class="n">${clicks}</td><td>${GROUP[p.group]}</td></tr>`;
    })
    .join("");
  return (
    `<caption>${span(s.from, s.to)}. Clicks a session are compared with the site’s ${r.cps.toFixed(2)}.</caption>` +
    `<thead><tr><th scope="col">Page</th><th scope="col" class="n">Sessions</th><th scope="col" class="n">Engaged</th><th scope="col" class="n">Clicks a session</th><th scope="col">Group</th></tr></thead><tbody>${rows}</tbody>`
  );
}

const clamp = (n: number) => Math.min(LAST, Math.max(0, n));

export const demo: Demo<State> = {
  id: "ga4",
  initial,
  data: "A made-up library website. Nothing here comes from Destination NSW.",
  tableName: `All ${PAGES.length} pages as a table`,
  view(s, size) {
    const r = run(s);
    const v = look(s, r);
    return { say: sentence(s, r, v.chips), work: working(s, r, v.chips), tape: tape(s), sheet: chart(r, v, size), key: key(s, v), opts: options(s, r), table: table(s, r), ...words(s, r, v) };
  },
  pull(s, handle, value) {
    if (handle === "stretch") return { from: value, to: value + s.to - s.from };
    if (handle === "from") return { from: Math.min(clamp(value), s.to) };
    return { to: Math.max(clamp(value - 1), s.from) };
  },
  steps: [
    {
      title: "Raw rates mislead",
      set: { useFloor: false },
      text: (s) => {
        const p = lucky(run(s));
        return `${esc(p.name)} is at 100%, because all ${p.s} sessions happened to engage. This data is made up, so the page’s true rate is known: ${pct(PAGES[p.id][2], 0)}. It was lucky.`;
      },
    },
    {
      title: "Set a floor",
      set: {},
      text: (s) => {
        const r = run(s);
        return `A page needs the greater of 10 sessions or 0.1% of all ${num(r.total)}. ${PAGES.length - r.rated} pages drop out, including the lucky one.`;
      },
    },
    {
      title: "Use the site’s own average",
      set: { chip: "bar" },
      text: (s) => {
        const r = run(s);
        return `The bar is the site’s average, weighted by sessions. A simple average of page rates says ${pct(r.barSimple)}, because a page with five sessions counts as much as one with thousands. ${moved(r, simple(s)).length} pages would change group.`;
      },
    },
    {
      title: "Split reach at the median",
      set: { chip: "median" },
      text: (s) => {
        const n = tally(run(s));
        return `Half the rated pages sit on each side. A manager gets four groups: ${n.keep} to keep, ${n.promote} to promote, ${n.fix} to fix and ${n.review} to review.`;
      },
    },
    {
      title: "Change the dates",
      set: { from: 68, to: 74 },
      text: (s) => {
        const r = run(s);
        return `In one week, 0.1% is only ${(r.total * 0.001).toFixed(1)} sessions, so the minimum of 10 takes over. Every threshold is worked out again, and ${moved(r, quarter).length} pages change group.`;
      },
    },
  ],
  breaks: [
    { id: "quiet", label: "One quiet Sunday", set: { from: 67, to: 67 } },
    { id: "viral", label: "One page goes viral", set: { chip: "bar", from: 68, to: 74, spike: VIRAL } },
  ],
  questions: [
    { q: "Why have a floor?", a: "So averages rest on stable samples. A page with six sessions can reach 100% by luck.", set: { useFloor: true, chip: "floor", from: 0, to: LAST, spike: null } },
    { q: "Why use the site’s own average?", a: "It compares each page with this site, not with an imported norm.", set: { chip: "bar", weighted: true, from: 0, to: LAST, spike: null } },
    { q: "Why work it out again for each date range?", a: "A threshold set for a quarter is wrong for a week. Here the floor falls from 46 sessions to 10.", set: { chip: "floor", from: 68, to: 74, spike: null } },
    { q: "Where does it fall short?", a: "Weighting by sessions lets one viral page move the bar for every other page.", set: { chip: "bar", from: 68, to: 74, spike: VIRAL } },
  ],
};
