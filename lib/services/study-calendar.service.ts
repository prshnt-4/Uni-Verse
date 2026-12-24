import { prisma } from '@/lib/db';
import { AppError } from '@/lib/api-response';
import { generateOpaqueToken } from '@/lib/auth/tokens';
import { recalculateSubjectWeeklyHours } from './academics.service';
import type { CalendarCategory, DeadlineKind, Priority, StudyMode } from '@prisma/client';

async function syncUserTotalStudyHours(userId: string) {
  const agg = await prisma.studySession.aggregate({
    where: { userId, completed: true },
    _sum: { durationMinutes: true, actualMinutes: true },
  });
  const totalMinutes = agg._sum.actualMinutes ?? agg._sum.durationMinutes ?? 0;
  await prisma.studentProfile.updateMany({
    where: { userId },
    data: { studyHoursTotal: Number((totalMinutes / 60).toFixed(1)) },
  });
}

export async function listStudySessions(userId: string, subjectId?: string) {
  return prisma.studySession.findMany({
    where: {
      userId,
      ...(subjectId ? { subjectId } : {}),
    },
    orderBy: [{ startsAt: 'desc' }],
    include: {
      subject: { select: { id: true, name: true, code: true, colorToken: true } },
    },
  });
}

export async function createStudySession(
  userId: string,
  input: {
    subjectId: string;
    topic: string;
    startsAt: string;
    endsAt: string;
    durationMinutes: number;
    mode: StudyMode;
    notes?: string | null;
    syncToCalendar?: boolean;
  }
) {
  const subject = await prisma.subject.findFirst({
    where: { id: input.subjectId, userId },
    select: { id: true, name: true },
  });
  if (!subject) {
    throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Subject not found');
  }

  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(input.endsAt);

  return prisma.$transaction(async (tx) => {
    const session = await tx.studySession.create({
      data: {
        userId,
        subjectId: input.subjectId,
        topic: input.topic,
        startsAt,
        endsAt,
        durationMinutes: input.durationMinutes,
        mode: input.mode,
        notes: input.notes ?? null,
      },
      include: {
        subject: { select: { id: true, name: true, code: true, colorToken: true } },
      },
    });

    if (input.syncToCalendar !== false) {
      await tx.calendarEvent.create({
        data: {
          userId,
          subjectId: input.subjectId,
          studySessionId: session.id,
          title: `${subject.name}: ${input.topic}`,
          category: 'study',
          startsAt,
          endsAt,
        },
      });
    }

    return session;
  });
}

