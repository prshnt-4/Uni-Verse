# 02 — Complete Repository Audit

## 1. Repository Metadata & Git History

- **Upstream Repository:** `https://github.com/prshnt-4/Uni-Verse`
- **Branch Audited:** `main` (HEAD `a421adccc65a348087c8baacea1794f0bfbf113b`)
- **Commit History (5 commits total, all on `2026-10-13`):**
  1. `746cad35` (*Prashant Kumar*): `Initial commit` — 198 files, 10,385 insertions. Built the entire **Dayflow** Next.js frontend prototype + 144 avatar assets.
  2. `aff52ef0` (*Shivam Chaudhary*): `Revise README with project details and features` — Added 242 lines introducing **Uni-Verse** branding and product vision.
  3. `16599e11` (*Shivam Chaudhary*): `Remove Table of Contents from README`
  4. `a7aa0427` (*Shivam Chaudhary*): `Update README.md`
  5. `a421adcc` (*Shivam Chaudhary*): `Correct typo in README description`

---

## 2. Complete Repository Structure Map

```text
Uni-Verse/
├── .gitignore                          # Standard Next.js/Node ignores (note: next-env.d.ts & *.tsbuildinfo still tracked)
├── README.md                           # 227 lines — Uni-Verse vision, stack table, setup, future roadmap
├── next-env.d.ts                       # 5 lines — Auto-generated Next.js TS definitions (tracked in git)
├── next.config.js                      # 7 lines — reactStrictMode: true, transpilePackages: ['tailwind-merge', 'clsx']
├── package.json                        # 30 lines — Name: "dayflow", Next.js 14.2.24, React 18.3.1, Recharts, Framer Motion
├── package-lock.json                   # 2,048 lines — Lockfile
├── postcss.config.js                   # 6 lines — tailwindcss + autoprefixer
├── tailwind.config.js                  # 70 lines — Custom pastel palette, radii, boxShadow, Plus Jakarta Sans
├── tsconfig.json                       # 26 lines — strict: true, paths: { "@/*": ["./*"] }
├── tsconfig.tsbuildinfo                # Tracked in git despite .gitignore
├── types/
│   └── index.ts                        # 104 lines — Core TypeScript interfaces (Task, RoutineItem, Subject, StudySession, ScheduleEvent, Deadline, UserProfile)
├── app/
│   ├── globals.css                     # 60 lines — Tailwind directives, CSS variables, custom scrollbar, .animate-fade-in
│   ├── layout.tsx                      # 29 lines — Root layout, Dayflow title/metadata, Google Fonts <link>
│   ├── page.tsx                        # 79 lines — "/" Dashboard page
│   ├── tasks/page.tsx                  # 420 lines — "/tasks" Master Task Ledger (list/grid, tabs, create/toggle/delete)
│   ├── projects/page.tsx               # 641 lines — "/projects" 4-column Kanban Board + Task Detail modal
│   ├── routine/page.tsx                # 334 lines — "/routine" Daily Routine checklist & streaks
│   ├── study/page.tsx                  # 384 lines — "/study" Enrolled Subjects & Study Sessions planner
│   ├── calendar/page.tsx               # 337 lines — "/calendar" Monthly Calendar (hardcoded Oct 2026) & day agenda
│   ├── analytics/page.tsx              # 303 lines — "/analytics" Static productivity charts & KPI cards
│   ├── notes/page.tsx                  # 224 lines — "/notes" Orphaned unpersisted Study Notes page
│   ├── settings/page.tsx               # 231 lines — "/settings" Profile editor, avatar picker trigger, demo reset
│   └── friends/
│       └── [username]/page.tsx         # 65 lines — "/friends/[username]" Static-params server wrapper for friend profiles
├── components/
│   ├── avatars/
│   │   ├── AvatarImage.tsx             # 31 lines — <img> wrapper with React error fallback
│   │   └── AvatarPickerModal.tsx       # 184 lines — Accessible tabbed modal over 144 local avatars
│   ├── calendar/
│   │   └── MonthlyCalendar.tsx         # 144 lines — Reusable month calendar widget used in RightPanel
│   ├── dashboard/
│   │   ├── Charts.tsx                  # 320 lines — 4 chart/progress cards (static mockData)
│   │   ├── ClassCards.tsx              # 109 lines — Top 3 subjects gradient cards
│   │   ├── LessonsTable.tsx            # 136 lines — Static lessons ledger with alert() download button
│   │   ├── StatsCard.tsx               # 107 lines — 4 KPI cards (static defaults when no props passed)
│   │   └── WelcomeHero.tsx             # 109 lines — Greeting + live clock + hardcoded Lagos weather card
│   ├── friends/
│   │   ├── AddFriendsModal.tsx         # 122 lines — Toggles visibility of 6 DUMMY_FRIENDS in sidebar
│   │   ├── FriendActivity.tsx          # 77 lines — Friend activity timeline
│   │   ├── FriendAvatar.tsx            # 106 lines — Avatar + online dot + hover tooltip + link
│   │   ├── FriendProductivityChart.tsx # 130 lines — Recharts area chart for friend weeklyProductivity
│   │   ├── FriendProfileCard.tsx       # 157 lines — Friend header, Follow toggle, Message modal trigger
│   │   ├── FriendProfileClient.tsx     # 49 lines — Client layout composing friend sub-components
│   │   ├── FriendProjects.tsx          # 83 lines — Friend project cards with progress bars
│   │   ├── FriendSchedule.tsx          # 75 lines — Friend upcoming schedule list
│   │   ├── FriendStats.tsx             # 80 lines — 4 friend KPI cards
│   │   ├── FriendsSection.tsx          # 94 lines — Sidebar bottom friend avatar grid + '+' button
│   │   └── MessageModal.tsx            # 126 lines — Local-only demo chat modal
│   ├── illustrations/
│   │   └── Illustrations.tsx           # 240 lines — 6 custom SVG components (only 1 used)
│   └── layout/
│       ├── AppSidebar.tsx              # 412 lines — Fixed 220px left nav, Tasks submenu, Friends, 3 modals
│       ├── DashboardLayout.tsx         # 57 lines — Responsive shell (Sidebar + TopNavbar + main + RightPanel)
│       ├── RightPanel.tsx              # 344 lines — 310px right rail (Profile card, Calendar, Today's Schedule, Reminders)
│       └── TopNavbar.tsx               # 201 lines — Mobile menu button, Search input, Date badge, Notifications, Profile menu
├── lib/
│   ├── data/
│   │   ├── avatars.ts                  # 53 lines — Metadata generator for 144 local avatar paths
│   │   └── friends.ts                  # 595 lines — Friend interfaces + 6 rich DUMMY_FRIENDS datasets
│   ├── friendsStorage.ts               # 124 lines — localStorage + CustomEvent helpers for friends/follow/chat
│   ├── mockData.ts                     # 433 lines — Initial seed arrays & static chart datasets
│   ├── storage.ts                      # 196 lines — storageService localStorage CRUD & resetToDefaults
│   └── utils.ts                        # 41 lines — cn(), formatTimeGreeting(), date/time formatters
└── public/
    └── avatars/
        ├── README.txt                  # 7 lines — Explains 3 Dayflow avatar packs
        ├── regular/                    # 48 JPG files (avatar-01.jpg .. avatar-48.jpg)
        ├── anime/                      # 48 JPG files (anime-avatar-01.jpg .. anime-avatar-48.jpg)
        └── japanese-anime/             # 48 JPG files (anime-character-01.jpg .. anime-character-48.jpg)
```

