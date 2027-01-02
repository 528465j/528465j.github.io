// Stage 5. The vector database as a globe of chunks that turns. The question becomes an arrow, a search hops towards it
// from neighbour to neighbour, and the three chunks at the smallest angle are handed over.
import { esc } from "../../lib/html.ts";
import { DONE, again, cls, nth, pick, tries } from "../../lib/run.ts";
import type { State } from "../demo.ts";
import { grid } from "../ink.ts";
import { VECTORS, WIDE, angle, answers, asking, caught, pageAt, question, reads, shelf, type Setting } from "../assistant.ts";
import { TESTS, hits, pageOf, search, term, terms, TERMS } from "../model.ts";
import { asks, at, camera, drawn, facing, names, stands, walk } from "../space.ts";
import { asked, big, few, list, questions, setting, tile, type Scene } from "./common.ts";

const LIB = shelf(setting({ formal: 0 }));
const ALL = LIB.chunks;
const MOST = Math.max(...VECTORS.slice(0, -1).map((v, i) => +!!v * i)) + 1;
export const way = (s: State): Setting => setting(s, { by: s.byWord ? "words" : "meaning" });
/** The chunks that hold any of a word, by the same rule as the keyword search. */
const holding = (word: string): number => ALL.filter(([a, b]) => [...terms(pageOf(a).title), ...TERMS.slice(a, b + 1)].includes(word)).length;
/** The words of the question that are worth looking for, as they were typed. */
function looked(s: State): { said: string; many: number }[] {
  const own = new Set<string>();
  return question(setting(s), s.need)
    .replace(/[?.,]/g, "")
    .split(" ")
    .flatMap((said) => (term(said) && !own.has(term(said)) && own.add(term(said)) ? [{ said, many: holding(term(said)) }] : []));
}

