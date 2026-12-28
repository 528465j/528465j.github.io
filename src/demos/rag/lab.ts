import { num } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import type { State } from "./demo.ts";
import { QUESTIONS, SIZE, TESTS, WORDS, outcome, passages, ranked, scoresFor, span, type Span } from "./model.ts";

/** The answers in play: this year's, and last year's when those pages were left in. */
const answers = (s: State): { q: number; edition: string; at: Span }[] =>
  QUESTIONS.slice(0, TESTS).flatMap(({ answer, old }, q) => [{ q, edition: "this year", at: answer! }, ...(s.old && old ? [{ q, edition: "last year", at: old }] : [])]);

export const lab: Lab<State> = {
  tables(s) {
    const last = s.old ? WORDS.length : SIZE;
    return [
      { name: "words", columns: ["word_id integer", "word text"], rows: WORDS.slice(0, last).map((w, i) => [i + 1, w]) },
      { name: "documents", columns: ["edition text", "first_word integer", "last_word integer"], rows: [["this year", 1, SIZE], ...(s.old ? [["last year", SIZE + 1, last]] : [])] },
      { name: "answers", columns: ["question_id integer", "edition text", "first_word integer", "last_word integer"], rows: answers(s).map((a) => [a.q + 1, a.edition, a.at[0] + 1, a.at[1] + 1]) },
      {
        name: "scores",
        columns: ["question_id integer", "passage_id integer", "score real"],
        rows: Array.from({ length: TESTS }, (_, q) => {
          const scores = scoresFor(s, q);
          return ranked(scores).map((p) => [q + 1, p + 1, scores[p]]);
        }).flat(),
      },
    ];
  },
  params: (s) => ({ ":length": s.length, ":shared": Math.round((s.length * s.share) / 100), ":passages_read": s.k }),
  about: (s) => `Cuts ${num(s.old ? WORDS.length : SIZE)} words into ${passages(s).length} passages, takes the best ${s.k === 1 ? "one" : s.k} for each of ${TESTS} questions, and looks for every word of the answer.`,
  agree(rows, s) {
    const list = passages(s);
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
