# Enterprise Document Intelligence Assistant

A portfolio-ready retrieval-augmented generation (RAG) application that turns PDF, DOCX, and TXT files into a searchable knowledge base. Users can ask natural-language questions and receive grounded answers with source excerpts, page numbers, retrieval scores, and transparent fallback behavior.

> **Status:** MVP implemented, live-tested with Gemini, and covered by 21 automated tests. A Gemini API key is required only for live indexing and question answering; health checks, builds, type checking, and tests run without it.

## Why this project matters

This project implements the RAG pipeline directly—without LangChain—so each stage is visible, testable, and explainable in an interview:

1. validate and parse an uploaded file;
2. normalize text while preserving page boundaries;
3. create overlapping, boundary-aware chunks;
4. embed chunks with Gemini;
5. persist vectors and metadata in a local JSON vector index;
6. embed a question and retrieve nearest chunks;
7. filter weak matches using cosine similarity;
8. ask the model to answer only from retrieved context;
9. return structured citations and latency metadata.

## Features

- PDF page-level extraction with `pdfjs-dist`
- DOCX extraction with Mammoth and plain-text ingestion
- Paragraph/sentence-aware overlapping chunks
- Batched Gemini embeddings
- Exact cosine-similarity search in a persistent local vector index
- Grounded generation through Gemini's OpenAI-compatible Chat Completions API
- Citations with filename, page, excerpt, chunk ID, and retrieval score
- Structured answer-support verification that suppresses misleading citations
- Deterministic no-context fallback that avoids an unnecessary LLM call
- Document list, detail, and deletion endpoints
- Extension, MIME type, file-count, and file-size validation
- Zod request and environment validation
- Helmet, CORS, API rate limiting, and request IDs
- Consistent success/error envelopes and centralized error handling
- Responsive React interface with upload, loading, empty, answer, citation, and error states
- Unit, service, API integration, and UI tests
- One-command local startup for the API and React client

## Architecture

```mermaid
flowchart LR
    User[React client] -->|Upload PDF, DOCX, TXT| Upload[Upload validation]
    Upload --> Parse[Parse and clean]
    Parse --> Chunk[Page-aware chunking]
    Chunk --> DocEmbed[Gemini document embeddings]
    DocEmbed --> Store[(Local vector index)]

    User -->|Ask question| API[Express API]
    API --> QueryEmbed[Gemini query embedding]
    QueryEmbed --> Store
    Store --> Retrieve[Cosine retrieval and threshold]
    Retrieve --> Generate[Grounded Gemini generation]
    Generate --> Verify{Directly supported?}
    Verify -->|Yes| Cited[Answer with cited passages]
    Verify -->|No| Abstain[Safe no-answer response]
    Cited --> User
    Abstain --> User
```

The server is split by responsibility:

```text
server/src/
├── chunking/       # Boundary-aware overlap strategy
├── config/         # Validated environment configuration
├── controllers/    # HTTP-to-service translation
├── middleware/     # Upload, validation, security, errors, request IDs
├── parsers/        # PDF, DOCX, and TXT adapters
├── repositories/   # Document catalog persistence
├── routes/         # Express endpoint definitions
├── services/       # Embedding, vector, retrieval, generation, orchestration
├── shared/         # Errors, response helpers, and text utilities
├── app.js           # Dependency composition and Express configuration
└── server.js        # Process lifecycle
```

Every vector record contains:

```json
{
  "documentId": "uuid",
  "filename": "handbook.pdf",
  "pageNumber": 12,
  "chunkId": "uuid:7",
  "chunkPosition": 7
}
```

### Key decisions

- **Direct pipeline over a framework:** keeps retrieval, score conversion, filtering, and prompting explicit.
- **Chunks do not cross page boundaries:** citation page numbers remain deterministic.
- **Exact cosine search:** the small-corpus MVP calculates similarity directly, keeping score conversion and threshold behavior easy to explain.
- **Two-stage answerability check:** vector similarity selects candidate passages, then Gemini must confirm that those passages directly support the answer. Unsupported answers return no citations even when a topically similar passage was retrieved.
- **Server-only Gemini client:** API keys never enter the browser bundle. Gemini's OpenAI-compatible endpoint keeps the transport adapter small and replaceable.
- **Separate metadata and vector files:** searchable chunks and embeddings are isolated from document-level display metadata while keeping local setup simple.
- **Dependency injection:** external services can be replaced in tests, avoiding network calls and API spend.

## Repository layout

