# 04 — Complete System Architecture

## 1. Architectural Strategy & Principles

Uni-Verse should evolve from its current client-only Next.js 14 prototype into a **Modular Monolith backed by Managed PostgreSQL, Redis, Object Storage, and Realtime Pub/Sub**, deployed progressively without rewriting the existing React/Tailwind UI shell.

**Core Guiding Principles:**
1. **Preserve What Works:** Keep Next.js 14 (App Router), React 18, TypeScript (`strict: true`), Tailwind CSS, Lucide React, Recharts, Framer Motion (activate it), and the existing layout/theme design language.
2. **Modular Monolith First:** Organize server domain logic cleanly inside `src/server/modules/<domain>` (Identity, Academics, Productivity, Collaboration, Community, Portfolio, AI, Notifications, Analytics) behind clean service interfaces—avoiding distributed microservices overhead until scale actually demands splitting heavy workers.
3. **Server Source of Truth, Optimistic Client Responsiveness:** Replace `localStorage` primary persistence (`lib/storage.ts`) with PostgreSQL + TanStack Query / Server Actions, keeping optimistic UI responsiveness and optional offline/draft buffering.
4. **Strict Separation of Concerns:** Route handlers/Server Actions handle HTTP/auth/Zod validation only; domain services enforce business rules & RBAC; repositories encapsulate database access.

---

## 2. Layer-by-Layer Architecture

### 1. Frontend Architecture
- **Framework:** Next.js 14 App Router (`app/`) using hybrid **React Server Components (RSC)** for initial authenticated data hydration + **Client Components (`'use client'`)** for interactive islands (Kanban board, calendar grid, modals, charts, focus timer, AI drawer, chat).
- **State & Data Synchronization:**
  - Replace manual `window.dispatchEvent('dayflow-sync')` listeners with **TanStack Query (React Query)** for client cache, optimistic mutations, automatic cross-widget invalidation, and stale-while-revalidate updates.
  - Use **Zustand** (lightweight UI state only) for active Pomodoro/focus timer, sidebar collapse, AI drawer open state, and command palette (`⌘K`).
  - Persist filter/view state (`?view=priority`, `?project=...`, `?range=30d`) in **URL Search Params** (`useSearchParams`) so views are bookmarkable and back-button safe.
- **UI & Design System:**
  - Fix broken Tailwind utility tokens (`accent-blue` → `blueAccent`, `py-0.2` → `py-0.5`, install `tailwindcss-animate` or use Framer Motion).
  - Standardize accessible dialog/popover primitives (Radix UI Dialog/Popover/Select) to replace native `alert()` / `confirm()` and inconsistent custom modal overlays.
  - Replace Google Fonts `<link>` in `app/layout.tsx` with `next/font/google` (`Plus_Jakarta_Sans`, `Inter`).

### 2. Backend Architecture
- **Modular Domain Services (`src/server/modules/`):**
  - `auth` — Session lifecycle, OAuth callbacks, password hashing, email verification.
  - `profiles` — Student identity, academic affiliation, public portfolio queries.
  - `academics` — Semesters, subjects, timetables, exams, assignments, notes.
  - `productivity` — Tasks, routines + date-stamped habit logs, study sessions, calendar aggregation, deadlines.
  - `collaboration` — Projects, memberships, RBAC guardrails, invitations, Kanban transitions, comments.
  - `community` — Student discovery, friend requests/relationships, follows, feeds, posts, communities, moderation.
  - `achievements` — Achievements, certifications, skills, peer/credential verification.
  - `ai` — Context retriever, prompt templates, Zod structured output, tool-calling orchestrator, quota/audit tracker.
  - `notifications` — Event dispatcher, in-app notification inbox, email queue, preference filtering.
  - `analytics` — Aggregations over tasks, study sessions, habit logs, and subject targets.
- **Background Jobs & Scheduled Workers:**
  - Managed serverless job runner (e.g., **Inngest** or **BullMQ** on Redis / **Upstash QStash**) for deadline risk scans (daily cron), reminder dispatch, nightly streak rollover checks, weekly analytics rollups, email digests, and `pgvector` note indexing.

