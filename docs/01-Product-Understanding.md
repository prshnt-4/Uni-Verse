# 01 — Product Understanding & Strategic Vision

## 1. Executive Summary & Core Reality

### What Exactly Is This Project?
**Uni-Verse** (repository: `https://github.com/prshnt-4/Uni-Verse`) is currently an **early-stage, client-side Next.js 14 (App Router) frontend prototype** for a student productivity, study planning, and peer-connection dashboard.

Forensic code inspection shows that the application codebase was originally built and packaged under the name **Dayflow** (still reflected in `package.json`, `app/layout.tsx`, `lib/storage.ts`, `lib/friendsStorage.ts`, `components/dashboard/WelcomeHero.tsx`, `components/layout/AppSidebar.tsx`, and `public/avatars/README.txt`), and was subsequently rebranded in `README.md` (commits `aff52ef` through `a421adc`) as **Uni-Verse — Your All-in-One Student Platform**.

In its **present state**, the repository has:
- **Zero backend server, API routes, database, authentication, real-time messaging, or AI integration.**
- **Local browser-only persistence** via `window.localStorage` (across 7 primary keys in `lib/storage.ts` and dynamic friend/chat keys in `lib/friendsStorage.ts`) synchronized across mounted components via custom DOM events (`dayflow-sync`, `dayflow-friends-sync`, `dayflow-chat-sync`).
- **Pre-populated demo data** in `lib/mockData.ts` (for a single hardcoded persona, *Prashant Kumar*) and `lib/data/friends.ts` (6 static dummy student profiles).
- **Rich, polished UI views** across 9 Next.js pages (`/`, `/tasks`, `/projects`, `/routine`, `/study`, `/calendar`, `/analytics`, `/notes`, `/settings`, and `/friends/[username]`), several of which are fully reactive to `localStorage` while others display static mock metrics or incomplete stubs.

### What Problem Is It Trying to Solve?
University students operate in a fragmented tool landscape:
1. **Academic scheduling & syllabi** live in university LMS portals, PDFs, or Google Calendar.
2. **Tasks, assignments, and habits** are scattered across Todoist, Notion, sticky notes, or reminder apps.
3. **Engineering/academic project execution** happens across Trello, Jira, GitHub Issues, and Google Docs.
4. **Peer accountability, study groups, and campus networking** happen across WhatsApp, Discord, Slack, and Instagram.
5. **Achievements, hackathons, and portfolios** are retroactively assembled on LinkedIn, GitHub, or static resumes.
6. **AI assistance** lives in disconnected chat tabs (ChatGPT/Claude) with zero awareness of the student's actual timetable, upcoming exams, task backlog, or project deadlines.

Because these tools do not share context, students spend disproportionate energy synchronizing deadlines manually, lose momentum on long-term goals, struggle to find compatible project teammates on campus, and lack a verifiable record of what they actually built and studied over their degree.

### Why Use Uni-Verse Instead of Separate Applications?
Uni-Verse proposes a **unified student knowledge and execution graph** where academic obligations, personal productivity, project collaboration, peer networking, achievement portfolios, and AI guidance share one underlying data model:
- Adding an exam or assignment automatically surfaces deadline risk in your daily task queue, study planner, and calendar.
- Logging a study session or completing a Kanban sprint card automatically updates your subject coverage, analytics, and project milestones—and optionally broadcasts verifiable progress to teammates or peers.
- Completing a collaborative project or hackathon naturally feeds into your verified student portfolio, eliminating manual resume reconstruction.
- Asking the AI assistant *"How should I prepare for finals this week?"* draws directly from your enrolled courses, weak coverage subjects, pending assignments, calendar conflicts, and daily energy routine.

### Who Are Its Intended Users?
1. **Primary Users — University & College Students:**
   - Undergraduate and graduate students (especially STEM, CS, engineering, and design students) juggling coursework, exams, side projects, hackathons, internships, and personal habits.
