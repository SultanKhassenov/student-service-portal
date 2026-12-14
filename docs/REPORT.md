# Technical Report: Secure University Student Services Portal

**Course:** Advanced Web-Technologies (Master's Capstone Project)  
**Stack:** React 18 + TypeScript + Vite | Express + TypeScript + SQLite (`better-sqlite3`) | Docker Compose + GitHub Actions

---

## 1. Problem Statement & Requirements

### 1.1 Context and Pain Points
University students routinely submit administrative and academic requests (official transcripts, thesis topic approvals, scholarship renewals, dormitory transfers, and laboratory/IT access). When handled via fragmented emails, paper forms, or disconnected spreadsheets:
- Students lack visibility into request status, assigned reviewer, or expected turnaround time (SLA).
- Staff receive unstructured free-text emails missing mandatory parameters (e.g., document language, copy count, project code), causing repeated back-and-forth delays.
- Administrators lack an immutable audit trail of who approved, rejected, or accessed student records.

A **web-based portal** is the appropriate solution because it provides zero-install browser access across devices, enforces structured validation and role boundaries on a central server, delivers real-time status notifications via Server-Sent Events (SSE), and generates standardized printable official documents on demand.

### 1.2 Stakeholders & Roles
1. **Student (`student`)**: Submits structured service requests from templates, edits requests while in `submitted`/`needs_info`, tracks SLA status, communicates with advisors, prints official documents, and manages personal profile/password.
2. **Advisor / Staff (`advisor`)**: Views the shared request queue, filters by SLA/status/category, assigns ownership, transitions requests through the workflow, posts public replies and confidential internal staff notes.
3. **Administrator (`admin`)**: Full advisor capabilities plus user directory management (role assignment, account activation/deactivation), immutable security audit log inspection, and OpenAPI/Swagger access.

### 1.3 User Stories & Acceptance Criteria
- **US-1 (Structured Submission):** *As a student, I want to select a service template with predefined fields so my request contains all required data.*  
  *Acceptance:* Selecting a category dynamically renders its `formSchema`; missing/invalid fields return `400 BAD_REQUEST` with field-level details.
- **US-2 (Data Isolation):** *As a student, I want my requests to remain private from other students.*  
  *Acceptance:* `GET /api/requests` filters by `student_id = req.user.id` for students; `GET /api/requests/:id` returns `403 FORBIDDEN` for non-owners.
- **US-3 (Workflow Enforcement):** *As an advisor, I want status changes to follow university rules so students cannot self-approve requests.*  
  *Acceptance:* Server-side state machine (`src/domain/workflow.ts`) rejects unauthorized transitions with `403` and illegal state jumps with `409`.
- **US-4 (Confidential Notes):** *As an advisor, I want internal review notes hidden from students.*  
  *Acceptance:* `is_internal = 1` comments are filtered out for `student` role in SQL and blocked on `POST` with `403`.
- **US-5 (Document Generation):** *As a student or advisor, I want a printable official application form populated with user and request data.*  
  *Acceptance:* `GET /api/requests/:id/document` substitutes all `{{placeholders}}` and client renders a print-optimized A4 sheet.

### 1.4 Non-Functional Requirements
- **Security:** `HttpOnly` JWT cookies, bcrypt password hashing, Helmet security headers, strict CORS, login rate limiting, parameterized SQL queries.
- **Performance:** Sub-10ms p95 database query latency on 10,000+ records via composite indexing.
- **Reliability & Quality:** TypeScript `strict: true`, ESLint, 18 automated tests, CI pipeline, and repeatable Docker setup.

---

## 2. Architecture & Technology Selection

### 2.1 System Context Diagram
```mermaid
flowchart LR
  Student["Student Browser"] -->|HTTPS / Cookie JWT + SSE| Web["React + TS SPA (Nginx :5173)"]
  Advisor["Advisor / Admin Browser"] -->|HTTPS / Cookie JWT + SSE| Web
  Web -->|"/api/* Reverse Proxy"| API["Express + TS REST API (:4000)"]
  API -->|"SQL (WAL, FK)"| DB[("SQLite Portal DB")]
```

### 2.2 Component Architecture
```mermaid
flowchart TD
  subgraph Client["Frontend (React + TypeScript + Vite)"]
    AuthCtx["AuthContext & PreferencesContext"]
    SSE["usePortalEvents (EventSource /api/events)"]
    Pages["Pages: Login, Dashboard, Requests, Detail, Profile, Settings, Admin"]
    ApiClient["Typed Fetch Client (credentials: include)"]
  end

  subgraph Server["Backend (Express + TypeScript)"]
    MW["Middleware: Helmet, CORS, RateLimit, RequestLogger, Auth/RBAC, Zod"]
    Routes["Routers: auth, categories, requests, admin, events, openapi"]
    Services["Services: AuthService, RequestService, AuditService, UserService"]
    Workflow["Domain Workflow State Machine"]
    Bus["SSE EventBus"]
  end

  Pages --> ApiClient
  SSE --> Bus
  ApiClient --> MW --> Routes --> Services
  Services --> Workflow
  Services --> Bus
```

### 2.3 Deployment Diagram
```mermaid
flowchart LR
  Browser["User Browser"] -->|Port 5173| Nginx["client container (Nginx 1.27 Alpine)"]
  Nginx -->|"Static SPA (/)"| Browser
  Nginx -->|"Proxy /api/* & /api/events"| Node["server container (Node 22 Alpine :4000)"]
  Node -->|Read/Write| Vol[("Docker Volume: portal_data/portal.db")]
```

### 2.4 Architecture Trade-Offs & Decision Records (ADRs)
1. **Modular Monolith vs. Microservices:**  
   *Choice:* Modular Monolith (`routes -> services -> db` in one Express service).  
   *Trade-off:* Microservices add network latency, distributed transactions, and container orchestration overhead for a ~5-entity university domain. A modular monolith allows ACID SQLite transactions across `requests`, `comments`, and `audit_logs` while keeping service boundaries clean for future extraction.
2. **SQLite (`better-sqlite3` with WAL) vs. PostgreSQL:**  
   *Choice:* SQLite with WAL mode and foreign keys enabled.  
   *Trade-off:* Zero-config deployment, single-file persistence, synchronous prepared statements, and instant `:memory:` integration testing. Limitation: single-writer lock under heavy concurrent writes; migrating to PostgreSQL is straightforward because SQL queries are isolated inside service classes.
3. **Server-Sent Events (SSE) vs. WebSockets:**  
   *Choice:* SSE (`/api/events`).  
   *Trade-off:* Portal updates are server-to-client notifications (`request.transitioned`, `comment.added`), while client-to-server mutations already use standard REST endpoints. SSE works over plain HTTP, supports automatic browser reconnection via `EventSource`, and avoids bidirectional WebSocket framing complexity.
4. **`HttpOnly` Cookies vs. `localStorage` JWT:**  
   *Choice:* `HttpOnly`, `SameSite=Lax` cookie (`portal_token`).  
   *Trade-off:* Eliminates JWT exfiltration via XSS (`document.cookie` cannot read `HttpOnly` cookies), while `SameSite=Lax` mitigates cross-site CSRF on state-changing requests.

---

## 3. Front-End Engineering

- **Framework & Typing:** React 18 with TypeScript (`strict: true`, `noUnusedLocals`), React Router v6 protected routes (`ProtectedRoute` with role checks).
- **Dynamic Template Forms:** `NewRequestModal.tsx` and the inline editor in `RequestDetailPage.tsx` inspect `category.formSchema` and render `select`, `number`, `date`, and `text` controls dynamically with client-side constraints.
- **State & Preferences:** `AuthContext` manages authenticated user session via `/api/auth/me`; `PreferencesContext` persists Light/Dark theme (`data-theme="dark"`), interface language (`EN` / `KZ` / `RU`), and live toast preferences in `localStorage`.
- **Resilient UX States:** Every data-fetching view implements explicit loading, error (with Retry action), and empty states (with Clear Filters action), plus 250ms search debouncing.
- **Accessibility & Print:** Semantic landmarks (`aside`, `header`, `main`), ARIA labels on icon buttons/modals, responsive mobile drawer, and `@media print` CSS for A4 document export.

---

## 4. Backend, REST APIs & Data Modeling

### 4.1 Entity-Relationship Diagram
```mermaid
erDiagram
  users ||--o{ requests : "submits (student_id)"
  users ||--o{ requests : "reviews (advisor_id)"
  categories ||--o{ requests : "classifies (category_id)"
  requests ||--o{ comments : "contains (request_id)"
  users ||--o{ comments : "writes (author_id)"
  users ||--o{ audit_logs : "triggers (actor_id)"

  users {
    int id PK
    string email UK
    string full_name
    string password_hash
    string role
    string department
    int is_active
    string created_at
  }
  categories {
    int id PK
    string slug UK
    string name
    int sla_days
    string form_schema
    string document_template
  }
  requests {
    int id PK
    int student_id FK
    int advisor_id FK
    int category_id FK
    string title
    string description
    string form_data
    string priority
    string status
    string created_at
    string updated_at
    string resolved_at
  }
  comments {
    int id PK
    int request_id FK
    int author_id FK
    string body
    int is_internal
    string created_at
  }
  audit_logs {
    int id PK
    int actor_id FK
    string action
    string entity_type
    int entity_id
    string details
    string ip
    string created_at
  }
```

### 4.2 API Endpoints Summary (17 Endpoints, OpenAPI at `/api/docs`)
- **System & Docs:** `GET /api/health`, `GET /api/openapi.json`, `GET /api/docs`
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`
- **Categories:** `GET /api/categories`
- **Requests:** `GET /api/requests` (filter, search, pagination), `GET /api/requests/stats`, `POST /api/requests`, `GET /api/requests/:id`, `GET /api/requests/:id/document`, `PATCH /api/requests/:id`, `POST /api/requests/:id/transition`, `POST /api/requests/:id/assign`
- **Comments:** `GET /api/requests/:id/comments`, `POST /api/requests/:id/comments`
- **Admin & Realtime:** `GET /api/admin/advisors`, `GET /api/admin/users`, `PATCH /api/admin/users/:id`, `GET /api/admin/audit-logs`, `GET /api/events`

### 4.3 Sample API Requests & Responses

**1. Authenticate (`POST /api/auth/login` → `200 OK`, sets `HttpOnly` cookie):**
```json
// Request
{ "email": "student@university.edu", "password": "Password123!" }

// Response
{
  "user": {
    "id": 1,
    "email": "student@university.edu",
    "fullName": "Alexei Voronov",
    "role": "student",
    "department": "Computer Science"
  }
}
```

**2. Template Validation Error (`POST /api/requests` → `400 Bad Request`):**
```json
// Request (missing required category template fields)
{ "categoryId": 1, "title": "Transcript Request", "formData": { "copies": 1 } }

// Response
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Template form validation failed",
    "details": {
      "documentType": "Document Type is required",
      "language": "Document Language is required"
    }
  }
}
```

**3. Render Printable Document (`GET /api/requests/2/document` → `200 OK`):**
```json
{
  "data": {
    "requestId": 2,
    "documentTitle": "Academic Transcript & Enrollment — #2",
    "content": "UNIVERSITY REGISTRAR OFFICE\nOFFICIAL APPLICATION FOR ACADEMIC RECORD (#2)\n\nApplicant: Alexei Voronov (student@university.edu)...",
    "generatedAt": "2026-12-14T10:00:00.000Z"
  }
}
```

---

## 5. Security & OWASP-Oriented Review

| Risk / Category | Mitigation Implemented |
|:---|:---|
| **Broken Access Control (A01)** | `authenticate` JWT verification + `requireRole(...)` middleware + service-level ownership checks (`student_id === req.user.id`) + server-enforced workflow state machine. |
| **Cryptographic / Session Failures (A02/A07)** | Passwords hashed with `bcryptjs` (10 rounds); JWT signed with `JWT_SECRET` (validated `>= 32` chars); stored in `HttpOnly`, `SameSite=Lax` cookie. |
| **Injection (A03)** | All SQLite queries use parameterized prepared statements (`?`); `LIKE` wildcards (`%`, `_`, `\`) escaped via `likePattern()`. |
| **XSS (A03)** | React auto-escapes JSX output; `document.textContent` / plain text rendering; `helmet` security headers. |
| **Brute Force & DoS** | `express-rate-limit` on `POST /api/auth/login`; `express.json({ limit: '64kb' })`; strict Zod input validation. |
| **Logging & Monitoring (A09)** | Immutable `audit_logs` table recording logins, failed logins, password changes, request creations, transitions, and role updates. |

---

## 6. Testing, CI & Performance Investigation

### 6.1 Automated Tests (18 Total Tests)
- **Server (`final/server`, Vitest + Supertest):** 15 tests across `tests/workflow.test.ts` (5 unit tests) and `tests/api.test.ts` (10 integration tests covering `401` unauthenticated, registration + `409` duplicate, `401` wrong password + audit log, `400` template `formData` validation, `403` student isolation, full lifecycle + printable document rendering, internal note privacy, filtering/stats, and `403` admin guards).
- **Client (`final/client`, Vitest):** 3 unit tests in `tests/workflow.test.ts`.
- **CI Pipeline (`.github/workflows/ci.yml`):** Runs `typecheck`, `lint`, `test`, `build`, and `bench` on every push and pull request.

### 6.2 Performance Benchmark (`server/scripts/benchmark.ts`)
Measured `SELECT ... WHERE status = 'in_review' ORDER BY created_at DESC LIMIT 20` across **10,005 rows** over **200 iterations**:

| Condition | p50 (ms) | p95 (ms) | SQLite Query Plan |
|:---|---:|---:|:---|
| **Baseline (no index)** | `1.174` | `1.469` | `SCAN r \| USE TEMP B-TREE FOR ORDER BY` |
| **Optimized (`idx_requests_status_created`)** | `0.033` | `0.034` | `SEARCH r USING INDEX idx_requests_status_created (status=?)` |

**Result:** Composite covering index eliminated the full table scan and temporary B-tree sort, achieving a **43.2x speedup** at p95 latency.

---

## 7. Limitations, Future Work & Attributions

### Limitations & Future Work
1. **Single-Node SQLite:** Suitable for department-scale workloads; horizontal scaling would require migrating to PostgreSQL and Redis-backed SSE pub/sub.
2. **File Attachments:** Currently requests capture structured fields and text; adding S3/MinIO object storage for PDF attachments is a natural next step.
3. **E2E Browser Tests:** Current suite covers backend integration and frontend unit tests; adding Playwright E2E tests would verify full browser flows automatically.

### Attributions
Built using open-source libraries: React, React Router, Vite, Express, TypeScript, better-sqlite3, Zod, jsonwebtoken, bcryptjs, Helmet, Swagger UI Express, Lucide React, Vitest, Supertest, ESLint, and Prettier (MIT/ISC/Apache-2.0 licenses).

---

## 8. Deployment & Operations

- **Containerization (`docker-compose.yml`):** Two services:
  - `server`: Multi-stage `node:22-alpine` build compiling TypeScript (`tsconfig.build.json`) and running `node dist/server.js` with persistent named volume `portal_data:/app/data` and `/api/health` Docker healthcheck.
  - `client`: Multi-stage `node:22-alpine` → `nginx:1.27-alpine` build serving the static SPA and proxying `/api/` and `/api/events` (with `proxy_buffering off` for real-time SSE streaming).
- **Environment Configuration:** `server/.env.example` documents all runtime variables (`PORT`, `DATABASE_FILE`, `JWT_SECRET`, `CORS_ORIGIN`, `COOKIE_SECURE`, `LOGIN_RATE_LIMIT`, `LOG_LEVEL`).

---

## 9. Individual Contributions & AI Assistance Declaration

### Individual Contributions (Sultan Khassenov)
- Defined the university student services domain, 3-role RBAC model (`student`, `advisor`, `admin`), SLA targets, and 5 structured service request templates.
- Designed the 5-table relational SQLite schema, workflow state machine, REST API contract, and React SPA screens (Dashboard, Requests Explorer, Request Detail + Printable Document, Profile, Settings, Admin & Audit Log).
- Executed and verified automated unit/integration tests, SQLite index performance benchmark, and Docker container builds.

### AI Assistance Declaration
AI coding assistance was used during development for boilerplate scaffolding, TypeScript type definitions, CSS styling refinement, and drafting documentation. All generated code, SQL queries, security boundaries, and test assertions were reviewed, validated, tested, and adapted by the author to ensure full understanding and compliance with project requirements.
