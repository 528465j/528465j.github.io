---
title: "GA4-to-Power BI pipeline"
kind: metrics
order: 1
line: "Rate a page only once it has enough sessions, for whatever dates a manager picks."
result: "Shows managers and associate directors how the team’s published insights perform, for any dates they pick."
where: "Destination NSW"
employer: destination-nsw
tools: ["GA4 Data API", "Python", "BigQuery export", "Power BI"]
stack: ["microsoft-bi-fabric", "sql-cloud-data-engineering", "python-ml-dl"]
themes: ["analytics-bi", "technical-ai-ml"]
roles: ["data-analyst", "analytics-engineer", "data-scientist", "data-engineer", "business-analyst"]
demo: ga4
code:
  py: "Checked before this page is published: on all 4,278 date ranges in the sample, the Python and the SQL give the same ratings as the demo."
real:
  - t: "Real"
    d: "The four rules: the minimum-sample floor, the session-weighted engagement bar, the site-wide clicks-per-session rate and the median split for reach."
  - t: "Made up"
    d: "The library, its 36 pages, every number, and the group names keep, promote, fix and review."
  - t: "Written for this page"
    d: "The SQL and the Python. They apply the same four rules to the sample."
  - t: "How sessions are counted here"
    d: "Each session is counted once, on the page where it started, so the pages add up to the site total."
evidence: { type: "none", note: "The pipeline runs inside Destination NSW, so this page shows its rules on made-up data." }
---

I scoped and built this end to end, on my own initiative. Python extracts the data through the GA4 Data API / BigQuery export and lands it in a Power BI model.

It tracks how the team’s published insights perform on the DNSW Insights pages, so effort can be directed to what lands. Managers, associate directors and other internal stakeholders use it.

The thresholds are worked out again for whatever dates the user selects:

- A page is rated once it has the greater of 10 sessions or 0.1% of all sessions.
- The engagement bar is the site’s own session-weighted average.
- Clicks are compared with a site-wide rate for each session.
- Reach is split at the median.