2. **Secondary Users — Student Teams & Campus Communities:**
   - Capstone groups, hackathon squads, lab partners, and technical clubs collaborating on shared Kanban boards, tasks, and files.
   - Peer learners seeking accountability partners, shared subject study groups, and mentor feedback.
3. **Tertiary / Institutional Users (Long-Term SaaS Expansion):**
   - **Community / Club Moderators:** Managing domain-specific groups (e.g., AI Research, Analog Electronics, Competitive Programming).
   - **University Administrators / Faculty Advisors (Future B2B/Campus Tier):** Verifying academic credentials/badges, publishing official course catalogs/timetables, and sponsoring campus organizations.
   - **Platform Administrators:** Trust & safety, moderation, system health, and tenant management.

### Primary Value Proposition
> **Uni-Verse turns fragmented student life into one connected workspace—unifying academic planning, personal execution, team project collaboration, peer community, verifiable achievement portfolios, and context-aware AI.**

### What Makes Uni-Verse Different from Conventional Student Management Apps?
| Category | Examples | Core Focus | Where Uni-Verse Differs |
|---|---|---|---|
| **Academic Planners** | MyStudyLife, Shovel, Power Planner | Timetables, homework, GPA | Lacks team Kanban collaboration, peer community, portfolios, and AI project planning |
| **General Productivity** | Notion, Todoist, TickTick | Personal docs, lists, tasks | Blank-slate setup tax; no native university structure, social discovery, or verified academic portfolios |
| **Team PM Tools** | Trello, Linear, Jira | Sprint boards & issue tracking | Overbuilt for solo study/habits; disconnected from exams, routines, and campus identity |
| **Professional Social** | LinkedIn, Polywork | Static career showcase | Outcome-only; does not help students execute daily work or collaborate with peers in real time |
| **Uni-Verse** | **Unified Student Ecosystem** | **Execution + Collaboration + Community + Portfolio + AI** | **Connects daily academic/project execution directly to peer collaboration, verified achievements, and personalized AI coaching** |

### What Should the Complete Product Look Like When Fully Developed?
When fully realized, Uni-Verse should be a **multi-tenant, cloud-synchronized SaaS web platform** (with responsive mobile/PWA support) organized around nine tightly integrated pillars:
1. **Verified Student Identity & Campus Onboarding** (`.edu`/institution affiliation, department, semester, skills, privacy controls).
2. **Academic Core** (semesters, enrolled courses, syllabi, timetables, attendance, exams, deadlines, rich markdown notes & attachments).
3. **Personal Productivity Engine** (smart task inbox/priority queues, daily routines with true calendar-day streak history, Pomodoro/focus timer, unified calendar with `.ics` sync).
4. **Collaborative Project Workspaces** (multi-member projects, role-based access, Kanban boards, real-time card comments, subtasks, milestones, file attachments, teammate recruitment).
5. **Student Social Ecosystem** (student directory, bidirectional friendships & asymmetric following, activity feed, interest/course communities, peer discussions, real-time DMs).
6. **Achievement & Shareable Portfolio System** (projects, hackathons, certifications, verified skills, public `/u/[username]` portfolio pages, verification badges).
7. **Context-Aware AI Student Assistant** (natural-language assistant with read/propose tool-calling across tasks, exams, study blocks, and projects—with strict academic integrity and privacy guardrails).
8. **Notification & Reminder Infrastructure** (in-app inbox, real-time push, smart deadline alerts, digests, granular opt-in preferences).
9. **True Data-Driven Analytics & Personalization** (live metrics computed from real sessions/tasks/habits, goal tracking, theme/layout customization, accessible UI).

---

## 2. Relationship Between "Dayflow" and "Uni-Verse"

