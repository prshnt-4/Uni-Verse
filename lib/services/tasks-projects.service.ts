import { prisma } from '@/lib/db';
import { AppError } from '@/lib/api-response';
import type {
  Priority,
  ProjectStatus,
  ProjectVisibility,
  TaskCategory,
  TaskStatus,
} from '@prisma/client';

function slugifyProjectTitle(title: string): string {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'project';
  return `${base.slice(0, 80)}-${Math.floor(100 + Math.random() * 900)}`;
}

export async function listProjects(userId: string) {
  const projects = await prisma.project.findMany({
    where: { ownerId: userId },
    orderBy: [{ updatedAt: 'desc' }],
    include: {
      tasks: {
        select: { status: true },
      },
    },
  });

  return projects.map((project) => {
    const totalTasks = project.tasks.filter((t) => t.status !== 'archived').length;
    const completedTasks = project.tasks.filter((t) => t.status === 'completed').length;
    const computedProgress =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : project.progressPct;
    return {
      id: project.id,
      title: project.title,
      slug: project.slug,
      description: project.description,
      category: project.category,
      visibility: project.visibility,
      status: project.status,
      progressPct: computedProgress,
      totalTasks,
      completedTasks,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    };
  });
}

export async function createProject(
  userId: string,
  input: {
    title: string;
    description: string;
    category: string;
    visibility: ProjectVisibility;
    status: ProjectStatus;
  }
) {
  return prisma.project.create({
    data: {
      ownerId: userId,
      title: input.title,
      slug: slugifyProjectTitle(input.title),
      description: input.description,
      category: input.category,
      visibility: input.visibility,
      status: input.status,
    },
  });
}

export async function updateProject(
  userId: string,
  projectId: string,
  input: {
    title?: string;
    description?: string;
    category?: string;
    visibility?: ProjectVisibility;
    status?: ProjectStatus;
    progressPct?: number;
  }
) {
  const existing = await prisma.project.findFirst({
    where: { id: projectId, ownerId: userId },
  });
  if (!existing) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }

  return prisma.project.update({
    where: { id: projectId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.progressPct !== undefined ? { progressPct: input.progressPct } : {}),
    },
  });
}

export async function deleteProject(userId: string, projectId: string) {
  const existing = await prisma.project.findFirst({
    where: { id: projectId, ownerId: userId },
  });
  if (!existing) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }
  await prisma.project.delete({ where: { id: projectId } });
  return { deleted: true };
}

export interface ListTasksFilter {
  view?: string;
  projectId?: string;
  subjectId?: string;
  q?: string;
}

