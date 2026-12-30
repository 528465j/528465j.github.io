---
title: "Pricing and promo lookup"
kind: decisions
order: 6
line: "Ask what a customer would, read the answer off a working copy of the page, and follow one offer from the list to the counter."
result: "One page where a consultant finds the right price and promo saving while the customer is still talking."
headline: "Helped consultants exceed KPIs by about 16%"
where: "Telstra"
employer: telstra-consultant
tools: ["Microsoft Fabric", "Power BI", "DAX"]
stack: ["microsoft-bi-fabric"]
themes: ["analytics-bi"]
roles: ["business-analyst", "data-analyst"]
outcomes: ["Helped consultants exceed KPIs by about 16%", "Sped up frontline deal conversations"]
demo: pricing
real:
  - t: "Real"
    d: "The page: its four slicers, ten columns, names, layout and colours. On screen, the dashboard also shows the real one, masked due to NDA."
  - t: "Public"
    d: "The eight product families. They come from Telstra’s public website, because the page’s own list is confidential."
    paper: false
    links:
      - { t: "telstra.com.au", url: "https://www.telstra.com.au/" }
  - t: "Made up"
    d: "Every plan and class, price, offer, code and date. None of them is a Telstra price. So are the banner’s words, which are masked on the real page."
  - t: "Worked out from the picture"
    d: "The semantic model and the DAX. They give what the page shows, but the original may be written another way. The picture doesn’t show where the offers were kept, so in this copy they come from a SharePoint list, and the prices from an Excel file."
  - t: "Written for this page"
    d: "The SQL, which runs in your browser, the sketches of SharePoint and Excel, the customers’ questions, and the board of eight products. DAX needs Power BI, so it is shown and not run."
evidence: { type: "confidential", note: "Delivered at Telstra. The real page is masked, and the working copy runs on made-up offers." }
screens:
  title: "The real page, masked"
  note: "Screenshots are masked due to NDA."
  images:
    - { src: "../../images/pricing/pricing-1.png", alt: "Promo lookup: four slicers over a table of active offers, with the price before and after the promo, the saving a month and in total, the end date and the days remaining. Every product, code, price and date is masked" }
---

I built a one-page Power BI lookup tool in Microsoft Fabric. DAX works out the price before and after a promo, and the saving, so consultants could answer during the conversation instead of searching through systems.

I agreed clean metric definitions with store leaders and area managers first, and added guardrails so non-technical users could trust the numbers.

Later, as a Senior Consultant, I coached the team to use it in live customer conversations.
