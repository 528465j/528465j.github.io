import { chip, count, num, pct } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { piles } from "./chart.ts";
import { SETS, accuracy, auc, cheapest, cost, every, f1, precision, recall, type Tally, type Which } from "./model.ts";

export interface State extends BaseState {
  /** Where the tape was pulled to, and what a miss counted as at the time. Change what a miss counts as and the line goes to the cheapest cut-off. */
  cut: number;
  at: number;
  /** How many needless checks are as bad as one missed melanoma. */
  miss: number;
  which: Which;
}

const MISS = 20;
const BEST = cheapest(SETS[0], MISS);
const initial: State = { step: 0, chip: "cut", ask: 0, cut: BEST, at: MISS, miss: MISS, which: 0 };

const cutOf = (s: State): number => (s.at === s.miss ? s.cut : cheapest(SETS[s.which], s.miss));
const at = (which: Which, cut: number): Tally => every(SETS[which])[cut - 1];
const flagged = (t: Tally): number => t.found + t.needless;
const total = (t: Tally): number => flagged(t) + t.missed + t.clear;
const nobody = (t: Tally): number => (t.needless + t.clear) / total(t);
const checks = (n: number): string => count(n, "needless check");

/** The miss costs, in whole checks, that all pick the same cut-off as this one does. */
function steady(miss: number): [number, number] {
  const same = Array.from({ length: 200 }, (_, i) => i + 1).filter((m) => cheapest(SETS[0], m) === cheapest(SETS[0], miss));
  return [Math.min(...same), Math.max(...same)];
}

function say(s: State, cut: number, t: Tally): string {
  const all = t.found + t.missed;
  const found = chip("found", `${t.found} of ${all}`, s.chip);
  if (!flagged(t)) return `Flag nobody, and you’re still right ${chip("right", pct(accuracy(t)), s.chip)} of the time. You also find ${found} melanomas.`;
  return `Flag every image that scores ${chip("cut", `${cut}% or more`, s.chip)}. That finds ${found} melanomas, for ${chip("needless", checks(t.needless), s.chip)}.`;
}

function work(s: State, cut: number, t: Tally): string {
  const line = (words: string): string => `<span data-k="w">${words}</span>`;
  const list = SETS[s.which];
  if (s.chip === "found") {
    const low = list.filter((x) => x.melanoma && x.score < cut).map((x) => x.score).sort((a, b) => a - b);
    const miss = low.length > 1 ? ` The ${low.length} it misses score ${low[0]}% to ${low.at(-1)}%.` : low.length ? ` The one it misses scores ${low[0]}%.` : " It misses none.";
    return line(`${t.found} ÷ ${t.found + t.missed} = ${pct(recall(t), 0)} of melanomas found. That is recall.${t.found ? miss : ""}`);
  }
  if (s.chip === "needless" && flagged(t)) return line(`${num(flagged(t))} flagged − ${t.found} melanomas = ${num(t.needless)}. So ${pct(precision(t)!, 0)} of the flags are right. That is precision.`);
  if (s.chip === "right") return line(`(${t.found} found + ${num(t.clear)} harmless left alone) ÷ ${num(total(t))} = ${pct(accuracy(t))}. That is accuracy.`);
  const best = cheapest(list, s.miss);
  const low = cost(at(s.which, best), s.miss);
  const end = cost(t, s.miss) === low ? "No cut-off costs less." : `The lowest is ${num(low)}, at ${best}%.`;
  return line(`${t.missed} missed × ${s.miss} + ${num(t.needless)} needless = ${num(cost(t, s.miss))}. ${end}`);
}

const ticks: Tick[] = Array.from({ length: 51 }, (_, i) => {
  const v = 2 * i;
  if (v % 50 === 0) return { at: v / 100, size: "l" as const, label: `${v}%` };
  return v % 10 === 0 ? { at: v / 100, size: "m" as const, label: String(v) } : { at: v / 100, size: "s" as const, thin: true };
});

/** Every melanoma at its own score: filled at or above the cut-off, open below it. */
function beads(s: State, cut: number, size: Size): { html: string; lift: number } {
  const list = SETS[s.which].filter((x) => x.melanoma).sort((a, b) => a.score - b.score);
  const narrow = size.track < 700;
  const bead = narrow ? 10 : size.present && size.track < 1700 ? 11 : 14;
  const ends: number[] = [];
  let html = "";
  for (const x of list) {
    // A phone has 3 pixels for each point, so beads close together share a column there.
    const at = narrow ? (4 * Math.floor(x.score / 4) + 2) / 100 : x.score / 100;
    const px = at * size.track;
    let lane = ends.findIndex((end) => end <= px - bead / 2 - 1);
    if (lane < 0) lane = ends.length;
    ends[lane] = px + bead / 2 + 1;
    html += `<span class="heap heap--s${x.score >= cut ? " heap--on" : ""}" data-k="b${x.id}" style="--at:${at.toFixed(2)}"><i style="--lane:${lane}"></i></span>`;
  }
  return { html: `<div data-k="beads" style="--bead:${bead}px">${html}</div>`, lift: (bead + 1.5) * ends.length + 5 };
}