export const find: Scene = {
  stop: "Search",
  title: "The closest in meaning wins",
  when: [0, 2],
  tally: (s) => `Best ${few(setting(s).k)}`,
  beats: [2400, 2600, 3000, 5200],
  mine: "Low-latency, context-aware retrieval from the vector store",
  copy: (s) => (s.byWord ? "The same chunks, matched by keyword instead" : `Worked out as you watch, with all ${WIDE} numbers. The globe is a sketch of them in three`),
  words: (s) => {
    const x = way(s);
    if (s.byWord) {
      const none = looked(s).filter((w) => !w.many);
      const found = caught(x, s.need);
      return [
        `Keyword search looks for the same words. ${none.length ? `${big(list(none.map((w) => `“${esc(w.said)}”`)))} ${none.length > 1 ? "are" : "is"} in no chunk at all, so it has to go by the rest. ` : ""}${found === "whole" ? "This time it still finds the whole rule." : found === "part" ? "This time it finds only part of the rule." : answers(x, s.need).now ? "This time it misses the rule." : "It brings back something all the same."}`,
        `Asked the way staff ask, it finds the whole rule for ${few(hits(x))} of the ${few(TESTS)} test questions. Matching by meaning finds ${hits(setting(s)) === TESTS ? "all" : few(hits(setting(s)))}${hits(setting(s)) === TESTS ? ` ${few(TESTS)}` : ""}.`,
      ];
    }
    const best = reads(x, s.need);
    const own = answers(x, s.need).now;
    return [
      "In a vector database, every chunk is an arrow from the same middle. Chunks that mean similar things point the same way. The question gets its own arrow, from the same model.",
      `Cosine similarity is the angle between two arrows as a score: 1 is the same direction, 0 has nothing in common. The search hops from neighbour to neighbour, and ${own ? `hands over the best ${few(x.k)}.` : `always hands over ${few(x.k)}. Here the best is only ${best[0].score.toFixed(2)}, and none of them has the answer.`}`,
    ];
  },
  tries: (s) =>
    questions(s, "Ask something else", { beat: s.byWord ? DONE : again(1) }) +
    tries("Ask or match another way", pick<State>("formal", "In the guides’ words", !!s.formal, { formal: s.formal ? 0 : 1, beat: s.byWord ? DONE : again(1) }) + pick<State>("words", "Match keywords", !!s.byWord, { byWord: s.byWord ? 0 : 1 })),
  draw: (s, beat) => {
    const x = way(s);
    const other = s.formal ? 0 : 1;
    const q = asks(s.need, other);
    const view = camera(facing(at(q)));
    const went = walk(s.need, other);
    const best = (s.byWord ? search(x, s.need).slice(0, x.k) : reads(x, s.need));
    const done = beat > 2;
    const meant = !s.byWord;
    const own = answers(x, s.need).now;
    const has = (c: number): boolean => !!own && ALL[c][0] <= own[1] && ALL[c][1] >= own[0];
    const path = (name: string, look: string, more = ""): string => `<path class="${look}" data-k="${name}" data-line="${name}" d="${drawn(name, view)}"${more}/>`;
    const order = [...went.seen.keys()];
    const lines =
      path("mesh back", "mesh is-back") + path("links back", "links is-back") + path("mesh front", "mesh") + path("links front", "links") +
      (meant && beat > 1 ? went.hops.map(([a, b], i) => path(`hop ${a} ${b}`, "hop", ` pathLength="1" ${nth(i)}`)).join("") : "") +
      (meant && done ? best.map((h, i) => path(`ray ${h.chunk}`, "ray", ` pathLength="1" ${nth(i)}`) + path(`angle ${q} ${h.chunk} ${0.34 + 0.1 * i}`, "angle", nth(i))).join("") : "") +
      (meant && beat > 0 ? path(`ray ${q}`, "ray ray--q", ' pathLength="1"') : "");
    const dot = (c: number): string => {
      const on = done && best.some((h) => h.chunk === c);
      const look = cls("bit", on ? "is-on" : "is-pale", meant && beat > 1 && went.seen.has(c) && "is-seen");
      return `<b class="${look}" data-k="c${c}" data-fly="c:${c}" data-rigid data-at="${c}" style="--i:${c};--n:${order.indexOf(c)};${stands(String(c), view)}" title="${esc(pageAt(LIB, c).title)}">${c + 1}</b>`;
    };
    const keep = done ? [...new Set(best.map((h) => pageAt(LIB, h.chunk).title))] : [];
    const flag = meant && beat > 0 ? q : "";
    const labels = names(view, keep, flag).map(({ name, style, shown }, i) => `<span class="${cls("globe__name", !shown && "is-off", keep.includes(name) && "is-on", flag && !i && "is-asked")}" data-k="${name}" style="${style}">${name}</span>`);
    const globe =
      `<div class="${cls("globe", beat === 2 && "is-walking")}" data-k="globe" data-ask="${q}" data-keep="${keep.join("|")}" data-flag="${flag}"${beat === 0 || s.byWord ? " data-free" : ""} aria-hidden="true"><svg viewBox="-1.2 -1.2 2.4 2.4" data-k="svg"><circle class="rim" r="1.06"/>${lines}</svg>` +
      `${ALL.map((_, c) => dot(c)).join("")}${labels.join("")}</div>`;
    const top = s.byWord ? (best[0]?.score ?? 1) : 1;
    const row = (h: { chunk: number; score: number }, i: number): string =>
      `<li data-k="b${h.chunk}" ${nth(i)}>${tile(h.chunk, "is-on")}<span><b>${pageAt(LIB, h.chunk).title}</b>${has(h.chunk) ? " <em>has the rule</em>" : ""}<i class="gauge" style="--w:${Math.max(0, h.score / top).toFixed(3)}"></i></span><strong>${h.score.toFixed(s.byWord ? 1 : 2)}</strong><small>${s.byWord ? "" : `${Math.round(angle(h.score))}°`}</small></li>`;
    const vector = s.byWord
      ? `<div class="hunt" data-k="hunt"><p>Chunks with each word</p><ul>${looked(s).map((w, i) => `<li class="${w.many ? "" : "is-none"}" ${nth(i)}><b>${esc(w.said)}</b> <em>${w.many}</em></li>`).join("")}</ul></div>`
      : `<div class="asvector" data-k="asvector" data-fly="qv" data-rigid>${beat > 0 ? `<div data-k="g${q}">${grid(asking(s.need, other))}</div><p data-k="t"><b>The question’s vector</b>${WIDE} numbers, from the same model that read the chunks</p>` : ""}</div>`;
    return (
      `<div class="find" data-k="find">${asked(s)}<div class="find__in" data-k="in">${globe}<div class="found3" data-k="side">${vector}` +
      `<div class="best" data-k="best">${done ? `<p class="best__head" data-k="h"><b>The best ${few(best.length)} of ${ALL.length}</b><span>${s.byWord ? "Score" : "Cosine"}</span><small>${s.byWord ? "" : "Angle"}</small></p><ol data-k="l">${best.map(row).join("")}</ol>` : ""}</div>` +
      `<p class="went" data-k="went">${!meant || beat < 2 ? "" : `Compared <b>${went.seen.size}</b> of ${MOST} chunks, in ${went.hops.length} hops. With thousands of chunks, it skips nearly all of them.`}</p></div></div></div>`
    );
  },
};
