import { chip, count, esc, num, patch } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { FIXES, MONTHS, SAMPLE, TWICE, byLooks, change, clean, total, type Fix, type Row, type Totals } from "./model.ts";

const ALL = FIXES.length;
/** The tape runs a little past the last fix, so its name fits. */
const END = ALL + 0.6;
const [COPIES, CENTS, DATES, REFUNDS, TESTERS] = [0, 1, 2, 3, 4];
const [MAY, JUNE] = [4, 5];

export interface State extends BaseState {
  /** How many fixes have run, counted along the tape. */
  n: number;
  /** Fixes left out, one bit for each. */
  off: number;
  /** 1 runs the fixes from last to first. */
  back: number;
  /** 1 loads June's file a second time. */
  twice: number;
}

const initial: State = { step: 0, chip: "now", ask: 0, n: 3, off: 0, back: 0, twice: 0 };

export const rowsFor = (s: State): Row[] => (s.twice ? TWICE : SAMPLE.rows);
const order = (s: State): Fix[] => (s.back ? [...FIXES].reverse() : FIXES);
const isOff = (s: State, f: Fix): boolean => (s.off & (1 << FIXES.indexOf(f))) > 0;
/** The fixes that have run by a point on the tape. */
export const fixesOn = (s: State, n = s.n): Fix[] => order(s).slice(0, n).filter((f) => !isOff(s, f));

/** Three thousand rows are quick to clean, but six points on a line at every move are not. */
const seen = new Map<string, Totals>();
function result(s: State, n = s.n): Totals {
  const fixes = fixesOn(s, n);
  const key = `${s.twice} ${fixes.map((f) => FIXES.indexOf(f)).sort().join("")}`;
  if (!seen.has(key)) seen.set(key, total(clean(rowsFor(s), fixes)));
  return seen.get(key)!;
}

const money = (x: number): string => `$${num(x)}`;
const signed = (x: number): string => `${x < 0 ? "−" : "+"}${Math.abs(Math.round(x))}%`;
const against = (x: number): string => (Math.round(x) ? `${Math.abs(Math.round(x))}% ${x > 0 ? "up" : "down"}` : "level");
const on = (x: number): string => (Math.round(x) ? "on" : "with");
const listed = (names: string[]): string => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

function say(s: State, now: Totals, raw: Totals): string {
  const was = chip("raw", against(change(raw)), s.chip);
  if (s.n === 0) return `The raw rows say June is ${was} ${on(change(raw))} May. ${chip("fixes", "Five things", s.chip)} are wrong with them.`;
  const done = fixesOn(s).length;
  return `${done === ALL ? "With" : "After"} ${chip("fixes", done === ALL ? "all 5 fixes" : `${done} of 5 fixes`, s.chip)}, June is ${chip("now", against(change(now)), s.chip)} ${on(change(now))} May. The raw rows say ${was}.`;
}

function work(s: State, now: Totals, raw: Totals): string {
  const line = (words: string): string => `<span data-k="w">${words}</span>`;
  const sum = (t: Totals): string => `(${money(t.all[JUNE])} − ${money(t.all[MAY])}) ÷ ${money(t.all[MAY])} = ${change(t) < 0 ? "−" : ""}${Math.abs(change(t)).toFixed(1)}%`;
  if (s.chip === "raw" || (s.n === 0 && s.chip === "now")) return line(`Raw: ${sum(raw)}.`);
  if (s.chip === "fixes") {
    const done = fixesOn(s).map((f) => f.name.toLowerCase());
    const left = FIXES.filter((f) => !fixesOn(s).includes(f)).map((f) => f.name.toLowerCase());
    return line(`${done.length ? `Fixed: ${listed(done)}.` : ""} ${left.length ? `Not fixed: ${listed(left)}.` : ""}`.trim());
  }
  return line(`June against May: ${sum(now)}.`);
}

const ticks = (s: State): Tick[] => [{ at: 0, size: "l", label: "Raw" }, ...order(s).map((f, k): Tick => ({ at: (k + 1) / END, size: "l", label: f.name, off: isOff(s, f) }))];

