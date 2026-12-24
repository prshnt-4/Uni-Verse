import { prisma } from '@/lib/db';
import { env } from '@/lib/env';
import { AppError } from '@/lib/api-response';
import { sendTransactionalEmail } from '@/lib/email';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import {
  createSession,
  revokeAllUserSessions,
  revokeCurrentSession,
} from '@/lib/auth/session';
import {
  generateOpaqueToken,
  hashToken,
  normalizeEmail,
  normalizeUsername,
} from '@/lib/auth/tokens';

const EMAIL_VERIFY_TTL_HOURS = 24;
const PASSWORD_RESET_TTL_MINUTES = 15;

export function serializeUserContext(user: {
  id: string;
  email: string;
  username: string;
  globalRole: string;
  emailVerifiedAt: Date | null;
  universityVerifiedAt: Date | null;
  profile: {
    fullName: string;
    roleHeadline: string;
    tagline: string;
    bio: string | null;
    avatarUrl: string;
    universityId: string | null;
    departmentId: string | null;
    academicYear: number | null;
    graduationYear: number | null;
    currentSemesterLabel: string | null;
    locationCity: string | null;
    visibility: string;
    portfolioEnabled: boolean;
    onboardingCompletedAt: Date | null;
    hasImportedLocalSnapshot: boolean;
    streakDays: number;
    tasksCompletedTotal: number;
    studyHoursTotal: number;
    university?: { id: string; name: string; shortName: string | null; domain: string } | null;
    department?: { id: string; name: string; code: string } | null;
  } | null;
  preferences?: {
    theme: string;
    timezone: string;
    weekStartDay: string;
    dailyStudyGoalMinutes: number;
    reducedMotion: boolean;
    aiAssistantEnabled: boolean;
  } | null;
  skills?: Array<{
    proficiency: string;
    endorsementsCount: number;
    skill: { id: string; name: string; slug: string; category: string };
  }>;
}) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    globalRole: user.globalRole,
    emailVerified: Boolean(user.emailVerifiedAt),
    universityVerified: Boolean(user.universityVerifiedAt),
    profile: user.profile
      ? {
          fullName: user.profile.fullName,
          roleHeadline: user.profile.roleHeadline,
          tagline: user.profile.tagline,
          bio: user.profile.bio,
          avatarUrl: user.profile.avatarUrl,
          universityId: user.profile.universityId,
          departmentId: user.profile.departmentId,
          university: user.profile.university ?? null,
          department: user.profile.department ?? null,
          academicYear: user.profile.academicYear,
          graduationYear: user.profile.graduationYear,
          currentSemesterLabel: user.profile.currentSemesterLabel,
          locationCity: user.profile.locationCity,
          visibility: user.profile.visibility,
          portfolioEnabled: user.profile.portfolioEnabled,
          onboardingCompleted: Boolean(user.profile.onboardingCompletedAt),
          hasImportedLocalSnapshot: user.profile.hasImportedLocalSnapshot,
          streakDays: user.profile.streakDays,
          tasksCompletedTotal: user.profile.tasksCompletedTotal,
          studyHoursTotal: user.profile.studyHoursTotal,
        }
      : null,
    preferences: user.preferences ?? null,
    skills:
      user.skills?.map((us) => ({
        id: us.skill.id,
        name: us.skill.name,
        slug: us.skill.slug,
        category: us.skill.category,
        proficiency: us.proficiency,
        endorsementsCount: us.endorsementsCount,
      })) ?? [],
  };
}

