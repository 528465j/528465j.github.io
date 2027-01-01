---
title: "Document-generation workflow"
kind: models
order: 16
line: "Nine agents draft a document, and every claim is checked against verified source data."
result: "A nine-agent workflow that writes tailored documents and strips out any claim it can’t trace to verified source data."
headline: "A 200-row batch cut from 37 hours to under 8"
tools: ["LangGraph", "OpenAI APIs", "Python"]
stack: ["azure-genai-llm"]
themes: ["technical-ai-ml"]
roles: ["data-engineer", "data-scientist"]
outcomes: ["A 200-row batch cut from 37 hours to under 8", "50% lower estimated per-row cost", "9 agents across 12 modules"]
demo: agents
stages:
  title: "Nine agents, and the demo shows the sixth"
  list:
    - { t: "Collect", d: "the requirements" }
    - { t: "Analyse", d: "them into a checklist" }
    - { t: "Research", d: "on the web" }
    - { t: "Compare", d: "how well the data fits" }
    - { t: "Write", d: "the document" }
    - { t: "Check", d: "every claim", here: true }
    - { t: "Audit", d: "the quality" }
    - { t: "Render", d: "it in LaTeX" }
    - { t: "Store", d: "each version in Google Drive" }
  back: { from: 7, to: 5, note: "Back to the writer, until the audit score stops improving" }
code:
  py: "Checked before this page is published: for every count on the tape, and a missing one, the Python gives each claim the same result as the demo."
  json: "What the writer hands to the checker: each claim, the measure that proves it, and the range its words allow. The braces mark the words that carry the claim."
real:
  - t: "Real"
    d: "The nine-agent workflow, its figures, and the rule that strips out any claim it can’t trace to verified data."
  - t: "Made up"
    d: "The garden, its records and its report. The workflow’s own documents and data aren’t here."
  - t: "Written for this page"
    d: "The SQL, the Python and the list of claims."
  - t: "What the demo leaves out"
    d: "The other agents. In the real workflow, a wrong claim goes back to be rewritten. Here its new words were written in advance."
    paper: false
evidence: { type: "none", note: "No public repository." }
home: false
---

I designed a nine-agent LangGraph state machine: requirements collection and analysis, web research, fit assessment, document generation, claims validation, a QA audit with revision loops, LaTeX rendering and versioned Google Drive storage. Agents pass each other structured JSON, which lifted first-pass audit scores.

Claims validation is a hard check. Every generated claim is compared with verified source data, and anything invented is stripped out.

It is built to keep running: thread-safe parallel processing with a separate API client for each thread, exponential-backoff retries, repeatable runs with versioned outputs, cost and timing logs for every row, and email alerts on failure.

Tiered model assignment, research caching, early exit when audit scores stop improving and parallel processing cut the estimated per-row cost by 50%. I used AI-assisted engineering (Claude Code with custom skills, and Cursor) across 12 code modules, and reviewed, tested and validated every component.