export async function updateStudySession(
  userId: string,
  sessionId: string,
  input: {
    subjectId?: string;
    topic?: string;
    startsAt?: string;
    endsAt?: string;
    durationMinutes?: number;
    actualMinutes?: number | null;
    focusRating?: number | null;
    completed?: boolean;
    notes?: string | null;
  }
) {
  const existing = await prisma.studySession.findFirst({
    where: { id: sessionId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'STUDY_SESSION_NOT_FOUND', 'Study session not found');
  }

  const updated = await prisma.studySession.update({
    where: { id: sessionId },
    data: {
      ...(input.subjectId !== undefined ? { subjectId: input.subjectId } : {}),
      ...(input.topic !== undefined ? { topic: input.topic } : {}),
      ...(input.startsAt !== undefined ? { startsAt: new Date(input.startsAt) } : {}),
      ...(input.endsAt !== undefined ? { endsAt: new Date(input.endsAt) } : {}),
      ...(input.durationMinutes !== undefined
        ? { durationMinutes: input.durationMinutes }
        : {}),
      ...(input.actualMinutes !== undefined ? { actualMinutes: input.actualMinutes } : {}),
      ...(input.focusRating !== undefined ? { focusRating: input.focusRating } : {}),
      ...(input.completed !== undefined ? { completed: input.completed } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
    include: {
      subject: { select: { id: true, name: true, code: true, colorToken: true } },
    },
  });

  if (input.completed !== undefined) {
    await prisma.calendarEvent.updateMany({
      where: { studySessionId: sessionId, userId },
      data: { completed: input.completed },
    });
    await recalculateSubjectWeeklyHours(userId, updated.subjectId);
    await syncUserTotalStudyHours(userId);
  }

  return updated;
}

export async function deleteStudySession(userId: string, sessionId: string) {
  const existing = await prisma.studySession.findFirst({
    where: { id: sessionId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'STUDY_SESSION_NOT_FOUND', 'Study session not found');
  }
  await prisma.studySession.delete({ where: { id: sessionId } });
  await recalculateSubjectWeeklyHours(userId, existing.subjectId);
  await syncUserTotalStudyHours(userId);
  return { deleted: true };
}

export async function getCalendarRange(userId: string, from: Date, to: Date) {
  const [events, deadlines, tasks] = await Promise.all([
    prisma.calendarEvent.findMany({
      where: {
        userId,
        startsAt: { gte: from, lte: to },
      },
      orderBy: { startsAt: 'asc' },
      include: {
        subject: { select: { id: true, name: true, code: true, colorToken: true } },
        project: { select: { id: true, title: true } },
      },
    }),
    prisma.deadline.findMany({
      where: {
        userId,
        dueAt: { gte: from, lte: to },
      },
      orderBy: { dueAt: 'asc' },
      include: {
        subject: { select: { id: true, name: true, code: true } },
        project: { select: { id: true, title: true } },
      },
    }),
    prisma.task.findMany({
      where: {
        userId,
        status: { not: 'archived' },
        dueAt: { gte: from, lte: to },
      },
      orderBy: { dueAt: 'asc' },
      select: {
        id: true,
        taskNumber: true,
        title: true,
        priority: true,
        status: true,
        dueAt: true,
        category: true,
      },
    }),
  ]);

  return { events, deadlines, tasks };
}

export async function createCalendarEvent(
  userId: string,
  input: {
    title: string;
    category: CalendarCategory;
    startsAt: string;
    endsAt: string;
    subjectId?: string | null;
    projectId?: string | null;
    instructor?: string | null;
    locationRoom?: string | null;
    recurrenceRrule?: string | null;
  }
) {
  return prisma.calendarEvent.create({
    data: {
      userId,
      title: input.title,
      category: input.category,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
      subjectId: input.subjectId ?? null,
      projectId: input.projectId ?? null,
      instructor: input.instructor ?? null,
      locationRoom: input.locationRoom ?? null,
      recurrenceRrule: input.recurrenceRrule ?? null,
    },
  });
}

export async function updateCalendarEvent(
  userId: string,
  eventId: string,
  input: {
    title?: string;
    category?: CalendarCategory;
    startsAt?: string;
    endsAt?: string;
    instructor?: string | null;
    locationRoom?: string | null;
    completed?: boolean;
  }
) {
  const existing = await prisma.calendarEvent.findFirst({
    where: { id: eventId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Calendar event not found');
  }
  return prisma.calendarEvent.update({
    where: { id: eventId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.startsAt !== undefined ? { startsAt: new Date(input.startsAt) } : {}),
      ...(input.endsAt !== undefined ? { endsAt: new Date(input.endsAt) } : {}),
      ...(input.instructor !== undefined ? { instructor: input.instructor } : {}),
      ...(input.locationRoom !== undefined ? { locationRoom: input.locationRoom } : {}),
      ...(input.completed !== undefined ? { completed: input.completed } : {}),
    },
  });
}

export async function deleteCalendarEvent(userId: string, eventId: string) {
  const existing = await prisma.calendarEvent.findFirst({
    where: { id: eventId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Calendar event not found');
  }
  await prisma.calendarEvent.delete({ where: { id: eventId } });
  return { deleted: true };
}

export async function listDeadlines(userId: string) {
  return prisma.deadline.findMany({
    where: { userId },
    orderBy: [{ completed: 'asc' }, { dueAt: 'asc' }],
    include: {
      subject: { select: { id: true, name: true, code: true } },
      project: { select: { id: true, title: true } },
    },
  });
}

export async function createDeadline(
  userId: string,
  input: {
    title: string;
    dueAt: string;
    priority: Priority;
    kind: DeadlineKind;
    subjectId?: string | null;
    projectId?: string | null;
  }
) {
  return prisma.deadline.create({
    data: {
      userId,
      title: input.title,
      dueAt: new Date(input.dueAt),
      priority: input.priority,
      kind: input.kind,
      subjectId: input.subjectId ?? null,
      projectId: input.projectId ?? null,
    },
  });
}

export async function updateDeadline(
  userId: string,
  deadlineId: string,
  input: {
    title?: string;
    dueAt?: string;
    priority?: Priority;
    kind?: DeadlineKind;
    completed?: boolean;
  }
) {
  const existing = await prisma.deadline.findFirst({
    where: { id: deadlineId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'DEADLINE_NOT_FOUND', 'Deadline not found');
  }

  return prisma.deadline.update({
    where: { id: deadlineId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.dueAt !== undefined ? { dueAt: new Date(input.dueAt) } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.kind !== undefined ? { kind: input.kind } : {}),
      ...(input.completed !== undefined
        ? {
            completed: input.completed,
            completedAt: input.completed ? new Date() : null,
          }
        : {}),
    },
  });
}

export async function deleteDeadline(userId: string, deadlineId: string) {
  const existing = await prisma.deadline.findFirst({
    where: { id: deadlineId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'DEADLINE_NOT_FOUND', 'Deadline not found');
  }
  await prisma.deadline.delete({ where: { id: deadlineId } });
  return { deleted: true };
}

export async function getOrCreateCalendarFeedToken(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { calendarFeedToken: true },
  });
  if (user?.calendarFeedToken) return user.calendarFeedToken;

  const token = generateOpaqueToken(24);
  await prisma.user.update({
    where: { id: userId },
    data: { calendarFeedToken: token },
  });
  return token;
}

function formatIcsDate(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export async function generateUserIcsFeed(userId: string): Promise<string> {
  const [events, deadlines] = await Promise.all([
    prisma.calendarEvent.findMany({ where: { userId }, orderBy: { startsAt: 'asc' } }),
    prisma.deadline.findMany({ where: { userId, completed: false }, orderBy: { dueAt: 'asc' } }),
  ]);

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Uni-Verse//Academic Calendar//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Uni-Verse Schedule',
  ];

  for (const evt of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:evt-${evt.id}@uni-verse`,
      `DTSTAMP:${formatIcsDate(evt.createdAt)}`,
      `DTSTART:${formatIcsDate(evt.startsAt)}`,
      `DTEND:${formatIcsDate(evt.endsAt)}`,
      `SUMMARY:${escapeIcsText(evt.title)}`,
      ...(evt.locationRoom ? [`LOCATION:${escapeIcsText(evt.locationRoom)}`] : []),
      'END:VEVENT'
    );
  }

  for (const dl of deadlines) {
    const end = new Date(dl.dueAt.getTime() + 30 * 60 * 1000);
    lines.push(
      'BEGIN:VEVENT',
      `UID:dl-${dl.id}@uni-verse`,
      `DTSTAMP:${formatIcsDate(dl.createdAt)}`,
      `DTSTART:${formatIcsDate(dl.dueAt)}`,
      `DTEND:${formatIcsDate(end)}`,
      `SUMMARY:${escapeIcsText(`[Deadline] ${dl.title}`)}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