**Absent Infrastructure (Verified):**
- No `app/api/` directory (0 API routes).
- No `middleware.ts` (0 auth/session/route protection).
- No database client, ORM (`prisma`, `drizzle`), or migrations.
- No `.env.example` or environment configuration.
- No ESLint configuration (`.eslintrc.*`) or ESLint packages in `package.json` (despite `"lint": "next lint"` script).
- No test framework (`jest`, `vitest`, `playwright`, `@testing-library/*`) or test files.
- No CI/CD workflows (`.github/workflows/`), `Dockerfile`, or `vercel.json`.

---

## 3. Directory-by-Directory Audit

### `app/` (Application Pages & Styles)
- **Purpose:** Next.js 14 App Router pages, global layout, and base CSS.
- **Responsibilities:** Defines 10 route segments. Nine of ten routes are `'use client'` components wrapped inside `<DashboardLayout>`. Only `app/layout.tsx` and `app/friends/[username]/page.tsx` are Server Components.
- **Important Files:** `app/page.tsx` (`/`), `app/tasks/page.tsx`, `app/projects/page.tsx`, `app/routine/page.tsx`, `app/study/page.tsx`, `app/calendar/page.tsx`, `app/analytics/page.tsx`, `app/notes/page.tsx`, `app/settings/page.tsx`, `app/friends/[username]/page.tsx`.
- **Dependencies:** Imports `@/components/layout/DashboardLayout`, feature components, `@/lib/storage`, `@/lib/data/friends`, `@/types`, `lucide-react`, and `recharts`.
- **Product Contribution:** Provides the full multi-page surface of the prototype.

