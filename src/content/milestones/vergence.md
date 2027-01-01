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
---

I designed, built and published this on my own. A general ledger and a trial balance arrive from providers whose files name their columns differently. The pipeline works out which column means what, checks every row, then measures where the two disagree.

A language model may be used in one place only: proposing what a column means, once an exact match and a synonym match have both failed. It can only choose from a fixed list of fields, and a person approves the proposal. With no model attached, the pipeline still reaches a result: a person maps those columns instead.

Seven controls are registered. One of them, the rollforward, reports that it was skipped, because there is no earlier period to compare with.
