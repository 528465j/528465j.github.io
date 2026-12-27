---
title: "Retrieval-Augmented Azure OpenAI Assistant"
valueLine: "A replication of AskTelstra (an internal knowledge assistant that answers staff questions on products, policies and procedures), refined and discussed with the data scientist behind the original."
themes: ["technical-ai-ml"]
tools: ["azure-genai-llm"]
roles: ["ai-ml-specialist", "data-scientist", "data-engineer"]
metrics: ["Natural-language access as an alternative to manual portal searches", "Reduced follow-up questions from frontline staff"]
evidence: { type: "confidential", note: "A replication built inside Telstra. Presented through explanation." }
featured: false
order: 2
---

Replicated AskTelstra, an internal knowledge assistant built by others, as an end-to-end Retrieval-Augmented Generation pipeline on Azure OpenAI. Consolidated and cleaned semi-structured and unstructured content from several internal sources, standardising formats, removing duplicates and aligning metadata into a single reliable source of truth.

Implemented document chunking with tuned overlap and generated vector embeddings, stored in Azure Blob Storage for low-latency, context-aware retrieval, then connected the vector store to Azure OpenAI behind a chat interface. Tuned prompts, chunking and retrieval settings over review cycles with a lead data scientist, and added usage analytics and feedback logging designed to surface information gaps.
