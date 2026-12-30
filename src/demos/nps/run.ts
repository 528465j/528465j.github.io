// Runs the SQL on the page, in the visitor’s browser, and compares its rows with the report’s.
import { count, num } from "../lib/html.ts";
import type { Mounted } from "../lib/frame.ts";
import { answer, type Answer } from "../lib/lab.ts";
import { SURVEYS, staffId } from "./data.ts";
import type { State } from "./demo.ts";
import { kindOf } from "./model.ts";
import { QUERIES, inputs, type Query } from "./query.ts";
import { held, sentStaff, sentSurvey } from "./sent.ts";

/** What each query should give, worked out without any SQL. */
export function expected(tab: Query, s: State): Answer[] {
  const x = sentSurvey(s);
  if (tab === "held") {
    const Reason = { twice: "An older copy", range: "Not an answer from 0 to 10", stranger: "Not on the team list", "": "" }[s.fault];
    return s.fault ? [{ SurveyID: x.id, ConsultantID: sentStaff(s), Score: x.score, Reason }] : [];
  }
  return [...SURVEYS, ...(held(s) ? [] : [x])].reverse().map((r) => ({ SurveyID: r.id, SurveyDate: r.date, ConsultantID: staffId(r.who), Score: r.score, Category: kindOf(r.score) }));
}
export const same = (a: Answer[], b: Answer[]): boolean => a.length === b.length && a.every((r, i) => Object.keys(b[i]).every((k) => r[k] === b[i][k]));

export function wire(live: Mounted<State>): void {
  document.addEventListener("click", async (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>("[data-query]");
    if (!button) return;
    const tab = button.dataset.query as Query;
    live.change({ ran: "Starting SQLite in your browser." }, false);
    const s = live.get();
    try {
      const { rows, ms } = await answer(QUERIES[tab].sql, inputs(s));
      const all = count(rows.length, "row");
      const read = num(inputs(s)[0].rows.length);
      const agree = same(rows, expected(tab, s)) ? (rows.length ? `${all}, and ${rows.length === 1 ? "it matches" : "every one matches"} the report’s own.` : "No rows, as the report expects.") : `${all}, and they don’t match the report’s own.`;
      live.change({ ran: `Read ${read} rows in ${Math.max(1, Math.round(ms))} ms, in your browser. ${agree}` }, false);
    } catch (error) {
      live.change({ ran: `SQLite stopped: ${(error as Error).message}` }, false);
    }
  });
}
