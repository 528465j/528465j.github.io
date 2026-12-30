// The one survey a visitor sends through the pipeline, and the guards that can stop it.
import { STRANGER, SURVEYS, TEAM, TODAY, staffId, surveyId, type Survey } from "./data.ts";
import type { State } from "./demo.ts";

/** The stops along the tape. A survey counts in the report once it gets that far. */
export const [INPUTS, FABRIC, MODEL, REPORT, SHAREPOINT, PEOPLE] = [0, 1, 2, 3, 4, 5];

/** The same survey sent twice, an answer that isn’t on the scale, or a person who isn’t on the team list. */
export type Fault = "" | "twice" | "range" | "stranger";
export const TOO_HIGH = 11;
export const sentId = surveyId(SURVEYS.length + 1);
/** Held back: it never reaches the model. A second copy is dropped, so that survey still goes on, once. */
export const held = (s: State): boolean => s.fault === "range" || s.fault === "stranger";
/** The survey on the tape, as the visitor set it. */
export const sentSurvey = (s: State): Survey => ({ id: sentId, date: TODAY, month: 5, who: s.to, score: s.fault === "range" ? TOO_HIGH : s.answer });
/** The ID that comes with it. */
export const sentStaff = (s: State): string => (s.fault === "stranger" ? STRANGER : staffId(s.to));
/** The survey, once the report has it. */
export const arrived = (s: State): Survey | undefined => (s.stop >= REPORT && !held(s) ? sentSurvey(s) : undefined);
export const nameOf = (who: number): string => TEAM[who];
