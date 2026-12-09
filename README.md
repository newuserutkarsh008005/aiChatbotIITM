# IIT Madras AI Personal Tutor — Backend

A single Express.js (JavaScript ES Modules) backend for an AI tutor integrated into an IIT Madras website. It is intentionally **not** split into microservices and does not include a student-authentication system in this initial version.

## What is included

- PDF upload endpoint and local development file storage
- PDF text extraction with page metadata
- Week-wise structured JSON generation (deterministic extraction; no LLM invents missing notes)
- Topic-aware chunking with page/week/lecture metadata
- Gemini embeddings and Neon PostgreSQL + pgvector storage
- Vector retrieval with source citations
- Gemini/Groq answer generation with bounded fallback
- Anonymous tutor conversations identified by a client-generated session ID
- Course/week listing and document-processing status endpoints
- Structured PYQ/quiz/end-term question extraction, practice, analytics, and mock tests
- Prisma 6.19.3 schema and SQL migration

## Important scope and deployment notes

1. **No login/authentication:** this version is designed as a public website tutor. The optional `INGESTION_API_KEY` protects upload and ingestion routes. Set it for any deployed environment. Public student-specific progress or private chat history is not implemented.
2. **Upload storage:** files are stored locally under `uploads/` for development. Many free hosting filesystems are ephemeral, so before public deployment replace `LocalFileStorage` with a durable object-storage adapter. Do not assume a hosting disk persists.
3. **Free tiers:** Gemini, Groq, Neon and hosting plans have quotas and limits that can change. This project does not promise unlimited free use.
4. **Embeddings:** set `EMBEDDING_DIMENSIONS` to match the selected embedding model output. The migration defaults to 768. Confirm the model's supported output dimension for your API account before indexing.
5. **PDFs:** text-based PDFs are supported. Scanned pages and handwriting require OCR; this starter marks low-text documents and returns a clear message rather than pretending OCR has happened. OCR is a later add-on.
6. **Week detection:** provide `weekNumber` and `courseCode` at upload time. The backend does not guess week boundaries from arbitrary PDFs.
7. **JSON output:** extracted text is preserved in JSON by page and chunks. It is not a semantic rewrite or a guarantee of lecture/topic recognition. You can edit/curate the JSON before indexing.

## Requirements

- Node.js 20+
- Neon PostgreSQL project with `pgvector` extension available
- Gemini API key for embeddings; Gemini and/or Groq key for answer generation

## Setup

```bash
npm install
cp .env.example .env
```

Fill in `DATABASE_URL`, `DIRECT_URL`, and AI keys. For Neon, use the pooled connection string for `DATABASE_URL` and the direct (non-pooled) connection string for `DIRECT_URL`.

```bash
npx prisma validate
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

API base URL: `http://localhost:5000/api/v1`

Health: `GET /api/v1/health`

## Deploying on Vercel

The repository supports separate Vercel projects for the frontend and API:

1. Create a frontend project from this repository with **Root Directory** set to `frontend`. Use the Next.js preset and set `NEXT_PUBLIC_API_BASE_URL` to the backend deployment URL ending in `/api/v1`.
2. Create a backend project from the same repository with **Root Directory** set to `.`. Vercel detects the default-exported Express app in `src/app.js`; `vercel.json` sets a 60-second function limit. Vercel's `VERCEL` environment flag makes Admin JSON uploads process inline before the function returns instead of relying on `setImmediate` background work.
3. Configure the backend project's `DATABASE_URL`, `DIRECT_URL`, `GEMINI_API_KEY`, `INGESTION_API_KEY`, and `CORS_ORIGIN`. `CORS_ORIGIN` must include the deployed frontend origin. Run `npx prisma migrate deploy` against the production database before accepting uploads.

