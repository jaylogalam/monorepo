# System design

```mermaid
flowchart LR
  UI["Knowledge Search app"]
  API["FastAPI server"]
  R2[("Cloudflare R2<br/>files")]
  PG[("PostgreSQL + pgvector<br/>document info, chunks, embeddings")]
  EMB["Embedding model"]
  LLM["LLM provider"]

  UI --> API
  API --> R2
  API --> PG
  API --> EMB
  API --> LLM
```

The embedding model and LLM provider are used only by the features that need them (ingestion, search, question answering). See [Features](features.md).

# Tech stack

TODO

# Observability

TODO

# Deployment

TODO
