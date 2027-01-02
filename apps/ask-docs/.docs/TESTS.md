# Ask Feature Test Suite

The Ask feature is covered across three test layers:

| Layer | Framework | Run Command |
| --- | --- | --- |
| Backend integration & unit | pytest | `uv run pytest` (from `apps/ask-docs/server/`) |
| Frontend unit | Vitest | `pnpm test` (from `apps/ask-docs/web/`) |
| Frontend E2E (mocked API) | Playwright | `pnpm test:e2e` (from `apps/ask-docs/web/`) |
| Frontend E2E UI (interactive) | Playwright | `pnpm test:e2e:ui` (from `apps/ask-docs/web/`) |

---

## 1. Backend Integration & Unit Tests

- **File:** [`../server/tests/test_ask.py`](../server/tests/test_ask.py) (21 test functions / 24 cases)
- **Database & Auth:** [`../server/tests/conftest.py`](../server/tests/conftest.py) clears Postgres tables before each test, runs the FastAPI app in-process, and signs test JWTs with fake Ed25519 keys.
- **Fakes:** [`../server/tests/fakes.py`](../server/tests/fakes.py) stubs embeddings (`FakeEmbedder`), LLM streaming (`FakeAnswerer`), and S3 links (`FakeStorage`).

### Auth & Validation