```text
.
├── client/                 # React + Vite frontend
├── docs/screenshots/       # Portfolio screenshots
├── samples/                # Synthetic upload-ready demo documents
├── server/                 # Express API and RAG pipeline
├── .env.example
├── LICENSE
├── package.json            # npm workspaces
└── README.md
```

## Prerequisites

- Node.js 20 or newer (Node.js 22 recommended)
- npm 10 or newer
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create local configuration:

   ```bash
   cp .env.example .env
   ```

   On PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Create a key in [Google AI Studio](https://aistudio.google.com/app/apikey), then set `GEMINI_API_KEY` in `.env`.

4. Start the API and frontend together:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:5173`. The API is available at `http://localhost:4000`.

Vector records are saved in `server/data/vectors.json`. Runtime data is ignored by Git.

The health endpoint does not require Gemini:

```bash
curl http://localhost:4000/api/health
```

## Quick demo

The `samples/` directory contains synthetic data that is safe to use with the Gemini free tier. Start with `samples/employee-handbook.txt` and ask:

- `How many paid leave days do employees receive?` — should return `20` with a citation.
- `How soon must a security incident be reported?` — should return `within one hour` with a citation.
- `What is the maternity leave policy?` — should abstain, show zero sources, and state that no retrieved passage directly supports an answer.

For a cross-document demonstration, also upload `samples/data-retention-policy.txt` and `samples/incident-response-runbook.txt`. Uploading/indexing and asking questions consume Gemini API quota; automated tests do not.

## Configuration

| Variable | Default | Purpose |
|---|---:|---|
| `PORT` | `4000` | Express port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed browser origin |
| `GEMINI_API_KEY` | — | Server-only API credential from Google AI Studio |
| `GEMINI_BASE_URL` | Gemini OpenAI-compatible endpoint | Provider endpoint used by the server SDK |
| `GEMINI_CHAT_MODEL` | `gemini-3.6-flash` | Grounded answer model |
| `GEMINI_EMBEDDING_MODEL` | `gemini-embedding-001` | Chunk/query embedding model |
| `GEMINI_EMBEDDING_BATCH_SIZE` | `100` | Inputs per embedding request |
| `VECTOR_STORE_PATH` | `./data/vectors.json` | Persistent local vector index |
| `CHUNK_SIZE` | `1200` | Approximate maximum chunk characters |
| `CHUNK_OVERLAP` | `200` | Repeated characters between chunks |
| `RETRIEVAL_TOP_K` | `5` | Candidate chunks returned by search |
| `SIMILARITY_THRESHOLD` | `0.35` | Minimum cosine similarity |
| `MAX_FILE_SIZE_MB` | `10` | Upload limit |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate-limit window |
| `RATE_LIMIT_MAX` | `100` | Requests per window |

Changing the embedding model can change vector dimensions. Delete and re-index documents after changing embedding models.

## API

All responses use a predictable envelope:

```json
{
  "success": true,
  "data": {},
  "meta": { "requestId": "uuid" }
}
```

Errors use:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed"
  },
  "meta": { "requestId": "uuid" }
}
```

### Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Process liveness |
| `POST` | `/api/documents` | Upload and synchronously index multipart field `file` |
| `GET` | `/api/documents` | List indexed documents |
| `GET` | `/api/documents/:id` | Get document metadata |
| `DELETE` | `/api/documents/:id` | Delete metadata and all vector chunks |
| `POST` | `/api/chat` | Retrieve context and generate a grounded answer |

Upload example:

```bash
curl -X POST http://localhost:4000/api/documents \
  -F "file=@./sample.pdf"
