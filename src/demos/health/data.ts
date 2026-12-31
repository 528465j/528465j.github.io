// Every figure on this page, as the Productivity Commission published it in its Closing the Gap repository (CC BY 4.0).
// The dashboard was built on these tables in October 2024. Nothing here is made up, and nothing is rounded again.

export const PLACES = [
  { short: "NSW", name: "New South Wales" },
  { short: "Vic", name: "Victoria" },
  { short: "Qld", name: "Queensland" },
  { short: "WA", name: "Western Australia" },
  { short: "SA", name: "South Australia" },
  { short: "Tas", name: "Tasmania" },
  { short: "ACT", name: "Australian Capital Territory" },
  { short: "NT", name: "Northern Territory" },
] as const;
export const [NSW, VIC, QLD, WA, SA, TAS, ACT, NT] = PLACES.keys();
/** The last column of a survey table is Australia. The last column of the deaths is the Commission’s total for the five in IN_TOTAL. */
export const ALL = PLACES.length;
export const IN_TOTAL = [NSW, QLD, WA, SA, NT];

/** A figure the Commission doesn’t give. Each table below says why. */
type Cell = number | null;
const __ = null;
/** The Commission lists the newest period first. Charts read the other way. */
const oldestFirst = <T>(rows: T[]): T[] => [...rows].reverse();

// ---------- Suicide deaths ----------

const five = (last: number): string => `${last - 4} to ${last}`;
/** Ten periods of five years. Each one shares four of its years with the next, so they can never be added up. */
export const WINDOWS = Array.from({ length: 10 }, (_, i) => five(2013 + i));
/** Sex, age and remoteness are given for the newest five of them. */
export const SPLIT_FROM = 5;

/** Table CtG14A.2: deaths of Aboriginal and Torres Strait Islander people, by period, then place. */
export const DEATHS: number[][] = oldestFirst([
  [276, 84, 322, 198, 51, 14, 10, 130, 977],
  [252, 68, 318, 179, 51, 10, 11, 129, 929],
  [236, 57, 310, 179, 42, 9, 10, 123, 890],
  [223, 43, 293, 183, 39, 8, 9, 109, 847],
  [196, 37, 260, 199, 37, 3, 7, 108, 800],
  [173, 34, 249, 195, 45, 6, 7, 105, 767],
  [150, 34, 227, 202, 38, 6, 6, 105, 722],
  [128, 35, 221, 191, 44, 5, 5, 114, 698],
  [108, 31, 195, 179, 43, 3, 1, 126, 651],
  [104, 28, 190, 157, 37, 4, 2, 115, 603],
]);
/** The same table: deaths per 100,000 people, adjusted for age. Not published for Victoria, Tasmania or the ACT. */
export const RATE: Cell[][] = oldestFirst([
  [22.8, __, 28.1, 38.1, 23.9, __, __, 31.6, 27.6],
  [20.8, __, 28.1, 34.7, 24.0, __, __, 30.9, 26.4],
  [19.8, __, 28.0, 33.3, 20.9, __, __, 29.0, 25.6],
  [19.5, __, 26.6, 34.6, 20.4, __, __, 25.6, 24.8],
  [17.5, __, 24.2, 38.2, 21.2, __, __, 25.9, 23.9],
  [15.7, __, 24.4, 38.0, 25.3, __, __, 25.6, 23.4],
  [14.1, __, 22.8, 39.8, 21.6, __, __, 26.2, 22.4],
  [12.4, __, 22.6, 39.4, 25.8, __, __, 28.1, 22.2],
  [10.8, __, 21.1, 38.1, 24.6, __, __, 31.6, 21.3],
  [11.0, __, 20.7, 34.4, 20.4, __, __, 29.1, 20.2],
]);
/** The same table, for non-Indigenous people. */
export const RATE_NON: Cell[][] = oldestFirst([
  [10.5, __, 14.4, 12.9, 12.4, __, __, 13.5, 12.2],
  [10.6, __, 14.8, 13.4, 12.3, __, __, 13.6, 12.4],
  [10.5, __, 14.6, 13.6, 12.7, __, __, 14.5, 12.4],
  [10.7, __, 14.9, 13.7, 12.7, __, __, 15.9, 12.6],
  [10.7, __, 14.7, 13.2, 12.9, __, __, 16.2, 12.5],
  [10.4, __, 14.4, 12.9, 12.7, __, __, 15.0, 12.2],
  [10.1, __, 13.8, 12.6, 12.6, __, __, 14.4, 11.8],
  [9.8, __, 13.5, 12.4, 12.4, __, __, 13.2, 11.5],
  [9.4, __, 12.9, 12.0, 12.1, __, __, 11.8, 11.1],
  [9.0, __, 12.6, 11.9, 11.5, __, __, 11.7, 10.7],
]);

