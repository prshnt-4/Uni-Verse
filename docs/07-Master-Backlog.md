# 07 — Prioritized Master Development Backlog

## 1. Release Slices Strategy

Rather than waiting for Phase 9 to ship anything, Uni-Verse should ship in **three clear product releases** (with essential security & observability from Phase 9 pulled forward into MVP and v1.0):

| Release Milestone | Included Scope | Target Value |
|---|---|---|
| **MVP (Private Beta — Solo Student OS)** | **Phase 0 + Phase 1 + Phase 2 + Essential Security/Observability (9.1 baseline, 9.4 basic)** | Replaces broken Dayflow prototype with real auth, cloud PostgreSQL persistence, personal Academic Core, Tasks, Kanban, Routines, Study Sessions, Dynamic Calendar, Notes, and live Dashboard |
| **First Public Release (v1.0 — Collaborative & Social Student Platform)** | **MVP + Phase 3 (Collaboration) + Phase 4.1–4.3 (Discovery, Friends, Profiles) + Phase 5.1–5.2, 5.5 (Portfolios) + Phase 7.1, 7.4 (DMs & Notifications) + Phase 9 Full Production Gate** | Fulfils all core `README.md` promises except AI: multi-user teams, Kanban collaboration, real peer connections, real-time messaging, unified notifications, and shareable `/u/[username]` portfolios |
| **Later Releases (v1.1 / v1.2 / v2.0 — Community, AI & Scale)** | **Phase 4.4–4.5 (Feeds & Communities) + Phase 5.3–5.4 (Endorsements/Verification) + Phase 6 (AI Assistant) + Phase 7.2–7.3, 7.5 + Phase 8 (Dynamic Analytics & Customization) + Phase 9.6 (University Admin)** | Full campus communities, grounded AI assistant & planners, deep analytics, customization, and institutional partnerships |

*Relative Complexity Scale:* **S** (small, isolated config/UI/CRUD), **M** (medium, multi-layer feature + tests), **L** (large, cross-module workflow/state machine), **XL** (extra-large, complex infrastructure/realtime/AI orchestration).

---

## 2. Master Development Backlog

