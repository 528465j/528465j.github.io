import { chip, count, num, pct } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { sheet } from "./chart.ts";
import { MOST, NINE, PAIRS, SCANS, STUCK, fewest, look, type Result, type Which } from "./model.ts";

export interface State extends BaseState {
  /** Where the tape was pulled to, and the limit at the time. Change the limit and the tape goes to the fewest numbers that meet it. */
  kept: number;
  at: number;
  /** How far nine in ten distances may move, in percent. */
  limit: number;
  which: Which;
  /** The scan on show, from 1. */
  scan: number;
}

const LIMIT = 10;
const BEST = fewest(look(0).kept, LIMIT)!;
const initial: State = { step: 0, chip: "kept", ask: 0, kept: BEST, at: LIMIT, limit: LIMIT, which: 0, scan: 1 };

export const keptOf = (s: State): number => (s.at === s.limit ? s.kept : (fewest(look(s.which).kept, s.limit) ?? MOST));
const at = (which: Which, k: number): Result => look(which).kept[k - 1];
const pixels = (which: Which): number => look(which).scans[0].pixels.length;
/** Rounded up, so that “or less” is always true. */
const share = (x: number): string => pct(Math.ceil(1000 * x - 1e-9) / 1000);
const saved = (k: number, which: Which): string => pct(1 - k / pixels(which), 0);
/** How many of the first `k` mixes’ pixels are used at all. */
const used = (k: number, which: Which): number => look(which).mix.slice(0, k).reduce((n, m) => n + m.length, 0);

/** I drew 100 mixes for the same scans. This is how many numbers the rule needed in the middle, and in all but the worst ten. */
export const DRAWS = { tried: 100, middle: 150, most: 190 };

function say(s: State, k: number, r: Result): string {
  return `Shrink each scan from ${num(pixels(s.which))} numbers to ${chip("kept", num(k), s.chip)}. Nine in ten distances between scans move by ${chip("moved", `${share(r.nine)} or less`, s.chip)}, and ${chip("match", `${r.right} of ${SCANS}`, s.chip)} scans still find their match.`;
}

function work(s: State, k: number, r: Result): string {
  const line = (words: string): string => `<span data-k="w">${words}</span>`;
  if (s.chip === "moved") return line(`There are ${num(PAIRS.length)} pairs of scans. ${num(NINE)} of their distances moved by ${share(r.nine)} or less, and the furthest by ${share(r.worst)}.`);
  if (s.chip === "match") {
    const all = look(s.which).right;
    return line(`A match is right when both scans have the bright spot in the same place. With no shrinking, ${all === SCANS ? `all ${SCANS}` : `${all} of ${SCANS}`} are right.`);
  }
  const mix = look(s.which).mix[k - 1];
  const adds = mix.filter(([, sign]) => sign > 0).length;
  return line(`1 − ${num(k)} ÷ ${num(pixels(s.which))} = ${saved(k, s.which)} less to store and compare. Number ${num(k)} adds up ${count(adds, "pixel")} picked at random and takes away ${mix.length - adds}.`);
}

const ticks: Tick[] = Array.from({ length: 41 }, (_, i) => {
  const v = 10 * i;
  if (v % 100 === 0) return { at: v / MOST, size: "l" as const, label: String(v), thin: v % 200 ? ("label" as const) : false };
  return v % 50 === 0 ? { at: v / MOST, size: "m" as const, label: String(v) } : { at: v / MOST, size: "s" as const, thin: true };
});

/** How far nine in ten distances move at every count, as a line that falls towards the limit. */
function curve(s: State, size: Size): { html: string; lift: number } {
  const lift = size.present ? 66 : 80;
  const y = (v: number): number => lift - 5 - Math.min(1, v / 0.32) * (lift - 9);
  const { kept } = look(s.which);
  const points = kept.map((r, i) => `${(((i + 1) / MOST) * size.track).toFixed(1)},${y(r.nine).toFixed(1)}`);
  // The line’s name starts where the line has dropped clear of it, and the limit’s name keeps to the side the line isn’t on.
  const clear = kept.findIndex((r) => y(r.nine) > 24) / MOST;
  const under = s.limit >= 10 && kept[Math.floor(0.8 * MOST)].nine > s.limit / 100;
  return {
    lift,
    html:
      `<div class="path-up" data-k="path" role="img" aria-label="How far nine in ten distances move: ${[5, 35, 140, 400].map((k) => `${share(at(s.which, k).nine)} with ${k} numbers`).join(", ")}.">` +
      `<div class="level level--end${under ? " level--under" : ""}" data-k="level" style="top:${y(s.limit / 100).toFixed(1)}px"><span>Limit: ${s.limit}%</span></div>` +
      `<svg data-k="line" viewBox="0 0 ${size.track} ${lift}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polyline points="${points.join(" ")}"/></svg>` +
      `<span class="path-up__name" data-k="name" style="left:${(100 * clear + 2).toFixed(1)}%">How far nine in ten distances move</span></div>`,
  };
}