Vercel functions can still have cold starts; this setup avoids a sleeping always-on service but does not guarantee warm instances. Admin JSON ingestion must complete within the configured function duration. PDF uploads and generated images currently use local filesystem paths; Vercel's `/tmp` is transient, so those files are not durable across invocations. Use persistent object storage before relying on PDF reprocessing or generated-image URLs in production.

## Document ingestion flow

1. `POST /api/v1/documents/upload` with multipart field `file`, plus `courseCode`, `courseName`, `weekNumber`, and optional `title`.
2. The API stores the PDF locally and creates document metadata.
3. `POST /api/v1/documents/:id/process` extracts page text, creates structured JSON, chunks it, generates embeddings, and saves chunks/vectors.
4. Retrieve JSON with `GET /api/v1/documents/:id/content`.
5. Search notes with `POST /api/v1/knowledge/search`.
6. Ask the tutor with `POST /api/v1/tutor/chat`.

For ingestion endpoints, if `INGESTION_API_KEY` is configured, include `x-ingestion-key: YOUR_KEY`.

### Upload example (curl)

```bash
curl -X POST http://localhost:5000/api/v1/documents/upload \
  -F 'file=@Week_1.pdf' \
  -F 'courseCode=BSCCS2003' \
  -F 'courseName=Programming Modern Applications' \
  -F 'weekNumber=1' \
  -F 'title=Week 1 Notes'
```

### Process example

```bash
curl -X POST http://localhost:5000/api/v1/documents/DOCUMENT_ID/process \
  -H 'x-ingestion-key: YOUR_KEY'
```

### Search example

```bash
curl -X POST http://localhost:5000/api/v1/knowledge/search \
  -H 'Content-Type: application/json' \
  -d '{"query":"Explain client-server architecture","courseCode":"BSCCS2003","weekNumber":1}'
```

### Tutor example

```bash
curl -X POST http://localhost:5000/api/v1/tutor/chat \
  -H 'Content-Type: application/json' \
  -d '{"sessionId":"demo-session-1","message":"Explain client-server architecture with an example","courseCode":"BSCCS2003","weekNumber":1}'
```

## Main API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | API and DB health |
| POST | `/documents/upload` | Upload PDF |
| POST | `/documents/:id/process` | Extract, JSON, chunk, embed, index |
| GET | `/documents` | List documents |
| GET | `/documents/:id` | Document metadata/status |
| GET | `/documents/:id/content` | Week-wise extracted JSON |
| DELETE | `/documents/:id` | Delete metadata/chunks and local file |
| GET | `/courses` | List courses |
| GET | `/courses/:courseCode/weeks` | List available weeks |
| POST | `/knowledge/search` | Semantic vector search |
| POST | `/tutor/chat` | RAG-grounded tutor response |
| GET | `/tutor/sessions/:sessionId` | Read anonymous session history |

## Data model

- `Course`: course code/name
- `StudyDocument`: source PDF, week, storage key, status and extracted JSON
- `DocumentChunk`: extracted text and page/week metadata
- `Conversation` / `Message`: anonymous session history
- `ProviderUsage`: basic provider call logging

## Security before production

- Set `INGESTION_API_KEY` and keep it secret.
- Restrict `CORS_ORIGIN` to the IIT Madras website domain.
- Add upload quotas, malware scanning and file-size limits.
- Replace local storage with durable object storage.
- Add request-level abuse controls and per-session AI quotas.
- Confirm the institution approves the data sources and AI-provider data handling terms.
- Do not upload restricted student records or confidential institutional documents to consumer/free AI APIs without approval.

## Limitations

This is a functional MVP foundation, not a production-certified deployment. It does not include OCR for handwritten notes, SSO, per-student progress, admin roles, streaming, reranking, or a durable cloud object-storage adapter.

## PYQ preparation system

Question-bearing documents use a separate processing branch from NOTES. The backend extracts source-grounded questions with Gemini, validates quoted question wording and any answer-key evidence against selectable text on the cited PDF page, stores questions in `Question`, and embeds extracted question text in `DocumentChunk`. Reprocessing updates rows by a stable document-scoped content key rather than duplicating them. NOTES continue through the existing week JSON, chunking, and embedding pipeline.