export async function registerUser(input: {
  fullName: string;
  email: string;
  username: string;
  password: string;
}) {
  const email = normalizeEmail(input.email);
  const username = normalizeUsername(input.username);

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { username }],
    },
    select: { email: true, username: true },
  });

  if (existing) {
    if (existing.email === email) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
    }
    throw new AppError(409, 'USERNAME_TAKEN', 'This username is already taken');
  }

  const passwordHash = await hashPassword(input.password);
  const rawVerifyToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawVerifyToken);
  const expiresAt = new Date(Date.now() + EMAIL_VERIFY_TTL_HOURS * 60 * 60 * 1000);

  const createdUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        username,
        passwordHash,
        profile: {
          create: {
            fullName: input.fullName.trim(),
            avatarUrl: '/avatars/regular/avatar-01.jpg',
          },
        },
        preferences: {
          create: {},
        },
      },
      include: {
        profile: true,
        preferences: true,
      },
    });

    await tx.verificationToken.create({
      data: {
        userId: user.id,
        email,
        tokenHash,
        kind: 'email_verification',
        expiresAt,
      },
    });

    return user;
  });

  const verifyUrl = `${env.NEXT_PUBLIC_APP_URL}/verify-email?token=${encodeURIComponent(
    rawVerifyToken
  )}`;

  const emailResult = await sendTransactionalEmail({
    to: email,
    subject: 'Verify your Uni-Verse email address',
    html: `<p>Welcome to Uni-Verse, ${createdUser.profile?.fullName}!</p><p>Verify your email by clicking <a href="${verifyUrl}">this link</a> (expires in ${EMAIL_VERIFY_TTL_HOURS} hours).</p>`,
    text: `Welcome to Uni-Verse! Verify your email here: ${verifyUrl}`,
  });

  return {
    user: serializeUserContext(createdUser),
    verificationRequired: true,
    ...(env.NODE_ENV !== 'production' && emailResult.mode === 'dev-log'
      ? { devVerificationUrl: verifyUrl }
      : {}),
  };
}

export async function loginWithPassword(
  input: { email: string; password: string },
  headers?: Headers
) {
  const email = normalizeEmail(input.email);
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      profile: {
        include: { university: true, department: true },
      },
      preferences: true,
      skills: { include: { skill: true }, orderBy: { displayOrder: 'asc' } },
    },
  });

  if (!user || !user.passwordHash) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const valid = await verifyPassword(user.passwordHash, input.password);
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (user.status !== 'active') {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'This account is suspended or pending deletion');
  }

  if (!user.emailVerifiedAt) {
    throw new AppError(
      403,
      'EMAIL_NOT_VERIFIED',
      'Please verify your email address before signing in'
    );
  }

  const sessionData = await createSession(user.id, headers);
  return {
    user: serializeUserContext(user),
    sessionData,
  };
}

export async function verifyEmailByToken(rawToken: string, headers?: Headers) {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.verificationToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          profile: { include: { university: true, department: true } },
          preferences: true,
          skills: { include: { skill: true }, orderBy: { displayOrder: 'asc' } },
        },
      },
    },
  });

  if (
    !record ||
    record.kind !== 'email_verification' ||
    record.consumedAt ||
    record.expiresAt <= new Date()
  ) {
    throw new AppError(400, 'INVALID_OR_EXPIRED_TOKEN', 'Verification link is invalid or expired');
  }

  const now = new Date();
  const updatedUser = await prisma.$transaction(async (tx) => {
    await tx.verificationToken.update({
      where: { id: record.id },
      data: { consumedAt: now },
    });

    const emailDomain = record.email.split('@')[1]?.toLowerCase();
    const matchedUni = emailDomain
      ? await tx.university.findUnique({ where: { domain: emailDomain } })
      : null;

    return tx.user.update({
      where: { id: record.userId },
      data: {
        emailVerifiedAt: record.user.emailVerifiedAt ?? now,
        ...(matchedUni && matchedUni.verifiedPartner
          ? { universityVerifiedAt: now }
          : {}),
      },
      include: {
        profile: { include: { university: true, department: true } },
        preferences: true,
        skills: { include: { skill: true }, orderBy: { displayOrder: 'asc' } },
      },
    });
  });

  const sessionData = await createSession(updatedUser.id, headers);
  return {
    user: serializeUserContext(updatedUser),
    sessionData,
  };
}

