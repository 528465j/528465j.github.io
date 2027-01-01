---
title: "Mental health disparity analytics"
kind: dashboards
order: 7
line: "Which region needs help first depends on the question you ask."
result: "Put social determinants beside mental-health indicators in one view, and showed the regions with the largest service gaps."
where: "NSW Health"
tools: ["Power BI"]
stack: ["microsoft-bi-fabric"]
themes: ["analytics-bi"]
roles: ["data-analyst", "business-analyst"]
outcomes: ["One view from health records, community surveys and public-health reports", "Showed the regions with the largest service gaps", "Informed resource-allocation strategies"]
demo: health
real:
  - t: "The 2024 report"
    paper: false
    d: "Three pages and 11 charts in Power BI, on 12 published tables. Two of the pages are under the line that you can pull across the dashboard."
  - t: "Published"
    d: "Every figure on this page. Based on Productivity Commission data, from its Closing the Gap Information Repository as it stood in October 2024. The target for 2031 is one of the national Closing the Gap targets."
    links:
      - { t: "Suicide and wellbeing: outcome 14", url: "https://www.pc.gov.au/closing-the-gap-data/dashboard/outcome-area/social-and-emotional-wellbeing" }
      - { t: "Life expectancy: outcome 1", url: "https://www.pc.gov.au/closing-the-gap-data/dashboard/outcome-area/long-and-healthy-lives" }
      - { t: "National targets", url: "https://www.closingthegap.gov.au/national-agreement/targets" }
      - { t: "Licence, CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" }
  - t: "Worked out here"
    paper: false
    d: "The order of the places, the ratios between the two groups, and which places are too close to call."
  - t: "Rebuilt for this page"
    d: "The layout around one switch, the star schema, the DAX and the last three Power Query steps. DAX needs Power BI, so your browser works out what it gives, from the same tables."
screens:
  title: "The 2024 pages"
  images:
    - { src: "../../images/health/health-1.png", alt: "The 2024 page about suicide: a line chart by gender, a map by state, a ring by age group and bars by remoteness, with a state slicer beside three of them" }
    - { src: "../../images/health/health-2.png", alt: "The 2024 page about areas of focus: reasons for not visiting a GP or a counsellor, reports of racial prejudice, and levels of psychological distress, each with a state slicer" }
evidence: { type: "link", url: "https://drive.google.com/file/d/1GSrHGZ8SVjH4nPCBkyrnEAlYR4kkX_yQ/view?usp=sharing", note: "Opens in Google Drive." }
---

I built a Power BI dashboard for NSW Health (Dr Hassan Assareh) on mental-health inequities in Aboriginal and Torres Strait Islander communities. It links social determinants to mental-health indicators, for policymakers.

The data came in pieces: government health records, community surveys and public-health reports. I harmonised them into one view that non-technical stakeholders can explore on their own, and refined it with healthcare providers and policymakers.

If any of this is close to home, 13YARN is on 13 92 76, day and night, and is run by Aboriginal and Torres Strait Islander people. Lifeline is on 13 11 14.