```

Chat request:

```json
{
  "question": "What is the records retention period?",
  "documentIds": ["optional-document-uuid"],
  "topK": 5
}
```

Chat result:

```json
{
  "answer": "Records are retained for seven years [1].",
  "citations": [
    {
      "chunkId": "document-uuid:4",
      "documentId": "document-uuid",
      "filename": "retention-policy.pdf",
      "pageNumber": 8,
      "excerpt": "Records must be retained for seven years...",
      "retrievalScore": 0.8732
    }
  ],
  "retrievalScores": [{ "chunkId": "document-uuid:4", "score": 0.8732 }],
  "processingTimeMs": 842,
  "enoughRelevantContext": true
}
```

## Testing and quality checks

```bash
npm test
npm run typecheck
npm run test:coverage
npm run build
```

The test suite covers Gemini structured responses, embedding order, chunk boundaries, similarity filtering, supported and unsupported citation behavior, file validation, API envelopes, and UI states. Gemini is mocked at the service boundary, so tests do not consume API quota.

## Screenshot

![Grounded answer showing filename, page, excerpt, and retrieval score](docs/screenshots/grounded-answer.png)

## MVP implementation roadmap

- [x] Monorepo and validated configuration
- [x] Express architecture, security middleware, and API contracts
- [x] PDF/DOCX/TXT parsing and text cleaning
- [x] boundary-aware chunking and metadata
- [x] Gemini embeddings and local vector persistence/search
- [x] grounded Gemini generation and abstention
- [x] document management and React UI
- [x] automated tests and production build
- [x] live Gemini integration and end-to-end smoke test
- [x] safe abstention with unsupported-source suppression
- [ ] production observability and managed persistence

## Limitations

- DOCX does not contain stable rendered page boundaries. MVP DOCX citations use page `1`; precise pages require rendering DOCX to a paginated format first.
- Image-only/scanned PDFs need an OCR stage.
- Upload indexing is synchronous; large production workloads should use a durable job queue and explicit `processing/failed/ready` states.
- The document catalog is a JSON file intended for a single server process. Use PostgreSQL for concurrency, transactions, and user ownership.
- The local vector index uses exact linear search and rewrites a JSON file on updates. This is transparent and convenient for a small portfolio corpus, but it is not intended for concurrent or large-scale workloads.
- Relevance confidence depends on the corpus and must be calibrated with an evaluation dataset; `0.35` is a starting threshold, not a universal guarantee.
- Authentication, tenant isolation, streaming, hybrid search, reranking, and conversation memory are intentionally outside the MVP.
- Production hosting is not included in this MVP. A later deployment should replace the JSON vector index with a managed vector database and use conventional Node/static-site hosting.

## Future improvements

1. Build a labeled evaluation set with answerable and unanswerable questions.
2. Measure retrieval hit rate, mean reciprocal rank, answer faithfulness, and end-to-end latency.
3. Compare fixed, sentence-aware, and semantic chunking strategies.
4. Add BM25/vector hybrid search and optional cross-encoder reranking.
5. Stream model output with server-sent events.
6. Add conversation history with query rewriting.
7. Move ingestion to a queue with progress events and retry/dead-letter handling.
8. Add authentication, PostgreSQL metadata, and per-user vector namespaces or metadata filters.
9. Add OpenTelemetry traces, structured logs, and cost/token metrics.
10. Add OCR, table extraction, and richer document layout metadata.

## Security notes

- Never place `GEMINI_API_KEY` in `client/` or a `VITE_` variable.
- Gemini's unpaid tier may use submitted content to improve Google products. Use public or synthetic documents for this portfolio demo, not confidential enterprise data.
- `.env`, runtime document metadata, uploads, vector data, coverage, and builds are ignored by Git.
- Uploaded bytes remain in memory during synchronous ingestion and are not written to the repository.
- MIME and extension validation reduces accidental uploads but is not malware scanning. Add content signatures and scanning for untrusted production uploads.

## Interview discussion prompts

- Why page-preserving chunks improve citation reliability but may reduce contextual continuity.
- How cosine distance becomes a user-facing relevance score and how to calibrate its threshold.
- Why retrieval quality and answer faithfulness require separate evaluations.
- How dependency injection keeps the pipeline testable without API calls.
- What changes are required for asynchronous ingestion, multi-tenancy, and production scaling.

## Resume-ready project bullets

- Built a full-stack retrieval-augmented generation application with React, Express, Gemini embeddings, cosine retrieval, and document-level citations across PDF, DOCX, and TXT files.
- Designed a two-stage grounding guard that combines vector relevance filtering with structured LLM support verification, suppressing citations and abstaining when retrieved text does not answer the question.
- Organized the backend into independently testable parsing, chunking, embedding, retrieval, vector-storage, and generation services with Zod validation, centralized errors, rate limiting, and 21 automated tests.

## References

- [Gemini API key setup](https://aistudio.google.com/app/apikey)
- [Gemini OpenAI compatibility](https://ai.google.dev/gemini-api/docs/openai)
- [Gemini embeddings](https://ai.google.dev/gemini-api/docs/embeddings)
- [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing)
- [Mammoth](https://github.com/mwilliamson/mammoth.js)
- [PDF.js](https://mozilla.github.io/pdf.js/)

## License

Released under the [MIT License](LICENSE).