### `components/layout/`
- **Purpose:** Persistent 3-column desktop / collapsible-mobile application shell.
- **Responsibilities:** Navigation (`AppSidebar`), global header/search/notifications/profile menu (`TopNavbar`), contextual right rail with profile/calendar/schedule/deadlines (`RightPanel`), and ambient background blur shell (`DashboardLayout`).
- **Dependencies:** `@/lib/storage`, `@/lib/utils`, `@/components/avatars/AvatarImage`, `@/components/calendar/MonthlyCalendar`, `@/components/friends/FriendsSection`.
- **Product Contribution:** Gives every route a unified dashboard aesthetic and binds sidebar Friends + right-panel Schedule across all pages.

### `components/dashboard/`
- **Purpose:** Home screen (`/`) widgets.
- **Responsibilities:** Hero greeting + clock + weather (`WelcomeHero`), 4 KPI summary cards (`StatsCard`), 4 productivity/study/task charts (`Charts.tsx`), top 3 course cards (`ClassCards`), and lessons table (`LessonsTable`).
- **Dependencies:** `@/lib/mockData`, `@/lib/utils`, `recharts`, `lucide-react`, `HeroTendingIllustration`.
- **Product Contribution:** Visual showcase of the home workspace, though predominantly driven by static mock data today.

### `components/friends/`
- **Purpose:** Social sidebar tray, friend discovery modal, friend profile dashboard, and local chat modal.
- **Responsibilities:** Renders online indicators, tooltips, weekly productivity charts, project cards, activity logs, schedules, follow toggle, and message modal for static `DUMMY_FRIENDS`.
- **Dependencies:** `@/lib/data/friends`, `@/lib/friendsStorage`, `AvatarImage`, `recharts`.
- **Product Contribution:** Demonstrates the intended social/accountability dimension of Uni-Verse, currently backed by 6 static records and browser-local chat.

### `components/avatars/`, `components/calendar/`, `components/illustrations/`
- **Purpose:** Reusable UI primitives.
- **Responsibilities:** `AvatarImage` handles fallback on image error; `AvatarPickerModal` provides accessible keyboard/ARIA modal selection across 144 local images; `MonthlyCalendar` renders a navigable month grid; `Illustrations.tsx` exports 6 inline SVG illustrations.
- **Product Contribution:** Cleanest reusable UI building blocks in the codebase (`AvatarPickerModal` has proper `role="dialog"`, `aria-modal`, `Escape` handler, and backdrop dismissal—unlike other modals).

### `lib/` & `types/`
- **Purpose:** Domain types, seed data, `localStorage` persistence layer, and formatting utilities.
- **Responsibilities:** `types/index.ts` defines 7 domain interfaces; `lib/storage.ts` provides synchronous read/write wrappers + `dayflow-sync` event dispatch; `lib/friendsStorage.ts` manages sidebar visible friends, follow state, and chat messages; `lib/mockData.ts` & `lib/data/friends.ts` hold all initial/static data.
- **Product Contribution:** Acts as the client-side "database" and event bus for the prototype.

### `public/avatars/`
- **Purpose:** Local static image repository.
- **Responsibilities:** 144 JPEG avatars (48 `regular`, 48 `anime`, 48 `japanese-anime`) referenced via `lib/data/avatars.ts`.
- **Product Contribution:** Eliminates external image dependency for user and friend avatars (though `mockData.ts`, `ClassCards.tsx`, `LessonsTable.tsx`, and `projects/page.tsx` still embed external Unsplash URLs).

---

## 4. Configuration & Dependency Audit

