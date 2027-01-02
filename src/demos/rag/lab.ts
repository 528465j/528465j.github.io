import { num } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import type { State } from "./demo.ts";
import { OLD_PAGES, PAGES, QUESTIONS, SIZE, TESTS, WORDS, chunks, outcome, search, span, type Span } from "./model.ts";

/** The answers in play: this year's, and last year's when those guides were left in. */
const answers = (s: State): { q: number; edition: string; at: Span }[] =>
  QUESTIONS.slice(0, TESTS).flatMap(({ answer, old }, q) => [{ q, edition: "this year", at: answer! }, ...(s.old && old ? [{ q, edition: "last year", at: old }] : [])]);

export const lab: Lab<State> = {
  tables(s) {
    const last = s.old ? WORDS.length : SIZE;
    return [
      { name: "words", columns: ["word_id integer", "word text"], rows: WORDS.slice(0, last).map((w, i) => [i + 1, w]) },
      { name: "guides", columns: ["title text", "edition text", "first_word integer", "last_word integer"], rows: [...PAGES.map((p) => [p.title, "this year", p.at[0] + 1, p.at[1] + 1]), ...(s.old ? OLD_PAGES.map((p) => [p.title, "last year", p.at[0] + 1, p.at[1] + 1]) : [])] },
      { name: "answers", columns: ["question_id integer", "edition text", "first_word integer", "last_word integer"], rows: answers(s).map((a) => [a.q + 1, a.edition, a.at[0] + 1, a.at[1] + 1]) },
      {
        name: "scores",
        columns: ["question_id integer", "chunk_id integer", "score real"],
        rows: Array.from({ length: TESTS }, (_, q) => search(s, q).map((h) => [q + 1, h.chunk + 1, h.score])).flat(),
      },
    ];
  },
  params: (s) => ({ ":length": s.length, ":shared": Math.round((s.length * s.share) / 100), ":chunks_sent": s.k }),
  about: (s) => `Cuts ${num(s.old ? WORDS.length : SIZE)} words into ${chunks(s).length} chunks, takes the best ${s.k === 1 ? "one" : s.k} for each of ${TESTS} questions, and looks for every word of the answer.`,
  agree(rows, s) {
    const list = chunks(s);
    const want = new Map(
      answers(s).map(({ q, edition, at }) => {
        const { read } = outcome(s, q);
        const places = span(at).map((w) => read.findIndex((p) => w >= list[p][0] && w <= list[p][1]) + 1).filter(Boolean);
        return [`${q + 1} ${edition}`, `${at[1] - at[0] + 1} ${places.length} ${places.length ? Math.min(...places) : null}`];
      }),
    );
    const same = rows.length === want.size && rows.every((r) => want.get(`${r.question_id} ${r.edition}`) === `${r.answer_words} ${r.words_read} ${r.best_place}`);
    return same ? `All ${rows.length} answers agree with the demo.` : "The answers do not match the demo.";
  },
};
