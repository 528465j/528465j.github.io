import assert from "node:assert/strict";
import { test } from "node:test";
import { DONE } from "../lib/run.ts";
import { trial as tried } from "../lib/trial.ts";
import saved from "./answers.json" with { type: "json" };
import { ROUGH, checked, cited, close, mark, pieces, right, said } from "./answers.ts";
import { demo, type State } from "./demo.ts";
import { COPIES, GUIDES, KEPT, OLD, PLACES, judge, type PlaceId } from "./extract.ts";
import globe from "./globe.json" with { type: "json" };
import written from "./guides.json" with { type: "json" };
import { ALONE, BEST, MISSING, ROUNDS, RULES, VECTORS, WIDE, answers, asking, caught, cosine, fingerprint, looks, prompt, question, reads, shelf, told, trial, type Setting } from "./assistant.ts";
import * as rag from "./model.ts";
import { SCENES } from "./run.ts";
import { TORN } from "./scenes/chunk.ts";
import { GAP } from "./scenes/learn.ts";
import { most, start as opening } from "./search.ts";
import sources from "./sources.json" with { type: "json" };
import { asks, at, walk } from "./space.ts";

const start = demo.initial as State;
const ALL = [...rag.QUESTIONS.keys()];
const both = [0, 1] as const;

/** Every beat of every stage as it plays, and everything that can be changed once a stage has run. */
function* played(): Generator<[string, State]> {
  const asked: Partial<State>[] = ALL.flatMap((need) => both.map((formal) => ({ need, formal })));
  const open = (["portal", "manual", "prices", "drive"] as PlaceId[]).map((look) => ({ look }));
  const voted: Partial<State>[] = [{ votes: { 0: 1 } }, { votes: { 0: -1, 12: 1 } }];
  const changes: Partial<State>[][] = [
    [...ALL.map((need) => ({ need })), ...open.flatMap((x) => [x, { ...x, need: 4 }, { ...x, need: 12 }])],
    both.flatMap((keepOld) => asked.map((x) => ({ ...x, keepOld }))),
    both.flatMap((bare) => [...asked.map((x) => ({ ...x, bare })), ...KEPT.map((_, page) => ({ page, bare }))]),
    [...ALL.map((need) => ({ need })), ...VECTORS.slice(0, -1).map((_, blob) => ({ blob }))],
    both.flatMap((byWord) => asked.map((x) => ({ ...x, byWord }))),
    [...(["", "covered", "alone"] as const).flatMap((mode) => asked.map((x) => ({ ...x, mode }))), ...pieces(BEST, 0).map((_, word) => ({ word })), { word: 999 }, ...voted],
    [...ALL.map((need) => ({ need })), ...ROUNDS.flatMap((_, r) => [0, 1, 2].map((i) => ({ trial: 3 * r + i, need: r })))],
    [...ALL.map((one) => ({ one: one === GAP ? -1 : one })), ...voted, ...voted.map((x) => ({ ...x, one: 0 }))],
  ];
  for (const [i, x] of SCENES.entries()) {
    for (const beat of x.beats.keys()) for (const need of [0, 7, GAP]) yield [`${x.stop}, beat ${beat}, question ${need}`, { ...start, scene: i + 1, beat, need, auto: true }];
    for (const change of changes[i]) yield [`${x.stop}, ${JSON.stringify(change)}`, { ...start, scene: i + 1, beat: DONE, ...change }];
  }
  yield ["the page as it is built", { ...start, whole: true }];
  const search = { ...start, part: "search" as const };
  for (const length of rag.LENGTHS) for (const share of [0, 10, 20] as const) for (const by of ["meaning", "words"] as const) yield [`search, ${length} words, ${share}%, by ${by}`, { ...search, length, share, by, other: by === "words" ? 1 : 0 }];
  for (const q of ALL) for (const other of both) for (const old of both) for (const k of [1, 2, 3, 5]) yield [`search, question ${q}, ${k} read`, { ...search, q, other, old, k }];
}

await tried("rag", played);

const say = (first: number, last: number): string => rag.WORDS.slice(first, last + 1).join(" ");
const drawn = (change: Partial<State>): string => demo.view({ ...start, ...change }, { w: 820, h: 430, text: 14.5, track: 1396, present: false }).parts!.run;
const text = (html: string): string =>
  html.replace(/<[^>]+>/g, "").replaceAll("&nbsp;", " ").replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&#39;", "'").replace(/\s+/g, " ").trim();