### 3. Database Architecture
- **Primary Store:** **PostgreSQL 16** (e.g., Neon, Supabase, or AWS RDS) with **Prisma ORM** (or Drizzle ORM) for type-safe migrations and schema management.
- **Vector Search:** **`pgvector` extension** inside PostgreSQL for semantic search across personal notes, resources, and AI RAG—eliminating the operational burden of managing a separate vector DB like Pinecone.
- **In-Memory Cache & Ephemeral State:** **Redis** (e.g., Upstash Redis) for rate-limiting, online presence heartbeats, typing indicators, session revocation list, and short-TTL query caching.

### 4. Authentication & Authorization
- **Auth Engine:** **Auth.js (NextAuth v5)** or **Better Auth** (open-source, self-hosted inside Next.js, database-backed sessions, zero vendor lock-in) supporting:
  - Email + Password (`Argon2id` hashing).
  - OAuth 2.0 (Google & GitHub).
  - Optional `.edu` / university domain verification token flow for campus badges & university-restricted communities.
- **Sessions & Cookies:** Secure `HttpOnly`, `SameSite=Lax`, `Secure` session cookies backed by PostgreSQL `AccountSession` table (supporting instant session revocation and "Sign out all devices").
- **Authorization (RBAC + Ownership):**
  - Edge/Next.js Middleware verifies authentication for protected routes (`/`, `/tasks`, `/projects`, `/study`, `/routine`, `/calendar`, `/analytics`, `/notes`, `/settings`, `/community`, `/messages`).
  - Every API route and Server Action passes an explicit `AuthContext` (`userId`, `globalRole`, `universityId`) into domain services which enforce **resource-level ownership** or **scoped role checks** (e.g., `ProjectMember.role`, `CommunityMember.role`).

### 5. API Architecture
- **Hybrid Next.js API:**
  - **REST API (`/api/v1/*`)**: Standard JSON endpoints for client fetching, third-party/mobile readiness, webhooks, AI streaming (`SSE`), and presigned upload negotiation.
  - **Server Actions**: Optional for simple form mutations inside RSCs, delegating to the exact same service layer as `/api/v1/*`.
- **Contracts:** Strict **Zod** request/response validation, standardized error envelope (`{ error: { code, message, details? } }`), cursor-based pagination (`?cursor=...&limit=25`), and `Idempotency-Key` support on critical creations (invitations, AI plan apply, file registration).

### 6. File & Media Storage
- **Provider:** **Cloudflare R2** or **AWS S3** (S3-compatible object storage) behind **presigned direct-upload PUT URLs** so large PDFs/slides never buffer through Next.js API memory.
- **Access Model:**
  - Public assets (e.g., bundled 144 avatars in `public/avatars/`, approved public portfolio media) served via CDN.
  - Private attachments (assignment PDFs, project files, verification certificates) stored in private buckets and served exclusively via short-lived **presigned GET URLs** after backend authorization checks.

### 7. Real-Time Communication
- **Capabilities:** 1:1 DMs, project channel chat, live online presence, Kanban board live updates across teammates, real-time notifications.
- **Architecture:**
  - **Option A (Managed/Serverless-friendly — Recommended for Vercel):** Managed WebSocket service (**Ably** or **Pusher** or **Supabase Realtime**) authorized via backend channel-auth endpoints (`/api/v1/realtime/auth`). Client publishes messages via `POST /api/v1/conversations/:id/messages` → backend persists in PostgreSQL → backend publishes event to channel → connected subscribers update immediately.
  - **Option B (Self-hosted container):** Dedicated Socket.IO / `ws` gateway scaled horizontally via Redis Pub/Sub adapter.

### 8. AI Integration
- **Orchestration:** **Vercel AI SDK (`ai`)** inside `/api/v1/ai/*` with server-side streaming (`ReadableStream` / SSE).
- **Model Routing:**
  - **Deterministic / Algorithmic Tasks** (free-slot interval packing, deadline risk scoring, statistical learning insights): Executed purely in TypeScript/SQL (zero external API cost, sub-20ms, zero privacy exposure).
  - **Lightweight Generative Tasks** (task breakdown, flashcard generation, weekly summary): Fast small models (`gemini-2.5-flash` / `gpt-4o-mini` / `claude-haiku`).
  - **Complex Reasoning & Multi-Tool Planning** (semester/exam study plan orchestration, natural-language assistant): Frontier models via AI Gateway with strict tool schemas and fallback providers.
