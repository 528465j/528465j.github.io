---
title: "Pricing and promo lookup"
kind: decisions
order: 6
line: "Find the right price and promo saving on one page, mid-conversation."
result: "One page where a consultant finds the right price and promo saving while the customer is still talking."
headline: "Helped consultants exceed KPIs by about 16%"
where: "Telstra"
employer: telstra-consultant
tools: ["Microsoft Fabric", "Power BI", "DAX"]
stack: ["microsoft-bi-fabric"]
themes: ["analytics-bi"]
roles: ["business-analyst", "data-analyst"]
outcomes: ["Helped consultants exceed KPIs by about 16%", "Sped up frontline deal conversations"]
evidence: { type: "confidential", note: "Delivered at Telstra. The screen below is masked." }
screens:
  title: "The real tool, masked"
  note: "Screenshots are masked due to NDA."
  images:
    - { src: "/screenshots/pricing-promo/pricing-1.png", alt: "Promo lookup: a table of active offers with the price before and after the promo, the saving, the end date and the days remaining, all masked" }
---

I built a one-page Power BI lookup tool in Microsoft Fabric. DAX works out the price before and after a promo, and the saving, so consultants could answer during the conversation instead of searching through systems.

I agreed clean metric definitions with store leaders and area managers first, and added guardrails so non-technical users could trust the numbers.

Later, as a Senior Consultant, I coached the team to use it in live customer conversations.