| File / Package | Finding | Risk / Impact |
|---|---|---|
| `package.json:2` | `"name": "dayflow"`, `"version": "0.1.0"` | Brand inconsistency with Uni-Verse |
| `package.json:9` | `"lint": "next lint"`, but **no `eslint` or `eslint-config-next`** in `devDependencies` and no `.eslintrc.*` | Running `npm run lint` prompts interactive ESLint setup or fails in CI |
| `package.json:13` | `"framer-motion": "^11.18.2"` installed, **0 imports anywhere** | Dead dependency adding install/bundle overhead until actually used |
| `package.json:12,19` + `next.config.js:4` | `clsx` and `tailwind-merge` installed + `transpilePackages: ['tailwind-merge', 'clsx']`, yet `cn()` in `lib/utils.ts:4` has **0 callers** | Dead configuration; utility exists unused |
| `tailwind.config.js:27-32` | Defines color token `blueAccent` (NOT `accent-blue`), while CSS vars define `--accent-blue` | **16+ component locations** use `text-accent-blue`, `bg-accent-blue`, `to-accent-blue` which emit **zero CSS** |
| `app/layout.tsx:17-22` | Loads Google Fonts via `<link>` instead of `next/font/google` | Render-blocking external font requests + potential CLS; Next.js lint warns against manual Google Font `<link>` |
| `.gitignore` vs Git Tree | `.gitignore` excludes `next-env.d.ts` and `*.tsbuildinfo`, yet both are committed to `main` | Noisy git diffs on every local TypeScript/Next build |
| `next.config.js` | No `images` config (all images use raw `<img>` tags instead of `next/image`) | No automatic WebP/AVIF optimization or sizing |

---

## 5. Data Flow Trace (UI ↔ Storage Layer)

```text
User Action (e.g., toggle task on /projects)
   │
   ▼
Page Handler (e.g., handleStatusChange in app/projects/page.tsx:59)
   │
   ▼
storageService.updateTaskStatus(id, nextStatus) [lib/storage.ts:58-63]
   ├── 1. localStorage.getItem('dayflow_tasks_v1') -> JSON.parse (or fallback initialTasks)
   ├── 2. Array.map(...) in memory
   ├── 3. localStorage.setItem('dayflow_tasks_v1', JSON.stringify(updated))
   └── 4. window.dispatchEvent(new CustomEvent('dayflow-sync', { detail: { key } }))
           │
           ├── Listener in app/page.tsx:30 -> loadData()
           ├── Listener in app/tasks/page.tsx:44 -> loadData()
           ├── Listener in app/projects/page.tsx:55 -> loadData()  [BUG: stale selectedTask closure]
           ├── Listener in components/layout/TopNavbar.tsx:42 -> syncProfile()
           └── Listener in components/layout/RightPanel.tsx:49 -> loadData()
```

### Non-Persisted / Disconnected Paths
1. `app/notes/page.tsx`: Mutates `useState<Note[]>(initialNotes)` directly. Refreshing `/notes` wipes all added/deleted notes.
2. `components/dashboard/Charts.tsx`, `StatsCard.tsx`, `LessonsTable.tsx`, `app/analytics/page.tsx`: Read hardcoded arrays/numbers directly from `lib/mockData.ts` or local constants—completely bypassed by `storageService` updates.
3. `DashboardLayout.tsx`: Holds `searchQuery` state (`line 18`), passes it to `TopNavbar`, and drops it.

---

## 6. Exhaustive Technical Findings, Bugs & Debt

### A. Broken / Non-Functional Features & Bugs
1. **Broken Query-Param Subnavigation (`AppSidebar.tsx:44-49,177-181,212-218` & `app/tasks/page.tsx`):**
   - Sidebar links to `/tasks?view=priority`, `/tasks?view=inbox`, `/tasks?view=activity`, and `/tasks?view=archive` with hardcoded badges `'13'` and `'2'`.
   - `app/tasks/page.tsx` does not read `useSearchParams()`, so all 4 links render the default `'all'` tab.
   - `usePathname()` returns only the path (`/tasks`), so `pathname.includes('archive')` and `pathname.includes(item.href)` are always `false`.
