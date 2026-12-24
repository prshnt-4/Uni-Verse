# 08 — User Roles, Security, Privacy, Reliability & Testing Strategy

---

## PART 1 — User Roles & Role-Based Access Control (Part 8)

Uni-Verse uses **two-tiered authorization**:
1. **Global Platform Roles** (`User.global_role`): `guest` (unauthenticated), `student`, `university_admin`, `platform_admin`.
2. **Contextual / Scoped Roles**: `project_owner`, `project_collaborator` (plus `maintainer`/`viewer`), and `community_moderator` (scoped to specific `Project` or `Community` records).

### Role Definitions & Boundaries

| Role | Scope | Accessible Modules | Available Actions | Restrictions & Hard Boundaries | Data Visibility |
|---|---|---|---|---|---|
| **Guest** (Unauthenticated) | Global | Landing/Auth (`/login`, `/register`), public portfolios (`/u/[username]`), public university landing | Register, sign in, browse explicitly `public` portfolios/projects | **Zero** write access; cannot view `/`, `/tasks`, `/projects`, `/study`, `/messages`, `/community`, or private/friends-only profiles | Public-flagged `StudentProfile`, `Achievement`, `Certification`, and `Project` summaries only |
| **Student** (Authenticated Default) | Self + Opt-in Social | All personal modules (Dashboard, Tasks, Routine, Study, Calendar, Notes, Analytics, Settings, AI Assistant, Portfolio, Discovery, DMs, Communities) | Full CRUD on own personal academic/productivity/portfolio data; send friend requests, join public communities, message connections, create projects | Cannot access other students' private tasks, notes, assignments, AI chats, or preferences; cannot edit others' profiles or moderate communities | Own full workspace + public/university/friend-scoped peer data + shared projects where member |
| **Project Owner** | Specific `Project` | Project Workspace, Kanban, Files, Team Chat, Project Settings | All Collaborator actions **plus**: edit project settings/visibility, invite/remove members, change member roles, delete/archive project, delete any task/comment in project | Ownership applies **strictly to the owned `Project`**; cannot access members' private personal tasks/study schedules outside the project | Full project board, tasks, files, roster, pending invites, and project channel messages |
| **Project Collaborator** (also `Maintainer` / `Viewer`) | Specific `Project` | Project Kanban, Task Detail, Project Notes, Project Chat, Files | *Collaborator:* create/edit/move tasks, toggle checklists, upload attachments, post comments & project chat. *Viewer:* read-only. *Maintainer:* + invite collaborators | Cannot delete the project, remove the `Project Owner`, or change project visibility; `Viewer` has zero write permissions | Full shared workspace data for that project only |
| **Community Moderator** | Specific `Community` | Assigned `Community` feed, threads, member list, moderation queue | Pin/unpin posts, lock threads, hide/remove violating posts or comments, mute/ban offending members in that community, review flagged reports | Cannot moderate outside assigned communities; cannot read private DMs or personal student workspaces | Community posts, comments, reports within assigned communities |
| **University Administrator** | Specific `University` | Institution Portal (campus catalog, verification, official communities) | Verify/manage `Department` and official `Course` catalogs; verify student institutional badges/official university achievements; manage official campus communities | **Strict tenant isolation** to own `university_id`; **zero access** to students' private notes, tasks, AI chats, grades, or DMs | Verified campus roster metadata (non-private), university departments/courses, campus-scoped communities |
| **Platform Administrator** | System-wide | Admin Operations Console, Trust & Safety Moderation Queue, Health/Audit Logs | Suspend/restore abusive accounts, resolve cross-platform abuse/DMCA reports, manage canonical `Skill` & `University` registries, view anonymized system telemetry | **Must not read private DMs/notes/AI chats except via audited Break-Glass Abuse Report access** (logged permanently in `AuditLog`) | System metrics, moderation queue, audit trails, user status metadata |

### RBAC Enforcement Layers
1. **Next.js Middleware:** Rejects unauthenticated access to private app routes/API endpoints before handler execution.
2. **Service-Layer Authorization Helpers:** Every domain service method accepts `ctx: AuthContext` and enforces explicit policy checks (`assertProjectRole(projectId, userId, ['owner', 'maintainer', 'collaborator'])`, `assertOwner(entity.userId, ctx.userId)`).
3. **Database Query Scoping:** Every query filters by `user_id = ctx.userId` or joins active membership tables so even an accidental controller bug cannot leak another student's rows.

---

## PART 2 — Security, Privacy & Reliability Requirements (Part 10)

