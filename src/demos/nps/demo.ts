import { chip, count, esc, mark, num, patch } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { MINIMUM, MONTHS, NOW, STARS, TEAM, needed, nps, stars, swing, tally, type Tally } from "./model.ts";

/** The tape runs a little past 100, so the last label fits. */
const END = 105;
const [B, C, E, F] = [1, 2, 4, 5];

export interface State extends BaseState {
  who: number;
  target: number;
  min: number;
  month: number;
  /** Detractors added by hand to the chosen consultant. */
  extra: number;
}

const initial: State = { step: 0, chip: "need", ask: 0, who: C, target: 55, min: MINIMUM, month: NOW, extra: 0 };

interface Line extends Tally {
  who: number;
  score: number | null;
  /** Too few surveys for a score. */
  held: boolean;
  need: number | null;
  /** Monthly scores up to the chosen month, held-back months left out. */
  past: [number, number][];
}

function lines(s: State): Line[] {
  return TEAM.map((_, who) => {
    const t = tally(s.month, who);
    if (who === s.who && s.extra) {
      t.n += s.extra;
      t.d += s.extra;
    }
    const past: [number, number][] = [];
    for (let m = 1; m <= s.month; m++) {
      const q = m === s.month ? t : tally(m, who);
      if (q.n && q.n >= s.min) past.push([m, nps(q)!]);
    }
    return { ...t, who, score: nps(t), held: !t.n || t.n < s.min, need: needed(t, s.target), past };
  });
}

function store(s: State): Tally {
  const t = tally(s.month);
  return s.extra ? { ...t, n: t.n + s.extra, d: t.d + s.extra } : t;
}

const name = (who: number): string => `Consultant ${TEAM[who]}`;
const star = (t: number): string => {
  const hit = STARS.find(([, cut]) => cut === t);
  return hit ? `${hit[0]} stars` : "";
};
const aim = (t: number): string => (star(t) ? `${star(t)} at ${t}` : `a score of ${t}`);
const cost = (t: number): string => ((100 + t) / (100 - t)).toFixed(1);

function say(s: State, me: Line): string {
  if (s.step === 1) return `With no minimum, ${mark(name(F))} leads the team on ${mark(count(me.n, "survey"))}.`;
  let t = s.min ? `Hold a score back until it has ${chip("min", count(s.min, "survey"), s.chip)}.` : `Show every score, with ${chip("min", "no minimum", s.chip)}.`;
  if (s.step === 2) return t;
  if (me.held) return `${t} ${chip("who", name(s.who), s.chip)} has ${me.n ? chip("need", `only ${me.n}`, s.chip) : "none"} in ${MONTHS[s.month]}.`;
  if (me.need === null) return `${t} ${chip("target", "A score of 100", s.chip)} is ${chip("need", "out of reach", s.chip)} for ${chip("who", name(s.who), s.chip)}.`;
  return `${t} To reach ${chip("target", aim(s.target), s.chip)}, ${chip("who", name(s.who), s.chip)} needs ${chip("need", me.need ? count(me.need, "more advocate") : "no more advocates", s.chip)}.`;
}

function work(s: State, me: Line): string {
  if (s.step === 1) return "Score: advocates less detractors, as a share of all surveys.";
  if (s.chip === "min" || s.step === 2) {
    const words = s.min ? `At ${count(s.min, "survey")}, one detractor in place of one advocate moves the score by ${num(200 / s.min)} points.` : "With no minimum, one survey is enough for a perfect 100.";
    return `<span data-k="w">${words}</span>${s.step ? "" : `<label data-k="min">Minimum <input type="number" data-bind="min" min="0" max="50" step="1" value="${s.min}"></label>`}`;
  }
  if (s.chip === "target")
    return (
      `<span data-k="w">Star cut-offs, made up for this page:</span>` +
      STARS.map(([n, cut]) => `<button type="button" class="btn btn--small" data-k="s${n}" aria-pressed="${s.target === cut}" data-set="${patch({ target: cut })}">${n} stars: ${cut}</button>`).join("")
    );
  if (s.chip === "who")
    return `<label data-k="who">Consultant <select data-bind="who">${TEAM.map((t, i) => `<option value="${i}"${i === s.who ? " selected" : ""}>${t}</option>`).join("")}</select></label><span data-k="w">Or press a name in the table.</span>`;
  if (me.held) return `<span data-k="w">${me.n ? `The count shows, and the score waits for ${count(s.min - me.n, "more survey")}.` : "No surveys, so there is nothing to score."}</span>`;
  const net = me.a - me.d;
  if (me.need === 0) return `<span data-k="w">${me.a} advocates less ${count(me.d, "detractor")}, over ${count(me.n, "survey")}, is ${Math.round(me.score!)}.</span>`;
  if (me.need === null) return `<span data-k="w">One passive or one detractor keeps a score under 100 for good, however many advocates follow.</span>`;
  const exact = (s.target * me.n - 100 * net) / (100 - s.target);
  const answer = Number.isInteger(exact) ? String(exact) : `${exact.toFixed(1)}, rounded up`;
  return `<span data-k="w">(${s.target} × ${me.n} surveys − 100 × ${net}) ÷ (100 − ${s.target}) = ${answer}. The ${net} is ${me.a} advocates less ${count(me.d, "detractor")}.</span>`;
}

