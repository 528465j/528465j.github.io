---
title: "NPS reporting pipeline"
kind: metrics
order: 2
line: "Work out how many more advocates it takes to reach the next star rating."
result: "Automated NPS reporting that managers refresh from three inputs, ready to act on."
where: "Telstra"
employer: telstra-consultant
tools: ["Microsoft Fabric", "Power BI", "DAX"]
stack: ["microsoft-bi-fabric"]
themes: ["analytics-bi"]
roles: ["data-analyst", "business-analyst", "analytics-engineer"]
outcomes: ["Decision-ready reporting from three inputs", "Safety guards, target projections and trend-direction cues", "A volatility indicator that shows how steady a score is"]
demo: nps
code:
  dax: "DAX for a Power BI model. A browser can’t run it, so only the SQL runs on this page."
real:
  - t: "Real"
    d: "What the report did: scores by consultant, the advocates required for 3, 4 and 5 stars, trend-direction cues, a volatility indicator and safety guards."
  - t: "Made up"
    d: "The team, every survey, the star cut-offs of 40, 55 and 70, and the minimum of 10 surveys."
  - t: "Written for this page"
    d: "The SQL and the DAX. They follow the standard NPS definition, not Telstra’s code."
evidence: { type: "confidential", note: "Delivered at Telstra. The screens below are masked, and the demo runs on made-up surveys." }
screens:
  title: "The real report, masked"
  note: "Screenshots are masked due to NDA."
  images:
    - { src: "/screenshots/nps-reporting/nps-2.png", alt: "Advocates required to reach 3, 4 and 5 stars, one block for each consultant, with every name and figure masked" }
    - { src: "/screenshots/nps-reporting/nps-1.png", alt: "NPS trend for each consultant, the store’s average trend, and a volatility table, with every name and figure masked" }
    - { src: "/screenshots/nps-reporting/nps-3.png", alt: "Survey overview: scores by consultant, share of survey volume, and counts of advocates, passives and detractors, all masked" }
---

I ran requirements elicitation with store leaders and area managers, then carried it through to an automated Microsoft Fabric pipeline with a Power BI semantic model and DAX KPI logic.

Managers refresh the reporting from three inputs. Safety guards, target projections, trend-direction cues and a volatility indicator tell them how far to trust a movement before they act on it.

I worked with the same leaders to turn operational questions into clean metric definitions, with governance guardrails suited to non-technical users.