- **Safety Pattern (Human-in-the-Loop):** AI tools can **read** scoped student context and **propose** structured draft mutations (`CreateStudySessionProposal[]`, `TaskChecklistProposal`), which render as interactive preview cards requiring explicit user confirmation before persisting to PostgreSQL.

### 9. Notification Infrastructure
- **Pipeline:** Domain event (e.g., `TaskAssigned`, `FriendRequestSent`, `ProjectInviteCreated`, `DeadlineApproaching`) → enqueued to job worker / notification service → checks `UserPreference` (in-app vs email, quiet hours, category mute) → writes `Notification` row in PostgreSQL → emits realtime event to `user:<id>` channel → queues transactional email via **Resend** if eligible.

### 10. Caching & Performance
- **Server-Side:** Redis cache for hot public profiles (`/u/[username]`), university catalogs, and community metadata; Next.js `revalidateTag` for RSC caches.
- **Client-Side:** TanStack Query caching (`staleTime`, optimistic updates on task toggles/Kanban drops), dynamic code-splitting for heavy Recharts bundles and modals, virtual scrolling for long feeds/message threads.
- **Database:** Composite B-tree indexes on `(user_id, status, due_date)`, `(project_id, status, position)`, `(conversation_id, created_at DESC)`, plus GIN indexes for full-text search and HNSW index on `pgvector`.

### 11. Logging, Monitoring & Observability
- **Structured Logging:** `pino` JSON logs with `requestId`, `userId` (hashed/opaque), `route`, `latencyMs`, `statusCode` (PII redacted).
- **Error & Performance Telemetry:** **Sentry** (frontend + API + worker exceptions & Web Vitals) + OpenTelemetry traces.
- **AI Telemetry:** Track token usage, latency, model version, tool failures, and per-user daily AI rate budgets in an `AIUsageLog` table.

### 12. Deployment Architecture
- **App Hosting:** **Vercel** (Next.js App Router, Edge Middleware, Serverless/Fluid Compute) or Docker containers on Fly.io / AWS ECS (especially if running persistent Socket.IO/BullMQ workers).
- **Data Plane:** Managed PostgreSQL (`Neon` or `Supabase` with PgBouncer pooling & automated point-in-time recovery), Managed Redis (`Upstash`), Object Storage (`Cloudflare R2`), Transactional Email (`Resend`), Realtime (`Ably`/`Pusher`), CI/CD (`GitHub Actions`: typecheck → lint → unit/integration tests → Playwright smoke → preview deploy → production deploy).

---

## 3. Complete Technology Stack Recommendation

