import { prisma } from '@/lib/db';
import { AppError } from '@/lib/api-response';
import type { z } from 'zod';
import type { localSnapshotImportSchema } from '@/lib/validations/profile';
import type { TaskCategory, TaskStatus } from '@prisma/client';

type LocalSnapshotInput = z.infer<typeof localSnapshotImportSchema>;

function parseDateOrFallback(raw: string | undefined, fallback: Date): Date {
  if (!raw) return fallback;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

function mapTaskCategory(cat: string): TaskCategory {
  const lower = cat.toLowerCase();
  if (lower === 'projects') return 'projects';
  if (lower === 'personal') return 'personal';
  if (lower === 'exercise') return 'exercise';
  return 'study';
}

function mapTaskStatus(status: string): TaskStatus {
  if (status === 'backlog') return 'backlog';
  if (status === 'in-progress') return 'in_progress';
  if (status === 'completed') return 'completed';
  return 'todo';
}

export async function importLocalSnapshot(userId: string, payload: LocalSnapshotInput) {
  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { hasImportedLocalSnapshot: true },
  });

  if (profile?.hasImportedLocalSnapshot) {
    throw new AppError(
      409,
      'ALREADY_IMPORTED',
      'Local workspace snapshot has already been imported to this account'
    );
  }

  return prisma.$transaction(async (tx) => {
    const subjectMap = new Map<string, string>();
    const projectMap = new Map<string, string>();

    if (payload.profile) {
      await tx.studentProfile.updateMany({
        where: { userId },
        data: {
          ...(payload.profile.name ? { fullName: payload.profile.name } : {}),
          ...(payload.profile.role ? { roleHeadline: payload.profile.role } : {}),
          ...(payload.profile.tagline ? { tagline: payload.profile.tagline } : {}),
          ...(payload.profile.avatar && payload.profile.avatar.startsWith('/avatars/')
            ? { avatarUrl: payload.profile.avatar }
            : {}),
        },
      });
    }

    for (const subj of payload.subjects) {
      const created = await tx.subject.create({
        data: {
          userId,
          name: subj.name,
          code: subj.code,
          instructor: subj.teacher,
          colorToken: subj.color,
          filesCount: subj.filesCount,
          weeklyHoursLogged: subj.weeklyHours,
          targetWeeklyHours: subj.targetHours,
          syllabusProgressPct: subj.progress,
          nextSessionLabel: subj.nextSession ?? null,
          examDate: subj.examDate ? parseDateOrFallback(subj.examDate, new Date()) : null,
        },
      });
      subjectMap.set(subj.name.toLowerCase(), created.id);
      if (subj.id) subjectMap.set(subj.id, created.id);
    }

    const projectNames = Array.from(
      new Set(
        payload.tasks
          .map((t) => t.project?.trim())
          .filter((name): name is string => Boolean(name))
      )
    );

    for (const name of projectNames) {
      const slugBase =
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || 'project';
      const slug = `${slugBase}-${Math.floor(100 + Math.random() * 900)}`;
      const proj = await tx.project.create({
        data: {
          ownerId: userId,
          title: name,
          slug,
          category: 'Imported',
        },
      });
      projectMap.set(name, proj.id);
    }

    let nextTaskNum = 1;
    for (const task of payload.tasks) {
      const status = mapTaskStatus(task.status);
      await tx.task.create({
        data: {
          userId,
          projectId: task.project ? projectMap.get(task.project) ?? null : null,
          taskNumber: task.taskNumber ?? nextTaskNum++,
          title: task.title,
          description: task.description,
          category: mapTaskCategory(task.category),
          priority: task.priority,
          status,
          dueAt: task.dueDate ? parseDateOrFallback(task.dueDate, new Date()) : null,
          completedAt: status === 'completed' ? new Date() : null,
          checklist: {
            create: task.checklist.map((item, idx) => ({
              text: item.text,
              completed: item.completed,
              position: idx,
            })),
          },
        },
      });
    }

    for (const routine of payload.routines) {
      await tx.routine.create({
        data: {
          userId,
          title: routine.title,
          scheduledTime: routine.time,
          category: routine.category,
          notes: routine.notes ?? null,
          currentStreak: routine.streak,
          longestStreak: routine.streak,
        },
      });
    }

    for (const session of payload.sessions) {
      const matchedSubjectId = subjectMap.get(session.subjectName.toLowerCase());
      if (!matchedSubjectId) continue;
      const baseDate = parseDateOrFallback(session.date, new Date());
      const endsAt = new Date(baseDate.getTime() + session.durationMinutes * 60 * 1000);
      await tx.studySession.create({
        data: {
          userId,
          subjectId: matchedSubjectId,
          topic: session.topic,
          startsAt: baseDate,
          endsAt,
          durationMinutes: session.durationMinutes,
          completed: session.completed,
          notes: session.notes ?? null,
        },
      });
    }

    for (const evt of payload.schedule) {
      const startsAt = parseDateOrFallback(evt.date, new Date());
      const endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);
      await tx.calendarEvent.create({
        data: {
          userId,
          title: evt.title,
          category: evt.category,
          startsAt,
          endsAt,
          instructor: evt.instructor ?? null,
          locationRoom: evt.room ?? null,
          completed: evt.completed,
        },
      });
    }

    for (const dl of payload.deadlines) {
      await tx.deadline.create({
        data: {
          userId,
          title: dl.title,
          dueAt: parseDateOrFallback(dl.dueDate, new Date()),
          priority: dl.priority,
          completed: dl.completed,
          completedAt: dl.completed ? new Date() : null,
        },
      });
    }

    await tx.studentProfile.update({
      where: { userId },
      data: { hasImportedLocalSnapshot: true },
    });

    return {
      imported: {
        subjects: payload.subjects.length,
        projects: projectNames.length,
        tasks: payload.tasks.length,
        routines: payload.routines.length,
        sessions: payload.sessions.length,
        scheduleEvents: payload.schedule.length,
        deadlines: payload.deadlines.length,
      },
    };
  });
}