const TICKS: Tick[] = [];
for (let v = 0; v <= END; v++) {
  const hit = STARS.find(([, cut]) => cut === v);
  if (hit) TICKS.push({ at: v / END, size: "l", label: `${hit[0]} stars` });
  else if (v === 0 || v === 100) TICKS.push({ at: v / END, size: "l", label: String(v) });
  else if (v % 10 === 0) TICKS.push({ at: v / END, size: "m", label: String(v) });
  else TICKS.push({ at: v / END, size: "s", thin: v % 5 !== 0 });
}

/** The team above the tape: a filled mark has reached the target, an open one hasn't. */
function pins(s: State, team: Line[], width: number): { html: string; lift: number } {
  const lanes: number[] = [];
  const need = 27 / width;
  let html = "";
  for (const x of team.filter((l) => !l.held).sort((a, b) => a.score! - b.score!)) {
    const at = Math.max(0, x.score!) / END;
    let lane = lanes.findIndex((last) => at - last >= need);
    if (lane < 0) lane = lanes.push(at) - 1;
    lanes[lane] = at;
    const cls = `${x.need === 0 ? " met" : ""}${x.who === s.who && s.step !== 1 ? " me" : ""}`;
    html += `<i class="who${cls}" data-k="p${x.who}" style="--at:${at.toFixed(4)};--lane:${lane}">${TEAM[x.who]}</i>`;
  }
  return { html, lift: 28 * Math.max(1, lanes.length) + 8 };
}

function tape(s: State, team: Line[], size: Size): Tape {
  const { html, lift } = pins(s, team, size.track);
  const label = star(s.target);
  return {
    ticks: TICKS,
    pins: html,
    lift,
    handles: [{ key: "target", at: s.target / END, flag: label ? `${label}: ${s.target}` : `Target ${s.target}`, name: "Target score", value: s.target, min: 0, max: END }],
  };
}

function spark(x: Line): string {
  if (x.past.length < 2) return "";
  const X = (m: number) => 4 + (m - 1) * 21;
  const Y = (v: number) => 27 - 0.24 * Math.max(-5, v);
  const points = x.past.map(([m, v]) => `${X(m)},${Y(v).toFixed(1)}`);
  const [m, v] = x.past.at(-1)!;
  return `<svg class="spark" viewBox="0 0 92 32" aria-hidden="true" focusable="false"><polyline points="${points.join(" ")}"/><circle cx="${X(m)}" cy="${Y(v).toFixed(1)}" r="3.5"/></svg>`;
}

const moved = (x: Line, month: number): string => {
  const last = x.past.at(-2);
  if (x.held || !last || last[0] !== month - 1) return "";
  const by = Math.round(x.score!) - Math.round(last[1]);
  return by ? `${by > 0 ? "up" : "down"} ${Math.abs(by)}` : "level";
};