function tape(s: State, cut: number, size: Size): Tape {
  const { html, lift } = beads(s, cut, size);
  return { ticks, pins: html, lift, handles: [{ key: "cut", at: cut / 100, flag: `Flag from ${cut}%`, name: "Cut-off, in percent", value: cut, min: 0, max: 100 }] };
}

function meters(t: Tally, which: Which): string {
  const p = precision(t);
  const list: [string, string, string][] = [
    ["Accuracy", pct(accuracy(t)), `Flag nobody: ${pct(nobody(t))}`],
    ["Precision", p === null ? "None" : pct(p, 0), p === null ? "Nothing was flagged" : "Of flags are right"],
    ["Recall", pct(recall(t), 0), "Of melanomas found"],
    ["F1", f1(t).toFixed(2), "Both in one number"],
    ["AUC", auc(SETS[which]).toFixed(2), "Same at any cut-off"],
  ];
  return `<dl class="meters">${list.map(([name, value, note]) => `<div data-k="m-${name}"><dt>${name}</dt><dd><b>${value}</b><small>${note}</small></dd></div>`).join("")}</dl>`;
}

function words(s: State, cut: number, t: Tally): { title: string; text: string[] } {
  const was = at(0, cut);
  if (s.which === 1)
    return {
      title: "More false alarms, same model",
      text: [
        `It still finds ${t.found} in ${t.found + t.missed}. But when only ${t.found + t.missed} images in ${num(total(t))} are melanoma, ${flagged(t) ? pct(precision(t)!, 0) : "none"} of its flags are right, down from ${flagged(was) ? pct(precision(was)!, 0) : "none"}.`,
        "So a cut-off chosen in one clinic has to be checked again in the next.",
      ],
    };
  if (s.which === 2)
    return {
      title: "A quiet failure",
      text: [
        `The new camera makes every score a little lower. The same cut-off now finds ${t.found} melanomas, not ${was.found}.`,
        `No alarm goes off. I’d watch the share it flags: ${pct(flagged(t) / total(t), 0)} now, ${pct(flagged(was) / total(was), 0)} before.`,
      ],
    };
  if (s.which === 3)
    return {
      title: "Accuracy can’t spot a guess",
      text: [
        `These are the same scores, handed out without looking. AUC is ${auc(SETS[3]).toFixed(2)}, the same as a coin toss.`,
        `Flag from 50% and it’s ${pct(accuracy(at(3, 50)))} accurate, which sounds good. It finds ${at(3, 50).found} of 40.`,
      ],
    };
  const best = cheapest(SETS[0], s.miss);
  const b = at(0, best);
  if (cut > best)
    return {
      title: "Fewer checks, more misses",
      text: [`Against ${best}%, this cut-off saves ${checks(b.needless - t.needless)} and misses ${count(t.missed - b.missed, "more melanoma", "more melanomas")}.`, `Accuracy is ${pct(accuracy(t))}, ${accuracy(t) > accuracy(b) ? "which looks better" : "no better"} than ${pct(accuracy(b))}. It isn’t the number to steer by.`],
    };
  if (cut < best) return { title: "More found, more checks", text: [`Against ${best}%, this cut-off finds ${count(t.found - b.found, "more melanoma", "more melanomas")} and adds ${checks(t.needless - b.needless)}.`, `That pays off only if a miss is worse than ${s.miss} needless checks.`] };
  const [lo, hi] = steady(s.miss);
  return {
    title: "What a miss costs sets the line",
    text: [
      `Here, one missed melanoma is as bad as ${s.miss} needless checks. That makes ${best}% the cheapest cut-off.`,
      hi < 200 ? `The ${s.miss} is a choice for clinicians. Any number from ${lo} to ${hi} gives the same line.` : `The ${s.miss} is a choice for clinicians. Anything over ${lo} gives the same line.`,
    ],
  };
}

const COSTS = [5, 10, 20, 50, 100];
const options = (s: State): string =>
  `<label data-k="miss">One miss is as bad as <select data-bind="miss">${COSTS.map((c) => `<option value="${c}"${c === s.miss ? " selected" : ""}>${c} checks</option>`).join("")}</select></label>`;

function table(s: State, cut: number): string {
  const cuts = [...new Set([10, 20, 30, 40, 50, 60, 70, 80, 90, cut])].sort((a, b) => a - b);
  const row = (c: number): string => {
    const t = at(s.which, c);
    const p = precision(t);
    return `<tr${c === cut ? ' class="on"' : ""}><th scope="row">${c}%</th><td class="n">${t.found}</td><td class="n">${t.missed}</td><td class="n">${num(t.needless)}</td><td class="n">${pct(accuracy(t))}</td><td class="n">${p === null ? "" : pct(p, 0)}</td><td class="n">${pct(recall(t), 0)}</td><td class="n">${f1(t).toFixed(2)}</td></tr>`;
  };
  return `<thead><tr><th scope="col">Cut-off</th><th scope="col" class="n">Found</th><th scope="col" class="n">Missed</th><th scope="col" class="n">Needless checks</th><th scope="col" class="n">Accuracy</th><th scope="col" class="n">Precision</th><th scope="col" class="n">Recall</th><th scope="col" class="n">F1</th></tr></thead><tbody>${cuts.map(row).join("")}</tbody>`;
}