| Domain | MVP Requirement (Phases 1–3) | Mature Production Requirement (Phases 4–9) |
|---|---|---|
| **1. Authentication Security** | Email verification before full access; OAuth 2.0 (Google/GitHub) with PKCE & CSRF state validation; brute-force login throttling | `.edu` / institutional SSO verification, MFA/TOTP optional enrollment, suspicious login email alerts, credential-stuffing protection |
| **2. Password Security** | **Argon2id** hashing (memory-hard), min 10-char password policy, zxcvbn/HIBP weak-password check | Password rotation audit on compromise, breach-password blocklist checks, secure reset tokens (single-use, 15-min TTL, hashed in DB) |
| **3. Session Management** | `HttpOnly`, `Secure`, `SameSite=Lax` cookie storing opaque token whose SHA-256 hash is stored in `AccountSession`; explicit logout deletes session | Rolling session expiry, active devices list in `/settings`, `"Revoke All Other Sessions"`, immediate revocation on password change or account suspension |
| **4. API Authorization** | Zero trust in client IDs; derive `userId` strictly from verified session; IDOR tests on every resource endpoint | Automated authorization matrix tests in CI; per-endpoint scope assertions; signed short-lived realtime channel auth |
| **5. Role-Based Access** | Owner-only personal resources + `ProjectMember` (`owner`, `collaborator`, `viewer`) checks | Full 7-role RBAC across Projects, Teams, Communities, Universities, and Platform Admin with immutable audit logging |
| **6. Database Security** | Parameterized queries via Prisma/Drizzle (no raw string interpolation); TLS in transit; least-privilege DB role | Row-Level Security (RLS) defense-in-depth, encrypted backups, separate read-only analytics replica/role, automated migration dry-runs |
| **7. Input Validation** | **Zod** schemas on all API routes & Server Actions; strict length bounds, enum checks, URL protocol checks (`https:` only) | Shared contract package across client/server; strict payload size caps (`100KB` JSON); prototype pollution / malformed Unicode rejection |
| **8. XSS Prevention** | React auto-escaping; strict URL validation preventing `javascript:`/`data:` href injection; sanitize any rendered Markdown via `rehype-sanitize` | Strict **Content-Security-Policy (CSP)** headers (`script-src` nonces, `object-src 'none'`, `frame-ancestors 'none'`), DOMPurify on any rich preview |
| **9. CSRF Protection** | `SameSite=Lax` HTTP-only cookies + Origin/Host header verification on state-changing routes + Next.js Server Action origin checks | Explicit CSRF tokens on sensitive non-JSON/multipart flows and OAuth linking endpoints |
| **10. Rate Limiting** | Redis sliding-window rate limits on `/api/v1/auth/*` (5–10/min), `/api/v1/ai/*`, and write endpoints | Tiered per-IP + per-user + per-tenant rate limits, burst protection, WAF/DDoS mitigation at edge |
| **11. Secure File Uploads** | Presigned R2/S3 PUT URLs; server-enforced MIME whitelist & `<= 25MB` size limit; randomized UUID `storage_key` (never user filenames) | Magic-byte MIME verification post-upload, asynchronous malware/antivirus scanning (`ClamAV`/cloud scanner) gating `scan_status = 'clean'`, EXIF stripping on user images |
| **12. File Access Permissions** | Private R2 bucket (no public listing); presigned GET URLs (5-min TTL) issued only after verifying caller owns or is `ProjectMember` of parent record | Signed CDN cookies/URLs with `Content-Disposition: attachment` for non-image files (preventing stored XSS via uploaded SVG/HTML) |
| **13. Messaging Privacy** | DMs authorized strictly for sender & recipient; block-list checks block delivery; no message metadata leaked in URLs | End-to-end TLS + encryption at rest; user-initiated report submits only the reported message window for moderation review; muting/blocking controls |
| **14. User Data Privacy** | Granular profile visibility (`public | university | friends | private`); zero exposure of private tasks/notes/routines | Default privacy-preserving settings, opt-in activity feed broadcasting, zero third-party ad trackers, FERPA/GDPR-aligned data minimization |
| **15. Account Deletion** | `"Delete Account"` in `/settings` with password/re-auth confirmation + immediate session revocation | Grace-period cancelable deletion (e.g., 14 days) followed by verified cascade purge of private data, S3 objects, vector embeddings, and anonymized attribution of shared artifacts |
| **16. Data Export** | JSON export of tasks, subjects, routines, notes, study sessions, and portfolio from `/settings` | Full asynchronous GDPR/portability archive (`.zip` with JSON + Markdown notes + `.ics` calendar + attachment manifest) notified via email |
| **17. Backup & Recovery** | Daily automated PostgreSQL snapshots managed by DB provider | Continuous WAL Point-in-Time Recovery (PITR) across 30 days, cross-region snapshot replication, quarterly tested restore drills (`RPO < 5m`, `RTO < 1h`) |
| **18. AI Data Handling** | Explicit AI opt-in toggle in preferences; strip emails/passwords/tokens before LLM prompts; never execute DB writes without user confirmation; zero model training on user data (zero-data-retention API agreements) | Prompt-injection delimiting around user notes/tasks, per-user daily token budget caps, PII redaction filter, AI audit logs (`AIRecommendation`), institutional policy compliance |
| **19. Secrets Management** | `.env.local` (never committed); validated startup env schema (`t3-env`/Zod); distinct staging vs prod keys | Cloud secret manager / Vercel encrypted env vars, 90-day rotation schedule for signing/API keys, automated secret scanning (`gitleaks`) in CI |
| **20. Abuse Prevention** | Email verification + rate limits on invites, friend requests, and posts; block/unfriend actions | Spam heuristics on mass invites/messages, CAPTCHA (Turnstile) triggered only on anomalous signup/login velocity, link-safety checks |
| **21. Community Moderation** | `"Report Content"` action storing `ModerationReport` + soft-hide flag for admins | Dedicated Moderation Queue UI for `CommunityModerator` & `PlatformAdmin`, automated profanity/toxicity pre-screening, strike/mute/ban escalation + appeal log |

