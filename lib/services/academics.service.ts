import { prisma } from '@/lib/db';
import { AppError } from '@/lib/api-response';
import type {
  AssignmentType,
  SubmissionStatus,
} from '@prisma/client';

export function getStartOfCurrentWeek(): Date {
  const now = new Date();
  const day = now.getUTCDay(); // 0=Sun, 1=Mon...
  const diffToMon = (day + 6) % 7;
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diffToMon));
  return start;
}

export async function recalculateSubjectWeeklyHours(userId: string, subjectId: string) {
  const weekStart = getStartOfCurrentWeek();
  const sessions = await prisma.studySession.findMany({
    where: {
      userId,
      subjectId,
      completed: true,
      startsAt: { gte: weekStart },
    },
    select: { durationMinutes: true, actualMinutes: true },
  });

  const totalMinutes = sessions.reduce(
    (sum, s) => sum + (s.actualMinutes ?? s.durationMinutes),
    0
  );
  const weeklyHoursLogged = Number((totalMinutes / 60).toFixed(1));

  const subject = await prisma.subject.findFirst({
    where: { id: subjectId, userId },
    select: { targetWeeklyHours: true, syllabusProgressPct: true },
  });
  if (!subject) return;

  await prisma.subject.update({
    where: { id: subjectId },
    data: { weeklyHoursLogged },
  });
}

export async function listSemesters(userId: string) {
  return prisma.semester.findMany({
    where: { userId },
    orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
    include: {
      _count: { select: { subjects: true } },
    },
  });
}

export async function createSemester(
  userId: string,
  input: { name: string; startDate: string; endDate: string; isCurrent: boolean }
) {
  return prisma.$transaction(async (tx) => {
    if (input.isCurrent) {
      await tx.semester.updateMany({
        where: { userId, isCurrent: true },
        data: { isCurrent: false },
      });
    }
    return tx.semester.create({
      data: {
        userId,
        name: input.name,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        isCurrent: input.isCurrent,
      },
    });
  });
}

export async function updateSemester(
  userId: string,
  semesterId: string,
  input: { name?: string; startDate?: string; endDate?: string; isCurrent?: boolean }
) {
  const existing = await prisma.semester.findFirst({
    where: { id: semesterId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'SEMESTER_NOT_FOUND', 'Semester not found');
  }

  return prisma.$transaction(async (tx) => {
    if (input.isCurrent) {
      await tx.semester.updateMany({
        where: { userId, isCurrent: true, id: { not: semesterId } },
        data: { isCurrent: false },
      });
    }
    return tx.semester.update({
      where: { id: semesterId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.startDate !== undefined ? { startDate: new Date(input.startDate) } : {}),
        ...(input.endDate !== undefined ? { endDate: new Date(input.endDate) } : {}),
        ...(input.isCurrent !== undefined ? { isCurrent: input.isCurrent } : {}),
      },
    });
  });
}

export async function deleteSemester(userId: string, semesterId: string) {
  const existing = await prisma.semester.findFirst({
    where: { id: semesterId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'SEMESTER_NOT_FOUND', 'Semester not found');
  }
  await prisma.semester.delete({ where: { id: semesterId } });
  return { deleted: true };
}

export async function listSubjects(userId: string) {
  return prisma.subject.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'asc' }],
    include: {
      semester: { select: { id: true, name: true, isCurrent: true } },
      attachments: { orderBy: { createdAt: 'desc' } },
      _count: {
        select: {
          assignments: true,
          studySessions: true,
          notes: true,
          attachments: true,
        },
      },
    },
  });
}

export async function createSubject(
  userId: string,
  input: {
    semesterId?: string | null;
    name: string;
    code: string;
    instructor: string;
    colorToken: string;
    targetWeeklyHours: number;
    syllabusProgressPct: number;
    examDate?: string | null;
    nextSessionLabel?: string | null;
  }
) {
  if (input.semesterId) {
    const sem = await prisma.semester.findFirst({
      where: { id: input.semesterId, userId },
      select: { id: true },
    });
    if (!sem) throw new AppError(400, 'INVALID_SEMESTER', 'Selected semester not found');
  }

  return prisma.subject.create({
    data: {
      userId,
      semesterId: input.semesterId ?? null,
      name: input.name,
      code: input.code,
      instructor: input.instructor,
      colorToken: input.colorToken,
      targetWeeklyHours: input.targetWeeklyHours,
      syllabusProgressPct: input.syllabusProgressPct,
      examDate: input.examDate ? new Date(input.examDate) : null,
      nextSessionLabel: input.nextSessionLabel ?? null,
    },
  });
}

