# 🚀 Uni-Verse — Your All-in-One Student Platform

**Plan smarter. Build together. Grow as a community.**

Uni-Verse is a full-stack student platform built with Next.js 14, TypeScript, Tailwind CSS, and PostgreSQL/Prisma, designed to unify academic organization, productivity tracking, project collaboration, peer networking, achievement portfolios, and AI-assisted study planning in one workspace.

---

## 🌟 Overview

University life involves balancing coursework, deadlines, personal routines, side projects, peer collaboration, and career growth across fragmented tools. **Uni-Verse** brings these workflows into a connected student ecosystem.

### 🎯 Mission
To create a connected student ecosystem that makes academic life more productive, collaborative, and verifiable.

---

## 📌 Current Implementation Status

Uni-Verse is being developed incrementally following the 10-phase architecture blueprint in [`docs/`](docs/):

### ✅ Implemented (Phase 0, Phase 1 & Phase 2)
- **Authentication & Security:** Email/password registration and login with **Argon2id** hashing, email verification, password reset (revoking active sessions), database-backed `HttpOnly` sessions (`AccountSession`), Next.js `middleware.ts` route protection, sliding-window rate limiting, and optional Google/GitHub OAuth 2.0.
- **Database & Seed Catalog:** PostgreSQL + Prisma schema (`prisma/schema.prisma`) with Phase 1 + Phase 2 migrations and seed catalog (`8` universities with departments and `23` canonical skills).
- **Student Onboarding & Profile Management:** Multi-step `/onboarding` wizard, cloud-persisted `/settings` profile editor, `144` bundled avatars plus custom image upload (Cloudflare R2 presigned URLs or local signed fallback), and university email domain verification.
- **Local Workspace Import Bridge:** One-time idempotent snapshot import (`POST /api/v1/import/local-snapshot`) migrating legacy `dayflow_*` browser storage into PostgreSQL.
- **Academic Management (`/study`):** Semesters CRUD, Subject CRUD with syllabus %, attendance tracking (`+P` / `+A`), course material uploads/downloads, Assignments CRUD with auto-linked tasks, Study Sessions synced to Calendar, and cross-page **Pomodoro Focus Timer**.
- **Master Tasks (`/tasks`) & Kanban (`/projects`):** Full task CRUD, URL-synced views (`?view=priority|inbox|activity|archive`), project linking, drag-and-drop Kanban columns (`@dnd-kit`), and shared Task Detail Modal with checklist CRUD, comments, and attachments.
- **Routines & Habits (`/routine`):** Date-stamped daily routine completion (`POST /api/v1/routines/:id/logs/:date`), consecutive-day streak computation, 7-day completion indicators, and quantifiable daily/weekly habits.
- **Unified Calendar (`/calendar` & `RightPanel`):** Dynamic multi-month (`Month` / `Week` / `Day`) scheduler displaying events, deadlines, and due tasks, plus token-authenticated `.ics` subscription feeds (`GET /api/v1/calendar/feed.ics?token=...`).
- **Markdown Notes & Attachments (`/notes`):** Persistent Markdown notes with `react-markdown` + `rehype-sanitize` XSS protection, pins, tags, subject/project linking, and isolated authenticated file downloads (`Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`).
- **Live Dashboard & `⌘K` Search (`/`):** PostgreSQL-computed KPIs, Recharts analytics, next scheduled session/deadline card, downloadable course materials, dynamic sidebar badges, and `⌘K` global search (`GET /api/v1/search`).
- **Engineering Foundation & Observability:** Zod environment validation, `pino` redacted structured logging, `GET /api/health` readiness probe, accessible Radix UI confirmation dialogs, toast notifications, global error/loading/404 boundaries, ESLint, and Vitest unit + component + PostgreSQL API/IDOR integration tests.

### 🚧 UI Prototypes (Pending Phases 3–8)
- **Social, Collaboration, Analytics & AI Modules:** `/analytics` advanced multi-range breakdown (Phase 8) and `/friends/[username]` static peer showcase/demo chat remain prototype views until Phases 3–7 implement multi-user team collaboration, communities, portfolios, real-time messaging, and the AI Student Assistant.

---

## 📚 Architecture & Planning Blueprint

Full reverse engineering, architecture, database schema, and roadmap specifications live in [`docs/`](docs/):

