import { prisma } from '@/lib/db';
import { getStartOfCurrentWeek } from './academics.service';

export async function getDashboardSummary(userId: string) {
  const now = new Date();
  const weekStart = getStartOfCurrentWeek();
  const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000 - 1);

  const [tasks, subjects, projects, sessions, routines, upcomingEvents, upcomingDeadlines, courseAttachments, prefs] =
    await Promise.all([
      prisma.task.findMany({
        where: { userId, status: { not: 'archived' } },
        select: { id: true, status: true, priority: true, category: true, completedAt: true },
      }),
      prisma.subject.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.project.findMany({
        where: { ownerId: userId, status: { not: 'archived' } },
        select: { id: true, status: true },
      }),
      prisma.studySession.findMany({
        where: { userId, startsAt: { gte: weekStart } },
        select: { startsAt: true, durationMinutes: true, actualMinutes: true, completed: true },
      }),
      prisma.routine.findMany({
        where: { userId, isActive: true },
        select: { id: true },
      }),
      prisma.calendarEvent.findMany({
        where: { userId, completed: false, startsAt: { gte: now } },
        orderBy: { startsAt: 'asc' },
        take: 1,
      }),
      prisma.deadline.findMany({
        where: { userId, completed: false, dueAt: { gte: now } },
        orderBy: { dueAt: 'asc' },
        take: 1,
      }),
      prisma.attachment.findMany({
        where: { uploaderId: userId, subjectId: { not: null } },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          subject: { select: { id: true, code: true, name: true, instructor: true } },
        },
      }),
      prisma.userPreference.findUnique({
        where: { userId },
        select: { dailyStudyGoalMinutes: true },
      }),
    ]);

  const completedTasksCount = tasks.filter((t) => t.status === 'completed').length;
  const remainingTasksCount = tasks.filter((t) => t.status !== 'completed').length;
  const tasksCompletedThisWeek = tasks.filter(
    (t) => t.status === 'completed' && t.completedAt && t.completedAt >= weekStart
  ).length;

  const todayPlannedMinutes = sessions
    .filter((s) => s.startsAt >= todayStart && s.startsAt <= todayEnd)
    .reduce((acc, s) => acc + s.durationMinutes, 0);

  const weeklyCompletedMinutes = sessions
    .filter((s) => s.completed)
    .reduce((acc, s) => acc + (s.actualMinutes ?? s.durationMinutes), 0);
  const studyHoursThisWeek = Number((weeklyCompletedMinutes / 60).toFixed(1));

  const targetDailyHours = Number(((prefs?.dailyStudyGoalMinutes ?? 180) / 60).toFixed(1));
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const shortLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  const productivityOverview = dayLabels.map((day, idx) => {
    const dayStart = new Date(weekStart.getTime() + idx * 86400000);
    const dayEnd = new Date(dayStart.getTime() + 86400000);
    const dayTasks = tasks.filter(
      (t) => t.completedAt && t.completedAt >= dayStart && t.completedAt < dayEnd
    ).length;
    const dayMinutes = sessions
      .filter((s) => s.completed && s.startsAt >= dayStart && s.startsAt < dayEnd)
      .reduce((sum, s) => sum + (s.actualMinutes ?? s.durationMinutes), 0);
    return {
      day,
      tasks: dayTasks,
      studyHours: Number((dayMinutes / 60).toFixed(1)),
    };
  });

  const studyHoursDistribution = shortLabels.map((day, idx) => ({
    day,
    hours: productivityOverview[idx].studyHours,
    target: targetDailyHours,
  }));

  const totalCategoryTasks = tasks.length || 1;
  const categoryCounts = {
    Study: tasks.filter((t) => t.category === 'study').length,
    Projects: tasks.filter((t) => t.category === 'projects').length,
    Personal: tasks.filter((t) => t.category === 'personal').length,
    Exercise: tasks.filter((t) => t.category === 'exercise').length,
  };
  const taskDistribution = [
    { name: 'Study', value: Math.round((categoryCounts.Study / totalCategoryTasks) * 100), color: '#6255A5' },
    { name: 'Projects', value: Math.round((categoryCounts.Projects / totalCategoryTasks) * 100), color: '#6F91D5' },
    { name: 'Personal', value: Math.round((categoryCounts.Personal / totalCategoryTasks) * 100), color: '#F3AFA5' },
    { name: 'Exercise', value: Math.round((categoryCounts.Exercise / totalCategoryTasks) * 100), color: '#9CCDB7' },
  ];

  const weeklyProgressPercent =
    tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;

  return {
    kpis: {
      completedTasksCount,
      remainingTasksCount,
      tasksCompletedThisWeek,
      totalTasksCount: tasks.length,
      studyHoursTodayMinutes: todayPlannedMinutes,
      studyHoursThisWeek,
      weeklyGoalHours: Number((targetDailyHours * 7).toFixed(1)),
      activeProjectsCount: projects.filter((p) => p.status !== 'completed').length,
      activeRoutinesCount: routines.length,
      weeklyProgressPercent,
    },
    charts: {
      productivityOverview,
      studyHoursDistribution,
      taskDistribution,
    },
    featuredSubjects: subjects.slice(0, 3),
    nextUp: {
      event: upcomingEvents[0] ?? null,
      deadline: upcomingDeadlines[0] ?? null,
    },
    courseMaterials: courseAttachments,
    sidebarBadges: {
      priority: tasks.filter((t) => t.priority === 'high' && t.status !== 'completed').length,
      inbox: tasks.filter((t) => t.status === 'backlog' || t.status === 'todo').length,
    },
  };
}

export async function globalSearch(userId: string, query: string) {
  const q = query.trim();
  if (!q) {
    return { tasks: [], projects: [], subjects: [], notes: [], deadlines: [] };
  }

  const [tasks, projects, subjects, notes, deadlines] = await Promise.all([
    prisma.task.findMany({
      where: {
        userId,
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: 6,
      select: { id: true, taskNumber: true, title: true, status: true, priority: true },
    }),
    prisma.project.findMany({
      where: {
        ownerId: userId,
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: 5,
      select: { id: true, title: true, category: true, status: true },
    }),
    prisma.subject.findMany({
      where: {
        userId,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { code: { contains: q, mode: 'insensitive' } },
          { instructor: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: 5,
      select: { id: true, code: true, name: true, instructor: true },
    }),
    prisma.note.findMany({
      where: {
        userId,
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { contentMarkdown: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: 5,
      select: { id: true, title: true, updatedAt: true },
    }),
    prisma.deadline.findMany({
      where: {
        userId,
        title: { contains: q, mode: 'insensitive' },
      },
      take: 5,
      select: { id: true, title: true, dueAt: true, completed: true },
    }),
  ]);

  return { tasks, projects, subjects, notes, deadlines };
}
