---
title: "Cloud data platform evaluation"
kind: decisions
order: 5
line: "Change how much each criterion counts and see whether the recommendation holds."
result: "Recommends Snowflake on seven criteria, and shows what would have to be true to choose something else."
headline: "Snowflake rated best on 5 of 7 criteria"
where: "Case study"
tools: ["Snowflake", "Azure Synapse", "Amazon Redshift", "Power BI"]
stack: ["sql-cloud-data-engineering"]
themes: ["analytics-bi", "technical-ai-ml"]
roles: ["business-analyst", "data-engineer", "analytics-engineer", "data-analyst"]
outcomes: ["Snowflake rated best on 5 of 7 criteria", "The same four CSV files loaded into all three platforms", "Three matching dashboards built on each one"]
demo: cloud
real:
  - t: "From the report"
    d: "The seven criteria, the 21 ratings of best, adequate and worst, and the recommendation: Snowflake, with Amazon Redshift if data volumes grow sharply and Azure Synapse for a single-ecosystem approach."
  - t: "Added for this page"
    d: "The points (2, 1 and 0) and the weights. The report compares ratings. It doesn’t add them up."
  - t: "Not measured"
    d: "Query times and costs. The report rates each platform from its documentation and from building the same dashboards on it."
evidence: { type: "none" }
---

I compared Snowflake, Azure Synapse and Amazon Redshift for a bike manufacturer choosing its first data management platform, with four years of sales data in four CSV files.

I loaded the files into each platform and built the same three dashboards: customers, sales and promotions. Snowflake drew them natively. Synapse needed storage, a dedicated SQL pool and a validated pipeline first, then Power BI. Redshift needed a cluster and an Amazon S3 bucket, then Power BI.

Then I rated each platform best, adequate or worst on seven criteria, and recommended Snowflake. If data volumes grow sharply, Amazon Redshift becomes the one to consider. For a single-ecosystem approach, with the technical skill to run it, Azure Synapse could suit.
