# TeamFlow AI

**TeamFlow AI** is a full-stack, AI-powered project management and real-time team collaboration platform built with React, TypeScript, Express, PostgreSQL (Prisma), Redis, and Socket.IO.

## Key Features

- **Authentication & Profiles:** JWT access/refresh tokens, `bcrypt` password hashing, forgot/reset password flow, and profile editing.
- **Workspaces & Strict RBAC:** 4-role permission matrix (`ADMIN`, `PROJECT_MANAGER`, `DEVELOPER`, `VIEWER`) enforced on every API route via reusable Express middleware.
- **Projects, Kanban Board & List View:** Interactive `@dnd-kit` drag-and-drop Kanban (`To Do`, `In Progress`, `Done`) with optimistic updates, task dependencies (`blockedByTaskId`), backend search/filtering, and pagination.
- **Real-Time Collaboration & Audit Trail:** Socket.IO with JWT handshake + `@socket.io/redis-adapter`, `@mention` notifications, live notification bell, Multer file attachments, Redis query caching, hourly deadline reminder cron jobs, and `activity_logs` history.
- **Context-Aware AI Assistant (Advisory Only):** Provider-agnostic (`AI_PROVIDER=gemini|openai`) executive summaries, task description drafting, dependency-aware prioritization, and meeting-note action-item extraction protected by per-user Redis rate limiting and minimal context scoping.
- **Analytics & Reports:** Recharts visualizations for completion progress, team member workload, priority distribution, and 6-week trends.
- **API Docs & CI/CD:** Interactive Swagger/OpenAPI UI at `/api/docs`, Vitest + Supertest integration tests, Dockerfiles, and GitHub Actions CI.

---

## System Architecture

```mermaid
flowchart LR
  User["Browser (React + Vite + Tailwind)"] -->|HTTP / REST + JWT| Proxy["Vite Proxy / Nginx"]
  User -->|WebSocket + JWT| Proxy
  Proxy -->|/api/*| API["Express API + Zod + RBAC"]
  Proxy -->|/socket.io/*| Socket["Socket.IO Server"]

  API --> Prisma["Prisma ORM"]
  Prisma --> PG[("PostgreSQL 16")]

  API --> Redis[("Redis 7")]
  Socket <-->|"@socket.io/redis-adapter"| Redis
  Cron["Deadline Scheduler (node-cron)"] --> Prisma
  Cron --> Redis
  Cron --> Socket

  API -->|"Minimal Scoped Context"| AI["AI Service (Gemini / OpenAI)"]
```

---

## Database ER Diagram

```mermaid
erDiagram
  users ||--o{ workspaces : owns
  users ||--o{ workspace_members : joins
  workspaces ||--o{ workspace_members : has
  workspaces ||--o{ projects : contains
  users ||--o{ projects : creates
  projects ||--o{ tasks : contains
  users ||--o{ tasks : assigned_to
  tasks ||--o{ tasks : blocked_by
  tasks ||--o{ comments : has
  users ||--o{ comments : writes
  users ||--o{ notifications : receives
  workspaces ||--o{ activity_logs : tracks
  projects ||--o{ activity_logs : tracks
  tasks ||--o{ activity_logs : tracks
  users ||--o{ activity_logs : actor
```

---

## Environment Variables

| Variable | Location | Description | Example / Default |
| :--- | :--- | :--- | :--- |
| `PORT` | `server/.env` | Express HTTP server port | `5001` |
| `NODE_ENV` | `server/.env` | Runtime environment | `development` |
| `DATABASE_URL` | `server/.env` | PostgreSQL connection string | `postgresql://teamflow:teamflow_dev_password@localhost:5432/teamflow?schema=public` |
| `REDIS_URL` | `server/.env` | Redis connection URL | `redis://localhost:6379` |
| `CLIENT_URL` | `server/.env` | Allowed CORS frontend origin | `http://localhost:5173` |
| `JWT_ACCESS_SECRET` | `server/.env` | Secret for signing access JWTs (min 16 chars) | `change_me_access_secret_...` |
| `JWT_REFRESH_SECRET` | `server/.env` | Secret for signing refresh JWTs (min 16 chars) | `change_me_refresh_secret_...` |
| `JWT_ACCESS_EXPIRES_IN` | `server/.env` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | `server/.env` | Refresh token TTL | `7d` |
| `AI_PROVIDER` | `server/.env` | Active LLM provider (`gemini` or `openai`) | `gemini` |
| `GEMINI_API_KEY` | `server/.env` | Google Gemini API key | *(optional for non-AI features)* |
| `GEMINI_MODEL` | `server/.env` | Gemini model ID | `gemini-flash-lite-latest` |
| `OPENAI_API_KEY` | `server/.env` | OpenAI API key | *(optional)* |
| `OPENAI_MODEL` | `server/.env` | OpenAI model ID | `gpt-4o-mini` |
| `GOOGLE_CLIENT_ID` | `server/.env` | Google OAuth 2.0 Client ID | *(optional)* |
| `GOOGLE_CLIENT_SECRET` | `server/.env` | Google OAuth 2.0 Client Secret | *(optional)* |
| `GOOGLE_CALLBACK_URL` | `server/.env` | Google OAuth redirect URI | `http://localhost:5173/api/auth/google/callback` |
| `SMTP_HOST` | `server/.env` | SMTP host for password reset emails | *(required in production)* |
| `SMTP_PORT` | `server/.env` | SMTP port | `587` |
| `SMTP_SECURE` | `server/.env` | Use TLS (`true` for port 465) | `false` |
| `SMTP_USER` | `server/.env` | SMTP username | *(required in production)* |
| `SMTP_PASS` | `server/.env` | SMTP password / app key | *(required in production)* |
| `EMAIL_FROM` | `server/.env` | Sender display address | `TeamFlow AI <noreply@teamflow.ai>` |
| `ENABLE_API_DOCS` | `server/.env` | Expose `/api/docs` Swagger UI | `true` in dev, `false` in prod |
| `VITE_API_URL` | `client/.env` | Frontend API base URL | `/api` |

---

## Local Development Setup

### 1. Copy environment files
```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

### 2. Start PostgreSQL 16 & Redis 7 via Docker
```powershell
docker compose up -d postgres redis
```

### 3. Install dependencies, migrate, and seed demo data
```powershell
npm --prefix server install
npm --prefix client install
npm --prefix server run prisma:generate
npm --prefix server run prisma:migrate -- --name init
npm --prefix server run prisma:seed
```

### 4. Start development servers
```powershell
# Terminal 1 — Backend API (http://localhost:5001) & Swagger UI (http://localhost:5001/api/docs)
npm run dev:server

# Terminal 2 — Frontend UI (http://localhost:5173)
npm run dev:client
```

### Demo Accounts (Seeded Password: `Password123!`)
- **Admin:** `rahul@teamflow.dev`
- **Project Manager:** `priya@teamflow.dev`
- **Developer:** `amit@teamflow.dev` / `sneha@teamflow.dev`
- **Viewer:** `karan@teamflow.dev`

---

## Quality Checks & Full-Stack Docker

```powershell
npm run typecheck
npm run lint
npm test
```

To run the entire stack (PostgreSQL, Redis, Server, and Nginx Client on `http://localhost:8080`) in Docker:
```powershell
docker compose up --build -d
```
