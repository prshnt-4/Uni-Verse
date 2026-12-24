import { describe, expect, it } from 'vitest';
import {
  computeConsecutiveDayStreak,
  validateLogDate,
} from '@/lib/services/routines-habits.service';
import {
  createAssignmentSchema,
  createCalendarEventSchema,
  createSemesterSchema,
  createStudySessionSchema,
  presignAttachmentSchema,
} from '@/lib/validations/phase2';

describe('Phase 2 Streak Calculator & Date Validation', () => {
  it('computes consecutive streak including today', () => {
    const streak = computeConsecutiveDayStreak(
      ['2026-03-01', '2026-02-28', '2026-02-27', '2026-02-25'],
      '2026-03-01'
    );
    expect(streak).toBe(3);
  });

  it('preserves streak when yesterday was logged even if today is not yet logged', () => {
    const streak = computeConsecutiveDayStreak(
      ['2026-03-10', '2026-03-09'],
      '2026-03-11'
    );
    expect(streak).toBe(2);
  });

  it('returns 0 when neither today nor yesterday was logged', () => {
    const streak = computeConsecutiveDayStreak(['2026-03-05', '2026-03-04'], '2026-03-11');
    expect(streak).toBe(0);
  });

  it('deduplicates repeated date strings safely', () => {
    const streak = computeConsecutiveDayStreak(
      ['2026-10-12', '2026-10-12', '2026-10-11'],
      '2026-10-12'
    );
    expect(streak).toBe(2);
  });

  it('validates YYYY-MM-DD calendar dates strictly', () => {
    expect(validateLogDate('2026-02-28').toISOString().slice(0, 10)).toBe('2026-02-28');
    expect(() => validateLogDate('2026-02-31')).toThrow();
    expect(() => validateLogDate('not-a-date')).toThrow();
  });
});

describe('Phase 2 Zod Validation Schemas', () => {
  it('rejects semester with end date on or before start date', () => {
    const res = createSemesterSchema.safeParse({
      name: 'Fall 2026',
      startDate: '2026-09-01',
      endDate: '2026-08-15',
    });
    expect(res.success).toBe(false);
  });

  it('rejects assignment when scoreAchieved exceeds maxScore', () => {
    const res = createAssignmentSchema.safeParse({
      subjectId: '11111111-1111-4111-8111-111111111111',
      title: 'Homework 1',
      dueAt: '2026-10-20T12:00:00Z',
      scoreAchieved: 110,
      maxScore: 100,
    });
    expect(res.success).toBe(false);
  });

  it('rejects study session or calendar event when end is before start', () => {
    expect(
      createStudySessionSchema.safeParse({
        subjectId: '11111111-1111-4111-8111-111111111111',
        topic: 'Algorithms',
        startsAt: '2026-10-12T15:00:00Z',
        endsAt: '2026-10-12T14:00:00Z',
        durationMinutes: 60,
      }).success
    ).toBe(false);

    expect(
      createCalendarEventSchema.safeParse({
        title: 'Lecture',
        startsAt: '2026-10-12T15:00:00Z',
        endsAt: '2026-10-12T15:00:00Z',
      }).success
    ).toBe(false);
  });

  it('enforces attachment max byte limit (25MB)', () => {
    expect(
      presignAttachmentSchema.safeParse({
        filename: 'big.zip',
        mimeType: 'application/zip',
        byteSize: 26 * 1024 * 1024,
        targetType: 'note',
        targetId: '11111111-1111-4111-8111-111111111111',
      }).success
    ).toBe(false);
  });
});