export const SEXES = ["Males", "Females"] as const;
/** Table CtG14A.4: by sex, then period, then place. */
export const BY_SEX: number[][][] = [
  [
    [206, 57, 234, 144, 36, 11, 7, 91],
    [195, 46, 234, 123, 32, 8, 8, 92],
    [187, 38, 231, 121, 28, 6, 7, 92],
    [172, 28, 222, 125, 24, 2, 7, 80],
    [152, 24, 201, 143, 19, 4, 6, 73],
  ],
  [
    [70, 27, 88, 54, 15, 1, 1, 39],
    [57, 22, 84, 56, 19, 4, 2, 37],
    [51, 19, 81, 57, 14, 3, 4, 31],
    [53, 15, 73, 57, 15, 1, 3, 29],
    [44, 13, 60, 56, 18, 1, 4, 35],
  ],
].map(oldestFirst);

export const AGES = ["5 to 17", "18 to 24", "25 to 34", "35 to 44", "45 and over"] as const;
/** By age group, then period, then place. The Commission prints a dash for none, or a number that rounds to none. */
export const BY_AGE: number[][][] = [
  [
    [18, 1, 31, 14, 2, 0, 0, 12],
    [17, 1, 27, 16, 4, 0, 0, 14],
    [17, 3, 27, 19, 2, 0, 0, 13],
    [19, 3, 24, 22, 1, 3, 0, 14],
    [17, 2, 21, 24, 3, 3, 0, 20],
  ],
  [
    [46, 14, 97, 35, 16, 2, 3, 45],
    [50, 11, 106, 31, 16, 1, 5, 44],
    [52, 12, 107, 38, 11, 3, 5, 39],
    [43, 10, 101, 41, 9, 0, 5, 36],
    [40, 7, 89, 48, 6, 0, 5, 29],
  ],
  [
    [73, 31, 84, 77, 14, 6, 3, 32],
    [67, 24, 80, 72, 12, 5, 1, 35],
    [57, 17, 77, 73, 8, 1, 4, 36],
    [61, 12, 78, 71, 7, 1, 4, 31],
    [59, 12, 69, 75, 5, 0, 4, 31],
  ],
  [
    [68, 15, 68, 43, 10, 2, 4, 21],
    [55, 13, 63, 38, 13, 0, 1, 19],
    [48, 12, 63, 31, 12, 1, 3, 21],
    [45, 11, 56, 32, 12, 2, 1, 16],
    [33, 10, 52, 34, 16, 4, 1, 18],
  ],
  [
    [71, 22, 42, 29, 9, 3, 2, 20],
    [63, 18, 42, 22, 7, 3, 4, 17],
    [64, 15, 38, 17, 7, 4, 0, 14],
    [57, 9, 36, 16, 7, 3, 0, 12],
    [47, 6, 30, 18, 7, 1, 0, 10],
  ],
].map(oldestFirst);

export const AREAS = ["Major cities", "Inner and outer regional", "Remote and very remote"] as const;
/** Table CtG14A.8: by remoteness, then period, then place. A gap means the place has no areas of that kind. */
export const BY_AREA: Cell[][][] = [
  [
    [124, 38, 98, 75, 35, __, 10, __],
    [108, 28, 89, 69, 32, __, 11, __],
    [101, 23, 94, 66, 27, __, 10, __],
    [93, 12, 91, 70, 24, __, 9, __],
    [77, 10, 85, 76, 23, __, 7, __],
  ],
  [
    [140, 40, 173, 34, 11, 14, 0, 32],
    [134, 33, 179, 27, 13, 10, 0, 28],
    [131, 29, 163, 24, 11, 8, 0, 26],
    [127, 26, 150, 26, 11, 7, 0, 18],
    [113, 25, 131, 28, 9, 2, 0, 18],
  ],
  [
    [9, 0, 51, 85, 2, 0, __, 91],
    [8, 0, 49, 79, 3, 0, __, 94],
    [5, 0, 54, 84, 2, 0, __, 89],
    [4, 0, 53, 83, 2, 0, __, 86],
    [6, 0, 44, 91, 1, 0, __, 85],
  ],
].map(oldestFirst);