| Layer | Recommended Tech | Purpose | Why Suitable | Repo Status | Alternatives | Pros & Cons |
|---|---|---|---|---|---|---|
| **Web Framework** | **Next.js 14+ (App Router)** | SSR/RSC, routing, API routes, middleware | Already powers the repo; seamless full-stack TypeScript unification | **Existing** | Remix, Astro + Fastify | **Pros:** Zero migration cost, RSC + API co-located. **Cons:** Serverless WS limits (solved by Ably/Pusher or worker) |
| **UI Library** | **React 18 + TypeScript 5** | Component model & strict type safety | Already configured with `strict: true` | **Existing** | Vue/Nuxt, SvelteKit | **Pros:** Huge ecosystem, existing components preserved |
| **Styling & Motion** | **Tailwind CSS 3 + `tailwindcss-animate` + Framer Motion + Radix UI** | Styling, accessible modals/popovers, transitions | Tailwind & Framer Motion already in `package.json`; Radix fixes inaccessible custom modals | **Existing** (Radix & tw-animate **New**) | shadcn/ui (Radix + Tailwind), Chakra | **Pros:** Keeps exact pastel aesthetic while fixing accessibility & `cn()`/`framer-motion` dead code |
| **Data Viz** | **Recharts** | Analytics, weekly velocity, study charts | Already used in `Charts.tsx` and `FriendProductivityChart.tsx` | **Existing** | Tremor, Chart.js, Visx | **Pros:** Zero rewrite; declarative React. **Cons:** Client-only (`mounted` guard needed) |
| **Client State & Sync** | **TanStack Query + Zustand** | Server cache, optimistic updates, UI state | Replaces brittle `localStorage` + `CustomEvent` polling | **New** | SWR, Redux Toolkit | **Pros:** Automatic cache invalidation, deduplication, devtools |
| **Validation** | **Zod** | Shared client/server/AI schema validation | End-to-end runtime safety + TS inference | **New** | Valibot, Yup | **Pros:** Integrates with React Hook Form, APIs, & Vercel AI SDK |
| **Primary Database** | **PostgreSQL 16 + `pgvector`** | Relational domain data + FTS + vector search | Handles relational tasks/projects/permissions AND AI note embeddings in one DB | **New** | MySQL, MongoDB + Pinecone | **Pros:** ACID integrity, joins, vector search without second DB. **Cons:** Requires pooling in serverless |
| **ORM** | **Prisma ORM** (or Drizzle ORM) | Schema definition, migrations, typed queries | Fast schema iteration and strict TS types for 30+ entities | **New** | Drizzle ORM, Kysely | **Pros:** Clear `.prisma` schema & migrations. **Cons:** Slightly heavier cold start vs Drizzle |
| **Cache / Rate Limit** | **Upstash Redis** (or Redis 7) | Rate limits, hot cache, presence, pub/sub | HTTP-compatible serverless Redis + low latency | **New** | In-memory (not multi-instance safe) | **Pros:** Serverless-safe, native sliding-window rate limits |
| **Authentication** | **Better Auth** or **Auth.js v5** | Email/pass, OAuth (Google/GitHub), DB sessions | Self-hosted in PostgreSQL with full data ownership & `.edu` flows | **New** | Clerk, Supabase Auth | **Pros:** No per-MAU SaaS tax at student scale, full schema control. **Cons:** More setup than Clerk |
| **Object Storage** | **Cloudflare R2** (or AWS S3) | Lecture PDFs, attachments, certs, custom avatars | S3-compatible API with zero egress fees | **New** | Vercel Blob, Supabase Storage | **Pros:** Low cost for student file sharing. **Cons:** Requires presigned URL plumbing |
| **Realtime** | **Ably / Pusher** (or Socket.IO worker) | DMs, live Kanban sync, presence, notifications | Works cleanly with serverless Next.js without managing sticky WS servers | **New** | Socket.IO container, SSE-only | **Pros:** Instant scaling & auth channels. **Cons:** Per-message cost at large scale |
| **Background Jobs** | **Inngest** (or BullMQ) | Deadline scans, email digests, streak rollover, AI indexing | Durable retries + cron inside Next.js without separate Redis worker initially | **New** | BullMQ + Node worker, Trigger.dev | **Pros:** Step-function retries & zero infra ops |
| **AI Orchestration** | **Vercel AI SDK (`ai`)** | Streaming chat, tool calling, structured JSON output | Provider-agnostic (Gemini/OpenAI/Anthropic) + Zod structured output | **New** | LangChain.js, raw REST SDKs | **Pros:** Lightweight, React hooks (`useChat`), zero bloat |
| **Email** | **Resend** | Verification, invites, deadline alerts | Developer-friendly React Email templates | **New** | Postmark, AWS SES | **Pros:** Fast setup, React Email JSX templates |
| **Testing & Observability** | **Vitest + RTL + Playwright + Sentry + Pino** | Unit, UI, E2E tests, error tracking, structured logs | Covers full stack cleanly | **New** | Jest, Cypress, Datadog | **Pros:** Fast ESM unit runs (`Vitest`) + real browser flows (`Playwright`) |

---

## 4. Architecture & Data Flow Diagrams

### 4.1 High-Level System Architecture

