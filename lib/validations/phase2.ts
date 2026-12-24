import { z } from 'zod';

export const createSemesterSchema = z
  .object({
    name: z.string().trim().min(1).max(64),
    startDate: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
    endDate: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
    isCurrent: z.boolean().optional().default(true),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: 'End date must be after start date',
  });

export const updateSemesterSchema = z.object({
  name: z.string().trim().min(1).max(64).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isCurrent: z.boolean().optional(),
});

export const createSubjectSchema = z.object({
  semesterId: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(1).max(120),
  code: z.string().trim().min(1).max(24),
  instructor: z.string().trim().max(100).optional().default(''),
  colorToken: z.string().trim().max(32).optional().default('#6255A5'),
  targetWeeklyHours: z.number().min(0).max(80).optional().default(5),
  syllabusProgressPct: z.number().int().min(0).max(100).optional().default(0),
  examDate: z.string().nullable().optional(),
  nextSessionLabel: z.string().trim().max(80).nullable().optional(),
});

export const updateSubjectSchema = createSubjectSchema.partial().extend({
  attendanceAttended: z.number().int().min(0).optional(),
  attendanceTotal: z.number().int().min(0).optional(),
});

export const createAssignmentSchema = z
  .object({
    subjectId: z.string().uuid(),
    title: z.string().trim().min(1).max(180),
    description: z.string().max(5000).optional().default(''),
    assignmentType: z
      .enum(['homework', 'lab', 'essay', 'quiz', 'exam_prep'])
      .optional()
      .default('homework'),
    dueAt: z.string().min(1),
    weightPercent: z.number().min(0).max(100).optional().default(0),
    scoreAchieved: z.number().min(0).nullable().optional(),
    maxScore: z.number().positive().nullable().optional(),
    submissionStatus: z
      .enum(['not_started', 'in_progress', 'submitted', 'graded'])
      .optional()
      .default('not_started'),
    createLinkedTask: z.boolean().optional().default(false),
  })
  .refine(
    (d) =>
      d.scoreAchieved == null || d.maxScore == null || d.scoreAchieved <= d.maxScore,
    { message: 'Score achieved cannot exceed max score' }
  );

export const updateAssignmentSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  description: z.string().max(5000).optional(),
  assignmentType: z.enum(['homework', 'lab', 'essay', 'quiz', 'exam_prep']).optional(),
  dueAt: z.string().optional(),
  weightPercent: z.number().min(0).max(100).optional(),
  scoreAchieved: z.number().min(0).nullable().optional(),
  maxScore: z.number().positive().nullable().optional(),
  submissionStatus: z
    .enum(['not_started', 'in_progress', 'submitted', 'graded'])
    .optional(),
});

export const createProjectSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().max(4000).optional().default(''),
  category: z.string().trim().max(48).optional().default('General'),
  visibility: z.enum(['private', 'team', 'public']).optional().default('private'),
  status: z
    .enum(['planning', 'in_progress', 'review', 'completed', 'archived'])
    .optional()
    .default('in_progress'),
});

export const updateProjectSchema = createProjectSchema.partial().extend({
  progressPct: z.number().int().min(0).max(100).optional(),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional().default(''),
  projectId: z.string().uuid().nullable().optional(),
  subjectId: z.string().uuid().nullable().optional(),
  assignmentId: z.string().uuid().nullable().optional(),
  category: z.enum(['study', 'projects', 'personal', 'exercise']).optional().default('study'),
  priority: z.enum(['high', 'medium', 'low']).optional().default('medium'),
  status: z
    .enum(['backlog', 'todo', 'in_progress', 'completed', 'archived'])
    .optional()
    .default('todo'),
  estimatedMinutes: z.number().int().min(1).max(2400).nullable().optional(),
  dueAt: z.string().nullable().optional(),
  checklist: z
    .array(
      z.object({
        text: z.string().trim().min(1).max(240),
        completed: z.boolean().optional().default(false),
      })
    )
    .max(50)
    .optional()
    .default([]),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  projectId: z.string().uuid().nullable().optional(),
  subjectId: z.string().uuid().nullable().optional(),
  category: z.enum(['study', 'projects', 'personal', 'exercise']).optional(),
  priority: z.enum(['high', 'medium', 'low']).optional(),
  status: z.enum(['backlog', 'todo', 'in_progress', 'completed', 'archived']).optional(),
  position: z.number().int().min(0).optional(),
  estimatedMinutes: z.number().int().min(1).max(2400).nullable().optional(),
  dueAt: z.string().nullable().optional(),
});