// ---------- From the old sources to the vectors ----------

test("rag: the readers lift out every guide that was written, word for word", () => {
  const texts = (list: { title: string; text: string }[]): string[] => list.map((d) => `${d.title}. ${d.text}`);
  assert.deepEqual(texts(KEPT), texts(written.pages));
  assert.deepEqual(texts(OLD), texts(written.old));
  assert.deepEqual([GUIDES.length, PLACES.length, KEPT.length, COPIES.length, OLD.length], [22, 4, 14, 4, 4]);
  for (const g of COPIES) assert.equal(g.text, GUIDES[g.by!].text, `${g.title} is a copy`);
  for (const g of OLD) assert.ok(GUIDES[g.by!].updated > g.updated, `${g.title} is older`);
  assert.ok(GUIDES.every((g) => /^202[56]-\d\d-\d\d$/.test(g.updated) && g.owner && ["Product", "Policy", "Procedure"].includes(g.kind)), "every guide has the same labels");
  // The order the places are read in makes no difference to what is kept
  const back = judge([...GUIDES].reverse().map(({ aside, by, ...g }) => g)).filter((g) => !g.aside).map((g) => `${g.title} ${g.updated}`);
  assert.deepEqual(back.sort(), KEPT.map((g) => `${g.title} ${g.updated}`).sort());
});

test("rag: nothing is left out of the crowded sources that the page shows", () => {
  const only = (raw: string): string => raw.replace(/<\/?\w[^>]*>/g, " ").replaceAll("&gt;", ">").replace(/[^\p{L}\p{N}$%]+/gu, "");
  for (const p of PLACES) assert.equal(only(p.blocks.map((b) => b.text).join(" ")), only(sources[p.id].replace(/^== |^- /gm, "")), p.name);
  assert.equal(PLACES.reduce((n, p) => n + p.words, 0), 3533);
  // Each source that stands on the wall holds all of its words
  const wall = text(drawn({ scene: 1, beat: 2 }).replace(/<\/?(p|div|section|span)\b[^>]*>/g, " "));
  for (const p of PLACES) for (const b of p.blocks) assert.ok(wall.includes(text(b.text.replaceAll("<", "&lt;"))), `${p.name}: ${b.text.slice(0, 40)}`);
});

test("rag: every chunk and every question has its numbers", () => {
  assert.equal(VECTORS.length, shelf({ ...BEST, grown: 1 }).chunks.length);
  assert.ok([...VECTORS, ...ALL.flatMap((q) => both.map((other) => asking(q, other)))].every((row) => row.length === WIDE && row.some((x) => x)));
  // The saved order of the search is the order of the numbers themselves
  for (const q of ALL)
    for (const other of both) {
      const best = rag.search({ ...BEST, other }, q).slice(0, 3).map((h) => h.chunk);
      const own = VECTORS.slice(0, -1).map((v, i) => [cosine(asking(q, other), v), i]).sort(([a], [b]) => b - a).slice(0, 3).map(([, i]) => i);
      assert.deepEqual([...own].sort(), [...best].sort(), question({ other }, q));
    }
});

test("rag: the globe and the walk find what the search finds", () => {
  assert.equal(globe.chunks.length, 3 * 42);
  for (const q of ALL)
    for (const other of both) {
      const best = rag.search({ ...BEST, other }, q).slice(0, 3).map((h) => h.chunk).sort();
      const here = at(asks(q, other));
      const near = Array.from({ length: 42 }, (_, c) => [at(String(c)).reduce((n, x, i) => n + x * here[i], 0), c]).sort(([a], [b]) => b - a).slice(0, 3).map(([, c]) => c).sort();
      assert.deepEqual(near, best, `the nearest three on the globe to “${question({ other }, q)}”`);
      const went = walk(q, other);
      assert.deepEqual([...went.best].sort(), best, `where the walk ends for “${question({ other }, q)}”`);
      assert.ok(went.seen.size < 36, `the walk looked at ${went.seen.size} of 42`);
    }
});

// ---------- What the model was sent, and what it wrote ----------

