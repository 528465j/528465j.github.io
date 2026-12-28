// The demos, by the short name used in interview links: /present/?show=ga4,vergence,cloud
// The brief name is the one written above the tape on that page.
export const DEMOS = [
  { id: "ga4", slug: "ga4-power-bi-pipeline", name: "GA4-to-Power BI pipeline", brief: "GA4" },
  { id: "vergence", slug: "vergence", name: "Vergence", brief: "Vergence" },
  { id: "cloud", slug: "cloud-platform-evaluation", name: "Cloud data platform evaluation", brief: "Cloud" },
  { id: "nps", slug: "telstra-nps-reporting-pipeline", name: "NPS reporting pipeline", brief: "NPS" },
  { id: "sales", slug: "telstra-sales-performance-pipeline", name: "Sales performance pipeline", brief: "Sales" },
  { id: "pricing", slug: "telstra-pricing-promo-lookup", name: "Pricing and promo lookup", brief: "Pricing" },
  { id: "sql", slug: "sql-business-insights-proapp", name: "SQL-driven business insights", brief: "SQL" },
  { id: "segments", slug: "customer-segmentation-retail", name: "Customer segmentation", brief: "Segments" },
  { id: "health", slug: "nsw-health-mental-health-analytics", name: "Mental health disparity analytics", brief: "Health" },
  { id: "melanoma", slug: "melanoma-detection-deep-learning", name: "Melanoma detection", brief: "Melanoma" },
  { id: "srp", slug: "sparse-random-projection", name: "Sparse random projection", brief: "Projection" },
  { id: "wgan", slug: "wgan-image-synthesis", name: "Wasserstein GAN", brief: "GAN" },
  { id: "rag", slug: "rag-azure-openai-assistant", name: "Azure OpenAI assistant", brief: "Assistant" },
  { id: "market", slug: "resolve-market-pricing-dashboards", name: "Market and pricing dashboards", brief: "Property" },
  { id: "revenue", slug: "prolearn-management-dashboards", name: "Management dashboards", brief: "Revenue" },
  { id: "agents", slug: "agentic-ai-document-generation", name: "Document-generation workflow", brief: "Agents" },
] as const;

export type DemoId = (typeof DEMOS)[number]["id"];
export const demoFor = (id: string) => DEMOS.find((d) => d.id === id);