export const moveTaskSchema = z.object({
  status: z.enum(['backlog', 'todo', 'in_progress', 'completed', 'archived']),
  position: z.number().int().min(0).optional(),
});

export const createChecklistItemSchema = z.object({
  text: z.string().trim().min(1).max(240),
});

export const updateChecklistItemSchema = z.object({
  text: z.string().trim().min(1).max(240).optional(),
  completed: z.boolean().optional(),
});

export const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export const createRoutineSchema = z.object({
  title: z.string().trim().min(1).max(140),
  scheduledTime: z.string().trim().min(1).max(24).default('08:00 AM'),
  category: z.enum(['morning', 'study', 'exercise', 'evening']).default('morning'),
  notes: z.string().max(500).nullable().optional(),
});

export const updateRoutineSchema = createRoutineSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const createHabitSchema = z.object({
  title: z.string().trim().min(1).max(140),
  frequency: z.enum(['daily', 'weekly']).default('daily'),
  targetCountPerPeriod: z.number().int().min(1).max(50).default(1),
  unitLabel: z.string().trim().min(1).max(32).default('times'),
});

export const updateHabitSchema = createHabitSchema.partial().extend({
  isArchived: z.boolean().optional(),
});

export const createStudySessionSchema = z
  .object({
    subjectId: z.string().uuid(),
    topic: z.string().trim().min(1).max(200),
    startsAt: z.string().min(1),
    endsAt: z.string().min(1),
    durationMinutes: z.number().int().min(5).max(720),
    mode: z.enum(['planned', 'pomodoro', 'deep_work']).optional().default('planned'),
    notes: z.string().max(5000).nullable().optional(),
    syncToCalendar: z.boolean().optional().default(true),
  })
  .refine((d) => new Date(d.endsAt) > new Date(d.startsAt), {
    message: 'Session end time must be after start time',
  });

export const updateStudySessionSchema = z.object({
  subjectId: z.string().uuid().optional(),
  topic: z.string().trim().min(1).max(200).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  durationMinutes: z.number().int().min(5).max(720).optional(),
  actualMinutes: z.number().int().min(1).max(720).nullable().optional(),
  focusRating: z.number().int().min(1).max(5).nullable().optional(),
  completed: z.boolean().optional(),
  notes: z.string().max(5000).nullable().optional(),
});

export const createCalendarEventSchema = z
  .object({
    title: z.string().trim().min(1).max(180),
    category: z
      .enum(['class', 'study', 'project', 'workout', 'exam', 'personal'])
      .default('study'),
    startsAt: z.string().min(1),
    endsAt: z.string().min(1),
    subjectId: z.string().uuid().nullable().optional(),
    projectId: z.string().uuid().nullable().optional(),
    instructor: z.string().trim().max(100).nullable().optional(),
    locationRoom: z.string().trim().max(100).nullable().optional(),
    recurrenceRrule: z.string().trim().max(255).nullable().optional(),
  })
  .refine((d) => new Date(d.endsAt) > new Date(d.startsAt), {
    message: 'Event end time must be after start time',
  });

export const updateCalendarEventSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  category: z.enum(['class', 'study', 'project', 'workout', 'exam', 'personal']).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  instructor: z.string().trim().max(100).nullable().optional(),
  locationRoom: z.string().trim().max(100).nullable().optional(),
  completed: z.boolean().optional(),
});

export const createDeadlineSchema = z.object({
  title: z.string().trim().min(1).max(180),
  dueAt: z.string().min(1),
  priority: z.enum(['high', 'medium', 'low']).default('medium'),
  kind: z.enum(['exam', 'submission', 'milestone', 'personal']).default('submission'),
  subjectId: z.string().uuid().nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
});

export const updateDeadlineSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  dueAt: z.string().optional(),
  priority: z.enum(['high', 'medium', 'low']).optional(),
  kind: z.enum(['exam', 'submission', 'milestone', 'personal']).optional(),
  completed: z.boolean().optional(),
});

export const createNoteSchema = z.object({
  title: z.string().trim().min(1).max(160),
  contentMarkdown: z.string().max(100000).optional().default(''),
  subjectId: z.string().uuid().nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(10).optional().default([]),
  colorTheme: z.string().trim().max(32).optional().default('lavender'),
  isPinned: z.boolean().optional().default(false),
});

export const updateNoteSchema = createNoteSchema.partial();

export const presignAttachmentSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(128),
  byteSize: z.number().int().positive().max(25 * 1024 * 1024),
  targetType: z.enum(['task', 'note', 'assignment', 'subject', 'project']),
  targetId: z.string().uuid(),
});
