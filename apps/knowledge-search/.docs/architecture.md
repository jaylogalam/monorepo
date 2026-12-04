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

| Layer           | Choice                                                             |
| --------------- | ------------------------------------------------------------------ |
| Frontend        | React, TypeScript, Vite, Tailwind, Shadcn, Base UI `@workspace/ui` |
| Backend         | FastAPI (Python 3.13+)                                             |
| Database        | PostgreSQL (Neon) + pgvector                                       |
| File Storage    | Cloudflare R2                                                      |
| Embedding Model | Not decided yet                                                    |
| LLM Provider    | Not decided yet                                                    |
| RAG Framework   | Not decided yet                                                    |
| Authentication  | `@workspace/auth`                                                  |

# Deployment

TODO
