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
  py: "Checked before this page is published: for every length, every repeat and both ways of matching, the Python cuts the same chunks, sends the same ones and finds the same words as the demo."
  embed: "How the chunks were turned into numbers for this demo, not my pipeline’s own code. It ran once, before this page was built. My pipeline ran on Azure OpenAI and Azure Blob Storage."
real:
  - t: "Real"
    d: "The pipeline on Azure OpenAI and Azure Blob Storage, the clean-up of its sources, the tuning of chunks, prompts and retrieval, and the usage and feedback logs."
  - t: "Made up"
    d: "The phone company, its four old sources, its guides and the questions. None of it is Telstra’s."
  - t: "Recorded"
    d: "The vectors and every cosine score (all-MiniLM-L6-v2), and the answers with their word chances (gpt-oss-20b), from two open models. Each answer is word for word what the model wrote to exactly the message shown. Long dashes were switched off, its layout is left out, and it was asked again after a made-up phone number or an American spelling. No model runs while you read."
    paper: false
  - t: "Written for this page"
    d: "The readers, the clean-up rules, the model’s instructions, the SQL and the Python. The settings that won, such as 60 words a chunk, won on these made-up guides, not on my pipeline."
evidence: { type: "confidential", note: "A replication built inside Telstra." }
---

AskTelstra is an internal knowledge assistant that others built. I replicated it as an end-to-end retrieval-augmented generation pipeline on Azure OpenAI, then refined and discussed it with the data scientist behind the original.

I consolidated and cleaned semi-structured and unstructured content from several internal sources: one format, no duplicates, aligned metadata.

Documents are split into chunks with tuned overlap, turned into vector embeddings and stored in Azure Blob Storage. The assistant retrieves the closest passages and answers from them. I tuned prompts, chunking and retrieval over review cycles, and added usage analytics and feedback logging to show where information is missing.