export async function listTasks(userId: string, filter: ListTasksFilter = {}) {
  const tasks = await prisma.task.findMany({
    where: {
      userId,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.subjectId ? { subjectId: filter.subjectId } : {}),
      ...(filter.q
        ? {
            OR: [
              { title: { contains: filter.q, mode: 'insensitive' } },
              { description: { contains: filter.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    include: {
      project: { select: { id: true, title: true } },
      subject: { select: { id: true, name: true, code: true, colorToken: true } },
      checklist: { orderBy: { position: 'asc' } },
      comments: {
        orderBy: { createdAt: 'asc' },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              profile: { select: { fullName: true, avatarUrl: true } },
            },
          },
        },
      },
      _count: { select: { attachments: true } },
      attachments: { orderBy: { createdAt: 'desc' } },
    },
  });

  const now = new Date();
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const priorityCount = tasks.filter(
    (t) => t.priority === 'high' && t.status !== 'completed' && t.status !== 'archived'
  ).length;
  const inboxCount = tasks.filter((t) => t.status === 'backlog' || t.status === 'todo').length;

  let filtered = tasks;
  switch (filter.view) {
    case 'priority':
      filtered = tasks
        .filter((t) => t.status !== 'completed' && t.status !== 'archived')
        .sort((a, b) => {
          const rank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
          return rank[a.priority] - rank[b.priority];
        });
      break;
    case 'inbox':
      filtered = tasks.filter((t) => t.status === 'backlog' || t.status === 'todo');
      break;
    case 'activity':
      filtered = [...tasks].sort(
        (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
      );
      break;
    case 'archive':
      filtered = tasks.filter((t) => t.status === 'archived');
      break;
    case 'today':
      filtered = tasks.filter(
        (t) =>
          t.status !== 'completed' &&
          t.status !== 'archived' &&
          t.dueAt !== null &&
          t.dueAt <= todayEnd
      );
      break;
    case 'upcoming':
      filtered = tasks.filter(
        (t) =>
          t.status !== 'completed' &&
          t.status !== 'archived' &&
          (t.dueAt === null || t.dueAt > todayEnd)
      );
      break;
    case 'completed':
      filtered = tasks.filter((t) => t.status === 'completed');
      break;
    default:
      filtered = tasks.filter((t) => t.status !== 'archived');
      break;
  }

  return {
    tasks: filtered,
    badges: {
      priority: priorityCount,
      inbox: inboxCount,
      archive: tasks.filter((t) => t.status === 'archived').length,
    },
  };
}

export async function createTask(
  userId: string,
  input: {
    title: string;
    description: string;
    projectId?: string | null;
    subjectId?: string | null;
    assignmentId?: string | null;
    category: TaskCategory;
    priority: Priority;
    status: TaskStatus;
    estimatedMinutes?: number | null;
    dueAt?: string | null;
    checklist: Array<{ text: string; completed?: boolean }>;
  }
) {
  if (input.projectId) {
    const proj = await prisma.project.findFirst({
      where: { id: input.projectId, ownerId: userId },
      select: { id: true },
    });
    if (!proj) throw new AppError(400, 'INVALID_PROJECT', 'Project not found');
  }

  if (input.subjectId) {
    const subj = await prisma.subject.findFirst({
      where: { id: input.subjectId, userId },
      select: { id: true },
    });
    if (!subj) throw new AppError(400, 'INVALID_SUBJECT', 'Subject not found');
  }

  return prisma.$transaction(async (tx) => {
    const agg = await tx.task.aggregate({
      where: { userId },
      _max: { taskNumber: true },
    });
    const taskNumber = (agg._max.taskNumber ?? 52) + 1;

    return tx.task.create({
      data: {
        userId,
        projectId: input.projectId ?? null,
        subjectId: input.subjectId ?? null,
        assignmentId: input.assignmentId ?? null,
        taskNumber,
        title: input.title,
        description: input.description,
        category: input.category,
        priority: input.priority,
        status: input.status,
        estimatedMinutes: input.estimatedMinutes ?? null,
        dueAt: input.dueAt ? new Date(input.dueAt) : null,
        completedAt: input.status === 'completed' ? new Date() : null,
        checklist: {
          create: input.checklist.map((item, idx) => ({
            text: item.text,
            completed: Boolean(item.completed),
            position: idx,
          })),
        },
      },
      include: {
        project: { select: { id: true, title: true } },
        subject: { select: { id: true, name: true, code: true, colorToken: true } },
        checklist: { orderBy: { position: 'asc' } },
        comments: true,
        _count: { select: { attachments: true } },
        attachments: { orderBy: { createdAt: 'desc' } },
      },
    });
  });
}

export async function updateTask(
  userId: string,
  taskId: string,
  input: {
    title?: string;
    description?: string;
    projectId?: string | null;
    subjectId?: string | null;
    category?: TaskCategory;
    priority?: Priority;
    status?: TaskStatus;
    position?: number;
    estimatedMinutes?: number | null;
    dueAt?: string | null;
  }
) {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
  }

  if (input.projectId) {
    const proj = await prisma.project.findFirst({
      where: { id: input.projectId, ownerId: userId },
      select: { id: true },
    });
    if (!proj) throw new AppError(400, 'INVALID_PROJECT', 'Project not found');
  }

  if (input.subjectId) {
    const subj = await prisma.subject.findFirst({
      where: { id: input.subjectId, userId },
      select: { id: true },
    });
    if (!subj) throw new AppError(400, 'INVALID_SUBJECT', 'Subject not found');
  }

  const nextStatus = input.status ?? existing.status;
  const completedAt =
    nextStatus === 'completed'
      ? existing.completedAt ?? new Date()
      : input.status !== undefined
      ? null
      : existing.completedAt;

  return prisma.task.update({
    where: { id: taskId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
      ...(input.subjectId !== undefined ? { subjectId: input.subjectId } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.status !== undefined ? { status: input.status, completedAt } : {}),
      ...(input.position !== undefined ? { position: input.position } : {}),
      ...(input.estimatedMinutes !== undefined
        ? { estimatedMinutes: input.estimatedMinutes }
        : {}),
      ...(input.dueAt !== undefined
        ? { dueAt: input.dueAt ? new Date(input.dueAt) : null }
        : {}),
    },
    include: {
      project: { select: { id: true, title: true } },
      subject: { select: { id: true, name: true, code: true, colorToken: true } },
      checklist: { orderBy: { position: 'asc' } },
      comments: {
        orderBy: { createdAt: 'asc' },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              profile: { select: { fullName: true, avatarUrl: true } },
            },
          },
        },
      },
      _count: { select: { attachments: true } },
      attachments: { orderBy: { createdAt: 'desc' } },
    },
  });
}

export async function deleteTask(userId: string, taskId: string) {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
  }
  await prisma.task.delete({ where: { id: taskId } });
  return { deleted: true };
}

export async function addChecklistItem(userId: string, taskId: string, text: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, userId },
    include: { checklist: { select: { position: true } } },
  });
  if (!task) {
    throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
  }
  const maxPos = task.checklist.reduce((m, item) => Math.max(m, item.position), -1);
  return prisma.taskChecklistItem.create({
    data: {
      taskId,
      text,
      position: maxPos + 1,
    },
  });
}

export async function updateChecklistItem(
  userId: string,
  taskId: string,
  itemId: string,
  input: { text?: string; completed?: boolean }
) {
  const item = await prisma.taskChecklistItem.findFirst({
    where: { id: itemId, taskId, task: { userId } },
  });
  if (!item) {
    throw new AppError(404, 'CHECKLIST_ITEM_NOT_FOUND', 'Checklist item not found');
  }
  return prisma.taskChecklistItem.update({
    where: { id: itemId },
    data: {
      ...(input.text !== undefined ? { text: input.text } : {}),
      ...(input.completed !== undefined ? { completed: input.completed } : {}),
    },
  });
}

export async function deleteChecklistItem(userId: string, taskId: string, itemId: string) {
  const item = await prisma.taskChecklistItem.findFirst({
    where: { id: itemId, taskId, task: { userId } },
  });
  if (!item) {
    throw new AppError(404, 'CHECKLIST_ITEM_NOT_FOUND', 'Checklist item not found');
  }
  await prisma.taskChecklistItem.delete({ where: { id: itemId } });
  return { deleted: true };
}

export async function addTaskComment(userId: string, taskId: string, body: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, userId },
    select: { id: true },
  });
  if (!task) {
    throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
  }
  return prisma.comment.create({
    data: {
      authorId: userId,
      taskId,
      body,
    },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          profile: { select: { fullName: true, avatarUrl: true } },
        },
      },
    },
  });
}
