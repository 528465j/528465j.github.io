import { chip, count, mark, num, pct } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { past, rings, scores } from "./chart.ts";
import { EVERY, FEW, GROUPS, LAST, SHOWN, STARTS, fair, made, report, stopAt, type Judged, type Which } from "./model.ts";

export interface State extends BaseState {
  /** Where the tape was pulled to, and the limit at the time. Change the limit and the tape goes to the first check that meets it. */
  at: number;
  asked: number;
  /** The share of points that must land inside a group, in percent. */
  limit: number;
  /** Which of the eight random starts. */
  start: number;
  which: Which;
  /** On when only a few points are scored. */
  few: number;
}

const LIMIT = 80;
const ours = (s: State): Judged[] => report("wasserstein", s.start, s.which, s.few);
const theirs = (s: State): Judged[] => report("plain", s.start, 0, s.few);
const BEST = stopAt(report("wasserstein", 1, 0), LIMIT)!;
const initial: State = { step: 0, chip: "step", ask: 0, at: BEST, asked: LIMIT, limit: LIMIT, start: 1, which: 0, few: 0 };

export const stepOf = (s: State): number => (s.asked === s.limit ? s.at : (stopAt(report("wasserstein", s.start, s.which), s.limit) ?? LAST));
const points = (s: State): number => (s.few ? FEW : SHOWN);

/** What a perfect copy scores with that few points, in the middle of many tries. The test tries them again. */
export const COPY = 5;

function say(s: State, step: number, w: Judged, p: Judged): string {
  const plain = `The plain GAN fills ${chip("plain", `${p.filled} of ${GROUPS}`, s.chip)} and scores ${mark(p.total.toFixed(1))}.`;
  if (s.which === 3) return `Copy four of the groups and leave out the rest. That fills ${chip("groups", `${w.filled} of ${GROUPS}`, s.chip)} and scores ${chip("score", w.total.toFixed(1), s.chip)}, a perfect match. ${plain}`;
  const which = ["The Wasserstein GAN", "Without its penalty, the Wasserstein GAN", "With 100 times the penalty, the Wasserstein GAN"][s.which];
  return `Stop after ${chip("step", `${num(step)} steps`, s.chip)}. ${which} fills ${chip("groups", `${w.filled} of ${GROUPS}`, s.chip)} groups and scores ${chip("score", w.total.toFixed(1), s.chip)}. ${plain}`;
}

function work(s: State, step: number, w: Judged, p: Judged): string {
  const line = (words: string): string => `<span data-k="w">${words}</span>`;
  const share = (c: Judged): string => `${num(c.inside * points(s))} of ${num(points(s))} points are inside a group. That is ${pct(c.inside, 0)}`;
  const sum = (c: Judged): string => `Distance between the averages, squared: ${c.gap.toFixed(1)}. Difference in spread: ${c.spread.toFixed(1)}. Together ${c.total.toFixed(1)}.`;
  if (s.chip === "groups") return line(`${share(w)}. A group is filled once it holds ${count(Math.ceil(fair(points(s))), "point")}, a fifth of its fair share.`);
  if (s.chip === "score") return line(`${sum(w).slice(0, -1)}, the Fréchet distance used in FID.`);
  if (s.chip === "plain") return line(`${share(p)}. ${sum(p)}`);
  const first = stopAt(ours(s), s.limit);
  if (first === null) return line(`${share(w)}. No check up to step ${num(LAST)} fills every group with ${s.limit}% inside.`);
  return line(`${share(w)}. ${step === first ? `Step ${num(first)} is the first check with every group filled and ${s.limit}% inside.` : `The first check with every group filled and ${s.limit}% inside is step ${num(first)}.`}`);
}

const ticks: Tick[] = Array.from({ length: LAST / EVERY + 1 }, (_, i) => {
  const v = i * EVERY;
  // On a phone, two of these labels next to each other would touch at the end of the tape.
  if (v % 1000 === 0) return { at: v / LAST, size: "l" as const, label: num(v), thin: v === 2000 ? ("label" as const) : false };
  return v % 500 === 0 ? { at: v / LAST, size: "m" as const, label: num(v), thin: "label" as const } : { at: v / LAST, size: "s" as const };
});

function tape(s: State, step: number, size: Size): Tape {
  const lift = size.present ? 88 : 104;
  return {
    ticks,
    lift,
    pins: scores(ours(s), theirs(s), step, size.track, lift),
    handles: [{ key: "step", at: step / LAST, flag: `Stop at ${num(step)}`, name: "Training steps", says: `Stop after ${num(step)} steps`, value: step, min: 0, max: LAST, step: EVERY }],
  };
}

