// Stage 7. Thirteen answers as needles around the checked ones, each filled in once its facts are right. Each round of tuning tries three settings,
// keeps the one with the most right answers, and the fan closes a little more.
import { esc } from "../../lib/html.ts";
import { cls, nth, press, set } from "../../lib/run.ts";
import { ROUGH, checked, close, mark, right, said } from "../answers.ts";
import type { State } from "../demo.ts";
import { BEST, ROUNDS, angle, question, trial, type Setting } from "../assistant.ts";
import { QUESTIONS } from "../model.ts";
import { asked, big, few, questions, quick, type Scene } from "./common.ts";

/** What each setting is called, in the order of the rounds. */
const NAMES = [
  ["30 words, no overlap", "60 words, no overlap", "60 words, 12 repeated"],
  ["Best one", "Best three", "Best five"],
  ["One line", "Only from the chunks", "For this customer"],
];
const ALL = [...QUESTIONS.keys()];
const mean = (s: Setting): number => ALL.reduce((n, q) => n + close(s, q), 0) / ALL.length;
const SCORES = ROUNDS.map((r, round) => r.tried.map((_, i) => mean(trial(round, i))));
/** How many of the answers have the facts right, for each setting. */
const RIGHT = ROUNDS.map((r, round) => r.tried.map((_, i) => ALL.filter((q) => right(trial(round, i), q)).length));
/** The setting that each round kept: the one the next round starts from. */
const KEPT = ROUNDS.map(({ tried }, round) => tried.findIndex((_, i) => same(trial(round, i), round)));
function same(s: Setting, round: number): boolean {
  return round === 0 ? s.length === BEST.length && s.share === BEST.share : round === 1 ? s.k === BEST.k : s.rules === BEST.rules;
}
/** How many were right with the first setting of all, and with the last one kept. */
const WENT = `${RIGHT[0][0]} to ${RIGHT[2][KEPT[2]]}`;
/** The needles lean to both sides in turn, so the whole set is a fan. */
const side = (q: number): number => (q % 2 ? 1 : -1);
const lean = (s: Setting, q: number): number => side(q) * Math.min(90, angle(close(s, q)));