// ---------- Surveys. Each percentage comes with its 95% margin, and the last column is Australia ----------

export interface Asked {
  /** The percentage of people, and its margin. */
  share: Cell[];
  margin: Cell[];
  /** How many people that is, in thousands. */
  people: Cell[];
}

/** Table SE14d.1: adults with high or very high distress on the Kessler 5 scale, and the rest with a score. */
export const DISTRESS: Asked = {
  share: [30.2, 36.2, 30.7, 32.4, 37.1, 31.1, 29.2, 26.9, 31.1],
  margin: [4.4, 5.4, 6.1, 5.7, 8.4, 6.4, 13.2, 5.2, 2.4],
  people: [48.8, 12.8, 40.2, 18.9, 9.3, 5.6, 1.4, 12.4, 149.4],
};
export const DISTRESS_LOW: Asked = {
  share: [69.2, 63.8, 67.0, 63.0, 62.5, 66.7, 68.8, 70.1, 67.1],
  margin: [4.5, 5.5, 5.1, 6.1, 8.3, 6.6, 13.4, 5.6, 2.3],
  people: [112.0, 22.6, 87.8, 36.8, 15.7, 12.0, 3.3, 32.3, 322.4],
};
/** The same table, for non-Indigenous adults, who were asked a year earlier. */
export const DISTRESS_NON: Asked = {
  share: [13.3, 14.6, 13.6, 13.1, 13.7, 13.9, 13.1, 10.9, 13.7],
  margin: [1.6, 1.5, 1.8, 1.7, 2.3, 1.8, 2.7, 2.6, 0.6],
  people: [743.4, 678.8, 467.6, 237.2, 176.4, 52.1, 39.1, 12.6, 2405.2],
};
export const DISTRESS_LOW_NON: Asked = {
  share: [86.2, 85.1, 86.4, 86.9, 86.2, 85.8, 86.4, 87.9, 86.0],
  margin: [1.4, 1.3, 1.8, 1.5, 2.4, 1.9, 2.6, 2.2, 0.7],
  people: [4834.1, 3967.6, 2968.7, 1579.1, 1106.3, 321.4, 257.4, 101.3, 15138.3],
};

/** 1 marks an estimate to use with caution, and 2 one that the Commission calls too unreliable for most uses. */
export type Rough = 0 | 1 | 2;
export const REASONS = ["Too busy", "Time and getting there", "Cultural safety", "Affordability", "Another reason"] as const;
export interface Missed extends Asked {
  rough: Rough[];
  /** People who gave each reason, in thousands. One person can give several. */
  reasons: Cell[][];
  reasonRough: Rough[][];
}
/** Table SE14e.1: Aboriginal and Torres Strait Islander people who needed a GP in the past 12 months and didn’t go. */
export const GP: Missed = {
  share: [12.8, 18.9, 10.9, 11.0, 15.3, 19.1, 24.7, 7.0, 12.5],
  margin: [3.0, 4.3, 2.1, 2.4, 4.0, 4.6, 9.5, 2.2, 1.2],
  people: [34.7, 11.4, 25.0, 11.0, 6.6, 5.7, 1.9, 5.1, 102.0],
  rough: [0, 0, 0, 0, 0, 0, 0, 0, 0],
  reasons: [
    [11.0, 3.5, 7.8, 4.0, 2.7, 2.0, 0.7, 2.0, 33.5],
    [9.7, 4.1, 5.9, 4.1, 1.5, 1.5, 0.9, 1.7, 29.5],
    [5.2, 1.5, 3.8, 1.9, 0.7, 1.1, 0.5, 0.7, 14.8],
    [1.1, 0.9, 1.1, 2.0, 0.4, 1.2, 0.2, 0.1, 7.5],
    [18.4, 6.0, 11.5, 3.7, 3.6, 2.1, 0.6, 1.4, 47.1],
  ],
  reasonRough: [
    [0, 0, 0, 0, 0, 1, 1, 1, 0],
    [0, 0, 0, 0, 0, 0, 1, 0, 0],
    [0, 1, 1, 1, 1, 1, 2, 1, 0],
    [2, 1, 2, 1, 2, 0, 2, 2, 0],
    [0, 0, 0, 1, 0, 0, 1, 1, 0],
  ],
};
/** Table SE14e.2: the same question about a counsellor, asked of adults. */
export const COUNSELLOR: Missed = {
  share: [11.1, 11.3, 7.7, 10.1, 16.3, 10.6, 18.8, 3.5, 9.6],
  margin: [3.2, 4.0, 2.5, 3.5, 6.1, 4.6, 10.4, 1.4, 1.4],
  people: [17.8, 4.0, 10.1, 5.9, 4.1, 1.9, 0.9, 1.6, 46.2],
  rough: [0, 0, 0, 0, 0, 0, 1, 0, 0],
  reasons: [
    [6.1, 1.0, 4.4, 1.6, 1.2, 0.6, 0.3, 0.6, 16.2],
    [3.4, 0.9, 2.7, 1.1, 0.9, 0.3, 0.4, 0.3, 10.3],
    [2.1, 1.1, 1.9, 2.3, 1.1, 0.5, 0.2, 0.4, 9.3],
    [2.2, 1.4, 1.5, 1.1, 0.5, 0.2, 0.2, 0, 6.3],
    [8.5, 2.0, 5.3, 2.5, 2.7, 0.9, 0.4, 1.0, 22.1],
  ],
  reasonRough: [
    [0, 1, 1, 1, 1, 2, 1, 1, 0],
    [1, 2, 1, 1, 1, 1, 2, 1, 0],
    [1, 1, 1, 1, 1, 1, 2, 1, 0],
    [1, 1, 2, 1, 1, 2, 1, 0, 0],
    [0, 0, 0, 1, 0, 0, 1, 1, 0],
  ],
};