test("rag: there is a recorded answer for everything that can be asked, and no other", () => {
  const prompts = new Map<string, string>();
  for (const { s, q, shown } of looks()) {
    const p = prompt(s, q);
    const key = fingerprint(p);
    assert.equal(prompts.get(key) ?? JSON.stringify(p), JSON.stringify(p), "two prompts share a fingerprint");
    prompts.set(key, JSON.stringify(p));
    const name = `${question(s, q)} ${JSON.stringify(s)}`;
    assert.ok(said(s, q).length > 1, `no answer to ${name}`);
    assert.doesNotMatch(said(s, q), /[\u2010-\u2015[\]{}<>*]/, name);
    assert.ok(close(s, q) && Math.abs(close(s, q)) <= 1, `no score for ${name}`);
    if (!shown) continue;
    const list = pieces(s, q);
    assert.equal(list.map((x) => x.text).join("").replace(/\s+/g, " ").trim(), said(s, q), `the pieces of ${name}`);
    for (const x of list) assert.ok(x.chance >= 0 && x.chance + x.others.reduce((n, o) => n + o.chance, 0) <= 102, `the chances of “${x.text}” in ${name}`);
  }
  assert.deepEqual(Object.keys(saved.said).sort(), [...prompts.keys()].sort());
});

// Each answer was read beside its guide on 2 January 2027, one letter for each question: Right, Partly right, Wrong, Not found or a Guess.
// After a new recording this fails, so that somebody reads the answers before the page says what they are worth.
test("rag: every answer is marked the way a reader marked it", () => {
  const letter = { Right: "R", "Partly right": "P", Wrong: "W", "Not found": "N", "A guess": "G" };
  assert.deepEqual(ROUNDS.map(({ tried: list }, round) => list.map((_, i) => ALL.map((q) => letter[mark(trial(round, i), q)]).join(""))), [
    ["RWWRPWRPWPRWG", "WRWRRWRRRRRWG", "RWPRRWRRRRRRG"],
    ["RWPRRWRRRRRRG", "RRRRRRRRRRRRG", "RRWRRRRRRRRRG"],
    ["RRRRRRRRRRRRG", "RRNNRRRNRRNRR", "RRRRRRRRRRRRR"],
  ]);
  for (const other of both) {
    for (const grown of both) assert.ok(ALL.every((q) => right({ ...BEST, other, grown }, q)), "the assistant as it was kept");
    // What the page says about an answer with no chunks, and with its line covered up
    assert.deepEqual(ALL.filter((q) => right({ ...BEST, other, alone: 1 }, q)), other ? [] : [5]);
    assert.deepEqual(ALL.slice(0, -1).filter((q) => mark({ ...BEST, other, covered: 1 }, q) === "Not found"), other ? [9, 11] : [0, 9, 11]);
  }
  // With nothing repeated, the cut takes Zone 2 away from its price, and the model gives the price of Zone 1
  const bare: Setting = { ...BEST, share: 0 };
  assert.match(said(bare, 0), /^It will cost \$8 a day/);
  assert.match(KEPT.find((d) => d.title === "Travel pass")!.text, /Zone 1 is New Zealand[^.]*costs \$8 a day/);
  assert.deepEqual(TORN.map((q) => mark(bare, q)), ["Partly right", "Wrong"]);
});

test("rag: the picture shows what the model was sent, and nothing that it wasn’t", () => {
  for (const mode of ["", "covered", "alone"] as const)
    for (const need of ALL)
      for (const formal of both) {
        const s: Setting = { ...BEST, other: formal ? 0 : 1, covered: mode === "covered" ? 1 : 0, alone: mode === "alone" ? 1 : 0 };
        const html = drawn({ scene: 6, beat: DONE, mode, need, formal });
        const sent = html.slice(0, html.indexOf('class="answer__out"'));
        assert.deepEqual([...sent.matchAll(/data-fly="c:(\d+)"/g)].map((m) => +m[1]), reads(s, need).map((h) => h.chunk));
        const plain = text(sent.replace(/<span class="cover">[^<]*<\/span>/g, "…"));
        for (const h of reads(s, need)) {
          const { name, text: body } = told(s, need, h.chunk);
          assert.ok(plain.replace(/(… ?)+/g, "… ").includes(`${name} ${body}`.replace(/(… ?)+/g, "… ").trim()), `${name}: ${body}`);
          assert.ok(prompt(s, need).user.includes(body));
        }
        assert.ok(plain.includes(question(s, need)));
      }
  // Its rules are shortened on the page, with dots where something is left out
  const rules = text(drawn({ scene: 6, beat: DONE }));
  for (const part of ["Answer from the chunks below and from nothing else.", RULES[BEST.rules][2]]) assert.ok(RULES[BEST.rules].join(" ").includes(part) && rules.includes(part), part);
  assert.ok(text(drawn({ scene: 6, beat: DONE, mode: "alone" })).includes(ALONE[0]));
});