function tape(s: State, k: number, size: Size): Tape {
  const { html, lift } = curve(s, size);
  return { ticks, pins: html, lift, handles: [{ key: "kept", at: k / MOST, flag: count(k, "number"), says: `${count(k, "number")} kept for each scan`, name: "Numbers to keep for each scan", value: k, min: 0, max: MOST }] };
}

function words(s: State, k: number, r: Result): { title: string; text: string[] } {
  const all = look(s.which);
  const first = fewest(all.kept, s.limit);
  if (s.which === 3)
    return {
      title: "One bad pixel drowns out the rest",
      text: [
        `One pixel in each scan is stuck at ${STUCK}. The rest stay under 100, so distance now measures the stuck pixels. Even with no shrinking, only ${all.right} of ${SCANS} match.`,
        "Clean the images first. The real pipeline cropped them and removed noise with OpenCV.",
      ],
    };
  if (s.which === 2)
    return {
      title: "Some draws are unlucky",
      text: [
        `Same scans, another random mix. With ${num(k)} numbers, nine in ten distances now move by up to ${share(r.nine)}. This mix needs ${first} to stay within ${s.limit}%.`,
        "So I’d test a mix on a sample of pairs before using it, then save it with the results.",
      ],
    };
  if (first === null && s.at !== s.limit)
    return {
      title: `${s.limit}% is too strict to save anything`,
      text: [`Even ${MOST} mixed numbers move nine in ten distances by up to ${share(r.nine)}. ${s.which ? "" : "That is as many numbers as the scan has."}`.trim(), "Half the error takes about four times the numbers, whatever the images are."],
    };
  if (first !== null && k === first && s.which === 1)
    return { title: "Five times the pixels, no more to keep", text: [`These scans have five slices, so ${num(pixels(1))} numbers. The fewest that hold the limit is ${first}, against ${fewest(look(0).kept, s.limit)} for one slice.`, "How many to keep depends on the error you accept, not on the size of a scan."] };
  if (first !== null && k === first)
    return {
      title: `${saved(k, s.which)} less, and the spot survives`,
      text: [`${num(k)} is the fewest numbers that keep nine in ten distances within ${s.limit}%. Pull the tape left and they start to drift.`, "Nobody had to study the scans first. The mixes are picked at random, once, and used for every scan."],
    };
  const lost = r.right < all.right ? `${count(all.right - r.right, "scan")} no longer ${all.right - r.right === 1 ? "finds" : "find"} a match with the spot in the same place.` : "Every scan still finds a match with the spot in the same place, so a simple search could stop here.";
  if (first === null || k < first)
    return { title: r.right < all.right ? "Too few, and matches go wrong" : "Smaller, but past the limit", text: [`Nine in ten distances now move by up to ${share(r.nine)}, and the limit is ${s.limit}%.`, lost] };
  return { title: "Closer still, with less saved", text: [`Against ${first}, this keeps ${count(k - first, "more number")} for each scan. Nine in ten distances stay within ${share(r.nine)}.`, "Each extra number helps less than the one before."] };
}

const LIMITS = [5, 10, 15, 20, 30];
const pick = (name: string, value: number, list: [number, string][]): string =>
  `<select data-bind="${name}">${list.map(([v, words]) => `<option value="${v}"${v === value ? " selected" : ""}>${words}</option>`).join("")}</select>`;
const options = (s: State): string =>
  `<label data-k="limit">Distances may move by ${pick("limit", s.limit, LIMITS.map((x) => [x, `${x}%`]))}</label>` +
  `<label data-k="which">Scans of ${pick("which", s.which === 1 ? 1 : 0, [[0, "one slice"], [1, "five slices"]])}</label>` +
  `<label data-k="scan">Show ${pick("scan", s.scan, Array.from({ length: SCANS }, (_, i) => [i + 1, `scan ${i + 1}`]))}</label>`;

function table(s: State, k: number): string {
  const counts = [...new Set([5, 10, 20, 35, 60, 100, 140, 200, 300, 400, k])].sort((a, b) => a - b);
  const row = (n: number): string => {
    const r = at(s.which, n);
    return `<tr${n === k ? ' class="on"' : ""}><th scope="row">${n}</th><td class="n">${saved(n, s.which)}</td><td class="n">${share(r.nine)}</td><td class="n">${share(r.worst)}</td><td class="n">${r.right} of ${SCANS}</td></tr>`;
  };
  return `<thead><tr><th scope="col">Numbers kept</th><th scope="col" class="n">Saved</th><th scope="col" class="n">Nine in ten distances move by up to</th><th scope="col" class="n">Furthest move</th><th scope="col" class="n">Right matches</th></tr></thead><tbody>${counts.map(row).join("")}</tbody>`;
}