| ID | Phase | Module | Feature | Sub-feature | Priority | Dependencies | Complexity | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| **UV-001** | Phase 0 | Foundation | Brand Consolidation | Rename `package.json`, layout metadata, UI badges & storage alias (`Dayflow` → `Uni-Verse`) | P0 | None | S | Zero `Dayflow` brand copy visible in UI; `dayflow_*` storage keys readable by migration bridge |
| **UV-002** | Phase 0 | Foundation | Design System Repair | Fix `accent-blue` Tailwind token, `py-0.2`/`backdrop-blur-xs`/`rounded-b*-xs`, install `tailwindcss-animate` | P0 | None | S | All status badges, charts, and animations render intended colors & styles via Tailwind build |
| **UV-003** | Phase 0 | Foundation | Font & Asset Cleanup | Migrate Google Fonts `<link>` to `next/font/google`; swap Unsplash URLs for `/avatars/*` | P1 | None | S | Zero external Unsplash requests; `next build` passes with zero font warnings |
| **UV-004** | Phase 0 | Foundation | Dead Code & Route Hygiene | Link `/notes` in `AppSidebar`, remove unused imports/exports, unify duplicate bells/search triggers | P1 | UV-002 | S | `/notes` reachable from sidebar; ESLint `no-unused-vars` passes with 0 warnings |
| **UV-005** | Phase 0 | Foundation | Tooling & CI Setup | Install ESLint/Vitest/RTL/Playwright, add `.env.example`, untrack `tsbuildinfo`, setup GitHub Actions CI | P0 | None | M | CI runs `tsc`, `lint`, `vitest`, and `next build` automatically on every PR |
| **UV-006** | Phase 0 | Foundation | Accessible UI Primitives | Replace native `alert()`/`confirm()` with Radix `<ConfirmDialog>`, `<Toaster>`, and `error.tsx`/`not-found.tsx` | P1 | UV-002 | M | Zero `alert`/`confirm` calls in codebase; keyboard `Escape` & focus trap verified |
| **UV-007** | Phase 1 | Infrastructure | Database & Redis Setup | Provision PostgreSQL 16 + Prisma + Redis + `lib/env.ts` Zod validation | P0 | UV-005 | M | `prisma migrate deploy` succeeds cleanly; startup fails fast on missing env vars |
| **UV-008** | Phase 1 | Infrastructure | Health & Structured Logging | Add `pino` redacted logger, request IDs, and `GET /api/health` DB/Redis probe | P0 | UV-007 | S | `/api/health` returns `200` when healthy, `503` when DB unreachable; logs redact secrets |
| **UV-009** | Phase 1 | Auth | Email/Password Auth & Hash | Registration, login, Argon2id hashing, email verification token flow | P0 | UV-007 | L | User registers, verifies email, logs in with `HttpOnly` cookie; invalid logins rate-limited (`429`) |
| **UV-010** | Phase 1 | Auth | OAuth Providers (Google/GitHub) | OAuth 2.0 PKCE login & account linking into `oauth_accounts` | P0 | UV-009 | M | One-click Google/GitHub sign-in creates session & student record cleanly |
| **UV-011** | Phase 1 | Auth | Session Lifecycle & Password Reset | DB-backed `account_sessions`, middleware protection, forgot/reset password, logout | P0 | UV-009 | M | Unauthenticated requests to private pages redirect to `/login`; logout invalidates session in DB |
| **UV-012** | Phase 1 | Identity | University & Skill Seed Catalog | Seed `universities`, `departments`, `courses`, and canonical `skills` tables + read APIs | P0 | UV-007 | S | Typeahead search returns seeded institutions & skills in `<100ms` |
| **UV-013** | Phase 1 | Identity | Student Onboarding Wizard | Multi-step `/onboarding` setting avatar, university, dept, semester, skills & privacy | P0 | UV-011, UV-012 | M | New user completes onboarding once; `WelcomeHero` & `TopNavbar` display real user name |
| **UV-014** | Phase 1 | Identity | Profile Settings & R2 Avatars | Cloud `/settings` profile editor + presigned S3/R2 custom avatar upload | P0 | UV-013 | M | Profile updates & custom uploaded avatar persist across browsers/devices |
| **UV-015** | Phase 1 | Migration | LocalStorage Import Bridge | One-time idempotent import of `dayflow_*_v1` browser data into PostgreSQL | P2 | UV-013, UV-016 | M | Prototype user imports existing tasks/subjects/routines with Zod validation & zero duplicates |
| **UV-016** | Phase 2 | Academics | Semesters & Subjects CRUD | `semesters` & `subjects` APIs + Add/Edit/Delete Subject UI on `/study` & live `ClassCards` | P0 | UV-013 | M | Student creates/edits/deletes subjects; Dashboard `ClassCards` & `/study` reflect real count |
| **UV-017** | Phase 2 | Academics | Assignments Tracker | `assignments` APIs & subject-linked assignment list with weights/grades/status | P1 | UV-016 | M | Student tracks graded assignments per subject and converts them into linked tasks |
| **UV-018** | Phase 2 | Productivity | Master Tasks CRUD & Views | `tasks` & `task_checklist_items` APIs; wire `/tasks?view=priority|inbox|activity|archive` & real timezone dates | P0 | UV-016 | L | All 4 sidebar sub-links filter `/tasks` accurately with live counts; full create/edit/delete/archive works |
| **UV-019** | Phase 2 | Productivity | Personal Projects & Kanban | First-class `projects` table, dynamic project filter, `@dnd-kit` drag-and-drop, fixed Task Detail modal | P0 | UV-018 | L | Student creates projects, filters Kanban dynamically, drags cards across columns, edits/deletes tasks |
| **UV-020** | Phase 2 | Productivity | Routines & Date-Stamped Streaks | `routines` & `routine_logs` APIs, timezone-aware streak calculator, Edit Routine UI | P0 | UV-013 | M | Checking/unchecking today's routine never inflates streak; consecutive calendar days compute accurately |
| **UV-021** | Phase 2 | Productivity | Habits Tracker | Flexible daily/weekly `habits` & `habit_logs` tab alongside Routines | P2 | UV-020 | M | Student tracks non-clock-bound weekly/daily habits with target progress bars |
| **UV-022** | Phase 2 | Academics | Study Sessions & Focus Timer | `study_sessions` APIs, persistent Pomodoro timer bar, auto-rollup into `Subject` hours | P1 | UV-016 | L | Completing a focus session or study block updates subject weekly hours & coverage automatically |
| **UV-023** | Phase 2 | Productivity | Unified Dynamic Calendar | Rebuild `/calendar` (multi-month/week/day) & `RightPanel` date filtering + `calendar_events` CRUD + `.ics` feed | P0 | UV-018, UV-022 | L | Navigating any month/year renders accurate grid; clicking a date filters `RightPanel` & agenda accurately |
| **UV-024** | Phase 2 | Productivity | Deadlines & Reminders Engine | `deadlines` CRUD in `/calendar` & `RightPanel` replacing static mock reminders | P0 | UV-016, UV-019 | S | Student adds/edits/toggles deadlines; due badges update across Dashboard & `RightPanel` |
| **UV-025** | Phase 2 | Academics | Persistent Markdown Notes | `notes` APIs, Markdown editor/preview (`rehype-sanitize`), subject/project linking, pin/search | P1 | UV-016, UV-019 | M | Notes persist across reloads, filter by subject/project, and sanitize unsafe HTML/XSS |
| **UV-026** | Phase 2 | Storage | Course & Task File Attachments | R2 presigned upload/download for `attachments` on Tasks, Notes, Assignments & `LessonsTable` | P1 | UV-014, UV-025 | M | Clicking Download in `LessonsTable` or Task/Note opens signed file download; unauthorized access gets `403` |
| **UV-027** | Phase 2 | Productivity | Live Dashboard KPIs & Charts | `/api/v1/dashboard/summary` wiring `WelcomeHero`, `StatsCard`, and `Charts.tsx` (fixing `r=42` SVG math) | P0 | UV-018, UV-022, UV-020 | M | Dashboard numbers & charts match real DB records; Lagos weather replaced by dynamic Next Event/Countdown |
| **UV-028** | Phase 2 | Search | Global Command Palette (`⌘K`) | Wire `TopNavbar` & `AppSidebar` search via `/api/v1/search` across tasks, subjects, notes & projects | P1 | UV-018, UV-019, UV-025 | M | Pressing `⌘K` or typing in navbar returns live deep-linked results scoped to current user |
| **UV-029** | Phase 3 | Collaboration | Teams & Squads | `teams` & `team_members` APIs + Team creation & roster management UI | P1 | UV-013 | M | Student creates reusable team and creates projects owned by that team |
| **UV-030** | Phase 3 | Collaboration | Project Invites & Member RBAC | `project_members` invite/accept/role endpoints + strict `owner`/`maintainer`/`collaborator`/`viewer` guards | P0 | UV-019 | L | Invitee accepts invite to unlock board; `viewer` gets `403` on writes; outsider gets `403`/`404` |
| **UV-031** | Phase 3 | Collaboration | Multi-Assignee & @Mentions | `task_assignees` picker, `@mention` parser in task comments, project activity audit log | P0 | UV-030 | M | Assigning teammates or `@mentioning` them updates cards & emits notifications |
| **UV-032** | Phase 3 | Collaboration | Shared Docs, Files & Milestones | Project workspace tabs (`Board`, `Milestones`, `Docs`, `Files`, `Members`) | P1 | UV-030, UV-025, UV-026 | M | Shared project notes, attachments, and milestones are visible/editable per project member role |
| **UV-033** | Phase 3 | Collaboration | Collaborator Recruitment Board | `looking_for_collaborators` flag, open role tags, `collaboration_requests` apply/approve workflow | P1 | UV-030 | M | Public/campus projects list open roles; accepted join request adds student as `collaborator` |
| **UV-034** | Phase 4 | Social | Student Discovery Directory | `/community/discover` searchable by university, department, course, and skills | P1 | UV-012, UV-013 | M | Only `public` or same-university students appear; blocked users hidden |
| **UV-035** | Phase 4 | Social | Friend Requests, Follow & Block | `friend_relationships` state machine (`pending`/`accepted`/`blocked`) + sidebar tray management | P1 | UV-034 | M | Accepting friend request adds peer to sidebar; blocking hides profiles & blocks messages in both directions |
| **UV-036** | Phase 4 | Social | Dynamic Student Profiles | Privacy-enforced `/u/[username]` & `/friends/[username]` views replacing `DUMMY_FRIENDS` | P1 | UV-035 | M | Profile visibility (`public`/`university`/`friends`/`private`) enforced strictly in backend DTO |
| **UV-037** | Phase 4 | Social | Activity Feed, Posts & Reactions | `posts`, `comments`, `reactions` APIs + `/community` feed stream & post composer | P2 | UV-035 | L | Students share build updates/questions, react, and reply in threaded comments |
| **UV-038** | Phase 4 | Social | Communities & Moderation Queue | `communities`, `community_members`, `moderation_reports` + moderator mute/ban/hide UI | P2 | UV-037 | L | Students join topic/course groups; `CommunityModerator` resolves flagged posts within own community |
| **UV-039** | Phase 5 | Portfolio | Achievements Timeline | `achievements` CRUD linked to optional `Project` & evidence URLs | P1 | UV-019 | M | Student logs hackathons/awards/honors with visibility controls |
| **UV-040** | Phase 5 | Portfolio | Certifications & Proof Docs | `certifications` CRUD with R2 evidence attachment & credential link validation | P1 | UV-026 | S | Student adds verified certifications with expiry dates and downloadable proof |
| **UV-041** | Phase 5 | Portfolio | Skills & Peer Endorsements | `skill_endorsements` endpoint allowing single endorsement per friend/teammate | P2 | UV-030, UV-035 | S | Teammates/friends endorse skills once; self-endorsement blocked (`403`) |
| **UV-042** | Phase 5 | Portfolio | Tiered Achievement Verification | Peer verification request/approval (for shared projects) & institutional verification | P2 | UV-039, UV-030 | M | Eligible project teammate upgrades achievement badge from `self_reported` to `peer_verified` |
| **UV-043** | Phase 5 | Portfolio | Public Portfolio & Resume PDF | Distraction-free SSR `/u/[username]` public showcase + print/PDF resume export | P1 | UV-039, UV-040 | M | Unauthenticated visitor views enabled public portfolio with zero private data leakage; disabled returns `404` |
| **UV-044** | Phase 6 | AI Engine | Deterministic Insights & Solver | Urgency `PrioritizationScorer`, `FreeSlotIntervalSolver`, `DeadlineRiskAnalyzer`, `LearningPatternAnalyzer` | P2 | UV-018, UV-022, UV-023 | L | Free-slot recommendations never overlap existing events; deadline risk alerts appear on Dashboard |
| **UV-045** | Phase 6 | AI Engine | `pgvector` Semantic Search | Async note embedding job + hybrid FTS/vector search strictly scoped by `user_id` | P2 | UV-025 | M | Natural-language queries match conceptually related notes; zero cross-user leakage |
| **UV-046** | Phase 6 | AI Assistant | Conversational AI Drawer (`⌘J`) | Vercel AI SDK streaming chat, `ai_conversations`/`ai_messages`, human-in-the-loop proposals | P2 | UV-044, UV-045 | XL | AI answers from real schedule/tasks and requires explicit user click before mutating DB |
| **UV-047** | Phase 6 | AI Assistant | Study, Task & Project Planners | Structured JSON generators for task breakdown, exam study plans, and project sprint cards | P2 | UV-046, UV-030 | L | Proposals preview cleanly with editable checkboxes and batch-commit via Zod validation |
| **UV-048** | Phase 6 | AI Assistant | Ethical Exam Prep & Tutor | Flashcard/practice quiz generator from student notes + Socratic tutoring prompt | P3 | UV-045, UV-046 | M | Generates active-recall quiz from selected note; refuses verbatim homework ghostwriting |
| **UV-049** | Phase 6 | AI Safety | AI Privacy, PII Scrub & Quotas | PII redaction filter, prompt-injection delimiters, `/settings` AI opt-out & Redis daily token caps | P2 | UV-046 | M | Disabling AI in settings halts external LLM calls; exceeded daily quota returns clear `429` |
| **UV-050** | Phase 7 | Messaging | Real-Time 1:1 DMs & Inbox | `/messages` inbox + upgraded `MessageModal` backed by PostgreSQL + Ably/Pusher WS | P1 | UV-035 | L | Messages deliver across two browsers in `<500ms` and persist across reloads; blocks respected |
| **UV-051** | Phase 7 | Messaging | Project Chat Channels | Real-time team chat tab inside `/projects/[id]` with `#task` links | P2 | UV-050, UV-030 | M | Only accepted `ProjectMember`s authorize on channel & send/receive messages |
| **UV-052** | Phase 7 | Messaging | Live Presence & Typing State | Redis TTL presence heartbeats + typing events powering `FriendAvatar` online dot | P2 | UV-050 | M | Live online dot updates accurately with privacy opt-out support |
| **UV-053** | Phase 7 | Notifications | Unified Notification Center | Single live bell popover + `/notifications` inbox replacing duplicate static bells | P1 | UV-030, UV-035 | M | Assignments, mentions, invites, and friend requests update unread badge live and deep-link cleanly |
| **UV-054** | Phase 7 | Notifications | Scheduled Reminders & Emails | Background reminder scanner (24h/2h) + Resend emails + `/settings` notification matrix | P2 | UV-053 | L | Idempotent reminder job delivers exactly once per offset honoring user timezone & quiet hours |
| **UV-055** | Phase 8 | Analytics | Dynamic Multi-Range Analytics | Rewrite `/analytics` with real SQL aggregations (`7d`/`30d`/`90d`/`semester`), heatmap, CSV export | P2 | UV-018, UV-020, UV-022 | L | Switching date ranges updates every chart/KPI accurately with zero `NaN` on empty accounts |
| **UV-056** | Phase 8 | Analytics | Custom Goals & Targets | User-defined weekly study/habit/task goals driving Dashboard `WeeklyProgressCard` | P3 | UV-055 | M | Custom targets persist and calculate live % progress |
| **UV-057** | Phase 8 | Personalization | Dashboard Layout Customization | Toggle/reorder dashboard widgets saved in `user_preferences.dashboard_layout_json` | P3 | UV-027 | M | Custom widget layout persists across sessions and includes Reset Layout option |
| **UV-058** | Phase 8 | Personalization | Themes & Accessibility Modes | Light/Dark/System themes + `Reduced Motion` + high-contrast CSS variables without FOUC | P2 | UV-014 | M | Theme & reduced-motion choices apply immediately and pass `axe-core` contrast checks |
| **UV-059** | Phase 9 | Security | Hardening, CSP & Upload Scan | CSP/HSTS headers, R2 malware scanning hook, Turnstile anomaly defense, full IDOR suite | P0 | All APIs | L | Zero IDOR/XSS failures across automated security tests; quarantined uploads blocked |
| **UV-060** | Phase 9 | Compliance | Data Export & Account Deletion | Async `.zip` portability export & re-auth verified account deletion/purge worker | P0 | UV-059 | L | Export produces complete JSON/Markdown/`.ics` archive; deletion purges private DB rows & R2 objects |
| **UV-061** | Phase 9 | Performance | Caching, Splitting & Load Test | `next/dynamic` lazy charts/modals, `next/image`, Redis hot caching, `k6` load benchmarks | P1 | UV-055 | M | Lighthouse Performance >= 90; API `p95 < 200ms` under simulated load |
| **UV-062** | Phase 9 | Reliability | Sentry, OTel & DR Restore Drill | Production telemetry, alerting rules, automated PITR backups & verified staging restore | P0 | UV-008 | M | Staging PITR restore verified (`RPO < 5m`, `RTO < 1h`); Sentry receives source-mapped errors |
| **UV-063** | Phase 9 | Quality | WCAG AA & Full E2E Gate | Playwright + `axe-core` accessibility & cross-role E2E regression suite | P0 | UV-058, UV-059 | M | Zero critical/serious WCAG 2.1 AA violations across all routes in Light & Dark modes |
| **UV-064** | Phase 9 | Admin/Scale | University & Platform Consoles | Scoped `UniversityAdmin` catalog/verification UI + audited `PlatformAdmin` moderation console | P3 | UV-038, UV-042 | L | University admins strictly isolated to own institution; admin actions logged to `audit_logs` |

