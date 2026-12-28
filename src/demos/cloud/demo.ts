import { chip, count, esc, mark, patch } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, View } from "../lib/types.ts";
import { CRITERIA, ONCE, PLATFORMS, POINTS, points, score, tipping, type Result } from "./model.ts";

/** The most a criterion can count on the tape. The tape runs a little past it, so the last label fits. */
const MOST = 10;
const END = 10.7;
const SCALE = 5;
const THIRD = 3;
const EASE = 4;

export interface State extends BaseState {
  /** The criterion on the tape. */
  c: number;
  /** How many times each criterion counts. */
  w: number[];
  /** The rating whose reason is showing, as criterion and platform. */
  why: [number, number] | null;
  /** What a "Try to break it" button changed. */
  note: string;
}

const only = (changes: Record<number, number>, others = 1): number[] => ONCE.map((_, i) => changes[i] ?? others);
const initial: State = { step: 0, chip: "lead", ask: 0, c: SCALE, w: ONCE, why: null, note: "" };

export const times = (n: number): string => (n === 0 ? "not at all" : n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const lower = (c: number): string => CRITERIA[c].name.charAt(0).toLowerCase() + CRITERIA[c].name.slice(1);
const both = (names: string[]): string => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const leaders = (r: Result): string => both(r.lead.map((p) => PLATFORMS[p]));
const ranked = (r: Result): string =>
  PLATFORMS.map((name, p) => ({ name, t: r.totals[p] }))
    .sort((a, b) => b.t - a.t)
    .map((x) => `${x.name} ${x.t}`)
    .join(", ");

function say(s: State, r: Result): string {
  if (s.step === 1) return `Rate each platform ${mark("best")}, ${mark("adequate")} or ${mark("worst")} on seven criteria.`;
  if (s.step === 2) return `Give ${mark("2 points")} for best, ${mark("1 point")} for adequate and ${mark("none")} for worst. Recommend ${chip("lead", "Snowflake", s.chip)}.`;
  const it = chip("c", lower(s.c), s.chip);
  const n = s.w[s.c];
  if (r.empty) return `Leave out ${it} as well, and nothing is left to judge on.`;
  const end = r.lead.length > 1 ? `${chip("lead", leaders(r), s.chip)} are level.` : `recommend ${chip("lead", leaders(r), s.chip)}.`;
  return n ? `Count ${it} ${chip("n", times(n), s.chip)} and ${end}` : `Leave out ${it} and ${end}`;
}

function work(s: State, r: Result): string {
  if (s.step === 1) return "These are the report’s own words. Nothing is added up yet.";
  if (s.chip === "c" && s.step !== 2)
    return (
      `<label data-k="c">Criterion <select data-bind="c">${CRITERIA.map((x, i) => `<option value="${i}"${i === s.c ? " selected" : ""}>${x.name}</option>`).join("")}</select></label>` +
      `<span data-k="w">Or press its name in the table.</span>`
    );
  if (s.chip === "n" && s.step !== 2 && s.w[s.c]) return "The report gives no weights, so each criterion counts once until you change it.";
  const sum = r.lead.length === 1 ? PLATFORMS.map((_, p) => p).filter((p) => p === r.lead[0]) : [];
  const how = sum.length ? ` ${PLATFORMS[sum[0]]}: ${CRITERIA.flatMap((_, c) => (s.w[c] ? [s.w[c] === 1 ? String(points(c, sum[0])) : `${s.w[c]} × ${points(c, sum[0])}`] : [])).join(" + ")}.` : "";
  return `<span data-k="w">${ranked(r)}.${how}</span>`;
}

const TICKS: Tick[] = [];
for (let i = 0; i <= Math.floor(END * 4); i++) {
  const v = i / 4;
  TICKS.push(Number.isInteger(v) ? { at: v / END, size: "l", label: String(v) } : { at: v / END, size: v % 1 === 0.5 ? "m" : "s", thin: true });
}

function tape(s: State): Tape {
  const n = s.w[s.c];
  const tip = s.step === 1 || s.step === 2 ? null : tipping(s.w, s.c);
  const pins = tip && tip.at <= MOST ? `<span class="pin" data-k="tip" style="--at:${(tip.at / END).toFixed(4)}"><b>${PLATFORMS[tip.platform]}</b> draws level</span>` : "";
  return {
    ticks: TICKS,
    pins,
    handles: [{ key: "n", at: n / END, flag: n ? `Counts ${times(n)}` : "Left out", name: `How many times ${lower(s.c)} counts`, value: n, min: 0, max: END, step: 1 }],
  };
}

const WORD = { best: "Best", adequate: "Adequate", worst: "Worst" };
function sheet(s: State, r: Result): string {
  const scored = s.step !== 1;
  const head = `<thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Criterion</th>${PLATFORMS.map((p) => `<th role="columnheader" scope="col">${p}</th>`).join("")}${scored ? '<th role="columnheader" scope="col" class="n">Counts</th>' : ""}</tr></thead>`;
  const rows = CRITERIA.map((x, c) => {
    const picked = scored && s.step !== 2 && c === s.c;
    const name = scored
      ? `<button type="button" class="crit" data-set="${patch({ c, chip: "n", note: "" })}" aria-pressed="${picked}">${x.name}</button>`
      : `<span class="crit">${x.name}</span>`;
    const cells = x.ratings
      .map(([rating], p) => {
        const open = s.why?.[0] === c && s.why[1] === p;
        const bars = scored ? `<i class="pts" data-n="${POINTS[rating]}" aria-hidden="true"></i>` : "";
        return `<td role="cell" data-p="${PLATFORMS[p]}"><button type="button" class="rate rate--${rating}" data-set="${patch({ why: open ? null : [c, p] })}" aria-expanded="${open}" aria-label="${WORD[rating]}. ${open ? "Hide" : "Show"} the reason">${bars}${WORD[rating]}</button></td>`;
      })
      .join("");
    const n = scored ? `<td role="cell" class="n counts" data-p="Counts">${s.w[c] ? `× ${s.w[c]}` : "Left out"}</td>` : "";
    return `<tr role="row" data-k="c${c}" class="${s.w[c] ? "" : "out"}${picked ? " on" : ""}"><th role="rowheader" scope="row">${name}</th>${cells}${n}</tr>`;
  }).join("");
  const top = Math.max(1, ...r.totals);
  const foot = scored
    ? `<tfoot role="rowgroup"><tr role="row"><th role="rowheader" scope="row">Points</th>${r.totals
        .map((t, p) => `<td role="cell" data-p="${PLATFORMS[p]}" class="sum${r.lead.includes(p) && !r.empty ? " sum--lead" : ""}"><b>${t}</b><i style="width:${((100 * t) / top).toFixed(1)}%"></i></td>`)
        .join("")}<td role="cell"></td></tr></tfoot>`
    : "";
  return `<table class="matrix" role="table" data-k="matrix">${head}<tbody role="rowgroup">${rows}</tbody>${foot}</table>`;
}

function key(s: State): string {
  if (!s.why) return '<span class="screen-only">Press a rating to see the reason the report gives.</span>';
  const [c, p] = s.why;
  const [rating, reason] = CRITERIA[c].ratings[p];
  return `<span class="reason"><b>${PLATFORMS[p]}, ${rating} on ${lower(c)}.</b> ${esc(reason)}</span>`;
}

/** The report's own advice about the other two platforms. */
const ADVICE: Record<number, string> = {
  1: "The report points to Azure Synapse for a single-ecosystem approach, with the technical skill to run it.",
  2: "The report says the same in words: consider Amazon Redshift if data volumes grow sharply.",
};

function words(s: State, r: Result): { title: string; text: string[] } {
  if (r.empty) return { title: "Nothing left to judge on", text: ["Every criterion is left out. Pull the tape to bring one back."] };
  const title = r.lead.length > 1 ? `${leaders(r)} are level` : `${leaders(r)} leads by ${count(r.by, "point")}`;
  const text: string[] = s.note ? [s.note] : [];
  const tip = tipping(s.w, s.c);
  const once = score(s.w.map((w, i) => (i === s.c ? 1 : w)));
  const first = PLATFORMS[once.lead[0]];
  const it = lower(s.c);
  if (tip) text.push(`${CRITERIA[s.c].name} has to count ${Number.isInteger(tip.at) ? times(tip.at) : `more than ${times(Math.floor(tip.at))}`} before ${PLATFORMS[tip.platform]} draws level with ${first}.`);
  else if (once.lead.length === 1 && leaders(r) !== first) text.push(`Count ${it} even once and ${first} leads.`);
  else if (once.lead.length === 1) text.push(`However much ${it} counts, ${first} leads.`);
  const other = r.lead.find((p) => ADVICE[p]);
  if (other) text.push(ADVICE[other]);
  else if (!s.note) text.push("Pull the tape, or press another criterion in the table to put it on the tape.");
  return { title, text };
}

export const cloud: Demo<State> = {
  id: "cloud",
  initial,
  label: "From the report.",
  data: "The criteria, ratings and reasons are the report’s. The points and weights are added here, so you can test them.",
  view(s): View {
    const r = score(s.w);
    return { say: say(s, r), work: work(s, r), tape: tape(s), sheet: sheet(s, r), key: key(s), ...words(s, r) };
  },
  pull: (s, _handle, value) => ({ w: s.w.map((w, i) => (i === s.c ? Math.round(value) : w)), chip: s.chip === "c" ? "n" : s.chip, note: "" }),
  steps: [
    {
      title: "What the report found",
      set: {},
      text: () => "Snowflake is rated best on five of the seven, counting security, where all three are equal. Azure Synapse and Amazon Redshift each win one that Snowflake doesn’t.",
    },
    {
      title: "Turn ratings into points",
      set: {},
      text: (s) => `${ranked(score(s.w))}. The report compares in words, so the points are this page’s own.`,
    },
    {
      title: "Leave one out",
      set: { c: EASE, w: only({ [EASE]: 0 }) },
      text: (s) => `Without ease of setup, Snowflake still leads by ${score(s.w).by}. Leave out any other one, and it leads as well.`,
    },
    {
      title: "What would make it Redshift",
      set: { c: SCALE, w: only({ [SCALE]: 5 }) },
      text: () => "Scalability has to count five times. The report says the same in words: consider Amazon Redshift if data volumes grow sharply.",
    },
    {
      title: "What would make it Synapse",
      set: { c: THIRD, w: only({ [THIRD]: 8 }) },
      text: () => "Dashboards in Power BI and similar tools have to count eight times. The report points to Synapse for a single-ecosystem approach, with the skill to run it.",
    },
  ],
  breaks: [
    { id: "scale", label: "Only scale matters", set: { c: SCALE, w: only({ [SCALE]: 1 }, 0), note: "Everything except scalability is left out." } },
    { id: "microsoft", label: "Go all in on Microsoft", set: { c: THIRD, w: only({ 0: 0, [THIRD]: 3 }), note: "If the company is staying on Azure, the choice of cloud stops mattering and Power BI counts three times." } },
    { id: "three", label: "Leave out three", set: { c: 0, w: only({ 0: 0, 1: 0, 2: 0 }), note: "Flexibility, loading and built-in charts are left out." } },
  ],
  questions: [
    { q: "How sure are you?", a: "Leave out any two criteria and Snowflake still leads. It takes three to bring Redshift level.", set: { c: 0, w: only({ 0: 0, 1: 0, 2: 0 }), chip: "lead" } },
    { q: "When would you choose Redshift?", a: "When scale matters four times as much as anything else. At four they are level, and at five Redshift leads.", set: { c: SCALE, w: only({ [SCALE]: 4 }), chip: "lead" } },
    { q: "Who should set the weights?", a: "The people who will use the platform and pay for it. My job is to show them what each weight does to the answer.", set: { c: EASE, w: ONCE, chip: "n" } },
    { q: "What is missing?", a: "Query times and costs. The report measures neither, and I would want both before signing a contract.", set: { c: SCALE, w: ONCE, chip: "lead" } },
  ],
};
