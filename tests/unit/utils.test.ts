import { describe, expect, it } from 'vitest';
import {
  cn,
  formatTimeGreeting,
  getCurrentDateFormatted,
  getCurrentTimeFormatted,
} from '@/lib/utils';

describe('lib/utils', () => {
  it('merges conditional and conflicting Tailwind classes via cn()', () => {
    expect(cn('px-4 py-2', 'px-6', false && 'hidden', 'text-sm')).toBe('py-2 px-6 text-sm');
  });

  it('returns valid greeting and formatted date/time strings', () => {
    const greeting = formatTimeGreeting();
    expect(['Good morning', 'Good afternoon', 'Good evening']).toContain(greeting.greeting);
    expect(getCurrentDateFormatted().length).toBeGreaterThan(5);
    expect(getCurrentTimeFormatted()).toMatch(/^\d{1,2}\.\d{2} (am|pm)$/);
  });
});