/** June against May after each fix, above the place on the tape where that fix runs. */
function path(s: State, size: Size, lift: number): string {
  const points = Array.from({ length: ALL + 1 }, (_, n) => change(result(s, n)));
  const [hi, lo] = [Math.max(0, ...points), Math.min(0, ...points)];
  const [head, foot] = [32, 28];
  const y = (v: number): number => head + ((hi - v) / (hi - lo || 1)) * (lift - head - foot);
  const x = (n: number): number => (n / END) * size.track;
  const line = (from: number, to: number, cls: string): string =>
    to > from ? `<polyline class="${cls}" points="${points.slice(from, to + 1).map((v, i) => `${x(from + i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}"/>` : "";
  const spots = points
    .map((v, n) => {
      const cls = `${n <= s.n ? " done" : ""}${n === s.n ? " here" : ""}`;
      return `<span class="spot${cls}" data-k="s${n}" style="left:${((100 * n) / END).toFixed(3)}%;top:${y(v).toFixed(1)}px"><i></i><b>${signed(v)}</b></span>`;
    })
    .join("");
  const told = points.map((v, n) => `${n ? order(s)[n - 1].name : "Raw"}: ${signed(v)}`).join(". ");
  return (
    `<div class="path-up" data-k="path" role="img" aria-label="June against May after each fix. ${told}.">` +
    // Near the left end, the words step clear of the red line.
    `<div class="level" data-k="level" style="top:${y(0).toFixed(1)}px"><span${s.n < 2 ? ` style="left:calc(${((100 * s.n) / END).toFixed(3)}% + 9px)"` : ""}>Level with May</span></div>` +
    `<svg data-k="line" viewBox="0 0 ${size.track} ${lift}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${line(s.n, ALL, "later")}${line(0, s.n, "done")}</svg>${spots}</div>`
  );
}

function tape(s: State, size: Size): Tape {
  const lift = size.present ? 104 : 126;
  return {
    ticks: ticks(s),
    wordy: true,
    pins: path(s, size, lift),
    lift,
    handles: [{ key: "n", at: s.n / END, flag: s.n ? `${fixesOn(s).length} of 5 fixes` : "Raw rows", name: "Fixes applied", value: s.n, min: 0, max: END }],
  };
}

/** Six months, with the raw rows as an outline. The last column holds money whose date, as read, falls in no month or in one still to come. */
function chart(s: State, now: Totals, raw: Totals, size: Size): string {
  const { w, h, text: t } = size;
  const narrow = w < 520;
  const gap = narrow ? 8 : w * 0.035;
  const wide = (w - 6 * gap) / 7;
  const [head, foot] = [1.7 * t, 1.9 * t];
  const base = h - foot;
  const top = Math.max(...raw.all, ...now.all, raw.lost);
  const y = (v: number): number => base - ((base - head) * Math.max(0, v)) / top;
  const px = (v: number): string => v.toFixed(1);
  const short = (v: number): string => (narrow ? `$${(v / 1000).toFixed(1)}k` : money(v));
  const column = (i: number, label: string, was: number, is: number, us: number): string => {
    const x = i * (wide + gap);
    const others = is - us;
    const [a, b] = [px(x), px(x + wide)];
    const fell = y(is) - y(was);
    // Where the raw rows said more, their outline stands above the bar. Where they said less, a line crosses it.
    const outline = Math.abs(fell) < 1 ? "" : fell > 0 ? `<path class="raw" d="M${a} ${px(y(is))}V${px(y(was))}H${b}V${px(y(is))}"/>` : `<path class="raw in" d="M${a} ${px(y(was))}H${b}"/>`;
    // The figure belongs to the bar, so it sits inside the outline when there is room.
    const over = fell > 0 && fell < 1.7 * t ? y(was) : y(is);
    return (
      `<g data-k="m${i}"><rect class="now" x="${a}" y="${px(y(others))}" width="${px(wide)}" height="${px(base - y(others))}"/>` +
      `<rect class="us" x="${a}" y="${px(y(is))}" width="${px(wide)}" height="${px(y(others) - y(is))}"/>${outline}` +
      `<text class="tl" x="${px(x + wide / 2)}" y="${px(over - 0.5 * t)}" text-anchor="middle">${is || i < 6 ? short(is) : "None"}</text>` +
      `<text class="ax" x="${px(x + wide / 2)}" y="${px(h - 0.35 * t)}" text-anchor="middle">${label}</text></g>`
    );
  };
  const months = MONTHS.map((m, i) => column(i, wide < 6 * t ? m.slice(0, 3) : m, raw.all[i], now.all[i], now.us[i])).join("");
  const may = px(y(now.all[MAY]));
  const told = `Revenue by month. ${MONTHS.map((m, i) => `${m} ${money(now.all[i])}, raw ${money(raw.all[i])}`).join(". ")}. Outside these months: ${money(now.lost)}, raw ${money(raw.lost)}.`;
  return (
    `<svg data-chart data-k="chart" class="months" viewBox="0 0 ${w} ${h}" role="img" aria-label="${told}"><line class="th" data-k="may" x1="${px(MAY * (wide + gap))}" x2="${px(JUNE * (wide + gap) + wide)}" y1="${may}" y2="${may}"/>` +
    `${months}${column(6, "Outside", raw.lost, now.lost, now.lost)}</svg>`
  );
}

const KEY =
  '<span><i class="k-o"></i>Raw rows</span><span><i class="k-a"></i>Web and app, fixed so far</span><span><i class="k-p"></i>US store, fixed so far</span><span><i class="k-m"></i>May’s level</span>';

// Counted once, for the words.
const raw = clean(SAMPLE.rows, []);
const us = raw.filter((x) => x.store === "us");
const misread = us.filter((x) => x.month !== +x.day.slice(0, 2));
const nowhere = misread.filter((x) => x.month > 6);
const FACTS = {
  copies: SAMPLE.rows.length - FIXES[COPIES].run(raw).length,
  cents: raw.filter((x) => Math.abs(x.amount) > 79).length,
  refunds: raw.filter((x) => x.kind === "refund").length,
  testers: raw.length - FIXES[TESTERS].run(raw).length,
  alike: FIXES[COPIES].run(raw).length - byLooks.run(raw).length,
};
/** What was wrong, and how the rule finds it. */
const ABOUT: { title: string; text: string }[] = [];
ABOUT[COPIES] = { title: "Rows loaded twice", text: `The load on 2 June failed and ran again, so ${FACTS.copies} rows came in twice. A copy keeps its order number, and that is how the fix finds it.` };
ABOUT[CENTS] = { title: "Dollars that were cents", text: `${FACTS.cents} amounts from the app were saved in cents, so a $4 add-on counted as $400. Nothing on the price list is above $79, so anything larger is in cents.` };
ABOUT[DATES] = {
  title: "The month came first",
  text: `The US store writes 06/25 for 25 June. Read day first, ${nowhere.length} of its ${us.length} rows fell outside January to June, and ${misread.length - nowhere.length} more fell in the wrong month.`,
};
ABOUT[REFUNDS] = { title: "Refunds counted as sales", text: `${FACTS.refunds} refunds were saved as positive amounts, so each one added to revenue instead of taking away.` };
ABOUT[TESTERS] = { title: "Orders from testers", text: `${FACTS.testers} orders came from people testing a release. The rows are real, but nobody was paying.` };

function words(s: State, now: Totals): { title: string; text: string[] } {
  if (s.twice) {
    const more = TWICE.length - SAMPLE.rows.length;
    const fixed = fixesOn(s).includes(FIXES[COPIES]);
    return { title: "June, loaded twice", text: [`${num(more)} more rows came in, all with order numbers already seen.`, fixed ? "The first fix drops every one of them, so the months after it are the same as before." : "Until the first fix runs, June counts double."] };
  }
  if (s.back) return { title: "Last fix first", text: ["The points in between change, and the end doesn’t.", "One rule needed care. A refund of −$400 isn’t above $79, so the cents fix looks at the size of the amount and ignores the sign."] };
  const skipped = order(s).slice(0, s.n).filter((f) => isOff(s, f));
  if (skipped.length) {
    const full = total(clean(SAMPLE.rows, order(s).slice(0, s.n)));
    return {
      title: `${listed(skipped.map((f) => f.name))} left out`,
      text: [`June reads ${against(change(now))} ${on(change(now))} May. With ${skipped.length === 1 ? "that fix" : "those fixes"} back in, it is ${against(change(full))}.`, ...(skipped.includes(FIXES[DATES]) ? [`${money(now.lost)} still sits outside January to June.`] : [])],
    };
  }
  if (s.n === 0) return { title: "Straight from the export", text: [`${num(SAMPLE.rows.length)} rows, loaded as they came. June looks like the best month so far.`, "Pull the tape to fix one fault at a time."] };
  const about = ABOUT[FIXES.indexOf(order(s)[s.n - 1])];
  return { title: about.title, text: [about.text] };
}

function options(s: State): string {
  const button = (f: Fix, i: number): string => `<button type="button" class="tick" data-k="f${i}" aria-pressed="${!isOff(s, f)}" data-set="${patch({ off: s.off ^ (1 << i), n: s.n || ALL, step: 0 })}">${f.name}</button>`;
  return `<span data-k="l">Fixes to use</span>${FIXES.map(button).join("")}`;
}

function table(now: Totals, was: Totals): string {
  const row = (name: string, a: number, b: number, c: number): string => `<tr><th scope="row">${esc(name)}</th><td class="n">${money(a)}</td><td class="n">${money(b)}</td><td class="n">${money(c)}</td></tr>`;
  return (
    `<thead><tr><th scope="col">Month</th><th scope="col" class="n">Raw rows</th><th scope="col" class="n">Fixed so far</th><th scope="col" class="n">US store, fixed so far</th></tr></thead>` +
    `<tbody>${MONTHS.map((m, i) => row(m, was.all[i], now.all[i], now.us[i])).join("")}${row("Outside January to June", was.lost, now.lost, now.lost)}</tbody>`
  );
}

const plain = { off: 0, back: 0, twice: 0 };
export const demo: Demo<State> = {
  id: "sql",
  initial,
  data: "A made-up app with three stores, and five faults planted in its orders for January to June 2026.",
  tableName: "Every month, raw and fixed",
  view(s, size) {
    const [now, was] = [result(s), result(s, 0)];
    return { say: say(s, now, was), work: work(s, now, was), tape: tape(s, size), sheet: chart(s, now, was, size), key: KEY, opts: options(s), table: table(now, was), ...words(s, now) };
  },
  pull: (_s, _handle, value) => ({ n: Math.min(ALL, Math.max(0, Math.round(value))) }),
  paper: 200,
  steps: [
    {
      title: "What the raw rows say",
      set: { n: 0, chip: "raw" },
      text: () => `June looks like the best month so far, ${against(change(total(raw)))} on May. Five things are wrong with the rows behind it.`,
    },
    {
      title: "Copies and cents",
      set: { n: 2 },
      text: () => `${FACTS.copies} rows were loaded twice, and ${FACTS.cents} amounts were saved in cents. Both faults fell in June, so both made June look better.`,
    },
    {
      title: "The fix that turns it",
      set: { n: 3 },
      text: () => `The US store writes the month first. Read day first, ${nowhere.length} of its ${us.length} rows fell outside January to June. Put back, they turn June from a rise into a fall.`,
    },
    {
      title: "Money that wasn’t coming in",
      set: { n: 5 },
      text: () => `Refunds were counted as sales, and testers as customers. With all five fixes in, June is ${against(change(total(clean(SAMPLE.rows, FIXES))))} on May.`,
    },
    {
      title: "Now ask why",
      set: { n: 5, chip: "raw" },
      text: () => {
        const t = total(clean(SAMPLE.rows, FIXES));
        const others = (i: number): number => t.all[i] - t.us[i];
        return `All of the fall is in the US store: ${money(t.us[MAY])} in May, ${money(t.us[JUNE])} in June. Web and app grew ${Math.round(100 * (others(JUNE) / others(MAY) - 1))}%. The raw rows hid it, because most US orders had landed outside these months.`;
      },
    },
  ],
  breaks: [
    { id: "again", label: "Load June twice", set: { n: 1, twice: 1 } },
    { id: "back", label: "Fix them backwards", set: { n: 5, back: 1 } },
    { id: "skip", label: "Skip the dates", set: { n: 5, off: 1 << DATES } },
  ],
  questions: [
    { q: "How do you know a row is a copy?", a: `It carries an order number that has already been seen. Matching on customer, day and amount would also drop ${FACTS.alike} real orders, because some people do buy the same thing twice in a day.`, set: { ...plain, n: 1, chip: "now" } },
    { q: "How do you know the cleaning didn’t remove real sales?", a: "Rows kept plus rows dropped must equal rows loaded, and each dropped row has one reason. This data is made up, so the checks can also compare every month with what really happened.", set: { ...plain, n: 5, chip: "fixes" } },
    { q: "Why fix the dates in SQL, and not at the source?", a: "Both. The query makes this month’s report right today. The store’s export should then change to year, month, day, and the fix stays in place for the old files.", set: { ...plain, n: 3, chip: "now" } },
    { q: "Where does it fall short?", a: "Each fix answers a fault that someone has already found, so a new one could get through. The last check looks at the result instead: every amount is on the price list, and every month has happened. A flag on any month that moves more than usual would come next.", set: { ...plain, n: 5, chip: "now" } },
  ],
};
/** The counts behind the words, for the tests. */
export const facts = { ...FACTS, us: us.length, nowhere: nowhere.length, misread: misread.length };