Git history reveals the exact evolution of this repository:
- **Commit `746cad35` (`2026-10-13 00:08:40 +0530` by Prashant Kumar — `"Initial commit"`):** Created the entire application as **Dayflow**, a single-user productivity, study planner, daily routine, and Kanban UI inspired by three visual design references (explicitly cited in code comments such as `components/layout/RightPanel.tsx`, `components/dashboard/Charts.tsx`, `components/layout/AppSidebar.tsx`, and `app/settings/page.tsx:209`: *"restore default demonstration data from the 3 references"*).
- **Commits `aff52ef`, `16599e1`, `a7aa042`, `a421adc` (`2026-10-13 00:11–00:14 +0530` by Shivam Chaudhary):** Rewrote `README.md` to position the repository as **Uni-Verse — Your All-in-One Student Platform**, expanding the product scope to include peer networking, achievement showcases, student communities, authentication, and AI-powered assistance.

### Contradictions Between `README.md`, Branding, and Source Code

| Dimension | `README.md` Claim / Framing | Actual Source Code Reality | Location Reference |
|---|---|---|---|
| **Product Name & Package** | "Uni-Verse — Your All-in-One Student Platform" | Package named `"dayflow"`, metadata title `"Dayflow — Plan your day..."`, UI badges say `"Dayflow Active Focus"`, `"Dayflow Quick Guide"`, `"Dayflow Cloud"` | `package.json:2`, `app/layout.tsx:5`, `WelcomeHero.tsx:42`, `AppSidebar.tsx:386` |
| **Storage & Event Bus** | Multi-user student ecosystem | `localStorage` keys prefixed `dayflow_*_v1` and DOM events `dayflow-sync`, `dayflow-friends-sync`, `dayflow-chat-sync` | `lib/storage.ts:23-31,48`, `lib/friendsStorage.ts:5-7,38,120` |
| **AI Capabilities** | "Uni-Verse is an AI-powered student platform..." (`README.md:5,45`) | **Zero** AI code, prompts, SDKs, API calls, or AI UI elements exist anywhere in the codebase | Entire codebase (`package.json`, `app/`, `lib/`) |
| **Peer Networking & Chat** | Connect with peers, collaborate, share knowledge | 6 hardcoded static friend records (`DUMMY_FRIENDS`); "Add Friends" only toggles sidebar visibility; chat is single-browser `localStorage` with a hardcoded greeting from `"Prashant"` | `lib/data/friends.ts:62-586`, `AddFriendsModal.tsx`, `lib/friendsStorage.ts:80-123` |
| **Achievement Showcase** | Share academic/extracurricular accomplishments, projects, skills (`README.md:40-43`) | **No** achievements, certifications, skills, or user portfolio pages exist (only static friend read-only project cards) | `types/index.ts`, `components/friends/FriendProjects.tsx` |
| **Animations Stack** | `README.md:67` lists `Framer Motion` for UI animations and transitions | `framer-motion` is installed in `package.json:13`, **imported in 0 files** | `package.json:13`, codebase search |
| **Project Structure Docs** | `README.md:79-95` omits `README` caveats on `/notes` or avatar pack; `public/avatars/README.txt` still calls them `"Dayflow avatars"` | `/notes` page exists but is unlinked anywhere in navigation and unpersisted; avatar pack works in `/settings` | `app/notes/page.tsx`, `components/layout/AppSidebar.tsx`, `public/avatars/README.txt:1` |
| **Hardcoded Persona & Locale** | Generic student platform | Hardcodes `"Prashant"` in hero/calendar/chat and `"Lagos • Perfect weather for deep study"` (`26°`) on Dashboard | `app/page.tsx:45`, `WelcomeHero.tsx:103`, `RightPanel.tsx:75`, `app/calendar/page.tsx:51`, `lib/friendsStorage.ts:99` |