function sheet(s: State, team: Line[]): string {
  const all = store(s);
  const stack = (t: Tally) =>
    t.n
      ? `<span class="stack" role="img" aria-label="${t.a} advocates, ${t.p} passives, ${t.d} detractors">${[t.a, t.p, t.d].map((v) => (v ? `<i style="flex:${v}"></i>` : `<i style="display:none"></i>`)).join("")}</span>`
      : "";
  const rows = team
    .map((x) => {
      const on = x.who === s.who;
      const how = swing(x.past.map((p) => p[1]));
      const score = x.held ? '<span class="quiet">Held back</span>' : `<b>${Math.round(x.score!)}</b> <small>${moved(x, s.month)}</small>`;
      const need = x.held ? "" : x.need === null ? '<span class="quiet">Out of reach</span>' : x.need ? `<b>${x.need}</b>` : '<span class="quiet">Reached</span>';
      return (
        `<tr role="row" data-k="t${x.who}" class="${on ? "on" : ""}"><th role="rowheader" scope="row"><button type="button" class="crit" aria-pressed="${on}" aria-label="${name(x.who)}" data-set="${patch({ who: x.who, extra: 0 })}">${TEAM[x.who]}</button></th>` +
        `<td role="cell" data-p="Surveys"><span class="surveys"><span>${x.n}</span>${stack(x)}</span></td><td role="cell" data-p="Score">${score}</td><td role="cell" data-p="Advocates to go" class="n">${need}</td>` +
        `<td role="cell" data-p="Since February"><span class="path">${spark(x)}<span>${how === null ? "" : `± ${Math.round(how)}`}</span></span></td></tr>`
      );
    })
    .join("");
  const total = nps(all)!;
  const left = needed(all, s.target);
  return (
    `<table class="team" role="table" data-k="team"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col"><span class="sr">Consultant</span></th><th role="columnheader" scope="col">Surveys in ${MONTHS[s.month]}</th><th role="columnheader" scope="col">Score</th><th role="columnheader" scope="col" class="n">To reach ${s.target}</th><th role="columnheader" scope="col">${s.month > 1 ? "Since February" : ""}</th></tr></thead><tbody role="rowgroup">${rows}</tbody>` +
    `<tfoot role="rowgroup"><tr role="row"><th role="rowheader" scope="row">Store</th><td role="cell" data-p="Surveys"><span class="surveys"><span>${all.n}</span>${stack(all)}</span></td><td role="cell" data-p="Score"><b>${Math.round(total)}</b></td><td role="cell" data-p="Advocates to go" class="n">${left === null ? "Out of reach" : left ? `<b>${left}</b>` : "Reached"}</td><td role="cell"></td></tr></tfoot></table>`
  );
}

const KEY =
  '<span><i class="k-a"></i>Advocates, 9 to 10</span><span><i class="k-p"></i>Passives, 7 to 8</span><span><i class="k-d"></i>Detractors, 0 to 6</span><span>± is how far monthly scores swing around their average</span>';

function words(s: State, me: Line, team: Line[]): { title: string; text: string[] } {
  const all = store(s);
  const who = name(s.who);
  const shown = team.filter((x) => x.n && !x.held);
  if (s.month === 0 && s.min === MINIMUM) {
    const asked = team.filter((x) => x.n).length;
    return { title: "Too quiet to score", text: [`Only ${both(shown.map((x) => name(x.who)))} has ${s.min} surveys in January. The other ${asked - shown.length} scores are held back, and their counts still show.`] };
  }
  if (me.held) return { title: `${who} is held back`, text: [me.n ? `${count(me.n, "survey")} can say almost anything. The score appears at ${s.min}.` : `No surveys in ${MONTHS[s.month]}.`] };
  const facts = `${who} is at ${Math.round(me.score!)} from ${count(me.n, "survey")}: ${count(me.a, "advocate")}, ${count(me.p, "passive")} and ${count(me.d, "detractor")}.`;
  if (me.need === null) return { title: "Out of reach", text: [facts, "At a target of 100, the sum would divide by zero. The demo says the target can’t be reached, instead of showing an error."] };
  if (s.extra) {
    const before = needed(tally(s.month, s.who), s.target)!;
    return { title: `One detractor, ${count(me.need - before, "more advocate")}`, text: [`${who} needed ${before}. After one detractor, it is ${me.need}.`, `At ${s.target}, each detractor takes ${cost(s.target)} advocates to cancel out.`] };
  }
  const left = needed(all, s.target);
  const rating = stars(nps(all)!);
  return {
    title: me.need ? `${count(me.need, "more advocate")} for ${TEAM[s.who]}` : `${who} is there`,
    text: [facts, `The whole store is at ${Math.round(nps(all)!)}, ${rating ? `${rating} stars` : "under 3 stars"}${left ? `, and ${count(left, "advocate")} from ${star(s.target) || s.target}` : ""}.`],
  };
}
const both = (names: string[]): string => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