| Document | Contents |
|---|---|
| [01-Product-Understanding.md](docs/01-Product-Understanding.md) | Core concept, problem statement, Dayflow-to-Uni-Verse audit, product vision |
| [02-Repository-Audit.md](docs/02-Repository-Audit.md) | Recursive codebase audit, data flow trace, technical debt inventory |
| [03-Complete-Feature-Map.md](docs/03-Complete-Feature-Map.md) | Existing feature inventory, 9 future product modules (including 14 AI workflows), 15 user journeys |
| [04-System-Architecture.md](docs/04-System-Architecture.md) | 12-layer system architecture, tech stack evaluation, 7 Mermaid diagrams |
| [05-Database-Design.md](docs/05-Database-Design.md) | 33+ entity specifications, validation/access rules, full Mermaid `erDiagram` |
| [06-Development-Roadmap.md](docs/06-Development-Roadmap.md) | Sequential Phase 0–9 implementation plans, acceptance criteria, testing gates |
| [07-Master-Backlog.md](docs/07-Master-Backlog.md) | 64 prioritized backlog items (`UV-001`–`UV-064`), release slices, risk register |
| [08-Security-and-Testing.md](docs/08-Security-and-Testing.md) | 7-role RBAC matrix, 21 security/privacy controls (MVP vs. Production), test pyramid |
| [ci-workflow.example.yml](docs/ci-workflow.example.yml) | Reference GitHub Actions CI workflow (copy to `.github/workflows/ci.yml`) |

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| [Next.js 14](https://nextjs.org/) | App Router, SSR/RSC, API routes, Edge/route middleware |
| [React 18](https://react.dev/) & [TypeScript](https://www.typescriptlang.org/) | Type-safe UI components and server services |
| [Tailwind CSS](https://tailwindcss.com/) & [Radix UI](https://www.radix-ui.com/) | Utility-first pastel design system, animations, accessible dialogs |
| [TanStack Query](https://tanstack.com/query) & [`@dnd-kit`](https://dndkit.com/) | Server-state caching, optimistic mutations, drag-and-drop Kanban |
| [React Markdown](https://github.com/remarkjs/react-markdown) & [`rehype-sanitize`](https://github.com/rehypejs/rehype-sanitize) | GitHub-Flavored Markdown rendering with strict HTML XSS sanitization |
| [PostgreSQL](https://www.postgresql.org/) & [Prisma ORM](https://www.prisma.io/) | Relational persistence, migrations, and seeding |
| [Argon2 (`@node-rs/argon2`)](https://github.com/napi-rs/node-rs) & [Zod](https://zod.dev/) | Memory-hard password hashing and strict runtime schema validation |
| [Pino](https://getpino.io/) | Structured JSON logging with sensitive-field redaction |
| [AWS SDK S3](https://aws.amazon.com/sdk-for-javascript/) | Presigned avatar/file uploads for Cloudflare R2 or S3 (with local dev fallback) |
| [Recharts](https://recharts.org/) & [Lucide React](https://lucide.dev/) | Productivity charts and UI iconography |
| [Vitest](https://vitest.dev/) & [Testing Library](https://testing-library.com/) | Unit, component, and PostgreSQL API integration testing |

---

## 📁 Project Structure

```text
Uni-Verse/
├── app/
│   ├── api/
│   │   ├── health/                  # GET /api/health DB & service check
│   │   └── v1/                      # Auth, OAuth, /me, academics, tasks, projects, routines, study, calendar, notes, search
│   ├── (auth)/                      # /login, /register, /verify-email, /forgot-password, /reset-password
│   ├── onboarding/                  # 3-step student onboarding wizard
│   ├── friends/[username]/          # Peer profile showcase (static demo data)
│   ├── analytics/, calendar/, notes/, projects/, routine/, settings/, study/, tasks/
│   ├── error.tsx, loading.tsx, not-found.tsx, layout.tsx, page.tsx
├── components/
│   ├── attachments/, auth/, avatars/, calendar/, dashboard/, friends/, illustrations/, layout/, providers/, tasks/, ui/
├── docs/                            # Complete architecture, DB design, roadmap & backlog docs
├── lib/
│   ├── auth/                        # Argon2id password hashing, opaque tokens, DB sessions
│   ├── data/                        # Bundled 144 avatar metadata & sample friend profiles
│   ├── services/                    # Auth, profile, academics, tasks/projects, routines, study/calendar, notes, dashboard/search
│   ├── validations/                 # Zod request/form validation schemas (Phase 1 & Phase 2)
│   └── api-client.ts, db.ts, env.ts, email.ts, logger.ts, rate-limit.ts, storage-provider.ts
├── prisma/
│   ├── schema.prisma                # PostgreSQL schema
│   ├── migrations/                  # Prisma migration history
│   └── seed.ts                      # Universities, departments, and canonical skills seed
├── public/avatars/                  # 144 bundled JPG avatars (regular, anime, japanese-anime)
├── tests/                           # Vitest unit, component, and PostgreSQL integration suites
├── middleware.ts                    # Cookie-based route protection
├── .env.example                     # Environment variable template
├── .eslintrc.json                   # Next.js ESLint configuration
├── vitest.config.ts                 # Vitest configuration
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v20+ recommended) & npm
- [PostgreSQL](https://www.postgresql.org/) (v15+ running locally, or a hosted Neon/Supabase URL)
- [Git](https://git-scm.com/)

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/prshnt-4/Uni-Verse.git
cd Uni-Verse
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Update `.env` with your PostgreSQL `DATABASE_URL` and a 32+ character `AUTH_SECRET`:

```bash
openssl rand -hex 32
```

> **Local Dev Convenience:** When `RESEND_API_KEY`, `REDIS_URL`, and `R2_*` variables are omitted in development, Uni-Verse automatically uses safe dev adapters: verification/password-reset links appear in server logs and UI dev preview banners, rate limiting uses an in-memory sliding window, avatar uploads store under `public/uploads/`, and private attachments store under gitignored `storage/attachments/` served strictly via authorized download routes.

### 3. Run Database Migrations & Seed Catalog

```bash
createdb universe_dev
npm run db:migrate
npm run db:seed
```

### 4. Start the Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) — unauthenticated requests redirect to `/login`, where you can register a new student account, verify your email, and complete onboarding.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the Next.js development server |
| `npm run build` | Creates an optimized production build |
| `npm run start` | Starts the production server |
| `npm run lint` | Runs Next.js ESLint checks |
| `npm run typecheck` | Runs TypeScript strict checking (`tsc --noEmit`) |
| `npm test` | Runs Vitest unit, component, and PostgreSQL integration tests |
| `npm run test:watch` | Runs Vitest in watch mode |
| `npm run db:generate` | Generates Prisma Client |
| `npm run db:migrate` | Runs Prisma development migrations |
| `npm run db:push` | Pushes Prisma schema without creating a migration |
| `npm run db:seed` | Seeds universities, departments, and skills via `tsx prisma/seed.ts` |

---

## 🗺️ Development Roadmap

See [docs/06-Development-Roadmap.md](docs/06-Development-Roadmap.md) for full acceptance criteria and technical breakdown:

- [x] **Phase 0:** Repository Audit Cleanup, Design System Repair, Accessible Primitives & Test Harness
- [x] **Phase 1:** Core Platform Infrastructure (PostgreSQL/Prisma, Auth, Sessions, Onboarding, Profiles, Uploads)
- [x] **Phase 2:** Academic & Productivity Core (Subjects, Master Tasks, Personal Kanban, Routines, Dynamic Calendar, Notes)
- [ ] **Phase 3:** Project & Team Collaboration (Teams, Invitations, Multi-Role RBAC, @Mentions, Shared Workspace)
- [ ] **Phase 4:** Student Social Ecosystem (Discovery, Friends/Following, Feeds, Communities, Moderation)
- [ ] **Phase 5:** Achievement & Portfolio System (Achievements, Certifications, Skill Endorsements, `/u/[username]`)
- [ ] **Phase 6:** AI-Powered Student Assistant (Deterministic Scheduling/Risk + `pgvector` Search + Grounded Planners)
- [ ] **Phase 7:** Real-Time Communication & Notifications (WebSocket DMs, Project Channels, Presence, Email Digests)
- [ ] **Phase 8:** Advanced Analytics & Personalization (Multi-Range Reports, Custom Goals, Themes, Accessibility)
- [ ] **Phase 9:** Security Hardening, Compliance (Export/Deletion), Performance & Production Release

---

## 🤝 Contributing

Contributions, suggestions, and feedback are welcome!

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Follow the architecture and conventions documented in [`docs/`](docs/).
3. Run `npm run typecheck && npm run lint && npm test && npm run build` before opening a Pull Request.

---

## 📄 License

No license has been specified in this repository yet. Before distributing or reusing the project, add a `LICENSE` file if needed.

---

<p align="center">
  <strong>Uni-Verse 🚀</strong><br/>
  <em>One platform. Endless possibilities.</em><br/><br/>
  Built for Students by Students.
</p>