export async function updateSubject(
  userId: string,
  subjectId: string,
  input: {
    semesterId?: string | null;
    name?: string;
    code?: string;
    instructor?: string;
    colorToken?: string;
    targetWeeklyHours?: number;
    syllabusProgressPct?: number;
    examDate?: string | null;
    nextSessionLabel?: string | null;
    attendanceAttended?: number;
    attendanceTotal?: number;
  }
) {
  const existing = await prisma.subject.findFirst({
    where: { id: subjectId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Subject not found');
  }

  if (input.semesterId) {
    const sem = await prisma.semester.findFirst({
      where: { id: input.semesterId, userId },
      select: { id: true },
    });
    if (!sem) throw new AppError(400, 'INVALID_SEMESTER', 'Selected semester not found');
  }

  return prisma.subject.update({
    where: { id: subjectId },
    data: {
      ...(input.semesterId !== undefined ? { semesterId: input.semesterId } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.instructor !== undefined ? { instructor: input.instructor } : {}),
      ...(input.colorToken !== undefined ? { colorToken: input.colorToken } : {}),
      ...(input.targetWeeklyHours !== undefined
        ? { targetWeeklyHours: input.targetWeeklyHours }
        : {}),
      ...(input.syllabusProgressPct !== undefined
        ? { syllabusProgressPct: input.syllabusProgressPct }
        : {}),
      ...(input.examDate !== undefined
        ? { examDate: input.examDate ? new Date(input.examDate) : null }
        : {}),
      ...(input.nextSessionLabel !== undefined
        ? { nextSessionLabel: input.nextSessionLabel }
        : {}),
      ...(input.attendanceAttended !== undefined
        ? { attendanceAttended: input.attendanceAttended }
        : {}),
      ...(input.attendanceTotal !== undefined
        ? { attendanceTotal: input.attendanceTotal }
        : {}),
    },
  });
}

export async function deleteSubject(userId: string, subjectId: string) {
  const existing = await prisma.subject.findFirst({
    where: { id: subjectId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Subject not found');
  }
  await prisma.subject.delete({ where: { id: subjectId } });
  return { deleted: true };
}

export async function listAssignments(userId: string, subjectId?: string) {
  return prisma.assignment.findMany({
    where: {
      userId,
      ...(subjectId ? { subjectId } : {}),
    },
    orderBy: [{ dueAt: 'asc' }],
    include: {
      subject: { select: { id: true, name: true, code: true, colorToken: true } },
    },
  });
}

export async function createAssignment(
  userId: string,
  input: {
    subjectId: string;
    title: string;
    description: string;
    assignmentType: AssignmentType;
    dueAt: string;
    weightPercent: number;
    scoreAchieved?: number | null;
    maxScore?: number | null;
    submissionStatus: SubmissionStatus;
    createLinkedTask?: boolean;
  }
) {
  const subject = await prisma.subject.findFirst({
    where: { id: input.subjectId, userId },
    select: { id: true },
  });
  if (!subject) {
    throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Subject not found');
  }

  return prisma.$transaction(async (tx) => {
    const assignment = await tx.assignment.create({
      data: {
        userId,
        subjectId: input.subjectId,
        title: input.title,
        description: input.description,
        assignmentType: input.assignmentType,
        dueAt: new Date(input.dueAt),
        weightPercent: input.weightPercent,
        scoreAchieved: input.scoreAchieved ?? null,
        maxScore: input.maxScore ?? null,
        submissionStatus: input.submissionStatus,
      },
      include: {
        subject: { select: { id: true, name: true, code: true, colorToken: true } },
      },
    });

    if (input.createLinkedTask) {
      const agg = await tx.task.aggregate({
        where: { userId },
        _max: { taskNumber: true },
      });
      const nextNum = (agg._max.taskNumber ?? 52) + 1;
      await tx.task.create({
        data: {
          userId,
          subjectId: input.subjectId,
          assignmentId: assignment.id,
          taskNumber: nextNum,
          title: input.title,
          description: input.description,
          category: 'study',
          priority: 'high',
          status: 'todo',
          dueAt: new Date(input.dueAt),
        },
      });
      await tx.deadline.create({
        data: {
          userId,
          subjectId: input.subjectId,
          title: input.title,
          dueAt: new Date(input.dueAt),
          priority: 'high',
          kind: input.assignmentType === 'exam_prep' ? 'exam' : 'submission',
        },
      });
    }

    return assignment;
  });
}

export async function updateAssignment(
  userId: string,
  assignmentId: string,
  input: {
    title?: string;
    description?: string;
    assignmentType?: AssignmentType;
    dueAt?: string;
    weightPercent?: number;
    scoreAchieved?: number | null;
    maxScore?: number | null;
    submissionStatus?: SubmissionStatus;
  }
) {
  const existing = await prisma.assignment.findFirst({
    where: { id: assignmentId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found');
  }

  return prisma.assignment.update({
    where: { id: assignmentId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.assignmentType !== undefined ? { assignmentType: input.assignmentType } : {}),
      ...(input.dueAt !== undefined ? { dueAt: new Date(input.dueAt) } : {}),
      ...(input.weightPercent !== undefined ? { weightPercent: input.weightPercent } : {}),
      ...(input.scoreAchieved !== undefined ? { scoreAchieved: input.scoreAchieved } : {}),
      ...(input.maxScore !== undefined ? { maxScore: input.maxScore } : {}),
      ...(input.submissionStatus !== undefined
        ? { submissionStatus: input.submissionStatus }
        : {}),
    },
    include: {
      subject: { select: { id: true, name: true, code: true, colorToken: true } },
    },
  });
}

export async function deleteAssignment(userId: string, assignmentId: string) {
  const existing = await prisma.assignment.findFirst({
    where: { id: assignmentId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', 'Assignment not found');
  }
  await prisma.assignment.delete({ where: { id: assignmentId } });
  return { deleted: true };
}