- **[Auth required](../server/tests/test_ask.py#L123-L142):** All 6 Ask, conversation, and document-file routes return `401` without a token and `403` for non-members.
- **[Blank question rejected](../server/tests/test_ask.py#L145-L149):** Whitespace-only questions return `422`.

### Ask Flow, Retrieval & Streaming

- **[Cited answer & persistence](../server/tests/test_ask.py#L152-L184):** Streams `meta`, `passages`, `token`, and `done` events, hides `queued` docs, drops invalid `[99]` citations, decrements quota (`30` to `29`), and saves the turn in Postgres.
- **[Exact term ranking](../server/tests/test_ask.py#L187-L201):** Hybrid search keeps an exact code (`ZX-9000`) in the top 2 results even when its vector does not match.
- **[Passage limit](../server/tests/test_ask.py#L204-L209):** Caps retrieved passages at 8 when 12 chunks match.
- **[Stopword-only query](../server/tests/test_ask.py#L212-L218):** Queries with only stopwords (`"the and of"`) safely return `exact_word_only` and no passages.

### Conversations & Privacy

- **[Follow-up history](../server/tests/test_ask.py#L221-L242):** Reusing `conversation_id` passes prior turns to the LLM, embeds both turns together, and increments `message_count`.
- **[Conversation isolation & deletion](../server/tests/test_ask.py#L245-L266):** Other members get `404` on someone else's thread; owner deletion returns `204` and deletes child messages.

### Grounding & Refusals

- **[Low-similarity short-circuit](../server/tests/test_ask.py#L269-L283):** Weak vector matches return `not_in_documents` with closest passages, skip the LLM, and keep quota at `30`.
- **[Empty library](../server/tests/test_ask.py#L286-L293):** Returns `not_in_documents` with empty passages when no documents exist.
- **[Model refusal buffered](../server/tests/test_ask.py#L296-L306):** Hides `"Not in the documents."` token events, returns `not_in_documents`, and decrements quota because the model ran.

### Fallbacks, Quotas & Degraded Modes

- **[Groq fallback](../server/tests/test_ask.py#L309-L320):** Falls back to Groq when Gemini hits a quota or outage error (2 cases).
- **[Answers unavailable notices](../server/tests/test_ask.py#L323-L343):** Shows distinct quota (`until 00:00 PT`) and outage (`right now`) notices with passages only, leaving member quota untouched.
- **[Provider daily cap](../server/tests/test_ask.py#L346-L359):** Skips Gemini once its daily usage reaches `500` and returns `answers_unavailable`.
- **[Member & admin daily limit](../server/tests/test_ask.py#L362-L385):** Blocks both `member` and `admin` roles at 30 answers with `daily_limit_reached`, passages only, and no LLM call (2 cases).
- **[Embedder failure fallback](../server/tests/test_ask.py#L388-L408):** Falls back to `exact_word_only` full-text passages on embedder quota or outage errors without spending member quota (2 cases).
- **[Embedder daily cap](../server/tests/test_ask.py#L411-L425):** Skips calling the embedder at `1000` daily calls and returns `exact_word_only`.

### Document Links, Privacy & Helpers

- **[Document file links](../server/tests/test_ask.py#L428-L445):** Returns a presigned URL (`200`), `404` for missing docs, and `503` when storage is unconfigured or fails.
- **[No content in logs](../server/tests/test_ask.py#L448-L470):** Verifies question, passage, and answer text never appear in `ask_docs` logs.
- **[Citation extraction](../server/tests/test_ask.py#L473-L488):** Preserves first-seen citation order, removes duplicates, and drops out-of-range markers.
- **[RPM rate limiter](../server/tests/test_ask.py#L491-L496):** Enforces per-key minute limits in `MinuteRateLimiter` while keeping keys isolated.

---

## 2. Frontend Unit Tests (Vitest)

- **Files:** [`../web/src/features/ask/__tests__/format.test.ts`](../web/src/features/ask/__tests__/format.test.ts) (5 tests) and [`../web/src/features/ask/__tests__/sse.test.ts`](../web/src/features/ask/__tests__/sse.test.ts) (2 tests)
- **[Citation parsing](../web/src/features/ask/__tests__/format.test.ts#L10-L26):** Converts valid `[N]` markers into citation tokens and leaves invalid ones like `[99]` as plain text.
- **[Passage highlighting](../web/src/features/ask/__tests__/format.test.ts#L28-L50):** Highlights query terms (including codes like `ZX-9000` and `v1.2`) case-insensitively while preserving casing, and leaves text plain for stopword-only queries (2 tests).
- **[PDF page links](../web/src/features/ask/__tests__/format.test.ts#L52-L64):** Appends `#page=N` only for PDFs with a page number.
- **[Timestamps](../web/src/features/ask/__tests__/format.test.ts#L66-L79):** Formats turn timestamps as `Today`, `Yesterday`, or `Mon D` in 12-hour time.
- **[SSE parsing](../web/src/features/ask/__tests__/sse.test.ts#L5-L48):** Reassembles frames split across chunks (including `\r\n`), skips comments and empty frames, and joins multiline `data:` fields (2 tests).

---

## 3. Frontend E2E Tests (Playwright)

- **File:** [`../web/e2e/ask.spec.ts`](../web/e2e/ask.spec.ts) (11 tests)
- **Mocking:** Intercepts `/get-session`, `/me`, `/ask/quota`, `/conversations*`, `/ask`, and `/documents/*/file` with `page.route` (plus an in-page `fetch` hook for step-by-step SSE streaming).

### Empty States & Navigation

- **[Desktop empty state & member nav](../web/e2e/ask.spec.ts#L117-L174):** Checks heading, quota count, blank-input guard, 3 prompt suggestions, account menu (`Escape` to close), member nav hiding `Members`/`Usage`, `/members` redirect, and `/documents` placeholder.
- **[Admin navigation](../web/e2e/ask.spec.ts#L176-L187):** Confirms admins see and can open `Members` and `Usage`.
- **[Mobile 375 empty state](../web/e2e/ask.spec.ts#L189-L212):** Verifies compact mobile copy, quota label, and mobile composer controls.

### Streaming, Answers & Theme

- **[Streaming transitions](../web/e2e/ask.spec.ts#L214-L309):** Steps through loading (`Searching documents…`), partial streamed text (`Streaming answer`), and final settled answer with decremented quota (`26 of 30`).
- **[Cited answer, highlights & PDF popup](../web/e2e/ask.spec.ts#L311-L395):** Verifies 8 passages, `<mark>` highlights, `[1]` jump links, and opening a source PDF at `#page=12`.
- **[Dark mode answer](../web/e2e/ask.spec.ts#L397-L444):** Emulates dark scheme, checks the `dark` class on `<html>`, and renders a cited answer.

### No-Answer & Degraded States

- **[Not in documents](../web/e2e/ask.spec.ts#L446-L497):** Shows `Not in the documents` and `Closest passages` without an `Answer` region.
- **[Answers unavailable notices](../web/e2e/ask.spec.ts#L499-L554):** Checks both quota and outage banners, passages-only mode, hidden quota label, and `Search passages` follow-up.
- **[Daily limit reached](../web/e2e/ask.spec.ts#L556-L593):** Checks the daily-limit notice, `0 of 30 answers left today`, and passages-only view.
- **[Exact-word search only](../web/e2e/ask.spec.ts#L595-L633):** Checks the exact-word notice and passages region without an `Answer` region.

### Multi-turn & History

- **[Follow-up, reload & history drawer](../web/e2e/ask.spec.ts#L635-L814):** Verifies `?c=` URL sync, follow-up `conversation_id`, reload persistence, thread switching, deleting the active thread, and starting a `New thread`.

---

## Coverage Boundaries

- **Frontend E2E:** All backend endpoints and SSE streams are mocked, so live frontend-to-FastAPI wire contracts are not tested here.
- **Backend pytest:** Embeddings, LLMs, and S3 storage are faked, so live third-party SDK and network integrations are not exercised.
