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
evidence: { type: "confidential", note: "A replication built inside Telstra." }
---

AskTelstra is an internal knowledge assistant that others built. I replicated it as an end-to-end retrieval-augmented generation pipeline on Azure OpenAI, then refined and discussed it with the data scientist behind the original.

I consolidated and cleaned semi-structured and unstructured content from several internal sources: one format, no duplicates, aligned metadata.

Documents are split into chunks with tuned overlap, turned into vector embeddings and stored in Azure Blob Storage. The assistant retrieves the closest passages and answers from them. I tuned prompts, chunking and retrieval over review cycles, and added usage analytics and feedback logging to show where information is missing.
