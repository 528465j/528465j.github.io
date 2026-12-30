// The SQL behind the report. The page shows this text, runs it, and the tests run it too.
import { STARS, SURVEYS, TEAM, staffId } from "./data.ts";
import type { State } from "./demo.ts";
import { sentStaff, sentSurvey } from "./sent.ts";
import type { Table } from "../lib/lab.ts";

const LATEST = `WITH latest AS (
    SELECT SurveyID, SurveyDate,
           ConsultantID, Score,
           ROW_NUMBER() OVER (
               PARTITION BY SurveyID
               ORDER BY LoadedAt DESC
           ) AS copy_no
    FROM dbo.survey_export
)`;
export const QUERIES = {
  clean: {
    name: "Surveys",
    sql: `-- Each survey once, with its label
${LATEST}
SELECT l.SurveyID, l.SurveyDate,
       l.ConsultantID, l.Score,
       CASE
           WHEN l.Score >= 9 THEN 'Advocate'
           WHEN l.Score >= 7 THEN 'Passive'
           ELSE 'Detractor'
       END AS Category
FROM latest AS l
INNER JOIN dbo.team_list AS t
    ON t.ConsultantID = l.ConsultantID
WHERE l.copy_no = 1
  AND l.Score BETWEEN 0 AND 10
ORDER BY l.SurveyID DESC;`,
  },
  held: {
    name: "Held back",
    sql: `-- What stays out of the report, and why
${LATEST}
SELECT l.SurveyID, l.ConsultantID, l.Score,
       CASE
           WHEN l.copy_no > 1 THEN 'An older copy'
           WHEN t.ConsultantID IS NULL
               THEN 'Not on the team list'
           ELSE 'Not an answer from 0 to 10'
       END AS Reason
FROM latest AS l
LEFT JOIN dbo.team_list AS t
    ON t.ConsultantID = l.ConsultantID
WHERE l.copy_no > 1
   OR t.ConsultantID IS NULL
   OR l.Score NOT BETWEEN 0 AND 10;`,
  },
} as const;
export type Query = keyof typeof QUERIES;

const TIMES = ["18:00", "19:00"];
/** The three inputs as they arrive, with the visitor’s survey in the last row, or the last two. */
export function inputs(s: State): Table[] {
  const mine = sentSurvey(s);
  const copies = s.fault === "twice" ? TIMES : TIMES.slice(0, 1);
  return [
    {
      name: "dbo.survey_export",
      columns: ["SurveyID text", "SurveyDate text", "ConsultantID text", "Score integer", "LoadedAt text"],
      rows: [...SURVEYS.map((x) => [x.id, x.date, staffId(x.who), x.score, `${x.date} ${TIMES[0]}`]), ...copies.map((t) => [mine.id, mine.date, sentStaff(s), mine.score, `${mine.date} ${t}`])],
    },
    { name: "dbo.team_list", columns: ["ConsultantID text", "ConsultantName text"], rows: TEAM.map((name, who) => [staffId(who), name]) },
    { name: "dbo.star_targets", columns: ["Stars integer", "ScoreNeeded integer"], rows: STARS.map(([n, cut]) => [n, cut]) },
  ];
}
