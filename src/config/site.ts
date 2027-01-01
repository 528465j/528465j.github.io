// Single source of truth for identity-level config. The GitHub username is read from
// this one constant everywhere outside astro.config.mjs, so a later rename is a one-line change.
export const GITHUB_USERNAME = "528465j";
export const SITE_URL = `https://${GITHUB_USERNAME}.github.io`;

/** The kinds of work that group the home page, in order. */
export const KINDS = [
  { id: "metrics", name: "Metrics and semantic models", line: "One agreed definition for each number, so every report gives the same answer.", figure: "tape", alt: "A tape measure pulled out, with one mark being read" },
  { id: "pipelines", name: "Pipelines and data quality", line: "Nothing moves on until it has been checked.", figure: "gate", alt: "Crates on a belt, one held at a gate" },
  { id: "decisions", name: "Requirements and decisions", line: "What matters, how much it matters, and what that points to.", figure: "desk", alt: "A panel of sliders set at different heights" },
  { id: "dashboards", name: "Dashboards and analysis", line: "Answers a manager can check without asking an analyst.", figure: "board", alt: "A field of bars of different heights" },
  { id: "models", name: "Models and experiments", line: "Where to draw the line, and what each choice costs.", figure: "cut", alt: "Plates of rising height split by one taller divider" },
] as const;

/** The four stack pages. Every claim traces to a milestone or role on this site. */
export const STACKS = [
  {
    id: "microsoft-bi-fabric",
    label: "Microsoft BI and Fabric",
    shipped: "NPS and sales reporting in Microsoft Fabric with DAX semantic models, a one-page pricing lookup used in live customer conversations, a GA4 pipeline into Power BI, and a dashboard for NSW Health.",
  },
  {
    id: "azure-genai-llm",
    label: "Azure and GenAI / LLM",
    shipped: "A nine-agent document-generation workflow that checks every claim, a replication of the AskTelstra knowledge assistant on Azure OpenAI, and a pipeline that holds its one model step behind a person’s approval.",
  },
  {
    id: "python-ml-dl",
    label: "Python, ML and Deep Learning",
    shipped: "PyTorch models for medical imaging and image synthesis on NCI Gadi, a sparse-projection feature pipeline, customer segmentation with K-means, and Python data pipelines.",
  },
  {
    id: "sql-cloud-data-engineering",
    label: "SQL, Cloud Warehousing and Data Engineering",
    shipped: "A pipeline that reconciles two ledgers and reports every difference, a GA4 pipeline into Power BI, an evaluation of Snowflake, Azure Synapse and Amazon Redshift, and SQL that cleans raw data before anyone analyses it.",
  },
] as const;

export const THEMES = [
  {
    id: "analytics-bi",
    label: "Analytics and business intelligence",
    line: "Dashboards, clean metric definitions and recommendations that non-technical people can use and check for themselves.",
  },
  {
    id: "technical-ai-ml",
    label: "Technical, AI and machine learning",
    line: "Pipelines, models and automation, with the tests and limits stated beside the results.",
  },
] as const;

/** Interview routes. Each one opens these demos, in this order, in Present mode. */
export const ROUTES = [
  { minutes: 5, show: ["ga4"] },
  { minutes: 10, show: ["ga4", "vergence"] },
  { minutes: 15, show: ["ga4", "vergence", "cloud"] },
] as const;

/** Where a walkthrough of your own starts: one demo from each kind of work above, then one more. */
export const WALK = ["ga4", "vergence", "cloud", "health", "melanoma", "nps"];