### Recommended Consistent Product Direction
1. **Unify Brand Identity to `Uni-Verse`:** Rename `package.json`, page metadata, copy, storage keys (with one-time `dayflow_*` → `universe_*` migration helper during Phase 0), and sample project names to **Uni-Verse** (or optionally name the personal focus/routine workspace *"Uni-Verse Dayflow"* if you intentionally want to keep the name as a submodule—though full consolidation to **Uni-Verse** avoids user and developer confusion).
2. **Adopt a Pragmatic Build Sequence:** Treat the existing Dayflow UI as the **v0 Design Prototype for the Personal Productivity & Academic Core**, harden and wire its disconnected views to a real PostgreSQL/Next.js backend first (Phases 0–2), then layer Collaboration (Phase 3), Social/Community (Phase 4), Achievements/Portfolios (Phase 5), and grounded AI (Phase 6).

---

## 3. Product Explanations (Multi-Audience)

### One-Sentence Explanation
**Uni-Verse is an AI-powered unified student operating system that connects academic planning, personal productivity, collaborative project workspaces, peer networking, and verified achievement portfolios in one platform.**

### One-Paragraph Explanation
Uni-Verse eliminates the fragmentation of student life by uniting five disconnected workflows—course/study planning, daily task and habit execution, team project management, campus social networking, and portfolio building—into one coherent web platform. Instead of juggling separate apps for calendars, Kanban boards, notes, group chats, and resumes, students manage their classes, assignments, study sessions, and collaborative builds in a single interconnected workspace where every completed task, study block, and shipped project enriches personal analytics, peer accountability, and a shareable achievement portfolio, guided by a context-aware AI assistant.

### Detailed Product Overview
Uni-Verse sits at the intersection of **personal academic OS**, **student collaboration hub**, and **campus social portfolio**:
- **Personal Execution Layer:** Students organize semesters, enrolled subjects, lecture schedules, deadlines, study blocks, notes, tasks, and daily routines inside an approachable, calm workspace with an integrated daily schedule, calendar, and analytics.
- **Collaborative Layer:** Courses and personal initiatives naturally scale into shared team projects with Kanban boards, role permissions, checklists, file attachments, milestones, and live teammate discussions.
- **Social & Community Layer:** Students maintain rich academic/developer profiles, connect with classmates, join interest- or course-based communities, share build logs and wins on a campus feed, find hackathon/project collaborators, and communicate via real-time messaging.
- **Portfolio & Recognition Layer:** Completed projects, certifications, hackathons, and verified skills roll up automatically into a clean public student portfolio URL that peers, club leads, and recruiters can browse.
- **Intelligence Layer:** An AI student assistant has structured, permission-scoped access to the student's courses, deadlines, tasks, and calendar to break down overwhelming assignments, detect deadline collisions, propose realistic weekly study plans, and summarize personal notes—without ever faking data or compromising academic integrity.

### Real-World Use Case
**Scenario: Maya Patel, 3rd-Year Computer Science & Electronics Student during Midterm + Hackathon Week**
- **Monday Morning:** Maya opens Uni-Verse and sees her unified dashboard: 2 high-priority tasks due this week (*Signals Lab Report* and *Backend API Auth*), a deadline warning that her *Machine Learning Midterm* is 6 days away while her ML subject coverage is only 55%, and her morning routine checklist.
- **Monday Afternoon:** She opens the **AI Study Planner** and asks it to rebalance her week around Tuesday's lab and Thursday's hackathon kickoff. The AI proposes three 90-minute ML review blocks in her open calendar gaps; she reviews and approves them with one click.
- **Tuesday:** In her shared **Uni-Verse Project Workspace** (*Campus Transit Tracker*), Maya moves ticket `#42 Implement GTFS Feed Parser` from *To Do* to *In Progress*, checks off two subtasks, attaches a test log, and @mentions her teammate Leo in the card comments. Leo gets an instant notification and replies in the project chat.
- **Weekend:** After their team demos at the campus hackathon and wins Best Technical Execution, Maya logs the award under **Achievements**, attaches her verified project workspace and Devpost link, and shares the milestone to the **CS Builders Community** feed. Her public `/u/maya` portfolio automatically updates with the new project, verified teammates, and skills (`Next.js`, `PostgreSQL`, `Python`).