---

## PART 3 — Testing Strategy & Production-Readiness Checklist

### 1. Multi-Layer Testing Pyramid

| Test Tier | Tools | Scope & Targets | Cadence |
|---|---|---|---|
| **Static Analysis & Type Safety** | TypeScript (`tsc --noEmit`), ESLint (`next/core-web-vitals`), Tailwind build check | Zero unused imports, strict null checks, zero invalid CSS classes | Every commit / PR |
| **Unit Tests** | **Vitest** | Streak calculations from `RoutineLog`, free-slot calendar interval solver, deadline risk scorer, Zod schemas, date/timezone helpers, RBAC policy predicates | Every PR |
| **Component & Accessibility Tests** | **Vitest + React Testing Library + `jest-axe`** | Kanban card rendering, `AvatarPickerModal` keyboard nav, Task detail drawer, URL query tab sync, WCAG ARIA assertions | Every PR |
| **API & Database Integration Tests** | **Vitest + Test PostgreSQL (Docker / branch DB)** | Every `/api/v1/*` route handler + Prisma transaction: auth session lifecycle, IDOR/permission denial (`403`), task/session rollups, friend/project invite state machines | Every PR |
| **End-to-End (E2E) Browser Tests** | **Playwright** | Full journeys: register → onboarding → create subject & task → Kanban move → invite teammate → accept invite → send real-time message → publish achievement → view `/u/[username]` → AI schedule draft apply | Pre-merge to `main` & Staging |
| **Security & Abuse Tests** | Automated IDOR suite + OWASP ZAP / `npm audit` + Playwright XSS payload checks | Verify user B gets `403`/`404` on user A's tasks/notes/files/AI chats/DMs; verify SVG/HTML upload sanitization; verify rate limits return `429` | Weekly & Pre-release |
| **Performance & Load Tests** | Lighthouse CI + **k6** | Dashboard LCP `< 2.0s`, API p95 `< 200ms` under concurrent simulated student load, Recharts bundle splitting | Pre-production release |

### 2. Production-Readiness Gate Checklist
- [ ] **Brand & Code Cleanliness:** Zero lingering `Dayflow` identifiers or mock/hardcoded placeholder strings (`Prashant`, `Lagos`, `2026-10-12`); ESLint + TypeScript green in CI.
- [ ] **Database & Migrations:** Zero pending Prisma migrations; automated PITR backups verified via a test restore to staging.
- [ ] **Auth & Authorization:** Every private route guarded by middleware; 100% IDOR integration tests passing across all 7 roles.
- [ ] **Security Headers & Secrets:** CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options` verified; zero secrets in git history; rate limiting active on auth, invites, and AI routes.
- [ ] **File Storage:** Presigned S3/R2 uploads/downloads verified; public bucket listing disabled; attachment MIME/size caps enforced.
- [ ] **Observability:** Sentry capturing client/server errors with source maps; structured JSON logs live; `/api/health` readiness endpoint monitoring DB + Redis connectivity.
- [ ] **Legal & User Control:** Privacy Policy, Terms of Service, JSON Data Export, and Account Deletion tested end-to-end.
- [ ] **Accessibility & Responsiveness:** Keyboard-only navigation & mobile breakpoints verified across all core routes; WCAG 2.1 AA contrast & `aria-label` checks passing.
