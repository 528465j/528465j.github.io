import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: ({ image }) => z.object({
    title: z.string(),
    /** The kind of work. Groups the home page. */
    kind: z.enum(["metrics", "pipelines", "decisions", "dashboards", "models"]),
    order: z.number(),
    /** One line in lists: the rule the project turns on, or what it does. */
    line: z.string(),
    /** The first thing a reader sees on the project page. */
    result: z.string(),
    /** The strongest figure, shown in bold in lists. */
    headline: z.string().optional(),
    /** Who it was for, or what kind of work it is. */
    where: z.string().optional(),
    /** Ties the project to a role page. */
    employer: z.enum(["destination-nsw", "telstra-senior-consultant", "telstra-consultant", "aihi", "resolve", "prolearn"]).optional(),
    tools: z.array(z.string()).default([]),
    stack: z.array(z.enum(["microsoft-bi-fabric", "azure-genai-llm", "python-ml-dl", "sql-cloud-data-engineering"])).default([]),
    themes: z.array(z.enum(["analytics-bi", "technical-ai-ml"])),
    roles: z.array(z.enum(["business-analyst", "analytics-engineer", "data-analyst", "data-scientist", "data-engineer"])),
    outcomes: z.array(z.string()).default([]),
    /** The working demo on this page, if it has one. */
    demo: z.enum(["ga4", "nps", "vergence", "cloud", "sales", "pricing", "sql", "segments", "health", "melanoma", "srp", "wgan", "rag", "market", "revenue", "agents"]).optional(),
    /** A line under each version of the rule's code, such as how it was checked. */
    code: z.object({ sql: z.string(), py: z.string(), dax: z.string(), torch: z.string(), embed: z.string(), json: z.string() }).partial().optional(),
    /** The steps of the work, drawn as a line. `here` is the one the demo shows. */
    stages: z.object({
      title: z.string(),
      list: z.array(z.object({ t: z.string(), d: z.string(), here: z.boolean().default(false) })),
      back: z.object({ from: z.number(), to: z.number(), note: z.string() }).optional(),
    }).optional(),
    /** What is real on a demo page, and what is made up. An item can stay off the printed page when the line under the demo already says it. */
    real: z.array(z.object({ t: z.string(), d: z.string(), paper: z.boolean().default(true), links: z.array(z.object({ t: z.string(), url: z.string() })).default([]) })).default([]),
    evidence: z.object({
      type: z.enum(["repo", "link", "none", "confidential"]),
      url: z.string().optional(),
      note: z.string().optional(),
    }),
    screens: z.object({ title: z.string(), note: z.string().optional(), images: z.array(z.object({ src: image(), alt: z.string() })) }).optional(),
    /** Left off the home page, but still on the work pages. */
    home: z.boolean().default(true),
  }),
});

export const collections = { projects };
