import { prisma } from '@/lib/db';
import { AppError } from '@/lib/api-response';
import type { HabitFrequency, RoutineCategory } from '@prisma/client';

/**
 * Computes consecutive-day streak ending today or yesterday from sorted/unsorted YYYY-MM-DD log dates.
 */
export function computeConsecutiveDayStreak(dateStrings: string[], referenceDateIso: string): number {
  if (dateStrings.length === 0) return 0;
  const logged = new Set(dateStrings);

  const ref = new Date(`${referenceDateIso}T00:00:00.000Z`);
  if (Number.isNaN(ref.getTime())) return 0;

  const formatIso = (d: Date) => d.toISOString().slice(0, 10);
  const todayStr = formatIso(ref);

  const cursor = new Date(ref);
  if (!logged.has(todayStr)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!logged.has(formatIso(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (logged.has(formatIso(cursor))) {
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function getLocalDateIso(timezone = 'UTC'): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    if (/^\d{4}-\d{2}-\d{2}$/.test(parts)) return parts;
  } catch {
    // Fallback below
  }
  return new Date().toISOString().slice(0, 10);
}

export function validateLogDate(dateIso: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
    throw new AppError(400, 'INVALID_DATE', 'Date must be formatted as YYYY-MM-DD');
  }
  const parsed = new Date(`${dateIso}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dateIso) {
    throw new AppError(400, 'INVALID_DATE', 'Invalid calendar date');
  }
  const maxFuture = new Date(Date.now() + 36 * 60 * 60 * 1000);
  if (parsed > maxFuture) {
    throw new AppError(400, 'FUTURE_DATE_NOT_ALLOWED', 'Cannot log completions in the future');
  }
  return parsed;
}

export async function listRoutines(userId: string) {
  const pref = await prisma.userPreference.findUnique({
    where: { userId },
    select: { timezone: true },
  });
  const todayIso = getLocalDateIso(pref?.timezone || 'UTC');

  const routines = await prisma.routine.findMany({
    where: { userId, isActive: true },
    orderBy: [{ createdAt: 'asc' }],
    include: {
      logs: {
        orderBy: { completedOnDate: 'desc' },
        take: 90,
      },
    },
  });

  return {
    todayIso,
    routines: routines.map((r) => {
      const logDates = r.logs.map((l) => l.completedOnDate.toISOString().slice(0, 10));
      const completedToday = logDates.includes(todayIso);
      const computedStreak = computeConsecutiveDayStreak(logDates, todayIso);
      return {
        id: r.id,
        title: r.title,
        scheduledTime: r.scheduledTime,
        category: r.category,
        notes: r.notes,
        completedToday,
        currentStreak: computedStreak,
        longestStreak: Math.max(r.longestStreak, computedStreak),
        recentDates: logDates.slice(0, 7),
      };
    }),
  };
}

export async function createRoutine(
  userId: string,
  input: {
    title: string;
    scheduledTime: string;
    category: RoutineCategory;
    notes?: string | null;
  }
) {
  return prisma.routine.create({
    data: {
      userId,
      title: input.title,
      scheduledTime: input.scheduledTime,
      category: input.category,
      notes: input.notes ?? null,
    },
  });
}

export async function updateRoutine(
  userId: string,
  routineId: string,
  input: {
    title?: string;
    scheduledTime?: string;
    category?: RoutineCategory;
    notes?: string | null;
    isActive?: boolean;
  }
) {
  const existing = await prisma.routine.findFirst({
    where: { id: routineId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'ROUTINE_NOT_FOUND', 'Routine item not found');
  }
  return prisma.routine.update({
    where: { id: routineId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.scheduledTime !== undefined ? { scheduledTime: input.scheduledTime } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
}

export async function deleteRoutine(userId: string, routineId: string) {
  const existing = await prisma.routine.findFirst({
    where: { id: routineId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'ROUTINE_NOT_FOUND', 'Routine item not found');
  }
  await prisma.routine.delete({ where: { id: routineId } });
  return { deleted: true };
}

export async function toggleRoutineLog(userId: string, routineId: string, dateIso: string) {
  const routine = await prisma.routine.findFirst({
    where: { id: routineId, userId },
  });
  if (!routine) {
    throw new AppError(404, 'ROUTINE_NOT_FOUND', 'Routine item not found');
  }

  const targetDate = validateLogDate(dateIso);
  const existingLog = await prisma.routineLog.findUnique({
    where: {
      routineId_completedOnDate: {
        routineId,
        completedOnDate: targetDate,
      },
    },
  });

  if (existingLog) {
    await prisma.routineLog.delete({ where: { id: existingLog.id } });
  } else {
    await prisma.routineLog.create({
      data: {
        routineId,
        completedOnDate: targetDate,
      },
    });
  }

  const allLogs = await prisma.routineLog.findMany({
    where: { routineId },
    select: { completedOnDate: true },
  });
  const pref = await prisma.userPreference.findUnique({
    where: { userId },
    select: { timezone: true },
  });
  const todayIso = getLocalDateIso(pref?.timezone || 'UTC');
  const dates = allLogs.map((l) => l.completedOnDate.toISOString().slice(0, 10));
  const currentStreak = computeConsecutiveDayStreak(dates, todayIso);
  const longestStreak = Math.max(routine.longestStreak, currentStreak);

  await prisma.routine.update({
    where: { id: routineId },
    data: { currentStreak, longestStreak },
  });

  return {
    completed: !existingLog,
    currentStreak,
    longestStreak,
  };
}

export async function listHabits(userId: string) {
  const pref = await prisma.userPreference.findUnique({
    where: { userId },
    select: { timezone: true },
  });
  const todayIso = getLocalDateIso(pref?.timezone || 'UTC');

  const habits = await prisma.habit.findMany({
    where: { userId, isArchived: false },
    orderBy: { createdAt: 'asc' },
    include: {
      logs: {
        orderBy: { loggedDate: 'desc' },
        take: 90,
      },
    },
  });

  return {
    todayIso,
    habits: habits.map((h) => {
      const todayLog = h.logs.find(
        (l) => l.loggedDate.toISOString().slice(0, 10) === todayIso
      );
      const completedDates = h.logs
        .filter((l) => l.valueCount >= h.targetCountPerPeriod)
        .map((l) => l.loggedDate.toISOString().slice(0, 10));
      const streak = computeConsecutiveDayStreak(completedDates, todayIso);
      return {
        id: h.id,
        title: h.title,
        frequency: h.frequency,
        targetCountPerPeriod: h.targetCountPerPeriod,
        unitLabel: h.unitLabel,
        todayCount: todayLog?.valueCount ?? 0,
        currentStreak: streak,
        longestStreak: Math.max(h.longestStreak, streak),
      };
    }),
  };
}

export async function createHabit(
  userId: string,
  input: {
    title: string;
    frequency: HabitFrequency;
    targetCountPerPeriod: number;
    unitLabel: string;
  }
) {
  return prisma.habit.create({
    data: {
      userId,
      title: input.title,
      frequency: input.frequency,
      targetCountPerPeriod: input.targetCountPerPeriod,
      unitLabel: input.unitLabel,
    },
  });
}

export async function logHabit(userId: string, habitId: string, dateIso: string, delta = 1) {
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId },
  });
  if (!habit) {
    throw new AppError(404, 'HABIT_NOT_FOUND', 'Habit not found');
  }
  const targetDate = validateLogDate(dateIso);
  const existing = await prisma.habitLog.findUnique({
    where: {
      habitId_loggedDate: {
        habitId,
        loggedDate: targetDate,
      },
    },
  });

  const nextValue = Math.max(0, (existing?.valueCount ?? 0) + delta);
  if (nextValue === 0 && existing) {
    await prisma.habitLog.delete({ where: { id: existing.id } });
  } else if (nextValue > 0) {
    await prisma.habitLog.upsert({
      where: {
        habitId_loggedDate: {
          habitId,
          loggedDate: targetDate,
        },
      },
      update: { valueCount: nextValue },
      create: {
        habitId,
        loggedDate: targetDate,
        valueCount: nextValue,
      },
    });
  }

  return { valueCount: nextValue };
}

export async function updateHabit(
  userId: string,
  habitId: string,
  input: {
    title?: string;
    frequency?: HabitFrequency;
    targetCountPerPeriod?: number;
    unitLabel?: string;
    isArchived?: boolean;
  }
) {
  const existing = await prisma.habit.findFirst({
    where: { id: habitId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'HABIT_NOT_FOUND', 'Habit not found');
  }
  return prisma.habit.update({
    where: { id: habitId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.frequency !== undefined ? { frequency: input.frequency } : {}),
      ...(input.targetCountPerPeriod !== undefined
        ? { targetCountPerPeriod: input.targetCountPerPeriod }
        : {}),
      ...(input.unitLabel !== undefined ? { unitLabel: input.unitLabel } : {}),
      ...(input.isArchived !== undefined ? { isArchived: input.isArchived } : {}),
    },
  });
}

export async function deleteHabit(userId: string, habitId: string) {
  const existing = await prisma.habit.findFirst({
    where: { id: habitId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'HABIT_NOT_FOUND', 'Habit not found');
  }
  await prisma.habit.delete({ where: { id: habitId } });
  return { deleted: true };
}
