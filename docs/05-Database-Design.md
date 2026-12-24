# 05 — Complete Data Model & Database Design

## 1. Schema Design Philosophy & Storage Separation Strategy

Uni-Verse requires strict referential integrity across identity, academics, tasks, collaborations, social relationships, and permissions, alongside fast search, ephemeral realtime presence, and binary file storage.

### What Connects via Relational Database (PostgreSQL) vs Separate Storage
1. **PostgreSQL Relational Tables (Core Transactional & Social Graph):**
   - Identity, institutional hierarchy (`University` → `Department` → `Course` → `Semester` → `Subject`), productivity records (`Task`, `Project`, `Routine`, `Habit`, `StudySession`, `CalendarEvent`, `Deadline`, `Assignment`, `Note`), collaboration (`Team`, `ProjectMember`), social graph (`FriendRelationship`, `Post`, `Comment`, `Reaction`, `Community`), messaging metadata/messages, `Notification`, `Achievement`, `Certification`, `Skill`, `AIConversation`, `AIRecommendation`, `UserPreference`.
   - **Reasoning:** These entities exhibit strong ownership checks, many-to-many memberships, cascading deletes, and transactional invariants (e.g., completing a `StudySession` updating a `Subject` rollup, or accepting a project invitation inserting `ProjectMember`).
2. **PostgreSQL `JSONB` & `pgvector` Extensions (Avoid Unnecessary EAV Tables):**
   - `UserPreference` stores dashboard widget layout & notification channel matrix as validated JSONB instead of dozens of key-value rows.
   - `AIRecommendation.payload_json` stores structured draft proposals (`StudySession[]`, `TaskChecklistItem[]`) cleanly before user approval.
   - `Note.embedding` (`vector(1536)`) lives directly alongside `Note` rows in PostgreSQL via `pgvector`, guaranteeing authorization (`WHERE user_id = $1`) happens in the exact same SQL query as semantic similarity ranking.
3. **Separate Object Storage (Cloudflare R2 / AWS S3):**
   - **Never store binary blobs in PostgreSQL.** `Attachment` stores metadata (`storage_key`, `mime_type`, `byte_size`, `checksum`, `visibility`) while file bytes reside in S3/R2 served via short-lived presigned URLs.
4. **Separate In-Memory Store (Redis):**
   - **Online presence (`online_status`, `last_seen_at` heartbeats), typing indicators, WebSocket socket mappings, and API rate-limit counters** are volatile high-write churn and belong in Redis (with TTLs), not PostgreSQL rows.