export const PREJUDICE_YEARS = ["2018", "2020", "2022"];
/** Table SE14g.1: adults who met racial prejudice in the past 6 months, by year, then place. The ACT and the NT start in 2022. */
export const PREJUDICE: Asked[] = [
  { share: [43, 51, 33, 49, 57, 35, __, __, 43], margin: [6, 12, 6, 15, 20, 12, __, __, 4], people: [55.568, 14.658, 35.694, 22.423, 11.698, 5.013, __, __, 165.7] },
  { share: [57, 71, 47, 45, 63, 35, __, __, 52], margin: [8, 14, 9, 16, 20, 13, __, __, 4], people: [73.365, 20.625, 50.838, 20.772, 12.929, 5.027, __, __, 201.317] },
  { share: [61, 60, 55, 72, 62, 33, 76, 72, 60], margin: [9, 12, 10, 24, 19, 12, 24, 23, 5], people: [103.325, 24.515, 77.678, 39.617, 16.092, 6.14, 4.377, 29.217, 300.644] },
];
/** The same question, put to the general community. */
export const PREJUDICE_NON: Asked[] = [
  { share: [20, 21, 18, 24, 14, 9, 18, 39, 20], margin: [2, 2, 2, 3, 2, 1, 3, 7, 1], people: [1110.891, 897.791, 592.63, 430.016, 169.337, 33.793, 51.263, 58.557, 3392.865] },
  { share: [23, 18, 22, 23, 17, 17, 26, 39, 21], margin: [2, 2, 2, 3, 2, 2, 5, 8, 1], people: [1231.283, 793.194, 723.951, 406.916, 213.239, 62.33, 76.748, 59.773, 3580.41] },
  { share: [25, 25, 22, 31, 22, 21, 31, 55, 25], margin: [2, 2, 2, 4, 3, 3, 5, 9, 1], people: [1498.074, 1191.509, 826.288, 595.388, 298.316, 90.611, 105.077, 88.756, 4785.376] },
];

// ---------- Life expectancy at birth. Published for four places and Australia ----------