function options(s: State): string {
  const months = MONTHS.map((m, i) => `<option value="${i}"${i === s.month ? " selected" : ""}>${m}</option>`).join("");
  return `<label data-k="month">Month <select data-bind="month">${months}</select></label>`;
}

export const npsDemo: Demo<State> = {
  id: "nps",
  initial,
  data: "A made-up team of eight, with made-up surveys and star cut-offs. Nothing here comes from Telstra.",
  view(s, size) {
    const team = lines(s);
    const me = team[s.who];
    return { say: say(s, me), work: work(s, me), tape: tape(s, team, size), sheet: sheet(s, team), key: KEY, opts: options(s), ...words(s, me, team) };
  },
  pull: (_s, _handle, value) => ({ target: Math.min(100, Math.max(0, Math.round(value))) }),
  steps: [
    {
      title: "A thin score misleads",
      set: { who: F, min: 0 },
      text: () => "F has a perfect 100 from four surveys. One detractor tomorrow would take it to 60.",
    },
    {
      title: "Set a guard",
      set: { who: F },
      text: () => "F’s score waits until there are 10 surveys behind it. The count still shows, so nobody thinks it was lost.",
    },
    {
      title: "Turn the gap into a number",
      set: { who: C },
      text: (s) => {
        const me = lines(s)[C];
        return `C is ${s.target - Math.round(me.score!)} points short, which is hard to act on. ${count(me.need!, "more advocate")} in a row is something to aim for.`;
      },
    },
    {
      title: "Show how far it swings",
      set: { who: E },
      text: (s) => {
        const team = lines(s);
        const move = (who: number) => Math.round(swing(team[who].past.map((p) => p[1]))!);
        return `B and E both scored ${Math.round(team[E].score!)} in June. B’s months stay within about ${move(B)} points of its average. E’s swing by ${move(E)}, so one good month says less.`;
      },
    },
    {
      title: "Raise the bar",
      set: { who: C, target: 70 },
      text: (s) => {
        const now = lines(s)[C].need!;
        const before = needed(tally(NOW, C), 55)!;
        return `For five stars, C needs ${now} advocates instead of ${before}. At 70, each detractor takes ${cost(70)} advocates to cancel out.`;
      },
    },
  ],
  breaks: [
    { id: "one", label: "One detractor lands today", set: { who: C, extra: 1 } },
    { id: "hundred", label: "A target of 100", set: { who: C, target: 100 } },
    { id: "quiet", label: "A quiet month", set: { who: C, month: 0 } },
  ],
  questions: [
    { q: "Why hold some scores back?", a: "Under 10 surveys, one answer can move the score by 20 points or more. That says more about luck than service.", set: { who: F, min: MINIMUM, month: NOW, extra: 0, chip: "min" } },
    { q: "Why advocates instead of points?", a: "A manager can plan for 10 more advocates. Nobody can plan for 17 points.", set: { who: C, target: 55, min: MINIMUM, month: NOW, extra: 0, chip: "need" } },
    {
      q: "Why not average the consultants’ scores?",
      a: averageAnswer(),
      set: { who: C, target: 55, min: 0, month: NOW, extra: 0, chip: "need" },
    },
    { q: "Where does it fall short?", a: "It counts advocates in a row. Every passive or detractor along the way pushes the number up, so it is the least it could take.", set: { who: C, extra: 1, target: 55, min: MINIMUM, month: NOW, chip: "need" } },
  ],
};

/** Averaging eight scores gives the consultant with four surveys as much say as the one with 27. */
function averageAnswer(): string {
  const scores = TEAM.map((_, w) => nps(tally(NOW, w))!);
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  const real = nps(tally(NOW))!;
  return `The eight scores average ${mean.toFixed(1)}, which is ${stars(mean)} stars. The surveys behind them give ${real.toFixed(1)}, which is ${stars(real)}. A consultant with four surveys shouldn’t count as much as one with 27.`;
}
