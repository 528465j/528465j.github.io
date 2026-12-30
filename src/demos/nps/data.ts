// A made-up store: 18 people, six months and 1,782 surveys. Nothing here comes from Telstra.

export const MONTHS = ["January", "February", "March", "April", "May", "June"] as const;
export const YEAR = 2026;
/** The quarter each month falls in: 1 for January to March, 2 for April to June. */
export const quarterOf = (month: number): number => Math.floor(month / 3) + 1;
export const TEAM = [..."ABCDEFGHIJKLMNOPQR"];
/** A for A01, K for K11: the ID each system knows a person by. */
export const staffId = (who: number): string => `${TEAM[who]}${String(who + 1).padStart(2, "0")}`;
/** An ID that nobody on the team has. */
export const STRANGER = "Z26";
/** Star rating and the score it takes. The cut-offs are made up. */
export const STARS: [number, number][] = [[3, 40], [4, 55], [5, 70]];

/** Advocates, passives and detractors for each person, January to June. F joined in June, M in April. Q left in March, and L was away in June. */
type Counts = [number, number, number];
const NONE: Counts = [0, 0, 0];
const COUNTS: Counts[][] = [
  [[18, 2, 1], [20, 3, 1], [19, 2, 1], [21, 3, 1], [20, 2, 1], [22, 2, 1]],
  [[12, 4, 2], [14, 4, 2], [12, 5, 3], [15, 4, 2], [14, 5, 1], [15, 5, 1]],
  [[8, 6, 5], [9, 7, 4], [9, 7, 5], [12, 6, 3], [13, 6, 3], [13, 6, 2]],
  [[4, 3, 2], [7, 1, 1], [4, 3, 3], [6, 1, 1], [4, 3, 2], [5, 2, 1]],
  [[20, 6, 3], [22, 6, 3], [21, 6, 5], [24, 5, 3], [25, 5, 2], [26, 4, 2]],
  [NONE, NONE, NONE, NONE, NONE, [4, 0, 0]],
  [[15, 1, 0], [16, 1, 0], [14, 1, 0], [17, 1, 0], [16, 0, 0], [17, 1, 0]],
  [[7, 6, 5], [8, 5, 6], [6, 6, 7], [7, 5, 6], [6, 6, 6], [7, 5, 6]],
  [[5, 6, 6], [7, 6, 5], [10, 5, 4], [12, 5, 2], [14, 4, 1], [15, 3, 1]],
  [[13, 5, 2], [12, 6, 2], [11, 6, 3], [13, 5, 2], [14, 5, 2], [13, 5, 2]],
  [[24, 3, 1], [22, 4, 1], [21, 6, 2], [20, 5, 3], [20, 6, 3], [18, 6, 4]],
  [[12, 3, 1], [13, 3, 2], [12, 4, 2], [13, 3, 1], [6, 1, 0], NONE],
  [NONE, NONE, NONE, [6, 4, 3], [9, 4, 2], [11, 4, 1]],
  [[14, 4, 1], [15, 3, 1], [16, 4, 1], [15, 4, 1], [16, 3, 1], [16, 4, 1]],
  [[14, 3, 1], [13, 4, 2], [12, 4, 4], [11, 5, 4], [11, 5, 5], [10, 6, 5]],
  [[5, 6, 5], [6, 6, 5], [4, 6, 7], [7, 6, 4], [7, 7, 4], [8, 6, 4]],
  [[9, 4, 2], [8, 5, 2], [4, 2, 1], NONE, NONE, NONE],
  [[6, 1, 0], [7, 0, 0], [5, 1, 0], [6, 1, 0], [8, 1, 0], [7, 0, 0]],
];

/** One answer to “How likely are you to recommend us?”, from 0 to 10. */
export interface Survey {
  id: string;
  /** As 2026-06-30. */
  date: string;
  month: number;
  who: number;
  score: number;
}

const DAYS = [31, 28, 31, 30, 31, 30];
/** The answers each kind of person gives, in turn. */
const SCORES = [[10, 9, 10], [8, 7], [5, 3, 6, 0, 4]];
const two = (n: number): string => String(n).padStart(2, "0");
export const surveyId = (n: number): string => `S${1000 + n}`;

export const SURVEYS: Survey[] = COUNTS.flatMap((months, who) =>
  months.flatMap((counts, month) => {
    let nth = 0;
    return counts.flatMap((n, kind) =>
      Array.from({ length: n }, (_, i) => {
        // Spread over the month, so no two people have the same days.
        const day = 1 + ((nth++ * 7 + who * 5) % DAYS[month]);
        return { id: "", date: `${YEAR}-${two(month + 1)}-${two(day)}`, month, who, score: SCORES[kind][i % SCORES[kind].length] };
      }),
    );
  }),
)
  .sort((a, b) => (a.date === b.date ? a.who - b.who : a.date < b.date ? -1 : 1))
  .map((s, i) => ({ ...s, id: surveyId(i + 1) }));

/** The last day in the data. A survey sent from the page arrives on it. */
export const TODAY = `${YEAR}-06-30`;
export const asDate = (iso: string): string => `${+iso.slice(8)} ${MONTHS[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
