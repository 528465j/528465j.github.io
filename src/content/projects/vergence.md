---
title: "Vergence"
kind: pipelines
order: 4
line: "Hold a new source until a person approves how its columns map. Then report every difference between two ledgers."
result: "Finds where two ledgers disagree, sizes every difference, and never quietly resolves one."
headline: "9 differences traced to 5 planted errors"
where: "Public code, synthetic data"
tools: ["Python", "Pydantic", "pytest"]
stack: ["sql-cloud-data-engineering", "azure-genai-llm", "python-ml-dl"]
themes: ["technical-ai-ml"]
roles: ["data-engineer", "analytics-engineer", "data-scientist", "data-analyst"]
outcomes: ["9 differences traced to 5 planted errors", "19 columns matched from the registry on the second run, with no model calls", "The same register from three mapping paths, run identifier aside", "16 tests, all passing"]
demo: vergence
code:
  py: "The ledger to trial balance check, copied unchanged from src/s4_reconcile.py in the public repository."
real:
  - t: "Real"
    d: "The code. Every figure here is output from the public repository, run unchanged. You can run it again in this page."
  - t: "Synthetic"
    d: "Both ledgers, and the five errors planted in them. No real data has ever passed through it."
  - t: "Not built"
    d: "Reading figures from PDFs and drafting explanations are designed but not built. There is no database and no interface, and the model step is a stand-in that returns fixed proposals."
evidence: { type: "repo", url: "https://github.com/528465j/vergence", note: "Public repository, MIT licence." }
screens:
  title: "How it fits together"
  images:
    - { src: "../../images/vergence/vergence-01.png", alt: "Two financial records enter Vergence, which outputs a grid marking where they disagree" }
    - { src: "../../images/vergence/vergence-02.png", alt: "Two lines that do not meet, with the gap between them labelled as the measured distance" }
    - { src: "../../images/vergence/vergence-03.png", alt: "The same field arrives as Nominal Code, GL_Acct and Account_No, and one script per provider does not scale" }
    - { src: "../../images/vergence/vergence-04.png", alt: "Two files pass through one pipeline, which writes a run summary and a register of disagreements" }
    - { src: "../../images/vergence/vergence-05.png", alt: "Stages 0 to 7. Stage 1 is highlighted, and stages 5 and 6 are marked as deliberately unbuilt" }
    - { src: "../../images/vergence/vergence-06.png", alt: "Only stage 1 may call a language model. Every other stage is rules and arithmetic" }
    - { src: "../../images/vergence/vergence-07.png", alt: "Mapping tries an exact match, then synonyms, then a model proposal, and stops for a person’s approval" }
    - { src: "../../images/vergence/vergence-08.png", alt: "Four rules: exact decimals for money, nothing deleted, failing rows set aside intact, checks run on data as delivered" }
    - { src: "../../images/vergence/vergence-09.png", alt: "Scope: a prototype on synthetic data, stages 5 and 6 unbuilt, not production ready" }
---

I designed, built and published this on my own. A general ledger and a trial balance arrive from providers whose files name their columns differently. The pipeline works out which column means what, checks every row, then measures where the two disagree.

A language model may be used in one place only: proposing what a column means, once an exact match and a synonym match have both failed. It can only choose from a fixed list of fields, and a person approves the proposal. With no model attached, the pipeline still reaches a result: a person maps those columns instead.

Seven controls are registered. One of them, the rollforward, reports that it was skipped, because there is no earlier period to compare with.
