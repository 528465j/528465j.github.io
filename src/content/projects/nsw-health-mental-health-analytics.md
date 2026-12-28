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
code:
  sql: "Checked before this page is published: for every place and every question, in both surveys, the SQL gives the same figures, the same order and the same “too close to call” as the demo."
  dax: "DAX for a Power BI model. A browser can’t run it, so only the SQL runs on this page."
real:
  - t: "From the project"
    d: "A Power BI dashboard that put social determinants beside mental-health measures, and showed the regions with the largest service gaps."
  - t: "Published"
    d: "Every figure in the demo. Distress and missed counselling come from the ABS health surveys of 2018-19 and 2022-23, and care from Medicare records for the same years. Based on data from the Productivity Commission, the Australian Bureau of Statistics and the Australian Institute of Health and Welfare, each used under a Creative Commons licence."
    links:
      - { t: "Closing the Gap data, outcome 14", url: "https://www.pc.gov.au/closing-the-gap-data/dashboard/outcome-area/social-and-emotional-wellbeing" }
      - { t: "Report on Government Services 2026, section 13", url: "https://www.pc.gov.au/ongoing/report-on-government-services/health/services-for-mental-health" }
      - { t: "ABS health survey, 2022-23", url: "https://www.abs.gov.au/statistics/people/aboriginal-and-torres-strait-islander-peoples/national-aboriginal-and-torres-strait-islander-health-survey/2022-23" }
      - { t: "AIHW, measure 1.18", url: "https://www.indigenoushpf.gov.au/measures/1-18-social-emotional-wellbeing" }
      - { t: "The licence, CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" }
  - t: "Worked out here"
    d: "The order, the average and what is too close to call, with the SQL and the DAX."
  - t: "Left out"
    d: "The dashboard’s own data. It compared regions, and these published figures stop at states and territories."
evidence: { type: "link", url: "https://drive.google.com/file/d/1GSrHGZ8SVjH4nPCBkyrnEAlYR4kkX_yQ/view?usp=sharing", note: "Opens in Google Drive." }
---

I built a Power BI dashboard for NSW Health (Dr Hassan Assareh) on mental-health inequities in Aboriginal and Torres Strait Islander communities. It links social determinants to mental-health indicators, for policymakers.

The data came in pieces: government health records, community surveys and public-health reports. I harmonised them into one view, which surfaced the regions with the largest service gaps.

The dashboard lets non-technical stakeholders explore trends on their own. I refined it with healthcare providers and policymakers to inform resource-allocation strategies.

If any of this is close to home, 13YARN is on 13 92 76, day and night, and is run by Aboriginal and Torres Strait Islander people. Lifeline is on 13 11 14.