test("rag: no picture loses a guide or a chunk, or shows one twice", () => {
  const all = (html: string, kind: string): string[] => [...html.matchAll(new RegExp(`data-fly="${kind}:(\\d+)"`, "g"))].map((m) => m[1]).sort((a, b) => +a - +b);
  const numbers = (n: number): string[] => Array.from({ length: n }, (_, i) => String(i));
  for (const beat of [0, 1, 2, DONE]) assert.deepEqual(all(drawn({ scene: 1, beat }), "g"), numbers(22), `extract, beat ${beat}`);
  for (const beat of [0, 1, 2, 3, DONE]) for (const keepOld of both) if (beat < 4) assert.deepEqual(all(drawn({ scene: 2, beat, keepOld }), "g"), numbers(22), `clean, beat ${beat}`);
  for (const bare of both) assert.deepEqual(all(drawn({ scene: 3, beat: DONE, bare }), "c").length >= 42, true);
  for (const beat of [0, 1, 2, DONE]) assert.deepEqual(all(drawn({ scene: 4, beat }), "c"), numbers(42), `store, beat ${beat}`);
  // The best three stand on the globe and in the list
  for (const beat of [0, 1, 2]) assert.deepEqual(all(drawn({ scene: 5, beat }), "c"), numbers(42), `search, beat ${beat}`);
  assert.deepEqual([...new Set(all(drawn({ scene: 5, beat: DONE }), "c"))], numbers(42));
  for (const beat of [0, 1, 2, 3, DONE]) assert.deepEqual(all(drawn({ scene: 7, beat }), "q"), numbers(13), `improve, beat ${beat}`);
  for (const beat of [0, 1, 2, 3, DONE]) assert.deepEqual(all(drawn({ scene: 8, beat }), "q"), numbers(13), `learn, beat ${beat}`);
});

// ---------- The figures that the run gives ----------

test("rag: the figures in the run, and how long it takes", () => {
  const seconds = SCENES.reduce((n, x) => n + x.beats.reduce((a, b) => a + b, 0), 0) / 1000;
  assert.ok(seconds > 105 && seconds < 130, `the whole run takes ${seconds} seconds, and the page says about two minutes`);
  for (const x of SCENES) assert.ok(x.when.length === 2 && x.when.every((beat) => beat < x.beats.length), x.stop);
  assert.deepEqual(SCENES.slice(0, 5).map((x) => x.tally(start)), ["22 guides", "14 kept", "42 chunks", "3 containers", "Best three"]);
  // The question at the top: a cut lands in its rule, the overlap mends it, and its chunk comes first
  const own = rag.QUESTIONS[start.need].answer!;
  assert.equal(own[1] - own[0] + 1, 27);
  const holds = (share: 0 | 20): number => rag.chunks({ length: 60, share, old: 0 }).findIndex(([a, b]) => a <= own[0] && b >= own[1]);
  assert.deepEqual([holds(0), holds(20)], [-1, 10]);
  assert.deepEqual(reads(BEST, start.need).map((h) => h.chunk), [10, 9, 11]);
  assert.equal(cited(BEST, start.need), "Travel pass");
});

test("rag: each round of the tuning keeps the setting with the most right answers", () => {
  const mean = (s: Setting): number => ALL.reduce((n, q) => n + close(s, q), 0) / ALL.length;
  const scores = ROUNDS.map(({ tried: list }, round) => list.map((_, i) => mean(trial(round, i))));
  const many = ROUNDS.map(({ tried: list }, round) => list.map((_, i) => ALL.filter((q) => right(trial(round, i), q)).length));
  const kept = ROUNDS.map(({ tried: list }) => list.findIndex((x) => Object.entries(x).every(([k, v]) => BEST[k as keyof Setting] === v)));
  for (const [round, i] of kept.entries()) assert.deepEqual(many[round].filter((n) => n >= many[round][i]), [many[round][i]], ROUNDS[round].name);
  // The fan closes with each round
  const closer = [scores[0][0], ...kept.map((i, round) => scores[round][i])];
  assert.deepEqual([...closer].sort(), closer);
  // Cosine alone would have kept five chunks, which get one more answer wrong. And it can’t see a wrong price
  assert.deepEqual([kept[1], scores[1].indexOf(Math.max(...scores[1])), many[1][1] - many[1][2]], [1, 2, 1]);
  assert.ok(ROUGH > 0.97 && ROUGH < 1, `a wrong price scores ${ROUGH}`);
  assert.match(checked(BEST, 0), /\$12/);
});

