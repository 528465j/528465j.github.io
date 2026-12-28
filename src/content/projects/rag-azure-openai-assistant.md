---
title: "Azure OpenAI assistant"
kind: models
order: 15
line: "Answer staff questions on products, policies and procedures from the documents it retrieves."
result: "Staff ask in plain language instead of searching portals by hand. A replication of AskTelstra, refined with the data scientist behind the original."
where: "Telstra, a replication of AskTelstra"
tools: ["Azure OpenAI", "Azure Blob Storage", "Python"]
stack: ["azure-genai-llm"]
themes: ["technical-ai-ml"]
roles: ["data-scientist", "data-engineer"]
outcomes: ["Natural-language access as an alternative to manual portal searches", "Reduced follow-up questions from frontline staff"]
demo: rag
code:
  py: "Checked before this page is published: for every length, every repeat and both ways of matching, the Python cuts the same passages, reads the same ones and finds the same words as the demo."
  embed: "How the passages were turned into numbers for this demo, not the project’s own code. It ran once, before this page was built. The project used Azure OpenAI."
real:
  - t: "Real"
    d: "The pipeline on Azure OpenAI and Azure Blob Storage, the clean-up of its sources, the tuning of chunks, prompts and retrieval, and the usage and feedback logs."
  - t: "Made up"
    d: "The library, its handbook and its questions. None of it is Telstra’s."
  - t: "Written for this page"
    d: "The SQL, the Python, and the rule for choosing a length. I picked 60 words for this handbook, not for the project."
  - t: "What the demo leaves out"
    d: "The writing. No language model runs here, so you see exactly what the search found."
    paper: false
evidence: { type: "confidential", note: "A replication built inside Telstra." }
---

AskTelstra is an internal knowledge assistant that others built. I replicated it as an end-to-end retrieval-augmented generation pipeline on Azure OpenAI, then refined and discussed it with the data scientist behind the original.

I consolidated and cleaned semi-structured and unstructured content from several internal sources: one format, no duplicates, aligned metadata.

Documents are split into chunks with tuned overlap, turned into vector embeddings and stored in Azure Blob Storage. The assistant retrieves the closest passages and answers from them. I tuned prompts, chunking and retrieval over review cycles, and added usage analytics and feedback logging to show where information is missing.
