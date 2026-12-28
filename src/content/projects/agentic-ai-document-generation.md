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
evidence: { type: "none", note: "No public repository." }
home: false
---

I designed a nine-agent LangGraph state machine: requirements analysis, web research, fit assessment, document generation, claims validation, a QA audit with revision loops, LaTeX rendering and versioned Google Drive storage. Agents pass each other structured JSON, which lifted first-pass audit scores.

Claims validation is a hard check. Every generated claim is compared with verified source data, and anything invented is stripped out.

It is built to keep running: thread-safe parallel processing with a separate API client for each thread, exponential-backoff retries, repeatable runs with versioned outputs, cost and timing logs for every row, and email alerts on failure.

Tiered model assignment, research caching, early exit when audit scores stop improving and parallel processing cut the estimated per-row cost by 50%. I used AI-assisted engineering (Claude Code with custom skills, and Cursor) across 12 code modules, and reviewed, tested and validated every component.