### Complete User Journey (High-Level Lifecycle)
1. **Discovery & Registration:** Student signs up with email/OAuth and verifies university affiliation (`.edu` or campus invite).
2. **Academic & Profile Onboarding:** Student sets avatar, degree, university, department, current semester, enrolled subjects, skills, and privacy defaults.
3. **Daily Workspace Adoption:** Student imports timetable/deadlines, creates initial tasks/routines, and plans weekly study sessions.
4. **Team Collaboration:** Student creates a project board, invites classmates, assigns Kanban cards, tracks checklists, and chats in real time.
5. **Community & Portfolio Growth:** Student discovers peers in similar courses/interests, joins communities, publishes achievements/certifications, and shares their public portfolio.
6. **Continuous AI & Analytics Loop:** Student reviews weekly velocity, subject hours, and streak trends, using the AI assistant to adapt upcoming plans ahead of exams and project sprints.

---

## 4. Central Concept & Supporting Modules

The **central concept** of Uni-Verse is a **Connected Student Graph** (`Identity ↔ Academics ↔ Execution ↔ Collaboration ↔ Community ↔ Achievements ↔ AI`):

```text
                       ┌────────────────────────┐
                       │   AI Student Assistant  │
                       │ (Context-Aware Planner) │
                       └───────────┬────────────┘
                                   │ reads / proposes across
       ┌───────────────────────────┼───────────────────────────┐
       ▼                           ▼                           ▼
┌──────────────┐          ┌─────────────────┐         ┌──────────────────┐
│ Academic Core│◄────────►│Productivity Core│◄───────►│Project Workspaces│
│ Subjects,    │          │ Tasks, Routines,│         │ Teams, Kanban,   │
│ Exams, Notes │          │ Calendar, Focus │         │ Roles, Files     │
└──────┬───────┘          └────────┬────────┘         └────────┬─────────┘
       │                           │                           │
       └───────────────────────────┼───────────────────────────┘
                                   ▼
                 ┌───────────────────────────────────┐
                 │  Community, Social & Messaging    │
                 │  Friends, Feeds, Groups, Realtime │
                 └─────────────────┬─────────────────┘
                                   ▼
                 ┌───────────────────────────────────┐
                 │   Achievements & Public Portfolio │
                 │   Hackathons, Certs, Skills, URL  │
                 └───────────────────────────────────┘
```

---

## 5. Strict Reality Classification Matrix

Every claim below is strictly verified against the repository source code.

### A. Currently Implemented Functionality (Client-Side Only)
- **Task CRUD (Partial):** Create task (`app/tasks/page.tsx:61-79`, `app/projects/page.tsx:65-90`), toggle completion (`app/tasks/page.tsx:48-52`), delete task (`app/tasks/page.tsx:54-59`), update Kanban status via dropdown or "Next" button (`app/projects/page.tsx:59-63,297-314,371-385`), toggle checklist items & append task comments (`app/projects/page.tsx:92-123`). Persisted in `localStorage` (`dayflow_tasks_v1`).
- **Routine Habit Tracking:** Create routine item, filter by category (`all`, `morning`, `study`, `exercise`, `evening`), toggle completed (adjusts `streak` counter `+/- 1`), delete routine (`app/routine/page.tsx:42-67`). Persisted in `localStorage` (`dayflow_routines_v1`).
- **Study Session Scheduling & Completion:** Schedule study session linked to an existing subject, filter sessions by subject, toggle session completion (`app/study/page.tsx:50-75`). Persisted in `localStorage` (`dayflow_sessions_v1`).
- **Right-Panel Schedule & Deadlines:** Toggle schedule events and deadline reminders complete, quick-add schedule event (`components/layout/RightPanel.tsx:53-80`). Persisted in `localStorage` (`dayflow_schedule_v1`, `dayflow_deadlines_v1`).
- **Profile Name/Role/Tagline/Avatar Customization & Reset:** Edit `name`, `role`, `tagline` (`app/settings/page.tsx:39-51`), select from 144 local avatar assets across 3 categories (`AvatarPickerModal.tsx`), reset primary `localStorage` keys (`lib/storage.ts:185-195`).
- **Friend Sidebar Visibility, Follow Toggle & Local Demo Chat:** Toggle which of the 6 `DUMMY_FRIENDS` appear in sidebar (`FriendsSection.tsx`, `AddFriendsModal.tsx`), toggle follow state (`FriendProfileCard.tsx:36-39`), send local chat messages stored per friend (`MessageModal.tsx`, `lib/friendsStorage.ts`).
- **Static Friend Profile Routes:** Pre-rendered `/friends/[username]` routes for 6 hardcoded friends (`aanya`, `rahul`, `sneha`, `arjun`, `priya`, `kabir`) displaying stats, Recharts productivity chart, activities, projects, and schedule (`app/friends/[username]/page.tsx`, `components/friends/*`).