export const LIFE_PLACES = [NSW, QLD, WA, NT, ALL];
/** The first four are measured. The last two are the Commission’s estimates, from a straight line through the first four. */
export const LIFE_PERIODS = ["2005 to 2007", "2010 to 2012", "2015 to 2017", "2020 to 2022", "2025 to 2027", "2030 to 2032"];
export const MEASURED = 4;
type Years = [years: number, lower: number, upper: number];
/** Aboriginal and Torres Strait Islander people, with 95% limits: by sex, then period, then LIFE_PLACES. */
export const LIFE: Years[][][] = [
  [
    [[73.8, 72.8, 74.8], [72.9, 72.0, 73.8], [68.9, 66.5, 71.3], [65.6, 64.4, 66.8], [71.9, 71.1, 72.7]],
    [[72.7, 71.7, 73.7], [72.8, 71.8, 73.8], [68.0, 66.7, 69.3], [66.9, 66.0, 67.8], [71.5, 70.7, 72.3]],
    [[70.5, 69.0, 72.0], [68.7, 67.3, 70.1], [65.0, 63.4, 66.6], [63.4, 61.3, 65.5], [69.1, 67.8, 70.4]],
    [[68.3, 66.3, 70.3], [67.1, 65.6, 68.6], [64.5, 62.9, 66.1], [61.5, 60.1, 62.9], [67.5, 66.1, 68.9]],
  ] as Years[][],
  [
    [[77.9, 77.1, 78.7], [76.6, 75.8, 77.4], [72.6, 70.5, 74.7], [69.4, 68.5, 70.3], [75.6, 74.9, 76.3]],
    [[77.1, 76.2, 78.0], [76.9, 76.0, 77.8], [72.5, 71.3, 73.7], [69.4, 68.6, 70.2], [75.4, 74.7, 76.1]],
    [[74.6, 73.3, 75.9], [74.4, 73.2, 75.6], [70.2, 68.8, 71.6], [68.7, 66.8, 70.6], [73.7, 72.5, 74.9]],
    [[74.0, 72.3, 75.7], [72.7, 71.4, 74.0], [70.0, 68.5, 71.5], [69.4, 68.1, 70.7], [73.1, 71.9, 74.3]],
  ] as Years[][],
].map(oldestFirst);
/** Non-Indigenous people. The Commission gives no limits for these. */
export const LIFE_NON: number[][][] = [
  [
    [80.6, 80.2, 81.2, 79.1, 80.6],
    [80.2, 79.8, 80.3, 78.2, 80.2],
    [79.8, 79.4, 80.1, 77.8, 79.7],
    [78.8, 78.8, 79.2, 75.5, 78.9],
  ],
  [
    [83.8, 83.5, 84.3, 83.2, 83.8],
    [83.5, 83.2, 83.8, 82.6, 83.4],
    [83.1, 83.0, 83.7, 83.1, 83.1],
    [82.6, 82.7, 82.9, 81.0, 82.6],
  ],
].map(oldestFirst);
/** The published gap in years. It is worked out before rounding, so it can sit 0.1 away from a sum of the rows above. */
export const GAP: number[][][] = [
  [
    [6.8, 7.4, 12.3, 13.5, 8.8],
    [7.5, 7.0, 12.2, 11.3, 8.7],
    [9.3, 10.8, 15.1, 14.4, 10.6],
    [10.5, 11.8, 14.7, 14.0, 11.4],
  ],
  [
    [5.9, 7.0, 11.7, 13.8, 8.1],
    [6.3, 6.2, 11.2, 13.2, 8.0],
    [8.5, 8.6, 13.5, 14.4, 9.4],
    [8.6, 10.0, 12.9, 11.6, 9.6],
  ],
].map(oldestFirst);
/** 95% limits of the gap. The Commission gives them for 2020 to 2022 alone. */
export const GAP_LIMITS: [number, number][][] = [
  [[5.3, 8.3], [6.0, 8.8], [9.7, 14.9], [12.1, 14.9], [7.1, 10.5]],
  [[4.5, 7.3], [5.7, 8.3], [9.5, 13.9], [12.7, 14.9], [6.5, 9.5]],
];
/** The Commission’s own straight-line estimates of the gap, by sex, then period, then LIFE_PLACES. */
export const ESTIMATE: number[][][] = [
  [
    [4.0, 3.3, 10.1, 11.7, 6.5],
    [5.3, 5.0, 11.1, 12.1, 7.5],
    [6.6, 6.7, 12.1, 12.6, 8.4],
    [7.9, 8.4, 13.1, 13.1, 9.4],
    [9.2, 10.1, 14.1, 13.5, 10.4],
    [10.5, 11.8, 15.1, 14.0, 11.3],
  ],
  [
    [3.7, 4.0, 10.3, 15.1, 6.7],
    [4.8, 5.1, 10.9, 14.6, 7.3],
    [5.8, 6.3, 11.5, 14.0, 7.9],
    [6.8, 7.4, 12.0, 13.5, 8.5],
    [7.8, 8.5, 12.6, 13.0, 9.1],
    [8.9, 9.7, 13.2, 12.4, 9.7],
  ],
].map(oldestFirst);
