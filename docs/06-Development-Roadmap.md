# 06 — Phased Development Roadmap (Phase 0 to Phase 9)

This roadmap transforms the audited **Dayflow/Uni-Verse prototype** into a scalable, multi-tenant, production-ready **Uni-Verse** platform across **10 dependency-ordered phases**. Every phase builds strictly on verified outputs of prior phases.

---

## Phase 0 — Repository Audit, Cleanup & Engineering Foundation

### 1. Phase Objective
Clean up technical debt, brand contradictions, broken Tailwind utilities, dead code, and missing lint/test tooling inside the existing Next.js 14 repository so all subsequent backend and feature work rests on a healthy, consistent codebase.

### 2. Why This Phase Is Necessary
Currently the repo mixes `Dayflow` and `Uni-Verse` branding, ships broken CSS utility classes (`text-accent-blue`, `py-0.2`, `animate-in`), lacks ESLint packages despite having `"lint": "next lint"`, tracks generated build artifacts (`tsconfig.tsbuildinfo`, `next-env.d.ts`), and has zero test runners or environment validation. Building a database/auth backend atop broken styles, missing linters, and contradictory client storage keys will compound bugs across every phase.

### 3. Features
- **0.1 Brand & Metadata Consolidation (`Dayflow` → `Uni-Verse`)**
- **0.2 Styling & Design System Token Repair**
- **0.3 Dead Code, Unused Exports & Orphan Route Resolution**
- **0.4 Linting, Formatting, Test Harness & CI Pipeline Setup**
- **0.5 Shared UI Primitives & Error/Loading Boundaries**

### 4. Detailed Feature Breakdown

#### 0.1 Brand & Metadata Consolidation
- **Purpose:** Eliminate conflicting `Dayflow` vs `Uni-Verse` names across package metadata, UI copy, and local storage keys.
- **User workflow:** Users see cohesive `Uni-Verse` branding across browser tabs, sidebar guides, and settings.
- **UI requirements:** Update `app/layout.tsx` metadata, `WelcomeHero.tsx` badge (`Dayflow Active Focus` → `Uni-Verse Focus`), `AppSidebar.tsx` help dialog, `TopNavbar.tsx` / `app/settings/page.tsx` prompts.
- **Backend requirements:** None (frontend/config only).
- **Database requirements:** None yet; include a temporary `localStorage` alias reader (`dayflow_*` → `universe_*`) so Phase 1 migration works seamlessly.
- **APIs:** None.
- **Dependencies:** None.
- **Permissions:** N/A.
- **Validation:** Repo-wide grep confirms zero unintended `Dayflow` brand strings.
- **Error handling:** Safe fallback if legacy `dayflow_*` storage keys are malformed JSON.

#### 0.2 Styling & Design System Token Repair
- **Purpose:** Fix non-compiling Tailwind classes and font loading discovered in audit.
- **User workflow:** All blue accents, badges, backdrop blurs, chat bubbles, and animations render crisply.
- **UI requirements:** Map `accent-blue` in `tailwind.config.js` (or migrate 16+ usages to `blueAccent`); replace `py-0.2` → `py-0.5`, `backdrop-blur-xs` → `backdrop-blur-sm`, `rounded-b[lr]-xs` → `rounded-b[lr]-sm`; install `tailwindcss-animate` or activate `framer-motion`; migrate Google Fonts `<link>` to `next/font/google`; swap external Unsplash URLs for bundled `/avatars/*` assets.
- **Backend / DB / APIs:** None.
- **Dependencies:** None.
- **Permissions:** N/A.
- **Validation:** Tailwind build outputs expected CSS classes; `next build` passes with zero font warnings.
- **Error handling:** `AvatarImage` fallback stays intact on missing assets.

#### 0.3 Dead Code, Unused Exports & Orphan Route Resolution
- **Purpose:** Remove unused imports/packages or wire orphaned `/notes` navigation and missing `cn()` utility.
- **User workflow:** Students can reach `/notes` from the sidebar; no broken/dead UI triggers remain.
- **UI requirements:** Link `/notes` in `AppSidebar.tsx`; remove unused Lucide/Recharts imports across `TopNavbar`, `Charts`, `tasks`, `projects`, `study`, `analytics`, `settings`; decide whether to wire unused `Illustrations.tsx` components into empty states or prune them; unify duplicate notification/search modals into single shell triggers.
- **Backend / DB / APIs:** None.
- **Dependencies:** Feature 0.2.
- **Permissions:** N/A.
- **Validation:** TypeScript `noUnusedLocals` / ESLint `no-unused-vars` passes cleanly.
- **Error handling:** Add `app/error.tsx`, `app/not-found.tsx`, and `app/loading.tsx`.

#### 0.4 Linting, Formatting, Test Harness & CI Pipeline Setup
- **Purpose:** Establish automated quality gates before writing backend code.
- **User workflow:** Internal developer workflow (PR checks block regressions).
- **UI / Backend / DB / APIs:** None.
- **Dependencies:** None.
- **Permissions:** Repo maintainers only.
- **Validation:** GitHub Actions runs `tsc --noEmit`, `npm run lint`, `vitest run`, and `next build` on every PR; untrack `tsconfig.tsbuildinfo` and `next-env.d.ts` via `git rm --cached`; add `.env.example` with Zod env validation (`lib/env.ts`).
- **Error handling:** Fail fast on missing required env vars in non-test environments.

#### 0.5 Shared UI Primitives & Native Dialog Replacement
- **Purpose:** Replace blocking browser `alert()` / `confirm()` calls and inconsistent modals with accessible Radix UI dialogs & toast notifications.
- **User workflow:** Deleting tasks/routines or resetting data opens an accessible modal/toast instead of native browser popups.
- **UI requirements:** Reusable `<Dialog>`, `<ConfirmDialog>`, `<Toast>`, `<EmptyState>` using `cn()` (`clsx` + `tailwind-merge`).
- **Backend / DB / APIs:** None.
- **Dependencies:** Features 0.2, 0.3.
- **Permissions:** N/A.
- **Validation:** Keyboard `Escape`, focus trap, and ARIA roles verified via RTL tests.
- **Error handling:** Global React ErrorBoundary catches unexpected render crashes.

### 5. Implementation Tasks
1. Rename package to `uni-verse`, update `app/layout.tsx` metadata, update copy across `WelcomeHero`, `AppSidebar`, `TopNavbar`, `settings/page.tsx`.
2. Fix `tailwind.config.js` (`accent-blue`, install `tailwindcss-animate`), fix `py-0.2` / `backdrop-blur-xs` / `rounded-b[lr]-xs`, switch to `next/font/google`, replace Unsplash URLs.
3. Clean up all unused imports across 7 files; wire `/notes` into `AppSidebar`; remove duplicate bell/search popovers; add `app/error.tsx` & `app/not-found.tsx`.
4. Install `eslint`, `eslint-config-next`, `prettier`, `vitest`, `@testing-library/react`, `playwright`; configure `.eslintrc.json` and `.github/workflows/ci.yml`; remove `tsconfig.tsbuildinfo` & `next-env.d.ts` from git index.
5. Build Radix-based `<ConfirmDialog>` and `<Toaster>`, removing all `alert()`/`confirm()` calls.

### 6. Dependencies
None (entry phase).

### 7. Acceptance Criteria
- `npm run lint`, `npx tsc --noEmit`, `npm run build`, and `npx vitest run` all pass with zero errors.
- Zero broken Tailwind utility classes or `alert()`/`confirm()` calls remain.
- `/notes` is reachable from `AppSidebar.tsx`.

### 8. Testing Requirements
- **Unit:** Smoke unit tests for `lib/utils.ts` and `lib/data/avatars.ts`.
- **Component:** Accessibility & interaction test for `AvatarPickerModal` and `ConfirmDialog`.
- **CI:** Automated PR workflow running lint + typecheck + build + unit tests.

### 9. Deliverables
Clean, linted, test-enabled Next.js 14 repository with `.env.example`, CI workflow, repaired design tokens, and shared accessible UI primitives.

### 10. Completion Conditions
All CI checks green on `main`, zero `Dayflow` brand leaks, and zero unused dependencies/broken CSS classes.

### 11. Priority
- `0.1`, `0.2`, `0.4`: **P0** | `0.3`, `0.5`: **P1**

---

## Phase 1 — Core Platform Infrastructure (Backend, DB, Auth & Identity)

### 1. Phase Objective
Stand up PostgreSQL + Prisma + Redis + Object Storage + Authentication + Student Identity APIs, migrating the app from hardcoded single-user `localStorage` (`Prashant Kumar`) to true multi-user accounts.

### 2. Why This Phase Is Necessary
Nothing collaborative, social, personalized, or secure can exist without persistent server storage, user accounts, and strict ownership boundaries.

### 3. Features
- **1.1 PostgreSQL + Prisma Schema & Migration Pipeline**
- **1.2 Environment Config, Health Check & Structured Logging**
- **1.3 Authentication (Email/Password + Google/GitHub OAuth + Sessions)**
- **1.4 Student Onboarding & Profile Management**
- **1.5 University, Department & Avatar Storage Integration**
- **1.6 Legacy `localStorage` One-Time Import Bridge**

### 4. Detailed Feature Breakdown

#### 1.1 PostgreSQL + Prisma Schema & Migration Pipeline
- **Purpose:** Establish transactional persistence for users, profiles, academics, and productivity entities.
- **User workflow:** Invisible to end user; powers all data persistence across devices.
- **UI requirements:** None directly (seed/demo script for local dev).
- **Backend requirements:** Prisma client singleton (`lib/db.ts`) with connection pooling; `seed.ts` for dev universities/skills.
- **Database requirements:** Tables `users`, `oauth_accounts`, `account_sessions`, `universities`, `departments`, `student_profiles`, `user_preferences`, `skills`, `user_skills` (plus core Phase 2 tables in schema).
- **APIs:** Internal repository modules.
- **Dependencies:** Phase 0.
- **Permissions:** DB migration runs only in CI/CD or authorized dev setup.
- **Validation:** Prisma schema validation + strict Zod DTO boundaries.
- **Error handling:** Graceful connection retry/timeout errors mapped to `503 Service Unavailable`.

#### 1.2 Environment Config, Health Check & Structured Logging
- **Purpose:** Ensure runtime safety and observability from day one of backend work.
- **User workflow:** Transparent reliability.
- **UI requirements:** None.
- **Backend requirements:** `pino` logger with PII redaction, request ID middleware, Zod env startup check.
- **Database requirements:** Simple `SELECT 1` health probe.
- **APIs:** `GET /api/health` (returns DB & Redis connectivity status).
- **Dependencies:** 1.1.
- **Permissions:** Public liveness/readiness endpoint (exposes zero secrets/internal stack traces).
- **Validation:** Zod validates `DATABASE_URL`, `AUTH_SECRET`, `REDIS_URL`, `R2_*` at startup.
- **Error handling:** Uncaught API errors caught by central error handler returning consistent JSON `{ error: { code, message } }`.