```mermaid
flowchart TB
    subgraph Client["Client Browser (Next.js 14 React 18)"]
        UI["App Router Pages & UI Islands"]
        TQ["TanStack Query Cache + Zustand"]
        WSClient["Realtime WS Client + SSE Stream"]
    end

    subgraph Edge["Edge / CDN Layer"]
        CDN["Static Assets & Public Avatars"]
        MW["Next.js Auth & Rate-Limit Middleware"]
    end

    subgraph AppServer["Uni-Verse Application Server (Modular Monolith)"]
        API["REST API (/api/v1/*) & Server Actions"]
        Services["Domain Services (Auth, Academics, Productivity, Collab, Community, Portfolio, AI, Analytics)"]
        Jobs["Background Jobs & Cron Workers (Inngest / BullMQ)"]
    end

    subgraph DataPlane["Data & Infrastructure Plane"]
        PG["PostgreSQL 16 + pgvector"]
        Redis["Redis (Cache, Rate Limit, Presence)"]
        R2["Object Storage (Cloudflare R2 / S3)"]
        Realtime["Realtime Broker (Ably / Pusher)"]
        LLM["External LLM Providers (Gemini / OpenAI / Anthropic)"]
        Email["Transactional Email (Resend)"]
    end

    UI --> TQ --> MW
    WSClient <--> Realtime
    UI -->|"Presigned PUT/GET"| R2
    CDN --> UI
    MW --> API --> Services
    Services --> PG
    Services --> Redis
    Services --> R2
    Services --> Realtime
    Services --> LLM
    Services --> Jobs
    Jobs --> PG
    Jobs --> Email
    Jobs --> Realtime
```

### 4.2 Frontend Component Architecture

```mermaid
flowchart TD
    RootLayout["app/layout.tsx (Providers: QueryClient, AuthSession, Theme, Toast)"]
    Shell["DashboardLayout Shell"]
    Sidebar["AppSidebar (Nav, Submenus, Global Search Cmd+K, Friends Tray)"]
    Navbar["TopNavbar (Search Trigger, Unified Notifications, Profile Menu)"]
    Main["Active Route Page (RSC Data Loader + Interactive Client Island)"]
    RightRail["RightPanel (Profile Summary, MonthlyCalendar, Day Agenda, Reminders)"]
    FocusBar["Persistent Focus / Pomodoro Widget"]
    AIDrawer["Global AI Assistant Drawer"]

    RootLayout --> Shell
    Shell --> Sidebar
    Shell --> Navbar
    Shell --> Main
    Shell --> RightRail
    Shell --> FocusBar
    Shell --> AIDrawer

    Main --> Dash["/ Dashboard (Live KPIs, Charts, Classes, Lessons)"]
    Main --> Tasks["/tasks (URL-Synced Views, Drawer, Bulk Actions)"]
    Main --> Projects["/projects (Workspaces, Kanban, Collaborators)"]
    Main --> Study["/study (Subjects, Sessions, Exams, Notes Link)"]
    Main --> Routine["/routine (Daily Habits & Log Streaks)"]
    Main --> Calendar["/calendar (Month/Week/Day Unified Grid)"]
    Main --> Notes["/notes (Rich Markdown & Attachments)"]
    Main --> Community["/community & /u/:username (Feed, Groups, Portfolio)"]
    Main --> Settings["/settings (Profile, Privacy, Preferences, Export)"]
```

### 4.3 Backend Service Architecture

```mermaid
flowchart LR
    Routes["API Routes (/api/v1/*) & Server Actions"]
    Guard["AuthContext + Zod Validation + Rate Limiter"]

    subgraph DomainModules["Domain Service Layer"]
        Identity["Identity & Profiles"]
        Academics["Academics & Notes"]
        Productivity["Tasks, Routines & Calendar"]
        Collab["Projects & Workspaces"]
        Social["Community, Feed & DMs"]
        Portfolio["Achievements & Portfolios"]
        AISvc["AI Orchestrator & Context RAG"]
        Notif["Notifications & Digests"]
        Analytics["Analytics & Rollups"]
    end

    Repo["Prisma Repository / Data Access Layer"]
    DB["PostgreSQL + pgvector"]

    Routes --> Guard --> DomainModules --> Repo --> DB
    Collab -->|"Domain Events"| Notif
    Social -->|"Domain Events"| Notif
    Productivity -->|"Domain Events"| Analytics
    AISvc -->|"Scoped Read / Draft Proposals"| Academics
    AISvc -->|"Scoped Read / Draft Proposals"| Productivity
    AISvc -->|"Scoped Read / Draft Proposals"| Collab
```

