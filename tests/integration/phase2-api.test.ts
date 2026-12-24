// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { rm } from 'fs/promises';
import path from 'path';

let currentCookies = new Map<string, string>();

vi.mock('next/headers', () => ({
  cookies: () => ({
    get: (name: string) => {
      const value = currentCookies.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
    set: (name: string, value: string) => {
      if (!value) currentCookies.delete(name);
      else currentCookies.set(name, value);
    },
  }),
}));

import { prisma } from '@/lib/db';
import { resetRateLimitsForTests } from '@/lib/rate-limit';
import { POST as registerPOST } from '@/app/api/v1/auth/register/route';
import { POST as verifyPOST } from '@/app/api/v1/auth/verify-email/route';
import { POST as loginPOST } from '@/app/api/v1/auth/login/route';

import { GET as semestersGET, POST as semestersPOST } from '@/app/api/v1/semesters/route';
import { DELETE as semesterDELETE } from '@/app/api/v1/semesters/[id]/route';
import { GET as subjectsGET, POST as subjectsPOST } from '@/app/api/v1/subjects/route';
import { PATCH as subjectPATCH, DELETE as subjectDELETE } from '@/app/api/v1/subjects/[id]/route';
import { POST as assignmentsPOST } from '@/app/api/v1/assignments/route';
import { PATCH as assignmentPATCH } from '@/app/api/v1/assignments/[id]/route';
import { GET as projectsGET, POST as projectsPOST } from '@/app/api/v1/projects/route';
import { DELETE as projectDELETE } from '@/app/api/v1/projects/[id]/route';
import { GET as tasksGET, POST as tasksPOST } from '@/app/api/v1/tasks/route';
import { PATCH as taskPATCH, DELETE as taskDELETE } from '@/app/api/v1/tasks/[id]/route';
import { PATCH as taskMovePATCH } from '@/app/api/v1/tasks/[id]/move/route';
import { POST as checklistPOST } from '@/app/api/v1/tasks/[id]/checklist/route';
import {
  PATCH as checklistItemPATCH,
  DELETE as checklistItemDELETE,
} from '@/app/api/v1/tasks/[id]/checklist/[itemId]/route';
import { POST as commentsPOST } from '@/app/api/v1/tasks/[id]/comments/route';
import { GET as routinesGET, POST as routinesPOST } from '@/app/api/v1/routines/route';
import { DELETE as routineDELETE } from '@/app/api/v1/routines/[id]/route';
import { POST as routineLogPOST } from '@/app/api/v1/routines/[id]/logs/[date]/route';
import { GET as habitsGET, POST as habitsPOST } from '@/app/api/v1/habits/route';
import { POST as habitLogPOST } from '@/app/api/v1/habits/[id]/logs/[date]/route';
import { POST as studySessionsPOST } from '@/app/api/v1/study-sessions/route';
import { PATCH as studySessionPATCH } from '@/app/api/v1/study-sessions/[id]/route';
import { GET as calendarGET } from '@/app/api/v1/calendar/route';
import { POST as eventsPOST } from '@/app/api/v1/calendar/events/route';
import { PATCH as eventPATCH } from '@/app/api/v1/calendar/events/[id]/route';
import { GET as deadlinesGET, POST as deadlinesPOST } from '@/app/api/v1/deadlines/route';
import { PATCH as deadlinePATCH } from '@/app/api/v1/deadlines/[id]/route';
import { GET as feedTokenGET } from '@/app/api/v1/calendar/feed-token/route';
import { GET as feedIcsGET } from '@/app/api/v1/calendar/feed.ics/route';
import { GET as notesGET, POST as notesPOST } from '@/app/api/v1/notes/route';
import { PATCH as notePATCH } from '@/app/api/v1/notes/[id]/route';
import { POST as attachmentsPOST } from '@/app/api/v1/attachments/route';
import { PUT as attachmentLocalPUT } from '@/app/api/v1/attachments/local/route';
import { GET as attachmentDownloadGET } from '@/app/api/v1/attachments/[id]/download/route';
import { DELETE as attachmentDELETE } from '@/app/api/v1/attachments/[id]/route';
import { GET as dashboardGET } from '@/app/api/v1/dashboard/summary/route';
import { GET as searchGET } from '@/app/api/v1/search/route';

function extractCookieValue(res: Response, cookieName: string): string | null {
  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) return null;
  const match = setCookie.match(new RegExp(`${cookieName}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

async function createAndSignInUser(suffix: string) {
  const email = `phase2.${suffix}.${Date.now()}@stanford.edu`;
  const username = `p2_${suffix}_${Date.now().toString().slice(-5)}`;
  const password = 'Password123!';

  const regRes = await registerPOST(
    new Request('http://localhost:3000/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: `Tester ${suffix}`,
        username,
        email,
        password,
      }),
    })
  );
  expect(regRes.status).toBe(201);
  const regJson = await regRes.json();
  const userId = regJson.user.id as string;

  const token = new URL(regJson.devVerificationUrl).searchParams.get('token');
  expect(token).toBeTruthy();

  const verifyRes = await verifyPOST(
    new Request('http://localhost:3000/api/v1/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
  );
  expect(verifyRes.status).toBe(200);

  currentCookies = new Map();
  const loginRes = await loginPOST(
    new Request('http://localhost:3000/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
  );
  expect(loginRes.status).toBe(200);
  const cookie = extractCookieValue(loginRes, 'universe_session')!;
  expect(cookie).toBeTruthy();
  return { userId, cookie };
}

describe('Phase 2 Full PostgreSQL API & IDOR Suite', () => {
  let userAId = '';
  let userACookie = '';
  let userBId = '';
  let userBCookie = '';

  let semesterId = '';
  let subjectId = '';
  let assignmentId = '';
  let projectId = '';
  let taskId = '';
  let checklistItemId = '';
  let routineId = '';
  let habitId = '';
  let studySessionId = '';
  let calendarEventId = '';
  let deadlineId = '';
  let noteId = '';
  let attachmentId = '';

  const useUserA = () => {
    currentCookies = new Map([['universe_session', userACookie]]);
  };
  const useUserB = () => {
    currentCookies = new Map([['universe_session', userBCookie]]);
  };

  beforeAll(async () => {
    await prisma.$queryRaw`SELECT 1`;
    await prisma.user.deleteMany({
      where: { email: { startsWith: 'phase2.', endsWith: '@stanford.edu' } },
    });
    resetRateLimitsForTests();
    const a = await createAndSignInUser('alpha');
    userAId = a.userId;
    userACookie = a.cookie;

    resetRateLimitsForTests();
    const b = await createAndSignInUser('beta');
    userBId = b.userId;
    userBCookie = b.cookie;
  });

  beforeEach(() => {
    resetRateLimitsForTests();
    useUserA();
  });

  afterAll(async () => {
    for (const uid of [userAId, userBId]) {
      if (uid) {
        await prisma.user.deleteMany({ where: { id: uid } });
        const attDir = path.resolve(process.cwd(), 'storage', 'attachments', uid);
        await rm(attDir, { recursive: true, force: true }).catch(() => {});
      }
    }
    await prisma.$disconnect();
  });

  it('creates semesters, subjects, and assignments with linked tasks', async () => {
    const semRes = await semestersPOST(
      new Request('http://localhost:3000/api/v1/semesters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Fall 2026',
          startDate: '2026-09-01',
          endDate: '2026-12-20',
          isCurrent: true,
        }),
      })
    );
    expect(semRes.status).toBe(201);
    const semJson = await semRes.json();
    semesterId = semJson.semester.id;

    const listSemRes = await semestersGET(new Request('http://localhost:3000/api/v1/semesters'));
    expect(listSemRes.status).toBe(200);
    expect((await listSemRes.json()).semesters.length).toBe(1);

    const subjRes = await subjectsPOST(
      new Request('http://localhost:3000/api/v1/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          semesterId,
          name: 'Distributed Systems',
          code: 'CS402',
          instructor: 'Dr. Rivera',
          targetWeeklyHours: 8,
          syllabusProgressPct: 45,
        }),
      })
    );
    expect(subjRes.status).toBe(201);
    subjectId = (await subjRes.json()).subject.id;

    const attPatch = await subjectPATCH(
      new Request(`http://localhost:3000/api/v1/subjects/${subjectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendanceAttended: 4, attendanceTotal: 5 }),
      }),
      { params: { id: subjectId } }
    );
    expect(attPatch.status).toBe(200);
    expect((await attPatch.json()).subject.attendanceAttended).toBe(4);

    const assgRes = await assignmentsPOST(
      new Request('http://localhost:3000/api/v1/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId,
          title: 'Raft Consensus Implementation',
          assignmentType: 'lab',
          dueAt: new Date(Date.now() + 86400000 * 3).toISOString(),
          weightPercent: 25,
          createLinkedTask: true,
        }),
      })
    );
    expect(assgRes.status).toBe(201);
    assignmentId = (await assgRes.json()).assignment.id;

    const tasksRes = await tasksGET(new Request('http://localhost:3000/api/v1/tasks'));
    const tasksJson = await tasksRes.json();
    expect(tasksJson.tasks.some((t: any) => t.title === 'Raft Consensus Implementation')).toBe(
      true
    );
  });

  it('manages projects, tasks views, kanban moves, checklists, and comments', async () => {
    const projRes = await projectsPOST(
      new Request('http://localhost:3000/api/v1/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Uni-Verse Cloud Engine',
          category: 'Engineering',
        }),
      })
    );
    expect(projRes.status).toBe(201);
    projectId = (await projRes.json()).project.id;

    const taskRes = await tasksPOST(
      new Request('http://localhost:3000/api/v1/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Benchmark PostgreSQL Queries',
          projectId,
          subjectId,
          priority: 'high',
          category: 'projects',
          status: 'todo',
        }),
      })
    );
    expect(taskRes.status).toBe(201);
    taskId = (await taskRes.json()).task.id;

    // Priority filter returns high priority task
    const priorityRes = await tasksGET(
      new Request('http://localhost:3000/api/v1/tasks?view=priority')
    );
    const priorityData = await priorityRes.json();
    expect(priorityData.tasks.some((t: any) => t.id === taskId)).toBe(true);
    expect(priorityData.badges.priority).toBeGreaterThanOrEqual(1);

    // Move task to completed & verify project progress % recalculates
    const moveRes = await taskMovePATCH(
      new Request(`http://localhost:3000/api/v1/tasks/${taskId}/move`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' }),
      }),
      { params: { id: taskId } }
    );
    expect(moveRes.status).toBe(200);
    expect((await moveRes.json()).task.status).toBe('completed');

    const projListRes = await projectsGET(new Request('http://localhost:3000/api/v1/projects'));
    const proj = (await projListRes.json()).projects.find((p: any) => p.id === projectId);
    expect(proj.progressPct).toBe(100);

    // Checklist CRUD & Comment
    const clRes = await checklistPOST(
      new Request(`http://localhost:3000/api/v1/tasks/${taskId}/checklist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Run EXPLAIN ANALYZE' }),
      }),
      { params: { id: taskId } }
    );
    expect(clRes.status).toBe(201);
    checklistItemId = (await clRes.json()).item.id;

    const clToggle = await checklistItemPATCH(
      new Request(`http://localhost:3000/api/v1/tasks/${taskId}/checklist/${checklistItemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: true }),
      }),
      { params: { id: taskId, itemId: checklistItemId } }
    );
    expect(clToggle.status).toBe(200);
    expect((await clToggle.json()).item.completed).toBe(true);

    const cmRes = await commentsPOST(
      new Request(`http://localhost:3000/api/v1/tasks/${taskId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: 'Added composite index!' }),
      }),
      { params: { id: taskId } }
    );
    expect(cmRes.status).toBe(201);
  });

  it('tracks date-stamped routines streaks and habit counters', async () => {
    const rtRes = await routinesPOST(
      new Request('http://localhost:3000/api/v1/routines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Deep Focus Morning Block',
          scheduledTime: '08:00 AM',
          category: 'morning',
        }),
      })
    );
    expect(rtRes.status).toBe(201);
    routineId = (await rtRes.json()).routine.id;

    const listRt = await (await routinesGET(new Request('http://localhost:3000/api/v1/routines'))).json();
    const todayIso = listRt.todayIso as string;

    const logRes = await routineLogPOST(
      new Request(`http://localhost:3000/api/v1/routines/${routineId}/logs/${todayIso}`, {
        method: 'POST',
      }),
      { params: { id: routineId, date: todayIso } }
    );
    expect(logRes.status).toBe(200);
    const logJson = await logRes.json();
    expect(logJson.completed).toBe(true);
    expect(logJson.currentStreak).toBe(1);

    const hbRes = await habitsPOST(
      new Request('http://localhost:3000/api/v1/habits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Algorithms Practice',
          frequency: 'daily',
          targetCountPerPeriod: 2,
          unitLabel: 'problems',
        }),
      })
    );
    expect(hbRes.status).toBe(201);
    habitId = (await hbRes.json()).habit.id;

    const hbLog1 = await habitLogPOST(
      new Request(`http://localhost:3000/api/v1/habits/${habitId}/logs/${todayIso}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta: 1 }),
      }),
      { params: { id: habitId, date: todayIso } }
    );
    expect((await hbLog1.json()).valueCount).toBe(1);

    const hbList = await (await habitsGET(new Request('http://localhost:3000/api/v1/habits'))).json();
    expect(hbList.habits[0].todayCount).toBe(1);
  });

  it('completes study sessions with weekly hour rollup, calendar range, deadlines, and .ics feed', async () => {
    const start = new Date();
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    const sessRes = await studySessionsPOST(
      new Request('http://localhost:3000/api/v1/study-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId,
          topic: 'Paxos Safety Proof',
          startsAt: start.toISOString(),
          endsAt: end.toISOString(),
          durationMinutes: 60,
          mode: 'pomodoro',
        }),
      })
    );
    expect(sessRes.status).toBe(201);
    studySessionId = (await sessRes.json()).session.id;

    const completeRes = await studySessionPATCH(
      new Request(`http://localhost:3000/api/v1/study-sessions/${studySessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: true, actualMinutes: 90, focusRating: 5 }),
      }),
      { params: { id: studySessionId } }
    );
    expect(completeRes.status).toBe(200);

    const subjRes = await subjectsGET(new Request('http://localhost:3000/api/v1/subjects'));
    const subj = (await subjRes.json()).subjects.find((s: any) => s.id === subjectId);
    expect(subj.weeklyHoursLogged).toBe(1.5);

    const evtRes = await eventsPOST(
      new Request('http://localhost:3000/api/v1/calendar/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Systems Seminar',
          category: 'class',
          startsAt: start.toISOString(),
          endsAt: end.toISOString(),
        }),
      })
    );
    expect(evtRes.status).toBe(201);
    calendarEventId = (await evtRes.json()).event.id;

    const dlRes = await deadlinesPOST(
      new Request('http://localhost:3000/api/v1/deadlines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Midterm Paper Due',
          dueAt: end.toISOString(),
          priority: 'high',
          kind: 'exam',
        }),
      })
    );
    expect(dlRes.status).toBe(201);
    deadlineId = (await dlRes.json()).deadline.id;

    const fromIso = new Date(start.getTime() - 86400000).toISOString();
    const toIso = new Date(end.getTime() + 86400000).toISOString();
    const calRangeRes = await calendarGET(
      new Request(
        `http://localhost:3000/api/v1/calendar?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(
          toIso
        )}`
      )
    );
    expect(calRangeRes.status).toBe(200);
    const calRangeJson = await calRangeRes.json();
    expect(calRangeJson.events.length).toBeGreaterThanOrEqual(2);
    expect(calRangeJson.deadlines.length).toBeGreaterThanOrEqual(1);

    const tokenRes = await feedTokenGET(
      new Request('http://localhost:3000/api/v1/calendar/feed-token')
    );
    const { feedPath } = await tokenRes.json();

    const icsRes = await feedIcsGET(new Request(`http://localhost:3000${feedPath}`));
    expect(icsRes.status).toBe(200);
    expect(icsRes.headers.get('content-type')).toContain('text/calendar');
    const icsText = await icsRes.text();
    expect(icsText).toContain('BEGIN:VCALENDAR');
    expect(icsText).toContain('Systems Seminar');

    const badIcsRes = await feedIcsGET(
      new Request('http://localhost:3000/api/v1/calendar/feed.ics?token=invalid_token')
    );
    expect(badIcsRes.status).toBe(401);
  });

  it('persists markdown notes, blocks dangerous attachment MIME, and streams authorized downloads', async () => {
    const noteRes = await notesPOST(
      new Request('http://localhost:3000/api/v1/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Raft Safety Lecture Notes',
          contentMarkdown: '# Leader Completeness\n\nAll committed entries persist.',
          subjectId,
          tags: ['raft', 'exam'],
          isPinned: true,
        }),
      })
    );
    expect(noteRes.status).toBe(201);
    noteId = (await noteRes.json()).note.id;

    // Reject SVG upload to block stored XSS vector
    const badAttRes = await attachmentsPOST(
      new Request('http://localhost:3000/api/v1/attachments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: 'xss.svg',
          mimeType: 'image/svg+xml',
          byteSize: 120,
          targetType: 'note',
          targetId: noteId,
        }),
      })
    );
    expect(badAttRes.status).toBe(400);

    const payloadBytes = Buffer.from('# Study Sheet\nLine 2', 'utf8');
    const presignRes = await attachmentsPOST(
      new Request('http://localhost:3000/api/v1/attachments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: 'raft-cheat-sheet.md',
          mimeType: 'text/markdown',
          byteSize: payloadBytes.length,
          targetType: 'subject',
          targetId: subjectId,
        }),
      })
    );
    expect(presignRes.status).toBe(201);
    const presignJson = await presignRes.json();
    attachmentId = presignJson.attachment.id;

    const putRes = await attachmentLocalPUT(
      new Request(`http://localhost:3000${presignJson.uploadUrl}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'text/markdown' },
        body: payloadBytes,
      })
    );
    expect(putRes.status).toBe(200);

    const dlRes = await attachmentDownloadGET(
      new Request(`http://localhost:3000/api/v1/attachments/${attachmentId}/download`),
      { params: { id: attachmentId } }
    );
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers.get('content-disposition')).toContain('attachment');
    expect(dlRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await dlRes.text()).toBe('# Study Sheet\nLine 2');
  });

  it('serves live dashboard KPIs, charts, course materials, and global command search', async () => {
    const dashRes = await dashboardGET(
      new Request('http://localhost:3000/api/v1/dashboard/summary')
    );
    expect(dashRes.status).toBe(200);
    const dash = await dashRes.json();

    expect(dash.kpis.completedTasksCount).toBeGreaterThanOrEqual(1);
    expect(dash.kpis.studyHoursThisWeek).toBeGreaterThanOrEqual(1.5);
    expect(dash.charts.productivityOverview).toHaveLength(7);
    expect(dash.featuredSubjects.length).toBeGreaterThanOrEqual(1);
    expect(dash.courseMaterials.length).toBeGreaterThanOrEqual(1);

    const searchRes = await searchGET(
      new Request('http://localhost:3000/api/v1/search?q=Raft')
    );
    expect(searchRes.status).toBe(200);
    const searchJson = await searchRes.json();
    expect(searchJson.notes.length).toBeGreaterThanOrEqual(1);
    expect(searchJson.tasks.length).toBeGreaterThanOrEqual(1);
  });

  it('blocks cross-user IDOR across all Phase 2 entities and attachments', async () => {
    useUserB();

    const idorChecks = await Promise.all([
      semesterDELETE(new Request(`http://localhost/api/v1/semesters/${semesterId}`, { method: 'DELETE' }), {
        params: { id: semesterId },
      }),
      subjectPATCH(
        new Request(`http://localhost/api/v1/subjects/${subjectId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Hacked' }),
        }),
        { params: { id: subjectId } }
      ),
      assignmentPATCH(
        new Request(`http://localhost/api/v1/assignments/${assignmentId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Hacked' }),
        }),
        { params: { id: assignmentId } }
      ),
      projectDELETE(new Request(`http://localhost/api/v1/projects/${projectId}`, { method: 'DELETE' }), {
        params: { id: projectId },
      }),
      taskPATCH(
        new Request(`http://localhost/api/v1/tasks/${taskId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Hacked' }),
        }),
        { params: { id: taskId } }
      ),
      checklistItemDELETE(
        new Request(
          `http://localhost/api/v1/tasks/${taskId}/checklist/${checklistItemId}`,
          { method: 'DELETE' }
        ),
        { params: { id: taskId, itemId: checklistItemId } }
      ),
      routineDELETE(new Request(`http://localhost/api/v1/routines/${routineId}`, { method: 'DELETE' }), {
        params: { id: routineId },
      }),
      habitLogPOST(
        new Request(`http://localhost/api/v1/habits/${habitId}/logs/2026-10-12`, { method: 'POST' }),
        { params: { id: habitId, date: '2026-10-12' } }
      ),
      studySessionPATCH(
        new Request(`http://localhost/api/v1/study-sessions/${studySessionId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic: 'Hacked' }),
        }),
        { params: { id: studySessionId } }
      ),
      eventPATCH(
        new Request(`http://localhost/api/v1/calendar/events/${calendarEventId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Hacked' }),
        }),
        { params: { id: calendarEventId } }
      ),
      deadlinePATCH(
        new Request(`http://localhost/api/v1/deadlines/${deadlineId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Hacked' }),
        }),
        { params: { id: deadlineId } }
      ),
      notePATCH(
        new Request(`http://localhost/api/v1/notes/${noteId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Hacked' }),
        }),
        { params: { id: noteId } }
      ),
      attachmentDownloadGET(
        new Request(`http://localhost/api/v1/attachments/${attachmentId}/download`),
        { params: { id: attachmentId } }
      ),
      attachmentDELETE(
        new Request(`http://localhost/api/v1/attachments/${attachmentId}`, { method: 'DELETE' }),
        { params: { id: attachmentId } }
      ),
    ]);

    for (const res of idorChecks) {
      expect([403, 404]).toContain(res.status);
    }

    // Also verify User B lists are isolated/empty
    const bNotes = await (await notesGET(new Request('http://localhost/api/v1/notes'))).json();
    const bDeadlines = await (
      await deadlinesGET(new Request('http://localhost/api/v1/deadlines'))
    ).json();
    expect(bNotes.notes).toHaveLength(0);
    expect(bDeadlines.deadlines).toHaveLength(0);
  });

  it('cleans up remaining user-owned resources via delete endpoints', async () => {
    useUserA();
    const delAtt = await attachmentDELETE(
      new Request(`http://localhost/api/v1/attachments/${attachmentId}`, { method: 'DELETE' }),
      { params: { id: attachmentId } }
    );
    expect(delAtt.status).toBe(200);

    const delTask = await taskDELETE(
      new Request(`http://localhost/api/v1/tasks/${taskId}`, { method: 'DELETE' }),
      { params: { id: taskId } }
    );
    expect(delTask.status).toBe(200);

    const delSubj = await subjectDELETE(
      new Request(`http://localhost/api/v1/subjects/${subjectId}`, { method: 'DELETE' }),
      { params: { id: subjectId } }
    );
    expect(delSubj.status).toBe(200);
  });
});
