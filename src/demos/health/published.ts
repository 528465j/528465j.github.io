// Published figures for Aboriginal and Torres Strait Islander people. Nothing here is made up.
// They were read out of two Productivity Commission files by a script, not typed: the Closing the Gap data for
// outcome 14 (July 2026) and the Report on Government Services 2026, section 13. Both are CC BY 4.0.
// Order: NSW, Vic, Qld, WA, SA, Tas, NT. The ACT is left out because its 2022-23 survey figures aren't published.

export interface Published {
  year: string;
  /** Closing the Gap table SE14d.1, from the ABS health survey: thousands of adults, by distress in the past 4 weeks. */
  high: number[];
  lower: number[];
  noScore: number[];
  /** The same table: the percentage in high or very high distress, its 95% margin, and the percentage with no score. */
  share: number[];
  shareMargin: number[];
  blank: number[];
  /** Table SE14e.2, the same survey: the percentage of adults who needed a counsellor in the past 12 months and didn't go. */
  missed: number[];
  missedMargin: number[];
  /** Report table 13A.16: the percentage of people who had mental health care through Medicare or Veterans' Affairs, adjusted for age. */
  care: number[];
  /** The same table: the percentage seen by the state or territory's own mental health services. */
  teams: number[];
  /** Australia. */
  all: { high: number; lower: number; noScore: number; share: number; blank: number; missed: number; care: number };
}

export const NOW: Published = {
  year: "2022-23",
  high: [57.5, 18.7, 47.7, 17.7, 10.2, 6.9, 12.1],
  lower: [135, 27.5, 108.2, 44.5, 19.3, 14.4, 30.7],
  noScore: [4.2, 1, 5, 6.4, 1.1, 0.4, 3.9],
  share: [29.2, 39.8, 29.7, 26, 33.3, 31.7, 25.7],
  shareMargin: [5.4, 6.4, 6.1, 6.5, 9.5, 8.4, 4.2],
  blank: [2.1, 2.1, 3.1, 9.4, 3.6, 1.8, 8.3],
  missed: [13.3, 18.2, 13.7, 12.2, 13.8, 12.6, 6.4],
  missedMargin: [3.5, 4.6, 4.8, 5.3, 8, 7.4, 3.1],
  care: [15.8, 19.3, 11.9, 7.6, 12.4, 13.1, 3.1],
  teams: [7, 5.9, 6.3, 7.4, 7.2, 4.2, 4.6],
  all: { high: 174.6, lower: 381.5, noScore: 22.2, share: 30.2, blank: 3.8, missed: 13.3, care: 12.4 },
};

export const BEFORE: Published = {
  year: "2018-19",
  high: [48.8, 12.8, 40.2, 18.9, 9.3, 5.6, 12.4],
  lower: [112, 22.6, 87.8, 36.8, 15.7, 12, 32.3],
  noScore: [1, 0.1, 3.4, 2.8, 0.3, 0.2, 1.4],
  share: [30.2, 36.2, 30.7, 32.4, 37.1, 31.1, 26.9],
  shareMargin: [4.4, 5.4, 6.1, 5.7, 8.4, 6.4, 5.2],
  blank: [0.6, 0.3, 2.6, 4.8, 1.2, 1.1, 3],
  missed: [11.1, 11.3, 7.7, 10.1, 16.3, 10.6, 3.5],
  missedMargin: [3.2, 4, 2.5, 3.5, 6.1, 4.6, 1.4],
  care: [17.9, 23, 14, 8.6, 14.6, 14.8, 2.9],
  teams: [5.6, 3.9, 5.7, 7.3, 7.5, 2.9, 4.5],
  all: { high: 149.4, lower: 322.4, noScore: 9.4, share: 31.1, blank: 2, missed: 9.6, care: 14.2 },
};

/** ABS state summaries of the 2022-23 survey: the percentage of people aged 15 and over who used a health service for their mental health. */
export const USED = [25, 37, 26, 27, 37, 35, 17];

/** The Australian Institute of Health and Welfare on the same survey, for the same measure as `share`. */
export const AIHW = { wa: 29, all: 31 };
