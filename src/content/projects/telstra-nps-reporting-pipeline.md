---
title: "NPS reporting pipeline"
kind: metrics
order: 2
line: "Use a working copy of the report, see the model behind it, and follow one survey all the way through."
result: "Automated NPS reporting that managers refresh from three inputs, ready to act on."
where: "Telstra"
employer: telstra-consultant
tools: ["Microsoft Fabric", "Power BI", "DAX"]
stack: ["microsoft-bi-fabric"]
themes: ["analytics-bi"]
roles: ["data-analyst", "business-analyst", "analytics-engineer"]
outcomes: ["Managers refresh it themselves, from three inputs", "Safety guards, target projections, trend-direction cues and a volatility indicator", "Opens from SharePoint in one click, with no log-in", "Part of huddles, weekly performance reviews and the performance-management cadence"]
demo: nps
real:
  - t: "Real"
    d: "The report: its three pages, nine charts, names, layout and colours. On screen, the dashboard also shows its real pages, masked due to NDA."
  - t: "Made up"
    d: "The 18 people, all 1,782 surveys, the star cut-offs of 40, 55 and 70, and what the three inputs hold."
  - t: "Worked out from the pictures"
    d: "The semantic model and the DAX. They give what the charts show, but the original may be written another way."
  - t: "Written for this page"
    d: "The SQL, which runs in your browser, and the sketch of a SharePoint page. DAX needs Power BI, so it is shown and not run."
evidence: { type: "confidential", note: "Delivered at Telstra. The real pages are masked, and the working copy runs on made-up surveys." }
screens:
  title: "The real report, masked"
  note: "Screenshots are masked due to NDA."
  images:
    - { src: "../../images/nps/nps-3.png", alt: "Survey overview: scores by consultant, share of survey volume, and counts of advocates, passives and detractors, all masked" }
    - { src: "../../images/nps/nps-1.png", alt: "NPS trend for each consultant, the store’s average trend, and a volatility table, with every name and figure masked" }
    - { src: "../../images/nps/nps-2.png", alt: "Advocates required to reach 3, 4 and 5 stars, one block for each consultant, with every name and figure masked" }
---

I ran requirements elicitation with store leaders and area managers, then carried it through to an automated Microsoft Fabric pipeline with a Power BI semantic model and DAX KPI logic.

Managers refresh the reporting from three inputs. Safety guards, target projections, trend-direction cues and a volatility indicator tell them how far to trust a movement before they act on it.

I worked with the same leaders to turn operational questions into clean metric definitions, with governance guardrails suited to non-technical users. Like the rest of the reporting suite, it opens from a SharePoint page and is part of their huddles and reviews.