### B. Partially Implemented Functionality
- **Dashboard Welcome Hero (`app/page.tsx`, `WelcomeHero.tsx`):** `completedTasksCount` and `remainingTasksCount` dynamically reflect `storageService.getTasks()`, **but** `userName="Prashant"` and `studyHoursToday="2h 30m"` are hardcoded in `app/page.tsx:44-45`, and the Lagos weather card (`WelcomeHero.tsx:86-106`) is static.
- **Dashboard Classes Cards (`ClassCards.tsx`):** Reads top 3 `subjects` from `localStorage`, **but** there is **no UI anywhere** to add, edit, or delete subjects (`storage.saveSubjects` has zero callers), and member avatars (`+4`) are hardcoded Unsplash URLs.
- **Calendar & Timetable (`app/calendar/page.tsx` & `RightPanel.tsx`):** Can add and toggle `ScheduleEvent` items in `localStorage`, **but** `/calendar` is hardcoded to **October 2026** (chevron arrows step `selectedDay` rather than months, `hasEvents` highlights hardcoded days `[12, 14, 15, 18, 20]`, and `e.date.endsWith('-' + dayStr)` conflates months). Meanwhile `RightPanel` has `selectedDate` state that does not filter `"Today's Schedule"` and always saves new events to `'2026-10-12'`.
- **Tasks Sidebar Submenu (`AppSidebar.tsx` & `app/tasks/page.tsx`):** Sidebar defines links to `/tasks?view=priority`, `/tasks?view=inbox`, `/tasks?view=activity`, and `/tasks?view=archive` (`AppSidebar.tsx:44-49,212`), **but** `app/tasks/page.tsx` never reads `useSearchParams()`, `/tasks` uses hardcoded `'2026-10-12'` date comparisons for `today`/`upcoming`, and `AppSidebar` active-state highlighting checks `pathname.includes(item.href)` which never matches query strings.
- **Project Board (`app/projects/page.tsx`):** Kanban board works for existing tasks, **but** there is no `Project` entity (projects are free-text strings on `Task`), the filter `<select>` hardcodes 4 project names (omitting `Personal Life`, `General`, and user-typed projects), tasks cannot be edited or deleted in `/projects`, and `loadData` has a stale `selectedTask` closure inside `useEffect`.
- **Study Planner (`app/study/page.tsx`):** Creating/completing study sessions works, **but** completing a session never updates subject `weeklyHours`, `progress`, or `profile.studyHoursTotal`; `"5 Core Subjects Enrolled"` is hardcoded (line 114).
- **Study Notes (`app/notes/page.tsx`):** Supports creating, searching, and deleting notes in memory, **but** the route is completely **orphaned** (zero `<Link href="/notes">` in navigation) and does **not** persist to `localStorage` (resets on page refresh).

