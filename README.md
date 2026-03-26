# Hacker News Reader + AI Summaries

A full-stack Hacker News reader that adds two things the native HN experience doesn't provide out of the box: **persistent story bookmarks** and **AI-powered summaries of discussion threads**. The entire system runs with a single `docker compose up --build`.

---

## Table of Contents

- [Quick Start (Docker)](#quick-start-docker)
- [Local Development (No Docker)](#local-development-no-docker)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Architecture & Key Decisions](#architecture--key-decisions)
- [Tradeoffs](#tradeoffs)
- [What I Would Improve Next](#what-i-would-improve-next)

---

## Quick Start (Docker)

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) with Compose support (v2+)

### 1 — Get a free Groq API key

1. Go to <https://console.groq.com/> and sign in or create a free account.
2. Open **API Keys** and create a new key.
3. Copy the key — you'll paste it in the next step.

### 2 — Configure your environment

```bash
cp .env.example .env
# then open .env and replace the placeholder value:
# GROQ_API_KEY=your_actual_key_here
```

### 3 — Build and start

```bash
docker compose up --build
```

All three services start in the correct dependency order (MongoDB → backend → frontend).

| Service | URL |
|---------|-----|
| Frontend | <http://localhost:4200> |
| Backend health | <http://localhost:3000/api/health> |

### 4 — Stop

```bash
docker compose down          # keep MongoDB data
docker compose down -v       # also wipe MongoDB volume
```

---

## Local Development (No Docker)

### Prerequisites

- Node.js ≥ 20 and npm ≥ 10
- MongoDB running locally on port 27017

### 1 — Environment

Create a `.env` file in the project root:

```
GROQ_API_KEY=your_actual_key_here
MONGODB_URI=mongodb://localhost:27017/hn-reader   # optional override
PORT=3000                                          # optional override
```

### 2 — Install dependencies

```bash
npm install --prefix backend
npm install --prefix frontend
```

### 3 — Start the backend

```bash
npm start --prefix backend
```

The Express server connects to MongoDB and listens on port 3000. You should see two `✅` log lines confirming the database connection and the HTTP server.

### 4 — Start the frontend (new terminal)

```bash
npm start --prefix frontend
```

Angular's dev server starts on <http://localhost:4200> and proxies every `/api` request to the backend via `frontend/proxy.conf.json`, so no CORS configuration is required during development.

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `GROQ_API_KEY` | — | **Required for AI summaries.** Get one free at <https://console.groq.com/>. |
| `MONGODB_URI` | `mongodb://localhost:27017/hn-reader` | Full MongoDB connection string. Inside Docker Compose this is automatically overridden to the service alias `mongodb`. |
| `PORT` | `3000` | Port the Express backend listens on. |

If `GROQ_API_KEY` is missing the application runs normally; only the *Summarize Discussion* button will return an error explaining the missing key.

---

## API Reference

### Hacker News proxy

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/hn/stories?type=top&page=1` | Paginated story list. `type` is `top`, `new`, or `best`. |
| `GET` | `/api/hn/stories/:id` | Full story with nested comment tree (fetched from Algolia). |

### Bookmarks

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/bookmarks` | All bookmarks, newest first. |
| `GET` | `/api/bookmarks?search=keyword` | Full-text search on title and author. |
| `GET` | `/api/bookmarks/:hnId/exists` | Boolean existence check. |
| `POST` | `/api/bookmarks` | Save a bookmark. Body matches the `Bookmark` model. |
| `DELETE` | `/api/bookmarks/:hnId` | Remove a bookmark by HN story ID. |

### AI Summary

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/summary/:id` | Generate (or retrieve cached) AI summary for a story. |

**Cache-first behaviour:** the backend checks MongoDB first. A cache hit returns `cached: true` and costs zero tokens. A cache miss calls Groq, persists the result, and returns `cached: false`.

---

## Architecture & Key Decisions

### High-level picture

```
Browser (Angular)
      │  /api proxy
      ▼
Express backend  ──► HN Firebase API (story IDs + metadata)
      │          ──► HN Algolia API  (full story + comments)
      │          ──► Groq API        (LLM summaries)
      ▼
MongoDB (bookmarks + cached summaries)
```

### Decision 1: Algolia over Firebase for detail pages

The Firebase HN API returns only a flat item ID for each comment, requiring one HTTP round trip per comment. The Algolia `/items/:id` endpoint returns the entire nested comment tree in a single call. For a story with 200 comments, this drops detail page latency from potentially hundreds of sequential requests to one.

### Decision 2: Server side API calls

All Groq requests are made by the Express backend, not the Angular client. This ensures the API key never leaves the server environment and cannot be extracted from browser network traffic or bundled JavaScript.

### Decision 3: MongoDB summary cache

Re-generating a summary for a popular story (viewed many times) would repeatedly consume tokens and add noticeable latency. Caching the result by `hnId` makes subsequent requests instant and free. The cache is persistent across restarts, so a summary generated once is available forever unless the MongoDB volume is explicitly wiped.

### Decision 4: Comment flattening with depth and count caps

To keep prompt size predictable and control cost, comments are flattened to at most **depth 3** and **40 total comments** before being sent to Groq. This trades off some long tail context (deeply nested replies) against reliable, bounded response times and token costs.

### Decision 5: Angular standalone components + lazy routes

Angular 17 standalone components eliminate the NgModule boilerplate that dominated earlier Angular versions. Combined with route level lazy loading, the initial JavaScript bundle is smaller, startup is faster, and each page component is independently deployable. The trade off is slightly more verbose route configuration.

### Decision 6: Idempotent bookmark creation

If the frontend sends a duplicate `POST /api/bookmarks`, the backend catches the MongoDB `E11000` duplicate key error and returns the existing bookmark with a `200 OK` instead of a `409 Conflict`. This prevents confusing errors from double clicks or retry logic.

### Project layout

```
├── backend/
│   └── src/
│       ├── index.js          Express app bootstrap
│       ├── routes/           Thin HTTP handler layers
│       │   ├── hn.routes.js
│       │   ├── bookmarks.routes.js
│       │   └── summary.routes.js
│       ├── services/         External API integration
│       │   ├── hn.service.js
│       │   └── ai.service.js
│       └── models/           Mongoose schemas
│           ├── Bookmark.js
│           └── Summary.js
├── frontend/
│   └── src/
│       └── app/
│           ├── components/   Feature components (standalone)
│           │   ├── story-list/
│           │   ├── story-detail/
│           │   ├── comment/
│           │   └── bookmarks/
│           └── services/
│               └── api.service.ts   All HTTP calls centralised here
├── docker-compose.yml
└── .env.example
```

---

## Tradeoffs

**Synchronous AI calls vs. a job queue.** Summary generation is handled inline within the HTTP request. This is simple and easy to reason about, but a user will see a loading spinner for 2–5 seconds while Groq responds. Under high load or with slow network conditions, this request could time out. A proper production system would use a queue to process summaries asynchronously and notify the client via WebSocket or polling.

**MongoDB for caching vs. Redis.** MongoDB is already in the stack as the bookmark store, so using it for summary caching avoids introducing a second data store. However, MongoDB is not optimised for high throughput cache reads the way Redis is. For a high traffic deployment, moving the summary cache to Redis with a TTL would improve performance and reduce MongoDB load.

**RxJS directly vs. NgRx for state management.** The frontend uses RxJS `Observable` chains without a global state manager. This is appropriate for an MVP where each page is relatively self contained, but as features grow (e.g., shared bookmark state between components, real time updates), the lack of a single source of truth will create synchronisation bugs. NgRx or a signals based approach would be the right evolution.

**Comment depth cap trades accuracy for predictability.** Limiting summarisation to depth 3 comments and 40 total means the AI sometimes misses nuanced sub thread discussions. The cap was chosen to keep the prompt reliably under Groq's context window and to bound cost, but a smarter strategy (e.g., selecting the highest voted comments across all depths) would produce more representative summaries.

---

## What I Would Improve Next

**Testing and reliability**
- Add unit tests for all backend service functions (HN fetch logic, AI prompt construction, comment flattening).
- Add integration tests for each Express route using supertest against an in memory MongoDB instance.
- Add Angular component tests and API service tests using Jest and Angular Testing Library.

**Observability**
- Add structured JSON logging with correlation IDs so individual requests can be traced end-to-end.
- Expose Prometheus metrics (request count, duration histograms, AI cache hit rate) and hook them into a Grafana dashboard.
- Integrate error tracking (e.g., Sentry) for both frontend and backend.

**Developer experience**
- Add a CI/CD pipeline (GitHub Actions) that runs linting, tests, and Docker image builds on every pull request.
- Add a pre-commit hook (Husky + lint-staged) for consistent code style.

**Security hardening**
- Narrow the CORS `origin` allowlist to specific domains in production instead of allowing all origins.
- Inject the `GROQ_API_KEY` via a secrets manager (AWS Secrets Manager, HashiCorp Vault) rather than a plain environment variable.
- Add rate limiting on the summary endpoint to prevent abuse.
- Run `npm audit` in CI and block on high-severity vulnerabilities.

**Scalability**
- Move summary generation to an async job queue so the HTTP response returns immediately and the client polls or subscribes via WebSocket.
- Add a Redis cache layer in front of MongoDB for the most frequently accessed summaries.
- Paginate the bookmarks endpoint and add cursor based pagination to the HN story list.

**User experience**
- Add user accounts so each person has their own bookmark and summary history.
- Show a "reading time" estimate and a collapsed by default comment tree to reduce visual noise on popular stories.
- Let users choose which AI model to use for summarisation (tradeoff between speed and depth).
- Add dark mode.# hnai