export async function resendVerificationEmail(rawEmail: string) {
  const email = normalizeEmail(rawEmail);
  const user = await prisma.user.findUnique({
    where: { email },
    include: { profile: true },
  });

  if (!user || user.emailVerifiedAt) {
    // Do not leak account existence or verification state
    return { sent: true };
  }

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + EMAIL_VERIFY_TTL_HOURS * 60 * 60 * 1000);

  await prisma.verificationToken.create({
    data: {
      userId: user.id,
      email,
      tokenHash,
      kind: 'email_verification',
      expiresAt,
    },
  });

  const verifyUrl = `${env.NEXT_PUBLIC_APP_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const emailResult = await sendTransactionalEmail({
    to: email,
    subject: 'Verify your Uni-Verse email address',
    html: `<p>Click <a href="${verifyUrl}">here</a> to verify your Uni-Verse email.</p>`,
    text: `Verify your Uni-Verse email here: ${verifyUrl}`,
  });

  return {
    sent: true,
    ...(env.NODE_ENV !== 'production' && emailResult.mode === 'dev-log'
      ? { devVerificationUrl: verifyUrl }
      : {}),
  };
}

export async function requestPasswordReset(rawEmail: string) {
  const email = normalizeEmail(rawEmail);
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || user.status !== 'active') {
    return { sent: true };
  }

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MINUTES * 60 * 1000);

  await prisma.verificationToken.create({
    data: {
      userId: user.id,
      email,
      tokenHash,
      kind: 'password_reset',
      expiresAt,
    },
  });

  const resetUrl = `${env.NEXT_PUBLIC_APP_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const emailResult = await sendTransactionalEmail({
    to: email,
    subject: 'Reset your Uni-Verse password',
    html: `<p>Reset your Uni-Verse password <a href="${resetUrl}">here</a>. This link expires in ${PASSWORD_RESET_TTL_MINUTES} minutes.</p>`,
    text: `Reset your Uni-Verse password here: ${resetUrl}`,
  });

  return {
    sent: true,
    ...(env.NODE_ENV !== 'production' && emailResult.mode === 'dev-log'
      ? { devResetUrl: resetUrl }
      : {}),
  };
}

export async function resetPasswordWithToken(rawToken: string, newPassword: string) {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.verificationToken.findUnique({
    where: { tokenHash },
  });

  if (
    !record ||
    record.kind !== 'password_reset' ||
    record.consumedAt ||
    record.expiresAt <= new Date()
  ) {
    throw new AppError(400, 'INVALID_OR_EXPIRED_TOKEN', 'Reset link is invalid or expired');
  }

  const passwordHash = await hashPassword(newPassword);
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.verificationToken.update({
      where: { id: record.id },
      data: { consumedAt: now },
    });
    await tx.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    });
  });

  await revokeAllUserSessions(record.userId);
  return { reset: true };
}

export async function completeOAuthLogin(
  input: {
    provider: 'google' | 'github';
    providerAccountId: string;
    email: string;
    fullName: string;
    avatarUrl?: string;
  },
  headers?: Headers
) {
  const email = normalizeEmail(input.email);
  const now = new Date();

  const existingOAuth = await prisma.oAuthAccount.findUnique({
    where: {
      provider_providerAccountId: {
        provider: input.provider,
        providerAccountId: input.providerAccountId,
      },
    },
    include: { user: true },
  });

  let userId = existingOAuth?.userId;

  if (!userId) {
    const existingByEmail = await prisma.user.findUnique({ where: { email } });
    if (existingByEmail) {
      await prisma.oAuthAccount.create({
        data: {
          userId: existingByEmail.id,
          provider: input.provider,
          providerAccountId: input.providerAccountId,
        },
      });
      if (!existingByEmail.emailVerifiedAt) {
        await prisma.user.update({
          where: { id: existingByEmail.id },
          data: { emailVerifiedAt: now },
        });
      }
      userId = existingByEmail.id;
    } else {
      const baseSlug = normalizeUsername(email.split('@')[0] || 'student')
        .replace(/[^a-z0-9_-]/g, '')
        .slice(0, 20) || 'student';
      let candidateUsername = baseSlug.length >= 3 ? baseSlug : `${baseSlug}01`;
      const conflict = await prisma.user.findUnique({ where: { username: candidateUsername } });
      if (conflict) {
        candidateUsername = `${candidateUsername.slice(0, 22)}_${Math.floor(1000 + Math.random() * 9000)}`;
      }

      const newUser = await prisma.user.create({
        data: {
          email,
          username: candidateUsername,
          emailVerifiedAt: now,
          profile: {
            create: {
              fullName: input.fullName.trim().slice(0, 80) || 'Uni-Verse Student',
              avatarUrl: input.avatarUrl || '/avatars/regular/avatar-01.jpg',
            },
          },
          preferences: { create: {} },
          oauthAccounts: {
            create: {
              provider: input.provider,
              providerAccountId: input.providerAccountId,
            },
          },
        },
      });
      userId = newUser.id;
    }
  }

  const sessionData = await createSession(userId, headers);
  return { userId, sessionData };
}

export async function logoutCurrentSession() {
  await revokeCurrentSession();
}
