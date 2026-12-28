---
title: "Sales performance pipeline"
kind: metrics
order: 3
line: "Compare the run rate with the required run rate, for eight stores and eight products."
result: "A daily view of sales against target that helped lift the store rating from 2 stars to 3 in August 2025."
headline: "Store rating up from 2 stars to 3, August 2025"
where: "Telstra"
employer: telstra-consultant
tools: ["Salesforce", "Excel", "Power BI", "DAX"]
stack: ["microsoft-bi-fabric", "sql-cloud-data-engineering"]
themes: ["analytics-bi"]
roles: ["data-analyst", "business-analyst", "data-engineer", "analytics-engineer"]
outcomes: ["Store rating lifted from 2 stars to 3 in August 2025", "Ended a four-month low-performance streak", "8 stores and 8 core products, refreshed daily"]
demo: sales
code:
  dax: "DAX for a Power BI model. A browser can’t run it, so only the SQL runs on this page."
real:
  - t: "Real"
    d: "What the report did: eight stores and eight core products, refreshed daily, with each store beside its cohort, the run rate beside the required run rate, and a PACE score for each product."
  - t: "Made up"
    d: "The garden centres, the products, and every sale and target."
  - t: "Written for this page"
    d: "The SQL, the DAX, the wait for a full week, and the projection, which carries the run rate to the end of the month. The PACE score isn’t in the demo."
evidence: { type: "confidential", note: "Delivered at Telstra. The screens below are masked, and the demo runs on made-up sales." }
screens:
  title: "The real report, masked"
  note: "Screenshots are masked due to NDA."
  images:
    - { src: "../../images/sales/sales-1.png", alt: "PACE analysis: a gauge for each product showing projection against target, beside current and required run rates, all masked" }
    - { src: "../../images/sales/sales-2.png", alt: "Target achievement by product, compared with the cohort, and the required daily run rate, all masked" }
    - { src: "../../images/sales/sales-3.png", alt: "Trend of actual sales against target for each product, all masked" }
---

I built the pipeline from Salesforce through Excel to Power BI, across eight stores and eight core products, with a daily refresh.

DAX does the comparing: each store against its cohort, the run rate against the run rate still required, and a PACE score for each product.

The work lifted the store rating from two stars to three in August 2025. That ended a four-month low-performance streak and earned management recognition.