#### 1.3 Authentication & Session Management
- **Purpose:** Secure account creation, login, email verification, password reset, and OAuth.
- **User workflow:** Guest visits `/register` or `/login` → signs up via email/password or Google/GitHub → verifies email → accesses protected dashboard.
- **UI requirements:** `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` pages matching Uni-Verse pastel aesthetic; Sign Out button in `TopNavbar` dropdown (activating unused `LogOut` icon!).
- **Backend requirements:** Auth.js v5 / Better Auth + Argon2id password hashing + `AccountSession` DB table + Redis rate limiting on auth routes + Next.js `middleware.ts`.
- **Database requirements:** `users`, `oauth_accounts`, `account_sessions`, `verification_tokens`.
- **APIs:** `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `POST /api/v1/auth/verify-email`, `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password`, `GET /api/auth/callback/*`.
- **Dependencies:** 1.1, 1.2.
- **Permissions:** Public unauthenticated access to auth endpoints only; all app routes redirect unauthenticated guests to `/login`.
- **Validation:** RFC email, password >= 10 chars, unique lowercase username, CSRF/state checks.
- **Error handling:** Generic `"Invalid email or password"` (prevents user enumeration); `429 Too Many Requests` on brute-force triggers.

#### 1.4 Student Onboarding & Profile Management
- **Purpose:** Capture student academic identity (`university`, `department`, `year`, `semester`, `skills`, `visibility`) and eliminate hardcoded `"Prashant"`.
- **User workflow:** New user completes `/onboarding` wizard (or edits anytime in `/settings`) → sets profile info, picks avatar (144 bundled or custom upload) → sees live profile in `TopNavbar`, `RightPanel`, and `WelcomeHero`.
- **UI requirements:** `/onboarding` multi-step stepper + upgraded `/settings` profile tab + `AvatarPickerModal` upload tab + `University`/`Skill` typeahead selectors.
- **Backend requirements:** `ProfileService`, presigned S3/R2 avatar upload URL generator.
- **Database requirements:** `student_profiles`, `universities`, `departments`, `user_skills`, `user_preferences`.
- **APIs:** `GET /api/v1/me`, `PATCH /api/v1/me/profile`, `PUT /api/v1/me/skills`, `POST /api/v1/uploads/presign`.
- **Dependencies:** 1.3.
- **Permissions:** Authenticated user edits own profile only.
- **Validation:** Username regex, bio/tagline lengths, image MIME (`png`/`jpg`/`webp` <= 5MB).
- **Error handling:** Username conflict `409 Conflict` with live availability indicator.

#### 1.5 Legacy `localStorage` One-Time Import Bridge
- **Purpose:** Allow existing Dayflow prototype users to import their local tasks/subjects/routines into their new cloud account.
- **User workflow:** On first login, if `dayflow_tasks_v1` or `universe_*` exists in `localStorage`, banner prompts `"Import your local demo data?"`.
- **UI requirements:** Dismissible onboarding banner & import confirmation dialog.
- **Backend requirements:** Transactional bulk-import service creating `Subject`, `Task`, `Routine`, `StudySession`, `ScheduleEvent`, `Deadline`.
- **Database requirements:** Target tables from Phase 2 schema.
- **APIs:** `POST /api/v1/import/local-snapshot`.
- **Dependencies:** 1.4, Phase 2 tables created.
- **Permissions:** Authenticated owner; idempotent import flag prevents duplicate imports.
- **Validation:** Strict Zod validation & item count limits (e.g., max 500 items per import).
- **Error handling:** Partial validation failure rolls back transaction and reports offending entries.

### 5. Implementation Tasks
1. Set up Prisma + PostgreSQL + Redis + R2 SDK clients and central `lib/env.ts` + `lib/logger.ts`.
2. Author initial Prisma schema & run first migration; create seed data for 50+ universities, departments, and canonical skills.
3. Implement Auth.js/Better Auth with Argon2id, OAuth (Google/GitHub), email verification via Resend, and `middleware.ts`.
4. Build `/login`, `/register`, `/verify-email`, `/forgot-password`, `/onboarding`, and wire `TopNavbar` logout.
5. Implement `/api/v1/me/profile`, presigned avatar uploads, and upgrade `/settings` to save to PostgreSQL (removing `Prashant` literals across `app/page.tsx`, `RightPanel`, `calendar/page.tsx`).
6. Build `/api/v1/import/local-snapshot` bridge.

### 6. Dependencies
Phase 0 complete.

### 7. Acceptance Criteria
- New user registers, verifies email, completes onboarding, logs out, logs back in on another browser/incognito window, and sees their persistent profile & avatar everywhere.
- Unauthenticated `GET /api/v1/me` returns `401`.
- Rate limiting triggers `429` after repeated invalid logins.

### 8. Testing Requirements
- **Unit:** Password hashing, token generation, Zod profile validators.
- **Integration:** Auth endpoints, session revocation, IDOR protection (`401`/`403`), profile update DB persistence.
- **E2E (Playwright):** Register → Verify → Onboarding → Settings update → Reload & Logout/Login.

### 9. Deliverables
Production database schema, Auth subsystem, Student Identity & Onboarding flows, R2 upload pipeline, and health/logging infrastructure.

### 10. Completion Conditions
All auth & profile tests green; zero hardcoded `"Prashant"` identity strings remain in production paths.

### 11. Priority
- `1.1`, `1.2`, `1.3`, `1.4`: **P0** | `1.5`: **P2**

---

## Phase 2 — Academic & Productivity Core (Personal Execution Engine)

### 1. Phase Objective
Replace all `localStorage` and mock data across Dashboard, Tasks, Projects (personal), Routines, Study Planner, Calendar, Notes, and Deadlines with full PostgreSQL CRUD, real computed KPIs, and fixed URL/date logic.

### 2. Why This Phase Is Necessary
This completes the **core personal student productivity promise** of the existing UI—turning broken/mocked pages (`/calendar`, `/analytics`, `/notes`, `/tasks?view=...`, Dashboard KPIs/charts) into genuinely working tools before adding multi-user complexity.

### 3. Features
- **2.1 Semesters, Subjects & Assignments Management (Fixing `/study` & `ClassCards`)**
- **2.2 Master Tasks Engine & URL-Synced Views (Fixing `/tasks` & Sidebar Submenu)**
- **2.3 Personal Project Boards & Rich Task Drawer (Fixing `/projects`)**
- **2.4 Routines, Habits & Date-Stamped Streak Engine (Fixing `/routine`)**
- **2.5 Study Sessions, Live Focus/Pomodoro Timer & Rollups**
- **2.6 Unified Dynamic Calendar & Deadlines Manager (Fixing `/calendar` & `RightPanel`)**
- **2.7 Persistent Rich Markdown Notes & Course Resource Attachments (Fixing `/notes` & `LessonsTable`)**
- **2.8 Live Dashboard Aggregation & Global Command Search (`⌘K`)**

### 4. Detailed Feature Breakdown

#### 2.1 Semesters, Subjects & Assignments Management
- **Purpose:** Enable full CRUD for semesters, enrolled subjects, and graded assignments.
- **User workflow:** Student creates current semester (e.g. `Fall 2026`), adds subjects (code, name, instructor, color, weekly target hours, exam date), tracks attendance & assignments.
- **UI requirements:** Add/Edit/Delete Subject modal & Assignment list inside `/study`; dynamic subject count (`{subjects.length} Subjects Enrolled`); dynamic `ClassCards` on Dashboard.
- **Backend requirements:** `AcademicService` computing subject weekly hours & progress from completed `StudySession`s and `Assignment`s.
- **Database requirements:** `semesters`, `subjects`, `assignments`.
- **APIs:** `CRUD /api/v1/semesters`, `CRUD /api/v1/subjects`, `CRUD /api/v1/assignments`.
- **Dependencies:** Phase 1.
- **Permissions:** Strictly owner (`user_id = auth.userId`).
- **Validation:** `target_weekly_hours` 0–80, valid `exam_date`, `weight_percent` 0–100.
- **Error handling:** Prevent deleting active subject without confirming cascade/unlink of linked sessions.

#### 2.2 Master Tasks Engine & URL-Synced Views
- **Purpose:** Make `/tasks` and all `AppSidebar` links (`Priority`, `Inbox`, `Activity`, `Archive`) genuinely functional with full task editing and real timezone dates.
- **User workflow:** Clicking `Priority`, `Inbox`, `Activity`, or `Archive` in sidebar filters `/tasks?view=...` accurately with live badge counts; student can create, edit, filter, search, complete, and archive tasks.
- **UI requirements:** Wire `useSearchParams()` in `app/tasks/page.tsx`; fix `AppSidebar` active highlighting using `pathname + searchParams`; dynamic badge counts; replace hardcoded `'2026-10-12'` with `user.timezone` today boundaries; shared Task Detail/Edit Drawer.
- **Backend requirements:** `TaskService` supporting filtering (`view=priority|inbox|today|upcoming|completed|archive`), sorting, and sequential `taskNumber` generation.
- **Database requirements:** `tasks`, `task_checklist_items`, `comments`, `attachments`.
- **APIs:** `GET/POST /api/v1/tasks`, `PATCH/DELETE /api/v1/tasks/:id`, `POST/PATCH/DELETE /api/v1/tasks/:id/checklist`.
- **Dependencies:** 2.1.
- **Permissions:** Owner (or project member once Phase 3 ships).
- **Validation:** Title 1–200 chars, valid status/priority/category enums.
- **Error handling:** Optimistic update rollback + error toast on network failure.

#### 2.3 Personal Project Boards & Rich Task Drawer
- **Purpose:** Promote `Project` to a real database entity and fix Kanban filtering, editing, drag-and-drop, and modal closure bugs.
- **User workflow:** Student creates projects (`Academic Core`, `AI Research`, etc.), filters Kanban dynamically across all user projects, drags cards between columns, edits full task fields, and deletes tasks.
- **UI requirements:** Create/Edit Project modal; dynamic project dropdown populated from DB; `@dnd-kit/core` drag-and-drop Kanban columns; fix stale closure on `selectedTask` via TanStack Query cache; full task edit/delete inside detail drawer.
- **Backend requirements:** `ProjectService` + Kanban position rebalancing (`PATCH /api/v1/tasks/:id/move`).
- **Database requirements:** `projects`, `project_members` (auto-insert owner), `tasks`.
- **APIs:** `CRUD /api/v1/projects`, `PATCH /api/v1/tasks/:id/move`.
- **Dependencies:** 2.2.
- **Permissions:** Project owner (`owner_id = auth.userId`).
- **Validation:** Project title unique per user or valid slug; valid target Kanban column & position.
- **Error handling:** Handle concurrent drag conflict gracefully via refetch.

#### 2.4 Routines, Habits & Date-Stamped Streak Engine
- **Purpose:** Replace fake click-toggled streak counters with real date-stamped completion logs and flexible habit tracking.
- **User workflow:** Student toggles daily routine items and flexible habits; streaks calculate accurately across consecutive local calendar days without gaming.
- **UI requirements:** Add Edit Routine modal; Habits tab/section alongside Routines; 7-day completion dots; real Focus Timer link replacing static `"Active & On Track"` card.
- **Backend requirements:** Idempotent `RoutineLog` / `HabitLog` upsert for `(routineId, userLocalDate)`; server-side streak calculator accounting for user timezone.
- **Database requirements:** `routines`, `routine_logs`, `habits`, `habit_logs`.
- **APIs:** `CRUD /api/v1/routines`, `PUT /api/v1/routines/:id/logs/:date`, `CRUD /api/v1/habits`, `PUT /api/v1/habits/:id/logs/:date`.
- **Dependencies:** Phase 1.
- **Permissions:** Owner only.
- **Validation:** Valid `YYYY-MM-DD` date within reasonable window (not future).
- **Error handling:** Concurrent toggles idempotent via unique `(routine_id, completed_on_date)`.

#### 2.5 Study Sessions & Live Focus / Pomodoro Timer
- **Purpose:** Connect planned study blocks and live focus sessions directly to subject hours and weekly targets.
- **User workflow:** Student schedules a session or clicks `"Start Focus Timer"` (25/50m Pomodoro); on completion, hours automatically credit the linked Subject & Dashboard KPIs.
- **UI requirements:** Persistent mini Focus Timer bar in `DashboardLayout`; edit/delete session actions in `/study`; focus rating (1–5) prompt on completion.
- **Backend requirements:** Transactional session completion updating subject weekly rollup & user stats.
- **Database requirements:** `study_sessions`, `subjects`, optional linked `calendar_events`.
- **APIs:** `CRUD /api/v1/study-sessions`, `POST /api/v1/study-sessions/:id/complete`.
- **Dependencies:** 2.1.
- **Permissions:** Owner only.
- **Validation:** `ends_at > starts_at`, `duration_minutes` 5–720.
- **Error handling:** Persist timer state locally across route switches & sync completion once confirmed.

#### 2.6 Unified Dynamic Calendar & Deadlines Manager
- **Purpose:** Replace the hardcoded October 2026 `/calendar` and broken `RightPanel` date selection with a real, multi-month, timezone-aware calendar.
- **User workflow:** Navigating months `<` / `>` switches real months; clicking any day in `/calendar` or `RightPanel` filters agenda to that exact date; event indicators reflect real events, study sessions, deadlines, and task due dates; student can also export `.ics`.
- **UI requirements:** Month / Week / Day switcher in `/calendar`; full CRUD on `CalendarEvent` and `Deadline`; synchronize `RightPanel` `MonthlyCalendar` `selectedDate` with `"Today's Schedule"` & `"Add Schedule Event"`.
- **Backend requirements:** Range query aggregating `calendar_events`, `study_sessions`, `deadlines`, and `tasks(due_at)` + iCalendar `.ics` feed generator.
- **Database requirements:** `calendar_events`, `deadlines`.
- **APIs:** `GET /api/v1/calendar?from=...&to=...`, `CRUD /api/v1/calendar/events`, `CRUD /api/v1/deadlines`, `GET /api/v1/calendar/feed.ics`.
- **Dependencies:** 2.1, 2.2, 2.5.
- **Permissions:** Owner only (token-authenticated private `.ics` feed).
- **Validation:** Valid ISO timestamps, `ends_at > starts_at`, valid RRULE.
- **Error handling:** Clear empty states for days with no events.

#### 2.7 Persistent Rich Markdown Notes & Course Materials
- **Purpose:** Make `/notes` persistent, linked to subjects/projects, editable, and wire real file downloads into `LessonsTable` / Study Resources.
- **User workflow:** Student creates/edits Markdown notes linked to a Subject or Project, attaches lecture PDFs/slides via R2 presigned uploads, and downloads materials directly from Dashboard or `/study`.
- **UI requirements:** Upgrade `/notes` with split Markdown editor/preview (`react-markdown` + `rehype-sanitize`), Edit mode, Subject/Project filter, pin toggle, file attachment dropzone; wire `LessonsTable` Download button to real presigned attachment URLs.
- **Backend requirements:** `NotesService` + `AttachmentService` with presigned R2 URLs.
- **Database requirements:** `notes`, `attachments`.
- **APIs:** `CRUD /api/v1/notes`, `POST /api/v1/attachments`, `GET /api/v1/attachments/:id/download`.
- **Dependencies:** Phase 1 (R2 uploads), 2.1, 2.3.
- **Permissions:** Owner only; attachment download checks note/task ownership.
- **Validation:** Markdown sanitized on render; attachment MIME/size whitelist.
- **Error handling:** Upload failure retry state & clean rollback if S3 PUT fails.

#### 2.8 Live Dashboard Aggregation & Global Command Search (`⌘K`)
- **Purpose:** Replace all mock metrics (`StatsCard`, `Charts.tsx`, `WelcomeHero`, `LessonsTable`) and wire the disconnected `TopNavbar` / `AppSidebar` search bars.
- **User workflow:** Every widget on `/` reflects real user tasks, study hours, routines, and subjects; pressing `⌘K` or typing in `TopNavbar` searches tasks, notes, subjects, and projects with instant deep links.
- **UI requirements:** Wire `StatsCard` & `Charts.tsx` to live `/api/v1/dashboard/summary`; fix SVG `r=42` circumference math in `WeeklyProgressCard`; replace static Lagos weather card with **Next Class / Upcoming Exam Countdown** (plus optional opt-in weather); build unified `<CommandPalette>` replacing static `AppSidebar` search modal & dead `DashboardLayout` search state.
- **Backend requirements:** `DashboardSummaryService` + PostgreSQL FTS search endpoint (`pg_trgm`).
- **Database requirements:** Composite indexes + GIN FTS indexes.
- **APIs:** `GET /api/v1/dashboard/summary`, `GET /api/v1/search?q=...`.
- **Dependencies:** 2.1–2.7.
- **Permissions:** Scoped strictly to authenticated `user_id`.
- **Validation:** Query length 1–100 chars, sanitized FTS query.
- **Error handling:** Independent React Query loading skeletons per dashboard card so one slow widget doesn't block `/`.

### 5. Implementation Tasks
1. Add missing Phase 2 Prisma models (`semesters`, `subjects`, `assignments`, `projects`, `tasks`, `task_checklist_items`, `routines`, `routine_logs`, `habits`, `habit_logs`, `study_sessions`, `calendar_events`, `deadlines`, `notes`, `attachments`, `comments`) and migrate.
2. Implement Subjects, Semesters, and Assignments APIs + `/study` CRUD UI.
3. Implement Tasks APIs + update `/tasks` (`useSearchParams`, real dates, Task Drawer) + fix `AppSidebar` submenu links & dynamic badges.
4. Implement Projects APIs + `@dnd-kit` Kanban + dynamic project filter + Task Detail modal editing/deleting.
5. Implement Routines/Habits APIs + date-stamped streak calculator + `/routine` Edit UI.
6. Implement Study Sessions APIs + Pomodoro Focus bar + Subject weekly hour rollups.
7. Implement Calendar/Deadlines APIs + rebuild `/calendar` multi-month engine + fix `RightPanel` date filtering.
8. Implement Notes + Attachment APIs + upgrade `/notes` & `LessonsTable`.
9. Implement `/api/v1/dashboard/summary` + `/api/v1/search` + wire `StatsCard`, `Charts`, `WelcomeHero`, and `CommandPalette`.

### 6. Dependencies
Phase 1 complete.

### 7. Acceptance Criteria
- Zero static/mock arrays remain on `/`, `/tasks`, `/projects`, `/routine`, `/study`, `/calendar`, or `/notes`.
- Clicking any sidebar submenu (`Priority`, `Board`, `Inbox`, `Activity`, `Archive`) navigates to the matching filtered view.
- Completing a study session immediately increments subject weekly hours and dashboard study hours across reloads.
- Navigating calendar months to any month/year renders accurate weekdays and filters events by exact ISO date.

### 8. Testing Requirements
- **Unit:** Streak calculator edge cases (timezones, skipped days, duplicate toggles), Kanban position ordering, FTS query sanitizer.
- **Integration:** Full CRUD + IDOR checks (`403`/`404` for cross-user access) on all Phase 2 endpoints.
- **E2E (Playwright):** Subject → Task → Kanban move → Routine check → Study timer → Note + Attachment → Calendar event across full page reload.

### 9. Deliverables
Complete cloud-backed personal Academic & Productivity Core replacing every prototype mock/stub.

### 10. Completion Conditions
100% of Phase 2 acceptance criteria pass in CI; zero `localStorage` primary CRUD calls remain in `lib/storage.ts`.

### 11. Priority
- `2.1`, `2.2`, `2.3`, `2.4`, `2.6`, `2.8`: **P0** | `2.5`, `2.7`: **P1**

---

## Phase 3 — Project and Team Collaboration

### 1. Phase Objective
Transform personal project boards into multi-user collaborative workspaces with teams, role-based invitations, multi-assignee tasks, @mention discussions, shared notes/files, and milestones.

### 2. Why This Phase Is Necessary
With personal tasks and projects solid in Phase 2, Phase 3 delivers the *"Build together"* core differentiator for student hackathon teams, lab groups, and capstones before opening public social feeds.

### 3. Features
- **3.1 Teams & Reusable Squads Management**
- **3.2 Project Collaborator Invitations & RBAC Enforcement**
- **3.3 Multi-Assignee Kanban, @Mentions & Shared Activity Audit Log**
- **3.4 Shared Project Notes, Files & Milestone Checkpoints**
- **3.5 Collaboration Requests ("Looking for Teammates")**

### 4. Detailed Feature Breakdown

#### 3.1 Teams & Reusable Squads Management
- **Purpose:** Let students form recurring teams (e.g., hackathon squads or capstone teams) that share multiple projects.
- **User workflow:** Student creates a Team, adds members, and creates projects under that team.
- **UI requirements:** `/projects/teams` management view + team switcher when creating projects.
- **Backend requirements:** `TeamService` enforcing `owner`/`admin`/`member` rules.
- **Database requirements:** `teams`, `team_members`.
- **APIs:** `CRUD /api/v1/teams`, `POST/PATCH/DELETE /api/v1/teams/:id/members`.
- **Dependencies:** Phase 2 (`2.3`).
- **Permissions:** Team members read; `owner`/`admin` modify roster.
- **Validation:** Unique slug; preserve >= 1 team `owner`.
- **Error handling:** Block removing last owner (`400 Bad Request`).

#### 3.2 Project Collaborator Invitations & RBAC Enforcement
- **Purpose:** Enable secure multi-user access to project boards with granular roles (`owner`, `maintainer`, `collaborator`, `viewer`).
- **User workflow:** Owner invites teammate by `@username` or email → invitee receives notification/email → accepts → shared workspace unlocks immediately.
- **UI requirements:** Project Settings / Members modal; pending invites list with revoke/resend; invite accept/decline banner.
- **Backend requirements:** `ProjectMembershipService` enforcing role hierarchy on every task, comment, file, and project endpoint.
- **Database requirements:** `projects`, `project_members`.
- **APIs:** `POST /api/v1/projects/:id/invitations`, `POST /api/v1/invitations/:id/respond`, `PATCH/DELETE /api/v1/projects/:id/members/:userId`.
- **Dependencies:** 3.1 (optional team link), Phase 2 (`2.3`).
- **Permissions:** Only `owner`/`maintainer` invite; only `owner` promotes/demotes maintainers or deletes project; `viewer` is strictly read-only.
- **Validation:** Prevent duplicate pending invites; block inviting blocked users.
- **Error handling:** Clear `403` error UI if viewer attempts mutation or member is removed mid-session.

#### 3.3 Multi-Assignee Kanban, @Mentions & Activity Log
- **Purpose:** Turn `app/projects/page.tsx` into a true team board replacing hardcoded `Prashant`/`Sarah` avatars.
- **User workflow:** Assign one or more project members to a task; type `@username` in task comments to ping teammates; inspect who moved or updated cards.
- **UI requirements:** Assignee multi-select popover in Task Drawer; `@mention` autocomplete inside comment composer; Project Activity feed tab.
- **Backend requirements:** `TaskAssignee` management, `@mention` parser emitting `Notification` events, `ProjectActivityLog` recording card movements/assignments.
- **Database requirements:** `task_assignees`, `comments`, `project_activity_logs`.
- **APIs:** `PUT /api/v1/tasks/:id/assignees`, `POST /api/v1/tasks/:id/comments`, `GET /api/v1/projects/:id/activity`.
- **Dependencies:** 3.2.
- **Permissions:** `collaborator+` assigns tasks & comments; assignees must be accepted `ProjectMember`s.
- **Validation:** Reject assigning non-members (`400`).
- **Error handling:** Graceful fallback if mentioned user is no longer a member.

#### 3.4 Shared Project Notes, Files & Milestone Checkpoints
- **Purpose:** Keep architecture specs, meeting notes, uploaded deliverables, and project deadlines unified inside the workspace.
- **User workflow:** Team members share notes (`is_shared_with_project = true`), upload attachments to tasks/notes, and track shared `Deadline` milestones.
- **UI requirements:** Project workspace tabs: `Board`, `Milestones`, `Docs & Notes`, `Files`, `Members`, `Settings`.
- **Backend requirements:** Project-scoped queries across `notes`, `attachments`, and `deadlines`.
- **Database requirements:** `notes(project_id, is_shared_with_project)`, `attachments`, `deadlines(project_id)`.
- **APIs:** `GET /api/v1/projects/:id/notes`, `GET /api/v1/projects/:id/files`, `GET /api/v1/projects/:id/milestones`.
- **Dependencies:** 3.2, Phase 2 (`2.6`, `2.7`).
- **Permissions:** Accepted `ProjectMember`s (`viewer` read, `collaborator+` contribute).
- **Validation:** Inherited file MIME/size caps; share toggle controlled by note author/project owner.
- **Error handling:** Presigned URL expiry refresh on download click.

#### 3.5 Collaboration Requests ("Looking for Teammates")
- **Purpose:** Allow students to recruit teammates with specific skills for hackathons, research, or side projects.
- **User workflow:** Owner enables `looking_for_collaborators` and selects needed skill tags (`React`, `ML`, `PCB Design`) → peers browse open projects → submit join request with short pitch → owner accepts or declines.
- **UI requirements:** `"Open Collaborations"` toggle in Project Settings + `"Find Projects"` discovery tab + Join Request modal.
- **Backend requirements:** `CollaborationRequest` workflow converting accepted request directly into `ProjectMember`.
- **Database requirements:** `projects(looking_for_collaborators, open_roles_tags)`, `collaboration_requests`.
- **APIs:** `GET /api/v1/projects/discover`, `POST /api/v1/projects/:id/join-requests`, `POST /api/v1/join-requests/:id/respond`.
- **Dependencies:** 3.2.
- **Permissions:** Any eligible student (`public` or same `university` scope) can request to join; only `owner`/`maintainer` approves.
- **Validation:** Pitch <= 500 chars; one active request per user per project.
- **Error handling:** Prevent duplicate request if already a member (`409`).

### 5. Implementation Tasks
1. Add `teams`, `team_members`, `project_members`, `task_assignees`, `project_activity_logs`, `collaboration_requests` migrations.
2. Build `ProjectMembershipService` & strict RBAC policy helpers (`assertProjectRole`).
3. Implement Team & Project Invitation endpoints + Project Settings/Members UI.
4. Upgrade `/projects` into multi-project workspace (`/projects` index + `/projects/[id]` tabbed board/milestones/docs/files/members).
5. Wire multi-assignee picker, `@mention` comment parsing, and shared project docs/files.
6. Build `"Looking for Teammates"` listing & join-request workflow.

### 6. Dependencies
Phase 2 complete (`2.3`, `2.6`, `2.7`).

### 7. Acceptance Criteria
- User A creates a team project, invites User B as `collaborator` and User C as `viewer`: User B can move cards and comment, User C receives `403` on mutations, and uninvited User D receives `403`/`404`.
- Removing User B immediately revokes board, file, and note access.
- `@mention` triggers notification creation for the mentioned teammate.

### 8. Testing Requirements
- **Integration (Critical):** Exhaustive RBAC & IDOR test matrix across `owner`, `maintainer`, `collaborator`, `viewer`, `pending_invitee`, and `outsider`.
- **E2E (Playwright):** Two-browser context test: Owner invites Collaborator → Collaborator accepts → edits card → Owner sees updated board & activity log.

### 9. Deliverables
Full multi-user project & team collaboration workspaces with role-based security and teammate recruitment.

### 10. Completion Conditions
All RBAC integration and two-user E2E collaboration tests pass cleanly in CI.

### 11. Priority
- `3.2`, `3.3`: **P0** (for public collaboration release) | `3.1`, `3.4`, `3.5`: **P1**

---

## Phase 4 — Student Social Ecosystem

### 1. Phase Objective
Replace static `DUMMY_FRIENDS` and browser-local friend toggles with real student discovery, friend requests, asymmetric following, activity feeds, posts/reactions/comments, interest/course communities, and moderation tools.

### 2. Why This Phase Is Necessary
Once users have real identities (Phase 1), personal productivity (Phase 2), and project collaboration (Phase 3), connecting students across courses and interests turns Uni-Verse from a single-player or small-team utility into a vibrant campus network.

### 3. Features
- **4.1 Student Directory & Smart Peer Discovery**
- **4.2 Bidirectional Friendships, Asymmetric Following & Block/Privacy Controls**
- **4.3 Real Dynamic Friend Profiles (Replacing Static `DUMMY_FRIENDS`)**
- **4.4 Student Activity & Build Feed (Posts, Comments, Reactions)**
- **4.5 Interest, Skill & Course Communities + Moderation Tools**

### 4. Detailed Feature Breakdown

#### 4.1 Student Directory & Smart Peer Discovery
- **Purpose:** Help students find classmates, study partners, and builders by university, department, course, or skills.
- **User workflow:** Student visits `/community/discover` → filters by `Same University`, `Department`, `Course`, or `Skills` → views compatible student cards → sends friend request or follows.
- **UI requirements:** `/community/discover` searchable grid with filter chips; replaces `AddFriendsModal` static list with real search + sidebar quick-pin management.
- **Backend requirements:** Cursor-paginated discovery query respecting `StudentProfile.visibility` and exclusion of blocked users.
- **Database requirements:** `student_profiles`, `user_skills`, `friend_relationships` indexes.
- **APIs:** `GET /api/v1/students/discover?q=...&universityId=...&skill=...`.
- **Dependencies:** Phase 1 (`1.4`).
- **Permissions:** Authenticated users only; `private` profiles excluded from directory; `university` profiles visible only to same verified `university_id`.
- **Validation:** Limit page size <= 50; sanitize search terms.
- **Error handling:** Empty discovery suggestions fallback when filters are overly narrow.

#### 4.2 Bidirectional Friendships, Following & Privacy/Blocking
- **Purpose:** Provide explicit friend request/accept flows (for close accountability & sidebar tray), one-way following, and safety blocking.
- **User workflow:** Send friend request → recipient accepts/declines → accepted friends appear in sidebar `FriendsSection`; block action immediately hides profiles, posts, and messages.
- **UI requirements:** Friend requests tab/popover; `"Add Friend"` / `"Pending"` / `"Friends"` + `"Follow"` + `"Block"` menu on profiles.
- **Backend requirements:** `RelationshipService` enforcing state machine (`none -> pending -> accepted`, `blocked` overrides all edges).
- **Database requirements:** `friend_relationships`.
- **APIs:** `POST /api/v1/relationships/friend-request`, `POST /api/v1/relationships/:id/respond`, `POST /api/v1/relationships/follow`, `DELETE /api/v1/relationships/:targetUserId`, `POST /api/v1/relationships/block`.
- **Dependencies:** 4.1.
- **Permissions:** Authenticated user acts only as `requester` or `addressee`.
- **Validation:** Reject self-requests; rate limit friend requests to prevent spam.
- **Error handling:** Idempotent handling for simultaneous mutual requests (auto-accept).

#### 4.3 Real Dynamic Friend Profiles
- **Purpose:** Replace `generateStaticParams()` + `DUMMY_FRIENDS` on `/friends/[username]` with real database-backed student profiles honoring privacy controls.
- **User workflow:** Clicking a friend in sidebar opens `/u/[username]` (preserving `/friends/[username]` redirect) showing bio, skills, public projects, shared stats (if opted in), and recent public activity.
- **UI requirements:** Adapt existing `FriendProfileClient` components to dynamic data and conditional sections based on user's privacy flags (`showStudyStats`, `showScheduleToFriends`).
- **Backend requirements:** Privacy-filtered profile aggregator query.
- **Database requirements:** `student_profiles`, `projects`, `posts`, `user_preferences`, `friend_relationships`.
- **APIs:** `GET /api/v1/students/:username`.
- **Dependencies:** 4.2, Phase 3.
- **Permissions:** Enforced server-side before data leaves API (never rely on client hiding).
- **Validation:** Clean `404` for non-existent or blocked users.
- **Error handling:** Graceful `"This profile is private"` view for restricted profiles.

#### 4.4 Student Activity & Build Feed (Posts, Comments, Reactions)
- **Purpose:** Let students share project build logs, study milestones, questions, and wins with friends or communities.
- **User workflow:** Student writes a post (optionally attaching a project or achievement) → friends/community members view in `/community` feed, react (`like`, `celebrate`, `insightful`, `rocket`), and comment in threads.
- **UI requirements:** `/community` feed stream, post composer with visibility selector (`friends`, `university`, `public`, `community`), reaction bar, threaded comment drawer.
- **Backend requirements:** Cursor-paginated feed query combining accepted friends + followed users + joined communities; reaction toggle endpoint.
- **Database requirements:** `posts`, `comments`, `reactions`.
- **APIs:** `GET/POST /api/v1/feed`, `PATCH/DELETE /api/v1/posts/:id`, `POST/DELETE /api/v1/posts/:id/reactions`, `GET/POST /api/v1/posts/:id/comments`.
- **Dependencies:** 4.2.
- **Permissions:** Post visibility enforced on every read; edit/delete by author; delete/hide by moderator/admin.
- **Validation:** Markdown/text sanitization; body 1–5000 chars.
- **Error handling:** Rate limit post/comment bursts.

#### 4.5 Interest, Skill & Course Communities + Moderation
- **Purpose:** Create dedicated spaces for peer learning, study groups, and campus clubs with safety controls.
- **User workflow:** Student browses/creates communities (e.g., *ML Research Circle*), joins, posts study discussions, or reports abusive content to community moderators.
- **UI requirements:** `/community` directory + `/community/[slug]` community hub (Feed, Members, Study Resources, Moderator Queue); `"Report"` modal on posts/comments.
- **Backend requirements:** `CommunityService` & `ModerationService` (`CommunityModerator` mute/ban/hide actions + `ModerationReport` queue).
- **Database requirements:** `communities`, `community_members`, `moderation_reports`.
- **APIs:** `CRUD /api/v1/communities`, `POST/DELETE /api/v1/communities/:slug/membership`, `POST /api/v1/reports`, `GET/PATCH /api/v1/communities/:slug/moderation`.
- **Dependencies:** 4.4.
- **Permissions:** `university_only` communities enforce matching `university_id`; moderators act strictly within assigned community.
- **Validation:** Unique community slug; valid report reasons.
- **Error handling:** Prevent banned users from re-joining or posting (`403`).

### 5. Implementation Tasks
1. Add `friend_relationships`, `communities`, `community_members`, `posts`, `reactions`, `moderation_reports` migrations (note: reuse `comments` table).
2. Implement Discovery & Relationship services + replace `DUMMY_FRIENDS` / `friendsStorage.ts` in `FriendsSection`, `AddFriendsModal`, and `/friends/[username]` → `/u/[username]`.
3. Implement Feed, Post, Comment, and Reaction APIs + `/community` feed UI.
4. Implement Communities & Moderation Queue UI + Report workflow.

### 6. Dependencies
Phase 1 (`1.4`), Phase 3 (`3.2` for project links).

### 7. Acceptance Criteria
- Student A cannot view Student B's `friends_only` profile or posts until B accepts A's friend request.
- Blocking a user immediately hides them from discovery, feeds, profiles, and prevents new requests.
- Community moderators can hide flagged posts and mute abusive members inside their community, and receive `403` on communities they don't moderate.

### 8. Testing Requirements
- **Integration:** Relationship state machine, privacy visibility filters, moderation authorization boundaries.
- **E2E (Playwright):** Discover student → Send friend request → Accept in second session → Publish post → React & comment → Report & moderate.

### 9. Deliverables
Live peer network, dynamic profiles, social build feed, interest/course communities, and moderation tools.

### 10. Completion Conditions
`lib/data/friends.ts` dummy dependency completely retired from runtime UI; privacy & moderation test suites pass.

### 11. Priority
- `4.1`, `4.2`, `4.3`: **P1** | `4.4`, `4.5`: **P2**

---

## Phase 5 — Achievement & Portfolio System

### 1. Phase Objective
Give every student a structured, verifiable record of projects, hackathons, certifications, academic honors, and skills exposed via a clean, shareable public portfolio (`/u/[username]`).

### 2. Why This Phase Is Necessary
Uni-Verse's `README.md` highlights *"Achievement Showcase — share accomplishments, showcase projects, skills, and milestones"* as a core pillar. Placing Phase 5 after Projects (Phase 3) and Social Profiles (Phase 4) allows achievements to link directly to real shipped projects and peer verification!

### 3. Features
- **5.1 Achievements & Extracurricular Timeline**
- **5.2 Certifications & Evidence Attachments**
- **5.3 Skills Registry & Peer Endorsements**
- **5.4 Tiered Verification Workflow (Self / Peer / Institution)**
- **5.5 Public Shareable Portfolio (`/u/[username]`) & Resume/PDF Export**

### 4. Detailed Feature Breakdown

#### 5.1 Achievements & Extracurricular Timeline
- **Purpose:** Structured log for hackathon wins, competitions, publications, academic honors, and club leadership.
- **User workflow:** Student logs achievement, attaches linked Uni-Verse `Project` & evidence URL, marks featured items, and views chronological timeline.
- **UI requirements:** `/portfolio` management view + Achievement modal + chronological timeline widget.
- **Backend requirements:** `AchievementService` linking optional `project_id` and managing visibility (`public`/`friends`/`private`).
- **Database requirements:** `achievements`, `attachments`.
- **APIs:** `CRUD /api/v1/achievements`.
- **Dependencies:** Phase 3 (`Project`), Phase 4 (`StudentProfile`).
- **Permissions:** Owner writes; reads follow `visibility`.
- **Validation:** Valid dates, HTTPS URLs, verify ownership/membership of linked `project_id`.
- **Error handling:** Reject linking someone else's private project.

#### 5.2 Certifications & Evidence Attachments
- **Purpose:** Catalog verified courses, cloud/technical certs, and downloadable proof PDFs.
- **User workflow:** Student adds certification name, issuer, credential ID/URL, and optional certificate file.
- **UI requirements:** Certifications card grid in `/portfolio` with `"Verify Credential"` external link.
- **Backend requirements:** `CertificationService` + presigned R2 document upload.
- **Database requirements:** `certifications`, `attachments`.
- **APIs:** `CRUD /api/v1/certifications`.
- **Dependencies:** Phase 1 (R2).
- **Permissions:** Owner writes; reads follow `visibility`.
- **Validation:** `expiry_date >= issue_date`; HTTPS credential URLs.
- **Error handling:** Handle missing/expired external links safely (`rel="noopener noreferrer"`).

#### 5.3 Skills Registry & Peer Endorsements
- **Purpose:** Track technical/academic proficiency and allow collaborators/friends to endorse real skills.
- **User workflow:** Student selects skills + proficiency (`beginner`/`intermediate`/`advanced`) → project collaborators or accepted friends can endorse a skill once.
- **UI requirements:** Skill pills with proficiency badge + endorsement count + 1-click `"Endorse"` button for eligible peers.
- **Backend requirements:** `SkillService` preventing self-endorsement and duplicate endorsements (`SkillEndorsement` unique constraint).
- **Database requirements:** `skills`, `user_skills`, `skill_endorsements`.
- **APIs:** `GET /api/v1/skills`, `PUT /api/v1/me/skills`, `POST/DELETE /api/v1/students/:id/skills/:skillId/endorse`.
- **Dependencies:** Phase 4 (`FriendRelationship`), Phase 3 (`ProjectMember`).
- **Permissions:** Only accepted friends or shared-project teammates can endorse; users cannot endorse themselves.
- **Validation:** Max 30 skills per user.
- **Error handling:** Return `403` on self-endorsement or non-connected stranger attempt.

#### 5.4 Tiered Verification Workflow
- **Purpose:** Build trust in achievements without requiring every campus to integrate upfront.
- **User workflow:** When linking a shared `Project` to an achievement (e.g., Hackathon win), student requests peer verification from project teammates (or institutional verification from `UniversityAdmin`) → status upgrades from `self_reported` to `peer_verified` / `institution_verified`.
- **UI requirements:** Verification badge icons (`Self-Reported`, `Peer Verified`, `Institution Verified`) + `"Request Verification"` button + verification approval inbox.
- **Backend requirements:** `VerificationService` confirming verifier is a distinct `ProjectMember` (for `peer_verified`) or `UniversityAdmin` of same `university_id` (for `institution_verified`).
- **Database requirements:** `achievements(verification_status, verified_by_user_id)`, `notifications`.
- **APIs:** `POST /api/v1/achievements/:id/verification-request`, `POST /api/v1/achievements/:id/verify`.
- **Dependencies:** 5.1, Phase 3.
- **Permissions:** Author cannot verify own achievement.
- **Validation:** Verifier eligibility check on project/university membership.
- **Error handling:** Automatically revert `peer_verified` if linked project is altered or unlinked.

#### 5.5 Public Shareable Portfolio (`/u/[username]`) & Resume Export
- **Purpose:** Provide a clean, SEO-ready public showcase link suitable for resumes, LinkedIn, and internship applications, plus printable PDF/JSON export.
- **User workflow:** Student toggles `"Enable Public Portfolio"` → copies `uni-verse.app/u/username` → unauthenticated visitors or recruiters view curated bio, verified skills, public projects, certifications, and achievements → student can export formatted Resume PDF.
- **UI requirements:** Dedicated distraction-free public layout on `/u/[username]` (outside private `DashboardLayout` sidebar when guest) + `"Share Portfolio"` copy-link / QR modal + Print/PDF resume stylesheet.
- **Backend requirements:** SSR public query returning ONLY items where `visibility = 'public'` AND `portfolio_enabled = true`.
- **Database requirements:** `student_profiles`, `achievements`, `certifications`, `projects`, `user_skills`.
- **APIs:** `GET /api/v1/portfolio/:username` (public), `GET /api/v1/me/portfolio/export`.
- **Dependencies:** 5.1–5.4.
- **Permissions:** Public read ONLY if `portfolio_enabled = true`; strictly strips private tasks, grades, email, routines, and study hours.
- **Validation:** Enforce strict DTO serializer whitelisting public fields only.
- **Error handling:** Return `404` when `portfolio_enabled = false` (do not leak private profile existence).

### 5. Implementation Tasks
1. Add `achievements`, `certifications`, `skill_endorsements` migrations.
2. Implement Achievement, Certification, Skill Endorsement, and Verification backend services.
3. Build `/portfolio` management dashboard + modals + file upload links.
4. Build SSR public portfolio page `/u/[username]` with strict public DTO whitelist and print-to-PDF resume view.
5. Add `"Share to Community Feed"` one-click bridge from new Achievements (connecting Phase 4 & Phase 5).

### 6. Dependencies
Phase 3 (`3.2`) and Phase 4 (`4.2`, `4.3`).

### 7. Acceptance Criteria
- Unauthenticated visitor opening `/u/[username]` sees ONLY public portfolio fields (zero leakage of email, tasks, grades, or routines) and gets `404` if portfolio is disabled.
- Project teammate can verify a shared hackathon achievement; non-teammate receives `403`.
- Clicking `"Share Achievement"` posts a formatted achievement card to the student's feed.

### 8. Testing Requirements
- **Integration:** Public DTO field-leakage tests, self-verification block (`403`), endorsement duplicate check.
- **E2E (Playwright):** Log achievement linked to project → Teammate verifies → Toggle public portfolio → Open `/u/[username]` in logged-out incognito context.

### 9. Deliverables
Achievement & Certification manager, Skill endorsements, Verification badges, Public `/u/[username]` portfolio, and Resume PDF export.

### 10. Completion Conditions
Public portfolio audit confirms zero private field exposure across SSR HTML and API JSON payloads.

### 11. Priority
- `5.1`, `5.2`, `5.5`: **P1** | `5.3`, `5.4`: **P2**

---

## Phase 6 — AI-Powered Student Assistant

### 1. Phase Objective
Deliver all 14 grounded AI & intelligent-planning capabilities defined in `03-Complete-Feature-Map.md`, keeping deterministic algorithms local/fast and LLM workflows transparent, cost-bounded, and strictly human-in-the-loop.

### 2. Why This Phase Is Necessary
AI is only truly valuable once real academic, productivity, notes, and project data exist in PostgreSQL (Phases 2–3). Building AI earlier would operate on empty or mock data; building it now grounds every recommendation in actual student context.

### 3. Features
- **6.1 Deterministic Intelligence Engine (Prioritization, Free-Slot Scheduling, Deadline Risk, Learning Insights)**
- **6.2 `pgvector` Semantic Indexing & Natural-Language Personal Search**
- **6.3 Conversational AI Drawer (`⌘J`) with Scoped Read & Human-in-the-Loop Proposals**
- **6.4 AI Study Plan, Task Breakdown & Project Sprint Planner**
- **6.5 Ethical Exam Prep (Flashcards/Quizzes) & Socratic Assignment Tutor**
- **6.6 AI Privacy Controls, Token Quotas & Telemetry**

### 4. Detailed Feature Breakdown

#### 6.1 Deterministic Intelligence Engine (Zero-LLM Core)
- **Purpose:** Solve urgency ranking, open calendar slot discovery, deadline collision risk alerts, and learning pattern stats without LLM latency or data leakage.
- **User workflow:** Dashboard & Study Planner highlight `"High Deadline Risk: 3 exams/deliverables overlap Oct 18–20"` and `"Best focus window: 9–11 AM"`; Task Inbox displays `"Smart Focus Order"`.
- **UI requirements:** Risk Alert banner on Dashboard & Calendar; `"Smart Sort"` toggle in `/tasks`; `"Auto-suggest slots"` inside Study Session modal.
- **Backend requirements:** Pure TypeScript/SQL algorithms (`PrioritizationScorer`, `FreeSlotIntervalSolver`, `DeadlineRiskAnalyzer`, `LearningPatternAnalyzer`) scheduled daily & on-demand.
- **Database requirements:** Reads `tasks`, `deadlines`, `calendar_events`, `study_sessions`; writes `ai_recommendations`.
- **APIs:** `GET /api/v1/insights/risks`, `GET /api/v1/insights/priorities`, `POST /api/v1/study-sessions/suggest-slots`.
- **Dependencies:** Phase 2 (`2.1`, `2.2`, `2.5`, `2.6`).
- **Permissions:** Strictly own `user_id`.
- **Validation:** Handle zero-history new users gracefully (no bogus insights before >= 5 logged sessions).
- **Error handling:** Fallback default prioritization if estimated duration is missing.

#### 6.2 `pgvector` Semantic Indexing & Natural-Language Personal Search
- **Purpose:** Enable natural-language search across personal notes, tasks, projects, and syllabus topics (*"Find my notes on Bode plot stability"*).
- **User workflow:** Student toggles `"AI Semantic Search"` in `⌘K` Command Palette or asks the AI Assistant to find past notes.
- **UI requirements:** Unified results with snippet highlights & source type badges in `⌘K`.
- **Backend requirements:** Background job generating embeddings on `Note` create/update; hybrid query combining PostgreSQL FTS + `pgvector` cosine distance.
- **Database requirements:** `notes(embedding vector(1536))` + HNSW index.
- **APIs:** `GET /api/v1/search/semantic?q=...`.
- **Dependencies:** Phase 2 (`2.7`), `pgvector` extension enabled.
- **Permissions:** `WHERE user_id = ctx.userId` (or shared project notes) enforced in SQL *before* top-K ranking.
- **Validation:** Query 2–300 chars.
- **Error handling:** Degrade seamlessly to PostgreSQL keyword FTS if embedding API is unavailable.

#### 6.3 Conversational AI Drawer with Human-in-the-Loop Proposals
- **Purpose:** Provide a natural-language assistant drawer accessible from any page (`⌘J`).
- **User workflow:** Student asks questions or requests actions → assistant streams answer + structured interactive preview cards (checkboxes for proposed tasks/sessions) → student confirms `"Apply Selected"`.
- **UI requirements:** Slide-over AI Drawer (`AIConversation` history sidebar, streaming Markdown, proposal preview cards with individual toggle & edit before confirm).
- **Backend requirements:** Vercel AI SDK (`streamText`) + read-only scoped tools (`getUpcomingDeadlines`, `getCalendarSlots`, `searchNotes`) + structured proposal emitter (`AIRecommendation`).
- **Database requirements:** `ai_conversations`, `ai_messages`, `ai_recommendations`.
- **APIs:** `GET/POST /api/v1/ai/conversations`, `POST /api/v1/ai/chat` (SSE), `POST /api/v1/ai/recommendations/:id/apply`, `POST /api/v1/ai/recommendations/:id/dismiss`.
- **Dependencies:** 6.1, 6.2.
- **Permissions:** Owner only; respects `UserPreference.ai_assistant_enabled`.
- **Validation:** Strict Zod schema checks on tool outputs & before committing any approved proposal.
- **Error handling:** Clear fallback message on LLM timeout or quota exhaustion (`429`).

#### 6.4 AI Study Plan, Task Breakdown & Project Sprint Planner
- **Purpose:** Turn vague goals, upcoming exams, or new project specs into structured, realistic action plans.
- **User workflow:** Click `"Break Down Task"` in Task Drawer → generates 4–8 subtasks; click `"Generate Exam Study Plan"` in `/study` → creates multi-week session schedule; click `"AI Project Kickstart"` in `/projects` → proposes milestones & initial Kanban cards.
- **UI requirements:** Inline AI action buttons inside Task Drawer, `/study`, and `/projects` opening editable preview modals.
- **Backend requirements:** Structured JSON generation (`generateObject` + Zod) bounded by user's open calendar slots from `FreeSlotIntervalSolver`.
- **Database requirements:** `ai_recommendations` → commits to `task_checklist_items`, `study_sessions`, `tasks`.
- **APIs:** `POST /api/v1/ai/tasks/:id/breakdown`, `POST /api/v1/ai/study-plan`, `POST /api/v1/ai/projects/:id/plan`.
- **Dependencies:** 6.1, 6.3, Phase 3.
- **Permissions:** Task/Project write role (`owner` or `collaborator`).
- **Validation:** Cap generated subtasks/cards per request (`<= 15`) to prevent spam.
- **Error handling:** Retry once on malformed model JSON before returning clean error.

#### 6.5 Ethical Exam Prep & Socratic Assignment Tutor
- **Purpose:** Help students learn actively from their own notes (flashcards, practice quizzes, conceptual hints) while enforcing academic integrity guardrails.
- **User workflow:** Student selects a Note or Subject → clicks `"Generate Practice Quiz"` or `"Study Tutor"` → answers active-recall questions and receives targeted feedback grounded in their notes.
- **UI requirements:** Interactive Flashcard / Quiz mode inside `/notes` and `/study`.
- **Backend requirements:** RAG chunking of user's selected notes + system prompt prohibiting verbatim ghostwriting of graded submissions.
- **Database requirements:** `notes`, `ai_recommendations` (saved study deck).
- **APIs:** `POST /api/v1/ai/notes/:id/quiz`, `POST /api/v1/ai/tutor`.
- **Dependencies:** 6.2, 6.3.
- **Permissions:** Strictly owner's notes (or explicitly public community notes).
- **Validation:** Verify note access before RAG retrieval.
- **Error handling:** Inform student clearly if note has insufficient text to generate questions.

#### 6.6 AI Privacy Controls, Token Quotas & Telemetry
- **Purpose:** Protect student privacy, prevent prompt injection, and control LLM spend.
- **User workflow:** Student can disable AI features or exclude specific context (e.g., notes) in `/settings`, and see daily AI usage meter.
- **UI requirements:** AI Privacy & Usage section in `/settings` (activating `Sparkles` icon unused in `app/settings/page.tsx:15`).
- **Backend requirements:** PII redaction filter (strips email/phone/tokens), prompt-injection delimiters around untrusted note text, Redis daily token/request rate limiter, `AIUsageLog`.
- **Database requirements:** `user_preferences(ai_assistant_enabled, ai_context_opt_in)`, `ai_usage_logs`.
- **APIs:** `GET /api/v1/me/ai-usage`, `PATCH /api/v1/me/preferences`.
- **Dependencies:** 6.3.
- **Permissions:** Owner only; admin views anonymized aggregate spend only.
- **Validation:** Hard token cap per turn & daily quota (`429` with reset timestamp).
- **Error handling:** Graceful degradation to deterministic insights (6.1) when AI is disabled or quota is reached.

### 5. Implementation Tasks
1. Build deterministic `PrioritizationScorer`, `FreeSlotIntervalSolver`, `DeadlineRiskAnalyzer`, and unit test thoroughly.
2. Enable `pgvector` extension, add `embedding` column + HNSW index to `notes`, and create async indexing job.
3. Install `ai` (Vercel AI SDK) + provider adapter; implement PII scrubber, quota limiter, and `ai_conversations` / `ai_recommendations` migrations.
4. Build SSE chat endpoint, read-only scoped tools, and batch recommendation commit endpoints.
5. Build AI Drawer (`⌘J`), inline `"Break Down Task"`, `"Generate Study Plan"`, `"Project Kickstart"`, and Flashcard Quiz UI.
6. Add AI Privacy & Quota controls in `/settings`.

### 6. Dependencies
Phase 2 (`2.1`–`2.8`), Phase 3 (`3.2` for project planning).

### 7. Acceptance Criteria
- AI assistant NEVER mutates tasks, study sessions, or Kanban boards without explicit user approval click.
- Deterministic free-slot scheduler never proposes a session overlapping an existing `CalendarEvent`.
- Disabling `ai_assistant_enabled` in `/settings` disables external LLM calls while keeping local deterministic deadline warnings active.
- Semantic search returns ONLY notes belonging to the authenticated user (or shared project).

### 8. Testing Requirements
- **Unit:** Free-slot solver interval math, risk analyzer thresholds, PII redactor, prompt-injection sanitization.
- **Integration:** Mock LLM provider tests verifying Zod structured output validation, cross-user RAG isolation (`WHERE user_id = ?`), and quota `429` enforcement.
- **E2E (Playwright):** Trigger Task Breakdown → preview subtasks → approve → verify subtasks persist in DB.

### 9. Deliverables
Deterministic intelligence engine, `pgvector` personal search, streaming AI drawer, study/project planners, flashcard quizzer, and privacy/quota guardrails.

### 10. Completion Conditions
All unit, mock-LLM integration, cross-user isolation, and E2E approval tests pass.

### 11. Priority
- `6.1`, `6.3`, `6.4`, `6.6`: **P2** (high-impact differentiator) | `6.2`, `6.5`: **P2/P3**

---

## Phase 7 — Communication & Notifications

### 1. Phase Objective
Replace the local-only `MessageModal` demo chat and the two duplicate static notification bells (`AppSidebar` & `TopNavbar`) with real-time persistent messaging (1:1 DMs + project team channels) and an event-driven notification/reminder system.

### 2. Why This Phase Is Necessary
By Phase 7, teams collaborate on projects (Phase 3), friends connect (Phase 4), and AI/deadlines generate alerts (Phases 2 & 6). Unifying real-time chat and smart notifications closes the communication loop so students don't fall back to external Discord/WhatsApp groups.

### 3. Features
- **7.1 Real-Time 1:1 Direct Messaging & Inbox (`/messages`)**
- **7.2 Project Team Chat Channels**
- **7.3 Online Presence & Typing Indicators (Redis)**
- **7.4 Unified Event-Driven Notification Center (Replacing Duplicate Bells)**
- **7.5 Scheduled Deadline Reminders & Email Notification Digests**

### 4. Detailed Feature Breakdown

#### 7.1 Real-Time 1:1 Direct Messaging & Inbox (`/messages`)
- **Purpose:** Replace browser-local `dayflow_chat_*` with genuine cross-user persistent messaging.
- **User workflow:** Click `"Message"` on any friend profile or open `/messages` → view conversation list, unread badges, send text/attachments in real time.
- **UI requirements:** Dedicated `/messages` split inbox view + upgraded `MessageModal` quick-reply popup; message read receipts & delete/edit own message.
- **Backend requirements:** `MessagingService` verifying friendship/shared-project/DM privacy settings & block-list before delivery; persists `Message` then publishes via Ably/Pusher.
- **Database requirements:** `messages`, `attachments`.
- **APIs:** `GET /api/v1/conversations`, `GET/POST /api/v1/conversations/:peerId/messages`, `PATCH /api/v1/messages/:id/read`, `POST /api/v1/realtime/auth`.
- **Dependencies:** Phase 1, Phase 4 (`4.2`).
- **Permissions:** Only `sender_id` and `recipient_id`; blocked users receive `403`.
- **Validation:** Message 1–4000 chars or attachment; rate limit message bursts.
- **Error handling:** Optimistic pending indicator + `"Retry"` button on offline/network drop.

#### 7.2 Project Team Chat Channels
- **Purpose:** Give every multi-user project a built-in real-time discussion channel next to its Kanban board.
- **User workflow:** Inside `/projects/[id]`, open `Chat` tab/drawer to discuss tasks, share files, and link `#taskNumber` cards.
- **UI requirements:** Project `Chat` panel supporting `#task` reference previews & file uploads.
- **Backend requirements:** Project channel auth (`ProjectMember` check) + realtime broadcast to `private-project-{id}`.
- **Database requirements:** `messages(project_id)`.
- **APIs:** `GET/POST /api/v1/projects/:id/messages`.
- **Dependencies:** 7.1, Phase 3 (`3.2`).
- **Permissions:** Accepted `ProjectMember`s (`viewer` read-only, `collaborator+` send).
- **Validation:** Verify project membership on channel auth & every POST.
- **Error handling:** Unsubscribe WebSocket channel immediately on project removal.

#### 7.3 Online Presence & Typing Indicators
- **Purpose:** Bring `FriendAvatar`'s green online dot (`FriendAvatar.tsx:70-77`) to life accurately.
- **User workflow:** See live online/offline status of accepted friends and typing indicators in open chats (unless user hides online status in privacy settings).
- **UI requirements:** Live dot updates in `FriendsSection`, `/messages`, and profiles.
- **Backend requirements:** Redis TTL heartbeats (`presence:<userId>`, 60s TTL) + realtime presence channels + opt-out check.
- **Database requirements:** Optional `users.last_active_at` periodic flush (no per-second DB writes!).
- **APIs:** `POST /api/v1/presence/heartbeat`.
- **Dependencies:** 7.1.
- **Permissions:** Online visibility restricted to accepted friends/project teammates when `show_online_status = true`.
- **Validation:** Heartbeat debounced client-side (`>= 30s`).
- **Error handling:** Gracefully treat expired Redis keys as offline.

#### 7.4 Unified Event-Driven Notification Center
- **Purpose:** Consolidate the two conflicting hardcoded bells (`AppSidebar.tsx:94` & `TopNavbar.tsx:87`) into a single real-time inbox.
- **User workflow:** Navbar bell displays accurate unread badge; clicking opens live notification feed (task assignments, mentions, project invites, friend requests, verified achievements, deadline warnings) with `"Mark read"` and `"Mark all read"`.
- **UI requirements:** Single Notification Popover in `TopNavbar` (remove redundant bell from `AppSidebar` top icons) + `/notifications` full history view.
- **Backend requirements:** `NotificationService` subscribed to internal domain events, writing PostgreSQL rows and pushing to `private-user-{id}`.
- **Database requirements:** `notifications`.
- **APIs:** `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `POST /api/v1/notifications/read-all`.
- **Dependencies:** Phases 2, 3, 4, 5.
- **Permissions:** Strictly recipient `user_id`.
- **Validation:** Whitelist relative `target_url` paths (`/tasks`, `/projects/...`) to prevent open redirects.
- **Error handling:** Deduplicate burst notifications (e.g., rapid edits to same task).

#### 7.5 Scheduled Deadline Reminders & Email Notification Preferences
- **Purpose:** Ensure students never miss exams, assignments, or invites even when the browser tab is closed.
- **User workflow:** Student configures per-category preferences (in-app vs email, quiet hours, 24h/2h reminders) in `/settings` → background scheduler dispatches timely reminders & optional daily/weekly digests via Resend.
- **UI requirements:** Notification Preferences matrix in `/settings` (activating unused `Bell` icon in `app/settings/page.tsx:10`).
- **Backend requirements:** Inngest/BullMQ recurring job scanning upcoming `deadlines`, `study_sessions`, and `assignments` across user timezones + Resend email templates + idempotency key (`reminder:<entityId>:<offset>`) preventing duplicate sends.
- **Database requirements:** `user_preferences(notification_settings_json)`, `notification_dispatch_logs`.
- **APIs:** `PATCH /api/v1/me/preferences/notifications`.
- **Dependencies:** 7.4.
- **Permissions:** Owner preferences only; unsubscribe links work via signed one-click token.
- **Validation:** Quiet-hours window & timezone validated.
- **Error handling:** Exponential backoff on email provider errors; dead-letter logging.

### 5. Implementation Tasks
1. Provision Ably/Pusher realtime broker & implement `/api/v1/realtime/auth` signed channel endpoint.
2. Add `messages`, `notifications`, `notification_dispatch_logs` migrations.
3. Build `/messages` inbox, replace `MessageModal` local storage with real API + WS subscription, and add Project Chat tab.
4. Implement Redis presence heartbeats & wire `FriendAvatar` live status.
5. Remove duplicate bell modal in `AppSidebar`, wire `TopNavbar` bell to `/api/v1/notifications` + realtime updates.
6. Implement scheduled reminder scanner job + React Email templates via Resend + `/settings` Notification Preferences tab.

### 6. Dependencies
Phase 1, Phase 3 (`3.2`), Phase 4 (`4.2`).

### 7. Acceptance Criteria
- Message sent by Student A appears in Student B's open browser in `< 500ms` and persists on reload.
- Blocked users cannot send messages or subscribe to each other's presence.
- Only one unified notification center exists in the UI, updating unread counts live on task assignment, @mention, or friend request.
- Scheduled reminder cron sends exactly one notification per deadline offset (no duplicates on job retry).

### 8. Testing Requirements
- **Integration:** Channel auth denial for non-members/blocked users, notification idempotency keys, unread counter accuracy.
- **E2E (Playwright):** Dual-browser real-time DM exchange + live notification delivery & click-through navigation.

### 9. Deliverables
Real-time DMs, project team channels, live presence, unified notification inbox, and scheduled email/in-app reminders.

### 10. Completion Conditions
`lib/friendsStorage.ts` completely retired; dual-browser E2E messaging & notification tests pass.

### 11. Priority
- `7.1`, `7.4`: **P1** | `7.2`, `7.3`, `7.5`: **P2**

---

## Phase 8 — Advanced Analytics & Personalization

### 1. Phase Objective
Turn `/analytics` into a genuinely dynamic, interactive analytics suite (replacing all static numbers from `app/analytics/page.tsx`) and deliver deep dashboard, theme, goal, and accessibility customization.

### 2. Why This Phase Is Necessary
Rich historical study sessions, tasks, routines, and focus logs accumulated across Phases 2–7 now power meaningful long-horizon trend analytics and tailored workspace ergonomics.

### 3. Features
- **8.1 Dynamic Multi-Range Productivity & Academic Analytics (`/analytics`)**
- **8.2 Custom Productivity Goals & Target Tracking**
- **8.3 Personalized Dashboard Layout & Widget Customization**
- **8.4 Theme System (Lavender Light, Midnight Dark, High Contrast) & Accessibility Settings**

### 4. Detailed Feature Breakdown

#### 8.1 Dynamic Multi-Range Analytics (`/analytics`)
- **Purpose:** Make the `7d` / `30d` / `This Month` / `Semester` selector in `/analytics` drive real SQL aggregations over tasks, study hours, routines, and subject distribution.
- **User workflow:** Student switches date ranges or filters by subject → all KPI cards, velocity curves, subject bar charts, habit heatmaps, and retention tips update dynamically; export CSV/JSON report.
- **UI requirements:** Interactive date range & semester picker, Recharts visualizations with empty/low-data states, 365-day habit consistency heatmap, CSV report export.
- **Backend requirements:** `AnalyticsService` using optimized PostgreSQL `date_trunc` aggregations + Redis short-TTL caching.
- **Database requirements:** Reads `tasks`, `study_sessions`, `routine_logs`, `habit_logs`, `subjects`, `assignments`.
- **APIs:** `GET /api/v1/analytics/overview?range=7d|30d|90d|semester`, `GET /api/v1/analytics/export.csv`.
- **Dependencies:** Phase 2 (`2.1`–`2.5`).
- **Permissions:** Owner only.
- **Validation:** Valid range enum or bounded custom `[from, to]` (`<= 365` days).
- **Error handling:** Handle zero-activity ranges with informative zero-states (avoid `NaN%` division).

#### 8.2 Custom Productivity Goals & Target Tracking
- **Purpose:** Replace hardcoded targets (`25h` weekly study, `40` problem sets in `analytics/page.tsx:260-275`) with user-defined weekly/semester goals.
- **User workflow:** Student creates custom goals (e.g., `"Study 22h/week"`, `"Complete 80% habits"`, `"Target GPA 3.8"`) and tracks live progress bars.
- **UI requirements:** Goal editor in `/analytics` and `/settings` feeding Dashboard `WeeklyProgressCard` (fixing static `78%`).
- **Backend requirements:** `GoalService` evaluating progress against live queries.
- **Database requirements:** `user_goals` (or structured array in `user_preferences` / dedicated table).
- **APIs:** `CRUD /api/v1/goals`.
- **Dependencies:** 8.1.
- **Permissions:** Owner only.
- **Validation:** Positive numeric targets.
- **Error handling:** Safe handling if target is updated mid-week.

#### 8.3 Personalized Dashboard Layout & Widget Customization
- **Purpose:** Let students show/hide/reorder dashboard cards (`StatsCard`, `Charts`, `ClassCards`, `LessonsTable`, `DeadlineRisk`) and choose default landing route (`/`, `/tasks`, `/projects`, `/study`).
- **User workflow:** Click `"Customize Dashboard"` → toggle or reorder widgets → persists across devices.
- **UI requirements:** Customization drawer on `/` + persistence in `user_preferences.dashboard_layout_json`.
- **Backend requirements:** Zod-validated layout preference endpoint.
- **Database requirements:** `user_preferences`.
- **APIs:** `PATCH /api/v1/me/preferences`.
- **Dependencies:** Phase 2 (`2.8`).
- **Permissions:** Owner only.
- **Validation:** Whitelist valid widget IDs in Zod.
- **Error handling:** Reset to default widget layout button if config drifts.

#### 8.4 Theme System & Accessibility Settings
- **Purpose:** Implement real theme switching (activating unused `Palette` icon in `app/settings/page.tsx:11`) and WCAG accessibility controls (`reduced_motion`, font size scaling, high-contrast mode).
- **User workflow:** Switch between `Uni-Verse Lavender (Light)`, `Midnight Scholar (Dark)`, and `System` in `/settings` or quick menu; toggle `Reduced Motion` (respected by Framer Motion `<MotionConfig>`).
- **UI requirements:** Semantic CSS variable themes in `app/globals.css` + `tailwind.config.js` dark tokens + `<MotionConfig reducedMotion="user">`.
- **Backend requirements:** Persist in `user_preferences.theme` & `reduced_motion` + cookie/script pre-hydration to prevent FOUC (flash of unstyled content).
- **Database requirements:** `user_preferences`.
- **APIs:** `PATCH /api/v1/me/preferences`.
- **Dependencies:** Phase 1.
- **Permissions:** Owner only.
- **Validation:** Enum theme validation.
- **Error handling:** Safe system fallback on SSR.

### 5. Implementation Tasks
1. Implement `AnalyticsService` SQL aggregations & CSV export endpoint.
2. Rewrite `app/analytics/page.tsx` and `Charts.tsx` (`WeeklyProgressCard`) to consume real API data across all date ranges.
3. Implement Custom Goals CRUD & UI.
4. Build Dashboard widget customization drawer backed by `user_preferences.dashboard_layout_json`.
5. Implement CSS variable theming (Light/Dark/High-Contrast) + FOUC-free theme script + Framer Motion `<MotionConfig>`.

### 6. Dependencies
Phase 2 (`2.1`–`2.8`), Phase 6 (`6.1` for optional insights).

### 7. Acceptance Criteria
- Switching `/analytics` between `Last 7 Days`, `Last 30 Days`, and `This Month` updates every KPI, chart, and subject bar based on real PostgreSQL records.
- Zero `NaN` or division-by-zero errors for brand-new accounts with 0 sessions/tasks.
- Dark theme & Reduced Motion persist across reloads with zero contrast regressions or FOUC.

### 8. Testing Requirements
- **Unit:** Analytics aggregation edge cases (zero records, leap years, timezone day rollovers).
- **Integration:** Multi-range SQL aggregation tests against seeded DB fixtures.
- **UI/Accessibility:** Automated `axe-core` contrast & keyboard tests across both Light and Dark themes.

### 9. Deliverables
Data-driven `/analytics`, custom goals, customizable dashboard layout, dark/light themes, and accessibility controls.

### 10. Completion Conditions
Zero static mock arrays left in `app/analytics/page.tsx` or `components/dashboard/Charts.tsx`; accessibility audits pass on all themes.

### 11. Priority
- `8.1`, `8.4`: **P2** | `8.2`, `8.3`: **P3**

---

## Phase 9 — Security, Optimization, Compliance & Production Release

### 1. Phase Objective
Execute end-to-end security hardening, GDPR/privacy compliance (data export & account deletion), performance optimization, accessibility certification, observability, disaster-recovery validation, and production deployment.

### 2. Why This Phase Is Necessary
Even with solid per-phase tests, a multi-tenant student platform handling private academic data, files, real-time messages, and AI prompts must undergo holistic cross-system penetration, load, backup-restore, and compliance verification before general public launch.

### 3. Features
- **9.1 Full Security Audit, CSP Headers, Malware Scanning & Abuse Controls**
- **9.2 Privacy Compliance: Full Data Export (`.zip`) & Verified Account Deletion**
- **9.3 Performance Optimization, Bundle Splitting & Caching Tuning**
- **9.4 Production Observability, Alerting & Disaster Recovery Drills**
- **9.5 WCAG 2.1 AA Accessibility Audit & Full E2E Regression Gate**
- **9.6 Production Deployment, Staging Promotion & Institutional Admin Beta**

### 4. Detailed Feature Breakdown

#### 9.1 Security Audit, CSP, Malware Scanning & Abuse Controls
- **Purpose:** Harden headers, uploads, rate limits, and run full IDOR/XSS verification across all endpoints.
- **User workflow:** Invisible protection; abusive upload or automated brute-force is blocked safely.
- **UI requirements:** Friendly error messages on upload quarantine or rate-limit triggers.
- **Backend requirements:** Strict CSP (`Content-Security-Policy`), HSTS, `X-Frame-Options`, `Content-Disposition: attachment` on R2 downloads, asynchronous attachment malware scanning webhook, Turnstile verification on anomalous signup spikes, `gitleaks` + `npm audit` CI gate.
- **Database requirements:** `audit_logs`, `attachments(scan_status)`.
- **APIs:** Middleware security headers + admin audit read endpoints.
- **Dependencies:** All Phases 1–8.
- **Permissions:** Only `platform_admin` inspects `audit_logs`.
- **Validation:** Automated IDOR & XSS suite across every API route.
- **Error handling:** Standardized safe error responses (zero stack traces in production).

#### 9.2 Full Data Export & Verified Account Deletion
- **Purpose:** Empower students with full data ownership (GDPR Art. 17 & Art. 20 alignment).
- **User workflow:** In `/settings`, student clicks `"Export All My Data"` → receives downloadable `.zip` (JSON + Markdown notes + `.ics`); or clicks `"Delete Account"` → re-authenticates → account enters 14-day cancelable deletion grace period (or immediate purge option) → async worker deletes private data & R2 objects.
- **UI requirements:** Privacy & Data Portability card in `/settings` (activating unused `Shield` icon in `app/settings/page.tsx:12`).
- **Backend requirements:** Background export bundler job + background account purge/anonymization job revoking all sessions and deleting S3/R2 files.
- **Database requirements:** `users(status, deletion_scheduled_at)`, `data_export_jobs`.
- **APIs:** `POST /api/v1/me/export`, `GET /api/v1/me/export/:jobId`, `POST /api/v1/me/delete-request`, `POST /api/v1/me/delete-cancel`.
- **Dependencies:** Phases 1–7.
- **Permissions:** Strictly authenticated owner after fresh re-authentication (`<= 10m` old password/OAuth verification).
- **Validation:** Confirm username/password before scheduling deletion.
- **Error handling:** Idempotent deletion worker handles partially missing S3 keys gracefully.

#### 9.3 Performance Optimization & Caching Tuning
- **Purpose:** Meet production Web Vitals (`LCP < 2.0s`, `INP < 200ms`, `CLS < 0.05`) and API latency (`p95 < 200ms`).
- **User workflow:** Fast page transitions, zero layout shift, smooth scrolling on large Kanban boards and feeds.
- **UI requirements:** Dynamic `next/dynamic` lazy-loading for Recharts & heavy modals; `next/image` optimization for avatars/media; virtualized long lists (`@tanstack/react-virtual`).
- **Backend requirements:** Redis caching with event-driven invalidation, `EXPLAIN ANALYZE` query tuning on top 20 endpoints, connection pool sizing.
- **Database requirements:** Composite index verification.
- **APIs:** Cache-Control / ETag headers on public `/u/[username]` and `/api/v1/skills`.
- **Dependencies:** Phases 1–8.
- **Permissions:** Never cache private user responses at public CDN layer (`Cache-Control: private, no-store`).
- **Validation:** Lighthouse CI & `k6` load benchmarks.
- **Error handling:** Fallback cleanly to DB if Redis cache experiences transient miss/timeout.

#### 9.4 Production Observability, Alerting & Disaster Recovery
- **Purpose:** Ensure rapid detection and recovery from incidents.
- **User workflow:** Engineering team gets automated alerts before users report downtime.
- **UI requirements:** Custom `/status` or external status page link.
- **Backend requirements:** Sentry instrumentation (source maps, release tags), OpenTelemetry spans, uptime monitors on `/api/health`, automated alerts on `5xx > 1%` or job queue backlog; documented & executed staging PITR restore drill.
- **Database requirements:** Automated daily snapshots + 30-day WAL PITR enabled.
- **APIs:** `GET /api/health`.
- **Dependencies:** Phase 1.
- **Permissions:** Ops/Platform Admin only.
- **Validation:** Simulated staging DB restore verified against checksums.
- **Error handling:** Graceful read-only maintenance mode banner if DB maintenance occurs.

#### 9.5 Accessibility Audit & E2E Regression Gate
- **Purpose:** Ensure inclusive keyboard and screen-reader usability across every route.
- **User workflow:** Full navigation, Kanban card moves, calendar picking, and AI approval operable via keyboard & screen reader.
- **UI requirements:** Focus rings, skip-to-content link, semantic landmarks (`<main>`, `<nav>`, `<aside>`), ARIA labels on icon buttons.
- **Backend / DB / APIs:** None.
- **Dependencies:** Phases 0–8.
- **Permissions:** N/A.
- **Validation:** Playwright + `@axe-core/playwright` achieving zero critical/serious WCAG 2.1 AA violations.
- **Error handling:** Screen-reader `aria-live` polite announcements for toasts and dynamic saves.

#### 9.6 Production Release & Institutional Admin Beta
- **Purpose:** Launch production environment (`main` → staging → prod) with smoke checks and initial `UniversityAdmin` catalog/verification tools.
- **User workflow:** Public students sign up seamlessly; pilot university administrators manage official departments/courses and institutional achievement badges.
- **UI requirements:** `/admin/university` scoped portal (`UniversityAdmin`) + `/admin/platform` moderation/ops console (`PlatformAdmin`).
- **Backend requirements:** Strict tenant (`university_id`) and `platform_admin` RBAC guards with mandatory `AuditLog` writes.
- **Database requirements:** `audit_logs`, `universities`, `departments`, `courses`.
- **APIs:** `/api/v1/admin/university/*`, `/api/v1/admin/platform/*`.
- **Dependencies:** 9.1–9.5.
- **Permissions:** `university_admin` (own university only), `platform_admin` (global with audit trail).
- **Validation:** Zero privilege escalation paths from `student` → `admin`.
- **Error handling:** Feature flags allow disabling heavy AI/social features cleanly if traffic spikes.

### 5. Implementation Tasks
1. Configure CSP/HSTS headers, R2 malware scan hook, Turnstile anomaly protection, and `audit_logs` table.
2. Implement Data Export `.zip` worker & Account Deletion grace/purge worker + `/settings` Privacy UI.
3. Run bundle analyzer, optimize Recharts/modals with `next/dynamic`, convert `<img>` to `next/image`, add Redis caching & query `EXPLAIN` tuning.
4. Wire Sentry + OpenTelemetry + uptime alerts + execute documented DB PITR restore drill in staging.
5. Run Playwright + `axe-core` WCAG AA suite and full OWASP/IDOR penetration checklist.
6. Build scoped `UniversityAdmin` / `PlatformAdmin` consoles and execute staged production rollout.

### 6. Dependencies
Phases 0–8 complete (note: MVP/v1.0 releases apply Phases 0–3 + essential Phase 9 security/export/observability controls immediately at their respective release gates!).

### 7. Acceptance Criteria
- Automated IDOR suite passes 100% across all endpoints and all 7 roles.
- Lighthouse scores >= 90 Performance, >= 95 Accessibility, >= 95 Best Practices on desktop & mobile.
- Full DB PITR restore drill completed and documented with `RTO < 1h`, `RPO < 5m`.
- Data export `.zip` contains complete user data; account deletion purges private rows and S3 objects cleanly.

### 8. Testing Requirements
- **Security:** Full cross-tenant IDOR matrix, XSS injection tests, file-upload bypass tests, rate-limit flood tests.
- **Load (`k6`):** Sustained concurrent user benchmark meeting `p95 < 200ms`.
- **Accessibility:** `axe-core` Playwright scan on every page in Light & Dark modes.
- **DR:** Live restore test in staging.

### 9. Deliverables
Hardened, compliant, monitored, accessible, load-tested Uni-Verse production release + admin consoles.

### 10. Completion Conditions
All Production-Readiness Gate items (`08-Security-and-Testing.md`) signed off with zero critical/high vulnerabilities open.

### 11. Priority
- `9.1`, `9.2`, `9.4`, `9.5`: **P0** (before any public launch) | `9.3`: **P1** | `9.6` (Admin consoles): **P2/P3**