### C. UI-Only Functionality (Controls Present, No Real Logic)
- **Top Navbar Global Search (`DashboardLayout.tsx:18`, `TopNavbar.tsx:64-75`):** Typing updates `searchQuery` state in `DashboardLayout`, which is never consumed by any child page.
- **Sidebar Quick-Jump Search Modal (`AppSidebar.tsx:334-379`):** Typing updates `searchQuery`, while the 3 navigation links underneath remain completely static.
- **Notification Bells (`AppSidebar.tsx:94-103,309-331` & `TopNavbar.tsx:87-140`):** Two separate hardcoded notification popovers with fake static alerts and unread dots that never clear.
- **Lessons Material Download (`LessonsTable.tsx:104-112`):** Clicking `"Download"` executes `alert('Downloading slides & notes for ...')`.
- **Analytics Date Range Toggle (`app/analytics/page.tsx:47,72-103`):** Clicking `Last 7 Days` / `Last 30 Days` / `This Month` updates button styles without changing any chart or metric.
- **Routine Focus Mode Card (`app/routine/page.tsx:150-159`):** Static `"Active & On Track"` status badge with pulsing green dot.

### D. Mock / Demo Functionality
- **Dashboard `StatsCard` (`components/dashboard/StatsCard.tsx`):** Always renders static values (`12`, `18.5h`, `4`, `78%`) because `app/page.tsx:49` passes no props.
- **Dashboard `Charts.tsx`:** All 4 visualizations (`ProductivityChart`, `StudyHoursChart`, `WeeklyProgressCard` at `78%`, `TaskDistributionChart`) render static data from `lib/mockData.ts` or inline literals.
- **Analytics Page (`app/analytics/page.tsx`):** All KPI cards (`64.5h`, `86%`, `48 Tasks`, `92 / 100`), `monthData`, `subjectTimeData`, and progress bars (`82%`, `90%`, `94%`) are hardcoded.
- **Dashboard `LessonsTable.tsx`:** Hardcoded 3-row array `lessonsData`.
- **Social Graph (`lib/data/friends.ts` & `lib/friendsStorage.ts`):** 6 hardcoded friend objects with static activity feeds, projects, schedules, and weekly charts; chat starts with scripted greeting `"Hey Prashant! How is your Dayflow routine going today?"`.
- **Weather Widget (`WelcomeHero.tsx:86-106`):** Hardcoded `26° Gentle Showers — Lagos`.

### E. Mentioned in `README.md` / Planned UI Icons, Not Implemented
- **From `README.md:160-173`:**
  - AI Student Assistant & personalized recommendations
  - Smart Task Management reminders & intelligent scheduling
  - Real multi-user Project Collaboration (shared workspaces, invitations, assignments)
  - Student Community (interest groups, discussions, peer learning)
  - Achievement Profiles / Portfolios & skills showcase
  - Notifications engine
  - Authentication & real user accounts
- **From unused code signals:**
  - `app/settings/page.tsx:10-12,15` imports `Bell`, `Palette`, `Shield`, `Sparkles` (suggesting planned Notification, Theme, Privacy/Security, and AI/Pro preference sections that were never built).
  - `components/illustrations/Illustrations.tsx` contains unused `SupportIllustration` (24/7 help) and `UpgradeIllustration` (graduation/achievement cap).

### F. Proposed Future Functionality (Defined in Part 4 & Roadmap)
- Full multi-tenant university identity & `.edu` / SSO verification
- Course, semester, assignment, exam, GPA, and attendance management
- Pomodoro / live focus timer integrated with study logs
- Shared project workspaces with RBAC, real-time board sync, and file vault
- Campus discovery, communities, feeds, reactions, and moderation
- Achievement verification & shareable `/u/[username]` portfolios
- Grounded AI Student Assistant (14 specific workflows)
- Real-time WebSocket chat, push/email notifications, and personal analytics