function words(s: State, step: number, w: Judged, p: Judged): { title: string; text: string[] } {
  if (s.which === 3)
    return {
      title: "The score can be fooled",
      text: ["These points copy every second group exactly. The four they leave out don’t move the average or the spread, and that is all the score reads.", "So I’d report it with the count of groups."],
    };
  if (s.which === 1)
    return {
      title: "No penalty, no brakes",
      text: [`Nothing now stops the critic from getting steeper, and it throws the generator about. After ${num(LAST)} steps it scores ${ours(s).at(-1)!.total.toFixed(0)}, worse than before it started.`, "The penalty holds the critic’s slope near 1."],
    };
  if (s.which === 2)
    return { title: "Too much penalty fails too", text: [`At 100 times the penalty, this run never fills more than ${Math.max(...ours(s).map((c) => c.filled))} groups.`, "The penalty is a setting to tune, like the learning rate."] };
  if (s.few)
    return {
      title: "Too few points to judge by",
      text: [`Same model, same step, but its score is ${w.total.toFixed(1)}, not ${report("wasserstein", s.start, 0)[step / EVERY].total.toFixed(1)}. Even a perfect copy scores about ${COPY} with ${FEW} points.`, "So compare scores only when they come from the same number of images, and use plenty."],
    };
  const first = stopAt(ours(s), s.limit);
  const plain = p.filled === GROUPS ? `The plain GAN has filled all ${GROUPS} too, with ${pct(p.inside, 0)} inside.` : `The plain GAN fills ${p.filled ? p.filled : "none"}. It finds a group that fools its critic, makes only that, then moves on.`;
  if (first === null) return { title: `Not ${s.limit}% yet`, text: [`${num(LAST)} steps get this run to ${pct(ours(s).at(-1)!.inside, 0)} inside. Asking for ${s.limit}% means training for longer.`, plain] };
  if (step === first) return { title: `Good enough after ${num(first)} steps`, text: [`Every group is filled and ${pct(w.inside, 0)} of the points are inside one. You asked for ${s.limit}%.`, plain] };
  if (step < first) return { title: "Too early to stop", text: [`Only ${pct(w.inside, 0)} of the Wasserstein GAN’s points are inside a group.${w.total < 2 ? ` Its score is already ${w.total.toFixed(1)}, so the score alone would have let this through.` : ""}`, plain] };
  const was = ours(s)[first / EVERY].inside;
  return { title: w.inside > was ? "Better, and it costs more" : "More training, no better", text: [`Step ${num(first)} was enough for ${s.limit}%. Another ${num(step - first)} steps take it from ${pct(was, 0)} to ${pct(w.inside, 0)}.`, plain] };
}

const LIMITS = [50, 60, 70, 80, 90];
const pick = (name: string, value: number, list: [number, string][]): string =>
  `<select data-bind="${name}">${list.map(([v, label]) => `<option value="${v}"${v === value ? " selected" : ""}>${label}</option>`).join("")}</select>`;
const options = (s: State): string =>
  `<label data-k="limit">Points that must be inside ${pick("limit", s.limit, LIMITS.map((x) => [x, `${x}%`]))}</label>` +
  (s.which ? "" : `<label data-k="start">Random start ${pick("start", s.start, Array.from({ length: STARTS }, (_, i) => [i + 1, String(i + 1)]))}</label>`);

function table(s: State, step: number): string {
  const [a, b] = [ours(s), theirs(s)];
  const cells = (c: Judged): string => `<td class="n">${c.total.toFixed(1)}</td><td class="n">${c.filled}</td><td class="n">${pct(c.inside, 0)}</td>`;
  const name = s.which === 3 ? "Copy" : "Wasserstein";
  return (
    `<thead><tr><th scope="col">Steps</th>${[name, "Plain"].map((m) => `<th scope="col" class="n">${m}: score</th><th scope="col" class="n">Groups filled</th><th scope="col" class="n">Points inside</th>`).join("")}</tr></thead>` +
    `<tbody>${a.map((c, i) => `<tr${i * EVERY === step ? ' class="on"' : ""}><th scope="row">${num(i * EVERY)}</th>${cells(c)}${cells(b[i])}</tr>`).join("")}</tbody>`
  );
}

const plainly = { which: 0 as Which, few: 0, start: 1, limit: LIMIT, asked: LIMIT, at: BEST };
const first = report("wasserstein", 1, 0);
/** The check with the best score after the first, from start 1. */
const LOWEST = first.reduce((best, c, i) => (i && c.total < first[best].total ? i : best), 1);

