# Secure University Student Services Portal (Capstone Project)

Full-stack TypeScript web application built with **React + Vite + TypeScript** on the client and **Express + TypeScript + SQLite** on the server, featuring role-based access control (RBAC), workflow state enforcement, `HttpOnly` JWT sessions, Swagger/OpenAPI documentation, real-time Server-Sent Events (SSE), automated tests, and Docker deployment.

---

## Architecture Overview

```text
React + TS SPA (:5173) ──(HTTP + Cookie JWT + SSE)──▶ Express + TS API (:4000)
                                                          ├── Helmet, CORS, Rate Limit, Zod
                                                          ├── Auth & RBAC Middleware
                                                          ├── Workflow State Machine
                                                          ├── EventBus (SSE /api/events)
                                                          └── SQLite (WAL, Foreign Keys, Indexes)
```

### Entities (`server/src/db/migrations/001_initial_schema.ts`)
1. `users` — accounts with `role` (`student`, `advisor`, `admin`), bcrypt password hash, `is_active`.
2. `categories` — service types with SLA targets (`sla_days`).
3. `requests` — student requests linked to `users` (`student_id`, `advisor_id`) and `categories` (`category_id`), indexed by `(student_id, created_at DESC)`, `(advisor_id, status)`, `(status, created_at DESC)`.
4. `comments` — conversation thread linked to `requests` and `users`, supporting `is_internal` staff notes hidden from students.
5. `audit_logs` — immutable security & workflow audit trail.

---

## Demo Credentials

All seeded demo accounts use password `Password123!`:
- **Student:** `student@university.edu`
- **Student 2:** `student2@university.edu`
- **Advisor:** `advisor@university.edu`
- **Admin:** `admin@university.edu`

---

## Quick Start (Local Development)

### 1. Start the Backend (`http://localhost:4000`)
```bash
cd server
cp .env.example .env
npm install
npm run dev
```
- Swagger / OpenAPI docs: `http://localhost:4000/api/docs`
- Health check: `http://localhost:4000/api/health`

### 2. Start the Frontend (`http://localhost:5173`)
```bash
cd client
npm install
npm run dev
```

---

## Docker Compose Deployment
```bash
docker compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API & Swagger: `http://localhost:4000/api/docs`

---

## Testing, Linting & Performance Benchmark

```bash
# Server checks
cd server
npm run typecheck
npm run lint
npm test          # 15 unit + integration tests (Vitest + Supertest)
npm run bench     # SQLite query benchmark (10,005 rows, p50/p95 with vs without index)
npm run db:inspect

# Client checks
cd ../client
npm run typecheck
npm run lint
npm test          # Client workflow unit tests (Vitest)
npm run build
```

---

## Documentation, Defense & License

- **Technical Report & Architecture Diagrams:** [docs/REPORT.md](docs/REPORT.md)
- **Presentation Outline (11 Slides) & 5-Min Demo Script:** [docs/PRESENTATION.md](docs/PRESENTATION.md)
- **Written Final Exam Preparation (5 Topics):** [docs/EXAM_PREP.md](docs/EXAM_PREP.md)
- **License:** [MIT License](LICENSE)
