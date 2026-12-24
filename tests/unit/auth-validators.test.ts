import { describe, expect, it } from 'vitest';
import { registerSchema, usernameSchema, passwordSchema } from '@/lib/validations/auth';
import { updateProfileSchema } from '@/lib/validations/profile';

describe('auth and profile Zod schemas', () => {
  it('blocks reserved usernames and enforces format', () => {
    expect(usernameSchema.safeParse('admin').success).toBe(false);
    expect(usernameSchema.safeParse('ab').success).toBe(false);
    expect(usernameSchema.safeParse('Maya_Patel01').data).toBe('maya_patel01');
  });

  it('enforces password strength requirements', () => {
    expect(passwordSchema.safeParse('short1').success).toBe(false);
    expect(passwordSchema.safeParse('alllettersonly').success).toBe(false);
    expect(passwordSchema.safeParse('StrongPass123').success).toBe(true);
  });

  it('validates registration payload and lowercases email', () => {
    const parsed = registerSchema.parse({
      fullName: 'Maya Patel',
      email: 'Maya@MIT.EDU',
      username: 'MayaPatel',
      password: 'Password123',
    });
    expect(parsed.email).toBe('maya@mit.edu');
    expect(parsed.username).toBe('mayapatel');
  });

  it('rejects unsafe javascript: or data: avatar URLs', () => {
    expect(
      updateProfileSchema.safeParse({ avatarUrl: 'javascript:alert(1)' }).success
    ).toBe(false);
    expect(
      updateProfileSchema.safeParse({ avatarUrl: '/avatars/regular/avatar-02.jpg' }).success
    ).toBe(true);
    expect(
      updateProfileSchema.safeParse({ avatarUrl: 'https://cdn.example.com/a.jpg' }).success
    ).toBe(true);
  });
});
