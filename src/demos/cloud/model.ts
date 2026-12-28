// The report's 21 ratings, and what they add up to once each criterion has a weight.

export type Rating = "best" | "adequate" | "worst";
export const PLATFORMS = ["Snowflake", "Azure Synapse", "Amazon Redshift"] as const;
export const POINTS: Record<Rating, number> = { best: 2, adequate: 1, worst: 0 };

export interface Criterion {
  name: string;
  /** For places where the full name doesn't fit. */
  short: string;
  /** One rating for each platform, in the order above, with the report's reason in a few words. */
  ratings: [Rating, string][];
}

export const CRITERIA: Criterion[] = [
  {
    name: "Cloud platform flexibility",
    short: "Flexibility",
    ratings: [
      ["best", "It runs on AWS, Microsoft Azure and Google Cloud, which helps avoid being locked in to one vendor."],
      ["adequate", "It only runs on Azure, so moving to another cloud later would be harder."],
      ["adequate", "It only runs on AWS, so workloads are hard to move to another cloud."],
    ],
  },
  {
    name: "Data integration and loading",
    short: "Loading",
    ratings: [
      ["best", "It loads CSV, JSON, Avro, Parquet and XML through a web page or simple commands."],
      ["worst", "Its integration features are strong, but loading takes several steps: pipelines, datasets and linked services."],
      ["adequate", "The COPY command loads from Amazon S3, but roles and S3 access have to be set up first."],
    ],
  },
  {
    name: "Built-in visualisation",
    short: "Built-in charts",
    ratings: [
      ["best", "It draws simple charts and dashboards straight from query results, though the choice of charts is limited."],
      ["worst", "It has no built-in dashboards. Reports need an outside tool, mostly Power BI."],
      ["adequate", "It has no native dashboards. It has to be linked to QuickSight, Tableau or Power BI."],
    ],
  },
  {
    name: "Third-party visualisation",
    short: "Power BI and others",
    ratings: [
      ["adequate", "It works with Tableau, Power BI, Looker and Qlik through standard connectors."],
      ["best", "Once set up, it works closely with Power BI, with single sign-on and direct query."],
      ["adequate", "It connects to Power BI, Tableau and QuickSight once the right drivers are installed."],
    ],
  },
  {
    name: "Ease of setup and usability",
    short: "Ease of setup",
    ratings: [
      ["best", "There is almost nothing to configure: create an account, then load data through a web page."],
      ["worst", "Workspaces, SQL pools and pipelines take time to set up, and knowledge of Azure."],
      ["adequate", "Clusters and nodes need setting up: more work than Snowflake, less than Synapse."],
    ],
  },
  {
    name: "Scalability and performance",
    short: "Scale",
    ratings: [
      ["adequate", "Storage and compute scale separately, but its built-in charts are not suited to complex visual analysis."],
      ["adequate", "It scales with dedicated or serverless pools, but matching them to the work takes knowledge and manual changes."],
      ["best", "Parallel processing, columnar storage and automatic scaling suit very large volumes."],
    ],
  },
  {
    name: "Security and compliance",
    short: "Security",
    ratings: [
      ["best", "It has end-to-end encryption, role-based access and multi-factor authentication."],
      ["best", "It has encryption, multi-factor access through Azure Active Directory, and data masking."],
      ["best", "It encrypts data in transit and at rest, controls access through IAM roles, and can sit in a private network."],
    ],
  },
];

export const ONCE: number[] = CRITERIA.map(() => 1);
export const points = (c: number, p: number): number => POINTS[CRITERIA[c].ratings[p][0]];

export interface Result {
  totals: number[];
  /** Platforms with the most points. More than one means they are level. */
  lead: number[];
  /** Points between the leader and the next platform. */
  by: number;
  /** Nothing counts, so there is nothing to recommend. */
  empty: boolean;
}

export function score(weights: number[]): Result {
  const totals = PLATFORMS.map((_, p) => weights.reduce((t, w, c) => t + w * points(c, p), 0));
  const top = Math.max(...totals);
  const lead = totals.flatMap((t, p) => (t === top ? [p] : []));
  const rest = totals.filter((t) => t < top);
  return { totals, lead, by: lead.length > 1 || !rest.length ? 0 : top - Math.max(...rest), empty: weights.every((w) => !w) };
}

export interface Tip {
  /** How many times the criterion must count for this platform to draw level with the leader. */
  at: number;
  platform: number;
}

/**
 * With every other weight held still, where does the platform that leads at a weight of 1 lose its lead?
 * Totals are straight lines in the weight, so the answer is exact.
 */
export function tipping(weights: number[], c: number): Tip | null {
  const base = weights.map((w, i) => (i === c ? 0 : w));
  const { totals } = score(base);
  const { lead } = score(base.map((w, i) => (i === c ? 1 : w)));
  if (lead.length !== 1) return null;
  const [l] = lead;
  let first: Tip | null = null;
  PLATFORMS.forEach((_, p) => {
    const gain = points(c, p) - points(c, l);
    if (gain <= 0) return;
    const at = (totals[l] - totals[p]) / gain;
    if (at > 1 && (!first || at < first.at)) first = { at, platform: p };
  });
  return first;
}