5. **Eliminating Redundant Entities (Schema Consolidation Decisions):**
   - **Tasks, Assignments & Deadlines:** Rather than duplicating title/dueDate across three disconnected tables, `Assignment` represents an academic deliverable tied to a `Subject` (syllabus weight, grade, submission status) and links `1:1` or `1:N` to executable `Task` items; `Deadline` serves either as a lightweight milestone/exam marker (`Subject` or `Project` scoped) or unified calendar-deadline projection so every due item appears consistently across Dashboard, Calendar, and Risk Detection.
   - **Routines vs Habits:** `Routine` models scheduled time-of-day blocks (`morning`/`study`/`exercise`/`evening` from existing `RoutineItem`), while `Habit` models daily/weekly recurring behavioral targets (e.g., *"Drink 2L water"*, *"30m LeetCode"*) tracked via date-stamped `HabitLog` / `RoutineLog` completions (fixing the naive `streak +/- 1` bug in `lib/storage.ts:96-100`).
   - **Comments & Reactions (Polymorphic / Typed Parent Pattern):** A single `Comment` entity with validated target references (`post_id`, `task_id`, `project_id`) or explicit nullable FKs with a SQL `CHECK` constraint prevents maintaining 3 identical comment tables while preserving database FK integrity.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--|| STUDENT_PROFILES : "has"
    USERS ||--|| USER_PREFERENCES : "configures"
    UNIVERSITIES ||--o{ DEPARTMENTS : "contains"
    UNIVERSITIES ||--o{ STUDENT_PROFILES : "enrolls"
    DEPARTMENTS ||--o{ COURSES : "offers"
    COURSES ||--o{ SUBJECTS : "instantiates"
    USERS ||--o{ SEMESTERS : "tracks"
    SEMESTERS ||--o{ SUBJECTS : "groups"
    USERS ||--o{ SUBJECTS : "studies"

    USERS ||--o{ PROJECTS : "owns"
    TEAMS ||--o{ PROJECTS : "collaborates_on"
    USERS ||--o{ TEAMS : "creates"
    TEAMS ||--o{ TEAM_MEMBERS : "has"
    USERS ||--o{ TEAM_MEMBERS : "joins"
    PROJECTS ||--o{ PROJECT_MEMBERS : "grants_access"
    USERS ||--o{ PROJECT_MEMBERS : "participates"

    PROJECTS ||--o{ TASKS : "contains"
    SUBJECTS ||--o{ TASKS : "links"
    ASSIGNMENTS ||--o{ TASKS : "breaks_into"
    USERS ||--o{ TASKS : "owns_or_creates"
    SUBJECTS ||--o{ ASSIGNMENTS : "assigns"
    SUBJECTS ||--o{ STUDY_SESSIONS : "tracks"
    SUBJECTS ||--o{ NOTES : "documents"
    PROJECTS ||--o{ NOTES : "documents"
    USERS ||--o{ ROUTINES : "schedules"
    USERS ||--o{ HABITS : "tracks"
    USERS ||--o{ CALENDAR_EVENTS : "plans"
    USERS ||--o{ DEADLINES : "monitors"

    USERS ||--o{ ATTACHMENTS : "uploads"
    TASKS ||--o{ ATTACHMENTS : "attaches"
    NOTES ||--o{ ATTACHMENTS : "attaches"
    ASSIGNMENTS ||--o{ ATTACHMENTS : "attaches"

    USERS ||--o{ FRIEND_RELATIONSHIPS : "initiates_or_receives"
    USERS ||--o{ POSTS : "publishes"
    COMMUNITIES ||--o{ POSTS : "hosts"
    COMMUNITIES ||--o{ COMMUNITY_MEMBERS : "enrolls"
    USERS ||--o{ COMMUNITY_MEMBERS : "joins"
    POSTS ||--o{ COMMENTS : "receives"
    TASKS ||--o{ COMMENTS : "discusses"
    POSTS ||--o{ REACTIONS : "receives"
    COMMENTS ||--o{ REACTIONS : "receives"

    USERS ||--o{ MESSAGES : "sends_or_receives"
    PROJECTS ||--o{ MESSAGES : "hosts_channel"
    USERS ||--o{ NOTIFICATIONS : "receives"

    USERS ||--o{ ACHIEVEMENTS : "earns"
    USERS ||--o{ CERTIFICATIONS : "holds"
    SKILLS ||--o{ USER_SKILLS : "tagged_in"
    USERS ||--o{ USER_SKILLS : "possesses"
    PROJECTS ||--o{ ACHIEVEMENTS : "evidences"

    USERS ||--o{ AI_CONVERSATIONS : "starts"
    AI_CONVERSATIONS ||--o{ AI_RECOMMENDATIONS : "produces"

    USERS {
        uuid id PK
        varchar email UK
        varchar username UK
        varchar password_hash
        enum global_role
        boolean email_verified
        timestamptz created_at
    }
    STUDENT_PROFILES {
        uuid id PK
        uuid user_id FK
        uuid university_id FK
        uuid department_id FK
        varchar full_name
        varchar tagline
        varchar avatar_url
        enum visibility
    }
    UNIVERSITIES {
        uuid id PK
        varchar name
        varchar domain UK
        varchar country
        boolean verified_partner
    }
    DEPARTMENTS {
        uuid id PK
        uuid university_id FK
        varchar name
        varchar code
    }
    COURSES {
        uuid id PK
        uuid department_id FK
        varchar code
        varchar title
        int default_credits
    }
    SEMESTERS {
        uuid id PK
        uuid user_id FK
        varchar name
        date start_date
        date end_date
        boolean is_current
    }
    SUBJECTS {
        uuid id PK
        uuid user_id FK
        uuid semester_id FK
        uuid course_id FK
        varchar code
        varchar name
        float target_weekly_hours
    }
    TEAMS {
        uuid id PK
        uuid owner_id FK
        varchar name
        varchar slug UK
    }
    TEAM_MEMBERS {
        uuid id PK
        uuid team_id FK
        uuid user_id FK
        enum role
    }
    PROJECTS {
        uuid id PK
        uuid owner_id FK
        uuid team_id FK
        varchar title
        enum visibility
        enum status
    }
    PROJECT_MEMBERS {
        uuid id PK
        uuid project_id FK
        uuid user_id FK
        enum role
    }
    TASKS {
        uuid id PK
        uuid user_id FK
        uuid project_id FK
        uuid subject_id FK
        uuid assignment_id FK
        int task_number
        varchar title
        enum priority
        enum status
        timestamptz due_at
    }
    ASSIGNMENTS {
        uuid id PK
        uuid user_id FK
        uuid subject_id FK
        varchar title
        enum type
        float weight_percent
        timestamptz due_at
    }
    STUDY_SESSIONS {
        uuid id PK
        uuid user_id FK
        uuid subject_id FK
        varchar topic
        timestamptz starts_at
        int duration_minutes
        boolean completed
    }
    ROUTINES {
        uuid id PK
        uuid user_id FK
        varchar title
        enum category
        time scheduled_time
        int current_streak
    }
    HABITS {
        uuid id PK
        uuid user_id FK
        varchar title
        enum frequency
        int target_per_period
        int current_streak
    }
    CALENDAR_EVENTS {
        uuid id PK
        uuid user_id FK
        uuid subject_id FK
        uuid project_id FK
        varchar title
        enum category
        timestamptz starts_at
        timestamptz ends_at
    }
    DEADLINES {
        uuid id PK
        uuid user_id FK
        uuid subject_id FK
        uuid project_id FK
        varchar title
        enum priority
        timestamptz due_at
        boolean completed
    }
    NOTES {
        uuid id PK
        uuid user_id FK
        uuid subject_id FK
        uuid project_id FK
        varchar title
        text content_markdown
        boolean is_public
    }
    ATTACHMENTS {
        uuid id PK
        uuid uploader_id FK
        uuid task_id FK
        uuid note_id FK
        uuid assignment_id FK
        varchar storage_key
        varchar mime_type
        bigint byte_size
    }
    FRIEND_RELATIONSHIPS {
        uuid id PK
        uuid requester_id FK
        uuid addressee_id FK
        enum kind
        enum status
    }
    COMMUNITIES {
        uuid id PK
        uuid creator_id FK
        uuid university_id FK
        varchar slug UK
        varchar name
        enum visibility
    }
    COMMUNITY_MEMBERS {
        uuid id PK
        uuid community_id FK
        uuid user_id FK
        enum role
    }
    POSTS {
        uuid id PK
        uuid author_id FK
        uuid community_id FK
        uuid project_id FK
        text body
        enum visibility
    }
    COMMENTS {
        uuid id PK
        uuid author_id FK
        uuid post_id FK
        uuid task_id FK
        uuid parent_comment_id FK
        text body
    }
    REACTIONS {
        uuid id PK
        uuid user_id FK
        uuid post_id FK
        uuid comment_id FK
        enum kind
    }
    MESSAGES {
        uuid id PK
        uuid sender_id FK
        uuid recipient_id FK
        uuid project_id FK
        text body
        timestamptz read_at
    }
    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        uuid actor_id FK
        enum kind
        varchar target_url
        boolean is_read
    }
    ACHIEVEMENTS {
        uuid id PK
        uuid user_id FK
        uuid project_id FK
        varchar title
        enum category
        enum verification_status
    }
    CERTIFICATIONS {
        uuid id PK
        uuid user_id FK
        varchar name
        varchar issuer
        varchar credential_url
    }
    SKILLS {
        uuid id PK
        varchar name UK
        varchar slug UK
        varchar category
    }
    USER_SKILLS {
        uuid id PK
        uuid user_id FK
        uuid skill_id FK
        enum proficiency
        int endorsements_count
    }
    AI_CONVERSATIONS {
        uuid id PK
        uuid user_id FK
        varchar title
        varchar model
    }
    AI_RECOMMENDATIONS {
        uuid id PK
        uuid user_id FK
        uuid conversation_id FK
        enum kind
        jsonb payload_json
        enum status
    }
    USER_PREFERENCES {
        uuid id PK
        uuid user_id FK
        varchar theme
        varchar timezone
        jsonb notification_settings
        boolean ai_enabled
    }
```

---

## 3. Detailed Entity Specifications (All Required Entities)

Every entity below specifies: **Description**, **Important Fields**, **Primary Key (PK)**, **Foreign Keys (FK)**, **Relationships**, **Validation Rules**, **Ownership**, and **Access Permissions**.

### Group A: Identity, Institutional Structure & Preferences

#### 1. `User` (`users`)
- **Description:** Core authentication and account identity record (replaces implicit single-user assumption).
- **Important Fields:** `id`, `email` (unique, lowercase), `username` (unique slug `[a-z0-9_-]{3,30}`), `password_hash` (nullable for OAuth-only), `global_role` (`student | moderator | university_admin | platform_admin`), `email_verified_at`, `university_verified_at`, `status` (`active | suspended | pending_deletion`), `last_active_at`, `created_at`, `updated_at`.
- **PK:** `id` (`uuid`). **FKs:** None.
- **Relationships:** `1:1` `StudentProfile`, `1:1` `UserPreference`, `1:N` `AccountSession`, `OAuthAccount`, `Task`, `Project`, `Post`, `Achievement`, `Notification`.
- **Validation Rules:** Valid RFC email; unique lowercase `username`; password >= 10 chars pre-hash (Argon2id); reserved usernames blocked (`admin`, `api`, `settings`, `friends`, `projects`, etc.).
- **Ownership:** Self (account owner) & Platform Admin.
- **Access Permissions:** Private fields (`email`, `password_hash`) readable only by owner & auth system; public `username` exposed per `StudentProfile.visibility`.

*(Supporting Auth Tables — `OAuthAccount` `(provider, provider_account_id -> user_id)` and `AccountSession` `(token_hash, user_id, expires_at, revoked_at)` handle multi-provider login & server-side session revocation without bloating `User`.)*

#### 2. `StudentProfile` (`student_profiles`)
- **Description:** Public/campus-facing identity, academic affiliation, and portfolio bio (evolves existing `UserProfile` in `types/index.ts:96-104`).
- **Important Fields:** `id`, `user_id` (unique), `university_id` (nullable), `department_id` (nullable), `full_name`, `role_headline` (e.g. `"CS Junior • ML & Systems"`), `tagline`, `bio`, `avatar_url`, `academic_year`, `graduation_year`, `current_semester_label`, `visibility` (`public | university | friends | private`), `portfolio_enabled` (boolean), `location_city` (optional, replaces hardcoded `"Lagos"`), `updated_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `university_id -> universities.id`, `department_id -> departments.id`.
- **Relationships:** `1:1` `User`; `N:1` `University`, `Department`; `1:N` `UserSkill`.
- **Validation Rules:** `full_name` 2–80 chars; `tagline` <= 140 chars; `bio` <= 1000 chars; `avatar_url` must be bundled `/avatars/...` path or verified CDN URL.
- **Ownership:** `user_id`.
- **Access Permissions:** Write: owner only. Read: governed by `visibility` (`public`: anyone, `university`: verified same-`university_id`, `friends`: accepted friends, `private`: owner only).

#### 3. `University` (`universities`)
- **Description:** Normalized educational institution catalog for campus discovery, domain verification, and institutional communities.
- **Important Fields:** `id`, `name`, `short_name`, `domain` (unique e.g. `mit.edu`), `country_code`, `city`, `logo_url`, `verified_partner` (boolean), `created_at`.
- **PK:** `id` (`uuid`). **FKs:** None.
- **Relationships:** `1:N` `Department`, `StudentProfile`, `Community`.
- **Validation Rules:** `name` 2–160 chars; `domain` valid hostname format; unique `(name, country_code)` or `domain`.
- **Ownership:** Platform-managed (seeded + verified by Platform/University Admins; students can request/select unverified fallback).
- **Access Permissions:** Read: public/authenticated. Write: `platform_admin` (or `university_admin` for own institution metadata).

#### 4. `Department` (`departments`)
- **Description:** Academic department within a university (e.g., *Computer Science & Engineering*, *Electrical Engineering*).
- **Important Fields:** `id`, `university_id`, `name`, `code` (e.g., `CSE`), `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `university_id -> universities.id`.
- **Relationships:** `N:1` `University`; `1:N` `Course`, `StudentProfile`.
- **Validation Rules:** Unique `(university_id, code)`; `name` 2–120 chars.
- **Ownership:** University/Platform catalog.
- **Access Permissions:** Read: authenticated; Write: `university_admin` (own university) or `platform_admin`.

#### 5. `Course` (`courses`)
- **Description:** Reusable institutional course template (e.g., `CS 440: Machine Learning`) so classmates taking the same course can discover study groups, whereas `Subject` is the student's personal enrollment instance.
- **Important Fields:** `id`, `department_id` (nullable), `university_id` (nullable), `code`, `title`, `description`, `default_credits`, `is_official` (boolean).
- **PK:** `id` (`uuid`). **FKs:** `department_id -> departments.id`, `university_id -> universities.id`.
- **Relationships:** `N:1` `Department`, `University`; `1:N` `Subject`.
- **Validation Rules:** `code` 2–20 chars; `title` 2–150 chars; `default_credits` 0–12.
- **Ownership:** University/Platform (official) or crowdsourced template.
- **Access Permissions:** Read: authenticated; Write official courses: `university_admin`/`platform_admin`.

#### 6. `Semester` (`semesters`)
- **Description:** Academic term belonging to a student (e.g., `Fall 2026`, `Spring 2027`) for grouping subjects, deadlines, and GPA/analytics periods.
- **Important Fields:** `id`, `user_id`, `name`, `start_date`, `end_date`, `is_current` (boolean), `target_gpa`, `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`.
- **Relationships:** `N:1` `User`; `1:N` `Subject`.
- **Validation Rules:** `end_date > start_date`; at most one `is_current = true` per `user_id` (partial unique index).
- **Ownership:** `user_id`.
- **Access Permissions:** Private to `user_id` (owner read/write only).

#### 7. `Subject` (`subjects`)
- **Description:** A student's personal enrolled subject/course instance for a semester (evolves `Subject` in `types/index.ts:46-59`).
- **Important Fields:** `id`, `user_id`, `semester_id` (nullable), `course_id` (nullable), `name`, `code`, `instructor`, `color_token`, `target_weekly_hours`, `exam_date`, `attendance_attended`, `attendance_total`, `syllabus_progress_pct`, `created_at`, `updated_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `semester_id -> semesters.id`, `course_id -> courses.id`.
- **Relationships:** `N:1` `User`, `Semester`, `Course`; `1:N` `Assignment`, `StudySession`, `Task`, `Note`, `Deadline`, `CalendarEvent`.
- **Validation Rules:** `name` 1–120 chars; `target_weekly_hours` >= 0 and <= 80; `syllabus_progress_pct` 0–100.
- **Ownership:** `user_id`.
- **Access Permissions:** Read/Write: `user_id` only (optional aggregate course codes shared in study-group matching only if user opts in).

#### 8. `UserPreference` (`user_preferences`)
- **Description:** Persistent personalization, theme, accessibility, notification, and AI consent settings.
- **Important Fields:** `id`, `user_id` (unique), `theme` (`lavender_light | midnight_dark | system`), `timezone` (IANA string e.g. `Asia/Kolkata`), `week_start_day` (`monday | sunday`), `daily_study_goal_minutes`, `reduced_motion` (boolean), `dashboard_layout_json` (JSONB), `notification_settings_json` (JSONB), `ai_assistant_enabled` (boolean), `ai_context_opt_in` (boolean), `updated_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`.
- **Relationships:** `1:1` `User`.
- **Validation Rules:** Valid IANA timezone; `daily_study_goal_minutes` 0–960; strict Zod schema for JSONB fields.
- **Ownership:** `user_id`.
- **Access Permissions:** Strictly private (`user_id` only).

---

### Group B: Productivity & Academic Execution

#### 9. `Task` (`tasks`)
- **Description:** Core actionable work item across academic, personal, and collaborative projects (evolves `Task` in `types/index.ts:20-34`).
- **Important Fields:** `id`, `user_id` (creator/owner), `project_id` (nullable), `subject_id` (nullable), `assignment_id` (nullable), `task_number` (sequential per project or user), `title`, `description`, `category` (`study | projects | personal | exercise`), `priority` (`high | medium | low`), `status` (`backlog | todo | in_progress | completed | archived`), `position` (integer/float for Kanban ordering), `estimated_minutes`, `due_at`, `completed_at`, `archived_at`, `created_at`, `updated_at`. *(Normalized child tables: `TaskChecklistItem` `(id, task_id, text, completed, position)` and `TaskAssignee` `(task_id, user_id)` replace embedded JSON arrays from `types/index.ts` so multi-user assignment & relational integrity work cleanly.)*
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `project_id -> projects.id`, `subject_id -> subjects.id`, `assignment_id -> assignments.id`.
- **Relationships:** `N:1` `User`, `Project`, `Subject`, `Assignment`; `1:N` `TaskChecklistItem`, `TaskAssignee`, `Comment`, `Attachment`.
- **Validation Rules:** `title` 1–200 chars; `description` <= 5000 chars; `estimated_minutes` 1–2400; `completed_at` set iff `status = 'completed'`.
- **Ownership:** `user_id` (for personal tasks) or `Project` workspace (for project tasks).
- **Access Permissions:** Personal task (`project_id IS NULL`): owner only. Project task: governed by `ProjectMember` role (`viewer` read, `collaborator+` create/update, `owner/maintainer` or creator delete).

#### 10. `Assignment` (`assignments`)
- **Description:** Graded academic deliverable belonging to a `Subject` (homework, lab report, term paper, quiz).
- **Important Fields:** `id`, `user_id`, `subject_id`, `title`, `description`, `assignment_type` (`homework | lab | essay | quiz | exam_prep`), `due_at`, `weight_percent`, `score_achieved`, `max_score`, `submission_status` (`not_started | in_progress | submitted | graded`), `created_at`, `updated_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `subject_id -> subjects.id`.
- **Relationships:** `N:1` `User`, `Subject`; `1:N` `Task`, `Attachment`.
- **Validation Rules:** `weight_percent` 0–100; `score_achieved <= max_score`; `due_at` required.
- **Ownership:** `user_id`.
- **Access Permissions:** Strictly private to `user_id`.

#### 11. `Routine` (`routines`)
- **Description:** Time-anchored daily routine step (e.g., `07:00 AM Wake up & Hydrate`), preserving existing `RoutineItem` model with a real `RoutineLog` history table.
- **Important Fields:** `id`, `user_id`, `title`, `scheduled_time` (`HH:MM`), `category` (`morning | study | exercise | evening`), `notes`, `is_active` (boolean), `current_streak`, `longest_streak`, `created_at`. *(Child table `RoutineLog(id, routine_id, completed_on_date, completed_at)` with `UNIQUE(routine_id, completed_on_date)` prevents duplicate streak inflation.)*
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`.
- **Relationships:** `N:1` `User`; `1:N` `RoutineLog`.
- **Validation Rules:** `title` 1–140 chars; valid `HH:MM`; one completion log per user-local calendar day.
- **Ownership:** `user_id`.
- **Access Permissions:** Private to `user_id`.

#### 12. `Habit` (`habits`)
- **Description:** Flexible daily/weekly behavioral goal not necessarily bound to a fixed clock time (e.g., *"Solve 2 DSA problems 5x/week"*, *"Read 20 pages daily"*).
- **Important Fields:** `id`, `user_id`, `title`, `frequency` (`daily | weekly`), `target_count_per_period`, `unit_label`, `current_streak`, `longest_streak`, `is_archived`, `created_at`. *(Tracked via `HabitLog(id, habit_id, logged_date, value_count)`.)*
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`.
- **Relationships:** `N:1` `User`; `1:N` `HabitLog`.
- **Validation Rules:** `target_count_per_period` >= 1; `logged_date` not in distant future.
- **Ownership:** `user_id`.
- **Access Permissions:** Private to `user_id`.

#### 13. `StudySession` (`study_sessions`)
- **Description:** Planned or completed deep-focus academic block tied to a subject (evolves `StudySession` in `types/index.ts:61-72`).
- **Important Fields:** `id`, `user_id`, `subject_id`, `topic`, `starts_at`, `ends_at`, `duration_minutes`, `actual_minutes`, `mode` (`planned | pomodoro | deep_work`), `focus_rating` (1–5 nullable), `completed` (boolean), `notes`, `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `subject_id -> subjects.id`.
- **Relationships:** `N:1` `User`, `Subject`; optional `1:1` `CalendarEvent`.
- **Validation Rules:** `ends_at > starts_at`; `duration_minutes` 5–720; `focus_rating` 1–5.
- **Ownership:** `user_id`.
- **Access Permissions:** Private to `user_id` (aggregated hours only surfaced to friends if user enables productivity sharing in `UserPreference`).

#### 14. `CalendarEvent` (`calendar_events`)
- **Description:** Unified calendar slot representing classes, study blocks, project meetings, workouts, or personal events (replaces static `ScheduleEvent` in `types/index.ts:74-85`).
- **Important Fields:** `id`, `user_id`, `subject_id` (nullable), `project_id` (nullable), `study_session_id` (nullable), `title`, `category` (`class | study | project | workout | exam | personal`), `starts_at`, `ends_at`, `location_room`, `instructor`, `recurrence_rrule` (nullable iCalendar RRULE), `completed` (boolean), `external_ics_uid` (nullable).
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `subject_id -> subjects.id`, `project_id -> projects.id`, `study_session_id -> study_sessions.id`.
- **Relationships:** `N:1` `User`, `Subject`, `Project`, `StudySession`.
- **Validation Rules:** `ends_at > starts_at`; valid RFC 5545 `RRULE` if recurring.
- **Ownership:** `user_id` (or `Project` shared milestone when `project_id` set).
- **Access Permissions:** Owner read/write; project events readable by `ProjectMember`s; friend schedule view only exposes non-sensitive class/public slots if user permits.

#### 15. `Deadline` (`deadlines`)
- **Description:** High-visibility academic/project due-date tracker powering dashboard Reminders, calendar badges, and AI deadline risk warnings (evolves `Deadline` in `types/index.ts:87-94`).
- **Important Fields:** `id`, `user_id`, `subject_id` (nullable), `project_id` (nullable), `title`, `due_at`, `priority` (`high | medium | low`), `kind` (`exam | submission | milestone | personal`), `completed` (boolean), `completed_at`, `reminder_offsets_minutes` (`int[]` e.g. `[1440, 120]`).
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `subject_id -> subjects.id`, `project_id -> projects.id`.
- **Relationships:** `N:1` `User`, `Subject`, `Project`.
- **Validation Rules:** `title` 1–160 chars; `due_at` required; `reminder_offsets_minutes` each >= 5.
- **Ownership:** `user_id`.
- **Access Permissions:** Owner read/write; shared project deadlines readable by `ProjectMember`s.

#### 16. `Note` (`notes`)
- **Description:** Persistent study note / knowledge-base document (replaces ephemeral `Note` in `app/notes/page.tsx:7-14`).
- **Important Fields:** `id`, `user_id`, `subject_id` (nullable), `project_id` (nullable), `title`, `content_markdown`, `tags` (`varchar[]`), `color_theme`, `is_pinned` (boolean), `is_shared_with_project` (boolean), `embedding` (`vector(1536)` nullable for semantic search/AI RAG), `created_at`, `updated_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `subject_id -> subjects.id`, `project_id -> projects.id`.
- **Relationships:** `N:1` `User`, `Subject`, `Project`; `1:N` `Attachment`.
- **Validation Rules:** `title` 1–160 chars; `content_markdown` <= 100,000 chars; <= 10 tags per note.
- **Ownership:** `user_id`.
- **Access Permissions:** Private to `user_id` unless `project_id` is set AND `is_shared_with_project = true` (readable by `ProjectMember`s).

#### 17. `Attachment` (`attachments`)
- **Description:** Metadata pointer to files stored in S3/R2 (lecture PDFs, lab reports, task assets, certificates).
- **Important Fields:** `id`, `uploader_id`, `task_id` (nullable), `note_id` (nullable), `assignment_id` (nullable), `achievement_id` (nullable), `message_id` (nullable), `original_filename`, `storage_key` (unique), `mime_type`, `byte_size`, `sha256_checksum`, `scan_status` (`pending | clean | quarantined`), `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `uploader_id -> users.id`, `task_id -> tasks.id`, `note_id -> notes.id`, `assignment_id -> assignments.id`, `achievement_id -> achievements.id`, `message_id -> messages.id`.
- **Relationships:** Belongs to `User` (`uploader_id`) and exactly one parent entity (`CHECK` constraint).
- **Validation Rules:** Allowed MIME whitelist (`pdf`, `png`, `jpg`, `webp`, `md`, `txt`, `docx`, `zip`); `byte_size <= 25MB`; sanitized filename.
- **Ownership:** `uploader_id` / parent entity owner.
- **Access Permissions:** Inherited strictly from the parent entity (`Task`, `Note`, `Assignment`, `Achievement`, `Message`) via short-lived presigned GET URLs; quarantined files cannot be downloaded.

---

### Group C: Teams & Project Collaboration

#### 18. `Team` (`teams`)
- **Description:** Reusable student squad / hackathon team / club unit that can own multiple projects over time.
- **Important Fields:** `id`, `owner_id`, `name`, `slug` (unique), `description`, `avatar_url`, `university_id` (nullable), `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `owner_id -> users.id`, `university_id -> universities.id`.
- **Relationships:** `N:1` `User` (owner); `1:N` `TeamMember`, `Project`.
- **Validation Rules:** `name` 2–80 chars; unique slug.
- **Ownership:** `owner_id`.
- **Access Permissions:** Team members read; `owner`/`admin` team roles update membership & settings.

#### 19. `TeamMember` (`team_members`)
- **Description:** Membership and role assignment inside a `Team`.
- **Important Fields:** `id`, `team_id`, `user_id`, `role` (`owner | admin | member`), `joined_at`.
- **PK:** `id` (`uuid`). **FKs:** `team_id -> teams.id`, `user_id -> users.id`.
- **Relationships:** `N:1` `Team`, `User`. Unique `(team_id, user_id)`.
- **Validation Rules:** At least one `owner` must remain on every active team.
- **Ownership:** `Team`.
- **Access Permissions:** Visible to team members; mutated only by team `owner`/`admin` (or self leave).

#### 20. `Project` (`projects`)
- **Description:** First-class personal or collaborative project workspace (replaces bare string `task.project` in `types/index.ts:29`).
- **Important Fields:** `id`, `owner_id`, `team_id` (nullable), `title`, `slug`, `description`, `category`, `visibility` (`private | team | public`), `status` (`planning | in_progress | review | completed | archived`), `progress_pct`, `repo_url`, `demo_url`, `looking_for_collaborators` (boolean), `open_roles_tags` (`varchar[]`), `target_date`, `created_at`, `updated_at`.
- **PK:** `id` (`uuid`). **FKs:** `owner_id -> users.id`, `team_id -> teams.id`.
- **Relationships:** `N:1` `User`, `Team`; `1:N` `ProjectMember`, `Task`, `Note`, `CalendarEvent`, `Deadline`, `Message` (project channel), `Achievement`.
- **Validation Rules:** `title` 2–120 chars; valid HTTPS URLs for `repo_url`/`demo_url`; `progress_pct` 0–100.
- **Ownership:** `owner_id` (primary owner).
- **Access Permissions:** `private`: `ProjectMember`s only; `team`: `TeamMember`s + `ProjectMember`s; `public`: metadata & summary visible to authenticated/public showcase, while internal Kanban tasks/comments remain member-only unless explicitly marked public.

#### 21. `ProjectMember` (`project_members`)
- **Description:** Explicit per-project RBAC membership & invitation state (supports invitations directly or via `ProjectInvitation`).
- **Important Fields:** `id`, `project_id`, `user_id`, `invited_by_id`, `role` (`owner | maintainer | collaborator | viewer`), `invitation_status` (`pending | accepted | declined`), `joined_at`, `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `project_id -> projects.id`, `user_id -> users.id`, `invited_by_id -> users.id`.
- **Relationships:** `N:1` `Project`, `User`. Unique `(project_id, user_id)`.
- **Validation Rules:** Cannot demote the sole project `owner`; pending members cannot access project boards until `accepted`.
- **Ownership:** `Project` owner/maintainers.
- **Access Permissions:** Accepted members read roster; `owner`/`maintainer` invite/remove; invitee can accept/decline/leave.

---

### Group D: Social Graph, Communities & Messaging

#### 22. `FriendRelationship` (`friend_relationships`)
- **Description:** Social graph edge supporting both **bidirectional Friend connections** (with pending request/accept lifecycle) and **asymmetric Follow** (replacing `localStorage` boolean `dayflow_friend_status_<username>`).
- **Important Fields:** `id`, `requester_id`, `addressee_id`, `kind` (`friend | follow`), `status` (`pending | accepted | blocked`), `created_at`, `updated_at`.
- **PK:** `id` (`uuid`). **FKs:** `requester_id -> users.id`, `addressee_id -> users.id`.
- **Relationships:** `N:1` `User` (requester), `N:1` `User` (addressee).
- **Validation Rules:** `requester_id != addressee_id` (`CHECK`); unique `(requester_id, addressee_id, kind)`; if `blocked`, hide profiles & block DMs in both directions.
- **Ownership:** Shared between `requester_id` and `addressee_id`.
- **Access Permissions:** Both parties read; requester can cancel/unfollow; addressee can accept/decline/block.

#### 23. `Community` (`communities`)
- **Description:** Interest-, skill-, or course-based student group (e.g., *ML Research Circle*, *Rust & Systems*, *MATH 301 Fall 2026*).
- **Important Fields:** `id`, `creator_id`, `university_id` (nullable if global), `name`, `slug` (unique), `description`, `category`, `visibility` (`public | university_only | private_invite`), `avatar_url`, `member_count`, `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `creator_id -> users.id`, `university_id -> universities.id`.
- **Relationships:** `N:1` `User`, `University`; `1:N` `CommunityMember`, `Post`.
- **Validation Rules:** `name` 3–80 chars; unique slug; `university_only` requires `university_id`.
- **Ownership:** `creator_id` / designated `CommunityModerator`s.
- **Access Permissions:** Read: governed by `visibility`; posting: active `CommunityMember`s (not banned/muted); settings/moderation: `moderator`/`admin`/`platform_admin`.

*(Supporting junction table `CommunityMember(id, community_id, user_id, role ['admin'|'moderator'|'member'], status ['active'|'muted'|'banned'], joined_at)` enforces per-community moderation.)*

#### 24. `Post` (`posts`)
- **Description:** Social feed entry, project build update, achievement share, or community discussion starter.
- **Important Fields:** `id`, `author_id`, `community_id` (nullable), `project_id` (nullable), `achievement_id` (nullable), `post_type` (`update | discussion | question | achievement_share | collaborator_call`), `title` (nullable), `body`, `visibility` (`public | university | friends | community`), `is_pinned` (boolean), `moderation_status` (`visible | flagged | removed`), `created_at`, `updated_at`.
- **PK:** `id` (`uuid`). **FKs:** `author_id -> users.id`, `community_id -> communities.id`, `project_id -> projects.id`, `achievement_id -> achievements.id`.
- **Relationships:** `N:1` `User`, `Community`, `Project`, `Achievement`; `1:N` `Comment`, `Reaction`.
- **Validation Rules:** `body` 1–5000 chars; if `community_id` is set, author must be an active member.
- **Ownership:** `author_id`.
- **Access Permissions:** Read governed by `visibility` & community membership; edit/delete by `author_id`; hide/remove by `CommunityModerator` or `PlatformAdmin`.

#### 25. `Comment` (`comments`)
- **Description:** Unified discussion comment attached either to a community `Post` (with optional threaded `parent_comment_id`) or to a workspace `Task` (replacing `CommentItem` embedded in `Task`).
- **Important Fields:** `id`, `author_id`, `post_id` (nullable), `task_id` (nullable), `parent_comment_id` (nullable), `body`, `moderation_status` (`visible | flagged | removed`), `created_at`, `edited_at`.
- **PK:** `id` (`uuid`). **FKs:** `author_id -> users.id`, `post_id -> posts.id`, `task_id -> tasks.id`, `parent_comment_id -> comments.id`.
- **Relationships:** `N:1` `User`, `Post`, `Task`, self-parent `Comment`; `1:N` `Reaction`.
- **Validation Rules:** Exactly one of `post_id` or `task_id` must be non-null (`CHECK`); `body` 1–2000 chars.
- **Ownership:** `author_id`.
- **Access Permissions:** Inherits read/write scope from parent `Post` or `Task`; author can edit/delete own comment; moderator/project owner can remove violating comments.

#### 26. `Reaction` (`reactions`)
- **Description:** Lightweight emoji/like/celebrate reaction on `Post` or `Comment`.
- **Important Fields:** `id`, `user_id`, `post_id` (nullable), `comment_id` (nullable), `kind` (`like | celebrate | insightful | rocket`), `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `post_id -> posts.id`, `comment_id -> comments.id`.
- **Relationships:** `N:1` `User`, `Post`, `Comment`.
- **Validation Rules:** Exactly one of `post_id` or `comment_id` non-null; unique `(user_id, post_id, kind)` and `(user_id, comment_id, kind)`.
- **Ownership:** `user_id`.
- **Access Permissions:** Read: anyone able to read target `Post`/`Comment`; Create/Delete: authenticated `user_id` with target read access.

#### 27. `Message` (`messages`)
- **Description:** Persistent direct message (`1:1` peer chat) or project-channel message (replaces browser-local `ChatMessage` in `lib/friendsStorage.ts:9-15`).
- **Important Fields:** `id`, `sender_id`, `recipient_id` (nullable for project channel), `project_id` (nullable for DM), `body`, `read_at` (nullable), `edited_at`, `deleted_at`, `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `sender_id -> users.id`, `recipient_id -> users.id`, `project_id -> projects.id`.
- **Relationships:** `N:1` `User` (`sender`), `User` (`recipient`), `Project`; `1:N` `Attachment`.
- **Validation Rules:** Either `(recipient_id IS NOT NULL AND project_id IS NULL)` OR `(project_id IS NOT NULL AND recipient_id IS NULL)` (`CHECK`); `body` 1–4000 chars (unless attachment present); sender & recipient cannot be blocked.
- **Ownership:** `sender_id` (author).
- **Access Permissions:** Strictly private: only `sender_id` and `recipient_id` (for DM) or accepted `ProjectMember`s (for project channel). Platform admins do NOT browse private DMs absent abuse reports.

#### 28. `Notification` (`notifications`)
- **Description:** Persistent user inbox item for deadlines, task assignments, mentions, invitations, friend requests, and messages.
- **Important Fields:** `id`, `user_id`, `actor_id` (nullable for system alerts), `kind` (`deadline_due | task_assigned | comment_mention | project_invite | friend_request | friend_accepted | achievement_verified | message_received | ai_insight`), `title`, `body`, `target_url`, `metadata_json`, `is_read` (boolean), `read_at`, `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `actor_id -> users.id`.
- **Relationships:** `N:1` `User` (`recipient`), `User` (`actor`).
- **Validation Rules:** `title` 1–160 chars; `target_url` must be safe internal relative path `/...`.
- **Ownership:** `user_id`.
- **Access Permissions:** Strictly private to `user_id` (read, mark read, delete).

---

### Group E: Achievements & Portfolio

#### 29. `Achievement` (`achievements`)
- **Description:** Academic, hackathon, competition, project milestone, or extracurricular accomplishment displayed on the student's portfolio.
- **Important Fields:** `id`, `user_id`, `project_id` (nullable), `title`, `category` (`hackathon | competition | academic | project | extracurricular | publication`), `issuer_or_event`, `achieved_on` (date), `description`, `evidence_url`, `verification_status` (`self_reported | peer_verified | institution_verified`), `verified_by_user_id` (nullable), `is_featured` (boolean), `visibility` (`public | friends | private`), `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `project_id -> projects.id`, `verified_by_user_id -> users.id`.
- **Relationships:** `N:1` `User`, `Project`; `1:N` `Attachment`.
- **Validation Rules:** `title` 2–140 chars; valid HTTPS `evidence_url`; cannot self-verify (`verified_by_user_id != user_id`).
- **Ownership:** `user_id`.
- **Access Permissions:** Write: `user_id`; peer verification: eligible teammate/admin only; Read: follows `visibility` and `StudentProfile.visibility`.

#### 30. `Certification` (`certifications`)
- **Description:** Formal credential or course completion certificate (e.g., AWS, Coursera, IEEE, NPTEL).
- **Important Fields:** `id`, `user_id`, `name`, `issuing_organization`, `issue_date`, `expiry_date` (nullable), `credential_id`, `credential_url`, `visibility` (`public | friends | private`), `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`.
- **Relationships:** `N:1` `User`.
- **Validation Rules:** `name` 2–140 chars; valid URL for `credential_url`; `expiry_date >= issue_date` if set.
- **Ownership:** `user_id`.
- **Access Permissions:** Write: `user_id`; Read: respects `visibility`.

#### 31. `Skill` (`skills`) & `UserSkill` (`user_skills`)
- **Description:** Canonical skill taxonomy (`Skill`: e.g., `TypeScript`, `Machine Learning`, `Circuit Design`) and student-skill association (`UserSkill`) with proficiency and peer endorsements.
- **Important Fields (`Skill`):** `id`, `name` (unique), `slug` (unique), `category` (`language | framework | engineering | science | design | soft_skill`).
- **Important Fields (`UserSkill`):** `id`, `user_id`, `skill_id`, `proficiency` (`beginner | intermediate | advanced`), `endorsements_count`, `display_order`. *(Unique `(user_id, skill_id)`.)*
- **PKs:** `id` (`uuid`). **FKs (`UserSkill`):** `user_id -> users.id`, `skill_id -> skills.id`.
- **Relationships:** `M:N` between `User` and `Skill` via `UserSkill`.
- **Validation Rules:** `UserSkill` max 30 per user; `endorsements_count >= 0`.
- **Ownership:** `Skill` is platform-curated; `UserSkill` is owned by `user_id`.
- **Access Permissions:** `Skill`: public read, admin write; `UserSkill`: owner write, public/friends read per profile visibility.

---

### Group F: AI Assistant

#### 32. `AIConversation` (`ai_conversations`)
- **Description:** Persistent AI assistant chat thread scoped to a single student (plus child `AIMessage` `(id, conversation_id, role ['user'|'assistant'|'tool'], content, token_count, created_at)`).
- **Important Fields:** `id`, `user_id`, `title`, `context_scope` (`general | study | project | analytics`), `model_identifier`, `total_tokens_used`, `last_message_at`, `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`.
- **Relationships:** `N:1` `User`; `1:N` `AIMessage`, `AIRecommendation`.
- **Validation Rules:** `title` 1–120 chars; daily per-user token/request quota enforced before creation.
- **Ownership:** `user_id`.
- **Access Permissions:** Strictly private to `user_id` — never exposed to peers, project teammates, or feeds.

#### 33. `AIRecommendation` (`ai_recommendations`)
- **Description:** Structured, auditable AI or algorithmic proposal (study plan, task breakdown, deadline risk alert, project idea) awaiting or recording user action.
- **Important Fields:** `id`, `user_id`, `conversation_id` (nullable for background risk scans), `kind` (`study_plan | task_breakdown | schedule_slots | deadline_risk | project_idea | weekly_insight`), `title`, `summary`, `payload_json` (JSONB), `status` (`pending | applied | partially_applied | dismissed | expired`), `expires_at`, `applied_at`, `created_at`.
- **PK:** `id` (`uuid`). **FKs:** `user_id -> users.id`, `conversation_id -> ai_conversations.id`.
- **Relationships:** `N:1` `User`, `AIConversation`.
- **Validation Rules:** `payload_json` validated strictly via Zod discriminated union per `kind` before storage and before apply.
- **Ownership:** `user_id`.
- **Access Permissions:** Strictly private to `user_id`.

---

## 4. Critical Indexing & Data Lifecycle Strategy

1. **Hot Query Indexes:**
   - `tasks (user_id, status, due_at)` & `(project_id, status, position)`
   - `study_sessions (user_id, starts_at DESC)` & `(subject_id, starts_at)`
   - `calendar_events (user_id, starts_at, ends_at)`
   - `messages (recipient_id, sender_id, created_at DESC)` & `(project_id, created_at DESC)`
   - `notifications (user_id, is_read, created_at DESC)`
   - `posts (community_id, created_at DESC)` & `(author_id, created_at DESC)`
   - `notes` GIN full-text index on `to_tsvector('english', title || ' ' || content_markdown)` + HNSW index on `embedding` (`vector_cosine_ops`).
2. **Migration from Current `localStorage` Prototype:**
   - Provide a client-side **Phase 1 Import Wizard** on first login: detects existing `dayflow_*_v1` keys in the user's browser and offers `"Import your local workspace (7 tasks, 5 subjects, 8 routines) into your new Uni-Verse account"`, validating via Zod and posting to `/api/v1/import/dayflow`.
3. **Soft Delete vs Hard Delete:**
   - Workspace items (`Project`, `Task`, `Note`) support undo/archive (`archived_at` / short trash window); **User Account Deletion** runs an asynchronous cascade/anonymization job (hard-deleting private productivity/AI records and anonymizing shared comments/messages per retention policy).
