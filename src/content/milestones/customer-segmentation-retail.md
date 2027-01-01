---
title: "Customer segmentation"
kind: dashboards
order: 9
line: "Group 2,000 customer profiles, then explain the groups in plain English."
result: "2,000 customer profiles grouped with K-means, and written up for readers who don’t work with data."
where: "Case study"
tools: ["Python", "K-means"]
stack: ["python-ml-dl"]
themes: ["analytics-bi"]
roles: ["data-scientist", "data-analyst"]
outcomes: ["2,000 customer profiles analysed", "Customers grouped with K-means clustering", "Written up in a short non-technical report"]
demo: segments
code:
  py: "Checked before this page is published: with one to ten groups, with and without a common scale, on three sets of customers, the Python puts everyone in the same group as the demo."
real:
  - t: "From the case study"
    d: "2,000 customer profiles with an age and an annual income, grouped with K-means in Python, then explained to readers who don’t work with data."
  - t: "Made up"
    d: "These 2,000 customers, their weekly spending, and the five kinds of customer they were drawn from."
  - t: "Written for this page"
    d: "The Python, the SQL, the 5-point stopping rule and the shuffle test."
  - t: "Left out"
    d: "The case study’s profiles also had gender. K-means works on distance, and gender isn’t one, so this demo groups by age and income only."
evidence: { type: "none" }
---

I started by exploring 2,000 customer profiles by age, gender and annual income, to find trends and check the quality of the data.

K-means clustering in Python then grouped the customers.

I wrote up the segments in a short non-technical report with tables and diagrams, focused on which groups to prioritise and where marketing could be more personal.