Apply the additive schema migration and regenerate Prisma Client with the project's pinned Prisma 6.19.3 installation:

```bash
npx prisma migrate deploy
npx prisma generate
```

Do not use `prisma migrate reset` with the configured Neon database. Upload and processing routes use the existing optional `x-ingestion-key` protection.

### Uploading notes and exam papers

Legacy NOTES requests remain valid with `courseCode`, `courseName`, `weekNumber`, and `file`; omitted `documentType` defaults to `NOTES`.

```bash
curl -X POST http://localhost:5000/api/v1/documents/upload \
  -H 'x-ingestion-key: YOUR_KEY' \
  -F 'file=@end-term-2025.pdf' \
  -F 'courseCode=BSCCS2003' \
  -F 'courseName=Programming Modern Applications' \
  -F 'documentType=PYQ' \
  -F 'examType=End Term' \
  -F 'examDate=2025-12-01' \
  -F 'totalMarks=100' \
  -F 'durationMinutes=180' \
  -F 'title=December 2025 End Term'
```

`documentType` accepts `NOTES`, `PYQ`, `QUIZ`, or `END_TERM`. `weekNumber` is required and positive for NOTES, optional for question papers. `examDate` must be a valid date, `totalMarks` positive, and `durationMinutes` a positive integer. Upload creates metadata; process the returned document ID to extract it:

```bash
curl -X POST http://localhost:5000/api/v1/pyq/documents/DOCUMENT_ID/process \
  -H 'x-ingestion-key: YOUR_KEY'
```

### PYQ APIs

All routes below are relative to `/api/v1/pyq`.

| Method and route | Purpose |
|---|---|
| `GET /documents?courseCode=...&examType=...` | List completed exam/question documents and question counts |
| `GET /questions?courseCode=...&documentType=PYQ&topic=...&difficulty=...&questionType=MCQ` | Paginated question search; supports course, document type, topic, difficulty, and type filters |
| `GET /questions/:id` | Read a question and request a grounded explanation |
| `GET /topics?courseCode=...&documentType=PYQ` | Count extracted questions per topic |
| `GET /analytics/:sessionId?courseCode=...` | Anonymous practice accuracy, topic performance, and mock history |
| `POST /prepare` | Summarize observed topic counts, exam/year distribution, recommendations, papers, and review backlog |
| `POST /practice` | Select practice questions or submit an answer for evaluation and explanation |
| `POST /mock/start` | Create an ordered timed mock from matching questions |
| `POST /mock/submit` | Submit a mock once; subsequent submissions return the stored result |
| `GET /mock/:id?sessionId=...` | Read mock history for its owning anonymous session |
| `POST /documents/:id/process` | Reprocess an uploaded question document; requires ingestion key |

Practice selection example:

```json
{
  "sessionId": "anonymous-session-1",
  "courseCode": "BSCCS2003",
  "topic": "Networking",
  "questionType": "MCQ",
  "limit": 10
}
```

Submit an answer by adding `questionId`, `answer`, and optional `timeTakenSeconds` to the practice request. MCQ/MSQ/NAT answers are graded only when an official answer is stored. Subjective and unverified questions remain unevaluated; they are not silently marked wrong or right.

Mock workflow:

1. `POST /mock/start` with `sessionId`, `courseCode`, `durationMinutes`, and optional `questionCount`, `totalMarks`, `topic`, `difficulty`, or `documentType`.
2. Keep the returned ordered question set and `id` for the student session.
3. `POST /mock/submit` with `mockTestId`, the same `sessionId`, and `answers: [{"questionId":"...","answer":"B"}]`.
4. Read the stored result with `GET /mock/:id?sessionId=...`. Only officially verifiable objective answers receive marks; unsupported/subjective answers do not receive fabricated scores. A late submission is marked `EXPIRED` and receives no credit.