const KEY = '<span><i></i>Melanoma</span><span><i class="k-low"></i>Harmless</span><span>Above the tape: every melanoma, at its score</span>';
const plain = { which: 0 as Which, miss: MISS, at: MISS, cut: BEST };

export const demo: Demo<State> = {
  id: "melanoma",
  initial,
  data: "1,000 made-up images, 40 of them melanoma, each with a score from a made-up model. No patient’s data is used.",
  tableName: "What each cut-off does",
  paper: 170,
  view(s, size) {
    const cut = cutOf(s);
    const t = at(s.which, cut);
    return { say: say(s, cut, t), work: work(s, cut, t), tape: tape(s, cut, size), sheet: piles(t, size) + meters(t, s.which), key: KEY, opts: options(s), table: table(s, cut), ...words(s, cut, t) };
  },
  pull: (s, _handle, value) => ({ cut: Math.max(1, value), at: s.miss }),
  steps: [
    {
      title: "96% accurate, and no use",
      set: { cut: 100, chip: "right" },
      text: (s) => {
        const t = at(0, cutOf(s));
        return `Only ${t.missed} of these ${num(total(t))} images are melanoma. Flag nobody, and you’re right ${num(t.clear)} times. So when a disease is rare, I never read accuracy alone.`;
      },
    },
    {
      title: "Halfway isn’t a safe default",
      set: { cut: 50, chip: "found" },
      text: (s) => {
        const t = at(0, cutOf(s));
        return `A cut-off of 50% finds ${t.found} and misses ${t.missed}. Accuracy is ${pct(accuracy(t))}, the same as flagging nobody, so it can’t show that this model does anything.`;
      },
    },
    {
      title: "Say what a miss costs",
      set: { ...plain, chip: "cut" },
      text: (s) => {
        const t = at(0, cutOf(s));
        return `Say one missed melanoma is as bad as ${s.miss} needless checks. The total is lowest at ${cutOf(s)}%, which finds ${t.found - at(0, 50).found} more than 50% did.`;
      },
    },
    {
      title: "More caution moves the line",
      set: { ...plain, miss: 50, chip: "needless" },
      text: (s) => {
        const [t, b] = [at(0, cutOf(s)), at(0, BEST)];
        return `Count a miss as ${s.miss} checks, and the line drops to ${cutOf(s)}%. It finds ${t.found - b.found} more melanomas and adds ${checks(t.needless - b.needless)}. Clinicians choose that number. My job is to show what it does.`;
      },
    },
    {
      title: "Check it where melanoma is rarer",
      set: { ...plain, which: 1, chip: "needless" },
      text: (s) => {
        const t = at(1, cutOf(s));
        return `Same model, same cut-off, but ${t.found + t.missed} melanomas in ${num(total(t))} instead of 40. It still finds ${t.found}, yet only ${pct(precision(t)!, 0)} of its flags are right. Before, it was ${pct(precision(at(0, BEST))!, 0)}.`;
      },
    },
  ],
  breaks: [
    { id: "rarer", label: "Make melanoma rarer", set: { which: 1, chip: "needless" } },
    { id: "camera", label: "Change the camera", set: { which: 2, chip: "found" } },
    { id: "guess", label: "Guess instead", set: { which: 3, chip: "found" } },
  ],
  questions: [
    { q: "Why count a miss as 20 checks?", a: `It’s a judgement, so I check how much it matters. Any number from ${steady(MISS).join(" to ")} picks the same cut-off here, ${BEST}%. If clinicians can’t agree on 20, they may still agree on the line.`, set: { ...plain, chip: "cut" } },
    { q: "What does AUC add?", a: `Take one melanoma and one harmless image. AUC is how often the melanoma scores higher: ${pct(auc(SETS[0]), 0)} of the time here. It compares models, because no cut-off is involved. It can’t tell you where to put the line.`, set: { ...plain, chip: "found" } },
    { q: "How do you know what the model looks at?", a: "Grad-CAM shades the parts of an image that raised its score. If it lights up a ruler or a hair instead of the mole, the score is right for the wrong reason. This demo has scores only, so there is nothing to shade.", set: { ...plain, chip: "found" } },
    { q: "Would you trust this in a clinic?", a: "Not from one test. I’d want new patients, with nobody in both training and test sets, and other cameras and skin tones. Then I’d watch the share it flags, because a new camera can lower every score without an error.", set: { ...plain, which: 2, chip: "found" } },
  ],
};
