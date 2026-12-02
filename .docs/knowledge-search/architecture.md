# Knowledge Search — Architecture

## System Design

```mermaid
flowchart LR
  UI["Knowledge Search app<br/>"]
  API["FastAPI server"]
  R2[("Cloudflare R2<br/>files")]
  PG[("PostgreSQL + pgvector")]
  AI["Embedding model + LLM<br/>"]

  UI --> API
  API --> R2
  API -.-> PG
  API -.-> AI
```