2. **Broken / Hardcoded Calendar (`app/calendar/page.tsx:22-23,63-71,105-185`):**
   - Locked permanently to **October 2026** (`daysInMonth = 31`, `startDayOffset = 3`, `isToday = day === 12`).
   - `currentDate` state (`line 22`) is never read or updated.
   - `<` and `>` arrows change `selectedDay` (`1..31`), not the month!
   - Event dots and labels are hardcoded (`day === 12 || day === 14 || day === 15 || day === 18 || day === 20`), ignoring newly created events.
   - `e.date.endsWith('-' + dayStr)` (`line 70`) matches the same day number across *any* month.
3. **`RightPanel.tsx` Date Desync (`components/layout/RightPanel.tsx:31,74-75,175`):**
   - `MonthlyCalendar` defaults to real `new Date()` (e.g., Dec 2026) and stores `selectedDate`, yet `"Today's Schedule"` renders all `schedule` items regardless of date, and `handleAddEvent` always saves `date: '2026-10-12'` and `instructor: 'Prashant'`.
4. **Hardcoded Project Filter & Missing Project Model (`app/projects/page.tsx:173-183`):**
   - Filter `<select>` hardcodes `Dayflow Cloud`, `Academic Core`, `AI Research`, `Health & Wellness`. Tasks in `Personal Life` (`t-7` in `mockData.ts:154`), `General` (`app/tasks/page.tsx:71`), or custom project names cannot be filtered!
   - `selectedTask` inside `loadData()` (`app/projects/page.tsx:46-49`) is trapped in a stale `[]`-dependency `useEffect` closure, so external `dayflow-sync` updates do not refresh an open detail modal.
5. **Subject Management Dead End (`app/study/page.tsx` & `lib/storage.ts:126-127`):**
   - `storageService.saveSubjects` exists, but zero UI exists to add, edit, or delete subjects.
   - Header hardcodes `"5 Core Subjects Enrolled"` (`line 114`).
   - Completing a study session does not increment `subject.weeklyHours`, `subject.progress`, or `profile.studyHoursTotal`.
6. **Dashboard Profile & Metrics Desync (`app/page.tsx:41-49` & `WelcomeHero.tsx`):**
   - Changing your name in `/settings` updates `TopNavbar` and `RightPanel`, **not** `WelcomeHero` (because `app/page.tsx:45` passes hardcoded `userName="Prashant"`).
   - `studyHoursToday="2h 30m"` is hardcoded (`app/page.tsx:44`).
   - `StatsCard` (`line 49`) renders static numbers (`12`, `18.5h`, `4`, `78%`) unrelated to `storageService`.
   - `WeeklyProgressCard` (`Charts.tsx:203,220`) computes `circumference = 2 * Math.PI * 40` for an SVG circle with `r="42"` (subtle stroke-dasharray math mismatch).
7. **Orphaned & Ephemeral `/notes` Page (`app/notes/page.tsx`):**
   - Zero `<Link href="/notes">` anywhere in the codebase.
   - Zero `localStorage` persistence.
   - `handleAddNote` uses `setShowAdd(!showAdd)` (`line 65`) instead of `setShowAdd(false)`.
8. **Incomplete Reset (`lib/storage.ts:185-195`):**
   - `storageService.resetToDefaults()` clears the 7 `dayflow_*_v1` keys, **but leaves `dayflow_visible_friends_v1`, `dayflow_friend_status_*`, and `dayflow_chat_*` intact**.
9. **Broken Tailwind Utility Classes Across 15+ Files:**
   - `text-accent-blue`, `bg-accent-blue`, `to-accent-blue` (config defines `blueAccent`, not `accent-blue`).
   - `py-0.2` (`AppSidebar.tsx:197`, `RightPanel.tsx:257`, `app/projects/page.tsx:243`, `FriendsSection.tsx:51`) — non-existent utility.
   - `backdrop-blur-xs` (`AppSidebar.tsx:310`) — non-existent utility.
   - `rounded-br-xs` / `rounded-bl-xs` (`MessageModal.tsx:91-92`) — non-existent utilities.
   - `animate-in`, `fade-in`, `zoom-in-95` (`TopNavbar.tsx`, `FriendAvatar.tsx`, `AddFriendsModal.tsx`, `MessageModal.tsx`, `app/settings/page.tsx`) — requires `tailwindcss-animate`, which is not installed.