const plain = { which: 0 as Which, limit: LIMIT, at: LIMIT, kept: BEST, scan: 1 };

export const demo: Demo<State> = {
  id: "srp",
  initial,
  data: `${SCANS} made-up scans, each with one bright spot in one of eight places. No patient’s data is used.`,
  tableName: "What each count does",
  paper: 185,
  view(s, size) {
    const k = keptOf(s);
    const r = at(s.which, k);
    return {
      say: say(s, k, r),
      work: work(s, k, r),
      tape: tape(s, k, size),
      sheet: sheet({ study: look(s.which), k, scan: s.scan - 1, limit: s.limit }, size),
      key: `<span><i class="k-adds"></i>Number ${num(k)} adds</span><span><i class="k-takes"></i>Takes away</span><span><i class="k-one"></i>Pair of scans, most alike on the left</span><span><i class="k-one c"></i>With scan ${s.scan}</span>`,
      opts: options(s),
      table: table(s, k),
      ...words(s, k, r),
    };
  },
  pull: (s, _handle, value) => ({ kept: Math.max(1, value), at: s.limit }),
  steps: [
    {
      title: "Swap 400 numbers for 140",
      set: { ...plain, chip: "kept" },
      text: (s) => {
        const mix = look(0).mix[keptOf(s) - 1];
        return `Each made-up scan is 20 by 20 pixels, so ${num(pixels(0))} numbers. Each new number adds a few pixels picked at random and takes away a few others. The blue squares show the last one: ${mix.length} pixels out of ${num(pixels(0))}.`;
      },
    },
    {
      title: "Too few, and the spot is lost",
      set: { ...plain, kept: 5, chip: "match" },
      text: (s) => {
        const r = at(0, keptOf(s));
        return `With ${keptOf(s)} numbers, scan 1’s closest match has its spot in the wrong place. Only ${r.right} of ${SCANS} scans find a right one, because distances move by up to ${share(r.nine)}.`;
      },
    },
    {
      title: "Stop where the distances settle",
      set: { ...plain, chip: "moved" },
      text: (s) => `Say distances may move by ${s.limit}%. ${keptOf(s)} is the fewest numbers that keep nine in ten of them within that. It saves ${saved(keptOf(s), 0)}, and every scan finds its match.`,
    },
    {
      title: "Half the error, four times the numbers",
      set: { ...plain, limit: 20, chip: "moved" },
      text: (s) => `Allow ${s.limit}%, and ${keptOf(s)} numbers will do. That is a quarter of ${BEST}. The limit comes from the job: ${at(0, keptOf(s)).right} of ${SCANS} still match here, so a rough search could stop at ${keptOf(s)}.`,
    },
    {
      title: "A bigger scan needs no more",
      set: { ...plain, which: 1, chip: "kept" },
      text: (s) => `Five slices make ${num(pixels(1))} numbers. ${keptOf(s)} still hold nine in ten distances within ${share(at(1, keptOf(s)).nine)}, so the saving grows to ${saved(keptOf(s), 1)}. What you keep depends on the error you accept, not on the size of the scan.`,
    },
  ],
  breaks: [
    { id: "five", label: "Keep only 5", set: { kept: 5, chip: "match" } },
    { id: "unlucky", label: "Be unlucky", set: { which: 2, chip: "moved" } },
    { id: "stuck", label: "Break a pixel", set: { which: 3, chip: "match" } },
  ],
  questions: [
    { q: "Why not PCA?", a: `PCA has to study every image first, and then uses every pixel for every number. A random mix is picked once and skips most pixels: ${num(used(BEST, 0))} sums a scan here, not ${num(BEST * pixels(0))}. In the real pipeline, feature extraction took 35% less time than with PCA.`, set: { ...plain, chip: "kept" } },
    { q: "How can random mixes work?", a: `One mix is a poor guess at how far apart two scans are. Average ${BEST} of them and the errors mostly cancel. The Johnson-Lindenstrauss lemma says how many you need, and image size isn’t in it.`, set: { ...plain, chip: "moved" } },
    { q: "What does it give up?", a: "Nobody can look at a mixed number and see a spot. So I’d keep the original slice beside the short version and show clinicians the slice. When images share strong patterns, PCA can also do the same job with fewer numbers.", set: { ...plain, chip: "match" } },
    { q: "What if the draw is unlucky?", a: `Some are. Of ${DRAWS.tried} mixes I drew for these scans, the middle one needed about ${DRAWS.middle} numbers, and nine in ten needed ${DRAWS.most} or fewer. So I’d test a mix on a sample of pairs before using it.`, set: { ...plain, which: 2, chip: "moved" } },
  ],
};