---

## 3. Critical Path & Dependency Graph

```mermaid
flowchart LR
    P0["Phase 0: Cleanup & CI (UV-001..006)"]
    P1["Phase 1: DB, Auth & Identity (UV-007..014)"]
    P2["Phase 2: Academic & Productivity Core (UV-016..028)"]
    P3["Phase 3: Project Collaboration (UV-029..033)"]
    P4["Phase 4: Social & Communities (UV-034..038)"]
    P5["Phase 5: Achievements & Portfolio (UV-039..043)"]
    P6["Phase 6: AI Student Assistant (UV-044..049)"]
    P7["Phase 7: Realtime Chat & Notifications (UV-050..054)"]
    P8["Phase 8: Analytics & Personalization (UV-055..058)"]
    P9["Phase 9: Hardening, Compliance & Release (UV-059..064)"]

    P0 --> P1 --> P2
    P2 --> P3
    P1 --> P4
    P3 --> P5
    P4 --> P5
    P2 --> P6
    P3 --> P6
    P3 --> P7
    P4 --> P7
    P2 --> P8
    P3 --> P9
    P4 --> P9
    P5 --> P9
    P7 --> P9
```

**Critical Path Sequence:** `UV-001/002/005` → `UV-007/009/011/013` → `UV-016/018/019/023/027` (MVP Complete) → `UV-030/031` + `UV-034/035/036` + `UV-039/043` + `UV-050/053` + `UV-059/060/062/063` (v1.0 Public Launch).

