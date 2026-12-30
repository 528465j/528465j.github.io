---
title: "Sales performance pipeline"
kind: metrics
order: 3
line: "Use a working copy of the report, see the model behind it, and follow one sale from Salesforce to the huddle."
result: "A daily view of sales against target that helped lift the store rating from 2 stars to 3 in August 2025."
headline: "Store rating up from 2 stars to 3, August 2025"
where: "Telstra"
employer: telstra-consultant
tools: ["Salesforce", "Excel", "SharePoint", "Microsoft Fabric", "Power BI", "DAX"]
stack: ["microsoft-bi-fabric", "sql-cloud-data-engineering"]
themes: ["analytics-bi"]
roles: ["data-analyst", "business-analyst", "data-engineer", "analytics-engineer"]
outcomes: ["Store rating lifted from 2 stars to 3 in August 2025", "Ended a four-month low-performance streak", "8 stores and 8 core products, refreshed daily"]
demo: sales
real:
  - t: "Real"
    d: "The report: its three pages, eight charts, names, layout and colours, and the route through Microsoft Fabric. On screen, the dashboard also shows its real pages, masked due to NDA."
  - t: "Public"
    d: "The product names. They come from Telstra’s public website, because the report’s own list is confidential."
    paper: false
    links:
      - { t: "telstra.com.au", url: "https://www.telstra.com.au/" }
  - t: "Made up"
    d: "The stores, every order, target, cohort, point and star cut-off, and what each source holds."
  - t: "Worked out from the pictures"
    d: "The semantic model and the DAX. They give what the charts show, but the original may be written another way."
  - t: "Written for this page"
    d: "The SQL, which runs in your browser, the sketches of Salesforce, Excel and SharePoint, and the board of 64 targets. DAX needs Power BI, so it is shown and not run."
evidence: { type: "confidential", note: "Delivered at Telstra. The real pages are masked, and the working copy runs on made-up sales." }
screens:
  title: "The real report, masked"
  note: "Screenshots are masked due to NDA."
  images:
    - { src: "../../images/sales/sales-2.png", alt: "Target achievement by product, the same beside the cohort, the required daily run rate, and the points achieved, with every product and figure masked" }
    - { src: "../../images/sales/sales-1.png", alt: "PACE analysis: a gauge for each product with its projection against the target, beside the current and required run rates, with every product and figure masked" }
    - { src: "../../images/sales/sales-3.png", alt: "Trend of actual sales against the target for each product, with every product and figure masked" }
---

I built Microsoft Fabric pipelines joining Salesforce, Excel and SharePoint sources, with a daily refresh across eight stores and eight core products.

DAX does the comparing: each store against its cohort, the run rate against the run rate still required, and a PACE score for each product.

I worked with store leaders and area managers to turn operational questions into clean metric definitions and dashboards they adopted. The report opens from a SharePoint page in one click, with no log-in, and is built into their huddles and weekly performance reviews.

The work lifted the store rating from two stars to three in August 2025. That ended a four-month low-performance streak and earned management recognition.