### B. Duplicate Functionality
- **Two Notification Popovers:** `AppSidebar.tsx:309-331` (friend updates) vs `TopNavbar.tsx:101-139` (study/streak alerts).
- **Two Global Search Inputs:** `TopNavbar.tsx:64-75` (disconnected state) vs `AppSidebar.tsx:334-379` (static jump links).
- **Two Calendar Implementations:** `components/calendar/MonthlyCalendar.tsx` (dynamic month math) vs `app/calendar/page.tsx` (hardcoded Oct 2026 grid).
- **Two Task Creation Modals:** `app/tasks/page.tsx:321-416` (cannot set project or status) vs `app/projects/page.tsx:512-637` (can set project & status).
- **Two Schedule Creation Modals:** `RightPanel.tsx:274-341` vs `app/calendar/page.tsx:263-333`.
- **Two Reset Demo Data Buttons:** `TopNavbar.tsx:187-193` vs `app/settings/page.tsx:213-219`.

### C. Unused Components, Assets & Dead Imports
- **Unused SVG Illustrations (`components/illustrations/Illustrations.tsx`):** `UmbrellaIllustration`, `StudentLearningIllustration`, `IsometricBooksIllustration`, `SupportIllustration`, `UpgradeIllustration` are exported but never imported anywhere.
- **Unused Utilities & Packages:** `framer-motion` (0 usages), `clsx` & `tailwind-merge` (`cn()` has 0 callers).
- **Unused Lucide/Recharts Imports:** `LogOut`, `CheckCircle2` (`TopNavbar.tsx:11,13`), `LineChart`, `Line`, `Clock`, `TrendingUp`, `Sparkles`, `CheckCircle2` (`Charts.tsx:8-9,25`), `AlertCircle`, `Tag` (`app/tasks/page.tsx:15-16`), `Filter`, `MoreVertical`, `ChevronRight` (`app/projects/page.tsx:13,16-17`), `BookOpen`, `Calendar`, `FileText`, `AlertCircle`, `TrendingUp`, `Sparkles`, `ChevronRight` (`app/study/page.tsx:8-9,12-16`), `LineChartIcon`, `Flame`, `Target`, `Calendar`, `Sparkles`, `PieChart`, `Pie` (`app/analytics/page.tsx:6,8,10,13-14,26-27`), `Bell`, `Palette`, `Shield`, `Sparkles` (`app/settings/page.tsx:10-12,15`), `getCurrentDateFormatted` (`WelcomeHero.tsx:5`).
- **Avatar Collision:** `initialUserProfile` (`lib/mockData.ts:8`) and `DUMMY_FRIENDS[0]` (`aanya`, `lib/data/friends.ts:69`) both default to `regular-01` (`/avatars/regular/avatar-01.jpg`).
- **External Image Dependency:** `lib/mockData.ts`, `ClassCards.tsx`, `LessonsTable.tsx`, and `app/projects/page.tsx` reference external `images.unsplash.com` URLs even though 144 avatars are bundled locally in `public/avatars/`.

### D. Security, Privacy & Architectural Limitations
1. **No Authentication / Authorization:** Anyone opening the app immediately runs as `"Prashant Kumar"`; zero multi-user isolation, zero access checks.
2. **Client-Only Storage Limits:** `localStorage` is synchronous, ~5MB bounded, single-device/single-browser, unencrypted, and exposed to any XSS vector; `friendsStorage` writes dynamic keys without schema validation.
3. **Browser Dialogs:** Native `alert()` (`LessonsTable.tsx:106`) and `confirm()` (`TopNavbar.tsx:47`, `app/tasks/page.tsx:55`, `app/routine/page.tsx:49`, `app/settings/page.tsx:54`) block the UI thread and fail WCAG/mobile UX standards.
4. **No Input Validation or Error Boundaries:** No Zod/schema validation on forms or `JSON.parse` shapes; malformed `localStorage` values could crash components without React Error Boundaries.
5. **Hardcoded Sample Dates:** `'2026-10-12'` through `'2026-10-24'` permeate `mockData.ts`, `tasks/page.tsx`, `calendar/page.tsx`, and `RightPanel.tsx`, causing date filters (`today`, `upcoming`) to behave weirdly on any other calendar date.
6. **Zero Automated Quality Gates:** No unit/integration/E2E tests, no ESLint config, no CI verification.
