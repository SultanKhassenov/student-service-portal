# Defense Presentation Outline (11 Slides) & 5-Minute Live Demo Script

## Slide Deck (10–12 Slides)

1. **Title Slide**
   - *Secure University Student Services Portal*
   - Master's Capstone Project — Advanced Web-Technologies
   - Stack: React + TypeScript + Vite | Express + TypeScript + SQLite | Docker

2. **Problem Statement & Stakeholders**
   - Pain points of email/paper university requests (missing parameters, no SLA tracking, no audit trail).
   - Three roles: **Student**, **Advisor**, **Admin**.

3. **System Architecture**
   - Context & component diagram: React SPA (`:5173`) ↔ Express REST + SSE (`:4000`) ↔ SQLite (`WAL`).
   - Why Modular Monolith + SQLite + SSE (clear trade-offs vs microservices/WebSockets).

4. **Data Model (5 Linked Entities)**
   - ER diagram: `users`, `categories` (`form_schema`, `document_template`), `requests` (`form_data`), `comments` (`is_internal`), `audit_logs`.
   - Foreign keys, `CHECK` constraints, transactional migrations & seed.

5. **Structured Service Templates & Document Generation**
   - 5 service templates dynamically rendering `select`, `number`, `date`, and `text` fields.
   - Server-side `formData` validation and `GET /api/requests/:id/document` rendering printable A4 official forms.

6. **Workflow State Machine & RBAC**
   - Diagram of allowed transitions (`submitted → in_review → needs_info / approved / rejected → closed`).
   - Ownership isolation for students and internal staff notes privacy.

7. **Security Architecture (OWASP Alignment)**
   - `HttpOnly` JWT cookies, `bcryptjs`, Helmet, CORS, login rate limiting, Zod validation, escaped `LIKE` queries, immutable `audit_logs`.

8. **Real-Time UX & Front-End Engineering**
   - Server-Sent Events (`/api/events`) updating notifications bell and dashboards live.
   - Collapsible sidebar, Light/Dark theme, EN/KZ/RU localization, Profile & Password settings.

9. **Testing & CI Pipeline**
   - 18 automated tests (15 server unit/integration + 3 client unit tests) via Vitest + Supertest.
   - GitHub Actions CI (`typecheck`, `lint`, `test`, `build`, `bench`).

10. **Performance Investigation**
    - Benchmark on 10,005 rows (`scripts/benchmark.ts`):
    - Baseline (no index): `p95 = 1.469 ms` (`SCAN + TEMP B-TREE`)
    - Composite index `idx_requests_status_created`: `p95 = 0.034 ms` (**43.2x faster**).

11. **Conclusion, Limitations & Future Work**
    - Achieved goals; path to PostgreSQL + Redis pub/sub + Playwright E2E + file uploads.

---

## 5-Minute Live Demonstration Script

1. **Minute 0:00–1:00 — Automated Tests & Benchmark (Terminal)**
   - Run `cd final/server && npm test` (show 15/15 passing tests).
   - Run `npm run bench` (show 43.2x speedup and `EXPLAIN QUERY PLAN`).
2. **Minute 1:00–2:30 — Student Flow & Document Generation (Browser)**
   - Open `http://localhost:5173`, click the Key icon on Login to pick `Student (Alexei)`.
   - Open **Service Requests** → **+ New Request**, switch templates (show dynamic **Template Options**), submit a request.
   - Open the created request → click **Official Document / Print** to show substituted placeholders and print layout.
3. **Minute 2:30–3:45 — Advisor Workflow, Internal Notes & Live SSE**
   - Sign out via bottom-left kebab menu → log in as `Advisor (Dr. Rostova)`.
   - Open the student's request → transition `submitted → in_review` → post an **Internal Staff Note**.
   - Show Swagger UI or explain `403 Forbidden` if a student tries `GET /api/admin/users` or transitions.
4. **Minute 3:45–5:00 — Admin, Audit Trail & Database Trace**
   - Log in as `Admin (Marcus Vance)` → open **Admin & Audit Log** (show `auth.login`, `request.created`, `request.transitioned`) and **OpenAPI / Swagger**.
   - Run `npm run db:inspect` in `final/server` to show live SQLite tables and columns.