export const demo: Demo<State> = {
  id: "wgan",
  initial,
  data: "A made-up ring of eight groups of points. Two small PyTorch models were trained to copy it, and this replays what they made. No faces are used.",
  tableName: "Every check",
  paper: 190,
  view(s, size) {
    const step = stepOf(s);
    const i = step / EVERY;
    const [w, p] = [ours(s)[i], theirs(s)[i]];
    const name = s.which === 3 ? "A copy of four groups" : s.which === 1 ? "No penalty" : s.which === 2 ? "100 times the penalty" : "Wasserstein GAN";
    const [points, others] = [made("wasserstein", s.start, s.which, s.few)[i], made("plain", s.start, 0, s.few)[i]];
    return {
      say: say(s, step, w, p),
      work: work(s, step, w, p),
      tape: tape(s, step, size),
      sheet: rings([{ name, points, judged: w }, { name: "Plain GAN", points: others, judged: p }], size),
      key: `<span><i class="k-l"></i>${name}</span><span><i class="k-l low"></i>Plain GAN</span><span><i class="k-ring"></i>Real group</span><span><i></i>Made point inside it</span><span><i class="k-low"></i>Outside${!size.present && (past(points) || past(others)) ? ", on the edge if past the frame" : ""}</span>`,
      opts: options(s),
      table: table(s, step),
      ...words(s, step, w, p),
    };
  },
  // Pulling the tape goes back to training, because a copy has no steps.
  pull: (s, _handle, value) => ({ at: EVERY * Math.round(value / EVERY), asked: s.limit, which: s.which === 3 ? 0 : s.which }),
  steps: [
    {
      title: "Eight groups, eight kinds of face",
      set: { ...plainly, at: 0, chip: "step" },
      text: () => "Each ring is a group of real points. Think of eight kinds of face. Both models start out knowing nothing. Each learns from its critic, a second network that compares the points it makes with real ones.",
    },
    {
      title: "The plain GAN finds a trick",
      set: { ...plainly, at: 750, chip: "plain" },
      text: (s) => `It learns that points from one or two groups will do, so it makes only those. When its critic catches on, it jumps to another. That is mode collapse: the same few faces again and again. It scores ${theirs(s)[stepOf(s) / EVERY].total.toFixed(1)}.`,
    },
    {
      title: "Now stop on the best score",
      set: { ...plainly, at: LOWEST * EVERY, chip: "score" },
      text: (s) => {
        const c = ours(s)[LOWEST];
        return `The Wasserstein GAN scores lowest at step ${num(LOWEST * EVERY)}: ${c.total.toFixed(1)}, as good as new real points. Yet only ${pct(c.inside, 0)} of its points are inside a group. The score compares averages and spreads. It can’t see where the points are.`;
      },
    },
    {
      title: "Say what good enough means",
      set: { ...plainly, chip: "step" },
      text: (s) => `So I don’t stop on the score. I stop once all ${GROUPS} groups are filled and ${s.limit}% of the points are inside one. That is step ${num(BEST)}. Another ${num(LAST - BEST)} steps would lift it from ${pct(first[BEST / EVERY].inside, 0)} to ${pct(first.at(-1)!.inside, 0)}.`,
    },
    {
      title: "Check it wasn’t luck",
      set: { ...plainly, start: 2, at: LAST, chip: "plain" },
      text: () => {
        const ends = (model: "plain" | "wasserstein"): number => Array.from({ length: STARTS }, (_, i) => report(model, i + 1, 0).at(-1)!.filled).filter((n) => n === GROUPS).length;
        return `Each model trained from ${STARTS} random starts. This is the second. After ${num(LAST)} steps the Wasserstein GAN has all ${GROUPS} groups from ${ends("wasserstein") === STARTS ? "every start" : `${ends("wasserstein")} of ${STARTS}`}. The plain GAN has them from only ${ends("plain") === 1 ? "one" : ends("plain")}.`;
      },
    },
  ],
  breaks: [
    { id: "copy", label: "Fool the score", set: { which: 3, chip: "score" } },
    { id: "few", label: "Score 20 points", set: { few: 1, chip: "score" } },
    { id: "loose", label: "Drop the penalty", set: { which: 1, at: LAST, chip: "score" } },
  ],
  questions: [
    { q: "What does the penalty do?", a: "A critic that gets too steep throws the generator about. The penalty checks its slope at random points between real and made ones and pushes it towards 1. This run has no penalty, and it ends further off than it started.", set: { ...plainly, which: 1, at: LAST, chip: "score" } },
    { q: "How do you choose its size?", a: "By testing. The paper used 10 throughout, but here 10 fails, as this run shows. The authors’ own small example uses 0.1, and with that all eight starts work.", set: { ...plainly, which: 2, at: LAST, chip: "groups" } },
    { q: "Is it a fair comparison?", a: "Same networks, data, learning rate and random starts. But the Wasserstein critic trains five times for each generator step, so a step takes more than three times as long. I also didn’t tune the plain GAN, and tuning could help it.", set: { ...plainly, chip: "plain" } },
    { q: "What does FID miss?", a: "It compares averages and spreads, not images. This copy leaves out half the groups and still scores zero. FID also runs high when there are few images. So I’d score the same number each time, and add precision and recall: are the images good, and is every kind there?", set: { ...plainly, which: 3, chip: "score" } },
  ],
};
