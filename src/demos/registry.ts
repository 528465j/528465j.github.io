// The demos, by the short name used in interview links: /present/?show=ga4,vergence,cloud
export const DEMOS = [
  { id: "ga4", slug: "ga4-power-bi-pipeline", name: "GA4-to-Power BI pipeline" },
  { id: "vergence", slug: "vergence", name: "Vergence" },
  { id: "cloud", slug: "cloud-platform-evaluation", name: "Cloud data platform evaluation" },
  { id: "nps", slug: "telstra-nps-reporting-pipeline", name: "NPS reporting pipeline" },
  { id: "sales", slug: "telstra-sales-performance-pipeline", name: "Sales performance pipeline" },
  { id: "pricing", slug: "telstra-pricing-promo-lookup", name: "Pricing and promo lookup" },
  { id: "sql", slug: "sql-business-insights-proapp", name: "SQL-driven business insights" },
  { id: "segments", slug: "customer-segmentation-retail", name: "Customer segmentation" },
  { id: "health", slug: "nsw-health-mental-health-analytics", name: "Mental health disparity analytics" },
] as const;

export type DemoId = (typeof DEMOS)[number]["id"];
export const demoFor = (id: string) => DEMOS.find((d) => d.id === id);