---

## 4. Major Technical Risks & Mitigations

| Risk | Severity | Impact | Mitigation Strategy |
|---|---|---|---|
| **Client `localStorage` → Server Migration Breaks Optimistic UX** | High | Sluggish UI if every Kanban move or checkbox awaits round-trip | Use **TanStack Query optimistic updates** with automatic rollback and clean server reconciliation; keep focus timer state buffered locally |
| **RBAC / Privacy Leakage (IDOR) Across Projects, Friends & Public Portfolios** | Critical | Private student tasks, grades, DMs, or notes exposed to peers or guests | Enforce centralized server-side `AuthContext` + query scoping + strict public DTO serializers; block PR merges unless automated IDOR test suite passes |
| **Streak & Analytics Integrity Bugs** | Medium | Wrong timezone boundaries cause broken streaks or mismatched calendar dates | Store all timestamps in UTC (`timestamptz`), capture user IANA `timezone` in `UserPreference`, and aggregate day buckets using timezone-aware date conversion |
| **Realtime WebSocket Serverless Incompatibility** | High | Next.js serverless functions cannot host long-lived stateful Socket.IO servers | Offload WebSocket fan-out to a managed broker (**Ably** or **Pusher**) authenticated via `/api/v1/realtime/auth`, or deploy a dedicated container worker if self-hosting |
| **LLM Hallucinations, Prompt Injection & Token Cost Overruns** | High | AI inventing nonexistent calendar slots, mutating data unexpectedly, or running up API bills | Keep scheduling/risk scoring **deterministic** in TypeScript; require explicit **human-in-the-loop approval** before AI DB writes; sanitize user text, strip PII, and enforce Redis daily token quotas |
| **File Upload XSS / Malware Risks** | High | Malicious `.svg` / `.html` or infected binaries uploaded to shared workspaces | Use private R2 buckets, UUID keys, MIME whitelists, `Content-Disposition: attachment`, presigned short-TTL URLs, and async malware scanning before exposing downloads |
| **Scope Creep Blocking First Release** | High | Trying to build Communities + AI + Dark Mode + University Admin before core flows work | Strictly enforce the 3-stage release gate (**MVP → v1.0 Public Launch → v1.1+ AI/Community/Analytics**) |