### 4.4 End-to-End Data Flow Diagram

```mermaid
flowchart LR
    User["Student Action (e.g. Complete Study Session)"]
    Query["TanStack Query Optimistic Update"]
    API["PATCH /api/v1/study-sessions/:id"]
    Zod["Zod Input & AuthZ Validation"]
    Service["StudySessionService.completeSession()"]
    Tx["PostgreSQL Transaction (Update Session + Subject Hours + Activity Event)"]
    Invalidate["Cache Invalidation (Redis + Query Keys)"]
    Events["Async Job: Recompute Analytics & Check Milestones"]

    User --> Query --> API --> Zod --> Service --> Tx
    Tx --> Invalidate --> Query
    Tx --> Events
```

### 4.5 Authentication Flow

```mermaid
sequenceDiagram
    actor Student
    participant Browser
    participant MW as "Next.js Middleware"
    participant AuthAPI as "/api/v1/auth/*"
    participant AuthSvc as "Auth Service"
    participant DB as "PostgreSQL"

    Student->>Browser: Submit login (Email/Password or OAuth)
    Browser->>AuthAPI: POST /api/v1/auth/login (or OAuth callback)
    AuthAPI->>AuthSvc: Validate input & verify credentials / OAuth state
    AuthSvc->>DB: Lookup User + verify Argon2id hash (or upsert OAuth account)
    alt Invalid or Unverified
        AuthSvc-->>Browser: 401 Unauthorized / 403 Verification Required
    else Valid Credentials
        AuthSvc->>DB: Create AccountSession (sessionTokenHash, expiresAt, userAgent)
        AuthSvc-->>Browser: Set HttpOnly Secure SameSite=Lax Session Cookie
        Browser->>MW: Request / (Dashboard)
        MW->>DB: Validate session cookie & attach AuthContext
        MW-->>Browser: Render authenticated workspace
    end
```

### 4.6 AI Request Flow (Grounded & Human-in-the-Loop)

```mermaid
sequenceDiagram
    actor Student
    participant Drawer as "AI Assistant Drawer"
    participant AIAPI as "POST /api/v1/ai/chat"
    participant Guard as "Auth + Rate Limit + Prompt Sanitizer"
    participant Retriever as "Scoped Context & pgvector Retriever"
    participant LLM as "External LLM (Vercel AI SDK)"
    participant DomainAPI as "POST /api/v1/study-sessions/batch"

    Student->>Drawer: "Plan 3 ML revision sessions before next Friday"
    Drawer->>AIAPI: Send message + conversationId
    AIAPI->>Guard: Verify session, quota & strip sensitive PII
    Guard->>Retriever: Fetch ONLY user's subjects, exams, tasks & free calendar slots
    Retriever-->>Guard: Grounded structured context
    Guard->>LLM: Stream prompt + strict tool/JSON schemas
    LLM-->>Drawer: Stream explanation + ProposedScheduleDraft[]
    Note over Student,Drawer: No DB write occurs until explicit student confirmation
    Student->>Drawer: Click "Approve & Schedule Selected"
    Drawer->>DomainAPI: Commit approved sessions (Zod validated)
    DomainAPI-->>Drawer: Confirmed sessions persisted & calendar refreshed
```

### 4.7 Real-Time Messaging Flow

```mermaid
sequenceDiagram
    actor Sender as "Student A"
    actor Recipient as "Student B"
    participant ClientA as "Browser A"
    participant MsgAPI as "POST /api/v1/conversations/:id/messages"
    participant DB as "PostgreSQL"
    participant Broker as "Realtime Broker (Ably/Pusher)"
    participant ClientB as "Browser B"

    ClientA->>MsgAPI: Optimistic render + POST { text, attachmentIds }
    MsgAPI->>DB: Verify ConversationParticipant membership & insert Message
    MsgAPI->>Broker: Publish "message.created" to private-conv-{id}
    MsgAPI->>Broker: Publish unread notification to private-user-{B}
    Broker-->>ClientB: Deliver "message.created" event in <150ms
    ClientB-->>Recipient: Append message & update unread indicator
    MsgAPI-->>ClientA: 201 Created (reconcile optimistic message ID)
```