test("rag: the gap in the log, and what fills it", () => {
  assert.equal(GAP, 12);
  assert.match(said(BEST, GAP), /can’t find that/);
  assert.ok(!rag.WORDS.some((w) => /^(ship|cruise|sea)\b/i.test(w)), "no guide says anything about ships");
  const grown: Setting = { ...BEST, grown: 1 };
  assert.match(MISSING.text, /ship/);
  assert.equal(caught(grown, GAP), "whole");
  assert.equal(cited(grown, GAP), MISSING.title);
  assert.equal(reads(grown, GAP)[0].chunk, 42, "the new chunk comes first");
  // The guide that is named under each answer is the one that holds its rule
  for (const q of ALL.slice(0, -1)) for (const other of both) assert.equal(cited({ ...BEST, other }, q), rag.pageOf(answers(BEST, q).now![0]).title, question({ other }, q));
});

// ---------- The test of the search ----------

// Figures written out in sentences, each worked out again from the saved scores.
test("rag: the figures in the steps, questions and breaks", () => {
  const { hits, shortest } = rag;
  assert.deepEqual([rag.PAGES.length, rag.SIZE, rag.WORDS.length, rag.TESTS], [14, 1891, 2153, 12]);
  assert.equal(shortest(start), 60, "it starts at the shortest length that works");
  assert.equal(shortest({ ...start, share: 0 }), 90);
  assert.deepEqual([most(start), most({ ...start, length: 150 })], [180, 427]);
  assert.deepEqual([150, 60, 30].map((length) => hits({ ...start, length })), [12, 12, 7]);
  assert.equal(hits({ ...start, by: "words" }), 9);
  assert.equal(hits({ ...start, by: "words", other: 0 }), 12);
  const old = rag.results({ ...start, old: 1 }).filter((r) => r.kind === "old");
  assert.equal(old.length, 4, "last year’s rule comes first for four questions");
  assert.deepEqual([start.length, start.share, start.k], [opening.length, opening.share, opening.k]);
});

test("rag: what each example says about its question", () => {
  const { outcome, QUESTIONS, TESTS } = rag;
  // A stolen number, at 30 words: the answer stops before its last steps
  const cut = outcome({ ...start, length: 30 }, 8);
  const [first, last] = QUESTIONS[8].answer!;
  assert.equal(cut.kind, "part");
  assert.match(say(first, last), /^Lock the number first/);
  // “A button round her neck” shares no word with the rule about medical alarms
  assert.ok(!rag.terms(QUESTIONS[7].other).some((t) => ["medical", "alarm"].includes(t)));
  assert.notEqual(outcome({ ...start, by: "words" }, 7).kind, "whole");
  // The cruise: no answer, yet a better score than two questions that get their whole answer
  const cruise = outcome(start, TESTS);
  assert.equal(rag.results(start).filter((r) => r.kind === "whole" && r.best < cruise.best).length, 2);
  // The old price comes out on top
  const price = outcome({ ...start, old: 1 }, 0);
  assert.deepEqual([price.kind, price.oldPlace], ["old", 1]);
  assert.match(say(...QUESTIONS[0].old!), /\$10 a day/);
  assert.match(say(...QUESTIONS[0].answer!), /\$12 a day/);
});

test("rag: every score is there, for each way to cut the guides", () => {
  for (const share of [0, 10, 20] as const)
    for (const length of rag.LENGTHS)
      for (const other of both)
        for (const q of ALL) {
          const list = rag.search({ ...start, share, length, other, old: 1 }, q);
          const many = rag.chunks({ length, share, old: 1 }).length;
          assert.ok(list.length === Math.min(12, many) && list.every((x, i) => x.score >= 0 && x.score <= 1 && x.chunk < many && (!i || list[i - 1].score >= x.score)), `${length} words, ${share}%`);
        }
});