---

## 5. Recommended Implementation Order

1. **Sprint Block A (Phase 0):** Clean repo, fix Tailwind tokens/fonts, wire CI/tests, unify brand to `Uni-Verse`, replace `alert`/`confirm`.
2. **Sprint Block B (Phase 1):** Provision PostgreSQL/Prisma/Redis/R2, implement Auth + Sessions + Onboarding + Cloud Settings (eliminating hardcoded `Prashant`).
3. **Sprint Block C (Phase 2):** Implement Subjects/Assignments, Master Tasks (`?view=` fixed), Projects Kanban (`@dnd-kit`), Routines (`RoutineLog`), Study Sessions + Focus Timer, Dynamic Multi-Month Calendar, Persistent Notes + R2 Attachments, Live Dashboard + `⌘K` Search. **→ Checkpoint: Internal Solo MVP Beta.**
4. **Sprint Block D (Phase 3 + MVP/v1.0 Core Hardening):** Multi-user Teams, Project Invitations, strict RBAC, Multi-Assignee Kanban, `@mentions`, Shared Project Docs/Files.
5. **Sprint Block E (Phase 4.1–4.3 + Phase 5.1–5.2, 5.5 + Phase 7.1, 7.4):** Student Discovery, Friend Requests/Blocking, Dynamic Profiles, Achievements & Certifications, Public `/u/[username]` Portfolio, Real-Time DMs (`/messages`), and Unified Notifications.
6. **Sprint Block F (Phase 9 Release Gate):** CSP headers, upload scanning, full IDOR/XSS tests, Data Export & Account Deletion, Sentry/OTel, PITR restore drill, WCAG AA & Playwright gate. **→ Checkpoint: v1.0 Public SaaS Launch.**
7. **Sprint Block G (Phase 4.4–4.5 + Phase 6 + Phase 8):** Social Feeds & Communities, Moderation Queue, Grounded AI Assistant & Planners, Dynamic Multi-Range Analytics, Custom Goals, Themes & Customization, and University Admin Beta.