export const improve: Scene = {
  stop: "Improve",
  title: "Tuned until the fan closes",
  when: [0, 2],
  tally: () => `${WENT} right`,
  beats: [2600, 3600, 3600, 3600, 5200],
  mine: "Prompts, chunking and retrieval, tuned over review cycles with a lead data scientist, using techniques like cosine similarity",
  copy: () => `${big(few(ROUNDS.length))} rounds on ${ALL.length} questions, all recorded`,
  words: () => [
    `Each of ${ALL.length} test questions has a good answer, written beforehand. It and the model’s own answer become vectors, and cosine similarity is the angle between them: upright is the same meaning.`,
    `One thing changes at a time, and the setting with the most right answers is kept. Cosine alone can’t choose: an answer with $10 in place of $12 still scores ${ROUGH.toFixed(2)}, and five chunks came closer than three but got one more answer wrong.`,
  ],
  tries: (s) => questions(s, "Look at one answer"),
  draw: (s, beat) => {
    const round = Math.min(Math.max(beat - 1, 0), 2);
    const playing = beat > 0 && beat < 4;
    const shown = s.trial >= 0 ? trial(Math.floor(s.trial / 3), s.trial % 3) : beat === 0 ? trial(0, 0) : trial(round, KEPT[round]);
    const ranks = [-1, 1].map((way) => ALL.filter((q) => side(q) === way).sort((a, b) => close(shown, b) - close(shown, a)));
    /** What something is for each of the settings that this round tries, one after another. */
    const each = (name: string, of: (x: Setting) => string | number): string => (playing ? ROUNDS[round].tried.map((_, i) => `--${name}${i}:${of(trial(round, i))};`).join("") : "");
    const deg = (at: number): string => `${at.toFixed(1)}deg`;
    const needle = (q: number): string => {
      const level = ranks[+(side(q) > 0)].indexOf(q) % 3;
      const look = `--i:${q};--n:${level};--a:${deg(lean(shown, q))};${each("a", (x) => deg(lean(x, q)))}--ok:${+right(shown, q)};${each("ok", (x) => +right(x, q))}`;
      return `<span class="${cls("needle", q === s.need && "is-on")}" data-k="n${q}" style="${look}"${quick(s, { need: q } as Partial<State>)} title="${esc(question(BEST, q))}"><b data-fly="q:${q}" data-rigid data-held data-n="${q + 1}">${q + 1}</b></span>`;
    };
    const avg = mean(shown);
    /** A number that goes through the settings along with the needles. */
    const ticks = (k: string, now: string, of: (i: number) => string): string => `<b data-k="${k}${round}${playing}">${now}${playing ? ROUNDS[round].tried.map((_, i) => `<i ${nth(i)}>${of(i)}</i>`).join("") : ""}</b>`;
    const fan =
      `<div class="${cls("fan", beat === 0 && "is-opening", playing && `is-round is-round${round}`)}" data-k="fan" aria-hidden="true"><svg viewBox="-110 -104 220 112" data-k="svg"><path class="fan__rim" d="M-100 0A100 100 0 0 1 100 0"/><path class="fan__base" d="M-100 0H100"/></svg>` +
      `<i class="fan__mean" data-k="mean" style="--a:${deg(angle(avg))};${each("a", (x) => deg(angle(mean(x))))}"></i><i class="fan__up"></i>${ALL.map(needle).join("")}<span class="fan__same">The checked answer</span><span class="fan__none is-left">Nothing in common</span><span class="fan__none">Nothing in common</span></div>` +
      `<p class="fan__say" data-k="avg"><span>${ticks("n", avg.toFixed(2), (i) => SCORES[round][i].toFixed(2))} average cosine</span><span class="fan__right">${ticks("r", String(ALL.filter((q) => right(shown, q)).length), (i) => String(RIGHT[round][i]))} of ${ALL.length} right</span></p>`;

    const cell = (r: number, i: number): string => {
      const on = s.trial >= 0 && s.trial === 3 * r + i;
      const known = beat > r || (beat === 0 && r === 0 && i === 0);
      const body = `<b>${NAMES[r][i]}</b><em>${known ? SCORES[r][i].toFixed(2) : "&nbsp;"}</em><small>${known ? `${RIGHT[r][i]} right` : ""}</small><i style="--w:${known ? SCORES[r][i].toFixed(3) : 0}"></i>`;
      return `<li data-k="c${i}">${press(s, cls("trial", on && "is-on", beat > r && KEPT[r] === i && "is-kept", playing && r === round && "is-fresh"), `data-k="b" ${nth(i)} aria-pressed="${on}" ${set<State>({ trial: 3 * r + i })}`, body)}</li>`;
    };
    const rounds = ROUNDS.map(({ name }, r) => `<section class="${cls("round", beat < r + 1 && !(r === 0) && "is-next")}" data-k="r${r}"><p><b>Round ${r + 1}:</b> ${name.toLowerCase()}</p><ol data-k="l">${[0, 1, 2].map((i) => cell(r, i)).join("")}</ol></section>`).join("");

    const q = s.need;
    const pair =
      `<dl class="${cls("pair", said(shown, q).length > 280 && "is-long")}" data-k="pair"><div><dt><b class="ask">${q + 1}</b> Checked</dt><dd>${esc(checked(shown, q))}</dd></div><div><dt>Given <em>${mark(shown, q)}</em></dt><dd data-k="g" data-fly="a" data-rigid>${esc(said(shown, q))}</dd></div><div class="pair__n"><dt>Cosine</dt><dd><b>${close(shown, q).toFixed(2)}</b> ${Math.round(angle(close(shown, q)))}°</dd></div></dl>`;
    return `<div class="improve" data-k="improve">${asked(s)}<div class="improve__in" data-k="in"><div class="improve__fan" data-k="left">${fan}</div><div class="rounds" data-k="rounds">${rounds}</div></div>${pair}</div>`;
  },
};
