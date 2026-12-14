# Written Final Examination Preparation (5 Syllabus-Aligned Topics)

This guide maps all five sample written-exam domains from `final/final project.md` (Section 7) to concrete architecture, diagrams, schemas, and trade-offs from our **Secure University Student Services Portal**.

---

## 1. Web Architecture and Protocols
**Key Concepts:** Monolithic vs. Distributed Architectures, HTTP/HTTPS Request-Response Lifecycle, Cookies, Caching, Security/Performance Trade-offs.

- **Monolithic vs. Distributed:**
  - *Modular Monolith* (our portal): single Express backend with clear internal layers (`routes -> controllers/middleware -> services -> db`). Benefits: zero network hops between modules, ACID database transactions, simple Docker deployment.
  - *Distributed / Microservices*: independent services communicating over HTTP/gRPC/queues. Benefits: independent scaling and team autonomy; drawbacks: network latency, eventual consistency, distributed tracing overhead.
- **HTTP/HTTPS Request-Response Lifecycle:**
  1. DNS resolution → TCP 3-way handshake → TLS handshake (HTTPS encrypts headers, cookies, and body).
  2. Browser sends HTTP request (`POST /api/requests`, `Cookie: portal_token=...`, `Content-Type: application/json`).
  3. Server runs middleware pipeline (`helmet` → `cors` → `express.json` → `cookieParser` → `authenticate` → `validateBody`), executes SQLite transaction, returns `201 Created` + JSON.
- **Cookies & Caching:**
  - Session JWT is stored in an `HttpOnly`, `SameSite=Lax`, `Path=/` cookie so JS cannot read it (XSS protection) and third-party POSTs do not carry it (CSRF mitigation).
  - Caching: `Cache-Control: no-cache` on SSE (`/api/events`) and private API responses; immutable hashed assets (`index-*.js`, `index-*.css`) built by Vite can be cached long-term by Nginx.

---

## 2. Front-End Engineering
**Key Concepts:** Modern TypeScript, Component Architecture, State Management, Routing, Asynchronous API Consumption, Maintainability.

- **TypeScript & Component Design:**
  - Shared domain contracts in `src/types.ts` (`ServiceRequest`, `TemplateField`, `PortalStats`, `Role`) catch payload mismatches at compile time.
  - Reusable UI primitives (`StatusBadge`, `PriorityBadge`, `RoleBadge`, `NewRequestModal`, `Layout`).
- **State & Routing:**
  - Global cross-cutting state lives in React Contexts (`AuthContext` for session, `PreferencesContext` for `theme`, `lang`, and `liveToasts`), while page-local filters/pagination stay local in `RequestsPage`.
  - React Router v6 `ProtectedRoute` guards routes by authentication and `roles={['admin']}` (while backend enforces true security).
- **Async API Consumption & UX States:**
  - Centralized `requestJson<T>()` wrapper in `src/api/client.ts` always sends `credentials: 'include'` and normalizes errors into `ApiError`.
  - Every view handles `loading`, `error` (with Retry button), and `empty` states; search uses a 250ms debounce to avoid excessive network traffic.
  - Real-time updates arrive over `EventSource('/api/events')` in `usePortalEvents`, triggering automatic re-fetches and notification badges.

---

## 3. Back-End, APIs and Data
**Key Concepts:** REST Resource Modeling, HTTP Methods & Status Codes, Validation, Error Handling, Authorization, SQL Modeling, Transactions, Documentation.

- **REST Resource Modeling & Status Codes:**
  - Resources are nouns: `/api/requests`, `/api/requests/:id/comments`, `/api/requests/:id/document`, `/api/categories`, `/api/admin/users`.
  - Status codes: `200 OK` (read/update), `201 Created` (create/register/comment), `400 Bad Request` (Zod/template validation failure), `401 Unauthorized` (missing/expired JWT), `403 Forbidden` (insufficient role or non-owner student), `404 Not Found`, `409 Conflict` (duplicate email or invalid workflow transition), `429 Too Many Requests` (login rate limit).