### Supported question types and answer provenance

- `MCQ`: one selected option; case-insensitive choice-label evaluation.
- `MSQ`: selected option set; exact set evaluation.
- `NAT`: numeric answer; configured tolerance is used only when present, otherwise a small floating-point tolerance is applied.
- `SUBJECTIVE`: stored and explainable, but not automatically graded.
- `UNKNOWN`: retained only when source wording is verifiable and flagged for review.

`OFFICIAL` is reserved for an answer explicitly present in supplied paper/answer-key text with source evidence. AI explanations are stored separately and never promote an answer to official. If extraction is incomplete, choices are missing, wording cannot be verified against the page, or the AI solution is uncertain, the question remains unverified and/or `needsReview` is set. Preparation recommendations are derived only from extracted records; they do not represent official exam weightage.

### Environment and extraction limitations

The system uses the existing Gemini provider and needs `GEMINI_API_KEY` for question extraction, explanations, and embeddings; it uses the configured Neon `DATABASE_URL`/`DIRECT_URL` and PostgreSQL `pgvector`. No additional AI SDK or OCR engine is introduced. `pdfjs-dist` extracts selectable text only: scanned/image-only pages are listed as pages needing review, and diagrams, screenshots, handwritten text, and image-based code are not reconstructed. Text-heavy pages are processed in small sequential batches. Verify extracted wording and answers before relying on them for an assessment.

### MAD1 ingestion test

The guarded test script expects one PDF filename containing `Quiz 1` or `Q1`, one containing `Quiz 2` or `Q2`, and one containing `End-Term`, `End Term`, `End-Semester`, or `Endsem`, all under `test-papers/`. It checks for all three before contacting the backend. After reviewing the files and confirming they are ready, run from the project root:

```bash
node scripts/mad1-pyq-ingestion-runner.js --confirm-upload
```

Without `--confirm-upload`, the script performs file preflight only. The authorized run uses a unique anonymous test session, reuses an exact existing document match rather than uploading it again, and scopes practice/mock writes to the selected test document. It generates `reports/mad1-pyq-ingestion-report.md`; the script does not print the ingestion key or database credentials.

## Tutor visualisation (automatic)

The chat route now optionally attaches a `visuals` array to its existing response. It uses a conservative rule-based decision after the normal RAG answer has been generated:

- Technical structures (architecture, workflows, algorithms, data flow, etc.) produce Mermaid source (`type: diagram`, `format: mermaid`). Render this in the website with a Mermaid-compatible frontend component.
- Conceptual explanations that benefit from an illustration use the configured Gemini image model. The PNG/JPEG/WebP is saved under `GENERATED_IMAGE_DIR` and served from `/api/v1/visuals/:filename`.
- If no visual is useful, or visual generation fails, `visuals` is an empty array. The text answer is still returned.

Add these settings to `.env` (defaults are shown):

```env
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image
VISUALIZATION_ENABLED=true
GENERATED_IMAGE_DIR=./generated-images
```

Apply the additive message-metadata migration:

```bash
npx prisma migrate deploy
npx prisma generate
```

The `Message.visuals` JSON field stores the visual metadata with the assistant message, so the session-history endpoint returns it too. The local image directory is suitable for development only. For Render or another ephemeral host, use persistent object storage (e.g. an S3-compatible bucket) and save the durable URL in the visual metadata; otherwise generated image files may disappear after redeploy/restart.

Example visual response item for a diagram:

```json
{
  "type": "diagram",
  "format": "mermaid",
  "title": "Concept diagram",
  "code": "flowchart TD\\n A[Client] --> B[Server]"
}
```

Example visual response item for an image:

```json
{
  "type": "image",
  "format": "image/png",
  "title": "Generated learning illustration",
  "url": "/api/v1/visuals/FILE.png",
  "alt": "Educational illustration...",
  "caption": "..."
}
```
