// The one survey a visitor sends through the pipeline, and the guards that can stop it.
import { SURVEYS, TEAM, TODAY, surveyId, type Survey } from "./data.ts";
import type { State } from "./demo.ts";

/** The stops along the tape. A survey counts in the report once it gets that far. */
export const [INPUTS, FABRIC, MODEL, REPORT, SHAREPOINT, PEOPLE] = [0, 1, 2, 3, 4, 5];

export type Fault = "" | "twice" | "range" | "stranger";
export const sentId = surveyId(SURVEYS.length + 1);
/** The survey on the tape, as the visitor set it. */
export const sentSurvey = (s: State): Survey => ({ id: sentId, date: TODAY, month: 5, who: s.to, score: s.answer });
/** The survey, once the report has it. */
export const arrived = (s: State): Survey | undefined => (s.stop >= REPORT && !s.fault ? sentSurvey(s) : undefined);
export const nameOf = (who: number): string => TEAM[who];
