import { z } from 'zod';
import { usernameSchema } from './auth';

function isValidAvatarUrl(val: string): boolean {
  if (val.startsWith('/avatars/') || val.startsWith('/uploads/avatars/')) {
    return !val.includes('..');
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  username: usernameSchema.optional(),
  roleHeadline: z.string().trim().min(2).max(100).optional(),
  tagline: z.string().trim().max(140).optional(),
  bio: z.string().trim().max(1000).nullable().optional(),
  avatarUrl: z
    .string()
    .trim()
    .max(512)
    .refine(isValidAvatarUrl, 'Invalid avatar path or HTTPS URL')
    .optional(),
  universityId: z.string().uuid().nullable().optional(),
  departmentId: z.string().uuid().nullable().optional(),
  academicYear: z.number().int().min(1).max(8).nullable().optional(),
  graduationYear: z.number().int().min(2020).max(2040).nullable().optional(),
  currentSemesterLabel: z.string().trim().max(48).nullable().optional(),
  locationCity: z.string().trim().max(80).nullable().optional(),
  visibility: z.enum(['public', 'university', 'friends', 'private']).optional(),
  portfolioEnabled: z.boolean().optional(),
  completeOnboarding: z.boolean().optional(),
});

export const updateSkillsSchema = z.object({
  skills: z
    .array(
      z.object({
        skillId: z.string().uuid(),
        proficiency: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
      })
    )
    .max(30),
});

export const presignAvatarSchema = z.object({
  mimeType: z.string().trim().min(1),
  byteSize: z.number().int().positive().max(5 * 1024 * 1024),
});

export const localSnapshotImportSchema = z.object({
  profile: z
    .object({
      name: z.string().trim().min(1).max(80).optional(),
      role: z.string().trim().max(100).optional(),
      tagline: z.string().trim().max(140).optional(),
      avatar: z.string().trim().max(512).optional(),
    })
    .optional(),
  subjects: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1).max(120),
        code: z.string().trim().min(1).max(24),
        teacher: z.string().trim().max(100).optional().default(''),
        color: z.string().trim().max(32).optional().default('#6255A5'),
        filesCount: z.number().int().min(0).max(1000).optional().default(0),
        weeklyHours: z.number().min(0).max(100).optional().default(0),
        targetHours: z.number().min(0).max(100).optional().default(5),
        progress: z.number().int().min(0).max(100).optional().default(0),
        nextSession: z.string().trim().max(80).optional(),
        examDate: z.string().trim().max(32).optional(),
      })
    )
    .max(50)
    .default([]),
  tasks: z
    .array(
      z.object({
        taskNumber: z.number().int().positive().optional(),
        title: z.string().trim().min(1).max(200),
        description: z.string().max(5000).optional().default(''),
        category: z.enum(['Study', 'Projects', 'Personal', 'Exercise']).optional().default('Study'),
        priority: z.enum(['high', 'medium', 'low']).optional().default('medium'),
        status: z
          .enum(['backlog', 'todo', 'in-progress', 'completed'])
          .optional()
          .default('todo'),
        dueDate: z.string().trim().max(40).optional(),
        project: z.string().trim().max(120).optional(),
        checklist: z
          .array(
            z.object({
              text: z.string().trim().min(1).max(240),
              completed: z.boolean().default(false),
            })
          )
          .max(50)
          .optional()
          .default([]),
      })
    )
    .max(200)
    .default([]),
  routines: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(140),
        time: z.string().trim().max(24).optional().default('08:00 AM'),
        category: z
          .enum(['morning', 'study', 'exercise', 'evening'])
          .optional()
          .default('morning'),
        streak: z.number().int().min(0).max(3650).optional().default(0),
        notes: z.string().max(500).optional(),
      })
    )
    .max(100)
    .default([]),
  sessions: z
    .array(
      z.object({
        subjectName: z.string().trim().min(1).max(120),
        topic: z.string().trim().min(1).max(200),
        date: z.string().trim().max(32),
        startTime: z.string().trim().max(24).optional().default('09:00 AM'),
        endTime: z.string().trim().max(24).optional().default('10:00 AM'),
        durationMinutes: z.number().int().min(5).max(720).optional().default(60),
        completed: z.boolean().optional().default(false),
        notes: z.string().max(2000).optional(),
      })
    )
    .max(200)
    .default([]),
  schedule: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(180),
        category: z.enum(['class', 'study', 'project', 'workout']).optional().default('study'),
        startTime: z.string().trim().max(24).optional().default('09:00 AM'),
        endTime: z.string().trim().max(24).optional().default('10:00 AM'),
        instructor: z.string().trim().max(100).optional(),
        room: z.string().trim().max(100).optional(),
        completed: z.boolean().optional().default(false),
        date: z.string().trim().max(32),
      })
    )
    .max(200)
    .default([]),
  deadlines: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(180),
        dueDate: z.string().trim().max(64),
        priority: z.enum(['high', 'medium', 'low']).optional().default('medium'),
        completed: z.boolean().optional().default(false),
      })
    )
    .max(100)
    .default([]),
});