- **Validation & Centralized Error Handling:**
  - `validateBody(zodSchema)` rejects malformed payloads before business logic runs; `RequestService` validates dynamic `formData` against `category.formSchema`.
  - `createErrorHandler` maps `AppError`, `ZodError`, and `SQLITE_CONSTRAINT_UNIQUE` into consistent `{ error: { code, message, details } }` JSON without leaking stack traces.
- **SQL Modeling & Transactions:**
  - 5 normalized tables with Foreign Keys (`ON DELETE CASCADE` / `RESTRICT` / `SET NULL`) and `CHECK` constraints.
  - Multi-step operations (e.g., transitioning status + inserting comment + writing `audit_logs`) are wrapped in `db.transaction(...)()` for atomicity.
- **API Documentation:** OpenAPI 3.0 spec served at `/api/docs` (Swagger UI) and `/api/openapi.json`.

---

## 4. Security, Testing and Performance
**Key Concepts:** Authentication vs. Authorization, OWASP Risks, Secure Coding, Test Pyramid, Profiling, Caching & Indexing.

- **Authentication vs. Authorization:**
  - *Authentication* verifies identity (`POST /api/auth/login` checks bcrypt hash and issues signed JWT).
  - *Authorization* verifies permission (`requireRole('admin')`, student ownership check `student_id === user.id`, and `canTransition(from, to, role)`).
- **OWASP Top 10 Mitigations:**
  - SQL Injection → parameterized queries (`?`) + escaped `LIKE` wildcards.
  - XSS → React JSX escaping + `HttpOnly` cookie (prevents token theft).
  - Brute Force → `express-rate-limit` on `/api/auth/login`.
  - Auditability → immutable `audit_logs` on logins, failures, password changes, and transitions.
- **Testing Strategy (Test Pyramid):**
  - *Unit tests:* pure workflow state machine & escaping (`server/tests/workflow.test.ts`, `client/tests/workflow.test.ts`).
  - *Integration tests:* full HTTP + SQLite `:memory:` tests via Supertest (`server/tests/api.test.ts`, 10 scenarios testing `400`, `401`, `403`, `409`, `200`, `201`).
- **Performance Optimization:**
  - Measured `p95` latency on 10,005 rows in `scripts/benchmark.ts`: adding composite index `idx_requests_status_created (status, created_at DESC)` replaced `SCAN + TEMP B-TREE` with an index search, cutting p95 from **1.469 ms** to **0.034 ms** (**43.2x** faster).

---

## 5. Deployment and Distributed Web Systems
**Key Concepts:** Docker & Compose, CI/CD, Microservices vs. Serverless, Failure Handling, Health Checks.

- **Dockerized Deployment (`docker-compose.yml`):**
  - Multi-stage builds shrink images (`server` compiles TS in builder stage and runs `node dist/server.js` with production-only deps; `client` compiles Vite bundle and serves via `nginx:1.27-alpine`).
  - Nginx proxies `/api/` to `server:4000` and disables buffering (`proxy_buffering off`) on `/api/events` so SSE frames stream immediately.
  - Persistent named volume `portal_data:/app/data` preserves SQLite data across container restarts; `client` waits for `server` `service_healthy` via `/api/health`.
- **CI/CD (`.github/workflows/ci.yml`):**
  - Automated pipeline runs `typecheck`, `lint`, `test`, `build`, and `bench` on both `server` and `client`.
- **Scaling & Failure Handling Trade-offs:**
  - If scaling beyond a single node: replace SQLite with managed PostgreSQL (read replicas + connection pooling), move SSE `EventBus` to Redis Pub/Sub so multiple API instances broadcast events consistently, and add graceful shutdown (`SIGINT`/`SIGTERM` closing SSE streams and DB cleanly, already implemented in `server.ts`).
