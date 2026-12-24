import { prisma } from '@/lib/db';
import { AppError } from '@/lib/api-response';
import { isReservedUsername, normalizeUsername } from '@/lib/auth/tokens';
import { serializeUserContext } from './auth.service';
import type { ProfileVisibility, SkillProficiency } from '@prisma/client';

export async function getFullUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: {
        include: { university: true, department: true },
      },
      preferences: true,
      skills: {
        include: { skill: true },
        orderBy: { displayOrder: 'asc' },
      },
    },
  });

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User account not found');
  }

  return serializeUserContext(user);
}

export async function checkUsernameAvailability(rawUsername: string, currentUserId?: string) {
  const username = normalizeUsername(rawUsername);
  if (!/^[a-z0-9][a-z0-9_-]{2,29}$/.test(username) || isReservedUsername(username)) {
    return { available: false, reason: 'invalid_or_reserved' as const };
  }

  const existing = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });

  if (existing && existing.id !== currentUserId) {
    return { available: false, reason: 'taken' as const };
  }

  return { available: true, reason: null };
}

export async function updateStudentProfile(
  userId: string,
  input: {
    fullName?: string;
    username?: string;
    roleHeadline?: string;
    tagline?: string;
    bio?: string | null;
    avatarUrl?: string;
    universityId?: string | null;
    departmentId?: string | null;
    academicYear?: number | null;
    graduationYear?: number | null;
    currentSemesterLabel?: string | null;
    locationCity?: string | null;
    visibility?: ProfileVisibility;
    portfolioEnabled?: boolean;
    completeOnboarding?: boolean;
  }
) {
  if (input.username) {
    const check = await checkUsernameAvailability(input.username, userId);
    if (!check.available) {
      throw new AppError(409, 'USERNAME_TAKEN', 'Username is unavailable or reserved');
    }
  }

  if (input.universityId) {
    const uni = await prisma.university.findUnique({
      where: { id: input.universityId },
      select: { id: true },
    });
    if (!uni) {
      throw new AppError(400, 'INVALID_UNIVERSITY', 'Selected university was not found');
    }
  }

  if (input.departmentId) {
    const dept = await prisma.department.findUnique({
      where: { id: input.departmentId },
      select: { id: true, universityId: true },
    });
    if (!dept) {
      throw new AppError(400, 'INVALID_DEPARTMENT', 'Selected department was not found');
    }
    if (input.universityId && dept.universityId !== input.universityId) {
      throw new AppError(
        400,
        'DEPARTMENT_MISMATCH',
        'Department does not belong to the selected university'
      );
    }
  }

  const currentProfile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { onboardingCompletedAt: true },
  });

  const updated = await prisma.$transaction(async (tx) => {
    if (input.username) {
      await tx.user.update({
        where: { id: userId },
        data: { username: normalizeUsername(input.username) },
      });
    }

    await tx.studentProfile.upsert({
      where: { userId },
      create: {
        userId,
        fullName: input.fullName ?? 'Uni-Verse Student',
        roleHeadline: input.roleHeadline ?? 'University Student',
        tagline: input.tagline ?? 'Building better habits every day.',
        bio: input.bio ?? null,
        avatarUrl: input.avatarUrl ?? '/avatars/regular/avatar-01.jpg',
        universityId: input.universityId ?? null,
        departmentId: input.departmentId ?? null,
        academicYear: input.academicYear ?? null,
        graduationYear: input.graduationYear ?? null,
        currentSemesterLabel: input.currentSemesterLabel ?? null,
        locationCity: input.locationCity ?? null,
        visibility: input.visibility ?? 'university',
        portfolioEnabled: input.portfolioEnabled ?? false,
        onboardingCompletedAt: input.completeOnboarding ? new Date() : null,
      },
      update: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.roleHeadline !== undefined ? { roleHeadline: input.roleHeadline } : {}),
        ...(input.tagline !== undefined ? { tagline: input.tagline } : {}),
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
        ...(input.universityId !== undefined ? { universityId: input.universityId } : {}),
        ...(input.departmentId !== undefined ? { departmentId: input.departmentId } : {}),
        ...(input.academicYear !== undefined ? { academicYear: input.academicYear } : {}),
        ...(input.graduationYear !== undefined ? { graduationYear: input.graduationYear } : {}),
        ...(input.currentSemesterLabel !== undefined
          ? { currentSemesterLabel: input.currentSemesterLabel }
          : {}),
        ...(input.locationCity !== undefined ? { locationCity: input.locationCity } : {}),
        ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
        ...(input.portfolioEnabled !== undefined
          ? { portfolioEnabled: input.portfolioEnabled }
          : {}),
        ...(input.completeOnboarding && !currentProfile?.onboardingCompletedAt
          ? { onboardingCompletedAt: new Date() }
          : {}),
      },
    });

    return tx.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        profile: { include: { university: true, department: true } },
        preferences: true,
        skills: { include: { skill: true }, orderBy: { displayOrder: 'asc' } },
      },
    });
  });

  return serializeUserContext(updated);
}

export async function updateUserSkills(
  userId: string,
  skills: Array<{ skillId: string; proficiency: SkillProficiency }>
) {
  const uniqueIds = Array.from(new Set(skills.map((s) => s.skillId)));
  if (uniqueIds.length > 0) {
    const found = await prisma.skill.findMany({
      where: { id: { in: uniqueIds } },
      select: { id: true },
    });
    if (found.length !== uniqueIds.length) {
      throw new AppError(400, 'INVALID_SKILL', 'One or more selected skills do not exist');
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.userSkill.deleteMany({ where: { userId } });
    if (skills.length > 0) {
      await tx.userSkill.createMany({
        data: skills.map((s, idx) => ({
          userId,
          skillId: s.skillId,
          proficiency: s.proficiency,
          displayOrder: idx,
        })),
        skipDuplicates: true,
      });
    }
  });

  return getFullUserProfile(userId);
}
