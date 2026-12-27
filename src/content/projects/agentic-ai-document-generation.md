---
title: "Agentic AI Workflow for Scalable Document Generation"
valueLine: "A nine-agent LangGraph orchestration that generates tailored documents with a hard truthfulness constraint."
themes: ["technical-ai-ml"]
tools: ["azure-genai-llm"]
roles: ["ai-ml-specialist", "data-engineer", "data-scientist"]
metrics: ["50% lower estimated per-row cost", "Batch time cut from 37 hours to under 8 hours for a 200-row batch", "9 agents across 12 modules"]
evidence: { type: "none", note: "No public repository. Presented through explanation." }
featured: false
order: 1
---

Designed a nine-agent LangGraph state machine with specialised nodes including requirements analysis, web research, fit assessment, document generation, claims-map validation, a QA audit with iterative revision, LaTeX rendering, and versioned Google Drive storage. Agents exchange structured JSON contracts: the requirements-analysis agent produces a schema that downstream generators consume as a tailoring checklist, which lifted first-pass audit scores and cut wasted revision cycles.

Engineered for reliability: thread-safe parallel processing with per-thread API clients and SSL serialisation, exponential backoff on transient errors, idempotent processing with versioned outputs, and observability through per-row cost tracking, processing-time logging and email failure alerts. Claims-map validation acts as a hard truthfulness constraint, cross-referencing every generated claim against verified source data and stripping anything invented.

Tuned for cost and throughput with tiered model assignment, research caching, early exit on audit-score plateaus and ThreadPoolExecutor parallelism, reducing estimated per-row cost by 50% and batch time from 37 hours to under 8 hours for a 200-row batch. Integrated Google Workspace APIs (Sheets, Drive, Docs) for input, versioned output and traceability. Used AI-assisted engineering (Claude Code with custom skills, Cursor) for prompt design, thread-safety debugging and LaTeX rendering across 12 code modules, and reviewed, tested and validated every component.
